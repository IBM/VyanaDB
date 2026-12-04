package com.vyanadb.jdbc;

import java.io.*;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Minimal in-process stand-in for the VyanaDB TCP server, used to unit-test
 * the driver's login handshake deterministically (including server behaviour
 * the real binary cannot be made to produce on demand, e.g. a malformed
 * greeting).
 */
final class FakeServer implements AutoCloseable {

    /** Per-connection behaviour. */
    interface Handler {
        void handle(Conn c) throws Exception;
    }

    /** One accepted connection. */
    static final class Conn {
        final Socket         socket;
        final BufferedReader in;
        final BufferedWriter out;
        final FakeServer     server;

        Conn(Socket s, FakeServer server) throws IOException {
            this.socket = s;
            this.server = server;
            this.in  = new BufferedReader(new InputStreamReader(s.getInputStream(),  "UTF-8"));
            this.out = new BufferedWriter(new OutputStreamWriter(s.getOutputStream(), "UTF-8"));
        }

        void send(String line) throws IOException {
            out.write(line);
            out.write("\n");
            out.flush();
        }

        /** Read one line and record it; null on EOF. */
        String recv() throws IOException {
            String l = in.readLine();
            if (l != null) server.received.add(l);
            return l;
        }
    }

    static final String OK_JSON =
        "{\"success\":true,\"message\":\"ok\",\"rows_affected\":1,\"rows\":[{\"a\":\"1\"}]}";

    final List<String>  received       = Collections.synchronizedList(new ArrayList<>());
    final AtomicInteger accepted       = new AtomicInteger();
    /** Set when, after the handler finished, the client's side was seen closed. */
    final AtomicBoolean clientClosed   = new AtomicBoolean();

    private final ServerSocket ss;
    private final Thread       acceptor;
    private volatile boolean   running = true;

    FakeServer(Handler handler) throws IOException {
        ss = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
        acceptor = new Thread(() -> {
            while (running) {
                final Socket s;
                try { s = ss.accept(); } catch (IOException e) { return; }
                accepted.incrementAndGet();
                Thread t = new Thread(() -> {
                    try (Socket sock = s) {
                        sock.setSoTimeout(5000);
                        handler.handle(new Conn(sock, this));
                    } catch (Exception ignored) {
                        // Client went away or the test closed us — fine.
                    }
                }, "fake-vyanadb-conn");
                t.setDaemon(true);
                t.start();
            }
        }, "fake-vyanadb-accept");
        acceptor.setDaemon(true);
        acceptor.start();
    }

    int    port() { return ss.getLocalPort(); }
    String url()  { return VyanaDriver.URL_PREFIX + "127.0.0.1:" + port() + "/testdb"; }

    @Override public void close() {
        running = false;
        try { ss.close(); } catch (IOException ignored) {}
    }

    // ── Ready-made handlers ───────────────────────────────────────────────────

    static String loginLine(String user, String password) {
        return "SET USER " + user + " WITH PASSWORD '" + password.replace("'", "''") + "';";
    }

    /**
     * A well-behaved server: greeting, then accepts exactly one login
     * ({@code user}/{@code password}); anything else gets an error and the
     * connection is closed.  After login: PING→PONG, QUIT→BYE, other → OK_JSON.
     */
    static Handler requiring(String user, String password) {
        return c -> {
            c.send("VYANADB/1 OK testdb");
            String first = c.recv();
            if (first == null) return;
            if (!first.equals(loginLine(user, password))) {
                c.send("{\"success\":false,\"message\":\"authentication failed\",\"rows_affected\":0,\"rows\":[]}");
                awaitClientClose(c);
                return;
            }
            c.send("{\"success\":true,\"message\":\"Session user set to " + user
                 + "\",\"rows_affected\":0,\"rows\":[]}");
            serveAfterLogin(c);
        };
    }

    /** Replies to the login with a fixed raw line (then waits for the client to close). */
    static Handler rejectingWith(String rawResponse) {
        return c -> {
            c.send("VYANADB/1 OK testdb");
            c.recv();
            c.send(rawResponse);
            awaitClientClose(c);
        };
    }

    static void serveAfterLogin(Conn c) throws IOException {
        String line;
        while ((line = c.recv()) != null) {
            String u = line.trim().toUpperCase();
            if (u.equals("QUIT") || u.equals("QUIT;")) {
                c.send("{\"success\":true,\"message\":\"BYE\",\"rows_affected\":0,\"rows\":[]}");
                return;
            }
            if (u.equals("PING;") || u.equals("PING")) {
                c.send("{\"success\":true,\"message\":\"PONG\",\"rows_affected\":0,\"rows\":[]}");
                continue;
            }
            c.send(OK_JSON);
        }
    }

    /** After rejecting a login, the driver must close its socket. */
    private static void awaitClientClose(Conn c) {
        try {
            c.socket.setSoTimeout(3000);
            String l = c.in.readLine();
            if (l == null) c.server.clientClosed.set(true);
        } catch (IOException ignored) {
            // A reset also means the client closed.
            c.server.clientClosed.set(true);
        }
    }
}
