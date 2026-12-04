import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Bug, Lightbulb, FileText, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import ThemeToggle from './ThemeToggle';

const navLinks = [
  { label: 'Documentation', href: '/docs' },
  { label: 'Architecture',  href: '/docs/operations/architecture' },
  { label: 'Roadmap',       href: '/docs/operations/roadmap' },
];

const GITHUB_REPO = 'https://github.com/IBM/VyanaDB';

function ghIssueUrl(title: string, labels: string, body: string) {
  return `${GITHUB_REPO}/issues/new?title=${encodeURIComponent(title)}&labels=${encodeURIComponent(labels)}&body=${encodeURIComponent(body)}`;
}

const feedbackOptions = [
  {
    index: '01',
    label: 'Bug Report',
    verb: 'Report a bug',
    tagline: "Something isn't working the way it should.",
    tags: ['crash', 'wrong output', 'error log'],
    color: '#ef4444',
    dimColor: 'rgba(239,68,68,0.08)',
    borderColor: 'rgba(239,68,68,0.3)',
    icon: Bug,
    url: ghIssueUrl(
      '[Bug] ',
      'bug',
      `## Describe the Bug
A clear and concise description of what the bug is.

## Steps to Reproduce
1.
2.
3.

## Expected Behavior
What you expected to happen.

## Actual Behavior
What actually happened.

## Environment
- VyanaDB version:
- OS:
- Client (psql / JDBC / Python / etc.):

## Logs / Error Output
\`\`\`
paste error output here
\`\`\`

## Additional Context
Add any other context or screenshots here.`
    ),
  },
  {
    index: '02',
    label: 'Feature Request',
    verb: 'Request a feature',
    tagline: "An idea that would make VyanaDB better.",
    tags: ['new capability', 'improvement', 'use case'],
    color: '#3ECF8E',
    dimColor: 'rgba(62,207,142,0.08)',
    borderColor: 'rgba(62,207,142,0.3)',
    icon: Lightbulb,
    url: ghIssueUrl(
      '[Feature] ',
      'enhancement',
      `## Problem / Motivation
Is your feature request related to a problem? Describe it clearly.
e.g. "I'm always frustrated when…"

## Proposed Solution
A clear description of what you'd like to see added or changed.

## Alternatives Considered
Any alternative solutions or features you've considered.

## Use Case
Describe a concrete scenario where this feature would be valuable.

## Additional Context
Add any other context, diagrams, or references here.`
    ),
  },
  {
    index: '03',
    label: 'Doc Correction',
    verb: 'Fix the docs',
    tagline: "Wrong info, a missing step, or a plain typo.",
    tags: ['wrong info', 'missing step', 'typo'],
    color: '#60a5fa',
    dimColor: 'rgba(96,165,250,0.08)',
    borderColor: 'rgba(96,165,250,0.3)',
    icon: FileText,
    url: ghIssueUrl(
      '[Docs] ',
      'documentation',
      `## Page / Section
Link to the documentation page or describe which section needs updating.

## Issue
Describe what is incorrect, missing, or unclear.

## Suggested Fix
Provide the corrected text or describe what should be changed.

## Why This Matters
Explain how this change would help readers.

## Additional Context
Any other references or examples that support the correction.`
    ),
  },
];

function GithubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    </svg>
  );
}

function FeedbackModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const modal = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="feedback-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center px-4 py-8"
          style={{
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            backgroundColor: 'rgba(0,0,0,0.78)',
            backgroundImage: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(62,207,142,0.04) 0%, transparent 70%)',
          }}
          onClick={onClose}
        >
          {/* Panel — always dark regardless of page theme */}
          <motion.div
            key="feedback-panel"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="dark w-full max-w-3xl"
          >
            {/* Header row: title + close button */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06, duration: 0.26 }}
              className="flex items-start justify-between mb-7"
            >
              <div className="flex-1 text-center pl-8">
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] mb-1.5" style={{ color: '#3ECF8E', opacity: 0.6 }}>// vyana feedback</p>
                <h2 className="text-[28px] font-bold leading-tight" style={{ color: 'rgba(255,255,255,0.95)' }}>
                  What's on your mind?
                </h2>
                <p className="text-sm mt-1.5" style={{ color: 'rgba(255,255,255,0.38)' }}>Pick a type — we'll open a pre-filled GitHub issue instantly.</p>
              </div>
              {/* Close button — anchored to header */}
              <motion.button
                onClick={onClose}
                whileHover={{ scale: 1.12, backgroundColor: 'rgba(255,255,255,0.1)' }}
                whileTap={{ scale: 0.9 }}
                aria-label="Close feedback"
                className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full transition-colors duration-150"
                style={{ border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.4)' }}
              >
                <X size={14} />
              </motion.button>
            </motion.div>

            {/* Cards row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {feedbackOptions.map((opt, i) => {
                const Icon = opt.icon;
                const isHov = hovered === opt.label;
                return (
                  <motion.a
                    key={opt.label}
                    href={opt.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={onClose}
                    onMouseEnter={() => setHovered(opt.label)}
                    onMouseLeave={() => setHovered(null)}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.065, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="relative group flex flex-col overflow-hidden rounded-2xl cursor-pointer"
                    style={{
                      border: `1px solid ${isHov ? opt.borderColor : 'rgba(255,255,255,0.08)'}`,
                      backgroundColor: isHov ? opt.dimColor : 'rgba(255,255,255,0.03)',
                      boxShadow: isHov ? `0 0 32px 0 ${opt.color}18, inset 0 1px 0 ${opt.color}20` : 'inset 0 1px 0 rgba(255,255,255,0.04)',
                      transition: 'border-color 0.25s, background-color 0.25s, box-shadow 0.25s',
                    }}
                  >
                    {/* Top glow line */}
                    <div
                      className="absolute inset-x-0 top-0 h-px transition-opacity duration-200"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${opt.color}, transparent)`,
                        opacity: isHov ? 1 : 0,
                      }}
                    />

                    {/* Bottom ambient glow */}
                    <div
                      className="absolute inset-x-0 bottom-0 h-16 pointer-events-none transition-opacity duration-300"
                      style={{
                        background: `radial-gradient(ellipse at 50% 100%, ${opt.color}18, transparent 70%)`,
                        opacity: isHov ? 1 : 0,
                      }}
                    />

                    {/* Content */}
                    <div className="relative flex flex-col h-full px-5 py-5">
                      {/* Index + icon row */}
                      <div className="flex items-start justify-between mb-4">
                        <span className="text-[11px] font-mono font-bold tracking-widest" style={{ color: opt.color, opacity: isHov ? 0.8 : 0.4 }}>
                          {opt.index}
                        </span>
                        <motion.span
                          animate={{ scale: isHov ? 1.12 : 1, rotate: isHov ? 8 : 0 }}
                          transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                          className="rounded-xl p-2.5"
                          style={{
                            backgroundColor: isHov ? `${opt.color}25` : 'rgba(255,255,255,0.07)',
                            color: isHov ? opt.color : 'rgba(255,255,255,0.4)',
                          }}
                        >
                          <Icon size={18} strokeWidth={1.8} />
                        </motion.span>
                      </div>

                      {/* Label */}
                      <p
                        className="text-[19px] font-bold leading-tight mb-1.5"
                        style={{
                          color: isHov ? opt.color : 'rgba(255,255,255,0.9)',
                          transition: 'color 0.2s',
                        }}
                      >
                        {opt.verb}
                      </p>

                      {/* Tagline */}
                      <p className="text-[12.5px] leading-relaxed flex-1" style={{ color: 'rgba(255,255,255,0.42)' }}>{opt.tagline}</p>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mt-4">
                        {opt.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-full"
                            style={{
                              border: `1px solid ${isHov ? `${opt.color}40` : 'rgba(255,255,255,0.08)'}`,
                              color: isHov ? opt.color : 'rgba(255,255,255,0.3)',
                              backgroundColor: isHov ? `${opt.color}0d` : 'transparent',
                              transition: 'all 0.2s',
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* CTA row */}
                      <div
                        className="flex items-center gap-1.5 mt-4 pt-3.5"
                        style={{ borderTop: `1px solid ${isHov ? `${opt.color}25` : 'rgba(255,255,255,0.06)'}`, transition: 'border-color 0.2s' }}
                      >
                        <span
                          className="text-[12px] font-semibold"
                          style={{ color: isHov ? opt.color : 'rgba(255,255,255,0.3)', transition: 'color 0.2s' }}
                        >
                          Open on GitHub
                        </span>
                        <ArrowUpRight
                          size={12}
                          style={{
                            color: isHov ? opt.color : 'rgba(255,255,255,0.22)',
                            transform: isHov ? 'translate(2px,-2px)' : 'translate(0,0)',
                            transition: 'transform 0.2s, color 0.2s',
                          }}
                        />
                      </div>
                    </div>
                  </motion.a>
                );
              })}
            </div>

            {/* Footer hint */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.38, duration: 0.3 }}
              className="text-center text-[11px] mt-5 font-mono"
              style={{ color: 'rgba(255,255,255,0.22)' }}
            >
              press{' '}
              <kbd className="px-1.5 py-0.5 rounded not-italic" style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.32)' }}>esc</kbd>
              {' '}to close · click outside to dismiss
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modal, document.body);
}

function FeedbackTrigger({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      aria-label="Open feedback"
      className="relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium border border-line text-slate hover:text-mist hover:border-pulse/40 transition-all duration-200"
    >
      <span className="relative flex h-2 w-2 flex-shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pulse opacity-50" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-pulse" />
      </span>
      Feedback
    </motion.button>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); setFeedbackOpen(false); }, [location]);

  return (
    <>
    <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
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
          <FeedbackTrigger onClick={() => setFeedbackOpen(true)} />
          <motion.a
            href="https://github.com/IBM/VyanaDB"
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
                  href="https://github.com/IBM/VyanaDB"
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
              {/* Mobile feedback button */}
              <motion.button
                onClick={() => { setOpen(false); setFeedbackOpen(true); }}
                className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-line text-slate text-sm hover:text-mist hover:border-pulse/40 transition-all duration-200"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.22 }}
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pulse opacity-50" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-pulse" />
                </span>
                Give Feedback
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
    </>
  );
}
