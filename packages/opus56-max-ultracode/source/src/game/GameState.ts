import { readJson, writeJson } from './Settings';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface RunRecord {
  time: number;
  /** Time each checkpoint was reached, by index. */
  splits: number[];
}

export interface FinishSummary {
  time: number;
  best: number;
  isNewBest: boolean;
  /** Seconds faster (negative) or slower than the previous best, if there was one. */
  delta: number | null;
  falls: number;
  /** Clock at each checkpoint along the way, against the previous best run. */
  splits: { name: string; time: number; delta: number | null }[];
}

const STORAGE_KEY = 'halyard.best';

/** The current run (clock, splits, falls) and the best one so far. */
export class GameState {
  phase: Phase = 'menu';
  /** Seconds since the runner first moved. */
  time = 0;
  /** The clock waits for the first step off the mark. */
  clockRunning = false;
  falls = 0;
  best: RunRecord | null;
  private splits: number[] = [];

  constructor() {
    this.best = parseRecord(readJson(STORAGE_KEY));
  }

  startRun(): void {
    this.phase = 'playing';
    this.time = 0;
    this.clockRunning = false;
    this.falls = 0;
    this.splits = [];
  }

  tick(dt: number): void {
    if (this.clockRunning) this.time += dt;
  }

  /** Records a checkpoint and returns the gap to the best run there, if known. */
  split(index: number): number | null {
    this.splits[index] = this.time;
    const reference = this.best?.splits[index];
    return typeof reference === 'number' ? this.time - reference : null;
  }

  /** Ends the run. `names` labels the checkpoints for the summary. */
  finish(names: readonly string[]): FinishSummary {
    this.phase = 'finished';
    this.clockRunning = false;
    const previous = this.best?.time ?? null;
    const reference = this.best?.splits ?? [];
    const splits = names.flatMap((name, index) => {
      const time = this.splits[index];
      if (time === undefined) return [];
      const before = reference[index];
      return [{ name, time, delta: before ? time - before : null }];
    });
    const isNewBest = previous === null || this.time < previous;
    if (isNewBest) {
      this.best = { time: this.time, splits: Array.from(this.splits, (value) => value ?? 0) };
      writeJson(STORAGE_KEY, this.best);
    }
    return {
      time: this.time,
      best: this.best!.time,
      isNewBest,
      delta: previous === null ? null : this.time - previous,
      falls: this.falls,
      splits,
    };
  }
}

function parseRecord(value: unknown): RunRecord | null {
  if (!value || typeof value !== 'object') return null;
  const { time, splits } = value as Partial<RunRecord>;
  if (typeof time !== 'number' || !Number.isFinite(time) || time <= 0) return null;
  return { time, splits: Array.isArray(splits) ? splits.filter((split) => typeof split === 'number') : [] };
}

/** 83.417 becomes "1:23.41". */
export function formatTime(seconds: number): string {
  const hundredths = Math.floor(Math.max(0, seconds) * 100 + 1e-6);
  const minutes = Math.floor(hundredths / 6000);
  const rest = hundredths % 6000;
  return `${minutes}:${String(Math.floor(rest / 100)).padStart(2, '0')}.${String(rest % 100).padStart(2, '0')}`;
}

/** Signed gap between two times, such as "-0.42" or "+1.30". */
export function formatDelta(seconds: number): string {
  return `${seconds < 0 ? '−' : '+'}${Math.abs(seconds).toFixed(2)}`;
}
