package com.vyanadb.jdbc;

import java.util.*;

/**
 * Minimal JSON parser for the VyanaDB wire protocol response format.
 *
 * VyanaDB server emits exactly one line per response:
 *   {"success":bool,"message":"...","rows_affected":N,"rows":[{...},{...}]}
 *
 * This parser handles:
 *   - Objects  {}
 *   - Arrays   []
 *   - Strings  "..." (with \" and \\ escapes)
 *   - Numbers  (integer and floating-point)
 *   - Booleans true / false
 *   - null
 *
 * It is intentionally minimal — no schema validation, no formatting, no
 * streaming.  The only external dependency is the Java standard library.
 *
 * Type 4 JDBC compliance: this class replaces org.json entirely so the
 * driver JAR has zero third-party dependencies.
 */
public final class Json {

    /** Sentinel for JSON null values stored in maps/lists. */
    public static final Object NULL = new Object() {
        @Override public String toString() { return "null"; }
    };

    // ── Public parse entry point ──────────────────────────────────────────────

    /**
     * Parse a JSON string and return the root value.
     * Returns one of: Map, List, String, Long, Double, Boolean, or NULL.
     */
    public static Object parse(String json) {
        if (json == null) throw new IllegalArgumentException("null JSON input");
        Parser p = new Parser(json.trim());
        return p.readValue();
    }

    /** Convenience: parse and cast to Map. */
    @SuppressWarnings("unchecked")
    public static Map<String, Object> parseObject(String json) {
        Object v = parse(json);
        if (v instanceof Map) return (Map<String, Object>) v;
        throw new IllegalArgumentException("Expected JSON object, got: " + (v == null ? "null" : v.getClass()));
    }

    // ── Accessors (null-safe) ─────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    public static boolean optBoolean(Map<String, Object> obj, String key, boolean def) {
        Object v = obj.get(key);
        if (v == null || v == NULL) return def;
        if (v instanceof Boolean) return (Boolean) v;
        return Boolean.parseBoolean(v.toString());
    }

    public static String optString(Map<String, Object> obj, String key, String def) {
        Object v = obj.get(key);
        if (v == null || v == NULL) return def;
        return v.toString();
    }

    public static int optInt(Map<String, Object> obj, String key, int def) {
        Object v = obj.get(key);
        if (v == null || v == NULL) return def;
        if (v instanceof Number) return ((Number) v).intValue();
        try { return Integer.parseInt(v.toString()); } catch (NumberFormatException e) { return def; }
    }

    @SuppressWarnings("unchecked")
    public static List<Object> optArray(Map<String, Object> obj, String key) {
        Object v = obj.get(key);
        if (v instanceof List) return (List<Object>) v;
        return Collections.emptyList();
    }

    // ── Parser ────────────────────────────────────────────────────────────────

    private static final class Parser {
        private final String s;
        private int pos;

        Parser(String s) { this.s = s; }

        Object readValue() {
            skipWs();
            if (pos >= s.length()) throw new IllegalArgumentException("Unexpected end of JSON");
            char c = s.charAt(pos);
            if (c == '{') return readObject();
            if (c == '[') return readArray();
            if (c == '"') return readString();
            if (c == 't') return readLiteral("true",  Boolean.TRUE);
            if (c == 'f') return readLiteral("false", Boolean.FALSE);
            if (c == 'n') return readLiteral("null",  NULL);
            if (c == '-' || Character.isDigit(c)) return readNumber();
            throw new IllegalArgumentException("Unexpected char '" + c + "' at pos " + pos);
        }

        private Map<String, Object> readObject() {
            expect('{');
            Map<String, Object> map = new LinkedHashMap<>();
            skipWs();
            if (peek() == '}') { pos++; return map; }
            while (true) {
                skipWs();
                String key = readString();
                skipWs();
                expect(':');
                Object val = readValue();
                map.put(key, val);
                skipWs();
                char next = peek();
                if (next == '}') { pos++; break; }
                if (next == ',') { pos++; continue; }
                throw new IllegalArgumentException("Expected ',' or '}' at pos " + pos);
            }
            return map;
        }

        private List<Object> readArray() {
            expect('[');
            List<Object> list = new ArrayList<>();
            skipWs();
            if (peek() == ']') { pos++; return list; }
            while (true) {
                list.add(readValue());
                skipWs();
                char next = peek();
                if (next == ']') { pos++; break; }
                if (next == ',') { pos++; continue; }
                throw new IllegalArgumentException("Expected ',' or ']' at pos " + pos);
            }
            return list;
        }

        private String readString() {
            expect('"');
            StringBuilder sb = new StringBuilder();
            while (pos < s.length()) {
                char c = s.charAt(pos++);
                if (c == '"') return sb.toString();
                if (c == '\\') {
                    if (pos >= s.length()) break;
                    char esc = s.charAt(pos++);
                    switch (esc) {
                        case '"':  sb.append('"');  break;
                        case '\\': sb.append('\\'); break;
                        case '/':  sb.append('/');  break;
                        case 'n':  sb.append('\n'); break;
                        case 'r':  sb.append('\r'); break;
                        case 't':  sb.append('\t'); break;
                        case 'b':  sb.append('\b'); break;
                        case 'f':  sb.append('\f'); break;
                        case 'u':
                            String hex = s.substring(pos, Math.min(pos + 4, s.length()));
                            sb.append((char) Integer.parseInt(hex, 16));
                            pos += 4;
                            break;
                        default:   sb.append(esc);
                    }
                } else {
                    sb.append(c);
                }
            }
            throw new IllegalArgumentException("Unterminated string");
        }

        private Number readNumber() {
            int start = pos;
            if (pos < s.length() && s.charAt(pos) == '-') pos++;
            while (pos < s.length() && Character.isDigit(s.charAt(pos))) pos++;
            boolean isFloat = false;
            if (pos < s.length() && s.charAt(pos) == '.') {
                isFloat = true; pos++;
                while (pos < s.length() && Character.isDigit(s.charAt(pos))) pos++;
            }
            if (pos < s.length() && (s.charAt(pos) == 'e' || s.charAt(pos) == 'E')) {
                isFloat = true; pos++;
                if (pos < s.length() && (s.charAt(pos) == '+' || s.charAt(pos) == '-')) pos++;
                while (pos < s.length() && Character.isDigit(s.charAt(pos))) pos++;
            }
            String num = s.substring(start, pos);
            if (isFloat) return Double.parseDouble(num);
            try { return Long.parseLong(num); }
            catch (NumberFormatException e) { return Double.parseDouble(num); }
        }

        private Object readLiteral(String literal, Object value) {
            if (s.startsWith(literal, pos)) { pos += literal.length(); return value; }
            throw new IllegalArgumentException("Expected '" + literal + "' at pos " + pos);
        }

        private void expect(char c) {
            if (pos >= s.length() || s.charAt(pos) != c)
                throw new IllegalArgumentException("Expected '" + c + "' at pos " + pos + " but got " + (pos < s.length() ? s.charAt(pos) : "EOF"));
            pos++;
        }

        private char peek() {
            skipWs();
            return pos < s.length() ? s.charAt(pos) : 0;
        }

        private void skipWs() {
            while (pos < s.length() && s.charAt(pos) <= ' ') pos++;
        }
    }
}
