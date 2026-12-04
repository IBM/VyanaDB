package com.vyanadb.jdbc;

import java.io.*;
import java.net.Socket;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.sql.SQLException;
import java.util.*;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManagerFactory;

/**
 * Low-level TCP connection to a VyanaDB server.
 *
 * VyanaDB Native Wire Protocol (Type 4 — pure Java, no libraries):
 *
 *   S→C  "VYANADB/1 OK <database>\n"          — server greeting
 *   C→S  "SET USER <u> WITH PASSWORD '<p>';\n" — login (mandatory, first)
 *   S→C  <JSON response line>\n                — {"success":true,...} or an error;
 *                                                on failure the server closes the socket
 *   C→S  "<SQL statement ending with ;>\n"     — query
 *   S→C  <JSON response line>\n                — result
 *   C→S  "QUIT\n"                              — graceful close
 *   C→S  "PING;\n"  →  S→C {"message":"PONG"} — keepalive
 *
 * Response JSON shape:
 *   {
 *     "success":      bool,
 *     "message":      string,
 *     "rows_affected": number,
 *     "rows":          [ {"col": "val", ...}, ... ]
 *   }
 *
 * All JSON is parsed by the inline {@link Json} class — zero external deps.
 */
public class VyanaWire implements Closeable {

    /** SQLState: invalid authorization specification (bad/missing credentials). */
    static final String SQLSTATE_AUTH_FAILED      = "28000";
    /** SQLState: connection exception — unable to establish the connection. */
    static final String SQLSTATE_CONNECT_FAILED   = "08001";
    /** SQLState: too many connections (user's CONNECTION LIMIT reached). */
    static final String SQLSTATE_TOO_MANY_CONNS   = "53300";

    private final Socket         socket;
    private final BufferedWriter writer;
    private final BufferedReader reader;
    private final String         database;

    /** Connect over plain TCP and authenticate (see the full constructor). */
    public VyanaWire(String host, int port, String user, String password) throws SQLException {
        this(host, port, user, password, false, null);
    }

    /**
     * Connect, optionally over TLS 1.2 / TLS 1.3, and authenticate.
     * Authentication is mandatory: the server rejects every statement until
     * the login succeeds.
     *
     * @param ssl         wrap the connection in TLS (server must run with {@code tls = true})
     * @param sslRootCert PEM file with the CA / server certificate to trust, or
     *                    {@code null} to use the JVM default trust store
     * @throws SQLException SQLState 28000 when the credentials are missing,
     *         malformed or rejected; 08001 when the server cannot be reached.
     *         The password is never included in the exception message.
     */
    public VyanaWire(String host, int port, String user, String password,
                     boolean ssl, String sslRootCert) throws SQLException {
        // Validate and build the login BEFORE opening a socket.
        final String login = loginStatement(user, password);

        Socket s = null;
        try {
            s = ssl ? tlsSocket(host, port, sslRootCert) : new Socket(host, port);
            s.setTcpNoDelay(true);
            s.setSoTimeout(30_000);

            BufferedWriter w = new BufferedWriter(
                new OutputStreamWriter(s.getOutputStream(), "UTF-8"));
            BufferedReader r = new BufferedReader(
                new InputStreamReader(s.getInputStream(),  "UTF-8"));

            // Read and validate server greeting: "VYANADB/1 OK <database>"
            String greeting = r.readLine();
            if (greeting == null || !greeting.startsWith("VYANADB/1 OK")) {
                throw new SQLException("Unexpected server greeting: " + greeting,
                                       SQLSTATE_CONNECT_FAILED);
            }
            String db = greeting.length() > 13 ? greeting.substring(13).trim() : "default";

            // Log in.
            w.write(login);
            w.newLine();
            w.flush();
            String line = r.readLine();
            if (line == null) {
                throw new SQLException(
                    "Connection closed by server during login for user '" + user + "'",
                    SQLSTATE_AUTH_FAILED);
            }
            Map<String, Object> resp;
            try {
                resp = Json.parseObject(line);
            } catch (RuntimeException e) {
                throw new SQLException("Malformed login response from server",
                                       SQLSTATE_CONNECT_FAILED, e);
            }
            if (!Json.optBoolean(resp, "success", false)) {
                String reason = Json.optString(resp, "message", "authentication failed");
                String state  = reason.startsWith("too many connections")
                              ? SQLSTATE_TOO_MANY_CONNS : SQLSTATE_AUTH_FAILED;
                throw new SQLException(
                    "Login failed for user '" + user + "': " + reason, state);
            }

            this.socket   = s;
            this.writer   = w;
            this.reader   = r;
            this.database = db;

        } catch (IOException e) {
            closeQuietly(s);
            throw new SQLException(
                "Cannot connect to VyanaDB at " + host + ":" + port + " — " + e.getMessage(),
                SQLSTATE_CONNECT_FAILED, e);
        } catch (SQLException e) {
            closeQuietly(s);
            throw e;
        }
    }

    private static void closeQuietly(Socket s) {
        if (s != null) {
            try { s.close(); } catch (IOException ignored) {}
        }
    }

