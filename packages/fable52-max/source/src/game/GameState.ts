/** Game states, per-run statistics and the locally stored records. */
import { readStorage, writeStorage } from '../core/Settings.ts';

export type GameStateName = 'loading' | 'menu' | 'playing' | 'paused' | 'finished';

export interface RunStats {
  /** Seconds on the clock. The clock starts with the first input of a run. */
  time: number;
  running: boolean;
  /** Times the player fell off the course. */
  falls: number;
  /** Times the player restarted from a checkpoint by choice. */
  resets: number;
  /** Clock time at each checkpoint (index = checkpoint index, 0 = start). */
  splits: number[];
  topSpeed: number;
}

export function createRunStats(checkpoints: number): RunStats {
  return { time: 0, running: false, falls: 0, resets: 0, splits: new Array<number>(checkpoints).fill(-1), topSpeed: 0 };
}

export function resetRunStats(stats: RunStats): void {
  stats.time = 0;
  stats.running = false;
  stats.falls = 0;
  stats.resets = 0;
  stats.splits.fill(-1);
  stats.topSpeed = 0;
}

export interface Records {
  /** Best finish time in seconds, or null if the course has not been completed yet. */
  best: number | null;
  /** Checkpoint times of the best run (same indexing as RunStats.splits). */
  splits: number[] | null;
}

const BEST_KEY = 'parapet.best';
const SPLITS_KEY = 'parapet.splits';

export function loadRecords(checkpoints: number): Records {
  let best: number | null = null;
  let splits: number[] | null = null;
  const b = Number(readStorage(BEST_KEY));
  if (Number.isFinite(b) && b > 0) best = b;
  try {
    const raw: unknown = JSON.parse(readStorage(SPLITS_KEY) ?? 'null');
    if (Array.isArray(raw) && raw.length === checkpoints && raw.every((v) => typeof v === 'number' && Number.isFinite(v))) {
      splits = raw as number[];
    }
  } catch {
    splits = null;
  }
  if (best === null) splits = null;
  return { best, splits };
}

/** Stores a finished run if it beats the record. Returns true for a new best time. */
export function submitRun(records: Records, time: number, splits: number[]): boolean {
  if (records.best !== null && time >= records.best) return false;
  records.best = time;
  records.splits = splits.slice();
  writeStorage(BEST_KEY, time.toFixed(4));
  writeStorage(SPLITS_KEY, JSON.stringify(records.splits));
  return true;
}
