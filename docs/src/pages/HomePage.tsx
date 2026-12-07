import { Link } from 'react-router-dom';
import { motion, AnimatePresence, animate, useInView, useMotionValue, useScroll, useTransform } from 'framer-motion';
import { useRef, useState, useEffect, type ReactNode } from 'react';
import { CURRENT_VERSION, CURRENT_VERSION_NUMBER } from '../data/version';
import Contributors from '../components/Contributors';
import VsPostgres from '../components/VsPostgres';
import BinaryFootprint from '../components/BinaryFootprint';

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

const oltpSubsystems = [
  {
    num: '01',
    title: 'ACID WAL Engine',
    desc: 'Write-ahead logging with undo/redo crash recovery, implicit & explicit transactions, and fine-grained B+ tree indexing.',
    color: '#86EFAC',
    tag: 'TRANSACTIONS'
  },
  {
    num: '02',
    title: 'Fine-Grained RBAC',
    desc: 'Role-based access control with table, column, and row-level policies, utilizing UUID authentication with salt-hashed passwords.',
    color: '#3ECF8E',
    tag: 'SECURITY'
  },
  {
    num: '03',
    title: 'S3/COS Cloud Persistence',
    desc: 'Amazon S3 or IBM Cloud Object Storage segment backend. AWS Signature V4 over TLS with zero SDK dependencies.',
    color: '#F59E0B',
    tag: 'CLOUD PERSISTENCE'
  }
];

const olapSubsystems = [
  {
    num: '04',
    title: 'OLAP Analytical Joins',
    desc: 'Star/Snowflake schema multi-table joins, multi-column GROUP BY, HAVING filters, CTE pipelines, and CASE WHEN bucketing.',
    color: '#10B981',
    tag: 'ANALYTICS'
  },
  {
    num: '05',
    title: 'AI-Native Vector Similarity',
    desc: 'Fixed-length VECTOR(n) type with Euclidean, Cosine, and Inner Product metrics, complete with native vector aggregation support.',
    color: '#C084FC',
    tag: 'VECTOR SEARCH'
  },
  {
    num: '06',
    title: 'Parallel Bulk Ingestion',
    desc: 'Rayon-driven parallel byte-offset CSV sharding, JSON, and JSONL data ingestion via LOAD DATA INFILE.',
    color: '#38BDF8',
    tag: 'DATA PIPELINES'
  }
];

const coreStatusMap: Record<string, { title: string; stat: string; desc: string; color: string }> = {
  '01': {
    title: 'ACID WAL Engine',
    stat: 'WAL WRITER ACTIVE',
    desc: 'Flushing 8KB slotted frames, writing redo log',
    color: '#86EFAC'
  },
  '02': {
    title: 'Fine-Grained RBAC',
    stat: 'AUTHORIZING CALL',
    desc: 'Evaluating row policies, scanning user roles',
    color: '#3ECF8E'
  },
  '03': {
    title: 'Cloud Persistence',
    stat: 'S3 CLOUD SYNC',
    desc: 'Streaming block segments to IBM COS / S3 bucket',
    color: '#F59E0B'
  },
  '04': {
    title: 'OLAP Analytical Joins',
    stat: 'OLAP SCANNING',
    desc: 'Chaining CTE pipelines, executing parallel star join',
    color: '#10B981'
  },
  '05': {
    title: 'AI-Native Vector Similarity',
    stat: 'AI SIMILARITY MATCH',
    desc: 'Calculating Cosine & L2 metrics on VECTOR(1536)',
    color: '#C084FC'
  },
  '06': {
    title: 'Parallel Bulk Ingestion',
    stat: 'RAYON BATCH INGEST',
    desc: 'Parsing parallel CSV/JSONL streams at CPU capacity',
    color: '#38BDF8'
  }
};
// Content for the "Why VyanaDB" arc tabs — pill label, workload group and lead-word bullets
const whyPanels: Record<string, { pill: string; group: string; bullets: [string, string][] }> = {
  '01': {
    pill: 'Transactions', group: 'OLTP · Transactional core',
    bullets: [['ACID', 'transactions, implicit & explicit'], ['Undo/redo', 'crash recovery via WAL'], ['B+ tree', 'fine-grained indexing'], ['8KB', 'slotted page frames']],
  },
  '02': {
    pill: 'Security', group: 'OLTP · Transactional core',
    bullets: [['Role-based', 'access control'], ['Table, column & row', 'level policies'], ['UUID', 'authentication'], ['Salt-hashed', 'passwords']],
  },
  '03': {
    pill: 'Cloud', group: 'OLTP · Transactional core',
    bullets: [['Amazon S3', 'or IBM Cloud Object Storage'], ['AWS Signature V4', 'over TLS'], ['Zero', 'SDK dependencies'], ['Segment', 'backend persistence']],
  },
  '04': {
    pill: 'Analytics', group: 'OLAP · Analytical core',
    bullets: [['Star/Snowflake', 'multi-table joins'], ['Multi-column', 'GROUP BY with HAVING'], ['CTE', 'pipelines'], ['CASE WHEN', 'bucketing']],
  },
  '05': {
    pill: 'Vector Search', group: 'OLAP · Analytical core',
    bullets: [['VECTOR(n)', 'fixed-length type'], ['Euclidean, Cosine', 'and Inner Product metrics'], ['Native', 'vector aggregation']],
  },
  '06': {
    pill: 'Pipelines', group: 'OLAP · Analytical core',
    bullets: [['Rayon', 'parallel ingestion'], ['Byte-offset', 'CSV sharding'], ['JSON & JSONL', 'data formats'], ['LOAD DATA INFILE', 'statement']],
  },
};
const whyOrder = ['01', '02', '03', '04', '05', '06'];
const allSubsystems = [...oltpSubsystems, ...olapSubsystems];