    /**
     * Build the {@code SET USER … WITH PASSWORD '…';} login statement.
     *
     * The server's parser only accepts: a user name made of letters, digits
     * and '_'; a non-empty, ASCII, single-line password in which a single
     * quote is written as two.  Anything else is rejected here with a precise
     * message rather than being sent as a malformed (or injectable) statement.
     * Messages never contain the password.
     */
    static String loginStatement(String user, String password) throws SQLException {
        if (user == null || user.isEmpty()) {
            throw new SQLException(
                "A user name is required. Pass it as the 'user' property or in the URL: ?user=<name>",
                SQLSTATE_AUTH_FAILED);
        }
        for (int i = 0; i < user.length(); i++) {
            char c = user.charAt(i);
            boolean ok = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')
                      || (c >= '0' && c <= '9') || c == '_';
            if (!ok) {
                throw new SQLException(
                    "Invalid user name: only letters, digits and '_' are allowed",
                    SQLSTATE_AUTH_FAILED);
            }
        }
        if ("vyana".equalsIgnoreCase(user)) {
            throw new SQLException(
                "User 'vyana' is restricted to local CLI access and cannot connect over JDBC/network interfaces. "
                + "Please create a separate user with password using the local CLI.",
                SQLSTATE_AUTH_FAILED);
        }
        if (password == null || password.isEmpty()) {
            throw new SQLException(
                "A password is required for user '" + user + "'. "
                + "Pass it as the 'password' property or in the URL: &password=<password>",
                SQLSTATE_AUTH_FAILED);
        }
        for (int i = 0; i < password.length(); i++) {
            char c = password.charAt(i);
            if (c == '\n' || c == '\r') {
                throw new SQLException(
                    "Invalid password: line breaks are not supported", SQLSTATE_AUTH_FAILED);
            }
            if (c > 0x7E || (c < 0x20 && c != '\t')) {
                throw new SQLException(
                    "Invalid password: only printable ASCII characters are supported",
                    SQLSTATE_AUTH_FAILED);
            }
        }
        return "SET USER " + user + " WITH PASSWORD '" + password.replace("'", "''") + "';";
    }

    /** Open a verified TLS socket (TLS 1.3 preferred, TLS 1.2 minimum). */
    private static Socket tlsSocket(String host, int port, String sslRootCert)
            throws IOException, SQLException {
        SSLContext ctx;
        try {
            ctx = SSLContext.getInstance("TLS");
            if (sslRootCert == null || sslRootCert.isEmpty()) {
                ctx.init(null, null, null);
            } else {
                KeyStore ks = KeyStore.getInstance(KeyStore.getDefaultType());
                ks.load(null, null);
                try (InputStream in = new FileInputStream(sslRootCert)) {
                    CertificateFactory cf = CertificateFactory.getInstance("X.509");
                    int i = 0;
                    for (Certificate c : cf.generateCertificates(in)) {
                        ks.setCertificateEntry("vyanadb-ca-" + (i++), c);
                    }
                }
                TrustManagerFactory tmf =
                    TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
                tmf.init(ks);
                ctx.init(null, tmf.getTrustManagers(), null);
            }
        } catch (GeneralSecurityException e) {
            throw new SQLException("Cannot initialise TLS: " + e.getMessage(), e);
        }

        SSLSocket s = (SSLSocket) ctx.getSocketFactory().createSocket(host, port);
        try {
            s.setEnabledProtocols(new String[] { "TLSv1.3", "TLSv1.2" });
            SSLParameters p = s.getSSLParameters();
            p.setEndpointIdentificationAlgorithm("HTTPS"); // verify hostname
            s.setSSLParameters(p);
            s.setSoTimeout(30_000);
            s.startHandshake();
        } catch (IOException e) {
            s.close();
            throw e;
        }
        return s;
    }

    public String getDatabase() { return database; }

    /**
     * Send one SQL statement (appends ';' if missing) and return the parsed
     * response as a plain Map.  Uses the inline {@link Json} parser — no
     * external JSON library required.
     */
    public Map<String, Object> execute(String sql) throws SQLException {
        String stmt = sql.trim();
        if (!stmt.endsWith(";")) stmt = stmt + ";";
        try {
            writer.write(stmt);
            writer.newLine();
            writer.flush();

            String line = reader.readLine();
            if (line == null) throw new SQLException("Connection closed by server");
            return Json.parseObject(line);
        } catch (IOException e) {
            throw new SQLException("I/O error during execute: " + e.getMessage(), e);
        }
    }

    /** Send PING; expect a response containing PONG. */
    public boolean ping() {
        try {
            writer.write("PING;");
            writer.newLine();
            writer.flush();
            String line = reader.readLine();
            return line != null && line.contains("PONG");
        } catch (IOException e) {
            return false;
        }
    }

    @Override
    public void close() throws IOException {
        try {
            writer.write("QUIT");
            writer.newLine();
            writer.flush();
        } catch (IOException ignored) {}
        socket.close();
    }

    public boolean isClosed() { return socket.isClosed(); }

    // ── Response helpers ──────────────────────────────────────────────────────

    /**
     * Unpack the "rows" array from a response map into an ordered list of
     * column→value maps.  Null JSON values are represented as Java {@code null}.
     */
    @SuppressWarnings("unchecked")
    public static List<Map<String, Object>> unpackRows(Map<String, Object> resp) {
        List<Map<String, Object>> result = new ArrayList<>();
        List<Object> rows = Json.optArray(resp, "rows");
        for (Object item : rows) {
            if (item instanceof Map) {
                Map<String, Object> row = (Map<String, Object>) item;
                Map<String, Object> out = new LinkedHashMap<>();
                for (Map.Entry<String, Object> e : row.entrySet()) {
                    out.put(e.getKey(), e.getValue() == Json.NULL ? null : e.getValue());
                }
                result.add(out);
            }
        }
        return result;
    }
}
