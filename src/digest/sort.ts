import type { DigestRow } from './types.js';

/** Rows sorted by job, plain string compare. The one ordering for page and JSON. */
export function sortRows(rows: DigestRow[]): DigestRow[] {
  return [...rows].sort((a, b) => (a.job < b.job ? -1 : a.job > b.job ? 1 : 0));
}
