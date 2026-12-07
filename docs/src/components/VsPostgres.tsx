import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useRef, useState, type ReactNode } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface CompRow {
  category: string;
  vyana: string;
  them: string;
  detail: string;
}

interface DbProfile {
  id: string;
  name: string;
  tagline: string;
  color: string;
  glow: string;
  emoji: string;
  rows: CompRow[];
}

// ── Per-DB comparison data ────────────────────────────────────────────────────

const SIZE_BADGES: Record<string, string> = {
  'Binary size': '<10 MB',
  'Container size': '~25 MB',
  'Operational footprint': '<10 MB',
  'Dependencies / size': '<10 MB',
};

const DB_PROFILES: DbProfile[] = [
  {
    id: 'postgres',
    name: 'PostgreSQL',
    tagline: 'The gold standard relational DB',
    color: '#60A5FA',
    glow: 'rgba(96,165,250,0.18)',
    emoji: '🐘',
    rows: [
      { category: 'Binary size', vyana: '<10 MB single binary', them: 'Tens of MB installed, plus shared libraries and extensions', detail: 'Server binaries, client tools, and shared libraries add up quickly. VyanaDB is one file under 10 MB.' },
      { category: 'Container size', vyana: '~25 MB Alpine image', them: '~300–400 MB base image', detail: 'Cold-starts in milliseconds. Perfect for Kubernetes sidecars, edge nodes, and CI pipelines.' },
      { category: 'Setup', vyana: 'One binary, vyanadb --data-dir ./db', them: 'initdb, roles, pg_hba, extensions, pg_ctl', detail: 'No initdb, no shared_preload_libraries, no pg_hba.conf. Point at a directory and go.' },
      { category: 'Language', vyana: 'Pure Rust — memory-safe by construction', them: 'C — 35 years of legacy', detail: 'No buffer overflows, no null-pointer UB, no undefined C integer behaviour. Rust enforces correctness at compile time.' },
      { category: 'Run modes', vyana: 'REPL · CLI · TCP · Embedded lib · Web UI · MCP', them: 'Client-server daemon only', detail: 'Six access paths from one binary. Postgres has one: the server process.' },
      { category: 'Vector search', vyana: 'Native VECTOR(n) built-in', them: 'Requires pgvector extension + CREATE EXTENSION', detail: 'VECTOR(n) is a first-class column type. No extension DSO, no shared_preload_libraries entry.' },
      { category: 'AI / MCP', vyana: 'Built-in MCP server at /vyana_mcp', them: 'Third-party adapter process required', detail: 'claude mcp add vyanadb — no proxy, no adapter version mismatch, no extra process.' },
      { category: 'Dependencies', vyana: 'Zero — single statically-linked binary', them: 'openssl, readline, libz, libxml2, libc version…', detail: 'rustls handles TLS. No shared-object hell, no ldconfig, no LD_LIBRARY_PATH.' },
      { category: 'Cloud storage', vyana: 'S3 / IBM COS built-in (--storage s3)', them: 'Needs Barman, pg_basebackup, WAL archiving', detail: 'Segments write directly to your bucket via AWS SigV4 over rustls. No SDK, no separate archiver.' },
      { category: 'Embedded library', vyana: 'vyanadb::engine::Engine Rust crate', them: 'Separate server process, libpq-sys or TCP driver', detail: 'Link the full engine — WAL, B+ trees, ACID, vectors — into your Rust service. Zero network hop.' },
      { category: 'Browser console', vyana: 'Leptos/WASM SQL shell embedded in binary', them: 'pgAdmin or DBeaver installed separately', detail: 'http://localhost:8081 — schema browser, query editor, Swagger docs. Ships with the binary.' },
      { category: 'SQL breadth', vyana: 'SQL-92 + PG-style schemas + most DML/DDL', them: 'Full SQL standard + hundreds of extensions', detail: 'VyanaDB covers ~95% of daily SQL. No stored procs, triggers, or JSONB ops yet.' },
    ],
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    tagline: "The world's most deployed database",
    color: '#22D3EE',
    glow: 'rgba(34,211,238,0.18)',
    emoji: '🪶',
    rows: [
      { category: 'Binary size', vyana: '<10 MB single binary — server, vectors, web UI, MCP', them: 'Ultra-small library (~1 MB) — core engine only', detail: 'SQLite is smaller, but it is just an in-process library. VyanaDB adds a TCP server, RBAC, vectors, web console and MCP in under 10 MB.' },
      { category: 'Concurrency', vyana: 'Multi-threaded TCP server, concurrent readers', them: 'Single writer, single file — WAL mode helps but limited', detail: 'VyanaDB serves multiple concurrent TCP clients. SQLite is designed for single-process access.' },
      { category: 'Vector search', vyana: 'Native VECTOR(n) type + k-NN operators', them: 'Not supported (requires third-party extension)', detail: 'No sqlite-vec extension needed. VECTOR(n) is a first-class storage type with <->, <=>, <#> operators.' },
      { category: 'AI / MCP', vyana: 'Built-in MCP server for Claude, Cursor, Windsurf', them: 'No native MCP — third-party tools exist', detail: 'One config line and any MCP-compatible LLM agent can query your schema and run SQL.' },
      { category: 'Network access', vyana: 'TCP daemon on port 8926, JDBC, REST API', them: 'In-process library only — no native network server', detail: 'SQLite needs libSQL or litestream for remote access. VyanaDB has a native TCP server.' },
      { category: 'RBAC / security', vyana: 'Users, roles, column/row-level privileges', them: 'No user model — file-system permissions only', detail: 'VyanaDB enforces row-level security policies and salt-hashed passwords. SQLite has no user concept.' },
      { category: 'Schema namespaces', vyana: 'PostgreSQL-style CREATE SCHEMA + search_path', them: 'No schemas — one namespace per file', detail: 'Organise tables into schemas with schema.table notation and SET search_path.' },
      { category: 'JDBC driver', vyana: 'Pure Java Type 4 driver bundled in box', them: 'Third-party sqlite-jdbc.jar', detail: 'jdbc:vyanadb://localhost:8926/vyanadb — works in DBeaver with zero extra download.' },
      { category: 'Browser console', vyana: 'Embedded Leptos/WASM SQL shell', them: 'None built-in — DB Browser for SQLite separately', detail: 'Open http://localhost:8081 for a full schema browser and query editor. Nothing to install.' },
      { category: 'Cloud storage', vyana: 'Native S3 / IBM COS backend', them: 'Local file only (litestream for replication)', detail: 'VyanaDB segments write directly to object storage. No third-party replication tool.' },
      { category: 'Maturity', vyana: 'v1.0.0, developer preview', them: 'Decades of production hardening — extraordinarily stable', detail: 'SQLite is one of the most tested pieces of software in existence. VyanaDB is actively built but young.' },
    ],
  },
  {
    id: 'duckdb',
    name: 'DuckDB',
    tagline: 'In-process analytical powerhouse',
    color: '#FBBF24',
    glow: 'rgba(251,191,36,0.18)',
    emoji: '🦆',
    rows: [
      { category: 'Binary size', vyana: '<10 MB single binary — server, vectors, web UI, MCP', them: 'Tens of MB (CLI / library with bundled extensions)', detail: 'VyanaDB ships a full network server, browser console and MCP endpoint in under 10 MB.' },
      { category: 'Storage model', vyana: 'Row-based slotted 8 KB pages + B+ tree indexes', them: 'Columnar — optimised for scans over wide datasets', detail: 'VyanaDB is OLTP-first: fast point queries, transactional writes, and B+ tree range scans. DuckDB wins on bulk aggregates.' },
      { category: 'Vector search', vyana: 'Native VECTOR(n) type + k-NN distance ops', them: 'VSS extension (HNSW) — experimental', detail: "VyanaDB ships vector search in the core engine. DuckDB's vss extension is still experimental." },
      { category: 'Transactions / WAL', vyana: 'Full ACID WAL with undo/redo crash recovery', them: 'ACID within a session — limited write concurrency', detail: 'BEGIN/COMMIT/ROLLBACK with crash recovery. WAL checkpoints in the background.' },
      { category: 'Network server', vyana: 'TCP daemon + JDBC + REST + MCP', them: 'In-process library (DuckDB over HTTP is community)', detail: 'VyanaDB has a native multi-threaded TCP server. DuckDB is embedded-first with no built-in server.' },
      { category: 'AI / MCP', vyana: 'Built-in MCP endpoint for LLM agents', them: 'No native MCP', detail: 'Your AI assistant can introspect schemas and run queries via the built-in /vyana_mcp endpoint.' },
      { category: 'RBAC / security', vyana: 'Users, roles, column/row-level policies', them: 'No user model', detail: 'Fine-grained access control with row-visibility policies. DuckDB has no user management.' },
      { category: 'Embedded library', vyana: 'Rust crate — zero subprocess, full ACID', them: 'C++ library / Python / WASM / many language bindings', detail: 'DuckDB has excellent multi-language bindings. VyanaDB embeds in Rust with zero network overhead.' },
      { category: 'Cloud storage', vyana: 'Native S3 / IBM COS segments', them: 'httpfs extension reads S3/GCS parquet files', detail: 'VyanaDB persists its data segments to S3. DuckDB reads remote files — a different model.' },
      { category: 'Heavy analytics', vyana: 'Row engine — not optimised for full-table scans', them: 'Columnar vectorised — blazing on GROUP BY / aggregates', detail: 'For heavy analytical queries over millions of rows DuckDB is the better choice.' },
    ],
  },
  {
    id: 'qdrant',
    name: 'Qdrant',
    tagline: 'Purpose-built vector database',
    color: '#F472B6',
    glow: 'rgba(244,114,182,0.18)',
    emoji: '🔮',
    rows: [
      { category: 'Operational footprint', vyana: '<10 MB single binary, zero deps', them: 'Standalone server, Rust binary, separate deployment', detail: 'Both are Rust-based. VyanaDB collapses the entire stack into one binary under 10 MB. Qdrant is a separate service.' },
      { category: 'Data model', vyana: 'Relational SQL + VECTOR(n) as one schema', them: 'Collections of vectors with JSON payloads — no SQL', detail: 'VyanaDB lets you JOIN embeddings with relational tables in a single SQL query. No sync job, no dual-write.' },
      { category: 'Vector indexing', vyana: 'Exact k-NN sequential scan (ANN on roadmap)', them: 'HNSW — sub-millisecond ANN at billion scale', detail: "Qdrant's HNSW scales to billions of vectors. VyanaDB exact scan works well up to ~100k vectors; ANN is roadmapped." },
      { category: 'SQL support', vyana: 'Full SQL — SELECT, JOIN, CTE, subquery, agg', them: 'No SQL — REST / gRPC API only', detail: "Write a single SQL query that combines ORDER BY embedding <=> '[…]' with WHERE, JOIN, and GROUP BY." },
      { category: 'Hybrid search', vyana: 'SQL WHERE + vector ORDER BY in one query', them: 'Payload filter + vector score — separate API call', detail: 'No dual-system queries. Your relational filters and vector similarity rank in one execution plan.' },
      { category: 'Transactions / ACID', vyana: 'Full WAL-backed ACID transactions', them: 'No SQL transactions — eventual consistency model', detail: 'BEGIN/COMMIT/ROLLBACK with crash recovery. Insert vectors and relational data atomically.' },
      { category: 'AI / MCP', vyana: 'Built-in MCP server — LLM agents query directly', them: 'REST/gRPC API only — LLM adapters built separately', detail: 'Your AI agent can list tables, describe schemas, and run hybrid queries via the native MCP endpoint.' },
      { category: 'Scale ceiling', vyana: '~100k vectors comfortable; billions needs ANN', them: 'Billions of vectors with HNSW — built for scale', detail: 'For RAG pipelines with tens of millions of vectors in production, Qdrant wins today.' },
      { category: 'RBAC / auth', vyana: 'Users, roles, row-level security policies', them: 'API key auth — no row-level granularity', detail: 'VyanaDB enforces per-user row visibility policies on the relational and vector data alike.' },
    ],
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    tagline: 'Document store at scale',
    color: '#F97316',
    glow: 'rgba(249,115,22,0.18)',
    emoji: '🍃',
    rows: [
      { category: 'Dependencies / size', vyana: '<10 MB single binary', them: '~700 MB+ docker image (community)', detail: "VyanaDB is one file under 10 MB and cold-starts in milliseconds. MongoDB's Alpine image is ~300+ MB." },
      { category: 'Data model', vyana: 'Relational SQL — structured, constrained schemas', them: 'Document store — flexible BSON/JSON, schema-optional', detail: 'VyanaDB enforces PRIMARY KEY, FOREIGN KEY, CHECK, UNIQUE. MongoDB is schema-flexible by default.' },
      { category: 'Query language', vyana: 'Standard SQL — SELECT, JOIN, CTE, subquery', them: 'MongoDB Query Language (MQL) — JSON-based API', detail: 'SQL is portable, widely known, and toolable. MQL is MongoDB-specific.' },
      { category: 'ACID transactions', vyana: 'Full row-level ACID + WAL crash recovery', them: 'Multi-document ACID since v4 — with overhead', detail: 'VyanaDB is ACID from the start. MongoDB added multi-doc transactions later; they carry significant overhead.' },
      { category: 'Vector search', vyana: 'Native VECTOR(n) + hybrid SQL queries', them: 'Atlas Vector Search — cloud/Atlas only, not local', detail: 'VyanaDB vector search works offline, on-prem, and in CI. Atlas Vector Search requires a cloud deployment.' },
      { category: 'AI / MCP', vyana: 'Built-in MCP endpoint — works anywhere', them: 'MongoDB Atlas MCP connector — Atlas only', detail: 'VyanaDB MCP works on localhost with no cloud dependency.' },
      { category: 'Setup', vyana: 'One binary, zero config', them: 'mongod process, auth config, replica set for ACID', detail: 'No mongod, no keyfile, no rs.initiate(). Point at a directory and start querying.' },
      { category: 'Embedded library', vyana: 'Rust crate — embed in any Rust service', them: 'Separate process — no embeddable lib', detail: 'Link vyanadb::engine::Engine directly. MongoDB always runs as a separate server.' },
      { category: 'Ecosystem', vyana: 'Early — TCP, JDBC, REST, MCP', them: 'Massive — drivers for every language, Compass, Atlas', detail: "MongoDB's ecosystem is unmatched. VyanaDB is early-stage but growing." },
    ],
  },
  {
    id: 'redis',
    name: 'Redis',
    tagline: 'In-memory data structure store',
    color: '#FB7185',
    glow: 'rgba(251,113,133,0.18)',
    emoji: '⚡',
    rows: [
      { category: 'Binary size', vyana: '<10 MB single binary — SQL, vectors, web UI, MCP', them: 'redis-server is a few MB; modules (RedisSearch) add more', detail: 'Redis core is tiny, but vector search and SQL-like querying need extra modules. VyanaDB bundles them in under 10 MB.' },
      { category: 'Persistence', vyana: 'WAL-backed durable storage by default', them: 'In-memory primary — RDB/AOF persistence is optional', detail: 'VyanaDB never loses committed data on crash. Redis persistence is opt-in and snapshot-based.' },
      { category: 'Data model', vyana: 'Relational SQL with full constraint enforcement', them: 'Data structures: strings, hashes, lists, sets, sorted sets', detail: 'VyanaDB gives you JOIN, GROUP BY, subqueries, CTEs, FOREIGN KEY. Redis gives you O(1) data structures.' },
      { category: 'Query language', vyana: 'Standard SQL', them: 'Command-based API — GET, SET, ZADD, HGETALL…', detail: 'SQL is expressive and portable. Redis commands are fast but not query-language expressive.' },
      { category: 'Vector search', vyana: 'Native VECTOR(n) + SQL hybrid queries', them: 'RedisSearch module — separate module required', detail: 'No module needed. VyanaDB vector search participates in the same SQL query as your relational data.' },
      { category: 'AI / MCP', vyana: 'Built-in MCP server', them: 'No native MCP', detail: 'LLM agents connect directly to VyanaDB via the /vyana_mcp endpoint.' },
      { category: 'Latency profile', vyana: 'Sub-ms for point queries (B+ tree); disk-bound', them: 'Sub-microsecond — data lives in RAM', detail: 'Redis is unbeatable for pure in-memory speed. VyanaDB is fast but bounded by disk I/O.' },
      { category: 'ACID transactions', vyana: 'Full WAL-backed ACID', them: 'MULTI/EXEC — optimistic, no rollback on logic error', detail: 'VyanaDB gives you true ROLLBACK on any error inside a transaction. Redis MULTI does not.' },
      { category: 'Setup', vyana: 'One binary, zero config', them: 'redis-server, redis.conf, optional TLS config', detail: 'No redis.conf, no bind-address, no requirepass setup. Just run the binary.' },
      { category: 'Embedded library', vyana: 'Rust crate — embed in Rust services', them: 'Separate server — no embeddable lib', detail: 'Link the full VyanaDB engine directly. Redis always requires a separate process.' },
    ],
  },
];

