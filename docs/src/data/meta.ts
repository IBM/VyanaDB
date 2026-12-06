// ── Types ─────────────────────────────────────────────────────────────────────
export interface DocPage {
  slug: string;
  title: string;
  description: string;
  content: string;
}

export interface NavGroup {
  label: string;
  items: { slug: string; title: string }[];
}

// ── Sidebar navigation ────────────────────────────────────────────────────────
export const navGroups: NavGroup[] = [
  {
    label: 'Getting Started',
    items: [
      { slug: '',                                title: 'Overview' },
      { slug: 'installation',                    title: 'Installation' },
      { slug: 'quick-start',                     title: 'Quick Start' },
      { slug: 'configuration',                   title: 'Configuration' },
      { slug: 'cli-reference',                   title: 'CLI Reference' },
      { slug: 'sql/sql-support',                 title: 'OLAP & Dialect Support' },
      { slug: 'operations/storage-durability',   title: 'Storage & Durability' },
    ],
  },
  {
    label: 'SQL Statements',
    items: [
      { slug: 'sql/statements/users-roles',  title: 'Users & Roles' },  // 2. set up access
      { slug: 'sql/statements/schemas',      title: 'Schemas' },        // 1. organise namespace
      { slug: 'sql/statements/create-table', title: 'CREATE TABLE' },   // 3. define structure
      { slug: 'sql/statements/alter-table',  title: 'ALTER TABLE' },    // 4. evolve structure
      { slug: 'sql/statements/create-index', title: 'CREATE INDEX' },   // 5. optimise lookups
      { slug: 'sql/statements/insert',       title: 'INSERT' },         // 6. add data
      { slug: 'sql/statements/select',       title: 'SELECT' },         // 7. query data
      { slug: 'sql/statements/update',       title: 'UPDATE' },         // 8. change data
      { slug: 'sql/statements/delete',       title: 'DELETE' },         // 9. remove data
      { slug: 'sql/statements/drop-index',   title: 'DROP INDEX' },     // 10. remove index
      { slug: 'sql/statements/drop-table',   title: 'DROP TABLE' },     // 12. remove table
      { slug: 'sql/statements/vacuum',       title: 'VACUUM' },         // 13. reclaim space
    ],
  },
  {
    label: 'Functions & Types',
    items: [
      { slug: 'sql/data-types',          title: 'Data Types' },
      { slug: 'sql/statements/transactions', title: 'Transactions' },
      { slug: 'sql/functions/vector',    title: 'Vector Functions' },
      { slug: 'sql/functions/aggregate', title: 'Aggregate Functions' },
      { slug: 'sql/functions/scalar',    title: 'Scalar Functions' },
      { slug: 'sql/vector-search',       title: 'Vector Search Guide' },
      { slug: 'sql/bulk-loading',        title: 'Bulk Loading' },
    ],
  },
  {
    label: 'Client SDKs & Tools',
    items: [
      { slug: 'connectivity/rust',          title: 'Rust (Embedded & TCP)' },
      { slug: 'connectivity/python',        title: 'Python Client' },
      { slug: 'connectivity/nodejs',        title: 'Node.js / TypeScript' },
      { slug: 'connectivity/jdbc-dbeaver',  title: 'JDBC Driver & DBeaver' },
      { slug: 'connectivity/mcp',           title: 'MCP Server (AI / LLMs)' },
      { slug: 'connectivity/web-ui',        title: 'Browser SQL Shell & REST' },
      { slug: 'connectivity/wire-protocol', title: 'TCP Wire Protocol' },
    ],
  },
  {
    label: 'Security & Auth',
    items: [
      { slug: 'security/roles',       title: 'Roles' },
      { slug: 'security/tls',         title: 'Network & Transport Security' },
    ],
  },
  {
    label: 'Operations & Storage',
    items: [
      { slug: 'operations/architecture',   title: 'System Architecture' },
      { slug: 'operations/backup-restore', title: 'Backup & Restore' },
      { slug: 'operations/roadmap',        title: 'Project Roadmap' },
    ],
  },
];

