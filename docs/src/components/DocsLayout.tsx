import { useState, lazy, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';

const DownloadDocsPDF = lazy(() => import('./DownloadDocsPDF'));

// ── Pinned sidebar footer — always visible at the bottom of the sidebar ──────
function SidebarFooter({ onOpenManual }: { onOpenManual: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="shrink-0 border-t border-line px-4 py-3 bg-ink/80">
      <motion.button
        onClick={onOpenManual}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        whileTap={{ scale: 0.97 }}
        className="w-full relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left overflow-hidden cursor-pointer"
        style={{
          background: hovered
            ? 'linear-gradient(135deg, rgba(62,207,142,0.14) 0%, rgba(62,207,142,0.06) 100%)'
            : 'linear-gradient(135deg, rgba(62,207,142,0.08) 0%, rgba(62,207,142,0.03) 100%)',
          border: '1px solid',
          borderColor: hovered ? 'rgba(62,207,142,0.35)' : 'rgba(62,207,142,0.18)',
          transition: 'background 0.2s, border-color 0.2s',
        }}
      >
        {/* Animated glow sweep on hover */}
        <AnimatePresence>
          {hovered && (
            <motion.span
              className="absolute inset-0 pointer-events-none"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(62,207,142,0.12) 50%, transparent 100%)',
                width: '50%',
              }}
            />
          )}
        </AnimatePresence>

        {/* Icon */}
        <div
          className="shrink-0 flex items-center justify-center rounded-lg"
          style={{
            width: 32, height: 32,
            background: 'rgba(62,207,142,0.12)',
            border: '1px solid rgba(62,207,142,0.25)',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#3ECF8E" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[12.5px] font-semibold text-pulse-bright leading-tight">
              Reference Manual
            </span>
            <motion.span
              animate={{ x: hovered ? 2 : 0 }}
              transition={{ duration: 0.18 }}
              style={{ display: 'inline-flex', color: '#3ECF8E', opacity: 0.7 }}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </motion.span>
          </div>
          <span className="text-[10.5px] text-slate leading-tight">Download all docs as PDF</span>
        </div>

        {/* Stacked pages mini-icon */}
        <div className="shrink-0 flex flex-col gap-[3px] opacity-50" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{ y: hovered ? [-1, 1, -1] : 0 }}
              transition={{ duration: 0.9, delay: i * 0.12, repeat: hovered ? Infinity : 0 }}
              style={{
                width: 14 - i * 2,
                height: 2,
                borderRadius: 1,
                background: '#3ECF8E',
                opacity: 1 - i * 0.3,
              }}
            />
          ))}
        </div>
      </motion.button>
    </div>
  );
}

export default function DocsLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen pt-16">
      {/* ── Desktop sidebar ── */}
      <aside className="hidden lg:flex lg:flex-col w-64 xl:w-72 shrink-0 sticky top-16 h-[calc(100vh-64px)] border-r border-line bg-ink/60 backdrop-blur-sm">
        {/* Scrollable nav */}
        <div className="flex-1 overflow-y-auto px-5 pt-10 pb-4 min-h-0">
          <Sidebar />
        </div>
        {/* Pinned footer — always visible, no scrolling needed */}
        <SidebarFooter onOpenManual={() => setManualOpen(true)} />
      </aside>

      {/* ── Mobile sidebar overlay ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              className="absolute inset-0 bg-ink/80 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              className="relative z-50 w-72 h-full flex flex-col bg-ink border-r border-line"
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-2">
                <span className="font-mono text-[11px] text-slate-dark uppercase tracking-wider">Navigation</span>
                <button
                  className="flex items-center gap-1 text-sm text-slate hover:text-mist transition-colors"
                  onClick={() => setSidebarOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0">
                <Sidebar onNavigate={() => setSidebarOpen(false)} />
              </div>
              {/* Pinned footer on mobile too */}
              <SidebarFooter onOpenManual={() => { setSidebarOpen(false); setManualOpen(true); }} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── Main content ── */}
      <main className="flex-1 min-w-0">
        {/* Mobile sidebar toggle */}
        <div className="lg:hidden sticky top-16 z-30 flex items-center gap-3 border-b border-line bg-ink/80 backdrop-blur-sm px-4 py-2.5">
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-2 text-sm text-slate hover:text-mist transition-colors"
          >
            <Menu size={16} /> Menu
          </button>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl mx-auto px-6 sm:px-8 py-10"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Reference Manual modal (lazy-loaded, controlled from sidebar) ── */}
      <Suspense fallback={null}>
        <DownloadDocsPDF
          externalOpen={manualOpen}
          onExternalClose={() => setManualOpen(false)}
        />
      </Suspense>
    </div>
  );
}
