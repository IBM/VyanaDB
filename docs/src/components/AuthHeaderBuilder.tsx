import { useMemo, useState } from 'react';

/**
 * Interactive Basic-auth helper for the MCP / REST docs.
 *
 *  - Encode: user + password  →  `Authorization: Basic …`, plus ready-to-paste
 *            config for every supported MCP client (values filled in live).
 *  - Decode: paste a header or bare base64 → user and password.
 *
 * Everything runs in the browser; nothing is sent over the network.
 */

type Mode = 'encode' | 'decode';
type Decoded = { error: string } | { user: string; password: string } | null;
type ClientId = 'header' | 'bob' | 'claude-code' | 'claude-desktop' | 'cursor' | 'curl';

const URL_MCP = 'http://127.0.0.1:8080/vyana_mcp';
const PLACEHOLDER = '<base64 user:password>';

// UTF-8 safe base64 (btoa alone throws on non-Latin1 input).
function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function fromBase64(b64: string): { ok: true; text: string } | { ok: false; error: string } {
  const clean = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!clean) return { ok: false, error: '' };
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) {
    return { ok: false, error: 'Not valid base64 (only A–Z a–z 0–9 + / = are allowed).' };
  }
  try {
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, error: 'Could not decode: the data is not valid base64 text.' };
  }
}

function snippet(client: ClientId, value: string): { lang: string; code: string } {
  const auth = `Basic ${value}`;
  switch (client) {
    case 'header':
      return { lang: 'http', code: `Authorization: ${auth}` };
    case 'bob':
      return {
        lang: 'json',
        code: JSON.stringify(
          { mcpServers: { vyanadb: { serverUrl: URL_MCP, headers: { Authorization: auth } } } },
          null,
          2
        ),
      };
    case 'claude-code':
      return {
        lang: 'bash',
        code: `claude mcp add vyanadb --transport sse ${URL_MCP} \\\n  --header "Authorization: ${auth}"`,
      };
    case 'claude-desktop':
      return {
        lang: 'json',
        code: JSON.stringify(
          {
            mcpServers: {
              vyanadb: {
                command: 'npx',
                args: ['-y', 'mcp-remote', URL_MCP, '--header', `Authorization: ${auth}`],
              },
            },
          },
          null,
          2
        ),
      };
    case 'cursor':
      return {
        lang: 'json',
        code: JSON.stringify(
          { mcpServers: { vyanadb: { url: URL_MCP, headers: { Authorization: auth } } } },
          null,
          2
        ),
      };
    case 'curl':
      return {
        lang: 'bash',
        code:
          `curl -X POST ${URL_MCP} \\\n` +
          `  -H "Authorization: ${auth}" \\\n` +
          `  -H "Content-Type: application/json" \\\n` +
          `  -H "Accept: application/json, text/event-stream" \\\n` +
          `  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_tables","arguments":{}}}'`,
      };
  }
}

const CLIENTS: { id: ClientId; label: string }[] = [
  { id: 'header', label: 'Header' },
  { id: 'bob', label: 'IBM Bob' },
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'claude-desktop', label: 'Claude Desktop' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'curl', label: 'cURL' },
];

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      className="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-slate hover:text-pulse hover:border-pulse/50 disabled:opacity-40 disabled:hover:text-slate disabled:hover:border-line transition-colors"
    >
      {copied ? 'Copied!' : label}
    </button>
  );
}

const inputCls =
  'w-full rounded-lg border border-line bg-ink px-3 py-2 font-mono text-sm text-mist placeholder:text-slate-dark focus:outline-none focus:border-pulse/60 focus:ring-1 focus:ring-pulse/40';

