import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useInView, useScroll, useTransform } from 'framer-motion';
import { useRef, useState, useEffect, type ReactNode } from 'react';
import { CURRENT_VERSION, CURRENT_VERSION_NUMBER } from '../data/version';
import Contributors from '../components/Contributors';
import VsPostgres from '../components/VsPostgres';

const layers = [
  {
    label: 'SQL Interface', sub: 'Parser · Optimizer · Executor', color: '#3ECF8E',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>,
  },
  {
    label: 'Transaction Mgr', sub: 'WAL · Undo/Redo · ACID', color: '#86EFAC',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  },
  {
    label: 'Buffer Pool', sub: 'LRU Cache · Prefetch', color: '#64748B',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>,
  },
  {
    label: 'WAL', sub: 'Undo/Redo · Crash Recovery', color: '#3ECF8E',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  },
  {
    label: 'Index Layer', sub: 'B+ Tree', color: '#D97706',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  },
  {
    label: 'Storage', sub: 'Pluggable', color: '#22976A',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>,
    backends: [
      { name: 'Local', sub: 'File System', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg> },
      { name: 'S3', sub: 'AWS · IBM COS', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M3 15a4 4 0 0 0 4 4h10a4 4 0 0 0 0-8 4.002 4.002 0 0 0-3.5-5.5A5 5 0 0 0 3 11v4z"/></svg>, accent: true },
      { name: 'Future', sub: 'Azure · GCS', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M15 21v-5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg> },
    ],
  },
];

const features = [
  {
    stat: 'WAL', tag: 'TRANSACTIONS', title: 'ACID Transactions',
    desc: 'Write-ahead logging with undo/redo crash recovery, full BEGIN / COMMIT / ROLLBACK support, and configurable background fsync.',
    color: '#86EFAC', glow: 'rgba(134,239,172,0.15)',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  },
  {
    stat: 'RBAC', tag: 'SECURITY', title: 'Role-Based Access Control',
    desc: 'Users, roles, table/column/row-level privileges, and row visibility policies. Salt-hashed passwords with a fine-grained privilege model.',
    color: '#3ECF8E', glow: 'rgba(62,207,142,0.18)',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  },
  {
    stat: 'MCP', tag: 'AI · LLM', title: 'Built-in MCP Server',
    desc: 'Native Model Context Protocol endpoint at /vyana_mcp — connect IBM Bob, Claude Code, Claude Desktop, Cursor, or any LLM agent directly to your database. No plugins, no proxy.',
    color: '#60A5FA', glow: 'rgba(96,165,250,0.15)',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>,
  },
  {
    stat: 'VECTOR', tag: 'NATIVE TYPE', title: 'AI-Native Vector Search',
    desc: 'Built-in VECTOR(n) type with L2 (<->), cosine (<=>), and inner-product (<#>) distance operators. Exact k-NN hybrid search combined with relational WHERE filters in one query.',
    color: '#C084FC', glow: 'rgba(192,132,252,0.15)',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
  },
  {
    stat: 'S3', tag: 'CLOUD STORAGE', title: 'S3 & IBM COS Backend',
    desc: 'Swap local disk for Amazon S3 or IBM Cloud Object Storage with a single config flag. AWS Signature V4 over TLS — no SDK, no vendor lock-in.',
    color: '#F59E0B', glow: 'rgba(245,158,11,0.15)',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d="M3 15a4 4 0 0 0 4 4h10a4 4 0 0 0 0-8 4.002 4.002 0 0 0-3.5-5.5A5 5 0 0 0 3 11v4z"/></svg>,
  },
  {
    stat: 'Web UI', tag: 'BROWSER · REST', title: 'Embedded SQL Shell',
    desc: 'Full Leptos/WASM browser SQL console, schema browser, and Swagger REST API served directly from the binary at http://localhost:8081 — no separate front-end server.',
    color: '#F87171', glow: 'rgba(248,113,113,0.15)',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>,
  },
];

// Reusable fade-up animation wrapper
function FadeUp({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function FadeIn({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0 }}
      animate={inView ? { opacity: 1 } : {}}
      transition={{ duration: 0.7, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

// Blinking cursor
function TerminalCursor() {
  return (
    <motion.span
      className="inline-block w-[2px] h-[1em] align-middle ml-0.5"
      style={{ background: '#28C840', verticalAlign: 'middle' }}
      animate={{ opacity: [1, 1, 0, 0] }}
      transition={{ duration: 1, repeat: Infinity, times: [0, 0.49, 0.5, 1] }}
    />
  );
}

// Typewriter that starts after `startDelay` ms, types at `speed` ms/char
function Typewriter({ text, startDelay = 0, speed = 38 }: { text: string; startDelay?: number; speed?: number }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    let timeout: ReturnType<typeof setTimeout>;
    const start = setTimeout(() => {
      const tick = () => {
        i++;
        setDisplayed(text.slice(0, i));
        if (i < text.length) {
          timeout = setTimeout(tick, speed);
        } else {
          setDone(true);
        }
      };
      tick();
    }, startDelay);
    return () => { clearTimeout(start); clearTimeout(timeout); };
  }, [text, startDelay, speed]);

  return (
    <>
      <span style={{ color: '#e2e2e2', letterSpacing: '0.01em' }}>{displayed}</span>
      {/* cursor blinks while typing, stays blinking when done */}
      {(!done || displayed.length > 0) && <TerminalCursor />}
    </>
  );
}

// ── Quick Start Section ────────────────────────────────────────────────────

// ── Platform-aware install steps ──────────────────────────────────────────────

type QsLineType = { type: string; text: string };

const REL_URL = 'https://github.com/IBM/VyanaDB/releases/download';
const VER = CURRENT_VERSION_NUMBER;

const INSTALL_STEPS: Record<string, {
  shell: string;
  desc: string;
  lines: QsLineType[];
  downloadLabel?: string;
  downloadHref?: string;
}> = {
  mac: {
    shell: 'bash',
    desc: 'Download the release archive for Apple Silicon and extract it. No build tools or Rust toolchain required.',
    downloadLabel: 'Download Binary (GitHub Releases)',
    downloadHref: 'https://github.com/IBM/VyanaDB/releases/latest',
    lines: [
      { type: 'comment', text: '# Download and extract (macOS, Apple Silicon)' },
      { type: 'cmd',     text: `curl -LO ${REL_URL}/v${VER}/vyanadb-${VER}-macos-arm64.tar.gz` },
      { type: 'cmd',     text: `tar -xzf vyanadb-${VER}-macos-arm64.tar.gz` },
      { type: 'cmd',     text: `cd vyanadb-${VER}-macos-arm64` },
      { type: 'blank',   text: '' },
      { type: 'comment', text: '# Make it executable (clear the quarantine flag only if downloaded via a browser)' },
      { type: 'cmd',     text: 'chmod +x vyanadb' },
      { type: 'cmd',     text: 'xattr -d com.apple.quarantine vyanadb 2>/dev/null' },
    ],
  },
  linux: {
    shell: 'bash',
    desc: 'Download the release archive for your architecture and extract it. No build tools or Rust toolchain required.',
    downloadLabel: 'Download Binary (GitHub Releases)',
    downloadHref: 'https://github.com/IBM/VyanaDB/releases/latest',
    lines: [
      { type: 'comment', text: '# Download and extract (Linux, x86_64)' },
      { type: 'cmd',     text: `curl -LO ${REL_URL}/v${VER}/vyanadb-${VER}-linux-x86_64.tar.gz` },
      { type: 'cmd',     text: `tar -xzf vyanadb-${VER}-linux-x86_64.tar.gz` },
      { type: 'cmd',     text: `cd vyanadb-${VER}-linux-x86_64` },
      { type: 'blank',   text: '' },
      { type: 'comment', text: '# Make it executable' },
      { type: 'cmd',     text: 'chmod +x vyanadb' },
    ],
  },
  windows: {
    shell: 'powershell',
    desc: 'Download the release zip and extract it, or run the setup .exe installer. No build tools or Rust toolchain required.',
    downloadLabel: 'Download Binary (GitHub Releases)',
    downloadHref: 'https://github.com/IBM/VyanaDB/releases/latest',
    lines: [
      { type: 'comment', text: '# Download and extract (Windows, x86_64)' },
      { type: 'ps',      text: `Invoke-WebRequest ${REL_URL}/v${VER}/vyanadb-${VER}-windows-x86_64.zip -OutFile vyanadb.zip` },
      { type: 'ps',      text: 'Expand-Archive vyanadb.zip -DestinationPath .' },
      { type: 'ps',      text: `cd vyanadb-${VER}-windows-x86_64` },
      { type: 'blank',   text: '' },
      { type: 'comment', text: '# Or run vyanadb-' + VER + '-windows-x86_64-setup.exe' },
    ],
  },
};

const START_STEP = {
  num: '02',
  label: 'Start',
  title: 'Start the REPL',
  desc: 'Launch VyanaDB pointing at a data directory. A new database has one built-in local account: vyana, passwordless and CLI-only.',
};

const START_LINES: Record<string, QsLineType[]> = {
  mac: [
    { type: 'comment', text: '# Start interactive REPL' },
    { type: 'cmd',     text: './vyanadb --data-dir ./mydb' },
    { type: 'blank',   text: '' },
    { type: 'out',     text: 'User: vyana' },
    { type: 'success', text: '✓ Logged in — vyana> prompt ready' },
  ],
  linux: [
    { type: 'comment', text: '# Start interactive REPL' },
    { type: 'cmd',     text: './vyanadb --data-dir ./mydb' },
    { type: 'blank',   text: '' },
    { type: 'out',     text: 'User: vyana' },
    { type: 'success', text: '✓ Logged in — vyana> prompt ready' },
  ],
  windows: [
    { type: 'comment', text: '# Start interactive REPL' },
    { type: 'ps',      text: '.\\vyanadb.exe --data-dir .\\mydb' },
    { type: 'blank',   text: '' },
    { type: 'out',     text: 'User: vyana' },
    { type: 'success', text: '✓ Logged in — vyana> prompt ready' },
  ],
};

const QS_STEPS_BASE = [
  {
    num: '03',
    label: 'Query',
    title: 'Run your first query',
    desc: 'Use the vyana prompt to run standard SQL. Results stream back as formatted rows.',
    lines: [
      { type: 'prompt',  text: 'CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(100));' },
      { type: 'out',     text: 'Query executed successfully. (0 rows affected)' },
      { type: 'blank',   text: '' },
      { type: 'prompt',  text: "INSERT INTO users VALUES (1, 'Alice');" },
      { type: 'out',     text: 'Query executed successfully. (1 rows affected)' },
      { type: 'blank',   text: '' },
      { type: 'prompt',  text: 'SELECT * FROM users;' },
      { type: 'table',   text: '+----+-------+\n| id | name  |\n+----+-------+\n| 1  | Alice |\n+----+-------+' },
      { type: 'success', text: '✓ 1 row in set.' },
    ],
  },
];

// ── Query Journey Section ──────────────────────────────────────────────────────
const JOURNEY_STEPS = [
  {
    id: 'client',
    label: 'Client',
    sub: 'REPL · TCP · JDBC · Web UI · MCP',
    color: '#94a3b8',
    sql: 'SELECT id, title, embedding <=> \'[...]\' AS dist\nFROM docs WHERE category = \'ai\'\nORDER BY dist LIMIT 5;',
    detail: 'Query arrives via TCP wire, REST, JDBC, or MCP JSON-RPC',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
      </svg>
    ),
  },
  {
    id: 'parser',
    label: 'Parser',
    sub: 'Tokenise · AST · Validate',
    color: '#60a5fa',
    sql: 'AST { Select { cols: [id, title, dist],\n  from: "docs",  where: category=\'ai\',\n  order: embedding<=>vec, limit: 5 } }',
    detail: 'Regex tokeniser strips comments, splits on semicolons, builds a strongly-typed AST',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
      </svg>
    ),
  },
  {
    id: 'auth',
    label: 'Auth / RBAC',
    sub: 'Session · Roles · Column ACL',
    color: '#3ecf8e',
    sql: 'session.user = "alice"\nroles      = ["analyst"]\nprivileges = SELECT on docs.*\nrow_policy = (tenant_id = 42)',
    detail: 'Executor resolves schema, checks table & column grants, applies row-level policies',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    ),
  },
  {
    id: 'executor',
    label: 'Executor',
    sub: 'B+ Tree · Vector k-NN · JOIN',
    color: '#c084fc',
    sql: '→ index scan  idx_category  (category=\'ai\')\n→ vector scan  embedding <=> [...]  k=5\n→ project      id, title, dist\n→ sort + limit',
    detail: 'B+ tree prunes to matching pages; vector distance is computed inline on slotted pages',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
      </svg>
    ),
  },
  {
    id: 'buffer',
    label: 'Buffer Pool',
    sub: 'LRU · 8 KB pages · Pin/Unpin',
    color: '#f59e0b',
    sql: 'pool hit   page_id=1042  (pinned)\npool miss  page_id=1081  → load\npool evict page_id=0931  (dirty→flush)\ncache ratio: 94.2%',
    detail: 'LRU eviction keeps hot pages in RAM; dirty pages flushed before WAL commit',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
      </svg>
    ),
  },
  {
    id: 'wal',
    label: 'WAL',
    sub: 'Undo/Redo · fsync · Checkpoint',
    color: '#f87171',
    sql: 'WAL append  txn=8821  Insert page=1081\nWAL append  txn=8821  Commit\nfsync()  →  durable\ncheckpoint at LSN 0x3fa200',
    detail: 'Every write is logged before the data page is touched — crash-safe by design',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      </svg>
    ),
  },
  {
    id: 'storage',
    label: 'Storage',
    sub: 'Local FS · S3 · IBM COS',
    color: '#22976a',
    sql: 'segment  seg-0004.dat  (local)\noffset   0x1f4000  →  8 KB page\nreturned 5 rows  in 0.8 ms\n→ JSON stream to client ✓',
    detail: 'Segments land on local disk or object storage — same engine, pluggable backend',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
      </svg>
    ),
  },
];

