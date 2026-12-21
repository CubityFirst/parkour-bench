export interface Settings {
  sensitivity: number;
  volume: number;
  reducedMotion: boolean;
  fullscreen: boolean;
}

export interface BestRun { time: number; splits: number[] }

const SETTINGS_KEY = 'parapet-fifteen-rooftops.settings';
const BEST_KEY = 'parapet-fifteen-rooftops.best.1';

/** Storage can be blocked or hold junk; the game must run regardless. */
function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* not persisted this session */ }
}

const range = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

export function loadSettings(): Settings {
  const s = (read(SETTINGS_KEY) ?? {}) as Partial<Settings>;
  return {
    sensitivity: range(s.sensitivity, 0.2, 3, 1),
    volume: range(s.volume, 0, 1, 0.7),
    reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : matchMedia('(prefers-reduced-motion: reduce)').matches,
    fullscreen: typeof s.fullscreen === 'boolean' ? s.fullscreen : true,
  };
}
export const saveSettings = (s: Settings): void => write(SETTINGS_KEY, s);

export function loadBest(): BestRun | null {
  const b = read(BEST_KEY) as Partial<BestRun> | null;
  if (!b || typeof b.time !== 'number' || !(b.time > 0) || !Array.isArray(b.splits)) return null;
  return { time: b.time, splits: b.splits.filter((n) => typeof n === 'number') };
}
export const saveBest = (b: BestRun): void => write(BEST_KEY, b);
