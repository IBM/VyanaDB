package com.vyanadb.jdbc;

import java.io.*;
import java.math.BigDecimal;
import java.net.URL;
import java.sql.*;
import java.sql.Date;
import java.util.*;

/**
 * VyanaDB PreparedStatement.
 *
 * Parameters are collected as strings and substituted client-side before
 * sending to the server (server-side binding is not yet supported).
 */
public class VyanaPreparedStatement extends VyanaStatement implements PreparedStatement {

    private final String   template;
    private final Object[] params;
    private final int      paramCount;

    public VyanaPreparedStatement(VyanaConnection conn, String sql) throws SQLException {
        super(conn);
        this.template   = sql;
        this.paramCount = countParams(sql);
        this.params     = new Object[paramCount];
    }

    // ── Binding ───────────────────────────────────────────────────────────────

    @Override public void setNull(int i, int sqlType)                  throws SQLException { set(i, null); }
    @Override public void setNull(int i, int sqlType, String typeName) throws SQLException { set(i, null); }
    @Override public void setBoolean(int i, boolean x)   throws SQLException { set(i, x); }
    @Override public void setByte(int i, byte x)         throws SQLException { set(i, x); }
    @Override public void setShort(int i, short x)       throws SQLException { set(i, x); }
    @Override public void setInt(int i, int x)           throws SQLException { set(i, x); }
    @Override public void setLong(int i, long x)         throws SQLException { set(i, x); }
    @Override public void setFloat(int i, float x)       throws SQLException { set(i, x); }
    @Override public void setDouble(int i, double x)     throws SQLException { set(i, x); }
    @Override public void setBigDecimal(int i, BigDecimal x) throws SQLException { set(i, x); }
    @Override public void setString(int i, String x)     throws SQLException { set(i, x); }
    @Override public void setDate(int i, Date x)         throws SQLException { set(i, x == null ? null : x.toString()); }
    @Override public void setDate(int i, Date x, Calendar cal) throws SQLException { setDate(i, x); }
    @Override public void setTime(int i, Time x)         throws SQLException { set(i, x == null ? null : x.toString()); }
    @Override public void setTime(int i, Time x, Calendar cal) throws SQLException { setTime(i, x); }
    @Override public void setTimestamp(int i, Timestamp x) throws SQLException { set(i, x == null ? null : x.toString()); }
    @Override public void setTimestamp(int i, Timestamp x, Calendar cal) throws SQLException { setTimestamp(i, x); }
    @Override public void setObject(int i, Object x)     throws SQLException { set(i, x); }
    @Override public void setObject(int i, Object x, int targetSqlType) throws SQLException { set(i, x); }
    @Override public void setObject(int i, Object x, int targetSqlType, int scaleOrLength) throws SQLException { set(i, x); }
    @Override public void setBytes(int i, byte[] x)      throws SQLException { set(i, x == null ? null : Base64.getEncoder().encodeToString(x)); }
    @Override public void setURL(int i, URL x)           throws SQLException { set(i, x == null ? null : x.toString()); }

    @Override public void setRef(int i, Ref x)           throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setBlob(int i, Blob x)         throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setBlob(int i, InputStream x)  throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setBlob(int i, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setClob(int i, Clob x)         throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setClob(int i, Reader x)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setClob(int i, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setArray(int i, Array x)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setRowId(int i, RowId x)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setNString(int i, String x)    throws SQLException { setString(i, x); }
    @Override public void setNClob(int i, NClob x)       throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setNClob(int i, Reader x)      throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setNClob(int i, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setSQLXML(int i, SQLXML x)     throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setNCharacterStream(int i, Reader x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setNCharacterStream(int i, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setCharacterStream(int i, Reader x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setCharacterStream(int i, Reader x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setCharacterStream(int i, Reader x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setBinaryStream(int i, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setBinaryStream(int i, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setBinaryStream(int i, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setAsciiStream(int i, InputStream x) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setAsciiStream(int i, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setAsciiStream(int i, InputStream x, long len) throws SQLException { throw new SQLFeatureNotSupportedException(); }
    @Override public void setUnicodeStream(int i, InputStream x, int len) throws SQLException { throw new SQLFeatureNotSupportedException(); }

    // ── Execute ───────────────────────────────────────────────────────────────

    @Override
    public ResultSet executeQuery() throws SQLException {
        return executeQuery(buildSql());
    }

    @Override
    public int executeUpdate() throws SQLException {
        return executeUpdate(buildSql());
    }

    @Override
    public boolean execute() throws SQLException {
        return execute(buildSql());
    }

    @Override
    public void clearParameters() throws SQLException {
        Arrays.fill(params, null);
    }

    // ── Metadata (not supported) ──────────────────────────────────────────────

    @Override
    public ResultSetMetaData getMetaData() throws SQLException {
        return null; // not available before execution
    }

    @Override
    public ParameterMetaData getParameterMetaData() throws SQLException {
        throw new SQLFeatureNotSupportedException("ParameterMetaData not supported");
    }

    // ── Batch ─────────────────────────────────────────────────────────────────

    @Override
    public void addBatch() throws SQLException {
        throw new SQLFeatureNotSupportedException("Batch not supported");
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private void set(int index, Object value) throws SQLException {
        if (index < 1 || index > paramCount) {
            throw new SQLException("Parameter index out of range: " + index);
        }
        params[index - 1] = value;
    }

    /** Substitute all '?' placeholders with their bound values. */
    private String buildSql() throws SQLException {
        StringBuilder sb  = new StringBuilder();
        int paramIdx      = 0;
        boolean inString  = false;
        char[]  chars     = template.toCharArray();

        for (int i = 0; i < chars.length; i++) {
            char c = chars[i];
            if (c == '\'' && !inString) { inString = true;  sb.append(c); }
            else if (c == '\'' && inString) { inString = false; sb.append(c); }
            else if (c == '?' && !inString) {
                if (paramIdx >= paramCount) throw new SQLException("Too many parameters");
                sb.append(formatValue(params[paramIdx++]));
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    /** Render a bound parameter as a SQL literal. */
    private String formatValue(Object val) {
        if (val == null) return "NULL";
        if (val instanceof Boolean) return ((Boolean) val) ? "1" : "0";
        if (val instanceof Number)  return val.toString();
        // String / date / time: wrap in single quotes, escape embedded quotes
        String s = val.toString().replace("'", "''");
        return "'" + s + "'";
    }

    private static int countParams(String sql) {
        int count    = 0;
        boolean inStr = false;
        for (char c : sql.toCharArray()) {
            if (c == '\'') inStr = !inStr;
            else if (c == '?' && !inStr) count++;
        }
        return count;
    }
}
