import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { motion } from 'framer-motion';
import { getPage, navGroups } from '../data';
import type { DocPage } from '../data';
import Roadmap from '../components/Roadmap';
import Mermaid from '../components/Mermaid';

// Flatten all pages for prev/next navigation
const flatPages = navGroups.flatMap((g) => g.items);

function PrevNextNav({ slug }: { slug: string }) {
  const idx = flatPages.findIndex((p) => p.slug === slug);
  const prev = idx > 0 ? flatPages[idx - 1] : null;
  const next = idx < flatPages.length - 1 ? flatPages[idx + 1] : null;

  if (!prev && !next) return null;
  return (
    <motion.div
      className="mt-14 grid grid-cols-2 gap-4 border-t border-line pt-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      {/* Previous */}
      <div>
        {prev && (
          <motion.div whileHover={{ x: -3 }} transition={{ duration: 0.18 }}>
            <Link to={`/docs/${prev.slug}`} className="group flex flex-col gap-1" onClick={() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })}>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-dark">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                Previous
              </span>
              <span className="text-sm font-medium text-slate group-hover:text-pulse transition-colors whitespace-nowrap overflow-hidden text-ellipsis">
                {prev.title}
              </span>
            </Link>
          </motion.div>
        )}
      </div>

      {/* Next */}
      <div className="flex justify-end">
        {next && (
          <motion.div whileHover={{ x: 3 }} transition={{ duration: 0.18 }}>
            <Link to={`/docs/${next.slug}`} className="group flex flex-col gap-1 items-end" onClick={() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })}>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-dark">
                Next
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </span>
              <span className="text-sm font-medium text-slate group-hover:text-pulse transition-colors whitespace-nowrap overflow-hidden text-ellipsis">
                {next.title}
              </span>
            </Link>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

