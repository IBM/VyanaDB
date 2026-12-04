import { useMemo, useState, type ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

// Source of truth: vyanadb/CONTRIBUTORS.md
const CONTRIBUTORS = [
  { id: 1, name: 'Prasad Gupta',  github: 'prasad-1729',   team: 'core' },
  { id: 2, name: 'Ritik Koul',    github: 'ritikkoul0',    team: 'core' },
  { id: 3, name: 'Varun M',       github: 'varunm0243',    team: 'core' },
  { id: 4, name: 'Indrish Yadav', github: 'indrish-yadav', team: 'core' },
];

type Contributor = (typeof CONTRIBUTORS)[number];
type SortKey = 'id' | 'name' | 'github';
type SortDir = 'ASC' | 'DESC';

const CONTRIBUTING_URL = 'https://github.com/IBM/VyanaDB/blob/main/CONTRIBUTING.md';

const kw  = (t: string) => <span className="text-pulse">{t}</span>;
const str = (t: string) => <span className="text-ember">{t}</span>;

function Avatar({ c, size, className = '' }: { c: Contributor; size: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = c.name.split(' ').map((p) => p[0]).join('').slice(0, 2);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-full bg-surface2 text-slate font-mono ${className}`}
        style={{ width: size, height: size, fontSize: size / 3 }}
        aria-hidden
      >
        {initials}
      </div>
    );
  }
  return (
    <img
      src={`https://github.com/${c.github}.png?size=${size * 2}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`rounded-full object-cover ${className}`}
    />
  );
}

function SortHeader({
  label, k, sortKey, dir, onSort,
}: { label: string; k: SortKey; sortKey: SortKey; dir: SortDir; onSort: (k: SortKey) => void }) {
  const active = sortKey === k;
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === 'ASC' ? 'ascending' : 'descending') : 'none'}
      className="text-left font-normal px-4 py-2.5"
    >
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors hover:text-pulse focus-visible:outline-none focus-visible:text-pulse ${
          active ? 'text-pulse' : 'text-slate-dark'
        }`}
      >
        {label}
        <span aria-hidden className="w-2 inline-block">{active ? (dir === 'ASC' ? '↑' : '↓') : ''}</span>
      </button>
    </th>
  );
}

export default function Contributors() {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [dir, setDir] = useState<SortDir>('ASC');
  const [selectedId, setSelectedId] = useState<number>(CONTRIBUTORS[0].id);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = CONTRIBUTORS.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.github.toLowerCase().includes(q),
    );
    const sorted = [...filtered].sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      const cmp = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv));
      return dir === 'ASC' ? cmp : -cmp;
    });
    return sorted;
  }, [query, sortKey, dir]);

  const active = rows.find((r) => r.id === selectedId) ?? rows[0];
  const activeIdx = active ? CONTRIBUTORS.findIndex((c) => c.id === active.id) + 1 : 0;

  const onSort = (k: SortKey) => {
    if (k === sortKey) setDir((d) => (d === 'ASC' ? 'DESC' : 'ASC'));
    else { setSortKey(k); setDir('ASC'); }
  };

  const q = query.trim().replace(/'/g, "''");

  const fieldRows: [string, string][] = active
    ? [['id', String(active.id)], ['name', active.name], ['github', active.github], ['team', active.team]]
    : [];

  return (
    <></>
  );
}

function inviteLine(insert: ReactNode, you: ReactNode) {
  return (
    <>
      {insert} contributors (name) <span className="text-pulse">VALUES</span> ({you});
    </>
  );
}
