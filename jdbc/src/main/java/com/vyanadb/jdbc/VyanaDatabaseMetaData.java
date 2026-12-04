package com.vyanadb.jdbc;

import java.sql.*;
import java.util.*;

/**
 * VyanaDB DatabaseMetaData.
 *
 * Implements the subset that DBeaver uses for:
 *   - Connection info panel
 *   - Schema/table/column tree navigation
 *   - SQL editor auto-complete
 *   - ER diagram / describe
 */
public class VyanaDatabaseMetaData implements DatabaseMetaData {

    private static final String PRODUCT_NAME    = "VyanaDB";
    private static final String PRODUCT_VERSION = "1.0.0";
    private static final String DRIVER_NAME     = "VyanaDB JDBC Driver";

    private final VyanaConnection conn;

    VyanaDatabaseMetaData(VyanaConnection conn) {
        this.conn = conn;
    }

    // ── Product info ──────────────────────────────────────────────────────────

    @Override public String  getDatabaseProductName()    throws SQLException { return PRODUCT_NAME; }
    @Override public String  getDatabaseProductVersion() throws SQLException { return PRODUCT_VERSION; }
    @Override public String  getDriverName()             throws SQLException { return DRIVER_NAME; }
    @Override public String  getDriverVersion()          throws SQLException { return VyanaDriver.MAJOR_VERSION + "." + VyanaDriver.MINOR_VERSION; }
    @Override public int     getDriverMajorVersion()                        { return VyanaDriver.MAJOR_VERSION; }
    @Override public int     getDriverMinorVersion()                        { return VyanaDriver.MINOR_VERSION; }
    @Override public int     getDatabaseMajorVersion()   throws SQLException { return 0; }
    @Override public int     getDatabaseMinorVersion()   throws SQLException { return 1; }
    @Override public int     getJDBCMajorVersion()       throws SQLException { return 4; }
    @Override public int     getJDBCMinorVersion()       throws SQLException { return 2; }
    @Override public String  getURL()                    throws SQLException { return "jdbc:vyanadb://" + conn.getHost() + ":" + conn.getPort(); }
    @Override public String  getUserName()               throws SQLException { return conn.getUser(); }

    // ── Capabilities ─────────────────────────────────────────────────────────

