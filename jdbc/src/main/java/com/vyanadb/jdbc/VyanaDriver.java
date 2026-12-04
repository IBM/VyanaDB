package com.vyanadb.jdbc;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.util.Properties;
import java.util.logging.Logger;

/**
 * VyanaDB JDBC Driver — Type 4, Pure Java, JDBC 4.2.
 *
 * Driver type: 4 (pure Java, communicates directly over the VyanaDB native
 * network protocol — no ODBC bridge, no native library, no external JAR).
 *
 * URL format:
 *   jdbc:vyanadb://host:port[/database][?user=<name>&password=<password>[&amp;ssl=true[&amp;sslrootcert=/path/ca.pem]]]
 *
 * Examples:
 *   jdbc:vyanadb://127.0.0.1:8926
 *   jdbc:vyanadb://127.0.0.1:8926/mydb
 *   jdbc:vyanadb://db.example.com:8926
 *   jdbc:vyanadb://127.0.0.1:8926/mydb?user=vyana&password=vyana
 *   jdbc:vyanadb://db.example.com:8926/mydb?user=vyana&password=vyana&amp;ssl=true
 *   jdbc:vyanadb://db.example.com:8926?user=vyana&password=vyana&amp;ssl=true&amp;sslrootcert=/etc/ssl/vyanadb-ca.pem
 *
 * Authentication is mandatory.  Credentials are taken from the {@code user}
 * and {@code password} connection properties
 * ({@code DriverManager.getConnection(url, user, password)}) or, failing that,
 * from the URL query string (values are percent-decoded).  When both are
 * given, the properties win.  A connection attempt without credentials, or
 * with credentials the server rejects, fails with SQLState 28000.
 *
 * TLS: {@code ssl=true} (URL parameter or connection property) wraps the
 * connection in TLS 1.3 / TLS 1.2 with certificate and hostname verification.
 * {@code sslrootcert} names a PEM CA / server certificate to trust instead of
 * the JVM default trust store. The server must be started with {@code tls = true}.
 * Without TLS the password is sent unencrypted.
 *
 * The driver is registered automatically via {@link java.util.ServiceLoader}
 * (META-INF/services/java.sql.Driver) when the JAR is on the classpath.
 * No {@code Class.forName()} call is required on Java 9+.
 *
 * Wire protocol (VyanaDB native, NOT PostgreSQL):
 *   S→C  "VYANADB/1 OK &lt;database&gt;\n"
 *   C→S  "&lt;SQL statement ending with ;&gt;\n"
 *   S→C  {"success":bool,"message":"...","rows_affected":N,"rows":[...]}\n
 *   C→S  "QUIT\n"
 */
public class VyanaDriver implements Driver {

    /** JDBC URL prefix accepted by this driver. */
    public static final String URL_PREFIX     = "jdbc:vyanadb://";
    public static final int    MAJOR_VERSION  = 0;
    public static final int    MINOR_VERSION  = 1;
    /** JDBC driver type — 4 means pure Java over the native protocol. */
    public static final int    DRIVER_TYPE    = 4;

    static {
        try {
            DriverManager.registerDriver(new VyanaDriver());
        } catch (SQLException e) {
            throw new RuntimeException("Failed to register VyanaDriver", e);
        }
    }

    @Override
    public Connection connect(String url, Properties info) throws SQLException {
        if (!acceptsURL(url)) return null;

        // Parse  jdbc:vyanadb://host:port[/database][?user=..&password=..&ssl=..&sslrootcert=..]
        // DBeaver substitutes {host}, {port}, {database} in the URL template.
        // When database is left blank DBeaver may produce:
        //   jdbc:vyanadb://127.0.0.1:8926/          ← trailing slash, empty db
        //   jdbc:vyanadb://127.0.0.1:8926            ← no slash at all
        String stripped = url.substring(URL_PREFIX.length()); // "host:port[/db][?query]"

        // Split off the query string first so '?', '&' or '=' in a password
        // can never be mistaken for part of the host / database.
        Properties urlProps = new Properties();
        int qIdx = stripped.indexOf('?');
        if (qIdx >= 0) {
            parseQuery(stripped.substring(qIdx + 1), urlProps);
            stripped = stripped.substring(0, qIdx);
        }
        // Used in error messages: the URL minus its query string, so a
        // password in "?password=..." is never echoed.
        final String safeUrl = URL_PREFIX + stripped;

        boolean ssl = false;
        if (urlProps.getProperty("ssl") != null) {
            String v = urlProps.getProperty("ssl");
            ssl = parseBool(v.isEmpty() ? "true" : v, "the ssl URL parameter");
        }
        String sslRootCert = urlProps.getProperty("sslrootcert");

        String host;
        int    port;
        String database = "vyanadb"; // sensible default

        int slashIdx = stripped.indexOf('/');
        String hostPort = slashIdx >= 0 ? stripped.substring(0, slashIdx) : stripped;
        if (slashIdx >= 0) {
            String db = stripped.substring(slashIdx + 1).trim();
            // treat empty string (trailing slash) as default
            if (!db.isEmpty()) database = db;
        }

        int colonIdx = hostPort.lastIndexOf(':');
        if (colonIdx < 0) {
            throw new SQLException("Invalid VyanaDB JDBC URL (missing port): " + safeUrl);
        }
        host = hostPort.substring(0, colonIdx).trim();
        if (host.isEmpty()) host = "127.0.0.1";
        try {
            port = Integer.parseInt(hostPort.substring(colonIdx + 1).trim());
        } catch (NumberFormatException e) {
            throw new SQLException("Invalid port in VyanaDB JDBC URL: " + safeUrl);
        }

        // URL query parameters, then Connection Properties on top
        // (DBeaver passes host/port/database/user/password here).
        if (!urlProps.getProperty("database", "").isEmpty())
            database = urlProps.getProperty("database");
        String user     = urlProps.getProperty("user");
        String password = urlProps.getProperty("password");
        if (info != null) {
            if (info.containsKey("database") && !info.getProperty("database","").isEmpty())
                database = info.getProperty("database");
            if (info.getProperty("user") != null)     user     = info.getProperty("user");
            if (info.getProperty("password") != null) password = info.getProperty("password");
            if (info.containsKey("ssl"))
                ssl = parseBool(info.getProperty("ssl", "false"), "the ssl property");
            if (!info.getProperty("sslrootcert", "").isEmpty())
                sslRootCert = info.getProperty("sslrootcert");
        }
        return new VyanaConnection(host, port, database, user, password, ssl, sslRootCert);
    }