export default function AuthHeaderBuilder() {
  const [mode, setMode] = useState<Mode>('encode');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [client, setClient] = useState<ClientId>('header');
  const [encoded, setEncoded] = useState('');

  const b64 = useMemo(() => (user || password ? toBase64(`${user}:${password}`) : ''), [user, password]);

  const userWarning =
    user && !/^[A-Za-z0-9_]+$/.test(user)
      ? 'VyanaDB user names may contain only letters, digits and _.'
      : user.includes(':')
        ? 'A user name cannot contain ":".'
        : '';

  const decoded = useMemo((): Decoded => {
    const raw = encoded.trim().replace(/^authorization\s*:\s*/i, '').replace(/^basic\s+/i, '');
    if (!raw) return null;
    const r = fromBase64(raw);
    if (!r.ok) return { error: r.error };
    const i = r.text.indexOf(':');
    if (i < 0) return { user: r.text, password: '' };
    return { user: r.text.slice(0, i), password: r.text.slice(i + 1) };
  }, [encoded]);

  const shown = snippet(client, b64 || PLACEHOLDER);

  return (
    <div className="reveal-in my-8 rounded-xl border border-line bg-surface/60 backdrop-blur-sm !opacity-100 !transform-none overflow-hidden not-prose">
      {/* Header + mode switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div>
          <div className="text-sm font-semibold text-mist">Basic auth header builder</div>
          <div className="text-xs text-slate">Runs entirely in your browser. Nothing is sent anywhere.</div>
        </div>
        <div className="inline-flex rounded-lg border border-line p-0.5 text-xs font-medium">
          {(['encode', 'decode'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1 capitalize transition-colors ${
                mode === m ? 'bg-pulse/15 text-pulse' : 'text-slate hover:text-mist'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {mode === 'encode' ? (
        <div className="px-5 py-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate">User name</span>
              <input
                className={inputCls}
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="vyana"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate">Password</span>
              <div className="relative">
                <input
                  className={`${inputCls} pr-16`}
                  type={reveal ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="leave empty if the account has no password"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  onClick={() => setReveal((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate hover:text-pulse"
                >
                  {reveal ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
          </div>
          {userWarning && <p className="text-xs text-ember">{userWarning}</p>}

          {/* Result */}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate">Base64 of user:password</span>
              <CopyButton text={b64} />
            </div>
            <div className="break-all rounded-lg border border-line bg-ink px-3 py-2 font-mono text-sm text-pulse min-h-[2.25rem]">
              {b64 || <span className="text-slate-dark">Enter a user name (password is optional)</span>}
            </div>
          </div>

          {/* Client snippets */}
          <div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {CLIENTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setClient(c.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    client === c.id
                      ? 'border-pulse/50 bg-pulse/10 text-pulse'
                      : 'border-line text-slate hover:text-mist'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <div className="absolute right-2 top-2 z-[1]">
                <CopyButton text={b64 ? shown.code : ''} />
              </div>
              <pre className="!my-0 overflow-x-auto rounded-lg border border-line bg-ink p-3 pr-20 text-xs leading-relaxed">
                <code>{shown.code}</code>
              </pre>
            </div>
          </div>
        </div>
      ) : (
        <div className="px-5 py-4 space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate">
              Paste the base64 value, or the whole <code>Authorization: Basic …</code> header
            </span>
            <textarea
              className={`${inputCls} min-h-[5rem] resize-y`}
              value={encoded}
              onChange={(e) => setEncoded(e.target.value)}
              placeholder="<base64 user:password>"
              spellCheck={false}
            />
          </label>

          {decoded && 'error' in decoded && decoded.error && (
            <p className="text-xs text-red-400">{decoded.error}</p>
          )}

          {decoded && 'user' in decoded && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate">User name</span>
                  <CopyButton text={decoded.user} />
                </div>
                <div className="break-all rounded-lg border border-line bg-ink px-3 py-2 font-mono text-sm text-pulse">
                  {decoded.user || <span className="text-slate-dark">(empty)</span>}
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate">Password</span>
                  <CopyButton text={decoded.password} />
                </div>
                <div className="break-all rounded-lg border border-line bg-ink px-3 py-2 font-mono text-sm text-pulse">
                  {decoded.password || <span className="text-slate-dark">(empty)</span>}
                </div>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-dark">
            Base64 is an encoding, not encryption: anyone who sees the header can read the password. Use TLS
            (<code>tls = true</code>) whenever the MCP endpoint is reachable beyond localhost.
          </p>
        </div>
      )}
    </div>
  );
}
