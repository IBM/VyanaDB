// ─────────────────────────────────────────────────────────────────────────────
// VyanaDB Roadmap Configuration
// Single source of truth for all roadmap data — version milestones, features,
// categories, and status definitions. Import this in components for rendering.
// ─────────────────────────────────────────────────────────────────────────────

export type MilestoneStatus = 'done' | 'current' | 'planned' | 'future';
export type Category = 'storage' | 'sql' | 'ai' | 'interfaces' | 'security' | 'cloud' | 'performance';

export interface Feature {
  id: string;
  title: string;
  description?: string;
  status: MilestoneStatus;
  version: string;
  category: Category;
  technicalDetails?: string[];
}

export interface Milestone {
  version: string;
  label: string;
  date?: string;
  status: MilestoneStatus;
  features: Feature[];
  color: string;
  icon: string;
}

// ── Category Configuration ────────────────────────────────────────────────────

export const categoryConfig: Record<Category, { label: string; icon: string; color: string }> = {
  storage:      { label: 'Storage & Engine', icon: 'Database',  color: '#3ECF8E' },
  sql:          { label: 'SQL Engine',       icon: 'Code',      color: '#7C5CD8' },
  ai:           { label: 'AI & Embeddings',  icon: 'Brain',     color: '#F97316' },
  interfaces:   { label: 'Interfaces',       icon: 'Terminal',  color: '#06B6D4' },
  security:     { label: 'Security',         icon: 'Shield',    color: '#EF4444' },
  cloud:        { label: 'Cloud & Deploy',   icon: 'Cloud',     color: '#8B5CF6' },
  performance:  { label: 'Performance',      icon: 'Zap',       color: '#EAB308' },
};

// ── Status Configuration ──────────────────────────────────────────────────────

export const statusConfig: Record<MilestoneStatus, { label: string; icon: string; color: string; bg: string; border: string }> = {
  done:     { label: 'Shipped',     icon: 'CheckCircle2', color: '#3ECF8E', bg: 'rgba(62,207,142,0.12)',  border: 'rgba(62,207,142,0.3)'  },
  current:  { label: 'In Progress', icon: 'Zap',          color: '#7C5CD8', bg: 'rgba(124,92,216,0.12)',  border: 'rgba(124,92,216,0.3)'  },
  planned:  { label: 'Planned',     icon: 'Clock',        color: '#06B6D4', bg: 'rgba(6,182,212,0.12)',   border: 'rgba(6,182,212,0.3)'   },
  future:   { label: 'Future',      icon: 'Flag',         color: '#F97316', bg: 'rgba(249,115,22,0.12)',  border: 'rgba(249,115,22,0.3)'  },
};

// ── Milestones Data ───────────────────────────────────────────────────────────

