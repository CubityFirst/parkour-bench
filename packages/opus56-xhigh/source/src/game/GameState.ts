import { storage } from './Settings.ts';

export type Phase = 'loading' | 'menu' | 'playing' | 'paused' | 'finished';

export interface BestRun {
  time: number;
  splits: number[];
}

export interface RunResult {
  time: number;
  best: BestRun;
  isBest: boolean;
  previous: number | null;
  falls: number;
  splits: number[];
}

const KEY = 'parapet.best.v1';

/** The clock, splits and record of one attempt. The clock starts on first input. */
export class RunState {
  time = 0;
  started = false;
  falls = 0;
  splits: number[] = [];
  best: BestRun | null;

  constructor() {
    const saved = storage.read<BestRun>(KEY);
    this.best = saved && Number.isFinite(saved.time) && Array.isArray(saved.splits) ? saved : null;
  }

  reset(): void {
    this.time = 0;
    this.started = false;
    this.falls = 0;
    this.splits = [];
  }

  tick(dt: number): void {
    if (this.started) this.time += dt;
  }

  /** Records a checkpoint; returns the difference to the best run, if there is one. */
  split(index: number): number | null {
    this.splits[index - 1] = this.time;
    const reference = this.best?.splits[index - 1];
    return reference === undefined || reference === null ? null : this.time - reference;
  }

  finish(): RunResult {
    const previous = this.best?.time ?? null;
    const isBest = previous === null || this.time < previous;
    if (isBest) {
      this.best = { time: this.time, splits: [...this.splits] };
      storage.write(KEY, this.best);
    }
    return { time: this.time, best: this.best!, isBest, previous, falls: this.falls, splits: [...this.splits] };
  }
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

export function formatDelta(seconds: number): string {
  return `${seconds < 0 ? '\u2212' : '+'}${Math.abs(seconds).toFixed(2)}`;
}