// Rotating arc of pill tabs. A single unwrapped rotation value drives every pill,
// so tabs glide along the arc (shortest direction) and the wrap-around pill fades out instead of jumping.
const ARC_R = 300, ARC_STEP = 0.27, ARC_CY = 230, ARC_H = 460, ARC_W = 250;
const ARC_PATH = (() => {
  const t = 0.95, x = ARC_R * (1 - Math.cos(t));
  return `M ${x} ${ARC_CY - ARC_R * Math.sin(t)} A ${ARC_R} ${ARC_R} 0 0 0 ${x} ${ARC_CY + ARC_R * Math.sin(t)}`;
})();

function ArcPill({ id, index, pos, selected, color, label, onSelect }: {
  id: string; index: number; pos: ReturnType<typeof useMotionValue<number>>;
  selected: boolean; color: string; label: string; onSelect: (id: string) => void;
}) {
  const n = whyOrder.length;
  const off = (p: number) => ((((index - p + 3) % n) + n) % n) - 3; // continuous in (-3, 3], wraps where opacity is 0
  const x = useTransform(pos, (p) => {
    const o = off(p);
    return ARC_R * (1 - Math.cos(o * ARC_STEP)) + 30 * Math.max(0, 1 - Math.abs(o));
  });
  const y = useTransform(pos, (p) => ARC_CY + ARC_R * Math.sin(off(p) * ARC_STEP) - 19);
  const opacity = useTransform(pos, (p) => {
    const a = Math.abs(off(p));
    return a >= 3 ? 0 : Math.max(0, Math.pow(1 - a / 3, 1.4) * 1.05);
  });
  const scale = useTransform(pos, (p) => 1 - Math.min(Math.abs(off(p)), 3) * 0.045);
  return (
    <motion.button
      role="tab"
      aria-selected={selected}
      onClick={() => onSelect(id)}
      className="absolute left-0 top-0 h-[38px] w-[170px] rounded-full border font-body text-[14px] whitespace-nowrap origin-left will-change-transform"
      style={{
        x, y, opacity, scale,
        background: 'rgb(var(--c-ink))',
        borderColor: selected ? color : 'rgb(var(--c-line))',
        color: selected ? 'rgb(var(--c-mist))' : 'rgb(var(--c-slate))',
        boxShadow: selected ? `0 0 22px ${color}33` : 'none',
        transition: 'border-color .3s, color .3s, box-shadow .3s',
      }}
    >
      {label}
    </motion.button>
  );
}