    @Override public boolean allProceduresAreCallable()          throws SQLException { return false; }
    @Override public boolean allTablesAreSelectable()            throws SQLException { return true; }
    @Override public boolean isReadOnly()                        throws SQLException { return false; }
    @Override public boolean nullsAreSortedHigh()                throws SQLException { return false; }
    @Override public boolean nullsAreSortedLow()                 throws SQLException { return true; }
    @Override public boolean nullsAreSortedAtStart()             throws SQLException { return false; }
    @Override public boolean nullsAreSortedAtEnd()               throws SQLException { return false; }
    @Override public boolean usesLocalFiles()                    throws SQLException { return true; }
    @Override public boolean usesLocalFilePerTable()             throws SQLException { return false; }
    @Override public boolean supportsMixedCaseIdentifiers()      throws SQLException { return false; }
    @Override public boolean storesUpperCaseIdentifiers()        throws SQLException { return false; }
    @Override public boolean storesLowerCaseIdentifiers()        throws SQLException { return true; }
    @Override public boolean storesMixedCaseIdentifiers()        throws SQLException { return false; }
    @Override public boolean supportsMixedCaseQuotedIdentifiers()throws SQLException { return true; }
    @Override public boolean storesUpperCaseQuotedIdentifiers()  throws SQLException { return false; }
    @Override public boolean storesLowerCaseQuotedIdentifiers()  throws SQLException { return false; }
    @Override public boolean storesMixedCaseQuotedIdentifiers()  throws SQLException { return true; }
    @Override public String  getIdentifierQuoteString()          throws SQLException { return "\""; }
    @Override public String  getSQLKeywords()                    throws SQLException { return ""; }
    @Override public String  getNumericFunctions()               throws SQLException { return ""; }
    @Override public String  getStringFunctions()                throws SQLException { return ""; }
    @Override public String  getSystemFunctions()                throws SQLException { return ""; }
    @Override public String  getTimeDateFunctions()              throws SQLException { return ""; }
    @Override public String  getSearchStringEscape()             throws SQLException { return "\\"; }
    @Override public String  getExtraNameCharacters()            throws SQLException { return "_"; }
    @Override public boolean supportsAlterTableWithAddColumn()   throws SQLException { return true; }
    @Override public boolean supportsAlterTableWithDropColumn()  throws SQLException { return true; }
    @Override public boolean supportsColumnAliasing()            throws SQLException { return true; }
    @Override public boolean nullPlusNonNullIsNull()             throws SQLException { return true; }
    @Override public boolean supportsConvert()                   throws SQLException { return false; }
    @Override public boolean supportsConvert(int fromType, int toType) throws SQLException { return false; }
    @Override public boolean supportsTableCorrelationNames()     throws SQLException { return false; }
    @Override public boolean supportsDifferentTableCorrelationNames() throws SQLException { return false; }
    @Override public boolean supportsExpressionsInOrderBy()      throws SQLException { return true; }
    @Override public boolean supportsOrderByUnrelated()          throws SQLException { return false; }
    @Override public boolean supportsGroupBy()                   throws SQLException { return true; }
    @Override public boolean supportsGroupByUnrelated()          throws SQLException { return false; }
    @Override public boolean supportsGroupByBeyondSelect()       throws SQLException { return false; }
    @Override public boolean supportsLikeEscapeClause()          throws SQLException { return false; }
    @Override public boolean supportsMultipleResultSets()        throws SQLException { return false; }
    @Override public boolean supportsMultipleTransactions()      throws SQLException { return false; }
    @Override public boolean supportsNonNullableColumns()        throws SQLException { return true; }
    @Override public boolean supportsMinimumSQLGrammar()         throws SQLException { return true; }
    @Override public boolean supportsCoreSQLGrammar()            throws SQLException { return false; }
    @Override public boolean supportsExtendedSQLGrammar()        throws SQLException { return false; }
    @Override public boolean supportsANSI92EntryLevelSQL()       throws SQLException { return false; }
    @Override public boolean supportsANSI92IntermediateSQL()     throws SQLException { return false; }
    @Override public boolean supportsANSI92FullSQL()             throws SQLException { return false; }
    @Override public boolean supportsIntegrityEnhancementFacility() throws SQLException { return false; }
    @Override public boolean supportsOuterJoins()                throws SQLException { return true; }
    @Override public boolean supportsFullOuterJoins()            throws SQLException { return true; }
    @Override public boolean supportsLimitedOuterJoins()         throws SQLException { return true; }
    @Override public String  getSchemaTerm()                     throws SQLException { return "schema"; }
    @Override public String  getProcedureTerm()                  throws SQLException { return "procedure"; }
    @Override public String  getCatalogTerm()                    throws SQLException { return "database"; }
    @Override public boolean isCatalogAtStart()                  throws SQLException { return false; }
    @Override public String  getCatalogSeparator()               throws SQLException { return "."; }
    @Override public boolean supportsSchemasInDataManipulation() throws SQLException { return true; }
    @Override public boolean supportsSchemasInProcedureCalls()   throws SQLException { return false; }
    @Override public boolean supportsSchemasInTableDefinitions() throws SQLException { return true; }
    @Override public boolean supportsSchemasInIndexDefinitions() throws SQLException { return true; }
    @Override public boolean supportsSchemasInPrivilegeDefinitions() throws SQLException { return false; }
    @Override public boolean supportsCatalogsInDataManipulation()throws SQLException { return false; }
    @Override public boolean supportsCatalogsInProcedureCalls()  throws SQLException { return false; }
    @Override public boolean supportsCatalogsInTableDefinitions()throws SQLException { return false; }
    @Override public boolean supportsCatalogsInIndexDefinitions()throws SQLException { return false; }
    @Override public boolean supportsCatalogsInPrivilegeDefinitions() throws SQLException { return false; }
    @Override public boolean supportsPositionedDelete()          throws SQLException { return false; }
    @Override public boolean supportsPositionedUpdate()          throws SQLException { return false; }
    @Override public boolean supportsSelectForUpdate()           throws SQLException { return false; }
    @Override public boolean supportsStoredProcedures()          throws SQLException { return false; }
    @Override public boolean supportsSubqueriesInComparisons()   throws SQLException { return false; }
    @Override public boolean supportsSubqueriesInExists()        throws SQLException { return false; }
    @Override public boolean supportsSubqueriesInIns()           throws SQLException { return false; }
    @Override public boolean supportsSubqueriesInQuantifieds()   throws SQLException { return false; }
    @Override public boolean supportsCorrelatedSubqueries()      throws SQLException { return false; }
    @Override public boolean supportsUnion()                     throws SQLException { return true; }
    @Override public boolean supportsUnionAll()                  throws SQLException { return true; }
    @Override public boolean supportsOpenCursorsAcrossCommit()   throws SQLException { return false; }
    @Override public boolean supportsOpenCursorsAcrossRollback() throws SQLException { return false; }
    @Override public boolean supportsOpenStatementsAcrossCommit()throws SQLException { return false; }
    @Override public boolean supportsOpenStatementsAcrossRollback() throws SQLException { return false; }
    @Override public int     getMaxBinaryLiteralLength()         throws SQLException { return 0; }
    @Override public int     getMaxCharLiteralLength()           throws SQLException { return 0; }
    @Override public int     getMaxColumnNameLength()            throws SQLException { return 128; }
    @Override public int     getMaxColumnsInGroupBy()            throws SQLException { return 0; }
    @Override public int     getMaxColumnsInIndex()              throws SQLException { return 8; }
    @Override public int     getMaxColumnsInOrderBy()            throws SQLException { return 0; }
    @Override public int     getMaxColumnsInSelect()             throws SQLException { return 0; }
    @Override public int     getMaxColumnsInTable()              throws SQLException { return 0; }
    @Override public int     getMaxConnections()                 throws SQLException { return 0; }
    @Override public int     getMaxCursorNameLength()            throws SQLException { return 0; }
    @Override public int     getMaxIndexLength()                 throws SQLException { return 0; }
    @Override public int     getMaxSchemaNameLength()            throws SQLException { return 128; }
    @Override public int     getMaxProcedureNameLength()         throws SQLException { return 0; }
    @Override public int     getMaxCatalogNameLength()           throws SQLException { return 0; }
    @Override public int     getMaxRowSize()                     throws SQLException { return 0; }
    @Override public boolean doesMaxRowSizeIncludeBlobs()        throws SQLException { return false; }
    @Override public int     getMaxStatementLength()             throws SQLException { return 0; }
    @Override public int     getMaxStatements()                  throws SQLException { return 0; }
    @Override public int     getMaxTableNameLength()             throws SQLException { return 128; }
    @Override public int     getMaxTablesInSelect()              throws SQLException { return 0; }
    @Override public int     getMaxUserNameLength()              throws SQLException { return 0; }
    @Override public int     getDefaultTransactionIsolation()    throws SQLException { return Connection.TRANSACTION_READ_COMMITTED; }
    @Override public boolean supportsTransactions()              throws SQLException { return false; }
    @Override public boolean supportsTransactionIsolationLevel(int level) throws SQLException { return false; }
    @Override public boolean supportsDataDefinitionAndDataManipulationTransactions() throws SQLException { return false; }
    @Override public boolean supportsDataManipulationTransactionsOnly() throws SQLException { return false; }
    @Override public boolean dataDefinitionCausesTransactionCommit() throws SQLException { return false; }
    @Override public boolean dataDefinitionIgnoredInTransactions() throws SQLException { return false; }
    @Override public boolean supportsResultSetType(int type)     throws SQLException { return type == ResultSet.TYPE_FORWARD_ONLY; }
    @Override public boolean supportsResultSetConcurrency(int type, int concurrency) throws SQLException { return concurrency == ResultSet.CONCUR_READ_ONLY; }
    @Override public boolean ownUpdatesAreVisible(int type)      throws SQLException { return false; }
    @Override public boolean ownDeletesAreVisible(int type)      throws SQLException { return false; }
    @Override public boolean ownInsertsAreVisible(int type)      throws SQLException { return false; }
    @Override public boolean othersUpdatesAreVisible(int type)   throws SQLException { return false; }
    @Override public boolean othersDeletesAreVisible(int type)   throws SQLException { return false; }
    @Override public boolean othersInsertsAreVisible(int type)   throws SQLException { return false; }
    @Override public boolean updatesAreDetected(int type)        throws SQLException { return false; }
    @Override public boolean deletesAreDetected(int type)        throws SQLException { return false; }
    @Override public boolean insertsAreDetected(int type)        throws SQLException { return false; }
    @Override public boolean supportsBatchUpdates()              throws SQLException { return false; }
    @Override public boolean supportsSavepoints()                throws SQLException { return false; }
    @Override public boolean supportsNamedParameters()           throws SQLException { return false; }
    @Override public boolean supportsMultipleOpenResults()       throws SQLException { return false; }
    @Override public boolean supportsGetGeneratedKeys()          throws SQLException { return false; }
    @Override public boolean supportsResultSetHoldability(int h) throws SQLException { return h == ResultSet.CLOSE_CURSORS_AT_COMMIT; }
    @Override public int     getResultSetHoldability()           throws SQLException { return ResultSet.CLOSE_CURSORS_AT_COMMIT; }
    @Override public int     getSQLStateType()                   throws SQLException { return sqlStateSQL; }
    @Override public boolean locatorsUpdateCopy()                throws SQLException { return false; }
    @Override public boolean supportsStatementPooling()          throws SQLException { return false; }
    @Override public RowIdLifetime getRowIdLifetime()            throws SQLException { return RowIdLifetime.ROWID_UNSUPPORTED; }
    @Override public boolean supportsStoredFunctionsUsingCallSyntax() throws SQLException { return false; }
    @Override public boolean autoCommitFailureClosesAllResultSets() throws SQLException { return false; }
    @Override public boolean generatedKeyAlwaysReturned()        throws SQLException { return false; }

