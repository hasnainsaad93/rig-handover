import { readFileSync } from 'node:fs';

export type NightCounts = { ok: number; retry: number; fail: number };

// Lines per status across a night's run log. Tolerant like readNight: blank lines ignored,
// bad lines skipped, never thrown. A night with no file returns null.
export function nightCounts(runsDir: string, night: string): NightCounts | null {
  let text: string;
  try {
    text = readFileSync(`${runsDir}/${night}.jsonl`, 'utf8');
  } catch {
    return null;
  }
  const counts: NightCounts = { ok: 0, retry: 0, fail: 0 };
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    try {
      const status: unknown = (JSON.parse(line) as { status?: unknown } | null)?.status;
      if (status === 'ok' || status === 'retry' || status === 'fail') counts[status]++;
    } catch {
      // bad line: skipped
    }
  }
  return counts;
}
