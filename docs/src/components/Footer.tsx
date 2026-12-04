import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CURRENT_VERSION } from '../data/version';

const footerColumns = [
  {
    title: 'Getting Started',
    links: [
      { label: 'Installation',  href: '/docs/installation' },
      { label: 'Quick Start',   href: '/docs/quick-start' },
      { label: 'Configuration', href: '/docs/configuration' },
      { label: 'CLI Reference', href: '/docs/cli-reference' },
    ],
  },
  {
    title: 'SQL & Storage',
    links: [
      { label: 'SQL Support',   href: '/docs/sql/sql-support' },
      { label: 'Data Types',    href: '/docs/sql/data-types' },
      { label: 'Vector Search', href: '/docs/sql/vector-search' },
      { label: 'Bulk Loading',  href: '/docs/sql/bulk-loading' },
    ],
  },
  {
    title: 'Security',
    links: [
      { label: 'TLS Encryption', href: '/docs/security/tls' },
      { label: 'Users & Roles',  href: '/docs/sql/statements/users-roles' },
      { label: 'Encryption',     href: '/docs/security/encryption' },
    ],
  },
  {
    title: 'Operations',
    links: [
      { label: 'Architecture',    href: '/docs/operations/architecture' },
      { label: 'Backup & Restore',href: '/docs/operations/backup-restore' },
      { label: 'Roadmap',         href: '/docs/operations/roadmap' },
    ],
  },
];

function GithubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    </svg>
  );
}

export default function Footer() {
  return (
    <motion.footer
      className="border-t border-line bg-ink py-14 px-6 relative overflow-hidden"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7 }}
    >
      {/* Subtle footer glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-pulse/20 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[300px]"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 100%, rgba(62,207,142,0.04), transparent 70%)' }} />

      <div className="max-w-[1100px] mx-auto relative">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:grid-cols-6 mb-12">
          {/* Brand */}
          <motion.div
            className="col-span-2"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
          >
            <Link to="/" className="flex items-center gap-2.5 mb-4 group">
              <motion.img
                src={`${import.meta.env.BASE_URL}vyana-icon.svg`}
                alt=""
                className="h-7 w-7"
                whileHover={{ scale: 1.12, rotate: 5 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              />
              <span className="font-display text-lg font-bold text-mist group-hover:text-pulse transition-colors duration-200">
                Vyana<span className="text-pulse">DB</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate max-w-xs">
              A high-performance SQL database engine written in Rust for interactive use, TCP server deployments, and AI workloads. MIT licensed.
            </p>
            <motion.a
              href="https://github.com/IBM/VyanaDB"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-line text-slate text-[12px] font-medium hover:border-pulse/40 hover:text-pulse transition-colors"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              <GithubIcon /> GitHub
            </motion.a>
          </motion.div>

          {/* Link columns */}
          {footerColumns.map((col, colIdx) => (
            <motion.div
              key={col.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: (colIdx + 1) * 0.07 }}
            >
              <h4 className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-pulse/70 mb-3.5">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      to={l.href}
                      className="text-sm text-slate hover:text-pulse transition-colors duration-150 relative group inline-block footer-link"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-7 text-xs text-slate-dark"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <p>© {new Date().getFullYear()} VyanaDB. Released under the MIT License.</p>
          <div className="flex items-center gap-2 font-mono">
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-pulse inline-block"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
            {CURRENT_VERSION} · active development
          </div>
        </motion.div>
      </div>
    </motion.footer>
  );
}
