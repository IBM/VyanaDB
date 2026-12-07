import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const INSIDE_MODULES = [
  {
    id: 'sql',
    label: 'SQL + OLAP',
    color: '#3ECF8E',
    note: 'Parser, AST, joins, CTEs & parallel CSV/JSONL ingest — no separate server/client binaries.',
  },
  {
    id: 'storage',
    label: 'WAL + B+ Trees',
    color: '#86EFAC',
    note: '8 KB slotted pages, LRU buffer pool & crash recovery — zero external storage libs.',
  },
  {
    id: 'vector',
    label: 'VECTOR(n)',
    color: '#C084FC',
    note: 'Native L2 (<->), Cosine (<=>) & Inner Product (<#>) search — no pgvector extension needed.',
  },
  {
    id: 'tls',
    label: 'TCP + rustls',
    color: '#60A5FA',
    note: 'Multi-threaded port 8926 server, RBAC & TLS 1.2/1.3 — no OpenSSL or libpq shared libs.',
  },
  {
    id: 'webui',
    label: 'WASM Web UI',
    color: '#38BDF8',
    note: 'Leptos/WASM SQL shell & Swagger docs at :8081 — replaces separate pgAdmin / DBeaver installs.',
  },
  {
    id: 'mcp',
    label: 'MCP + S3/COS',
    color: '#F59E0B',
    note: 'Built-in /vyana_mcp AI endpoint & AWS SigV4 cloud storage — no adapters or cloud SDKs.',
  },
];

export default function BinaryFootprint() {
  const [activeId, setActiveId] = useState<string>('sql');
  const current = INSIDE_MODULES.find((m) => m.id === activeId) ?? INSIDE_MODULES[0];

  return (
    <section className="max-w-[1040px] mx-auto px-6 py-16 relative">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border border-line bg-surface p-7 sm:p-9 relative overflow-hidden"
        style={{ boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}
      >
        {/* Subtle emerald corner glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(62,207,142,0.12), transparent 70%)' }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-8 lg:gap-10 items-center relative">
          {/* Left: Bold size stat + proportional 2-bar visual */}
          <div>
            <p className="eyebrow mb-3">SINGLE-BINARY FOOTPRINT</p>
            <div className="flex items-baseline gap-3 mb-2">
              <span
                className="font-display font-extrabold stat-value leading-none"
                style={{ fontSize: 'clamp(40px, 5vw, 56px)', letterSpacing: '-2px' }}
              >
                &lt;10 MB
              </span>
              <span className="font-mono text-[12px] text-slate">
                one static file
              </span>
            </div>
            <p className="text-[14px] text-slate leading-relaxed mb-6">
              Server binaries, client tools, and shared libraries add up quickly.
              VyanaDB packs everything into a single executable under 10 MB.
            </p>

            {/* Minimal 2-bar scale comparison */}
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between text-[12px] mb-1.5">
                  <span className="font-display font-bold text-pulse">VyanaDB</span>
                  <span className="font-mono text-[11px] font-bold text-pulse">&lt;10 MB · 1 binary</span>
                </div>
                <div className="h-2.5 rounded-full bg-surface2 border border-line overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: '10%' }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{
                      background: 'linear-gradient(90deg, #3ECF8E, #86EFAC)',
                      boxShadow: '0 0 12px rgba(62,207,142,0.5)',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[12px] mb-1.5">
                  <span className="font-display font-medium text-mist/80">Typical DB stack</span>
                  <span className="font-mono text-[11px] text-slate">Tens of MB + shared libs &amp; extensions</span>
                </div>
                <div className="h-2.5 rounded-full bg-surface2 border border-line overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: '78%' }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-slate-dark/50"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive "What fits inside" chip grid */}
          <div className="rounded-xl border border-line bg-surface2 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-dark font-semibold">
                What fits inside &lt;10 MB
              </span>
              <Link
                to="/docs/installation"
                className="font-mono text-[11px] text-pulse hover:text-pulse-bright transition-colors"
              >
                Download →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
              {INSIDE_MODULES.map((mod) => {
                const active = mod.id === activeId;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveId(mod.id)}
                    onMouseEnter={() => setActiveId(mod.id)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg border text-left font-mono text-[11.5px] font-semibold transition-all cursor-pointer"
                    style={{
                      borderColor: active ? `${mod.color}66` : 'rgb(var(--c-line))',
                      background: active ? `${mod.color}14` : 'rgb(var(--c-surface))',
                      color: active ? mod.color : 'rgb(var(--c-mist))',
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: mod.color }}
                    />
                    <span className="truncate">{mod.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Single concise live description line */}
            <div className="min-h-[48px] flex items-center rounded-lg border border-line bg-surface px-4 py-3">
              <AnimatePresence mode="wait">
                <motion.p
                  key={current.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="text-[12.5px] text-slate leading-relaxed"
                >
                  <strong className="font-semibold" style={{ color: current.color }}>
                    {current.label}:
                  </strong>{' '}
                  {current.note}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