function QueryJourneySection() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  // Auto-advance through steps when in view
  useEffect(() => {
    if (!inView) return;
    setPlaying(true);
    setActive(0);
  }, [inView]);

  useEffect(() => {
    if (!playing) return;
    if (active >= JOURNEY_STEPS.length - 1) {
      // pause 2s at end, then restart
      const t = setTimeout(() => { setActive(0); }, 2200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setActive(a => a + 1), 820);
    return () => clearTimeout(t);
  }, [active, playing]);

  const step = JOURNEY_STEPS[active];

  return (
    <section ref={ref} className="px-6 py-16">
      <div className="max-w-[960px] mx-auto">
        <FadeUp className="text-center mb-10">
          <p className="eyebrow mb-2">QUERY LIFECYCLE</p>
          <h2 className="section-title font-display text-[28px] font-bold mb-2">Watch a query travel through VyanaDB</h2>
          <p className="text-slate text-[14px]">Click any layer to inspect what happens at each stage.</p>
        </FadeUp>

        <motion.div
          className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-stretch"
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* ── Left: step list ── */}
          <div className="flex flex-col gap-1.5">
            {JOURNEY_STEPS.map((s, i) => {
              const isActive = i === active;
              const isPast   = i < active;
              return (
                <button
                  key={s.id}
                  onClick={() => { setPlaying(false); setActive(i); }}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all duration-200 group"
                  style={{
                    background:   isActive ? s.color + '14' : 'transparent',
                    border:       `1px solid ${isActive ? s.color + '55' : 'rgba(255,255,255,0.06)'}`,
                    boxShadow:    isActive ? `0 4px 18px ${s.color}18` : 'none',
                  }}
                >
                  {/* Step number / check */}
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-mono text-[10px] font-bold transition-all duration-200"
                    style={{
                      background: isActive ? s.color : isPast ? s.color + '30' : 'rgba(255,255,255,0.06)',
                      color:      isActive ? '#000'  : isPast ? s.color        : 'rgba(255,255,255,0.3)',
                      border:     isPast && !isActive ? `1px solid ${s.color}44` : 'none',
                    }}
                  >
                    {isPast && !isActive
                      ? <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      : String(i + 1).padStart(2, '0')}
                  </span>

                  {/* Icon */}
                  <span style={{ color: isActive ? s.color : 'rgba(255,255,255,0.25)', transition: 'color 0.2s' }}>
                    {s.icon}
                  </span>

                  <div className="min-w-0">
                    <div
                      className="font-display font-semibold text-[12.5px] leading-tight"
                      style={{ color: isActive ? s.color : isPast ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.35)' }}
                    >
                      {s.label}
                    </div>
                    <div className="font-mono text-[10px] text-slate truncate">{s.sub}</div>
                  </div>

                  {/* Active pulse dot */}
                  {isActive && (
                    <motion.span
                      className="ml-auto w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: s.color }}
                      animate={{ opacity: [1, 0.3, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                    />
                  )}
                </button>
              );
            })}

            {/* Play/pause */}
            <button
              onClick={() => setPlaying(p => !p)}
              className="mt-1 flex items-center gap-2 justify-center px-3 py-2 rounded-xl border border-line text-slate text-[11px] font-mono hover:border-pulse/40 hover:text-pulse transition-colors"
            >
              {playing
                ? <><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> pause</>
                : <><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg> play</>}
            </button>
          </div>

          {/* ── Right: detail panel ── */}
          <div
            className="rounded-2xl overflow-hidden flex flex-col"
            style={{ background: '#111', boxShadow: '0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)' }}
          >
            {/* Title bar */}
            <div
              className="flex items-center gap-2 px-4 py-[10px] shrink-0"
              style={{ background: '#1c1c1c', borderBottom: '1px solid rgba(255,255,255,0.07)' }}
            >
              <span className="w-3 h-3 rounded-full" style={{ background: '#FF5F57' }} />
              <span className="w-3 h-3 rounded-full" style={{ background: '#FEBC2E' }} />
              <span className="w-3 h-3 rounded-full" style={{ background: '#28C840' }} />
              <span className="ml-3 font-mono text-[11px]" style={{ color: '#555' }}>vyanadb internals</span>
              <span
                className="ml-auto font-mono text-[10px] px-2 py-0.5 rounded-full"
                style={{ background: step.color + '18', color: step.color, border: `1px solid ${step.color}30` }}
              >
                {step.label}
              </span>
            </div>

            {/* Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                className="flex-1 flex flex-col p-5 gap-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {/* Description */}
                <div className="flex items-start gap-3">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: step.color + '18', color: step.color, border: `1px solid ${step.color}30` }}
                  >
                    {step.icon}
                  </span>
                  <div>
                    <div className="font-display font-bold text-[15px] mb-1" style={{ color: step.color }}>{step.label}</div>
                    <p className="text-[12.5px] text-slate leading-relaxed">{step.detail}</p>
                  </div>
                </div>

                {/* Internal state / log block */}
                <div
                  className="rounded-xl p-4 flex-1"
                  style={{
                    background: '#0a0a0a',
                    border: `1px solid ${step.color}22`,
                    boxShadow: `inset 0 0 0 1px ${step.color}08`,
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: step.color }} />
                    <span className="font-mono text-[10px]" style={{ color: step.color + 'aa' }}>
                      internal · {step.sub}
                    </span>
                  </div>
                  <pre
                    className="font-mono text-[11.5px] leading-[1.8] m-0 whitespace-pre"
                    style={{ color: '#8b9ab0' }}
                  >
                    {step.sql}
                  </pre>
                </div>

                {/* Progress bar */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-[3px] rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: `linear-gradient(90deg, ${step.color}, ${step.color}88)` }}
                      initial={{ width: '0%' }}
                      animate={{ width: `${((active + 1) / JOURNEY_STEPS.length) * 100}%` }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-slate shrink-0">
                    {active + 1} / {JOURNEY_STEPS.length}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}



function detectOS(): 'mac' | 'windows' | 'linux' {
  if (typeof navigator === 'undefined') return 'mac';
  const ua = navigator.userAgent.toLowerCase();
  const plat = (navigator.platform ?? '').toLowerCase();
  if (plat.startsWith('win') || ua.includes('windows')) return 'windows';
  if (plat.startsWith('mac') || ua.includes('mac os')) return 'mac';
  return 'linux';
}

// OS icon SVGs (inline, no external deps)
const OS_ICONS: Record<string, ReactNode> = {
  mac: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
    </svg>
  ),
  linux: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489.117.779.567 1.563 1.276 2.05.29.197.681.314 1.095.426-.24.268-.48.54-.714.8-.18.2-.375.39-.555.58-.375.39-.714.79-1.017 1.19C2.8 22.7 2.315 23.35 2.2 24h2.4c.1-.5.28-1 .5-1.5.22-.5.48-1.01.77-1.5.15-.25.32-.5.5-.75.18-.24.37-.5.56-.75-.08-.13-.17-.26-.24-.4a4.1 4.1 0 0 1-.41-1.35c-.09-.6-.02-1.2.16-1.77.36-1.14 1.15-2.37 1.86-3.29.7-.92 1.3-1.78 1.7-2.73.4-.95.6-2.2.56-3.55C10.1 4.3 11.5 1.5 12.5 1.5c1 0 2.4 2.8 2.36 7.86-.04 1.35.16 2.6.56 3.55.4.95 1 1.81 1.7 2.73.71.92 1.5 2.15 1.86 3.29.18.57.25 1.17.16 1.77a4.1 4.1 0 0 1-.41 1.35c-.07.14-.16.27-.24.4.19.25.38.51.56.75.18.25.35.5.5.75.29.49.55 1 .77 1.5.22.5.4 1 .5 1.5h2.4c-.115-.65-.6-1.3-1.383-2.14-.303-.4-.642-.8-1.017-1.19-.18-.19-.375-.38-.555-.58-.234-.26-.474-.532-.714-.8.414-.112.805-.229 1.095-.426.709-.487 1.159-1.271 1.276-2.05.123-.805-.009-1.657-.287-2.489-.589-1.771-1.831-3.47-2.716-4.521-.75-1.067-.974-1.928-1.05-3.02-.065-1.491 1.056-5.965-3.17-6.298A6.85 6.85 0 0 0 12.504 0z"/>
    </svg>
  ),
  windows: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801"/>
    </svg>
  ),
};

