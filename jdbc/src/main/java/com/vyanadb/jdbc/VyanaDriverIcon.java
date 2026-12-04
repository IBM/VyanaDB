package com.vyanadb.jdbc;

import java.io.InputStream;
import java.net.URL;

/**
 * Provides access to the VyanaDB logo icons bundled inside the JAR.
 *
 * Icons are located at:
 *   icons/vyanadb.png     — 64×64  (Driver Manager, connection wizard)
 *   icons/vyanadb_32.png  — 32×32  (toolbar)
 *   icons/vyanadb_16.png  — 16×16  (Database Navigator tree nodes)
 *
 * In DBeaver Driver Manager, after adding the JAR under Libraries, set the
 * Icon field to the 64px icon path inside the JAR:
 *
 *   icons/vyanadb.png
 *
 * DBeaver will load it as a classpath resource from the driver JAR.
 */
public final class VyanaDriverIcon {

    private VyanaDriverIcon() {}

    public static final String ICON_64 = "icons/vyanadb.png";
    public static final String ICON_32 = "icons/vyanadb_32.png";
    public static final String ICON_16 = "icons/vyanadb_16.png";

    /** Returns the 64×64 icon stream, or {@code null} if not found. */
    public static InputStream getIconStream() {
        return stream(ICON_64);
    }

    /** Returns an icon stream by size (16, 32, or 64). Defaults to 64. */
    public static InputStream getIconStream(int size) {
        if (size <= 16) return stream(ICON_16);
        if (size <= 32) return stream(ICON_32);
        return stream(ICON_64);
    }

    /** Returns the 64×64 icon URL, or {@code null} if not found. */
    public static URL getIconURL() {
        return url(ICON_64);
    }

    private static InputStream stream(String path) {
        return VyanaDriverIcon.class.getClassLoader().getResourceAsStream(path);
    }

    private static URL url(String path) {
        return VyanaDriverIcon.class.getClassLoader().getResource(path);
    }
}
