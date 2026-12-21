/** What the game as a whole is doing. */
export type GamePhase = 'loading' | 'menu' | 'playing' | 'paused' | 'finished';

export interface BestRun {
  time: number;
  /** Clock reading at each checkpoint of that run. */
  splits: number[];
}

/** The clock and record of one attempt at the course. */
export class RunState {
  /** Seconds of simulated time since the first step. */
  time = 0;
  /** The clock waits until the player actually moves. */
  started = false;
  falls = 0;
  splits: number[] = [];

  reset(): void {
    this.time = 0;
    this.started = false;
    this.falls = 0;
    this.splits = [];
  }

  /** @returns seconds ahead (negative) or behind the best run, if there is one */
  recordSplit(index: number, best: BestRun | null): number | null {
    this.splits[index] = this.time;
    const reference = best?.splits[index];
    return typeof reference === 'number' ? this.time - reference : null;
  }
}

export interface RunResult {
  time: number;
  falls: number;
  /** The record that stood before this run. */
  previousBest: BestRun | null;
  isRecord: boolean;
}

/** 72.345 becomes "1:12.34". Hundredths are cut, not rounded up. */
export function formatTime(seconds: number): string {
  const hundredths = Math.max(0, Math.floor(seconds * 100 + 1e-6));
  const minutes = Math.floor(hundredths / 6000);
  const rest = hundredths - minutes * 6000;
  const whole = String(Math.floor(rest / 100)).padStart(2, '0');
  const part = String(rest % 100).padStart(2, '0');
  return `${minutes}:${whole}.${part}`;
}

/** Signed difference to another time, such as "−0.42" or "+1.07". */
export function formatDelta(seconds: number): string {
  const hundredths = Math.round(Math.abs(seconds) * 100);
  const sign = seconds < 0 && hundredths > 0 ? '\u2212' : '+';
  return `${sign}${(hundredths / 100).toFixed(2)}`;
}

/** Reads a stored record, or null if it is missing or damaged. */
export function parseBestRun(value: unknown): BestRun | null {
  if (!value || typeof value !== 'object') return null;
  const { time, splits } = value as Partial<BestRun>;
  if (typeof time !== 'number' || !(time > 0)) return null;
  const clean = Array.isArray(splits) ? splits.map((split) => (typeof split === 'number' ? split : NaN)) : [];
  return { time, splits: clean };
}
