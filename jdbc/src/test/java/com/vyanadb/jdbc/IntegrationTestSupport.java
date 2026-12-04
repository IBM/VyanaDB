package com.vyanadb.jdbc;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Comparator;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * Starts the real {@code vyanadb} binary in TCP-server mode on a free port
 * with a fresh data directory, for end-to-end driver tests.
 *
 * The binary is located (first match wins) via:
 *   1. system property / env var  {@code vyanadb.bin} / {@code VYANADB_BIN}
 *   2. {@code ../target/debug/vyanadb}, then {@code ../target/release/vyanadb}
 *      relative to the jdbc/ module.
 * When none exists, {@link #find()} is empty and the integration tests are
 * skipped (JUnit assumption) instead of failing.
 */
final class IntegrationTestSupport implements AutoCloseable {

    final int  port;
    final Path dataDir;
    private final Process process;

    static Optional<Path> find() {
        String explicit = System.getProperty("vyanadb.bin", System.getenv("VYANADB_BIN"));
        if (explicit != null && !explicit.isEmpty()) {
            Path p = Paths.get(explicit);
            return Files.isExecutable(p) ? Optional.of(p) : Optional.empty();
        }
        Path base = Paths.get("").toAbsolutePath();               // .../jdbc when run by Maven
        for (Path root : new Path[] {base.resolve(".."), base}) {
            for (String profile : new String[] {"debug", "release"}) {
                Path p = root.resolve("target").resolve(profile).resolve("vyanadb").normalize();
                if (Files.isExecutable(p)) return Optional.of(p);
            }
        }
        return Optional.empty();
    }

    static IntegrationTestSupport start(Path binary) throws IOException, InterruptedException {
        return new IntegrationTestSupport(binary);
    }

    private IntegrationTestSupport(Path binary) throws IOException, InterruptedException {
        this.port    = freePort();
        this.dataDir = Files.createTempDirectory("vyanadb_jdbc_it_");
        Process init = new ProcessBuilder(
            binary.toString(),
            "--data-dir",         dataDir.toString(),
            "--user",             "vyana",
            "--query",            "CREATE USER admin WITH PASSWORD 'admin' SUPERUSER;"
        ).start();
        init.waitFor();

        ProcessBuilder pb = new ProcessBuilder(
            binary.toString(),
            "--data-dir",         dataDir.toString(),
            "--server",
            "--host",             "127.0.0.1",
            "--port",             Integer.toString(port),
            "--segment-size",     "dev",
            "--buffer-pool-size", "500",
            "--cache-size",       "2");
        pb.redirectErrorStream(true);
        pb.redirectOutput(ProcessBuilder.Redirect.DISCARD);
        this.process = pb.start();

        long deadline = System.currentTimeMillis() + 15_000;
        while (true) {
            try (Socket s = new Socket()) {
                s.connect(new InetSocketAddress("127.0.0.1", port), 200);
                break;
            } catch (IOException notYet) {
                if (!process.isAlive()) throw new IOException("vyanadb exited during startup");
                if (System.currentTimeMillis() > deadline) {
                    process.destroyForcibly();
                    throw new IOException("vyanadb did not start within 15 s");
                }
                Thread.sleep(50);
            }
        }
    }

    String url() { return "jdbc:vyanadb://127.0.0.1:" + port + "/vyanadb"; }

    private static int freePort() throws IOException {
        try (ServerSocket ss = new ServerSocket(0)) {
            return ss.getLocalPort();
        }
    }

    @Override public void close() throws IOException {
        process.destroy();
        try {
            if (!process.waitFor(5, java.util.concurrent.TimeUnit.SECONDS)) process.destroyForcibly();
        } catch (InterruptedException e) {
            process.destroyForcibly();
            Thread.currentThread().interrupt();
        }
        try (Stream<Path> w = Files.walk(dataDir)) {
            w.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
        }
    }
}