export const milestones: Milestone[] = [
  // ── v1.0.0 — Current Release ──────────────────────────────────────────────
  {
    version: 'v1.0.0',
    label: 'Foundation Release',
    date: 'Current — Production Ready',
    status: 'done',
    color: '#3ECF8E',
    icon: 'CheckCircle',
    features: [
      // Storage & Engine
      { id: 's1', title: 'Slotted Page Architecture (8 KB)', category: 'storage', status: 'done', version: 'v1.0.0', description: 'Configurable segment sizing — dev 32 MB, medium 128 MB, large 512 MB.' },
      { id: 's2', title: 'LRU Memory Buffer Pool', category: 'storage', status: 'done', version: 'v1.0.0', description: 'Clock-sweep eviction with pin/unpin semantics and async flush.' },
      { id: 's3', title: 'B+ Tree Indexing', category: 'storage', status: 'done', version: 'v1.0.0', description: 'Single and multi-column B+ trees with automatic post-ALTER rebuild. Indexes must be created before inserting data.' },
      { id: 's4', title: 'Write-Ahead Logging (WAL)', category: 'storage', status: 'done', version: 'v1.0.0', description: 'Full WAL-backed ACID transactions. Configurable background fsync, auto-checkpointing, and ROLLBACK via undo log replay.' },
      { id: 's5', title: 'Primary Key Uniqueness Enforcement', category: 'storage', status: 'done', version: 'v1.0.0', description: 'Enforced across inserts and updates. Tables without an explicit PK receive an auto-injected hidden id SERIAL column.' },
      { id: 's6', title: 'VACUUM (Page Compaction)', category: 'storage', status: 'done', version: 'v1.0.0', description: 'Physically defragments and compacts slotted 8 KB pages following DELETE operations.' },
      { id: 's7', title: 'S3 & IBM COS Remote Storage', category: 'cloud', status: 'done', version: 'v1.0.0', description: 'Remote storage backend via AWS Signature V4 with multipart upload and retry logic. Works with IBM COS and Google Cloud Storage (S3 interoperability / HMAC keys).' },

      // SQL — DQL
      { id: 'sql1', title: 'SELECT with Projections, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT/OFFSET', category: 'sql', status: 'done', version: 'v1.0.0', description: 'ORDER BY a column requires it to appear in the SELECT list; ordering by non-projected columns is silently ignored.' },
      { id: 'sql2', title: 'JOINs — INNER and LEFT', category: 'sql', status: 'done', version: 'v1.0.0', description: 'INNER and LEFT JOINs fully supported. FULL OUTER, CROSS, NATURAL, and USING are not yet in the parser.' },
      { id: 'sql3', title: 'UNION ALL', category: 'sql', status: 'done', version: 'v1.0.0', description: 'UNION ALL works. Deduplicating UNION, INTERSECT, and EXCEPT are not yet supported.' },
      { id: 'sql4', title: 'Subqueries (FROM, IN, EXISTS, scalar)', category: 'sql', status: 'done', version: 'v1.0.0', description: 'FROM subquery, IN/NOT IN, EXISTS/NOT EXISTS, and scalar subqueries in WHERE and SELECT all work. Correlated subqueries referencing outer-query columns are not yet supported.' },
      { id: 'sql5', title: 'WITH (Common Table Expressions)', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Non-recursive CTEs — WITH name AS (SELECT ...) works. Writable CTEs (INSERT/UPDATE/DELETE in CTE body) not yet supported.' },
      { id: 'sql6', title: 'Aggregates — COUNT, SUM, AVG, MIN, MAX', category: 'sql', status: 'done', version: 'v1.0.0', description: 'COUNT(*), COUNT(col), COUNT(DISTINCT col), SUM, AVG, MIN, MAX with GROUP BY and HAVING.' },
      { id: 'sql7', title: 'Arithmetic Expression Projections', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Expressions like price - cost AS margin in SELECT. IS NULL / IS NOT NULL, LIKE / NOT LIKE, BETWEEN, and % operator all supported.' },

      // SQL — DML
      { id: 'sql8', title: 'INSERT (column lists, multi-row VALUES, INSERT … SELECT)', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Always use explicit column lists. INSERT … SELECT and multi-row VALUES (...), (...) are fully supported.' },
      { id: 'sql9', title: 'UPDATE', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Basic UPDATE with WHERE works. FROM clause and multi-column SET (a, b) = (...) not yet supported.' },
      { id: 'sql10', title: 'DELETE', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Full DELETE with WHERE support.' },
      { id: 'sql11', title: 'INSERT / UPDATE / DELETE RETURNING', category: 'sql', status: 'done', version: 'v1.0.0', description: 'RETURNING * and RETURNING col1, col2, … fully supported on all three DML statements.' },
      { id: 'sql12', title: 'Parallel CSV / JSON / JSONL Bulk Load', category: 'sql', status: 'done', version: 'v1.0.0', description: 'LOAD DATA INFILE with multi-threaded parsing, type inference, and error-row handling.' },

      // SQL — DDL
      { id: 'ddl1', title: 'CREATE / DROP TABLE', category: 'sql', status: 'done', version: 'v1.0.0', description: 'PK, NOT NULL, DEFAULT, CHECK, FK inline REFERENCES, IF NOT EXISTS. DROP TABLE evicts pages from the buffer cache.' },
      { id: 'ddl2', title: 'ALTER TABLE (ADD / DROP / RENAME / MODIFY COLUMN)', category: 'sql', status: 'done', version: 'v1.0.0', description: 'MODIFY COLUMN rewrites all pages. No USING expr or ADD CONSTRAINT support yet.' },
      { id: 'ddl3', title: 'CREATE / DROP INDEX', category: 'sql', status: 'done', version: 'v1.0.0', description: 'B+ tree, single and multi-column, IF NOT EXISTS, UNIQUE flag. Indexes must be created before inserting data.' },
      { id: 'ddl4', title: 'CREATE / DROP SCHEMA', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Separate catalog namespaces, dotted schema.table identifiers, public is the default. SET SCHEMA / SET search_path supported.' },
      { id: 'ddl5', title: 'CREATE TABLE … LIKE', category: 'sql', status: 'done', version: 'v1.0.0', description: 'CREATE TABLE … (LIKE source_table [INCLUDING/EXCLUDING DEFAULTS/CONSTRAINTS/INDEXES/ALL]) supported.' },
      { id: 'ddl6', title: 'BEGIN / COMMIT / ROLLBACK', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Full WAL-backed ACID transactions with undo-log ROLLBACK.' },
      { id: 'ddl7', title: 'FETCH FIRST n ROWS ONLY', category: 'sql', status: 'done', version: 'v1.0.0', description: 'FETCH FIRST / NEXT … ROWS ONLY lowered to LIMIT n. WITH TIES suffix not supported.' },

      // Data Types
      { id: 'dt1', title: 'Core Data Types — INT, FLOAT, TEXT, BOOLEAN, DATE, TIMESTAMP', category: 'sql', status: 'done', version: 'v1.0.0', description: 'Full numeric, text, boolean, and temporal types with VARCHAR(n) length enforcement.' },
      { id: 'dt2', title: 'SERIAL / SMALLSERIAL Auto-increment', category: 'sql', status: 'done', version: 'v1.0.0', description: 'SMALLSERIAL / SERIAL2 and SERIAL auto-increment. Omit the column from INSERT to trigger auto-fill.' },
      { id: 'dt3', title: 'UUID / UUID_V4 / UUID_V7 Column Types', category: 'sql', status: 'done', version: 'v1.0.0', description: 'UUID and UUID_V4 stored as text. UUID_V7 stores a timestamp-ordered value. Input accepted as-is.' },
      { id: 'dt4', title: 'SHOW TABLES / SHOW INDEXES', category: 'sql', status: 'done', version: 'v1.0.0', description: 'SHOW TABLES and SHOW INDEXES introspection commands supported.' },

      // AI
      { id: 'ai1', title: 'Native VECTOR(n) Data Type', category: 'ai', status: 'done', version: 'v1.0.0', description: 'Fixed-width binary storage with strict dimension checks at INSERT / UPDATE.' },
      { id: 'ai2', title: 'Vector Distance Operators — L2, Cosine, Inner Product', category: 'ai', status: 'done', version: 'v1.0.0', description: '<-> (L2), <=> (cosine), <#> (inner product) operators plus l2_distance / cosine_distance / inner_product functions.' },
      { id: 'ai3', title: 'Embedded MCP Server', category: 'ai', status: 'done', version: 'v1.0.0', description: 'Model Context Protocol HTTP server for Claude Desktop, Cursor, and AI agents.' },

      // Interfaces
      { id: 'if1', title: 'Interactive Terminal REPL', category: 'interfaces', status: 'done', version: 'v1.0.0', description: 'Raw-mode with arrow navigation, history search, and command completion.' },
      { id: 'if2', title: 'Multi-threaded TCP Daemon (JSON Wire Protocol)', category: 'interfaces', status: 'done', version: 'v1.0.0', description: 'Line-delimited JSON wire protocol with async I/O and connection pooling.' },
      { id: 'if3', title: 'Leptos / WASM Browser SQL Shell', category: 'interfaces', status: 'done', version: 'v1.0.0', description: 'Embedded WASM SQL shell and REST API at /api/v1 with OpenAPI / Swagger docs.' },
      { id: 'if4', title: 'Type 4 JDBC Driver & DBeaver', category: 'interfaces', status: 'done', version: 'v1.0.0', description: 'com.vyanadb.jdbc.VyanaDriver — JDBC 4.2 compliant with full DBeaver support.' },
      { id: 'if5', title: 'Python, Node.js, Rust Client Libraries', category: 'interfaces', status: 'done', version: 'v1.0.0', description: 'Native client libraries for Python, Node.js / TypeScript, and Rust over TCP.' },

      // Security
      { id: 'sec1', title: 'Role-Based Access Control (RBAC)', category: 'security', status: 'done', version: 'v1.0.0', description: 'Users, roles, GRANT / REVOKE, table privileges, column-level security, and row visibility policies.' },
      { id: 'sec2', title: 'Mandatory Authentication (CLI, TCP, JDBC)', category: 'security', status: 'done', version: 'v1.0.0', description: 'Every connection must log in; per-connection user identity, failed-login delay, and 30 s idle timeout for unauthenticated sockets. SQLState 28000 / 08001 / 53300 in JDBC.' },
      { id: 'sec3', title: 'Native TLS 1.2 / 1.3 Transport', category: 'security', status: 'done', version: 'v1.0.0', description: 'rustls-based TLS for the TCP server, Web UI and MCP with configurable minimum version, JDBC ssl=true, Docker and Helm support. No plaintext fallback.' },

      // Performance / Ops
      { id: 'ops1', title: 'Docker / Podman Multi-arch Images', category: 'cloud', status: 'done', version: 'v1.0.0', description: 'Multi-platform release scripts and container images with SBOM and Cosign signing.' },
      { id: 'ops2', title: 'WAL Checkpoint & Segment Backup', category: 'storage', status: 'done', version: 'v1.0.0', description: 'WAL-backed checkpointing and point-in-time segment snapshots for atomic catalog backups.' },
    ],
  },

  // ── v1.1.0 — Next Release ─────────────────────────────────────────────────
  {
    version: 'v1.1.0',
    label: 'Query Engine Maturity',
    date: 'Up Next',
    status: 'current',
    color: '#7C5CD8',
    icon: 'Target',
    features: [
      // High-priority SQL gaps
      { id: 'n1', title: 'Correlated Subqueries', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'Subqueries that reference columns from the outer query — needed for common EXISTS and IN patterns.' },
      { id: 'n2', title: 'UNION / INTERSECT / EXCEPT (deduplicating)', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'UNION with deduplication, INTERSECT, and EXCEPT. Only UNION ALL works today.' },
      { id: 'n3', title: 'UPDATE … FROM clause', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'UPDATE with a FROM clause for joining during update. Multi-column SET (a, b) = (...) also needed.' },
      { id: 'n4', title: 'Upsert — INSERT … ON CONFLICT DO UPDATE / NOTHING', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'ON CONFLICT clause not yet in the parser. Essential for idempotent data pipelines.' },
      { id: 'n5', title: 'Window Functions (OVER partition + frame)', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'OVER (...) is parsed but window semantics are not computed. ROW_NUMBER, RANK, LAG, LEAD, FIRST/LAST_VALUE needed.' },
      { id: 'n6', title: 'Recursive CTEs (WITH RECURSIVE)', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'WITH RECURSIVE not yet recognised. Needed for tree and graph traversal queries.' },
      { id: 'n7', title: 'DISTINCT ON', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'SELECT DISTINCT ON (...) not yet in the parser.' },
      { id: 'n8', title: 'Built-in Scalar Functions — UPPER, LOWER, CONCAT, COALESCE, CAST, TRIM', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'String and conversion functions. CAST syntax not yet in the parser. COALESCE and CASE WHEN needed for NULL handling.' },
      { id: 'n9', title: 'String Concatenation Operator (||)', category: 'sql', status: 'planned', version: 'v1.1.0', description: '|| string concat not in the parser today. Single-quoted strings only.' },
      { id: 'n10', title: 'ORDER BY Non-projected Columns', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'Currently ORDER BY a column requires it to appear in SELECT. Standard SQL allows ordering by any column in the FROM clause.' },
      { id: 'n11', title: 'GROUPING SETS, ROLLUP, CUBE', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'GROUPING SETS / CUBE / ROLLUP grouping extensions needed for analytics.' },
      { id: 'n12', title: 'CREATE VIEW', category: 'sql', status: 'planned', version: 'v1.1.0', description: 'Views not yet in the parser. Needed for encapsulating common queries.' },
      { id: 'n13', title: 'Positional Query Parameters ($1, $2, …)', category: 'interfaces', status: 'planned', version: 'v1.1.0', description: 'Prepared statement parameter binding not yet in the parser. Required for safe parameterized queries from all client drivers.' },
      { id: 'n14', title: 'EXPLAIN / EXPLAIN ANALYZE', category: 'performance', status: 'planned', version: 'v1.1.0', description: 'EXPLAIN not yet in the parser. Query plan visibility is critical for performance debugging.' },

      // High-priority indexing gaps
      { id: 'n16', title: 'Non-blocking CREATE INDEX CONCURRENTLY', category: 'performance', status: 'planned', version: 'v1.1.0', description: 'CONCURRENTLY keyword not yet recognised. Blocking index builds are a production problem on live tables.' },

      // High-priority AI
      { id: 'n17', title: 'Vector Approximate Nearest Neighbour Index (HNSW)', category: 'ai', status: 'planned', version: 'v1.1.0', description: 'Hierarchical Navigable Small World index for fast ANN search at scale. Brute-force scan is the only option today.' },
      { id: 'n18', title: 'Hybrid Search — BM25 + Vector (RRF)', category: 'ai', status: 'planned', version: 'v1.1.0', description: 'Reciprocal rank fusion combining keyword and semantic search results.' },

      // High-priority security / ops
      { id: 'n19', title: 'mTLS & TLS Certificate Rotation', category: 'security', status: 'planned', version: 'v1.1.0', description: 'TLS 1.2 / 1.3 is supported today. Client-certificate authentication (mTLS) and certificate reload without restart are still needed for production.' },
      { id: 'n20', title: 'SQL Standard Information Schema', category: 'interfaces', status: 'planned', version: 'v1.1.0', description: 'information_schema tables (tables, columns, constraints) needed for ORM and tooling compatibility.' },
    ],
  },
];

// ── Derived helpers ───────────────────────────────────────────────────────────

export const allFeatures  = milestones.flatMap(m => m.features);
export const categories   = Object.keys(categoryConfig) as Category[];

export const getFeaturesByCategory  = (cat: Category) => allFeatures.filter(f => f.category === cat);
export const getFeaturesByMilestone = (version: string) => milestones.find(m => m.version === version)?.features ?? [];
