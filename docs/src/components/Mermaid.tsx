import { useEffect, useState } from 'react';

let renderCounter = 0;
let isScriptLoading = false;
const scriptCallbacks: Array<() => void> = [];

function loadMermaidScript(callback: () => void) {
  if ((window as any).mermaid) {
    callback();
    return;
  }
  scriptCallbacks.push(callback);
  if (isScriptLoading) return;
  isScriptLoading = true;

  const script = document.createElement('script');
  const base = import.meta.env.BASE_URL ? import.meta.env.BASE_URL.replace(/\/$/, '') : '';
  script.src = `${base}/mermaid.min.js`;
  script.onload = () => {
    isScriptLoading = false;
    scriptCallbacks.forEach((cb) => cb());
    scriptCallbacks.length = 0;
  };
  script.onerror = () => {
    isScriptLoading = false;
    console.error('Failed to load mermaid.min.js');
  };
  document.head.appendChild(script);
}

export default function Mermaid({ chart }: { chart: string }) {
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const renderId = `mermaid-render-${++renderCounter}`;

    loadMermaidScript(async () => {
      if (!active) return;
      const mermaid = (window as any).mermaid;
      if (!mermaid) {
        if (active) setError('Mermaid library could not be loaded');
        return;
      }

      const isLight = document.documentElement.classList.contains('light');

      try {
        mermaid.initialize({
          startOnLoad: false,
          theme: isLight ? 'default' : 'dark',
          themeVariables: {
            darkMode: !isLight,
            background: 'transparent',
            fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
          },
          securityLevel: 'loose',
        });

        const { svg } = await mermaid.render(renderId, chart.trim());
        if (active) {
          setSvgContent(svg);
          setError(null);
        }
      } catch (err: any) {
        if (active) {
          console.error('Mermaid render error:', err);
          setError(String(err?.message || err));
        }
      } finally {
        const el = document.getElementById(renderId);
        if (el) el.remove();
        const dEl = document.getElementById('d' + renderId);
        if (dEl) dEl.remove();
      }
    });

    return () => {
      active = false;
    };
  }, [chart]);

  if (error) {
    return (
      <div className="reveal-in my-6 p-4 rounded-xl border border-red-500/30 bg-red-950/20 text-red-400 text-xs font-mono !opacity-100 !transform-none">
        <p className="font-semibold mb-1">Failed to render Mermaid diagram:</p>
        <pre className="whitespace-pre-wrap">{error}</pre>
      </div>
    );
  }

  return (
    <div className="reveal-in my-8 w-full overflow-x-auto rounded-xl border border-line bg-surface/50 backdrop-blur-sm p-6 shadow-2xl flex justify-center !opacity-100 !transform-none">
      {svgContent ? (
        <div
          className="w-full flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svgContent }}
        />
      ) : (
        <div className="text-slate text-xs font-mono py-8 flex items-center gap-2 animate-pulse">
          <svg className="w-4 h-4 animate-spin text-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
          </svg>
          Rendering architecture diagram...
        </div>
      )}
    </div>
  );
}
