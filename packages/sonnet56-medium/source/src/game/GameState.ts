/** Run bookkeeping: phase, timer and the locally stored best time and settings. */
export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  reducedMotion: boolean;
  volume: number;
}

const BEST_KEY = 'vermilion-run.best';
const SETTINGS_KEY = 'vermilion-run.settings';

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* storage may be blocked */ }
}

export function loadSettings(): Settings {
  const defaults: Settings = {
    sensitivity: 1,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    volume: 0.7,
  };
  try {
    return { ...defaults, ...JSON.parse(read(SETTINGS_KEY) ?? '{}') };
  } catch {
    return defaults;
  }
}

export const saveSettings = (s: Settings): void => write(SETTINGS_KEY, JSON.stringify(s));

export class RunState {
  phase: Phase = 'menu';
  time = 0;
  timing = false;
  falls = 0;
  best: number | null = Number(read(BEST_KEY)) || null;

  restart(): void {
    this.time = 0;
    this.timing = false;
    this.falls = 0;
  }

  /** Records the finish and reports whether it beat the stored best. */
  finish(): boolean {
    this.timing = false;
    const record = this.best === null || this.time < this.best;
    if (record) {
      this.best = this.time;
      write(BEST_KEY, String(this.time));
    }
    return record;
  }
}

export function formatTime(seconds: number): string {
  const cs = Math.floor(seconds * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor(cs / 100) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
}
