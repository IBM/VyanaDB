package com.vyanadb.jdbc;

import java.sql.*;
import java.util.List;
import java.util.Map;

/**
 * ResultSetMetaData for VyanaDB result sets.
 * Infers SQL types from string values (best-effort).
 */
public class VyanaResultSetMetaData implements ResultSetMetaData {

    private final List<String>              columns;
    private final List<Map<String, Object>> rows;

    VyanaResultSetMetaData(List<String> columns, List<Map<String, Object>> rows) {
        this.columns = columns;
        this.rows    = rows;
    }

    @Override public int    getColumnCount() throws SQLException { return columns.size(); }
    @Override public String getColumnName(int col)       throws SQLException { return col(col); }
    @Override public String getColumnLabel(int col)      throws SQLException { return col(col); }
    @Override public String getColumnClassName(int col)  throws SQLException { return "java.lang.String"; }
    @Override public String getTableName(int col)        throws SQLException { return ""; }
    @Override public String getSchemaName(int col)       throws SQLException { return ""; }
    @Override public String getCatalogName(int col)      throws SQLException { return ""; }
    @Override public boolean isAutoIncrement(int col)    throws SQLException { return false; }
    @Override public boolean isCaseSensitive(int col)    throws SQLException { return false; }
    @Override public boolean isSearchable(int col)       throws SQLException { return true; }
    @Override public boolean isCurrency(int col)         throws SQLException { return false; }
    @Override public int     isNullable(int col)         throws SQLException { return columnNullableUnknown; }
    @Override public boolean isSigned(int col)           throws SQLException { return false; }
    @Override public boolean isReadOnly(int col)         throws SQLException { return true; }
    @Override public boolean isWritable(int col)         throws SQLException { return false; }
    @Override public boolean isDefinitelyWritable(int col) throws SQLException { return false; }

    @Override
    public int getColumnType(int col) throws SQLException {
        // Peek at first row to guess type
        if (!rows.isEmpty()) {
            Object v = rows.get(0).get(col(col));
            if (v instanceof Number) return Types.DOUBLE;
            if (v instanceof Boolean) return Types.BOOLEAN;
        }
        return Types.VARCHAR;
    }

    @Override
    public String getColumnTypeName(int col) throws SQLException {
        switch (getColumnType(col)) {
            case Types.DOUBLE:  return "DOUBLE";
            case Types.BOOLEAN: return "BOOLEAN";
            default:            return "VARCHAR";
        }
    }

    @Override public int getColumnDisplaySize(int col) throws SQLException { return 256; }
    @Override public int getPrecision(int col)         throws SQLException { return 0; }
    @Override public int getScale(int col)             throws SQLException { return 0; }

    @Override public <T> T unwrap(Class<T> iface) throws SQLException {
        if (iface.isInstance(this)) return iface.cast(this);
        throw new SQLException("Cannot unwrap to " + iface.getName());
    }
    @Override public boolean isWrapperFor(Class<?> iface) throws SQLException { return iface.isInstance(this); }

    private String col(int index) throws SQLException {
        if (index < 1 || index > columns.size()) throw new SQLException("Column index out of range: " + index);
        return columns.get(index - 1);
    }
}
