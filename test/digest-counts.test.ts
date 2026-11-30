import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { nightCounts } from '../src/digest/counts.js';

describe('nightCounts', () => {
  it('counts lines per status and skips the truncated line (2026-10-28)', () => {
    expect(nightCounts('runs', '2026-10-28')).toEqual({ ok: 10, retry: 4, fail: 1 });
  });

  it('counts a night with only ok lines (2026-10-27)', () => {
    expect(nightCounts('runs', '2026-10-27')).toEqual({ ok: 7, retry: 0, fail: 0 });
  });

  it('returns null for a missing file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rig-counts-'));
    expect(nightCounts(dir, '2026-01-01')).toBeNull();
  });
});
