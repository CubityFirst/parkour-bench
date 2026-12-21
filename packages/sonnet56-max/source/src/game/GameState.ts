/** Screen state, the run clock and what is remembered between visits. */

export type Screen = 'title' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  fov: number;
  reducedMotion: boolean;
  volume: number;
  music: boolean;
}

const SETTINGS_KEY = 'vermilion.settings';
const BEST_KEY = 'vermilion.best';

/** Storage can be unavailable (private mode, sandboxed frames); never fail on it. */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the value simply won't persist.
  }
}

export function loadSettings(): Settings {
  const defaults: Settings = {
    sensitivity: 1,
    fov: 70,
    reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    volume: 0.8,
    music: true,
  };
  try {
    const saved = JSON.parse(read(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    const number = (value: unknown, fallback: number, min: number, max: number) =>
      typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
    return {
      sensitivity: number(saved.sensitivity, defaults.sensitivity, 0.2, 3),
      fov: number(saved.fov, defaults.fov, 58, 92),
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : defaults.reducedMotion,
      volume: number(saved.volume, defaults.volume, 0, 1),
      music: typeof saved.music === 'boolean' ? saved.music : defaults.music,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadBest(): number | null {
  const value = Number(read(BEST_KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export class RunClock {
  time = 0;
  running = false;
  falls = 0;
  /** Clock reading at the end of each section, by section index. */
  splits: number[] = [];
  best = loadBest();

  reset(): void {
    this.time = 0;
    this.running = false;
    this.falls = 0;
    this.splits = [];
  }

  tick(dt: number): void {
    if (this.running) this.time += dt;
  }

  /** Stop the clock; returns true when this is a new best time. */
  finish(): boolean {
    this.running = false;
    if (this.best !== null && this.time >= this.best) return false;
    this.best = this.time;
    write(BEST_KEY, String(this.time));
    return true;
  }
}

export function formatTime(seconds: number): string {
  const centis = Math.round(seconds * 100);
  const minutes = Math.floor(centis / 6000);
  const rest = centis % 6000;
  return `${String(minutes).padStart(2, '0')}:${String(Math.floor(rest / 100)).padStart(2, '0')}.${String(rest % 100).padStart(2, '0')}`;
}
