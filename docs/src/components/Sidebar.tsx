import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { navGroups } from '../data';
import { CURRENT_VERSION } from '../data/version';

interface Props {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: Props) {
  const { pathname } = useLocation();
  const currentSlug = pathname.replace(/^\/docs\/?/, '');
  const activeLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // Delay slightly to allow layout and framer-motion DOM updates to finish
    const timer = setTimeout(() => {
      const el = activeLinkRef.current;
      if (!el) return;

      const scrollContainer = el.closest('.overflow-y-auto') as HTMLElement | null;
      if (!scrollContainer) return;

      const containerRect = scrollContainer.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();

      // Check if item is outside or too close to edges of scrollContainer
      const isAbove = elRect.top < containerRect.top + 40;
      const isBelow = elRect.bottom > containerRect.bottom - 40;

      if (isAbove || isBelow) {
        // Calculate offset position relative to scrollContainer content
        const relativeTop = elRect.top - containerRect.top + scrollContainer.scrollTop;
        const targetScrollTop = relativeTop - scrollContainer.clientHeight / 2 + el.clientHeight / 2;

        scrollContainer.scrollTo({
          top: Math.max(0, targetScrollTop),
          behavior: 'smooth',
        });
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [currentSlug]);

  return (
    <nav className="w-full flex flex-col">
      {/* Version badge */}
      <motion.div
        className="mb-5 rounded-xl border border-pulse/20 bg-pulse/8 px-3 py-2.5"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <span className="inline-flex items-center gap-1.5 border border-pulse/35 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold text-pulse-bright bg-pulse/12">
          {CURRENT_VERSION}
        </span>
        <p className="mt-1 font-mono text-[11px] text-slate">
          OLAP · Vector Search · MCP · S3/COS
        </p>
      </motion.div>

      {navGroups.map((group, groupIdx) => (
        <motion.div
          key={group.label}
          className="mb-6"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: groupIdx * 0.05 }}
        >
          <p className="mb-2 px-1 font-mono text-[10px] uppercase tracking-[0.15em] text-slate-dark">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item, itemIdx) => {
              const active = item.slug === currentSlug;
              return (
                <motion.li
                  key={item.slug}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: groupIdx * 0.04 + itemIdx * 0.03 }}
                >
                  <Link
                    ref={active ? activeLinkRef : undefined}
                    to={`/docs/${item.slug}`}
                    onClick={onNavigate}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-[13.5px] transition-all duration-150 relative overflow-hidden ${
                      active
                        ? 'bg-pulse/15 text-pulse font-medium border border-pulse/25'
                        : 'text-slate hover:text-mist hover:bg-surface2'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active"
                        className="absolute inset-0 bg-pulse/15 rounded-lg border border-pulse/25"
                        transition={{ type: 'spring', stiffness: 350, damping: 32 }}
                      />
                    )}
                    <span className="relative flex items-center gap-1.5">
                      {item.title}
                      {item.slug === 'sql/sql-support' && (
                        <span className="inline-flex items-center rounded-full bg-pulse/20 border border-pulse/35 px-1.5 py-0.25 text-[8.5px] font-mono font-bold tracking-wider text-pulse-bright">
                          OLAP
                        </span>
                      )}
                    </span>
                    <AnimatePresence>
                      {active && (
                        <motion.span
                          initial={{ opacity: 0, x: -4 }}
                          animate={{ opacity: 0.6, x: 0 }}
                          exit={{ opacity: 0 }}
                          className="relative"
                        >
                          <ChevronRight size={13} className="shrink-0" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </motion.div>
      ))}

    </nav>
  );
}