const OS_PLATFORMS = [
  { id: 'mac' as const,     label: 'macOS',   shell: 'zsh' },
  { id: 'linux' as const,   label: 'Linux',   shell: 'bash' },
  { id: 'windows' as const, label: 'Windows', shell: 'powershell' },
];

function QsLine({ line, show }: { line: QsLineType; show: boolean }) {
  const colors: Record<string, string> = {
    comment: '#6b7a99',
    cmd:     '#e2e2e2',
    ps:      '#e2e2e2',
    out:     '#94a3b8',
    success: '#3ECF8E',
    prompt:  '#e2e2e2',
    table:   '#94a3b8',
    blank:   'transparent',
  };
  if (line.type === 'blank') return <div className="h-3" />;
  if (line.type === 'table') return (
    <motion.pre
      className="font-mono text-[12px] leading-[1.7] m-0 p-0 bg-transparent whitespace-pre"
      style={{ color: colors.table }}
      initial={{ opacity: 0 }}
      animate={show ? { opacity: 1 } : { opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {line.text}
    </motion.pre>
  );
  return (
    <motion.div
      className="flex gap-2 font-mono text-[12.5px] leading-[1.7]"
      initial={{ opacity: 0, x: -8 }}
      animate={show ? { opacity: 1, x: 0 } : { opacity: 0, x: -8 }}
      transition={{ duration: 0.28 }}
    >
      {line.type === 'prompt' && <span style={{ color: '#3ECF8E', userSelect: 'none', flexShrink: 0 }}>vyana&gt;</span>}
      {line.type === 'cmd'    && <span style={{ color: '#3ECF8E', userSelect: 'none', flexShrink: 0 }}>$</span>}
      {line.type === 'ps'     && <span style={{ color: '#7eb3ff', userSelect: 'none', flexShrink: 0 }}>PS&gt;</span>}
      <span style={{ color: colors[line.type] ?? '#e2e2e2' }}>{line.text}</span>
    </motion.div>
  );
}

function QuickStartSection() {
  const [os, setOs] = useState<'mac' | 'windows' | 'linux'>('mac');
  const [active, setActive] = useState(0); // 0=Install, 1=Start, 2=Query
  const [visibleLines, setVisibleLines] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  // Detect OS on mount
  useEffect(() => { setOs(detectOS()); }, []);

  // Build the full steps array: Install (os-aware) + Start + Query
  const installStep = {
    num: '01',
    label: 'Install',
    desc: INSTALL_STEPS[os].desc,
    lines: INSTALL_STEPS[os].lines,
  };
  const startStep = { ...START_STEP, lines: START_LINES[os] };
  const allSteps = [installStep, startStep, ...QS_STEPS_BASE];

  // Animate lines in one by one whenever active step, os, or inView changes
  useEffect(() => {
    if (!inView) return;
    setVisibleLines(0);
    const lines = allSteps[active].lines;
    const ids: ReturnType<typeof setTimeout>[] = [];
    lines.forEach((_, idx) => {
      const id = setTimeout(() => setVisibleLines(idx + 1), idx * 110 + 120);
      ids.push(id);
    });
    return () => ids.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, os, inView]);

  const currentShell = active <= 1 ? INSTALL_STEPS[os].shell : 'sql';
  const downloadInfo = active === 0 ? INSTALL_STEPS[os].downloadLabel : undefined;
  const downloadHref = active === 0 ? INSTALL_STEPS[os].downloadHref : undefined;

  return (
    <section ref={ref} className="px-6 py-16">
      <div className="max-w-[960px] mx-auto">

        {/* Header */}
        <FadeUp className="text-center mb-10">
          <p className="eyebrow mb-2">UP IN 60 SECONDS</p>
          <h2 className="section-title font-display text-[28px] font-bold mb-2">From zero to first query</h2>
          <p className="text-slate text-[14px]">Three steps. One binary. No config.</p>
        </FadeUp>

        {/* OS picker — centred above the cards */}
        <FadeUp className="flex justify-center mb-6">
          <div
            className="inline-flex items-center gap-1 rounded-xl p-1"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            {OS_PLATFORMS.map(platform => (
              <button
                key={platform.id}
                onClick={() => { setOs(platform.id); setActive(0); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-mono font-medium transition-all duration-150 select-none"
                style={{
                  background: os === platform.id ? 'rgba(62,207,142,0.14)' : 'transparent',
                  color:      os === platform.id ? '#3ECF8E' : '#6b7a99',
                  border:     os === platform.id ? '1px solid rgba(62,207,142,0.28)' : '1px solid transparent',
                }}
              >
                <span style={{ color: os === platform.id ? '#3ECF8E' : '#6b7a99' }}>
                  {OS_ICONS[platform.id]}
                </span>
                {platform.label}
              </button>
            ))}
          </div>
        </FadeUp>

        {/* Two-column layout */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-stretch"
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* ── Left: step list ── */}
          <div className="flex flex-col gap-3">
            {allSteps.map((step, i) => (
              <button
                key={step.num}
                onClick={() => setActive(i)}
                className="text-left rounded-2xl border transition-all duration-200 px-5 py-4 group"
                style={{
                  borderColor: active === i ? '#3ECF8E55' : 'rgb(var(--c-line))',
                  background:  active === i ? 'rgba(62,207,142,0.07)' : 'rgba(var(--c-surface),0.5)',
                  boxShadow:   active === i ? '0 4px 20px rgba(62,207,142,0.1)' : 'none',
                }}
              >
                <div className="flex items-center gap-3 mb-1.5">
                  <span
                    className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      color:      active === i ? '#3ECF8E' : 'rgb(var(--c-slate-dark))',
                      background: active === i ? 'rgba(62,207,142,0.15)' : 'rgba(var(--c-line),0.5)',
                    }}
                  >
                    {step.num}
                  </span>
                  <span
                    className="font-display font-semibold text-[13.5px]"
                    style={{ color: active === i ? '#3ECF8E' : 'rgb(var(--c-mist))' }}
                  >
                    {step.label}
                  </span>
                  {active === i && (
                    <motion.span
                      layoutId="qs-active-dot"
                      className="ml-auto w-1.5 h-1.5 rounded-full bg-pulse"
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                    />
                  )}
                </div>
                <p className="text-[12px] text-slate leading-[1.6]">{step.desc}</p>
              </button>
            ))}

            {/* Download button for Windows */}
            {downloadInfo && downloadHref && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <a
                  href={downloadHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-2.5 text-[12.5px] rounded-xl border font-mono font-medium transition-all duration-150"
                  style={{
                    borderColor: 'rgba(126,179,255,0.3)',
                    background:  'rgba(126,179,255,0.07)',
                    color:       '#7eb3ff',
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  {downloadInfo}
                </a>
              </motion.div>
            )}

            {/* CTA inside left panel */}
            <motion.div whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.98 }} className="mt-1">
              <Link
                to="/docs/quick-start"
                className="btn-primary w-full justify-center py-2.5 text-[13px] rounded-xl"
              >
                Full Quick Start Guide →
              </Link>
            </motion.div>
          </div>

          {/* ── Right: terminal ── */}
          <div
            className="rounded-2xl overflow-hidden flex flex-col"
            style={{ background: '#141414', boxShadow: '0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.07)' }}
          >
            {/* Title bar */}
            <div
              className="flex items-center gap-2 px-4 py-[10px] shrink-0 select-none"
              style={{ background: '#1f1f1f', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
            >
              {/* Traffic lights — only on macOS style */}
              <span className="w-3 h-3 rounded-full" style={{ background: '#FF5F57' }} />
              <span className="w-3 h-3 rounded-full" style={{ background: '#FEBC2E' }} />
              <span className="w-3 h-3 rounded-full" style={{ background: '#28C840' }} />

              {/* Step tab pills */}
              <div className="ml-4 flex gap-1.5">
                {allSteps.map((step, i) => (
                  <button
                    key={step.num}
                    onClick={() => setActive(i)}
                    className="font-mono text-[11px] px-3 py-0.5 rounded-md transition-all duration-150"
                    style={{
                      background: active === i ? 'rgba(62,207,142,0.18)' : 'transparent',
                      color:      active === i ? '#3ECF8E' : '#6b7a99',
                      border:     active === i ? '1px solid rgba(62,207,142,0.3)' : '1px solid transparent',
                    }}
                  >
                    {step.label}
                  </button>
                ))}
              </div>

              {/* Shell indicator — right side */}
              <span className="ml-auto font-mono text-[11px]" style={{ color: '#4a4a4a' }}>
                {currentShell}
              </span>
            </div>

            {/* Code body */}
            <div className="flex-1 px-6 py-5 overflow-y-auto min-h-[260px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${active}-${os}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  {allSteps[active].lines.map((line, li) => (
                    <QsLine key={li} line={line} show={li < visibleLines} />
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Step indicator dots */}
            <div className="flex justify-center gap-2 pb-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              {allSteps.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className="mt-3 rounded-full transition-all duration-200"
                  style={{
                    width:      active === i ? 20 : 6,
                    height:     6,
                    background: active === i ? '#3ECF8E' : 'rgba(255,255,255,0.15)',
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <div className="relative">
      {/* ── Radial glow ── */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[600px]"
        style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 0%, rgba(62,207,142,0.15), transparent 70%)' }} />

      {/* ── Announce banner ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7, ease: 'easeOut' }}
        className="announce-bar text-center py-2.5 px-4 text-[13px] text-slate mt-16"
      >
        <span className="inline-flex items-center gap-1.5 border border-pulse/40 rounded-full px-2.5 py-0.5 mr-2.5 text-[11px] font-bold text-pulse-bright bg-pulse/12 font-mono">
          {CURRENT_VERSION}
        </span>
        VyanaDB is actively being built — Vector Search, MCP &amp; S3/COS storage shipping now.{' '}
        <Link to="/docs/operations/roadmap" className="text-pulse font-semibold hover:text-pulse-bright transition-colors">See Roadmap →</Link>
      </motion.div>

      {/* ── Developer scope notice ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.85, ease: 'easeOut' }}
        className="text-center py-2 px-4"
      >
        <div
          className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12px]"
          style={{
            background: 'rgba(217,119,6,0.08)',
            border: '1px solid rgba(217,119,6,0.25)',
            color: '#D97706',
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
          </svg>
          <span>
            <strong style={{ fontWeight: 600 }}>Developer environment only</strong>
            {' '}— designed for local prototyping, AI apps &amp; integration testing.{' '}
            Production support is on the{' '}
            <Link
              to="/docs/operations/roadmap"
              style={{ color: '#D97706', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              roadmap
            </Link>.
          </span>
        </div>
      </motion.div>

      {/* ── Hero ── */}
      <section ref={heroRef} className="relative pt-[80px] pb-[140px] text-center px-6 overflow-hidden">
        <motion.div style={{ y: heroY, opacity: heroOpacity }}>

          <motion.div
            className="hero-badge mb-7"
            initial={{ opacity: 0, scale: 0.88, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            HYBRID OLTP/OLAP · VECTOR-NATIVE · AI-READY · CLOUD-NATIVE
          </motion.div>

          <motion.div
            className="flex items-center justify-center gap-2 mb-5"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.95, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Icon is 400×400 viewBox but mark only occupies ~55% of it,
                so we render at 1.8× the desired visual size to compensate */}
            <motion.img
              src={`${import.meta.env.BASE_URL}vyana-icon.svg`}
              alt="VyanaDB"
              style={{
                width: 'clamp(80px, 11vw, 130px)',
                height: 'clamp(80px, 11vw, 130px)',
                filter: 'drop-shadow(0 0 28px rgba(99,102,241,0.5))',
                flexShrink: 0,
              }}
              animate={{ filter: [
                'drop-shadow(0 0 20px rgba(99,102,241,0.4))',
                'drop-shadow(0 0 38px rgba(34,211,238,0.7))',
                'drop-shadow(0 0 20px rgba(99,102,241,0.4))',
              ]}}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <h1
              className="font-display font-extrabold text-mist tracking-tight"
              style={{ fontSize: 'clamp(56px, 9vw, 88px)', letterSpacing: '-2px', lineHeight: 1 }}
            >
              Vyana<span className="text-pulse">DB</span>
            </h1>
          </motion.div>

          <motion.p
            className="font-mono text-[13px] font-semibold uppercase tracking-[2.5px] text-royal mb-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.1 }}
          >
            SECURE · HIGH-PERFORMANCE · HYBRID DATABASE
          </motion.p>

          <motion.p
            className="max-w-[640px] mx-auto text-[17px] leading-[1.75] text-slate mb-10"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.2, ease: 'easeOut' }}
          >
            Written in pure Rust, VyanaDB delivers high-performance SQL with{' '}
            <strong className="text-pulse">WAL-backed ACID transactions</strong>,{' '}
            <strong className="text-pulse-bright">B+ tree indexes</strong>, native{' '}
            <strong className="text-ember">vector search</strong>, and an{' '}
            <strong className="text-royal">MCP server</strong> for AI/LLM workloads.
          </motion.p>

          <motion.div
            className="flex flex-wrap gap-3 justify-center mb-8"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 1.35, ease: 'easeOut' }}
          >
            <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/docs" className="btn-primary px-7 py-3 text-sm rounded-full">
                Read the Docs →
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/docs/operations/architecture" className="btn-secondary px-7 py-3 text-sm rounded-full">
                Architecture
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/docs/sql/vector-search" className="btn-secondary px-7 py-3 text-sm rounded-full">
                Vector Search
              </Link>
            </motion.div>
          </motion.div>

          {/* Install snippet — macOS terminal style */}
          <motion.div
            className="max-w-[580px] mx-auto rounded-2xl overflow-hidden"
            style={{
              background: '#1a1a1a',
              boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)',
            }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 1.5 }}
            whileHover={{ boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 0 0 1px rgba(62,207,142,0.3)' }}
          >
            {/* Title bar */}
            <div
              className="flex items-center gap-2 px-4 py-[10px] relative select-none"
              style={{ background: '#323232', borderBottom: '1px solid rgba(255,255,255,0.10)' }}
            >
              <span className="w-[13px] h-[13px] rounded-full flex-shrink-0" style={{ background: '#FF5F57', boxShadow: '0 0 0 0.5px rgba(0,0,0,0.25)' }} />
              <span className="w-[13px] h-[13px] rounded-full flex-shrink-0" style={{ background: '#FEBC2E', boxShadow: '0 0 0 0.5px rgba(0,0,0,0.25)' }} />
              <span className="w-[13px] h-[13px] rounded-full flex-shrink-0" style={{ background: '#28C840', boxShadow: '0 0 0 0.5px rgba(0,0,0,0.25)' }} />
              <span
                className="absolute left-1/2 -translate-x-1/2 text-[12px] font-medium"
                style={{ color: '#9a9a9a', fontFamily: '-apple-system, "SF Pro Text", sans-serif', letterSpacing: '0.01em' }}
              >
                bash
              </span>
            </div>
            {/* Command body */}
            <div className="px-5 py-[14px] text-left flex items-center gap-3" style={{ fontFamily: '"SF Mono", "Fira Code", "Cascadia Code", monospace', fontSize: '13.5px' }}>
              <span style={{ color: '#28C840', userSelect: 'none', flexShrink: 0 }}>$</span>
              <Typewriter text="brew install vyanadb" startDelay={1600} speed={38} />
            </div>
            {/* Footer note — inside the card so it's on dark bg, not under the shadow */}
            <div
              className="px-5 py-2.5 text-center"
              style={{ borderTop: '1px solid rgba(255,255,255,0.07)', fontFamily: '"SF Mono", "Fira Code", "Cascadia Code", monospace', fontSize: '11px', color: '#7a7a7a' }}
            >
              see{' '}
              <Link to="/docs/installation" style={{ color: '#3ECF8E', textDecoration: 'underline', textUnderlineOffset: '3px' }}>Installation Guide</Link>
            </div>
          </motion.div>

        </motion.div>
      </section>



         {/* ── Features ── */}
      <section className="max-w-[960px] mx-auto px-6 pb-20">
        <FadeUp className="text-center mb-12">
          <p className="eyebrow mb-3">WHY VYANADB</p>
          <h2 className="section-title font-display text-3xl font-bold mb-2">Built around one idea: one engine, both workloads.</h2>
          <p className="text-slate text-[15px] max-w-[500px] mx-auto">One binary. All the features. No external dependencies.</p>
        </FadeUp>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map(({ stat, tag, title, desc, color, glow, icon }, i) => (
            <motion.div
              key={title}
              className="relative rounded-2xl border border-line bg-surface overflow-hidden cursor-default"
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -6, transition: { duration: 0.22, ease: 'easeOut' } }}
              style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.2)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = color + '66'; (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 32px ${glow}, 0 2px 8px rgba(0,0,0,0.3)`; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = ''; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 16px rgba(0,0,0,0.2)'; }}
            >
              {/* Top colour bar */}
              <div className="h-[3px] w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}44)` }} />

              <div className="p-6">
                {/* Icon + tag row */}
                <div className="flex items-center justify-between mb-5">
                  <motion.div
                    className="w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ background: color + '18', border: `1px solid ${color}30`, color }}
                    whileHover={{ scale: 1.08, rotate: 4 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                  >
                    {icon}
                  </motion.div>
                  <span
                    className="font-mono text-[10px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full"
                    style={{ color, background: color + '15', border: `1px solid ${color}25` }}
                  >
                    {tag}
                  </span>
                </div>

                {/* Stat */}
                <motion.div
                  className="font-display font-extrabold mb-1 leading-none"
                  style={{ fontSize: 'clamp(28px, 4vw, 36px)', color }}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.08 + 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  {stat}
                </motion.div>

                {/* Title */}
                <h3 className="font-display text-[14.5px] font-semibold text-mist mb-2.5">{title}</h3>

                {/* Desc */}
                <p className="text-[12.5px] text-slate leading-[1.7]">{desc}</p>
              </div>

              {/* Bottom glow on hover — absolutely positioned radial */}
              <motion.div
                className="absolute inset-0 pointer-events-none rounded-2xl opacity-0"
                style={{ background: `radial-gradient(ellipse 80% 60% at 50% 120%, ${glow}, transparent 70%)` }}
                whileHover={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              />
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Query Journey ── */}
      <QueryJourneySection />

      {/* ── VyanaDB vs PostgreSQL ── */}
      <VsPostgres />

      {/* ── Terminal ── */}
      <QuickStartSection />

      {/* ── Contributors ── */}
      <Contributors />

      {/* ── CTA ── */}
      <section className="px-6 py-24 text-center relative overflow-hidden">
        {/* Ambient glow */}
        <div className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse 50% 60% at 50% 50%, rgba(62,207,142,0.07), transparent 70%)' }} />

        <FadeUp>
          <p className="eyebrow mb-4">DOCUMENTATION</p>
          <h2 className="section-title font-display text-[32px] font-bold mb-4">Ready to dive in?</h2>
          <p className="text-slate text-[15px] max-w-[500px] mx-auto mb-9">
            Full documentation covering installation, SQL reference, TLS, vector search, architecture, and more.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/docs" className="btn-primary px-8 py-3 text-sm rounded-full">Read the Docs →</Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/docs/installation" className="btn-secondary px-8 py-3 text-sm rounded-full">Installation Guide</Link>
            </motion.div>
          </div>
        </FadeUp>
      </section>
    </div>
  );
}
