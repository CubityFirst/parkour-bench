import { readStorage, writeStorage } from './Settings';

export type GamePhase = 'menu' | 'running' | 'paused' | 'finished';

const BEST_KEY = 'white-noon.best';

export interface BestRun {
  time: number;
  /** Run time at each checkpoint, index 0 = start (0). */
  splits: number[];
}

export interface RunResult {
  time: number;
  best: number;
  isNewBest: boolean;
  /** Seconds faster (-) or slower (+) than the previous best, null on the first finish. */
  delta: number | null;
  falls: number;
  splits: { name: string; time: number }[];
}

/** Everything about the current attempt that is not physics: clock, checkpoint, falls, best time. */
export class GameState {
  phase: GamePhase = 'menu';
  /** Seconds. Starts with the first movement key, so reading the hints at the start is free. */
  time = 0;
  clockRunning = false;
  checkpoint = 0;
  falls = 0;
  splits: number[] = [0];
  best: BestRun | null = loadBest();

  resetRun(): void {
    this.time = 0;
    this.clockRunning = false;
    this.checkpoint = 0;
    this.falls = 0;
    this.splits = [0];
  }

  tick(dt: number): void {
    if (this.phase === 'running' && this.clockRunning) this.time += dt;
  }

  /** Registers a checkpoint. Returns the difference to the best run at this point, if there is one. */
  reach(index: number): number | null {
    // Skipped checkpoints get the same time, so the list never has holes.
    for (let i = this.checkpoint + 1; i <= index; i++) this.splits[i] = this.time;
    this.checkpoint = index;
    const reference = this.best?.splits[index];
    return reference === undefined ? null : timeDelta(this.time, reference);
  }

  /** `sections` are the checkpoints that begin a section, in order. */
  finish(sections: readonly { name: string; index: number }[]): RunResult {
    this.phase = 'finished';
    this.clockRunning = false;
    // Another tab may have stored a better time since this page was opened.
    const stored = loadBest();
    if (stored && !(this.best && this.best.time <= stored.time)) this.best = stored;
    const previous = this.best?.time ?? null;
    const isNewBest = previous === null || this.time < previous;
    if (isNewBest) {
      this.best = { time: this.time, splits: [...this.splits] };
      writeStorage(BEST_KEY, JSON.stringify(this.best));
    }
    return {
      time: this.time,
      best: this.best!.time,
      isNewBest,
      delta: previous === null ? null : timeDelta(this.time, previous),
      falls: this.falls,
      splits: sections.map(({ name, index }) => ({ name, time: this.splits[index] ?? this.time })),
    };
  }
}

function loadBest(): BestRun | null {
  try {
    const parsed: unknown = JSON.parse(readStorage(BEST_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    const { time, splits } = parsed as Partial<BestRun>;
    if (typeof time !== 'number' || !(time > 0)) return null;
    // The position in the list is the checkpoint, so a damaged list is of no use at all.
    const intact = Array.isArray(splits) && splits.every((split) => typeof split === 'number');
    return { time, splits: intact ? splits : [] };
  } catch {
    return null;
  }
}

/** Whole hundredths of a second, as the clock shows them. */
function hundredths(seconds: number): number {
  return Math.floor(Math.max(0, seconds) * 100 + 1e-6);
}

/** Difference between two times as they are displayed, so that a reader who subtracts them agrees. */
export function timeDelta(time: number, reference: number): number {
  return (hundredths(time) - hundredths(reference)) / 100;
}

/** 83.456 -> "1:23.45" */
export function formatTime(seconds: number): string {
  const total = hundredths(seconds);
  const m = Math.floor(total / 6000);
  const s = Math.floor(total / 100) % 60;
  const h = total % 100;
  return `${m}:${String(s).padStart(2, '0')}.${String(h).padStart(2, '0')}`;
}

export function formatDelta(seconds: number): string {
  const sign = seconds < 0 ? '\u2212' : seconds > 0 ? '+' : '\u00b1';
  return `${sign}${Math.abs(seconds).toFixed(2)}`;
}
