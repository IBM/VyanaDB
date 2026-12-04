import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pages } from '../data';
import { navGroups } from '../data';
import { CURRENT_VERSION } from '../data/version';

// ── Print stylesheet — injected once into <head>, active only during print ────
const PRINT_STYLE_ID = 'vyana-print-style';

const PRINT_CSS = `
@media print {
  /* ── Reset: hide all UI chrome ── */
  body > *                      { display: none !important; }
  #vyana-print-root             { display: block !important; }

  @page {
    size: A4;
    margin: 16mm 18mm 20mm;
  }

  /* ── Root container ── */
  #vyana-print-root {
    font-family: -apple-system, "Segoe UI", system-ui, sans-serif;
    font-size: 10.5pt;
    line-height: 1.65;
    color: #111;
    background: #fff;
  }

  /* ── Cover page ── */
  .pr-cover {
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding-bottom: 48pt;
    border-bottom: 3pt solid #3ECF8E;
    page-break-after: always;
  }
  .pr-cover-eyebrow {
    font-size: 8pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    color: #3ECF8E;
    margin-bottom: 8pt;
    font-family: monospace;
  }
  .pr-cover-title {
    font-size: 36pt;
    font-weight: 800;
    color: #111;
    line-height: 1.1;
    margin-bottom: 8pt;
  }
  .pr-cover-accent { color: #3ECF8E; }
  .pr-cover-sub  { font-size: 13pt; color: #555; margin-bottom: 14pt; }
  .pr-cover-meta { font-size: 8pt;  color: #999; font-family: monospace; }

  /* ── TOC ── */
  .pr-toc { page-break-after: always; }
  .pr-toc-title {
    font-size: 18pt; font-weight: 700; color: #111;
    border-bottom: 1.5pt solid #3ECF8E;
    padding-bottom: 5pt; margin-bottom: 12pt;
  }
  .pr-toc-group     { margin-bottom: 10pt; }
  .pr-toc-label     { font-size: 7pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #aaa; font-family: monospace; margin-bottom: 4pt; }
  .pr-toc-row       { font-size: 9.5pt; color: #333; padding: 2pt 0; border-bottom: 0.5pt solid #f0f0f0; }

  /* ── Section ── */
  .pr-section { page-break-before: always; }

  .pr-section-header { border-bottom: 1.5pt solid #3ECF8E; padding-bottom: 7pt; margin-bottom: 14pt; }
  .pr-section-eyebrow { font-size: 7pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #3ECF8E; font-family: monospace; margin-bottom: 3pt; }
  .pr-section-title   { font-size: 20pt; font-weight: 800; color: #111; line-height: 1.15; }
  .pr-section-desc    { font-size: 9.5pt; color: #666; font-style: italic; margin-top: 3pt; }

  /* ── Body prose ── */
  .pr-body h1 { font-size: 14pt; font-weight: 700; color: #111; margin: 14pt 0 5pt; }
  .pr-body h2 { font-size: 12pt; font-weight: 700; color: #111; margin: 12pt 0 4pt; padding-bottom: 2pt; border-bottom: 0.5pt solid #e5e7eb; }
  .pr-body h3 { font-size: 10.5pt; font-weight: 600; color: #222; margin: 10pt 0 3pt; }
  .pr-body h4 { font-size: 10pt;   font-weight: 600; color: #333; margin: 8pt 0 2pt; }
  .pr-body p  { color: #333; margin-bottom: 6pt; }
  .pr-body ul, .pr-body ol { padding-left: 14pt; margin-bottom: 6pt; }
  .pr-body li { color: #333; margin-bottom: 1.5pt; }
  .pr-body strong { color: #111; font-weight: 600; }
  .pr-body em     { font-style: italic; }

  .pr-body code {
    font-family: "SF Mono", "Fira Code", "Consolas", monospace;
    font-size: 8.5pt;
    background: #f5f5f5;
    border: 0.5pt solid #ddd;
    border-radius: 2pt;
    padding: 0 2.5pt;
    color: #1a7a50;
  }
  .pr-body pre {
    font-family: "SF Mono", "Fira Code", "Consolas", monospace;
    font-size: 8pt;
    background: #f8f9fa;
    border: 0.5pt solid #e0e0e0;
    border-left: 2.5pt solid #3ECF8E;
    border-radius: 3pt;
    padding: 8pt 10pt;
    white-space: pre-wrap;
    word-break: break-all;
    color: #24292e;
    margin: 8pt 0;
    page-break-inside: avoid;
  }
  .pr-body pre code { background: none; border: none; padding: 0; color: inherit; }
  .pr-body blockquote {
    border-left: 2.5pt solid #3ECF8E;
    background: #f0fdf8;
    padding: 5pt 10pt;
    margin: 8pt 0;
    color: #374151;
    font-style: italic;
    border-radius: 0 2pt 2pt 0;
  }
  .pr-body hr { border: none; border-top: 0.5pt solid #e5e7eb; margin: 10pt 0; }
  .pr-body a  { color: #0969da; text-decoration: underline; }

  .pr-body table { width: 100%; border-collapse: collapse; font-size: 8.5pt; margin: 8pt 0; page-break-inside: avoid; }
  .pr-body th { background: #f5f5f5; font-weight: 600; text-align: left; padding: 4pt 6pt; border: 0.5pt solid #ccc; color: #111; }
  .pr-body td { padding: 3pt 6pt; border: 0.5pt solid #e0e0e0; color: #333; }
  .pr-body tr:nth-child(even) td { background: #fafafa; }

  /* ── Page footer ── */
  .pr-footer {
    position: fixed;
    bottom: 0; left: 0; right: 0;
    display: flex;
    justify-content: space-between;
    font-size: 7pt;
    color: #bbb;
    border-top: 0.5pt solid #e5e7eb;
    padding-top: 3pt;
    font-family: monospace;
  }
}
`;

