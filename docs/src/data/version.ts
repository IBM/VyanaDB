// ─────────────────────────────────────────────────────────────────────────────
// Single source of truth for the "current version" shown across the site.
// Derived from the roadmap: the latest milestone with status 'done' (Shipped).
// To bump the version, update milestone statuses in ./roadmap.ts — nothing else.
// ─────────────────────────────────────────────────────────────────────────────

import { milestones } from './roadmap';

// e.g. "v1.0.0"
export const CURRENT_VERSION: string =
  milestones.filter((m) => m.status === 'done').pop()?.version ?? milestones[0].version;

// e.g. "1.0.0" — for artifact names / JSON where the "v" prefix doesn't belong
export const CURRENT_VERSION_NUMBER: string = CURRENT_VERSION.replace(/^v/, '');
