import { readStore, writeStore } from './Settings.ts';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

interface Best { time: number; splits: number[] }
const KEY = 'whiteline.best';

/** Run clock, checkpoint splits and the locally saved best run. */
export class GameState {
  phase: Phase = 'menu';
  time = 0;
  falls = 0;
  splits: number[] = [];
  best: Best | null = GameState.load();

  private static load(): Best | null {
    const b = readStore(KEY) as Best | null;
    return b && Number.isFinite(b.time) && b.time > 0 && Array.isArray(b.splits) ? b : null;
  }

  resetRun(): void {
    this.time = 0;
    this.falls = 0;
    this.splits = [];
  }

  /** Records a split and returns the difference to the best run, if comparable. */
  split(index: number): number | null {
    this.splits[index] = this.time;
    const reference = this.best?.splits[index];
    return typeof reference === 'number' ? this.time - reference : null;
  }

  /** Returns true for a new record. */
  finish(): boolean {
    this.phase = 'finished';
    if (this.best && this.best.time <= this.time) return false;
    this.best = { time: this.time, splits: [...this.splits] };
    writeStore(KEY, this.best);
    return true;
  }
}

export function formatTime(seconds: number): string {
  const cs = Math.floor(seconds * 100 + 1e-6);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(Math.floor(cs / 6000))}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}
