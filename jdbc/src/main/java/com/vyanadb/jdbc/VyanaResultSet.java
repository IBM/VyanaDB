package com.vyanadb.jdbc;

import java.io.InputStream;
import java.io.Reader;
import java.math.BigDecimal;
import java.net.URL;
import java.sql.*;
import java.sql.Date;
import java.util.*;

/**
 * VyanaDB ResultSet.
 *
 * Backed by an in-memory list of rows built from the server's JSON response.
 * Each row is an ordered map of column-name → string value.
 *
 * The server returns two kinds of rows:
 *   - SELECT rows: {"col1":"val1","col2":"val2",...}
 *   - SHOW/DESCRIBE rows: {"name":"col","type":"INTEGER NOT NULL"}
 */
public class VyanaResultSet implements ResultSet {

    private final List<String>              columns;   // ordered column names
    private final List<Map<String, Object>> rows;
    private final VyanaStatement            stmt;

    private int     cursor    = -1;   // before first row
    private boolean closed    = false;
    private boolean wasNull   = false;

    // ── Factories ─────────────────────────────────────────────────────────────

    static VyanaResultSet fromResponse(Map<String, Object> resp, VyanaStatement stmt) {
        List<Map<String, Object>> rows = VyanaWire.unpackRows(resp);

        // Derive column order from first row, or empty
        List<String> cols = new ArrayList<>();
        if (!rows.isEmpty()) {
            cols.addAll(rows.get(0).keySet());
        }
        return new VyanaResultSet(cols, rows, stmt);
    }

    static VyanaResultSet empty(VyanaStatement stmt) {
        return new VyanaResultSet(Collections.emptyList(), Collections.emptyList(), stmt);
    }

