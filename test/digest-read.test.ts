import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readNight } from '../src/digest/read.js';
import type { DigestRow, Night } from '../src/digest/types.js';

function rowsOf(night: Night): DigestRow[] {
  if (!night.found) throw new Error(`expected ${night.night} to be found`);
  return night.rows;
}

function row(night: Night, job: string): DigestRow {
  const found = rowsOf(night).find((r) => r.job === job);
  if (found === undefined) throw new Error(`no row for ${job}`);
  return found;
}

describe('readNight on runs/2026-10-28.jsonl', () => {
  const night = readNight('runs', '2026-10-28');

  it('finds 5 jobs sorted by job and counts the truncated last line as bad', () => {
    expect(night.found).toBe(true);
    if (!night.found) return;
    expect(night.badLines).toBe(1);
    expect(night.rows.map((r) => r.job)).toEqual([
      'digest/render',
      'fixtures/refresh',
      'lane/sync',
      'notes/backup',
      'rig/rotate-logs',
    ]);
  });

  it('keeps a job whose owner is null', () => {
    expect(row(night, 'digest/render').owner).toBeNull();
  });

  it('counts retries and takes the last status', () => {
    const r = row(night, 'fixtures/refresh');
    expect(r.runs).toBe(4);
    expect(r.retries).toBe(3);
    expect(r.lastStatus).toBe('ok');
    expect(r.lastError).toBe('upstream 503');
  });

  it('reports a failed job with its error', () => {
    const r = row(night, 'notes/backup');
    expect(r.lastStatus).toBe('fail');
    expect(r.lastError).toBe('quota exceeded');
  });

  it('keeps the last error even after later ok lines', () => {
    const r = row(night, 'lane/sync');
    expect(r.lastError).toBe('lock held');
    expect(r.lastStatus).toBe('ok');
    expect(r.runs).toBe(8);
    expect(r.retries).toBe(1);
  });

  it('keeps first and last times exactly as written, offset included', () => {
    const r = row(night, 'lane/sync');
    expect(r.first).toBe('2026-10-28T23:00:06+01:00');
    expect(r.last).toBe('2026-10-29T05:00:04+01:00');
    expect(row(night, 'rig/rotate-logs').lastError).toBeNull();
  });
});

describe('readNight on a temp runs dir', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'rig-runs-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns found: false for a night with no file', () => {
    expect(readNight(dir, '2026-01-01')).toEqual({ night: '2026-01-01', found: false });
  });

  it('returns no rows and no bad lines for an empty file', () => {
    writeFileSync(join(dir, '2026-01-02.jsonl'), '');
    expect(readNight(dir, '2026-01-02')).toEqual({ night: '2026-01-02', found: true, rows: [], badLines: 0 });
  });

  it('skips blank lines and counts lines missing required fields as bad', () => {
    const lines = [
      '{"at":"2026-01-03T01:00:00-05:00","job":"a","status":"retry","owner":"x","error":"boom"}',
      '',
      '{"at":"2026-01-03T02:00:00-05:00","job":"a","status":"ok","owner":"y"}',
      '{"at":"2026-01-03T03:00:00-05:00","job":"b","status":"done","owner":"x"}',
      '{"at":"2026-01-03T03:00:00-05:00","job":"b","status":"ok"}',
      '[1,2]',
      'not json',
      '',
    ];
    writeFileSync(join(dir, '2026-01-03.jsonl'), lines.join('\n'));
    const night = readNight(dir, '2026-01-03');
    expect(night).toEqual({
      night: '2026-01-03',
      found: true,
      badLines: 4,
      rows: [
        {
          job: 'a',
          owner: 'y',
          runs: 2,
          retries: 1,
          lastStatus: 'ok',
          lastError: 'boom',
          first: '2026-01-03T01:00:00-05:00',
          last: '2026-01-03T02:00:00-05:00',
        },
      ],
    });
  });
});