function ArcWheel({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  const n = whyOrder.length;
  const idx = whyOrder.indexOf(selectedId);
  const pos = useMotionValue(idx);
  const target = useRef(idx);
  useEffect(() => {
    const cur = target.current;
    const delta = ((((idx - cur) % n) + n + 3) % n) - 3; // shortest signed step
    if (delta === 0) return;
    target.current = cur + delta;
    const ctl = animate(pos, target.current, { type: 'spring', stiffness: 110, damping: 22, mass: 0.9 });
    return () => ctl.stop();
  }, [idx, n, pos]);
  const dashOffset = useTransform(pos, (p) => p * ARC_R * ARC_STEP);
  const accent = allSubsystems[idx].color;
  return (
    <div className="relative hidden lg:block" style={{ height: ARC_H }} role="tablist" aria-label="VyanaDB subsystems">
      <svg className="absolute inset-0 pointer-events-none" width={ARC_W} height={ARC_H} viewBox={`0 0 ${ARC_W} ${ARC_H}`} fill="none" aria-hidden>
        <defs>
          <linearGradient id="why-arc-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.28" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.72" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="why-arc-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={ARC_W} height={ARC_H}>
            <rect width={ARC_W} height={ARC_H} fill="url(#why-arc-fade)" />
          </mask>
        </defs>
        <g mask="url(#why-arc-mask)">
          <path d={ARC_PATH} stroke="rgb(var(--c-line))" strokeWidth="1.5" />
          <motion.path
            d={ARC_PATH}
            stroke={accent} strokeWidth="2" strokeDasharray="1 15" strokeLinecap="round"
            style={{ strokeDashoffset: dashOffset, transition: 'stroke .4s' }}
          />
        </g>
      </svg>
      {whyOrder.map((id, i) => (
        <ArcPill key={id} id={id} index={i} pos={pos} selected={id === selectedId}
          color={allSubsystems[i].color} label={whyPanels[id].pill} onSelect={onSelect} />
      ))}
    </div>
  );
}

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

// ── Platform-aware install steps ──────────────────────────────────────────────

type QsLineType = { type: string; text: string };

const REL_URL = 'https://github.com/IBM/VyanaDB/releases/download';
const VER = CURRENT_VERSION_NUMBER;

type ReleaseTargetId =
  | 'macos-arm64'
  | 'macos-amd64'
  | 'linux-amd64'
  | 'linux-arm64'
  | 'windows-amd64'
  | 'windows-arm64';

const HERO_DOWNLOADS: Record<ReleaseTargetId, { label: string; url: string }> = {
  'macos-arm64': {
    label: 'macOS Apple Silicon (arm64)',
    url: `${REL_URL}/v${VER}/vyanadb-${VER}-macos-arm64.tar.gz`,
  },
  'macos-amd64': {
    label: 'macOS Intel (amd64)',
    url: `${REL_URL}/v${VER}/vyanadb-${VER}-macos-amd64.tar.gz`,
  },
  'linux-amd64': {
    label: 'Linux x86_64 (amd64)',
    url: `${REL_URL}/v${VER}/vyanadb-${VER}-linux-amd64.tar.gz`,
  },
  'linux-arm64': {
    label: 'Linux ARM64 (arm64)',
    url: `${REL_URL}/v${VER}/vyanadb-${VER}-linux-arm64.tar.gz`,
  },
  'windows-amd64': {
    label: 'Windows x86_64 (amd64)',
    url: `${REL_URL}/v${VER}/vyanadb-${VER}-windows-amd64.zip`,
  },
  'windows-arm64': {
    label: 'Windows ARM64 (arm64)',
    url: `${REL_URL}/v${VER}/vyanadb-${VER}-windows-arm64.zip`,
  },
};

function detectArchSync(os: 'mac' | 'linux' | 'windows'): 'arm64' | 'amd64' {
  if (typeof navigator === 'undefined') return os === 'mac' ? 'arm64' : 'amd64';
  const combined = `${navigator.userAgent} ${navigator.platform ?? ''}`.toLowerCase();
  if (/\b(arm64|aarch64|armv8|arm)\b/.test(combined)) return 'arm64';
  if (os === 'mac') {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl');
      const renderer = String(gl?.getParameter(gl.RENDERER) ?? '').toLowerCase();
      if (renderer.includes('apple')) return 'arm64';
      if (renderer.includes('intel') || renderer.includes('amd')) return 'amd64';
    } catch {
      // ignore WebGL lookup errors
    }
    return 'arm64';
  }
  return 'amd64';
}

function makeTargetId(os: 'mac' | 'linux' | 'windows', arch: 'arm64' | 'amd64'): ReleaseTargetId {
  if (os === 'mac') return arch === 'arm64' ? 'macos-arm64' : 'macos-amd64';
  if (os === 'linux') return arch === 'arm64' ? 'linux-arm64' : 'linux-amd64';
  return arch === 'arm64' ? 'windows-arm64' : 'windows-amd64';
}