// ── Markdown → plain HTML (used inside the hidden print root) ─────────────────

function mdToHtml(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let i = 0;

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const inline = (s: string) =>
    esc(s)
      .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(
          lines[i]
            .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
            // eslint-disable-next-line no-control-regex
            .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
        );
        i++;
      }
      out.push(`<pre><code>${esc(codeLines.join('\n'))}</code></pre>`);
      i++; continue;
    }

    if (/^---+$/.test(line.trim())) { out.push('<hr/>'); i++; continue; }

    const hm = line.match(/^(#{1,4})\s+(.+)/);
    if (hm) { out.push(`<h${hm[1].length}>${inline(hm[2])}</h${hm[1].length}>`); i++; continue; }

    if (line.startsWith('> ')) { out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`); i++; continue; }

    if (/^[\-\*]\s+/.test(line)) {
      out.push('<ul>');
      while (i < lines.length && /^[\-\*]\s+/.test(lines[i])) {
        out.push(`<li>${inline(lines[i].replace(/^[\-\*]\s+/, ''))}</li>`); i++;
      }
      out.push('</ul>'); continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      out.push('<ol>');
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        out.push(`<li>${inline(lines[i].replace(/^\d+\.\s+/, ''))}</li>`); i++;
      }
      out.push('</ol>'); continue;
    }

    if (line.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        const cells = lines[i].split('|').slice(1, -1).map(c => c.trim());
        if (!/^[-: ]+$/.test(cells.join(''))) rows.push(cells);
        i++;
      }
      if (rows.length) {
        out.push(`<table><thead><tr>${rows[0].map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${
          rows.slice(1).map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')
        }</tbody></table>`);
      }
      continue;
    }

    if (line.trim() === '') { i++; continue; }
    out.push(`<p>${inline(line)}</p>`);
    i++;
  }
  return out.join('\n');
}

function getGroupLabel(slug: string): string {
  for (const g of navGroups) {
    if (g.items.some(i => i.slug === slug)) return g.label;
  }
  return '';
}

// ── Build the hidden #vyana-print-root DOM node ────────────────────────────────

function buildPrintRoot(): HTMLDivElement {
  const now = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // Cover
  const coverHTML = `
    <div class="pr-cover">
      <div class="pr-cover-eyebrow">Complete Reference</div>
      <div class="pr-cover-title">Vyana<span class="pr-cover-accent">DB</span><br/>Documentation</div>
      <div class="pr-cover-sub">${pages.length} pages · ${CURRENT_VERSION}</div>
      <div class="pr-cover-meta">Generated ${now} · vyanadb.dev</div>
    </div>`;

  // TOC
  const tocHTML = `
    <div class="pr-toc">
      <div class="pr-toc-title">Table of Contents</div>
      ${navGroups.map(g => `
        <div class="pr-toc-group">
          <div class="pr-toc-label">${g.label}</div>
          ${g.items.map(item => {
            const p = pages.find(p => p.slug === item.slug);
            return p ? `<div class="pr-toc-row">${p.title}</div>` : '';
          }).join('')}
        </div>`).join('')}
    </div>`;

  // Sections
  const sectionsHTML = pages.map(p => `
    <div class="pr-section">
      <div class="pr-section-header">
        ${getGroupLabel(p.slug) ? `<div class="pr-section-eyebrow">${getGroupLabel(p.slug)}</div>` : ''}
        <div class="pr-section-title">${p.title}</div>
        ${p.description ? `<div class="pr-section-desc">${p.description}</div>` : ''}
      </div>
      <div class="pr-body">${mdToHtml(p.content)}</div>
    </div>`).join('');

  // Footer (fixed, appears on every printed page)
  const footerHTML = `
    <div class="pr-footer">
      <span>VyanaDB Documentation</span>
      <span>vyanadb.dev</span>
    </div>`;

  const root = document.createElement('div');
  root.id = 'vyana-print-root';
  root.style.display = 'none';
  root.innerHTML = coverHTML + tocHTML + sectionsHTML + footerHTML;
  return root;
}

// ── Animated floating pages (decorative) ─────────────────────────────────────

function FloatingPages() {
  const pages_anim = [
    { delay: 0,    x: -18, rotate: -12, scale: 0.85 },
    { delay: 0.15, x: 0,   rotate:   0, scale: 1    },
    { delay: 0.30, x: 18,  rotate:  10, scale: 0.85 },
  ];
  return (
    <div style={{ position: 'relative', width: 72, height: 64, marginBottom: 6 }}>
      {pages_anim.map((p, i) => (
        <motion.div
          key={i}
          initial={{ y: 24, opacity: 0, rotate: p.rotate, scale: p.scale }}
          animate={{ y: [0, -5, 0], opacity: 1, rotate: p.rotate, scale: p.scale }}
          transition={{
            opacity: { duration: 0.4, delay: p.delay },
            y: { duration: 2.4, delay: p.delay + 0.4, repeat: Infinity, ease: 'easeInOut' },
            scale: { duration: 0 },
          }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            marginLeft: -22,
            marginTop: -28,
            width: 44,
            height: 56,
            background: i === 1
              ? 'linear-gradient(160deg, #1a2a1e 0%, #0e1117 100%)'
              : 'linear-gradient(160deg, #151c22 0%, #0d1117 100%)',
            border: `1px solid rgba(62,207,142,${i === 1 ? 0.35 : 0.15})`,
            borderRadius: 6,
            boxShadow: i === 1
              ? '0 4px 20px rgba(62,207,142,0.2)'
              : '0 2px 8px rgba(0,0,0,0.4)',
            display: 'flex', flexDirection: 'column',
            padding: '7px 6px', gap: 3, overflow: 'hidden',
          }}
        >
          {/* Page lines */}
          {[1,0.7,0.9,0.5,0.8,0.6,0.4].map((w, li) => (
            <motion.div
              key={li}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.3, delay: p.delay + 0.5 + li * 0.05 }}
              style={{
                height: li === 0 ? 5 : 3,
                width: `${w * 100}%`,
                background: li === 0
                  ? 'linear-gradient(90deg, #3ECF8E, #2ba870)'
                  : `rgba(255,255,255,${i === 1 ? 0.12 : 0.06})`,
                borderRadius: 2,
                transformOrigin: 'left',
              }}
            />
          ))}
        </motion.div>
      ))}
    </div>
  );
}

const SECTIONS = [
  { icon: '📋', label: 'Cover & contents' },
  { icon: '⚡', label: 'SQL statements' },
  { icon: '🔢', label: 'Functions & types' },
  { icon: '🔌', label: 'Client SDKs' },
  { icon: '🔒', label: 'Security & auth' },
  { icon: '⚙️', label: 'Architecture' },
];

// ── Sidebar trigger card (exported for use in Sidebar.tsx) ────────────────────

export function ManualTriggerCard({ onOpen }: { onOpen: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      onClick={onOpen}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: '100%', border: 'none', cursor: 'pointer', padding: 0,
        background: 'transparent', display: 'block',
      }}
    >
      <motion.div
        animate={{
          borderColor: hovered ? 'rgba(62,207,142,0.45)' : 'rgba(62,207,142,0.18)',
          boxShadow: hovered
            ? '0 0 0 1px rgba(62,207,142,0.12), 0 8px 28px rgba(62,207,142,0.12)'
            : '0 0 0 1px rgba(62,207,142,0.04)',
        }}
        transition={{ duration: 0.25 }}
        style={{
          background: 'linear-gradient(135deg, rgba(62,207,142,0.05) 0%, rgba(10,14,18,0.9) 100%)',
          border: '1px solid rgba(62,207,142,0.18)',
          borderRadius: 12,
          padding: '12px 14px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Shimmer on hover */}
        <motion.div
          animate={{ x: hovered ? ['−100%', '220%'] : '-100%' }}
          transition={{ duration: 0.65, ease: 'easeInOut' }}
          style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(90deg, transparent, rgba(62,207,142,0.07), transparent)',
            pointerEvents: 'none',
          }}
        />

        {/* Top row: mini page stack + label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          {/* Stacked pages icon */}
          <div style={{ position: 'relative', width: 28, height: 32, flexShrink: 0 }}>
            {[
              { rotate: -8, x: -3, y: 2, op: 0.4 },
              { rotate:  5, x:  2, y: 1, op: 0.55 },
              { rotate:  0, x:  0, y: 0, op: 1 },
            ].map((pg, i) => (
              <motion.div
                key={i}
                animate={{ y: hovered ? pg.y - 1.5 : pg.y }}
                transition={{ type: 'spring', stiffness: 280, damping: 16, delay: i * 0.03 }}
                style={{
                  position: 'absolute', left: 1, top: 0,
                  width: 22, height: 28,
                  background: i === 2
                    ? 'linear-gradient(160deg,#1c2e21,#111318)'
                    : 'linear-gradient(160deg,#141c17,#0e1117)',
                  border: `1px solid rgba(62,207,142,${i === 2 ? 0.45 : 0.1})`,
                  borderRadius: 3,
                  opacity: pg.op,
                  transform: `rotate(${pg.rotate}deg) translate(${pg.x}px,${pg.y}px)`,
                  zIndex: i,
                  display: 'flex', flexDirection: 'column',
                  padding: '3px 2.5px', gap: 2,
                }}
              >
                {[1, 0.6, 0.8, 0.45].map((w, li) => (
                  <div key={li} style={{
                    height: li === 0 ? 3 : 2,
                    width: `${w * 100}%`,
                    background: li === 0 ? '#3ECF8E' : `rgba(255,255,255,${i === 2 ? 0.16 : 0.06})`,
                    borderRadius: 1,
                  }} />
                ))}
              </motion.div>
            ))}
          </div>

          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#dde4f0', lineHeight: 1.3 }}>
              Reference Manual
            </div>
            <div style={{ fontSize: 9.5, color: '#3ECF8E', fontWeight: 600, letterSpacing: 0.4, fontFamily: 'monospace', marginTop: 1 }}>
              {pages.length} pages · PDF
            </div>
          </div>

          {/* Animated download arrow */}
          <motion.div
            animate={{ y: hovered ? [0, 2.5, 0] : 0 }}
            transition={{ repeat: hovered ? Infinity : 0, duration: 0.65 }}
            style={{ color: hovered ? '#3ECF8E' : 'rgba(62,207,142,0.35)', transition: 'color 0.2s' }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </motion.div>
        </div>

        {/* Section pills row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {SECTIONS.map(({ label }) => (
            <span key={label} style={{
              fontSize: 9, color: 'rgba(62,207,142,0.5)', fontFamily: 'monospace',
              background: 'rgba(62,207,142,0.06)', borderRadius: 4,
              padding: '1.5px 5px', letterSpacing: 0.2,
            }}>
              {label.split(' ')[0]}
            </span>
          ))}
        </div>
      </motion.div>
    </motion.button>
  );
}

// ── Modal-only default export ─────────────────────────────────────────────────

type Phase = 'idle' | 'open' | 'saving';

export default function DownloadDocsPDF({ externalOpen, onExternalClose }: {
  externalOpen?: boolean;
  onExternalClose?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');

  // Sync with external open trigger from sidebar
  useEffect(() => {
    if (externalOpen && phase === 'idle') setPhase('open');
  }, [externalOpen]);

  // Inject the print stylesheet once on mount
  useEffect(() => {
    if (document.getElementById(PRINT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = PRINT_STYLE_ID;
    style.textContent = PRINT_CSS;
    document.head.appendChild(style);
    return () => { document.getElementById(PRINT_STYLE_ID)?.remove(); };
  }, []);

  function close() {
    setPhase('idle');
    onExternalClose?.();
  }

  function handlePrint() {
    setPhase('saving');
    document.getElementById('vyana-print-root')?.remove();
    const root = buildPrintRoot();
    document.body.appendChild(root);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
        setTimeout(() => {
          document.getElementById('vyana-print-root')?.remove();
          close();
        }, 1000);
      });
    });
  }

  const open = phase !== 'idle';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50"
          style={{
            background: 'rgba(0,0,0,0.78)',
            backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '20px 12px',
          }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={() => phase !== 'saving' && close()}
        >
          <motion.div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#0b0f14',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 22,
              width: 'min(480px, 95vw)',
              maxHeight: '100%',
              overflowY: 'auto',
              boxShadow: '0 40px 120px rgba(0,0,0,0.8), 0 0 0 1px rgba(62,207,142,0.06)',
            }}
            initial={{ opacity: 0, scale: 0.88, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 24 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* ── Hero ── */}
            <div style={{
              background: 'linear-gradient(160deg, #081410 0%, #0b0f14 100%)',
              borderBottom: '1px solid rgba(62,207,142,0.1)',
              padding: '28px 32px 22px',
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              position: 'relative', overflow: 'hidden',
            }}>
              <motion.div
                animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.65, 0.35] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)',
                  width: 180, height: 110,
                  background: 'radial-gradient(ellipse, rgba(62,207,142,0.16), transparent 70%)',
                  pointerEvents: 'none',
                }}
              />
              <FloatingPages />
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.4 }}
                style={{ textAlign: 'center' }}
              >
                <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#3ECF8E', fontFamily: 'monospace', marginBottom: 5 }}>
                  VyanaDB · {CURRENT_VERSION}
                </div>
                <h2 style={{ fontSize: 21, fontWeight: 800, color: '#f0f6ff', margin: 0, lineHeight: 1.15 }}>
                  Reference Manual
                </h2>
              </motion.div>
            </div>

            {/* ── Body ── */}
            <div style={{ padding: '20px 28px 24px' }}>
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.36 }}
                style={{ fontSize: 13, color: '#6e7a8a', lineHeight: 1.65, margin: '0 0 16px', textAlign: 'center' }}
              >
                Every SQL statement, function, SDK, and architecture detail — one document, ready offline.
              </motion.p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 20 }}>
                {SECTIONS.map(({ icon, label }, idx) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, x: idx % 2 === 0 ? -10 : 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.28 + idx * 0.05, duration: 0.3 }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 7,
                      background: 'rgba(62,207,142,0.04)', border: '1px solid rgba(62,207,142,0.1)',
                      borderRadius: 8, padding: '6px 10px', fontSize: 11.5, color: '#7a8899',
                    }}
                  >
                    <span style={{ fontSize: 13 }}>{icon}</span>{label}
                  </motion.div>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.35 }}
                style={{ display: 'flex', gap: 8 }}
              >
                <motion.button
                  onClick={handlePrint}
                  disabled={phase === 'saving'}
                  whileHover={{ scale: phase === 'saving' ? 1 : 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    flex: 1, padding: '11px 0', borderRadius: 10, border: 'none',
                    background: phase === 'saving' ? 'rgba(62,207,142,0.25)' : 'linear-gradient(135deg, #3ECF8E 0%, #2ba870 100%)',
                    color: '#fff', fontSize: 13.5, fontWeight: 700,
                    cursor: phase === 'saving' ? 'default' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    boxShadow: phase === 'saving' ? 'none' : '0 4px 18px rgba(62,207,142,0.28)',
                    transition: 'background 0.3s, box-shadow 0.3s',
                  }}
                >
                  {phase === 'saving' ? (
                    <>
                      <motion.svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"
                        animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}>
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </motion.svg>
                      Preparing…
                    </>
                  ) : (
                    <>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      Save Reference Manual
                    </>
                  )}
                </motion.button>
                <motion.button
                  onClick={close}
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                  disabled={phase === 'saving'}
                  style={{
                    padding: '11px 16px', borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.07)',
                    background: 'transparent', color: '#3d4856', fontSize: 13.5,
                    cursor: phase === 'saving' ? 'default' : 'pointer',
                  }}
                >
                  Cancel
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
