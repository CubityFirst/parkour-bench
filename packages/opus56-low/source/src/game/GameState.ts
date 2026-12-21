export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  reducedMotion: boolean;
  volume: number;
}

const SETTINGS_KEY = 'vermilion.settings';
const BEST_KEY = 'vermilion.best';

export interface BestRun { time: number; splits: number[]; }

/** Storage may be blocked (private windows), so failures only mean nothing is remembered. */
function read<T>(key: string): Partial<T> | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<T> | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* nothing to do */ }
}

/** Phase, run clock, settings and best run. */
export class GameState {
  phase: Phase = 'menu';
  time = 0;
  splits: number[] = [];
  falls = 0;
  settings: Settings;
  best: BestRun | null;

  constructor() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.settings = { sensitivity: 1, reducedMotion: calm, volume: 0.7, ...read<Settings>(SETTINGS_KEY) };
    const best = read<BestRun>(BEST_KEY);
    this.best = best && typeof best.time === 'number' && Array.isArray(best.splits) ? (best as BestRun) : null;
  }

  saveSettings(): void {
    write(SETTINGS_KEY, this.settings);
  }

  startRun(): void {
    this.time = 0;
    this.splits = [];
    this.falls = 0;
  }

  /** Stores the run if it is the fastest so far. Returns the previous best and whether it was beaten. */
  finishRun(): { previous: number | null; record: boolean } {
    const previous = this.best?.time ?? null;
    const record = previous === null || this.time < previous;
    if (record) {
      this.best = { time: this.time, splits: [...this.splits] };
      write(BEST_KEY, this.best);
    }
    return { previous, record };
  }
}

export function formatTime(t: number): string {
  const cs = Math.floor(t * 100);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(cs / 6000))}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}