function CopyMarkdownButton({ page }: { page: DocPage }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  const fullMarkdown = `# ${page.title}\n\n${page.description ? `${page.description}\n\n` : ''}${page.content}`;

  function handleCopy() {
    navigator.clipboard.writeText(fullMarkdown).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleDownload() {
    const blob = new Blob([fullMarkdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${page.slug.replace(/\//g, '-') || 'index'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
  }

  return (
    <div className="relative inline-flex items-center" style={{ userSelect: 'none' }}>
      {/* Outer border wrapper — single shared border for both halves */}
      <div style={{
        display: 'inline-flex',
        alignItems: 'stretch',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 8,
        background: 'rgba(255,255,255,0.04)',
        overflow: 'hidden',
      }}>
        {/* Main button */}
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-2 text-sm font-medium transition-colors hover:bg-white/5"
          style={{
            padding: '6px 14px',
            background: 'transparent',
            color: copied ? '#3ECF8E' : '#c9d1d9',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            border: 'none',
            outline: 'none',
          }}
        >
          {copied ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          )}
          {copied ? 'Copied!' : 'Copy as Markdown'}
        </button>

        {/* Divider */}
        <div style={{ width: 1, background: 'rgba(255,255,255,0.12)', flexShrink: 0 }} />

        {/* Chevron / dropdown trigger */}
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="More options"
          className="inline-flex items-center justify-center transition-colors hover:bg-white/5"
          style={{
            padding: '6px 10px',
            background: 'transparent',
            color: '#c9d1d9',
            cursor: 'pointer',
            border: 'none',
            outline: 'none',
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
      </div>

      {/* Dropdown */}
      {open && (
        <>
          {/* Backdrop to close */}
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 z-20 mt-1 min-w-[160px] overflow-hidden"
            style={{
              top: '100%',
              background: '#161b22',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            }}
          >
            <button
              onClick={handleDownload}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left transition-colors hover:bg-white/5"
              style={{ color: '#c9d1d9', cursor: 'pointer' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Download .md
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function DocContent({ page }: { page: DocPage }) {
  const proseRef = useRef<HTMLDivElement>(null);

  // Reveal each top-level block inside the doc (headings, paragraphs, code
  // blocks, tables, lists...) with a smooth staggered fade as it scrolls
  // into view, so every section of the documentation feels alive rather
  // than dumping all the content in at once.
  useEffect(() => {
    const container = proseRef.current;
    if (!container) return;

    const children = Array.from(container.children) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -8% 0px' }
    );

    children.forEach((el, i) => {
      // Small stagger so sections cascade in rather than popping together.
      el.style.transitionDelay = `${Math.min(i, 6) * 45}ms`;
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [page.slug]);

  // Ensure window resets to top when doc page changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [page.slug]);

  // ── Custom full-page renderers ─────────────────────────────────────────────
  if (page.slug === 'operations/roadmap') {
    return (
      <article>
        <Roadmap />
        <PrevNextNav slug={page.slug} />
      </article>
    );
  }

  return (
    <article>
      {/* Page header */}
      <motion.header
        className="mb-8 pb-6 border-b border-line"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="font-display text-3xl font-bold text-mist">{page.title}</h1>
          <div className="shrink-0 pt-1">
            <CopyMarkdownButton page={page} />
          </div>
        </div>
        {page.description && (
          <p className="text-base text-slate leading-relaxed">{page.description}</p>
        )}
      </motion.header>

      {/* Markdown body — each top-level section reveals smoothly on scroll */}
      <div className="prose-docs" ref={proseRef}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeHighlight]}
          components={{
            pre: ({ children, ...props }) => {
              const childArray = Array.isArray(children) ? children : [children];
              const codeChild = childArray.find((c: any) => c?.props && /language-mermaid/.test(c.props.className || ''));
              if (codeChild) {
                const codeProps = codeChild.props;
                const getCodeText = (c: any): string => {
                  if (typeof c === 'string') return c;
                  if (Array.isArray(c)) return c.map(getCodeText).join('');
                  if (c?.props?.children) return getCodeText(c.props.children);
                  return '';
                };
                const chart = getCodeText(codeProps.children);
                return <Mermaid chart={chart} />;
              }
              return <pre {...props}>{children}</pre>;
            },
            blockquote: ({ children }) => (
              <div className="callout-info">
                <div className="text-sm text-pulse/90">{children}</div>
              </div>
            ),
            a: ({ href, children }) => {
              const isExternal = href?.startsWith('http') || href?.startsWith('https') || href?.startsWith('//');
              const isHash = href?.startsWith('#');
              if (isExternal || isHash || !href) {
                return (
                  <a href={href} {...(isExternal ? { target: '_blank', rel: 'noreferrer' } : {})}>
                    {children}
                  </a>
                );
              }
              return (
                <Link to={href}>
                  {children}
                </Link>
              );
            },
            img: ({ src, alt, ...props }) => {
              const base = import.meta.env.BASE_URL ? import.meta.env.BASE_URL.replace(/\/$/, '') : '';
              const resolvedSrc = (src?.startsWith('/') && !src.startsWith('//') && !src.startsWith(base))
                ? `${base}${src}`
                : src;
              return (
                <span className="my-8 flex flex-col items-center justify-center">
                  <span className="block max-w-2xl w-full rounded-xl border border-line shadow-2xl bg-surface/60 backdrop-blur-sm p-4 overflow-hidden">
                    <img
                      src={resolvedSrc}
                      alt={alt}
                      className="w-full h-auto block mx-auto rounded-lg"
                      {...props}
                    />
                  </span>
                  {alt && <span className="mt-2 text-xs text-slate-dark text-center font-mono">{alt}</span>}
                </span>
              );
            },
            // Render feature-table first cells with a coloured icon pill
            td: ({ children, ...props }) => {
              const text = typeof children === 'string'
                ? children
                : Array.isArray(children)
                  ? children.map(c => (typeof c === 'string' ? c : (c as any)?.props?.children ?? '')).join('')
                  : '';

              const icons: Record<string, ReactElement> = {
                'Hybrid OLTP/OLAP': <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
                'AI-Native':        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>,
                'End-to-End Security': <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>,
                'Cloud-Native':     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 15a4 4 0 0 0 4 4h10a4 4 0 0 0 0-8 4.002 4.002 0 0 0-3.5-5.5A5 5 0 0 0 3 11v4z"/></svg>,
                'Single Binary':    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>,
                'ACID + WAL':       <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
              };

              const icon = icons[text.trim()];
              if (icon) {
                return (
                  <td {...props} style={{ border: 'none', paddingLeft: 0 }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 7,
                      background: 'rgba(62,207,142,0.08)', border: '1px solid rgba(62,207,142,0.2)',
                      borderRadius: 8, padding: '4px 10px 4px 8px',
                      color: '#3ECF8E', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
                    }}>
                      {icon}{text.trim()}
                    </span>
                  </td>
                );
              }
              return <td {...props}>{children}</td>;
            },
          }}
        >
          {page.content}
        </ReactMarkdown>
      </div>

      <PrevNextNav slug={page.slug} />
    </article>
  );
}

// ── Route handler ───────────────────────────────────────────────────────────

export default function DocPage() {
  const { '*': rawSlug = '' } = useParams();
  const slug = rawSlug.replace(/\/$/, '');

  const page = getPage(slug);

  if (!page) {
    return <Navigate to="/docs" replace />;
  }

  return <DocContent page={page} />;
}