// ── Sub-components ─────────────────────────────────────────────────────────────

function FadeUp({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });
  return (
    <motion.div ref={ref} className={className}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >{children}</motion.div>
  );
}

// ── DB Selector Dropdown ──────────────────────────────────────────────────────

function DbSelector({ active, onChange }: { active: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = DB_PROFILES.find(d => d.id === active)!;

  useState(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  });

  return (
    <div ref={ref} className="relative inline-block">
      <motion.button
        className="flex items-center gap-2.5 px-5 py-2.5 rounded-full font-bold text-[13px] cursor-pointer"
        style={{ background: current.color + '14', border: `1.5px solid ${current.color}40`, color: current.color }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setOpen(v => !v)}
      >
        <span className="text-[16px] leading-none">{current.emoji}</span>
        {current.name}
        <motion.svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
          animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}
        >
          <polyline points="6 9 12 15 18 9" />
        </motion.svg>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute left-0 top-full mt-2 z-50 rounded-2xl overflow-hidden py-1.5 bg-surface border border-line"
            style={{ minWidth: '210px', boxShadow: '0 16px 48px rgba(0,0,0,0.45)' }}
          >
            {DB_PROFILES.map(db => (
              <button
                key={db.id}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                style={{ background: db.id === active ? db.color + '14' : 'transparent', color: db.id === active ? db.color : undefined }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = db.color + '10'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = db.id === active ? db.color + '14' : 'transparent'; }}
                onClick={() => { onChange(db.id); setOpen(false); }}
              >
                <span className="text-[18px] leading-none">{db.emoji}</span>
                <div>
                  <div className="font-bold text-[13px] text-mist" style={{ color: db.id === active ? db.color : undefined }}>{db.name}</div>
                  <div className="text-[10.5px] text-slate mt-0.5">{db.tagline}</div>
                </div>
                {db.id === active && (
                  <svg className="ml-auto flex-shrink-0" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" style={{ color: db.color }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Animated comparison table ─────────────────────────────────────────────────

function ComparisonTable({ profile }: { profile: DbProfile }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(0);
  const activeIdx = hovered ?? pinned;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={profile.id}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl overflow-hidden border border-line bg-surface"
      >
        {/* Head */}
        <div className="grid grid-cols-[1fr_1.3fr_1.3fr] gap-x-4 px-5 py-3 border-b border-line bg-surface2">
          {(['Area', 'VyanaDB', profile.name] as const).map((h, i) => (
            <span
              key={i}
              className={`font-mono text-[10px] font-bold tracking-[0.1em] uppercase${i === 0 ? ' text-slate' : ''}`}
              style={{ color: i === 1 ? '#3ECF8E' : i === 2 ? profile.color : undefined }}
            >
              {h}
            </span>
          ))}
        </div>

        {/* Rows */}
        {profile.rows.map((row, i) => {
          const sizeBadge = SIZE_BADGES[row.category];
          const isSizeRow = Boolean(sizeBadge);
          const isExpanded = activeIdx === i;
          return (
            <motion.div
              key={row.category}
              className="grid grid-cols-[1fr_1.3fr_1.3fr] gap-x-4 px-5 cursor-pointer border-b border-line last:border-b-0"
              style={{
                background: isExpanded
                  ? 'rgba(62,207,142,0.06)'
                  : isSizeRow
                    ? 'rgba(62,207,142,0.025)'
                    : 'transparent',
                boxShadow: isSizeRow ? 'inset 3px 0 0 #3ECF8E' : 'none',
                transition: 'background 0.15s',
                paddingTop: '12px',
                paddingBottom: '12px',
              }}
              onClick={() => setPinned(pinned === i ? null : i)}
              onHoverStart={() => setHovered(i)}
              onHoverEnd={() => setHovered(null)}
            >
              <div className="flex items-center gap-2 self-start pt-[1px] flex-wrap">
                <span className="text-[12.5px] font-semibold text-mist/85">{row.category}</span>
                {sizeBadge && (
                  <span
                    className="font-mono text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(62,207,142,0.14)', color: '#3ECF8E', border: '1px solid rgba(62,207,142,0.3)' }}
                  >
                    {sizeBadge}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-[12.5px] font-medium" style={{ color: '#3ECF8E' }}>{row.vyana}</span>
                <AnimatePresence>
                  {isExpanded && (
                    <motion.span
                      className="text-[11.5px] leading-[1.55] text-pulse/85"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.17 }}
                    >{row.detail}</motion.span>
                  )}
                </AnimatePresence>
              </div>

              <span className="text-[12.5px] self-start pt-[1px] text-mist">{row.them}</span>
            </motion.div>
          );
        })}

      </motion.div>
    </AnimatePresence>
  );
}

// ── Section ────────────────────────────────────────────────────────────────────

export default function VsPostgres() {
  const [activeDb, setActiveDb] = useState('postgres');
  const profile = DB_PROFILES.find(d => d.id === activeDb)!;

  return (
    <section className="max-w-[1060px] mx-auto px-6 py-24 relative">
      {/* Ambient glow — shifts with selected DB */}
      <AnimatePresence>
        <motion.div
          key={activeDb}
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          style={{ background: `radial-gradient(ellipse 60% 50% at 50% 0%, ${profile.color}0d, transparent 70%)` }}
        />
      </AnimatePresence>

      {/* ── Header ── */}
      <FadeUp className="text-center mb-10">
        <p className="font-mono text-[11px] font-bold tracking-[0.2em] uppercase mb-4 text-slate">
          HEAD-TO-HEAD
        </p>
        <h2 className="font-display font-extrabold text-mist mb-4"
          style={{ fontSize: 'clamp(28px, 4.5vw, 46px)', letterSpacing: '-1.5px', lineHeight: 1.08 }}>
          VyanaDB vs.{' '}
          <AnimatePresence mode="wait">
            <motion.span
              key={activeDb}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              style={{ color: profile.color }}
            >
              {profile.name}
            </motion.span>
          </AnimatePresence>
        </h2>
      </FadeUp>

      {/* ── Switcher row ── */}
      <FadeUp delay={0.06} className="flex items-center justify-center gap-4 mb-10 flex-wrap">
        <div className="flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-[13px]"
          style={{ background: 'rgba(62,207,142,0.1)', border: '1px solid rgba(62,207,142,0.28)', color: '#3ECF8E' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          VyanaDB
        </div>

        <span className="font-display font-black text-[18px] tracking-widest select-none text-mist/20">
          VS
        </span>

        <DbSelector active={activeDb} onChange={setActiveDb} />
      </FadeUp>

      {/* ── Quick-jump pills ── */}
      <FadeUp delay={0.08} className="flex flex-wrap justify-center gap-2 mb-10">
        {DB_PROFILES.map(db => (
          <motion.button
            key={db.id}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold cursor-pointer transition-colors border border-line text-slate"
            style={{
              background: db.id === activeDb ? db.color + '18' : undefined,
              borderColor: db.id === activeDb ? db.color + '40' : undefined,
              color: db.id === activeDb ? db.color : undefined,
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveDb(db.id)}
          >
            <span className="text-[13px] leading-none">{db.emoji}</span>
            {db.name}
          </motion.button>
        ))}
      </FadeUp>

      {/* ── Comparison table ── */}
      <FadeUp delay={0.1} className="mb-16">
        <p className="font-mono text-[10.5px] text-slate uppercase tracking-[0.12em] mb-3 text-center">
          Click or hover any row for context
        </p>
        <ComparisonTable profile={profile} />
      </FadeUp>
    </section>
  );
}
