import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

// Plan § 2d: route tests through app.request(), against a temp runs dir (runs/ is read-only).

let runsDir: string;
let app: ReturnType<typeof createApp>;

const line = (at: string, job: string, status: string, owner: string | null, error?: string) =>
  JSON.stringify(error === undefined ? { at, job, status, owner } : { at, job, status, owner, error });

beforeAll(() => {
  runsDir = mkdtempSync(join(tmpdir(), 'rig-'));
  writeFileSync(
    join(runsDir, '2026-01-02.jsonl'),
    [
      line('2026-01-02T01:00:00+01:00', 'b/job', 'retry', 'rook'),
      line('2026-01-02T01:10:00+01:00', 'b/job', 'retry', 'rook'),
      line('2026-01-02T01:20:00+01:00', 'b/job', 'retry', 'rook'),
      line('2026-01-02T01:30:00+01:00', 'b/job', 'ok', 'rook'),
      line('2026-01-02T02:00:00+01:00', 'a/job', 'fail', null, 'boom'),
      '',
    ].join('\n'),
  );
  writeFileSync(join(runsDir, '2026-01-03.jsonl'), '');
  writeFileSync(
    join(runsDir, '2026-01-04.jsonl'),
    [line('2026-01-04T01:00:00+01:00', 'c/job', 'ok', 'rook'), '{"at":"2026-01-04T02:00:00+01:00","job":"c/jo'].join('\n'),
  );
  app = createApp({
    adapter: 'shim',
    installed: '2026-10-29T14:06:00+01:00',
    beatEverySeconds: 60,
    runsDir,
  });
});

afterAll(() => {
  rmSync(runsDir, { recursive: true, force: true });
});

/** Job names in the order they appear in the HTML table body. */
function htmlJobs(html: string): string[] {
  const body = html.match(/<tbody>([\s\S]*)<\/tbody>/)?.[1] ?? '';
  return [...body.matchAll(/<tr><td>([^<]*)<\/td>/g)].map((m) => m[1]);
}

describe('GET /digest/:night', () => {
  it('renders both jobs, a/job first, with a dash for the null owner and a warn class', async () => {
    const res = await app.request('/digest/2026-01-02');
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(htmlJobs(html)).toEqual(['a/job', 'b/job']);
    expect(html).toContain('—');
    expect(html).toContain('class="warn"');
  });

  it('answers 404 for a night with no file', async () => {
    const res = await app.request('/digest/2026-01-05');
    expect(res.status).toBe(404);
  });

  it('says "nothing ran" for an empty night', async () => {
    const res = await app.request('/digest/2026-01-03');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('nothing ran');
  });

  it('says "did not parse" for a night with a bad line', async () => {
    const res = await app.request('/digest/2026-01-04');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('did not parse');
  });

  it('answers 404 for an invalid night', async () => {
    expect((await app.request('/digest/abc')).status).toBe(404);
    expect((await app.request(`/digest/${encodeURIComponent('../etc')}`)).status).toBe(404);
  });
});

describe('GET /api/digest/:night', () => {
  it('returns rows sorted by job, null owner kept, retries counted', async () => {
    const res = await app.request('/api/digest/2026-01-02');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { night: string; rows: Array<Record<string, unknown>>; badLines: number };
    expect(body.night).toBe('2026-01-02');
    expect(body.rows.map((r) => r.job)).toEqual(['a/job', 'b/job']);
    expect(body.rows[0]?.owner).toBeNull();
    expect(body.rows[1]?.retries).toBe(3);
    expect(body.badLines).toBe(0);
  });

  it('JSON job order equals the HTML job order', async () => {
    const json = (await (await app.request('/api/digest/2026-01-02')).json()) as { rows: Array<{ job: string }> };
    const html = await (await app.request('/digest/2026-01-02')).text();
    expect(json.rows.map((r) => r.job)).toEqual(htmlJobs(html));
  });

  it('answers 404 for a night with no file', async () => {
    const res = await app.request('/api/digest/2026-01-05');
    expect(res.status).toBe(404);
  });

  it('returns no rows and zero bad lines for an empty night', async () => {
    const res = await app.request('/api/digest/2026-01-03');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ rows: [], badLines: 0 });
  });

  it('counts the bad line for a night with one', async () => {
    const res = await app.request('/api/digest/2026-01-04');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { rows: unknown[]; badLines: number };
    expect(body.badLines).toBe(1);
    expect(body.rows).toHaveLength(1);
  });

  it('answers 404 for an invalid night', async () => {
    expect((await app.request('/api/digest/abc')).status).toBe(404);
    expect((await app.request(`/api/digest/${encodeURIComponent('../etc')}`)).status).toBe(404);
  });
});
