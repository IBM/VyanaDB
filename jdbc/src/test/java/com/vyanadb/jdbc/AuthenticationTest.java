package com.vyanadb.jdbc;

import org.junit.jupiter.api.Test;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Login-handshake behaviour of the driver, verified against {@link FakeServer}.
 */
class AuthenticationTest {

    private static final String SECRET = "testpass";

    private static Properties props(String user, String password) {
        Properties p = new Properties();
        if (user != null)     p.setProperty("user", user);
        if (password != null) p.setProperty("password", password);
        return p;
    }

    private static Connection connect(FakeServer s, String user, String pw) throws SQLException {
        return new VyanaDriver().connect(s.url(), props(user, pw));
    }

    // ── Happy paths ───────────────────────────────────────────────────────────

    @Test
    void logsInWithPropertiesAndSendsLoginAsFirstStatement() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             Connection c = connect(s, "testuser", "testpass")) {
            assertFalse(c.isClosed());
            assertEquals("SET USER testuser WITH PASSWORD 'testpass';", s.received.get(0),
                "the login must be the very first thing the driver sends");
        }
    }

    @Test
    void sharedTestAccountAuthenticates() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             Connection c = connect(s, "testuser", "testpass");
             Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT 1")) {
            assertTrue(rs.next());
        }
    }

    @Test
    void worksThroughDriverManagerWithUserAndPasswordArguments() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", SECRET));
             Connection c = DriverManager.getConnection(s.url(), "testuser", SECRET)) {
            assertEquals("testuser", c.getMetaData().getUserName());
        }
    }

    @Test
    void logsInWithCredentialsFromTheUrl() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             Connection c = new VyanaDriver().connect(s.url() + "?user=testuser&password=testpass", null)) {
            assertEquals("testuser", c.getMetaData().getUserName());
        }
    }

    @Test
    void urlCredentialsArePercentDecoded() throws Exception {
        String pw = "p@ss w&rd=/?'x";   // space, &, =, /, ?, quote
        String enc = "p%40ss%20w%26rd%3D%2F%3F%27x";
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", pw));
             Connection c = new VyanaDriver().connect(s.url() + "?user=testuser&password=" + enc, null)) {
            assertFalse(c.isClosed());
        }
    }

    @Test
    void plusInUrlIsASpaceLikeInAFormEncodedQuery() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "a b"));
             Connection c = new VyanaDriver().connect(s.url() + "?user=testuser&password=a+b", null)) {
            assertFalse(c.isClosed());
        }
    }

    @Test
    void passwordMayContainAnEqualsSign() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "a=b=c"));
             Connection c = new VyanaDriver().connect(s.url() + "?user=testuser&password=a=b=c", null)) {
            assertFalse(c.isClosed());
        }
    }

    @Test
    void propertiesOverrideUrlCredentials() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             Connection c = new VyanaDriver().connect(
                 s.url() + "?user=wronguser&password=wrong", props("testuser", "testpass"))) {
            assertEquals("testuser", c.getMetaData().getUserName());
        }
    }

    @Test
    void urlDatabaseIsStillParsedWhenAQueryStringIsPresent() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             VyanaConnection c = (VyanaConnection) new VyanaDriver().connect(
                 s.url() + "?user=testuser&password=testpass", null)) {
            assertEquals("testdb", c.getDatabase());
            assertEquals("127.0.0.1", c.getHost());
            assertEquals(s.port(), c.getPort());
        }
    }

    @Test
    void sslParametersAreParsedAlongsideCredentials() throws Exception {
        java.util.Properties p = new java.util.Properties();
        VyanaDriver.parseQuery("user=testuser&password=b%26c&SSL=true&sslRootCert=%2Ftmp%2Fca.pem", p);
        assertEquals("testuser", p.getProperty("user"));
        assertEquals("b&c", p.getProperty("password"));
        assertEquals("true", p.getProperty("ssl"));
        assertEquals("/tmp/ca.pem", p.getProperty("sslrootcert"));
    }

    @Test
    void sslTrueWithoutTlsServerFailsAndNeverSendsThePassword() throws Exception {
        // A plaintext server cannot complete a TLS handshake; the driver must
        // fail at connect time and must not fall back to plaintext.
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class, () ->
                new VyanaDriver().connect(s.url() + "?user=testuser&password=testpass&ssl=true", null));
            assertFalse(String.valueOf(e.getMessage()).contains("testpass"), e.getMessage());
            assertTrue(s.received.stream().noneMatch(l -> l.startsWith("SET USER")),
                "no login may be sent over a failed TLS handshake: " + s.received);
        }
    }

    @Test
    void invalidSslValueIsRejected() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            assertThrows(SQLException.class, () ->
                new VyanaDriver().connect(s.url() + "?user=testuser&password=testpass&ssl=maybe", null));
        }
    }

    @Test
    void passwordWithQuotesIsEscapedByDoubling() throws Exception {
        String pw = "it's a 'quoted' pw";
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", pw));
             Connection c = connect(s, "testuser", pw)) {
            assertEquals("SET USER testuser WITH PASSWORD 'it''s a ''quoted'' pw';", s.received.get(0));
        }
    }

    @Test
    void passwordWithSqlLookalikesIsSentAsOneLiteral() throws Exception {
        String pw = "x'; DROP TABLE t; --";
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", pw));
             Connection c = connect(s, "testuser", pw)) {
            // Single line, quote doubled: the ';' and '--' stay inside the literal.
            assertEquals("SET USER testuser WITH PASSWORD 'x''; DROP TABLE t; --';", s.received.get(0));
            assertEquals(1, s.received.stream().filter(l -> l.contains("\n")).count() + 1);
        }
    }

    @Test
    void userNameCaseIsPreservedOnTheWire() throws Exception {
        // The server lower-cases user names; the driver must not second-guess it.
        try (FakeServer s = new FakeServer(c -> {
                 c.send("VYANADB/1 OK testdb");
                 assertEquals("SET USER TestUser WITH PASSWORD 'testpass';", c.recv());
                 c.send("{\"success\":true,\"message\":\"ok\",\"rows_affected\":0,\"rows\":[]}");
                 FakeServer.serveAfterLogin(c);
             });
             Connection c = connect(s, "TestUser", "testpass")) {
            assertEquals("TestUser", c.getMetaData().getUserName());
        }
    }

    @Test
    void connectionIsUsableAfterLoginAndKeepsItsIdentity() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             Connection c = connect(s, "testuser", "testpass")) {
            assertTrue(c.isValid(1));
            try (Statement st = c.createStatement()) {
                assertEquals(1, st.executeUpdate("INSERT INTO t VALUES (1)"));
            }
            DatabaseMetaData md = c.getMetaData();
            assertEquals("testuser", md.getUserName());
        }
    }

    // ── Credentials missing / malformed: rejected locally, no socket opened ───

    @Test
    void missingUserFailsWithoutOpeningASocket() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, null, "testpass"));
            assertEquals("28000", e.getSQLState());
            assertTrue(e.getMessage().toLowerCase().contains("user"), e.getMessage());
            assertEquals(0, s.accepted.get(), "must fail before connecting");
        }
    }

    @Test
    void missingPasswordFailsWithoutOpeningASocket() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", null));
            assertEquals("28000", e.getSQLState());
            assertTrue(e.getMessage().toLowerCase().contains("password"), e.getMessage());
            assertEquals(0, s.accepted.get());
        }
    }

    @Test
    void noCredentialsAtAllFails() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class,
                () -> new VyanaDriver().connect(s.url(), null));
            assertEquals("28000", e.getSQLState());
            assertEquals(0, s.accepted.get());
        }
    }

    @Test
    void emptyUserAndEmptyPasswordAreRejected() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            assertEquals("28000", assertThrows(SQLException.class, () -> connect(s, "", "testpass")).getSQLState());
            assertEquals("28000", assertThrows(SQLException.class, () -> connect(s, "testuser", "")).getSQLState());
            assertEquals(0, s.accepted.get());
        }
    }

    @Test
    void userNameWithIllegalCharactersIsRejectedLocally() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            for (String bad : new String[] {
                    "al ice", "al'ice", "alice;", "a-b", "alice\n", "al.ice", "alice--", "ali\"ce", "é"}) {
                SQLException e = assertThrows(SQLException.class, () -> connect(s, bad, "testpass"),
                    "user name should be rejected: " + bad);
                assertEquals("28000", e.getSQLState());
            }
            assertEquals(0, s.accepted.get());
        }
    }

    @Test
    void passwordWithLineBreakIsRejectedBecauseTheProtocolIsLineBased() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            for (String bad : new String[] {"a\nb", "a\rb", "a\r\nb"}) {
                SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", bad));
                assertEquals("28000", e.getSQLState());
                assertFalse(e.getMessage().contains("a\nb"));
            }
            assertEquals(0, s.accepted.get());
        }
    }

    @Test
    void nonAsciiPasswordIsRejectedWithAClearMessage() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "pässword"));
            assertEquals("28000", e.getSQLState());
            assertTrue(e.getMessage().toLowerCase().contains("ascii"), e.getMessage());
            assertFalse(e.getMessage().contains("pässword"));
        }
    }

    @Test
    void invalidPercentEncodingInUrlIsRejectedWithoutEchoingTheValue() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class,
                () -> new VyanaDriver().connect(s.url() + "?user=testuser&password=%ZZsecret", null));
            assertFalse(e.getMessage().contains("secret"), e.getMessage());
            assertEquals(0, s.accepted.get());
        }
    }

    // ── Server rejects the login ──────────────────────────────────────────────

    @Test
    void wrongPasswordFailsWithSqlState28000AndClosesTheSocket() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "wrong"));
            assertEquals("28000", e.getSQLState());
            assertTrue(e.getMessage().contains("authentication failed"), e.getMessage());
            long deadline = System.currentTimeMillis() + 3000;
            while (!s.clientClosed.get() && System.currentTimeMillis() < deadline) Thread.sleep(20);
            assertTrue(s.clientClosed.get(), "driver must close the socket after a failed login");
        }
    }

    @Test
    void wrongPasswordViaDriverManagerSurfacesAsSqlException() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            SQLException e = assertThrows(SQLException.class,
                () -> DriverManager.getConnection(s.url(), "testuser", "wrong"));
            assertEquals("28000", e.getSQLState());
        }
    }

    @Test
    void unknownUserIsRejected() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            assertEquals("28000",
                assertThrows(SQLException.class, () -> connect(s, "mallory", "testpass")).getSQLState());
        }
    }

    @Test
    void connectionLimitRejectionHasItsOwnSqlState() throws Exception {
        String resp = "{\"success\":false,\"message\":\"too many connections for user testuser (limit 1)\","
                    + "\"rows_affected\":0,\"rows\":[]}";
        try (FakeServer s = new FakeServer(FakeServer.rejectingWith(resp))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "testpass"));
            assertEquals("53300", e.getSQLState());
            assertTrue(e.getMessage().contains("too many connections"), e.getMessage());
        }
    }

    @Test
    void noLoginUserAndExpiredAccountMessagesAreSurfaced() throws Exception {
        for (String msg : new String[] {
                "user testuser is not allowed to login", "account testuser has expired"}) {
            String resp = "{\"success\":false,\"message\":\"" + msg + "\",\"rows_affected\":0,\"rows\":[]}";
            try (FakeServer s = new FakeServer(FakeServer.rejectingWith(resp))) {
                SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "testpass"));
                assertEquals("28000", e.getSQLState());
                assertTrue(e.getMessage().contains(msg), e.getMessage());
            }
        }
    }

    @Test
    void serverClosingTheSocketDuringLoginIsAnAuthError() throws Exception {
        try (FakeServer s = new FakeServer(c -> { c.send("VYANADB/1 OK testdb"); c.recv(); /* then close */ })) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "testpass"));
            assertEquals("28000", e.getSQLState());
        }
    }

    @Test
    void malformedLoginResponseIsAConnectionError() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.rejectingWith("this is not json"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "testpass"));
            assertEquals("08001", e.getSQLState());
        }
    }

    @Test
    void loginResponseWithoutSuccessFieldIsTreatedAsFailure() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.rejectingWith("{\"message\":\"hi\"}"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", "testpass"));
            assertEquals("28000", e.getSQLState());
        }
    }

    @Test
    void unexpectedGreetingIsAConnectionErrorAndNoCredentialsAreSent() throws Exception {
        try (FakeServer s = new FakeServer(c -> { c.send("HTTP/1.1 400 Bad Request"); c.recv(); })) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", SECRET));
            assertEquals("08001", e.getSQLState());
            assertTrue(s.received.isEmpty() || s.received.stream().noneMatch(l -> l.contains(SECRET)),
                "the password must not be sent to something that is not a VyanaDB server");
        }
    }

    @Test
    void unreachableServerIsAConnectionError() throws Exception {
        int deadPort;
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            deadPort = s.port();
        }
        SQLException e = assertThrows(SQLException.class, () ->
            new VyanaDriver().connect("jdbc:vyanadb://127.0.0.1:" + deadPort + "/x", props("testuser", "testpass")));
        assertEquals("08001", e.getSQLState());
    }

    @Test
    void vyanaUserRejectedLocally() {
        SQLException e1 = assertThrows(SQLException.class, () ->
            new VyanaDriver().connect("jdbc:vyanadb://127.0.0.1:8926/x", props("vyana", "vyana")));
        assertEquals("28000", e1.getSQLState());
        assertTrue(e1.getMessage().contains("restricted to local CLI"), e1.getMessage());

        SQLException e2 = assertThrows(SQLException.class, () ->
            new VyanaDriver().connect("jdbc:vyanadb://127.0.0.1:8926/x", props("vyana", "")));
        assertEquals("28000", e2.getSQLState());
        assertTrue(e2.getMessage().contains("restricted to local CLI"), e2.getMessage());
    }

    // ── Secrets never leak ────────────────────────────────────────────────────

    @Test
    void passwordNeverAppearsInAnyErrorMessage() throws Exception {
        // The server requires a different password than SECRET, so the login must fail.
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "wrong"))) {
            SQLException e = assertThrows(SQLException.class, () -> connect(s, "testuser", SECRET));
            assertNoSecret(e);
        }
        // Bad URL (missing port) with a password in the query string.
        SQLException e2 = assertThrows(SQLException.class, () ->
            new VyanaDriver().connect("jdbc:vyanadb://hostonly?user=testuser&password=" + SECRET, null));
        assertNoSecret(e2);
        // Bad port.
        SQLException e3 = assertThrows(SQLException.class, () ->
            new VyanaDriver().connect("jdbc:vyanadb://h:notaport?user=testuser&password=" + SECRET, null));
        assertNoSecret(e3);
        // Locally-rejected password.
        SQLException e4 = assertThrows(SQLException.class, () ->
            new VyanaDriver().connect("jdbc:vyanadb://h:1/x", props("testuser", SECRET + "\n")));
        assertNoSecret(e4);
    }

    private static void assertNoSecret(Throwable t) {
        for (Throwable x = t; x != null; x = x.getCause()) {
            assertFalse(String.valueOf(x.getMessage()).contains(SECRET),
                "password leaked in: " + x);
        }
    }

    @Test
    void connectionObjectDoesNotRetainThePassword() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", SECRET));
             Connection c = connect(s, "testuser", SECRET)) {
            assertFalse(String.valueOf(c).contains(SECRET));
            for (java.lang.reflect.Field f : VyanaConnection.class.getDeclaredFields()) {
                f.setAccessible(true);
                Object v = f.get(c);
                if (v instanceof String) assertNotEquals(SECRET, v, "field " + f.getName());
            }
        }
    }

    // ── Connection lifecycle ──────────────────────────────────────────────────

    @Test
    void closeSendsQuitSoTheServerReleasesTheConnectionSlot() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"))) {
            Connection c = connect(s, "testuser", "testpass");
            c.close();
            long deadline = System.currentTimeMillis() + 3000;
            while (!s.received.contains("QUIT") && System.currentTimeMillis() < deadline) Thread.sleep(20);
            assertTrue(s.received.contains("QUIT"), "received: " + s.received);
        }
    }

    @Test
    void eachConnectionLogsInIndependently() throws Exception {
        try (FakeServer s = new FakeServer(FakeServer.requiring("testuser", "testpass"));
             Connection a = connect(s, "testuser", "testpass");
             Connection b = connect(s, "testuser", "testpass")) {
            assertEquals(2, s.accepted.get());
            assertEquals(2, s.received.stream().filter(l -> l.startsWith("SET USER")).count());
        }
    }

    // ── Driver metadata ───────────────────────────────────────────────────────

    @Test
    void propertyInfoAdvertisesRequiredUserAndPassword() throws Exception {
        java.sql.DriverPropertyInfo[] info = new VyanaDriver().getPropertyInfo("jdbc:vyanadb://h:1", null);
        boolean user = false, password = false;
        for (java.sql.DriverPropertyInfo i : info) {
            if (i.name.equals("user"))     { user = true;     assertTrue(i.required); }
            if (i.name.equals("password")) { password = true; assertTrue(i.required); }
        }
        assertTrue(user && password);
    }

    @Test
    void propertyInfoEchoesSuppliedValues() {
        java.sql.DriverPropertyInfo[] info =
            new VyanaDriver().getPropertyInfo("jdbc:vyanadb://h:1", props("testuser", "testpass"));
        for (java.sql.DriverPropertyInfo i : info) {
            if (i.name.equals("user")) assertEquals("testuser", i.value);
        }
    }

    @Test
    void driverStillRejectsForeignUrls() throws Exception {
        assertNull(new VyanaDriver().connect("jdbc:postgresql://h/db", props("testuser", "testpass")));
        assertFalse(new VyanaDriver().acceptsURL("jdbc:mysql://h/db"));
    }
}