    @Override public Connection getConnection() throws SQLException { return conn; }

    // ── Schema enumeration (DBeaver tree) ────────────────────────────────────

    @Override
    public ResultSet getSchemas() throws SQLException {
        return getSchemas(null, null);
    }

    @Override
    public ResultSet getSchemas(String catalog, String schemaPattern) throws SQLException {
        List<String>              colNames = Arrays.asList("TABLE_SCHEM", "TABLE_CATALOG");
        List<Map<String, Object>> rows     = new ArrayList<>();
        try {
            Map<String, Object> resp = conn.getWire().execute("SHOW SCHEMAS");
            for (Map<String, Object> row : VyanaWire.unpackRows(resp)) {
                String name = String.valueOf(row.getOrDefault("name", row.values().iterator().next()));
                if (schemaPattern != null && !matchesPattern(name, schemaPattern)) continue;
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("TABLE_SCHEM",   name);
                out.put("TABLE_CATALOG", conn.getDatabase());
                rows.add(out);
            }
        } catch (Exception e) {
            // If SHOW SCHEMAS fails return a single "public" schema
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("TABLE_SCHEM",   "public");
            out.put("TABLE_CATALOG", conn.getDatabase());
            rows.add(out);
        }
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    @Override
    public ResultSet getCatalogs() throws SQLException {
        List<String>              colNames = Collections.singletonList("TABLE_CAT");
        List<Map<String, Object>> rows     = new ArrayList<>();
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("TABLE_CAT", conn.getDatabase());
        rows.add(row);
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    // ── Table enumeration (DBeaver tree) ─────────────────────────────────────

    @Override
    public ResultSet getTables(String catalog, String schemaPattern,
                               String tableNamePattern, String[] types) throws SQLException {
        List<String> colNames = Arrays.asList(
            "TABLE_CAT","TABLE_SCHEM","TABLE_NAME","TABLE_TYPE",
            "REMARKS","TYPE_CAT","TYPE_SCHEM","TYPE_NAME",
            "SELF_REFERENCING_COL_NAME","REF_GENERATION"
        );
        List<Map<String, Object>> rows = new ArrayList<>();

        // Collect schema names to query.  When schemaPattern is null or '%' we
        // must enumerate ALL schemas; otherwise filter by the pattern.
        List<String> schemas = new ArrayList<>();
        try {
            Map<String, Object> sr = conn.getWire().execute("SHOW SCHEMAS");
            for (Map<String, Object> srow : VyanaWire.unpackRows(sr)) {
                String sname = String.valueOf(srow.getOrDefault("name", srow.values().iterator().next()));
                if (schemaPattern == null || matchesPattern(sname, schemaPattern)) {
                    schemas.add(sname);
                }
            }
        } catch (Exception ignored) {}
        if (schemas.isEmpty()) schemas.add("public");

        for (String schema : schemas) {
            try {
                Map<String, Object> resp = conn.getWire().execute("SHOW TABLES IN " + schema);
                for (Map<String, Object> row : VyanaWire.unpackRows(resp)) {
                    String tName = String.valueOf(row.values().iterator().next());
                    // Strip any schema prefix the server might include
                    int dot = tName.indexOf('.');
                    if (dot >= 0) tName = tName.substring(dot + 1);
                    if (tableNamePattern != null && !matchesPattern(tName, tableNamePattern)) continue;

                    Map<String, Object> out = new LinkedHashMap<>();
                    out.put("TABLE_CAT",                   conn.getDatabase());
                    out.put("TABLE_SCHEM",                 schema);
                    out.put("TABLE_NAME",                  tName);
                    out.put("TABLE_TYPE",                  "TABLE");
                    out.put("REMARKS",                     "");
                    out.put("TYPE_CAT",                    null);
                    out.put("TYPE_SCHEM",                  null);
                    out.put("TYPE_NAME",                   null);
                    out.put("SELF_REFERENCING_COL_NAME",   null);
                    out.put("REF_GENERATION",               null);
                    rows.add(out);
                }
            } catch (Exception ignored) {}
        }
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    @Override
    public ResultSet getTableTypes() throws SQLException {
        List<String>              colNames = Collections.singletonList("TABLE_TYPE");
        List<Map<String, Object>> rows     = new ArrayList<>();
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("TABLE_TYPE", "TABLE");
        rows.add(row);
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    // ── Column enumeration (DBeaver describe) ─────────────────────────────────

    @Override
    public ResultSet getColumns(String catalog, String schemaPattern,
                                String tableNamePattern, String columnNamePattern) throws SQLException {
        List<String> colNames = Arrays.asList(
            "TABLE_CAT","TABLE_SCHEM","TABLE_NAME","COLUMN_NAME",
            "DATA_TYPE","TYPE_NAME","COLUMN_SIZE","BUFFER_LENGTH",
            "DECIMAL_DIGITS","NUM_PREC_RADIX","NULLABLE","REMARKS",
            "COLUMN_DEF","SQL_DATA_TYPE","SQL_DATETIME_SUB","CHAR_OCTET_LENGTH",
            "ORDINAL_POSITION","IS_NULLABLE","SCOPE_CATALOG","SCOPE_SCHEMA",
            "SCOPE_TABLE","SOURCE_DATA_TYPE","IS_AUTOINCREMENT","IS_GENERATEDCOLUMN"
        );
        List<Map<String, Object>> rows = new ArrayList<>();

        // Get all tables matching the pattern
        ResultSet tables = getTables(catalog, schemaPattern, tableNamePattern, null);
        while (tables.next()) {
            String schema = tables.getString("TABLE_SCHEM");
            String table  = tables.getString("TABLE_NAME");
            String fq     = schema + "." + table;

            try {
                Map<String, Object> resp = conn.getWire().execute("DESCRIBE " + fq);
                int ordinal = 1;
                for (Map<String, Object> col : VyanaWire.unpackRows(resp)) {
                    String colName  = String.valueOf(col.getOrDefault("name", ""));
                    String typeInfo = String.valueOf(col.getOrDefault("type", "VARCHAR"));
                    if (columnNamePattern != null && !matchesPattern(colName, columnNamePattern)) continue;

                    int sqlType = guessSqlType(typeInfo);
                    Map<String, Object> out = new LinkedHashMap<>();
                    out.put("TABLE_CAT",         conn.getDatabase());
                    out.put("TABLE_SCHEM",        schema);
                    out.put("TABLE_NAME",         table);
                    out.put("COLUMN_NAME",        colName);
                    out.put("DATA_TYPE",          sqlType);
                    out.put("TYPE_NAME",          typeInfo);
                    out.put("COLUMN_SIZE",        256);
                    out.put("BUFFER_LENGTH",      null);
                    out.put("DECIMAL_DIGITS",     null);
                    out.put("NUM_PREC_RADIX",     10);
                    out.put("NULLABLE",           typeInfo.contains("NOT NULL") ? columnNoNulls : columnNullable);
                    out.put("REMARKS",            "");
                    out.put("COLUMN_DEF",         null);
                    out.put("SQL_DATA_TYPE",      null);
                    out.put("SQL_DATETIME_SUB",   null);
                    out.put("CHAR_OCTET_LENGTH",  null);
                    out.put("ORDINAL_POSITION",   ordinal++);
                    out.put("IS_NULLABLE",        typeInfo.contains("NOT NULL") ? "NO" : "YES");
                    out.put("SCOPE_CATALOG",      null);
                    out.put("SCOPE_SCHEMA",       null);
                    out.put("SCOPE_TABLE",        null);
                    out.put("SOURCE_DATA_TYPE",   null);
                    out.put("IS_AUTOINCREMENT",   "NO");
                    out.put("IS_GENERATEDCOLUMN", "NO");
                    rows.add(out);
                }
            } catch (Exception ignored) {}
        }
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    // ── Index enumeration (DBeaver) ───────────────────────────────────────────

    @Override
    public ResultSet getIndexInfo(String catalog, String schema, String table,
                                  boolean unique, boolean approximate) throws SQLException {
        List<String> colNames = Arrays.asList(
            "TABLE_CAT","TABLE_SCHEM","TABLE_NAME","NON_UNIQUE","INDEX_QUALIFIER",
            "INDEX_NAME","TYPE","ORDINAL_POSITION","COLUMN_NAME","ASC_OR_DESC",
            "CARDINALITY","PAGES","FILTER_CONDITION"
        );
        List<Map<String, Object>> rows = new ArrayList<>();
        String fq = (schema != null ? schema : "public") + "." + table;
        try {
            Map<String, Object> resp = conn.getWire().execute("SHOW INDEXES FROM " + fq);
            for (Map<String, Object> idx : VyanaWire.unpackRows(resp)) {
                String idxName = String.valueOf(idx.getOrDefault("name", ""));
                String idxInfo = String.valueOf(idx.getOrDefault("type", ""));
                boolean isUnique = idxInfo.contains("UNIQUE");
                if (unique && !isUnique) continue;

                Map<String, Object> out = new LinkedHashMap<>();
                out.put("TABLE_CAT",        conn.getDatabase());
                out.put("TABLE_SCHEM",       schema);
                out.put("TABLE_NAME",        table);
                out.put("NON_UNIQUE",        !isUnique);
                out.put("INDEX_QUALIFIER",   null);
                out.put("INDEX_NAME",        idxName);
                out.put("TYPE",              tableIndexOther);
                out.put("ORDINAL_POSITION",  1);
                out.put("COLUMN_NAME",       "");
                out.put("ASC_OR_DESC",       "A");
                out.put("CARDINALITY",       0);
                out.put("PAGES",             0);
                out.put("FILTER_CONDITION",  null);
                rows.add(out);
            }
        } catch (Exception ignored) {}
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    @Override
    public ResultSet getPrimaryKeys(String catalog, String schema, String table) throws SQLException {
        List<String> colNames = Arrays.asList(
            "TABLE_CAT","TABLE_SCHEM","TABLE_NAME","COLUMN_NAME","KEY_SEQ","PK_NAME"
        );
        List<Map<String, Object>> rows = new ArrayList<>();
        String fq = (schema != null ? schema : "public") + "." + table;
        try {
            Map<String, Object> resp = conn.getWire().execute("DESCRIBE " + fq);
            int seq = 1;
            for (Map<String, Object> col : VyanaWire.unpackRows(resp)) {
                String typeInfo = String.valueOf(col.getOrDefault("type", ""));
                if (!typeInfo.contains("PK")) continue;
                String colName = String.valueOf(col.getOrDefault("name", ""));
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("TABLE_CAT",   conn.getDatabase());
                out.put("TABLE_SCHEM", schema);
                out.put("TABLE_NAME",  table);
                out.put("COLUMN_NAME", colName);
                out.put("KEY_SEQ",     seq++);
                out.put("PK_NAME",     "pk_" + table);
                rows.add(out);
            }
        } catch (Exception ignored) {}
        return VyanaResultSet.of(colNames, rows, fakeStatement());
    }

    // ── Empty resultsets (DBeaver calls these but VyanaDB has none) ───────────

    @Override public ResultSet getProcedures(String c, String s, String p)       throws SQLException { return emptyRs(); }
    @Override public ResultSet getProcedureColumns(String c,String s,String p,String col) throws SQLException { return emptyRs(); }
    @Override public ResultSet getColumnPrivileges(String c,String s,String t,String col) throws SQLException { return emptyRs(); }
    @Override public ResultSet getTablePrivileges(String c,String s,String t)    throws SQLException { return emptyRs(); }
    @Override public ResultSet getBestRowIdentifier(String c,String s,String t,int scope,boolean n) throws SQLException { return emptyRs(); }
    @Override public ResultSet getVersionColumns(String c,String s,String t)     throws SQLException { return emptyRs(); }
    @Override public ResultSet getImportedKeys(String c,String s,String t)       throws SQLException { return emptyRs(); }
    @Override public ResultSet getExportedKeys(String c,String s,String t)       throws SQLException { return emptyRs(); }
    @Override public ResultSet getCrossReference(String pc,String ps,String pt,String fc,String fs,String ft) throws SQLException { return emptyRs(); }
    @Override public ResultSet getTypeInfo()                                     throws SQLException { return emptyRs(); }
    @Override public ResultSet getSuperTypes(String c,String s,String t)         throws SQLException { return emptyRs(); }
    @Override public ResultSet getSuperTables(String c,String s,String t)        throws SQLException { return emptyRs(); }
    @Override public ResultSet getAttributes(String c,String s,String t,String a)throws SQLException { return emptyRs(); }
    @Override public ResultSet getClientInfoProperties()                         throws SQLException { return emptyRs(); }
    @Override public ResultSet getFunctions(String c,String s,String f)          throws SQLException { return emptyRs(); }
    @Override public ResultSet getFunctionColumns(String c,String s,String f,String col) throws SQLException { return emptyRs(); }
    @Override public ResultSet getPseudoColumns(String c,String s,String t,String col) throws SQLException { return emptyRs(); }
    @Override public ResultSet getUDTs(String c,String s,String t,int[] types)   throws SQLException { return emptyRs(); }

    // ── Misc ──────────────────────────────────────────────────────────────────

    @Override
    public <T> T unwrap(Class<T> iface) throws SQLException {
        if (iface.isInstance(this)) return iface.cast(this);
        throw new SQLException("Cannot unwrap to " + iface.getName());
    }
    @Override public boolean isWrapperFor(Class<?> iface) throws SQLException { return iface.isInstance(this); }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private VyanaStatement fakeStatement() throws SQLException {
        return new VyanaStatement(conn);
    }

    private ResultSet emptyRs() throws SQLException {
        return VyanaResultSet.empty(fakeStatement());
    }

    /**
     * SQL LIKE pattern match: '%' = any sequence, '_' = any single char.
     * null pattern = match all.
     */
    private boolean matchesPattern(String value, String pattern) {
        if (pattern == null || pattern.equals("%")) return true;
        // Convert SQL LIKE pattern to regex
        String regex = "(?i)^" + pattern
            .replace("\\", "\\\\")
            .replace(".", "\\.")
            .replace("%", ".*")
            .replace("_", ".") + "$";
        return value.matches(regex);
    }

    /** Guess a java.sql.Types constant from a VyanaDB type annotation string. */
    private int guessSqlType(String typeInfo) {
        String t = typeInfo.toUpperCase();
        if (t.contains("INT"))     return Types.INTEGER;
        if (t.contains("BIGINT"))  return Types.BIGINT;
        if (t.contains("FLOAT"))   return Types.FLOAT;
        if (t.contains("DOUBLE"))  return Types.DOUBLE;
        if (t.contains("DECIMAL") || t.contains("NUMERIC")) return Types.DECIMAL;
        if (t.contains("BOOL"))    return Types.BOOLEAN;
        if (t.contains("DATE"))    return Types.DATE;
        if (t.contains("TIME"))    return Types.TIMESTAMP;
        if (t.contains("TEXT"))    return Types.CLOB;
        return Types.VARCHAR;
    }
}
