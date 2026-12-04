/// <reference types="vite/client" />
// ── Doc registry: content from MDX files, metadata from meta.ts ──────────────
export type { DocPage, NavGroup } from './meta';
export { navGroups } from './meta';
import { pageMeta } from './meta';
import type { DocPage } from './meta';
import { CURRENT_VERSION, CURRENT_VERSION_NUMBER } from './version';

// Vite glob — import every .mdx file under content/docs as a raw string.
// The key is the path relative to the project root.
const rawFiles = import.meta.glob(
  '/content/docs/**/*.mdx',
  { eager: true, query: '?raw', import: 'default' }
) as Record<string, string>;

// Convert a file path like /content/docs/sql/vector-search.mdx → slug "sql/vector-search"
// /content/docs/index.mdx → slug ""
function pathToSlug(path: string): string {
  return path
    .replace('/content/docs/', '')
    .replace(/\.mdx$/, '')
    .replace(/^index$/, '');
}

// Strip YAML frontmatter (--- ... ---) if present
function stripFrontmatter(raw: string): string {
  if (!raw.trimStart().startsWith('---')) return raw;
  const end = raw.indexOf('\n---', 3);
  if (end === -1) return raw;
  return raw.slice(end + 4).trimStart();
}

// Build the pages array by merging MDX content with metadata
export const pages: DocPage[] = pageMeta.map(({ slug, title, description }) => {
  // Try the slug as a path, falling back to index.mdx for the empty slug
  const filePath = slug === ''
    ? '/content/docs/index.mdx'
    : `/content/docs/${slug}.mdx`;

  const raw = rawFiles[filePath] ?? '';
  // In any .mdx file: {{version}} → "v1.0.0", {{version_number}} → "1.0.0".
  const content = stripFrontmatter(raw)
    .replace(/\{\{version\}\}/g, CURRENT_VERSION)
    .replace(/\{\{version_number\}\}/g, CURRENT_VERSION_NUMBER);

  return { slug, title, description, content };
});

export function getPage(slug: string): DocPage | undefined {
  return pages.find((p) => p.slug === slug);
}