    /** Create a single-column ResultSet from a plain string list (for metadata queries). */
    static VyanaResultSet ofStrings(String columnName, List<String> values, VyanaStatement stmt) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (String v : values) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put(columnName, v);
            rows.add(row);
        }
        return new VyanaResultSet(Collections.singletonList(columnName), rows, stmt);
    }

    /** Build from explicit columns + rows (used by DatabaseMetaData). */
    static VyanaResultSet of(List<String> columns, List<Map<String, Object>> rows, VyanaStatement stmt) {
        return new VyanaResultSet(columns, rows, stmt);
    }

    private VyanaResultSet(List<String> columns, List<Map<String, Object>> rows, VyanaStatement stmt) {
        this.columns = columns;
        this.rows    = rows;
        this.stmt    = stmt;
    }

    // ── Navigation ────────────────────────────────────────────────────────────

    @Override public boolean next()              throws SQLException { checkOpen(); return ++cursor < rows.size(); }
    @Override public boolean isFirst()           throws SQLException { checkOpen(); return cursor == 0 && !rows.isEmpty(); }
    @Override public boolean isLast()            throws SQLException { checkOpen(); return cursor == rows.size() - 1; }
    @Override public boolean isBeforeFirst()     throws SQLException { checkOpen(); return cursor < 0; }
    @Override public boolean isAfterLast()       throws SQLException { checkOpen(); return cursor >= rows.size(); }
    @Override public void    beforeFirst()       throws SQLException { checkOpen(); cursor = -1; }
    @Override public void    afterLast()         throws SQLException { checkOpen(); cursor = rows.size(); }
    @Override public boolean first()             throws SQLException { checkOpen(); if (rows.isEmpty()) return false; cursor = 0; return true; }
    @Override public boolean last()              throws SQLException { checkOpen(); if (rows.isEmpty()) return false; cursor = rows.size() - 1; return true; }
    @Override public int     getRow()            throws SQLException { checkOpen(); return cursor >= 0 && cursor < rows.size() ? cursor + 1 : 0; }
    @Override public boolean absolute(int row)   throws SQLException { checkOpen(); cursor = row > 0 ? row - 1 : rows.size() + row; return cursor >= 0 && cursor < rows.size(); }
    @Override public boolean relative(int rows)  throws SQLException { return absolute(cursor + 1 + rows); }
    @Override public boolean previous()          throws SQLException { checkOpen(); if (cursor <= 0) { cursor = -1; return false; } cursor--; return true; }

    // ── Value retrieval — by index ────────────────────────────────────────────

    @Override
    public String getString(int col) throws SQLException {
        Object v = value(col);
        if (v == null) return null;
        return v.toString();
    }

    @Override
    public String getString(String col) throws SQLException {
        Object v = value(col);
        if (v == null) return null;
        return v.toString();
    }

    @Override public boolean    getBoolean(int col)    throws SQLException { String s = getString(col); return s != null && (s.equals("1") || s.equalsIgnoreCase("true")); }
    @Override public byte       getByte(int col)       throws SQLException { String s = getString(col); return s == null ? 0 : Byte.parseByte(s); }
    @Override public short      getShort(int col)      throws SQLException { String s = getString(col); return s == null ? 0 : Short.parseShort(s); }
    @Override public int        getInt(int col)        throws SQLException { String s = getString(col); return s == null ? 0 : Integer.parseInt(s); }
    @Override public long       getLong(int col)       throws SQLException { String s = getString(col); return s == null ? 0 : Long.parseLong(s); }
    @Override public float      getFloat(int col)      throws SQLException { String s = getString(col); return s == null ? 0 : Float.parseFloat(s); }
    @Override public double     getDouble(int col)     throws SQLException { String s = getString(col); return s == null ? 0 : Double.parseDouble(s); }
    @Override public BigDecimal getBigDecimal(int col) throws SQLException { String s = getString(col); return s == null ? null : new BigDecimal(s); }
    @Override public BigDecimal getBigDecimal(int col, int scale) throws SQLException { BigDecimal d = getBigDecimal(col); return d == null ? null : d.setScale(scale, BigDecimal.ROUND_HALF_UP); }
    @Override public byte[]     getBytes(int col)      throws SQLException { String s = getString(col); return s == null ? null : s.getBytes(); }
    @Override public Date       getDate(int col)       throws SQLException { String s = getString(col); return s == null ? null : Date.valueOf(s.length() > 10 ? s.substring(0, 10) : s); }
    @Override public Time       getTime(int col)       throws SQLException { String s = getString(col); return s == null ? null : Time.valueOf(s); }
    @Override public Timestamp  getTimestamp(int col)  throws SQLException { String s = getString(col); return s == null ? null : Timestamp.valueOf(s); }
    @Override public Object     getObject(int col)     throws SQLException { return getString(col); }

    // ── Value retrieval — by name ─────────────────────────────────────────────

    @Override public boolean    getBoolean(String col)    throws SQLException { return getBoolean(findColumn(col)); }
    @Override public byte       getByte(String col)       throws SQLException { return getByte(findColumn(col)); }
    @Override public short      getShort(String col)      throws SQLException { return getShort(findColumn(col)); }
    @Override public int        getInt(String col)        throws SQLException { return getInt(findColumn(col)); }
    @Override public long       getLong(String col)       throws SQLException { return getLong(findColumn(col)); }
    @Override public float      getFloat(String col)      throws SQLException { return getFloat(findColumn(col)); }
    @Override public double     getDouble(String col)     throws SQLException { return getDouble(findColumn(col)); }
    @Override public BigDecimal getBigDecimal(String col) throws SQLException { return getBigDecimal(findColumn(col)); }
    @Override public BigDecimal getBigDecimal(String col, int scale) throws SQLException { return getBigDecimal(findColumn(col), scale); }
    @Override public byte[]     getBytes(String col)      throws SQLException { return getBytes(findColumn(col)); }
    @Override public Date       getDate(String col)       throws SQLException { return getDate(findColumn(col)); }
    @Override public Date       getDate(String col, Calendar cal) throws SQLException { return getDate(col); }
    @Override public Date       getDate(int col, Calendar cal) throws SQLException { return getDate(col); }
    @Override public Time       getTime(String col)       throws SQLException { return getTime(findColumn(col)); }
    @Override public Time       getTime(String col, Calendar cal) throws SQLException { return getTime(col); }
    @Override public Time       getTime(int col, Calendar cal) throws SQLException { return getTime(col); }
    @Override public Timestamp  getTimestamp(String col)  throws SQLException { return getTimestamp(findColumn(col)); }
    @Override public Timestamp  getTimestamp(String col, Calendar cal) throws SQLException { return getTimestamp(col); }
    @Override public Timestamp  getTimestamp(int col, Calendar cal) throws SQLException { return getTimestamp(col); }
    @Override public Object     getObject(String col)     throws SQLException { return getString(col); }
    @Override public Object     getObject(int col, Map<String, Class<?>> map) throws SQLException { return getObject(col); }
    @Override public Object     getObject(String col, Map<String, Class<?>> map) throws SQLException { return getObject(col); }
    @Override public <T> T      getObject(int col, Class<T> type) throws SQLException { return type.cast(getObject(col)); }
    @Override public <T> T      getObject(String col, Class<T> type) throws SQLException { return type.cast(getObject(col)); }

    // ── Metadata ──────────────────────────────────────────────────────────────

    @Override
    public ResultSetMetaData getMetaData() throws SQLException {
        return new VyanaResultSetMetaData(columns, rows);
    }

    @Override
    public int findColumn(String columnLabel) throws SQLException {
        for (int i = 0; i < columns.size(); i++) {
            if (columns.get(i).equalsIgnoreCase(columnLabel)) return i + 1;
        }
        throw new SQLException("Column not found: " + columnLabel);
    }

    @Override public boolean wasNull() throws SQLException { return wasNull; }

    // ── Lifecycle ─────────────────────────────────────────────────────────────

    @Override
    public void close() throws SQLException { closed = true; }

    @Override
    public boolean isClosed() throws SQLException { return closed; }

    // ── Unsupported / boilerplate ─────────────────────────────────────────────

    @Override public Statement      getStatement() throws SQLException { return stmt; }
    @Override public SQLWarning     getWarnings()  throws SQLException { return null; }
    @Override public void           clearWarnings()throws SQLException {}
    @Override public String         getCursorName()throws SQLException { return null; }
    @Override public int            getType()      throws SQLException { return TYPE_FORWARD_ONLY; }
    @Override public int            getConcurrency()throws SQLException{ return CONCUR_READ_ONLY; }
    @Override public int            getHoldability()throws SQLException{ return CLOSE_CURSORS_AT_COMMIT; }
    @Override public int            getFetchDirection()throws SQLException { return FETCH_FORWARD; }
    @Override public void           setFetchDirection(int d)throws SQLException {}
    @Override public int            getFetchSize() throws SQLException { return 0; }
    @Override public void           setFetchSize(int r)throws SQLException {}
    @Override public boolean        rowUpdated()   throws SQLException { return false; }
    @Override public boolean        rowInserted()  throws SQLException { return false; }
    @Override public boolean        rowDeleted()   throws SQLException { return false; }
    @Override public void           insertRow()    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void           updateRow()    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void           deleteRow()    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void           refreshRow()   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void           cancelRowUpdates() throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void           moveToInsertRow()   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void           moveToCurrentRow()  throws SQLException {}

    @Override public void updateNull(int i)              throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBoolean(int i, boolean x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateByte(int i, byte x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateShort(int i, short x)    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateInt(int i, int x)        throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateLong(int i, long x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateFloat(int i, float x)    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateDouble(int i, double x)  throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBigDecimal(int i, BigDecimal x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateString(int i, String x)  throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBytes(int i, byte[] x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateDate(int i, Date x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateTime(int i, Time x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateTimestamp(int i, Timestamp x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNull(String col)              throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBoolean(String col, boolean x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateByte(String col, byte x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateShort(String col, short x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateInt(String col, int x)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateLong(String col, long x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateFloat(String col, float x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateDouble(String col, double x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBigDecimal(String col, BigDecimal x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateString(String col, String x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBytes(String col, byte[] x)  throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateDate(String col, Date x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateTime(String col, Time x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateTimestamp(String col, Timestamp x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateObject(int col, Object x)    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateObject(int col, Object x, int scale) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateObject(String col, Object x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateObject(String col, Object x, int scale) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateRef(int col, Ref x)          throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateRef(String col, Ref x)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBlob(int col, Blob x)        throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBlob(String col, Blob x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBlob(int col, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBlob(int col, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBlob(String col, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBlob(String col, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateClob(int col, Clob x)        throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateClob(String col, Clob x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateClob(int col, Reader x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateClob(int col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateClob(String col, Reader x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateClob(String col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateArray(int col, Array x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateArray(String col, Array x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateRowId(int col, RowId x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateRowId(String col, RowId x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNString(int col, String x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNString(String col, String x)throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNClob(int col, NClob x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNClob(String col, NClob x)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNClob(int col, Reader x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNClob(int col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNClob(String col, Reader x)  throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNClob(String col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateSQLXML(int col, SQLXML x)    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateSQLXML(String col, SQLXML x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNCharacterStream(int col, Reader x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNCharacterStream(int col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNCharacterStream(String col, Reader x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateNCharacterStream(String col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateAsciiStream(int col, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateAsciiStream(int col, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateAsciiStream(int col, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateAsciiStream(String col, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateAsciiStream(String col, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateAsciiStream(String col, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBinaryStream(int col, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBinaryStream(int col, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBinaryStream(int col, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBinaryStream(String col, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBinaryStream(String col, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateBinaryStream(String col, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateCharacterStream(int col, Reader x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateCharacterStream(int col, Reader x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateCharacterStream(int col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateCharacterStream(String col, Reader x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateCharacterStream(String col, Reader x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void updateCharacterStream(String col, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }

    @Override public InputStream    getAsciiStream(int col)    throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public InputStream    getAsciiStream(String col) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public InputStream    getUnicodeStream(int col)  throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public InputStream    getUnicodeStream(String col)throws SQLException{ throw new SQLFeatureNotSupportedException(); }
    @Override public InputStream    getBinaryStream(int col)   throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public InputStream    getBinaryStream(String col)throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Reader         getCharacterStream(int col)throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Reader         getCharacterStream(String col)throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Reader         getNCharacterStream(int col)throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Reader         getNCharacterStream(String col)throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Blob           getBlob(int col)           throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Blob           getBlob(String col)        throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Clob           getClob(int col)           throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Clob           getClob(String col)        throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public NClob          getNClob(int col)          throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public NClob          getNClob(String col)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Array          getArray(int col)          throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Array          getArray(String col)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Ref            getRef(int col)            throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public Ref            getRef(String col)         throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public RowId          getRowId(int col)          throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public RowId          getRowId(String col)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public SQLXML         getSQLXML(int col)         throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public SQLXML         getSQLXML(String col)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public String         getNString(int col)        throws SQLException { return getString(col); }
    @Override public String         getNString(String col)     throws SQLException { return getString(col); }
    @Override public URL            getURL(int col)            throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public URL            getURL(String col)         throws SQLException { throw new SQLFeatureNotSupportedException(); }

    @Override
    public <T> T unwrap(Class<T> iface) throws SQLException {
        if (iface.isInstance(this)) return iface.cast(this);
        throw new SQLException("Cannot unwrap to " + iface.getName());
    }

    @Override
    public boolean isWrapperFor(Class<?> iface) throws SQLException {
        return iface.isInstance(this);
    }

    // ── Internal helpers ──────────────────────────────────────────────────────

    private void checkOpen() throws SQLException {
        if (closed) throw new SQLException("ResultSet is closed");
    }

    private Object value(int col) throws SQLException {
        checkOpen();
        if (cursor < 0 || cursor >= rows.size()) throw new SQLException("No current row");
        if (col < 1 || col > columns.size()) throw new SQLException("Column index out of range: " + col);
        Object v = rows.get(cursor).get(columns.get(col - 1));
        wasNull = (v == null);
        return v;
    }

    private Object value(String colName) throws SQLException {
        checkOpen();
        if (cursor < 0 || cursor >= rows.size()) throw new SQLException("No current row");
        // Case-insensitive lookup
        Map<String, Object> row = rows.get(cursor);
        for (Map.Entry<String, Object> e : row.entrySet()) {
            if (e.getKey().equalsIgnoreCase(colName)) {
                wasNull = (e.getValue() == null);
                return e.getValue();
            }
        }
        throw new SQLException("Column not found: " + colName);
    }
}