function HeroDownloadActions() {
  const [targetId, setTargetId] = useState<ReleaseTargetId>('macos-arm64');

  useEffect(() => {
    const os = detectOS();
    setTargetId(makeTargetId(os, detectArchSync(os)));

    const navWithUAData = navigator as Navigator & {
      userAgentData?: { getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }> };
    };
    navWithUAData.userAgentData?.getHighEntropyValues?.(['architecture'])
      .then(({ architecture }) => {
        if (!architecture) return;
        const arch = architecture.toLowerCase().includes('arm') ? 'arm64' : 'amd64';
        setTargetId(makeTargetId(os, arch));
      })
      .catch(() => {});
  }, []);

  const target = HERO_DOWNLOADS[targetId];

  return (
    <motion.div
      className="max-w-[580px] mx-auto rounded-2xl border border-line bg-surface/80 backdrop-blur px-6 py-5"
      style={{ boxShadow: '0 16px 40px rgba(0,0,0,0.22)' }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 1.45 }}
    >
      <div className="flex flex-wrap items-center justify-center gap-3 mb-3">
        <motion.a
          href={target.url}
          target="_blank"
          rel="noreferrer"
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-semibold transition-colors"
          style={{
            background: 'rgba(62,207,142,0.14)',
            border: '1px solid rgba(62,207,142,0.4)',
            color: '#3ECF8E',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download v{VER} (&lt;10 MB)
        </motion.a>

        <Link
          to="/docs/installation"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-line text-[13px] font-medium text-mist hover:border-pulse/40 hover:text-pulse transition-colors"
        >
          Installation Steps →
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 font-mono text-[11px] text-slate">
        <label className="inline-flex items-center gap-1.5">
          <span className="text-slate-dark">Target:</span>
          <select
            aria-label="Select download platform and architecture"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value as ReleaseTargetId)}
            className="rounded-md border border-line bg-surface2 px-2 py-0.5 text-[11px] text-mist focus:outline-none focus:border-pulse/50 cursor-pointer"
          >
            {(Object.keys(HERO_DOWNLOADS) as ReleaseTargetId[]).map((id) => (
              <option key={id} value={id}>
                {HERO_DOWNLOADS[id].label}
              </option>
            ))}
          </select>
        </label>
        <span aria-hidden className="text-slate-dark">·</span>
        <span>0 runtime deps</span>
        <span aria-hidden className="text-slate-dark">·</span>
        <a
          href="https://github.com/IBM/VyanaDB/releases/latest"
          target="_blank"
          rel="noreferrer"
          className="text-pulse hover:text-pulse-bright underline underline-offset-2"
        >
          SHA256SUMS ↗
        </a>
      </div>
    </motion.div>
  );
}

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
      { type: 'cmd',     text: `curl -LO ${REL_URL}/v${VER}/vyanadb-${VER}-linux-amd64.tar.gz` },
      { type: 'cmd',     text: `tar -xzf vyanadb-${VER}-linux-amd64.tar.gz` },
      { type: 'cmd',     text: `cd vyanadb-${VER}-linux-amd64` },
      { type: 'blank',   text: '' },
      { type: 'comment', text: '# Make it executable' },
      { type: 'cmd',     text: 'chmod +x vyanadb' },
    ],
  },
  windows: {
    shell: 'powershell',
    desc: 'Download the release zip and extract it. No build tools or Rust toolchain required.',
    downloadLabel: 'Download Binary (GitHub Releases)',
    downloadHref: 'https://github.com/IBM/VyanaDB/releases/latest',
    lines: [
      { type: 'comment', text: '# Download and extract (Windows, x86_64)' },
      { type: 'ps',      text: `Invoke-WebRequest ${REL_URL}/v${VER}/vyanadb-${VER}-windows-amd64.zip -OutFile vyanadb.zip` },
      { type: 'ps',      text: 'Expand-Archive vyanadb.zip -DestinationPath .' },
      { type: 'ps',      text: `cd vyanadb-${VER}-windows-amd64` },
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
  const [selectedId, setSelectedId] = useState<string>('04');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(true);
  const [pulseLeft, setPulseLeft] = useState<boolean>(false);
  const [pulseRight, setPulseRight] = useState<boolean>(false);

  const handleRunQuery = () => {
    if (isRunning) return;
    setIsRunning(true);
    setShowResults(false);
    if (['01', '02', '03'].includes(selectedId)) {
      setPulseLeft(true);
    } else {
      setPulseRight(true);
    }

    setTimeout(() => {
      setPulseLeft(false);
      setPulseRight(false);
      setIsRunning(false);
      setShowResults(true);
    }, 850);
  };

  const terminalQueries: Record<string, {
    sql: string;
    metrics: string[];
    columns: string[];
    rows: string[][];
  }> = {
    '01': {
      sql: `-- ACID transaction ensuring isolation\nBEGIN;\nUPDATE accounts SET balance = balance - 100 WHERE id = 1;\nUPDATE accounts SET balance = balance + 100 WHERE id = 2;\nCOMMIT;`,
      metrics: ['Elapsed: 0.82ms', 'Buffer Hits: 100%', 'WAL LSN: 0x5a2bc8', 'Pages Flushed: 2'],
      columns: ['id', 'name', 'balance', 'status'],
      rows: [
        ['1', 'Alice', '900', 'COMMITTED'],
        ['2', 'Bob', '1600', 'COMMITTED']
      ]
    },
    '02': {
      sql: `-- Fine-grained RBAC validation\nSET USER analyst WITH PASSWORD '******';\nSELECT id, name, email FROM public.employees\nWHERE department = 'Engineering';`,
      metrics: ['Elapsed: 1.15ms', 'Access Granted', 'Cols Filtered: 1 (salary hidden)', 'Row policies: 1'],
      columns: ['id', 'name', 'email', 'department'],
      rows: [
        ['101', 'Dave', 'dave@corp.com', 'Engineering'],
        ['104', 'Emma', 'emma@corp.com', 'Engineering']
      ]
    },
    '03': {
      sql: `-- swapping S3 segment blocks in buffer cache\nSELECT * FROM s3_logs \nWHERE severity = 'ERROR' \nLIMIT 2;`,
      metrics: ['Elapsed: 12.4ms (Cache Miss)', 'S3 GET: seg_0012.db', 'Bytes Streamed: 16 KB', 'Transport: TLS 1.3'],
      columns: ['id', 'timestamp', 'message', 'source'],
      rows: [
        ['882', '12:01:10', 'TLS handshake failed', 'TCP Gateway'],
        ['891', '12:02:44', 'Buffer pool overflow', 'Storage Allocation']
      ]
    },
    '04': {
      sql: `-- Multi-dimensional analytical star join\nSELECT p.category, SUM(s.quantity) AS qty, SUM(s.unit_price) AS rev\nFROM fact_sales s JOIN dim_product p ON s.product_id = p.id\nGROUP BY p.category ORDER BY rev DESC;`,
      metrics: ['Elapsed: 1.84ms', 'Parallel threads: 4 (Rayon)', 'Rows Scanned: 10,000', 'Groups: 3'],
      columns: ['category', 'qty', 'rev'],
      rows: [
        ['Electronics', '154', '125,400'],
        ['Furniture', '42', '18,900'],
        ['Accessories', '98', '4,900']
      ]
    },
    '05': {
      sql: `-- Native vector k-NN with distance operator\nSELECT id, title, embedding <=> '[0.85, 0.15, 0.05]' AS dist\nFROM documents WHERE category = 'technical'\nORDER BY dist ASC LIMIT 3;`,
      metrics: ['Elapsed: 0.95ms', 'Exact k-NN Search', 'Dimensions: 1536', 'Metric: Cosine Similarity'],
      columns: ['id', 'title', 'dist'],
      rows: [
        ['42', 'Database Storage Defragmentation', '0.0412'],
        ['18', 'B+ Tree Secondary Index Internals', '0.0891'],
        ['105', 'WAL Undo / Redo Log Structs', '0.1142']
      ]
    },
    '06': {
      sql: `-- Rayon-driven parallel sharded CSV loading\nLOAD DATA INFILE 'data/sales.csv' INTO TABLE fact_sales\nFIELDS TERMINATED BY ',' IGNORE 1 LINES;`,
      metrics: ['Elapsed: 24.1ms', 'Parallel Shards: 8', 'Bytes parsed: 12.4 MB', 'Loaded: 100,000'],
      columns: ['Rows Read', 'Loaded', 'Rejected', 'Commit Status'],
      rows: [
        ['100,000', '100,000', '0', 'COMMITTED']
      ]
    }
  };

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
            HYBRID OLTP/OLAP · VECTOR-NATIVE · &lt;10 MB BINARY · AI-READY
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
            Written in pure Rust as a{' '}
            <strong className="text-mist">&lt;10 MB single binary</strong>, VyanaDB delivers high-performance SQL with{' '}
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

          {/* Download button + installation steps */}
          <HeroDownloadActions />

        </motion.div>
      </section>



         {/* ── Features (Dual-Wing Architecture Blueprint) ── */}
      <section className="max-w-[1180px] mx-auto px-6 pb-24 relative overflow-hidden">
        <FadeUp className="text-center mb-16">
          <p className="eyebrow mb-3">WHY VYANADB</p>
          <h2 className="section-title font-display text-3xl font-bold mb-2">Built around one idea: one engine, both workloads.</h2>
          <p className="text-slate text-[15px] max-w-[520px] mx-auto">One &lt;10 MB binary. All the features. No external dependencies.</p>
        </FadeUp>

        {/* ── Why VyanaDB: arc wheel · detail · engine card ── */}
        {(() => {
          const idx = whyOrder.indexOf(selectedId);
          const sub = allSubsystems[idx];
          const panel = whyPanels[selectedId];
          const accent = sub.color;
          const docLink: Record<string, string> = {
            '01': 'sql/statements/transactions', '02': 'security/roles', '03': 'operations/storage-durability',
            '04': 'sql/sql-support', '05': 'sql/vector-search', '06': 'sql/bulk-loading',
          };
          const isOltp = idx < 3;
          const nodeY = (i: number) => 38 + (i % 3) * 50;
          return (
            <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)_380px] gap-10 lg:gap-12 items-center">

              {/* Mobile: pill row */}
              <div className="flex lg:hidden flex-wrap gap-2 justify-center">
                {whyOrder.map((id) => (
                  <button
                    key={id}
                    onClick={() => { setSelectedId(id); setShowResults(true); }}
                    className="font-body text-[13px] rounded-full border px-4 py-1.5 transition-colors"
                    style={{
                      borderColor: selectedId === id ? allSubsystems[whyOrder.indexOf(id)].color : 'rgb(var(--c-line))',
                      color: selectedId === id ? 'rgb(var(--c-mist))' : 'rgb(var(--c-slate))',
                    }}
                  >
                    {whyPanels[id].pill}
                  </button>
                ))}
              </div>

              {/* Desktop: rotating arc wheel */}
              <ArcWheel selectedId={selectedId} onSelect={(id) => { setSelectedId(id); setShowResults(true); }} />

              {/* Center: detail */}
              <div className="min-w-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedId}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                  >
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                      {panel.group} · {selectedId}
                    </span>
                    <h3 className="font-display font-light text-[36px] xl:text-[46px] leading-[1.1] text-mist mt-3 mb-7 tracking-tight">
                      {sub.title}
                    </h3>
                    <ul className="flex flex-col gap-3.5 mb-9">
                      {panel.bullets.map(([lead, rest]) => (
                        <li key={lead} className="flex items-start gap-4 text-[17px] leading-[1.5] text-slate">
                          <span className="mt-[11px] w-[5px] h-[5px] rounded-full shrink-0" style={{ background: accent }} />
                          <span><strong className="font-semibold" style={{ color: accent }}>{lead}</strong> {rest}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-3">
                      <Link
                        to={`/docs/${docLink[selectedId]}`}
                        className="inline-flex items-center gap-2 rounded-lg border px-6 h-11 text-[15px] transition-colors"
                        style={{ color: accent, borderColor: accent + '55', background: accent + '14' }}
                      >
                        Explore <span aria-hidden>↗</span>
                      </Link>
                      <button
                        onClick={handleRunQuery}
                        disabled={isRunning}
                        className="inline-flex items-center gap-2 rounded-lg border border-line px-5 h-11 text-[15px] text-slate hover:text-mist transition-colors disabled:opacity-50"
                      >
                        {isRunning ? 'Running…' : 'Run it'} <span aria-hidden>↓</span>
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Right: engine card */}
              <div className="rounded-2xl overflow-hidden border border-line bg-surface" style={{ boxShadow: '0 24px 48px rgba(0,0,0,0.35)' }}>
                <div className="bg-surface2 px-7 py-5 min-h-[104px] flex items-center justify-center text-center border-b border-line">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={selectedId}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-[15px] leading-[1.6] text-slate"
                    >
                      {sub.desc}
                    </motion.p>
                  </AnimatePresence>
                </div>
                <div className="p-4">
                  <svg viewBox="0 0 360 220" className="w-full h-auto" role="img" aria-label="VyanaDB engine with transactional and analytical subsystems">
                    {allSubsystems.map((s, i) => {
                      const left = i < 3;
                      const x = left ? 20 : 300;
                      const y = nodeY(i);
                      const on = i === idx;
                      const x1 = left ? 60 : 300, x2 = left ? 128 : 232;
                      return (
                        <g key={s.num}>
                          <path d={`M ${x1} ${y + 18} C ${(x1 + x2) / 2} ${y + 18}, ${(x1 + x2) / 2} 110, ${x2} 110`} fill="none"
                            stroke={on ? s.color : 'rgb(var(--c-line))'} strokeWidth={on ? 1.6 : 1} strokeDasharray={on ? '4 5' : undefined} />
                          <rect x={x} y={y} width="40" height="36" rx="8" fill="rgb(var(--c-surface2))" stroke={on ? s.color : 'rgb(var(--c-line))'} strokeWidth={on ? 1.6 : 1}
                            style={{ cursor: 'pointer' }} onClick={() => { setSelectedId(s.num); setShowResults(true); }}>
                            <title>{s.title}</title>
                          </rect>
                          <text x={x + 20} y={y + 22} textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill={on ? s.color : 'rgb(var(--c-slate-dark))'} pointerEvents="none">{s.num}</text>
                        </g>
                      );
                    })}
                    <rect x="128" y="48" width="104" height="124" rx="16" fill="rgb(var(--c-surface2))" stroke={accent + '88'} strokeWidth="1.5" />
                    <rect x="140" y="60" width="80" height="100" rx="10" fill="none" stroke="rgb(var(--c-line))" strokeDasharray="3 4" />
                    <text x="180" y="102" textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="800" fill="rgb(var(--c-mist))">VYANADB</text>
                    <text x="180" y="120" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="rgb(var(--c-slate-dark))">ONE BINARY</text>
                    <text x="180" y="135" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="#3ECF8E">&lt;10 MB</text>
                    <motion.circle r="4" fill={accent} initial={{ cx: 60, cy: 110, opacity: 0 }}
                      animate={(isRunning && (pulseLeft || pulseRight))
                        ? { cx: isOltp ? [60, 128] : [300, 232], cy: [nodeY(idx) + 18, 110], opacity: [0, 1, 0] }
                        : { opacity: 0 }}
                      transition={{ duration: 0.85, ease: 'easeInOut' }} />
                    <text x="40" y="22" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="rgb(var(--c-slate-dark))">OLTP</text>
                    <text x="320" y="22" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="rgb(var(--c-slate-dark))">OLAP</text>
                  </svg>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <Link to="/docs/connectivity/web-ui" className="group rounded-lg border border-line bg-surface2 px-3 py-2 transition-colors hover:border-red-400/50">
                      <div className="flex items-center justify-between gap-1">
                        <div className="font-display text-[11px] font-bold text-mist leading-none">Embedded SQL Shell</div>
                        <span aria-hidden className="text-[11px] leading-none text-slate-dark transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                      </div>
                      <div className="font-mono text-[9px] text-slate-dark mt-1">Port 8081 · Leptos/WASM</div>
                    </Link>
                    <Link to="/docs/connectivity/mcp" className="group rounded-lg border border-line bg-surface2 px-3 py-2 transition-colors hover:border-blue-400/50">
                      <div className="flex items-center justify-between gap-1">
                        <div className="font-display text-[11px] font-bold text-mist leading-none">Embedded MCP Server</div>
                        <span aria-hidden className="text-[11px] leading-none text-slate-dark transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                      </div>
                      <div className="font-mono text-[9px] text-slate-dark mt-1">Port 8080 · HTTP SSE</div>
                    </Link>
                  </div>
                </div>
              </div>

            </div>
          );
        })()}

        {/* ── Interactive Query Simulator Panel ── */}
        <motion.div
          className="mt-14 rounded-2xl overflow-hidden border border-line bg-surface/50 backdrop-blur shadow-2xl relative"
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-20px' }}
          transition={{ duration: 0.6 }}
        >
          {/* Panel Title Bar */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-line bg-surface/80 select-none">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-pulse/20 border border-pulse/45 flex items-center justify-center shrink-0">
                <span className="w-1 h-1 rounded-full bg-pulse-bright animate-ping" />
              </span>
              <span className="font-mono text-[11px] font-extrabold uppercase tracking-widest text-slate-dark">
                Live Workload Simulator
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] text-slate bg-surface2 px-2 py-0.5 rounded border border-line">
                Active Node: Subsystem {selectedId}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/40" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/40" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/40" />
              </div>
            </div>
          </div>

          {/* Panel Grid Splitter */}
          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-line min-h-[260px] relative">
            
            {/* Left Hand Side: SQL Console */}
            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-slate-950/40">
              <div className="flex-grow">
                <div className="flex items-center justify-between mb-3 select-none">
                  <div className="font-mono text-[10px] text-slate font-bold uppercase tracking-wider">
                    SQL Statement
                  </div>
                  <span className="font-mono text-[9px] text-slate-dark font-semibold">
                    Interactive Prompt
                  </span>
                </div>
                <div
                  className="font-mono text-[12.5px] leading-relaxed select-text text-left whitespace-pre-wrap"
                  style={{ color: '#abb2bf', fontFamily: '"SF Mono", "Fira Code", monospace' }}
                >
                  {terminalQueries[selectedId].sql}
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-line/20">
                <div className="font-mono text-[10px] text-slate-dark leading-snug">
                  Click any subsystem above to change the query
                </div>
                <motion.button
                  onClick={handleRunQuery}
                  disabled={isRunning}
                  className="relative overflow-hidden font-mono text-[11.5px] font-black uppercase tracking-wider px-6 py-2.5 rounded-lg flex items-center justify-center gap-2 border disabled:cursor-not-allowed text-slate-dark"
                  style={{
                    borderColor: isRunning ? 'var(--border-line)' : coreStatusMap[selectedId].color + '55',
                    background: isRunning ? 'transparent' : coreStatusMap[selectedId].color + '14',
                    color: isRunning ? '#7a7a7a' : coreStatusMap[selectedId].color,
                  }}
                  whileHover={isRunning ? {} : { scale: 1.03, boxShadow: `0 4px 20px ${coreStatusMap[selectedId].color}25` }}
                  whileTap={isRunning ? {} : { scale: 0.98 }}
                >
                  {isRunning ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-slate-700 border-t-pulse-bright rounded-full animate-spin flex-shrink-0" />
                      Executing...
                    </>
                  ) : (
                    <>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                      Run Workload
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Right Hand Side: Results and Engine Metrics */}
            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-slate-950/20 relative">
              <AnimatePresence mode="wait">
                {isRunning ? (
                  <motion.div
                    key="scanning"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-grow flex flex-col items-center justify-center py-8"
                  >
                    <div className="w-10 h-10 border-2 border-line border-t-royal-bright rounded-full animate-spin mb-4" />
                    <div className="font-mono text-[11px] text-mist font-bold uppercase tracking-widest animate-pulse">
                      Sealing Segment Pages...
                    </div>
                    <div className="font-mono text-[9.5px] text-slate-dark mt-1">
                      Executing in shared RAM cache pool
                    </div>
                  </motion.div>
                ) : showResults ? (
                  <motion.div
                    key="results"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-grow flex flex-col justify-between"
                  >
                    {/* Metrics Row */}
                    <div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-5 pb-3 border-b border-line/25">
                        {terminalQueries[selectedId].metrics.map((met, mi) => (
                          <span key={mi} className="font-mono text-[10px] text-slate font-bold bg-surface2 border border-line px-2 py-0.5 rounded">
                            {met}
                          </span>
                        ))}
                      </div>

                      {/* Result Table */}
                      <div className="font-mono text-[10px] select-text text-left select-none overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-b border-line text-slate-dark">
                              {terminalQueries[selectedId].columns.map((col, ci) => (
                                <th key={ci} className="pb-2 font-bold uppercase tracking-wider text-[9.5px] text-left">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {terminalQueries[selectedId].rows.map((row, ri) => (
                              <motion.tr
                                key={ri}
                                className="border-b border-line/10 text-mist hover:bg-surface/5"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: ri * 0.08 }}
                              >
                                {row.map((cell, cli) => (
                                  <td key={cli} className="py-2.5 pr-2 font-medium">
                                    {cell === 'COMMITTED' ? (
                                      <span className="text-pulse-bright bg-pulse/10 border border-pulse/30 px-1.5 py-0.5 rounded font-bold text-[9px]">
                                        {cell}
                                      </span>
                                    ) : cell === 'NULL' ? (
                                      <span className="text-slate-dark italic font-bold">
                                        {cell}
                                      </span>
                                    ) : (
                                      cell
                                    )}
                                  </td>
                                ))}
                              </motion.tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="font-mono text-[9px] text-slate-dark text-left mt-6">
                      ✓ Query executed successfully over simulated VyanaDB engine segment pages
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

          </div>

        </motion.div>
      </section>

      {/* ── Binary Footprint X-Ray (<10 MB) ── */}
      <BinaryFootprint />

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