    /**
     * Parse {@code a=b&c=d} into {@code out}, percent-decoding names and
     * values ('+' is a space).  Only the first '=' of a pair separates the
     * name from the value, so a value may itself contain '='.  Unknown names
     * are ignored; {@code ssl} and {@code sslrootcert} are matched
     * case-insensitively.
     */
    static void parseQuery(String query, Properties out) throws SQLException {
        if (query == null || query.isEmpty()) return;
        for (String pair : query.split("&")) {
            if (pair.isEmpty()) continue;
            int eq = pair.indexOf('=');
            String name  = eq >= 0 ? pair.substring(0, eq) : pair;
            String value = eq >= 0 ? pair.substring(eq + 1) : "";
            try {
                name  = URLDecoder.decode(name.trim(), StandardCharsets.UTF_8);
                value = URLDecoder.decode(value, StandardCharsets.UTF_8);
            } catch (IllegalArgumentException e) {
                // Never echo the raw pair: it may contain the password.
                throw new SQLException(
                    "Invalid percent-encoding in JDBC URL parameter '" + name + "'",
                    VyanaWire.SQLSTATE_AUTH_FAILED);
            }
            String key = name;
            if (name.equalsIgnoreCase("ssl"))              key = "ssl";
            else if (name.equalsIgnoreCase("sslrootcert")) key = "sslrootcert";
            if (key.equals("user") || key.equals("password") || key.equals("database")
                    || key.equals("ssl") || key.equals("sslrootcert")) {
                out.setProperty(key, value);
            }
        }
    }

    private static boolean parseBool(String v, String ctx) throws SQLException {
        switch (v.trim().toLowerCase()) {
            case "true": case "1": case "yes": case "on":  return true;
            case "false": case "0": case "no": case "off": return false;
            default: throw new SQLException("Invalid boolean for " + ctx + ": " + v);
        }
    }
    @Override
    public boolean acceptsURL(String url) throws SQLException {
        return url != null && url.startsWith(URL_PREFIX);
    }

    @Override
    public DriverPropertyInfo[] getPropertyInfo(String url, Properties info) {
        DriverPropertyInfo hostProp = new DriverPropertyInfo("host", "127.0.0.1");
        hostProp.description = "VyanaDB server hostname or IP address";
        hostProp.required    = true;

        DriverPropertyInfo portProp = new DriverPropertyInfo("port", "8926");
        portProp.description = "VyanaDB server TCP port";
        portProp.required    = true;

        DriverPropertyInfo dbProp = new DriverPropertyInfo("database", "default");
        dbProp.description = "Database / data-directory label (informational)";
        dbProp.required    = false;

        DriverPropertyInfo userProp = new DriverPropertyInfo(
            "user", info == null ? null : info.getProperty("user"));
        userProp.description = "VyanaDB user name (authentication is mandatory)";
        userProp.required    = true;

        DriverPropertyInfo passProp = new DriverPropertyInfo(
            "password", info == null ? null : info.getProperty("password"));
        passProp.description = "Password of the VyanaDB user (authentication is mandatory)";
        passProp.required    = true;

        DriverPropertyInfo sslProp = new DriverPropertyInfo("ssl", "false");
        sslProp.description = "Connect over TLS 1.3 / TLS 1.2 (server must run with tls = true)";
        sslProp.choices     = new String[]{ "true", "false" };
        sslProp.required    = false;

        DriverPropertyInfo rootProp = new DriverPropertyInfo("sslrootcert", "");
        rootProp.description = "PEM file with the CA / server certificate to trust (default: JVM trust store)";
        rootProp.required    = false;

        return new DriverPropertyInfo[]{ hostProp, portProp, dbProp, userProp, passProp, sslProp, rootProp };
    }

    /** Major version of this driver (matches VyanaDB release). */
    @Override public int getMajorVersion() { return MAJOR_VERSION; }

    /** Minor version of this driver. */
    @Override public int getMinorVersion() { return MINOR_VERSION; }

    /**
     * Returns {@code false}: this driver implements a useful but not fully
     * JDBC-compliant subset (no full transactions, no stored procedures, etc.).
     */
    @Override public boolean jdbcCompliant() { return false; }

    @Override public Logger getParentLogger() {
        return Logger.getLogger("com.vyanadb.jdbc");
    }
}
