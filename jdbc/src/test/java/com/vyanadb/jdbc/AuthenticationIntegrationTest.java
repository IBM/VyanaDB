package com.vyanadb.jdbc;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Properties;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * End-to-end: this driver against the real VyanaDB server binary.
 * Skipped (not failed) when no binary is available — see
 * {@link IntegrationTestSupport#find()}.
 */
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AuthenticationIntegrationTest {

    private IntegrationTestSupport server;

    @BeforeAll
    void startServer() throws Exception {
        Optional<Path> bin = IntegrationTestSupport.find();
        assumeTrue(bin.isPresent(),
            "vyanadb binary not found (run `cargo build` or set -Dvyanadb.bin=...) — skipping");
        server = IntegrationTestSupport.start(bin.get());

        try (Connection admin = DriverManager.getConnection(server.url(), "admin", "admin");
             Statement st = admin.createStatement()) {
            st.execute("CREATE USER testuser WITH PASSWORD 'testpass' SUPERUSER");
            st.execute("CREATE TABLE secret_data (id INTEGER PRIMARY KEY, info VARCHAR(20))");
            st.execute("INSERT INTO secret_data VALUES (1, 'top')");
            st.execute("CREATE USER alice WITH PASSWORD 'testpass'");
            st.execute("CREATE USER bob WITH PASSWORD 'testpass'");
            st.execute("CREATE USER quoter WITH PASSWORD 'it''s -- /* odd */ pw; ok'");
            st.execute("CREATE USER nologin WITH PASSWORD 'testpass' NOLOGIN");
            st.execute("CREATE USER expired WITH PASSWORD 'testpass' VALID UNTIL '2001-01-01'");
            // Every user is limited to one connection; CONNECTION LIMIT cannot be set.
            st.execute("CREATE USER limited WITH PASSWORD 'testpass'");
            st.execute("CREATE USER mixedcase WITH PASSWORD 'testpass'");
        }
    }

    @AfterAll
    void stopServer() throws Exception {
        if (server != null) server.close();
    }

    @Test
    void vyanaUserRejectedOverJdbc() {
        SQLException e = assertThrows(SQLException.class, () -> DriverManager.getConnection(server.url() + "?user=vyana"));
        assertEquals("28000", e.getSQLState());
        assertTrue(e.getMessage().contains("restricted to local CLI"), e.getMessage());

        SQLException e2 = assertThrows(SQLException.class, () -> DriverManager.getConnection(server.url(), "vyana", "vyana"));
        assertEquals("28000", e2.getSQLState());
        assertTrue(e2.getMessage().contains("restricted to local CLI"), e2.getMessage());
    }

    private Connection login(String user, String pw) throws SQLException {
        return DriverManager.getConnection(server.url(), user, pw);
    }

    private static String currentUser(Connection c) throws SQLException {
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT CURRENT_USER")) {
            assertTrue(rs.next());
            return rs.getString("current_user");
        }
    }

    // ── The default account ───────────────────────────────────────────────────

    @Test
    void sharedTestAccountAuthenticates() throws Exception {
        try (Connection c = login("testuser", "testpass")) {
            assertEquals("testuser", currentUser(c));
            assertEquals("testuser", c.getMetaData().getUserName());
        }
    }

    @Test
    void sharedTestAccountWithWrongPasswordIsRejected() {
        SQLException e = assertThrows(SQLException.class, () -> login("testuser", "TESTPASS"));
        assertEquals("28000", e.getSQLState());
        assertTrue(e.getMessage().contains("authentication failed"), e.getMessage());
    }

    @Test
    void userNameIsCaseInsensitive() throws Exception {
        try (Connection c = login("TESTUSER", "testpass")) {
            assertEquals("testuser", currentUser(c));
        }
    }

    // ── Credential sources ────────────────────────────────────────────────────

    @Test
    void credentialsFromUrlWork() throws Exception {
        try (Connection c = DriverManager.getConnection(server.url() + "?user=alice&password=testpass")) {
            assertEquals("alice", currentUser(c));
        }
    }

    @Test
    void credentialsFromPropertiesWork() throws Exception {
        Properties p = new Properties();
        p.setProperty("user", "bob");
        p.setProperty("password", "testpass");
        try (Connection c = DriverManager.getConnection(server.url(), p)) {
            assertEquals("bob", currentUser(c));
        }
    }

    @Test
    void passwordWithQuoteCommentAndSemicolonAuthenticates() throws Exception {
        try (Connection c = login("quoter", "it's -- /* odd */ pw; ok")) {
            assertEquals("quoter", currentUser(c));
        }
    }

    @Test
    void passwordWithQuoteInUrlAuthenticates() throws Exception {
        String enc = java.net.URLEncoder.encode("it's -- /* odd */ pw; ok", "UTF-8");
        try (Connection c = DriverManager.getConnection(server.url() + "?user=quoter&password=" + enc)) {
            assertEquals("quoter", currentUser(c));
        }
    }

    @Test
    void passwordsAreCaseSensitive() throws Exception {
        try (Connection c = login("mixedcase", "testpass")) {
            assertEquals("mixedcase", currentUser(c));
        }
        assertEquals("28000",
            assertThrows(SQLException.class, () -> login("mixedcase", "TESTPASS")).getSQLState());
    }

    // ── Rejections ────────────────────────────────────────────────────────────

    @Test
    void noCredentialsAreRejected() {
        SQLException e = assertThrows(SQLException.class, () -> DriverManager.getConnection(server.url()));
        assertEquals("28000", e.getSQLState());
    }

    @Test
    void unknownUserAndWrongPasswordGiveTheSameMessage() {
        SQLException unknown = assertThrows(SQLException.class, () -> login("nobody", "wrong"));
        SQLException wrong   = assertThrows(SQLException.class, () -> login("alice", "wrong"));
        assertEquals(unknown.getSQLState(), wrong.getSQLState());
        assertEquals(
            unknown.getMessage().replace("nobody", "U"),
            wrong.getMessage().replace("alice", "U"),
            "the server must not reveal whether the user exists");
    }

    @Test
    void noLoginUserIsRejected() {
        SQLException e = assertThrows(SQLException.class, () -> login("nologin", "testpass"));
        assertEquals("28000", e.getSQLState());
        assertTrue(e.getMessage().contains("not allowed to login"), e.getMessage());
    }

    @Test
    void expiredAccountIsRejected() {
        SQLException e = assertThrows(SQLException.class, () -> login("expired", "testpass"));
        assertEquals("28000", e.getSQLState());
        assertTrue(e.getMessage().contains("expired"), e.getMessage());
    }

    @Test
    void connectionLimitIsEnforcedAndSlotIsReleasedOnClose() throws Exception {
        Connection first = login("limited", "testpass");
        SQLException e = assertThrows(SQLException.class, () -> login("limited", "testpass"));
        assertEquals("53300", e.getSQLState());
        assertTrue(e.getMessage().contains("too many connections"), e.getMessage());

        first.close();
        // The server frees the slot asynchronously once it sees QUIT/EOF.
        SQLException last = null;
        for (int i = 0; i < 40; i++) {
            try (Connection again = login("limited", "testpass")) {
                assertEquals("limited", currentUser(again));
                return;
            } catch (SQLException retry) {
                last = retry;
                Thread.sleep(100);
            }
        }
        fail("slot was never released after close(): " + last);
    }

    @Test
    void failedLoginsDoNotConsumeAConnectionSlot() throws Exception {
        for (int i = 0; i < 5; i++) {
            assertThrows(SQLException.class, () -> login("limited", "wrong"));
        }
        try (Connection c = login("limited", "testpass")) {
            assertEquals("limited", currentUser(c));
        }
    }

    // ── Authorization still applies per connection ────────────────────────────

    @Test
    void privilegesAreEnforcedForTheLoggedInUser() throws Exception {
        try (Connection alice = login("alice", "testpass");
             Statement st = alice.createStatement()) {
            SQLException denied = assertThrows(SQLException.class,
                () -> st.executeQuery("SELECT * FROM secret_data"));
            assertTrue(denied.getMessage().contains("permission denied"), denied.getMessage());
            assertThrows(SQLException.class, () -> st.execute("CREATE USER eve WITH PASSWORD 'testpass'"));
        }
        try (Connection admin = login("testuser", "testpass");
             Statement st = admin.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM secret_data")) {
            assertTrue(rs.next());
        }
    }

    @Test
    void identitiesDoNotLeakBetweenConcurrentConnections() throws Exception {
        try (Connection a = login("alice", "testpass");
             Connection b = login("bob", "testpass");
             Connection v = login("testuser", "testpass")) {
            for (int i = 0; i < 20; i++) {
                assertEquals("alice", currentUser(a));
                assertEquals("bob",   currentUser(b));
                assertEquals("testuser", currentUser(v));
            }
        }
    }

    @Test
    void manyParallelLoginsEachGetTheirOwnIdentity() throws Exception {
        // Every user is limited to one connection, so run one thread per user:
        // the users log in concurrently, each repeatedly, and must never see another's identity.
        String[][] creds = {{"alice", "testpass"}, {"bob", "testpass"}, {"testuser", "testpass"}};
        ExecutorService pool = Executors.newFixedThreadPool(creds.length);
        try {
            List<Future<List<String>>> results = new ArrayList<>();
            for (final String[] cr : creds) {
                results.add(pool.submit(() -> {
                    List<String> seen = new ArrayList<>();
                    for (int i = 0; i < 16; i++) {
                        try (Connection c = login(cr[0], cr[1])) {
                            String got = null;
                            for (int k = 0; k < 5; k++) got = currentUser(c);
                            seen.add(cr[0] + "=" + got);
                        }
                    }
                    return seen;
                }));
            }
            for (Future<List<String>> f : results) {
                for (String s : f.get(60, TimeUnit.SECONDS)) {
                    String[] kv = s.split("=");
                    assertEquals(kv[0], kv[1], "connection ran as the wrong user");
                }
            }
        } finally {
            pool.shutdownNow();
        }
    }

    // ── Protocol-level guarantees the driver relies on ────────────────────────

    @Test
    void serverRefusesStatementsFromAConnectionThatSkipsTheLogin() throws Exception {
        // A hand-rolled client that never logs in must get nothing, and must be disconnected.
        try (java.net.Socket s = new java.net.Socket("127.0.0.1", server.port)) {
            s.setSoTimeout(5000);
            java.io.BufferedReader in = new java.io.BufferedReader(
                new java.io.InputStreamReader(s.getInputStream(), "UTF-8"));
            java.io.Writer out = new java.io.OutputStreamWriter(s.getOutputStream(), "UTF-8");
            assertTrue(in.readLine().startsWith("VYANADB/1 OK"));
            out.write("SELECT * FROM secret_data;\n");
            out.flush();
            String resp = in.readLine();
            assertTrue(resp.contains("\"success\":false"), resp);
            assertTrue(resp.contains("authentication required"), resp);
            assertFalse(resp.contains("top"), "data leaked to an unauthenticated client: " + resp);
            assertNull(in.readLine(), "server must close the connection");
        }
    }

    @Test
    void closedConnectionReportsClosed() throws Exception {
        Connection c = login("alice", "testpass");
        c.close();
        assertTrue(c.isClosed());
        assertFalse(c.isValid(1));
        assertThrows(SQLException.class, c::createStatement);
    }
}