// ── Page metadata (slug + title + description only; content comes from MDX) ───
export const pageMeta: Array<{ slug: string; title: string; description: string }> = [
  // Getting Started
  { slug: '',                       title: 'VyanaDB Documentation',  description: 'High-performance SQL database engine written in Rust for interactive use, TCP server deployments, and AI workloads.' },
  { slug: 'installation',           title: 'Installation',           description: 'Install VyanaDB on Linux, macOS, or Windows from pre-built binaries, or Docker/Podman.' },
  { slug: 'quick-start',            title: 'Quick Start',            description: 'Get up and running with VyanaDB interactive REPL, single queries, script execution, TCP server, and client modes.' },
  { slug: 'configuration',          title: 'Configuration',          description: 'Configuration file syntax, parameter reference, and mode profiles in vyanadb.config.' },
  { slug: 'cli-reference',          title: 'CLI Reference',          description: 'Command-line arguments and flags supported by the vyanadb binary.' },
  { slug: 'sql/sql-support',        title: 'OLAP & Dialect Support',  description: 'In-depth guide to star schemas, multi-table joins, CTE pipelines, set operations, and analytical query capabilities in VyanaDB.' },
  { slug: 'manual',                 title: 'VyanaDB Database Manual', description: 'Comprehensive single-page manual covering architecture, language reference, APIs, and internals.' },

  // SQL Statements
  { slug: 'sql/statements/select',       title: 'SELECT',        description: 'Query rows using projections, filtering, sorting, grouping, aggregates, joins, subqueries, and CTEs.' },
  { slug: 'sql/statements/insert',       title: 'INSERT',        description: 'Insert single or multi-row records with constraint validation and atomic batch commits.' },
  { slug: 'sql/statements/update',       title: 'UPDATE',        description: 'Update column values with arithmetic expressions, WHERE filters, and constraint verification.' },
  { slug: 'sql/statements/delete',       title: 'DELETE',        description: 'Delete matching records with referential integrity validation and tombstone marking.' },
  { slug: 'sql/statements/create-table', title: 'CREATE TABLE',  description: 'Define new tables with typed columns, primary keys, foreign keys, and constraints.' },
  { slug: 'sql/statements/alter-table',  title: 'ALTER TABLE',   description: 'Add, drop, rename, or modify columns with automatic index rebuilds.' },
  { slug: 'sql/statements/create-index', title: 'CREATE INDEX',  description: 'Accelerate point, range, BETWEEN, and IN lookups with B+ Tree indexes.' },
  { slug: 'sql/statements/drop-table',   title: 'DROP TABLE',    description: 'Remove tables and associated indexes, evicting pages from the buffer cache.' },
  { slug: 'sql/statements/drop-index',   title: 'DROP INDEX',    description: 'Drop secondary B+ Tree indexes from the database catalog.' },
  { slug: 'sql/statements/transactions', title: 'Transactions',  description: 'Manage atomic units of work with BEGIN, COMMIT, ROLLBACK, and WAL logging.' },
  { slug: 'sql/statements/vacuum',       title: 'VACUUM',        description: 'Physically defragment and compact slotted 8 KB pages following DELETE operations.' },
  { slug: 'sql/statements/schemas',      title: 'Schemas',       description: 'Schema management, dotted table notation, and search path resolution.' },
  { slug: 'sql/statements/users-roles',  title: 'Users & Roles', description: 'Role-based access control, users, roles, table, column, and row-level security policies.' },

  // Functions & Types
  { slug: 'sql/data-types',          title: 'Data Types',           description: 'All supported data types in VyanaDB including integers, floats, strings, temporal, UUIDs, and VECTOR(n).' },
  { slug: 'sql/functions/vector',    title: 'Vector Functions',     description: 'Native VECTOR(n) distance functions (l2_distance, cosine_distance, inner_product) and operators.' },
  { slug: 'sql/functions/aggregate', title: 'Aggregate Functions',  description: 'Aggregate operations including COUNT, COUNT DISTINCT, SUM, AVG, MIN, MAX with arithmetic expressions.' },
  { slug: 'sql/functions/scalar',    title: 'Scalar Functions',     description: 'Scalar expressions, CASE WHEN THEN ELSE END conditionals, and arithmetic evaluations.' },
  { slug: 'sql/vector-search',       title: 'Vector Search Guide',  description: 'In-depth guide to storing embeddings, k-NN similarity search, and hybrid vector-relational filtering.' },
  { slug: 'sql/bulk-loading',        title: 'Bulk Loading',         description: 'High-performance parallel CSV, JSON, and JSONL data ingestion via LOAD DATA INFILE.' },

  // Client SDKs & Tools
  { slug: 'connectivity/rust',          title: 'Rust (Embedded & TCP)', description: 'Using VyanaDB as an embedded Rust library (Engine) or over TCP connections.' },
  { slug: 'connectivity/python',        title: 'Python Client',         description: 'Querying VyanaDB from Python via the TCP wire protocol or HTTP REST endpoint.' },
  { slug: 'connectivity/nodejs',        title: 'Node.js / TypeScript',  description: 'Connecting to VyanaDB from Node.js and TypeScript via socket streaming or REST.' },
  { slug: 'connectivity/jdbc-dbeaver',  title: 'JDBC Driver & DBeaver', description: 'Type 4 pure Java JDBC driver and graphical database administration with DBeaver.' },
  { slug: 'connectivity/mcp',           title: 'MCP Server (AI / LLMs)', description: 'Model Context Protocol HTTP server for Claude Desktop, Claude Code, Cursor, and AI agents.' },
  { slug: 'connectivity/web-ui',        title: 'Browser SQL Shell & REST', description: 'Embedded Leptos/WASM browser SQL shell, REST API, and Swagger documentation.' },
  { slug: 'connectivity/wire-protocol', title: 'TCP Wire Protocol',     description: 'Specification of the line-delimited TCP protocol with streaming JSON responses.' },

  // Security & Auth
  { slug: 'security/roles',       title: 'Roles',                  description: 'Built-in system roles, user attributes, custom roles, privilege types, and role inheritance in VyanaDB.' },
  { slug: 'security/tls',         title: 'Network & Transport Security', description: 'TCP server connectivity, wire protocol transport, network isolation, and TLS encryption options.' },

  // Operations & Storage
  { slug: 'operations/architecture',      title: 'System Architecture',   description: 'Internal design, query lifecycle, transaction management, buffer pool, and storage engine.' },
  { slug: 'operations/storage-durability', title: 'Storage & Durability', description: 'Slotted 8 KB pages, segment sizes (dev/medium/large), WAL durability, and S3/COS remote storage.' },
  { slug: 'operations/backup-restore',    title: 'Backup & Restore',      description: 'WAL-backed checkpointing, point-in-time segment snapshots, and atomic catalog backups.' },
  { slug: 'operations/roadmap',           title: 'Project Roadmap',       description: 'Current release features and planned technical milestones for VyanaDB.' },
];

