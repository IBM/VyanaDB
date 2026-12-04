import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from './ThemeToggle';

const navLinks = [
  { label: 'Documentation', href: '/docs' },
  { label: 'Architecture',  href: '/docs/operations/architecture' },
  { label: 'Roadmap',       href: '/docs/operations/roadmap' },
];

function GithubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    </svg>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); }, [location]);

  return (
    <motion.header
      initial={{ y: -72, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-400 ${
        scrolled
          ? 'border-b border-line bg-ink/90 backdrop-blur-xl shadow-[0_1px_30px_rgba(0,0,0,0.4)]'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center px-6 gap-0">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <motion.img
            src={`${import.meta.env.BASE_URL}vyana-icon.svg`}
            alt=""
            className="h-10 w-10"
            style={{ flexShrink: 0 }}
            whileHover={{ scale: 1.12, rotate: 5 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }}
          />
          <span className="font-display text-[17px] font-bold text-mist group-hover:text-pulse transition-colors duration-200">
            Vyana<span className="text-pulse">DB</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 ml-9">
          {navLinks.map((l) => {
            const active = location.pathname === l.href ||
              (l.href !== '/' && l.href !== '/docs' && location.pathname.startsWith(l.href));
            return (
              <Link
                key={l.href}
                to={l.href}
                className={`relative px-3 py-1.5 rounded-md text-[13.5px] transition-colors duration-200 ${
                  active ? 'text-pulse' : 'text-slate hover:text-mist'
                }`}
              >
                {l.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    className="absolute inset-0 rounded-md bg-pulse/10 border border-pulse/20"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden md:flex items-center gap-2.5">
          <ThemeToggle />
          <motion.a
            href="https://github.com/ibm/vyanadb"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary px-4 py-2 text-sm gap-2"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <GithubIcon /> GitHub
          </motion.a>
          <motion.div
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            <Link to="/docs" className="btn-primary px-5 py-2 text-sm">
              Get Started →
            </Link>
          </motion.div>
        </div>

        {/* Mobile controls */}
        <div className="ml-auto flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <motion.button
            className="rounded-lg border border-line p-2 text-mist"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          whileTap={{ scale: 0.9 }}
        >
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.span
                key="x"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <X size={18} />
              </motion.span>
            ) : (
              <motion.span
                key="menu"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <Menu size={18} />
              </motion.span>
            )}
          </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-line bg-ink/95 backdrop-blur-xl md:hidden"
          >
            <div className="px-6 py-5 flex flex-col gap-1">
              {navLinks.map((l, i) => {
                const active = location.pathname === l.href || (l.href !== '/' && location.pathname.startsWith(l.href));
                return (
                  <motion.div
                    key={l.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.22 }}
                  >
                    <Link
                      to={l.href}
                      className={`block px-3 py-2.5 rounded-lg text-sm transition-colors ${
                        active ? 'bg-pulse/10 text-pulse border border-pulse/20' : 'text-slate hover:text-mist hover:bg-surface2'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </motion.div>
                );
              })}
              <motion.div
                className="flex gap-2 mt-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.22 }}
              >
                <a
                  href="https://github.com/ibm/vyanadb"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex-1 justify-center py-2 text-sm"
                >
                  <GithubIcon /> GitHub
                </a>
                <Link to="/docs" className="btn-primary flex-1 justify-center py-2 text-sm">
                  Get Started
                </Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
