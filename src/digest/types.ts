// Plan morning-digest § 1. The contract every part of § 2 builds against.
// One row per job in a night's run log (runs/<night>.jsonl).

export type RunStatus = 'ok' | 'retry' | 'fail';

/** One line of a run log, after parsing. */
export type RunLine = {
  at: string;
  job: string;
  status: RunStatus;
  owner: string | null;
  error?: string;
};

export type DigestRow = {
  job: string;
  /** null when the log says so; views render it as `—`. */
  owner: string | null;
  /** Lines for this job, any status. */
  runs: number;
  /** Lines with status `retry`. */
  retries: number;
  lastStatus: RunStatus;
  /** Error of the last line that had one, or null. */
  lastError: string | null;
  /** `at` of the first and last line, offset kept as written in the log. */
  first: string;
  last: string;
};

export type Night =
  | { night: string; found: false }
  | {
      night: string;
      found: true;
      /** Sorted by job. Empty for an empty file ("nothing ran"). */
      rows: DigestRow[];
      /** Lines that did not parse. Counted, never thrown. */
      badLines: number;
    };

/** Reads runs/<night>.jsonl. A night with no file returns `{ found: false }`. */
export type ReadNight = (runsDir: string, night: string) => Night;
