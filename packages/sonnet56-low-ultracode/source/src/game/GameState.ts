/** Run bookkeeping: phase, timer and persisted best time / settings. */
export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings { sensitivity: number; reducedMotion: boolean; volume: number; }

const SETTINGS_KEY = 'vermilion.settings';
const BEST_KEY = 'vermilion.best';

const store = {
  get(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, v: string): void { try { localStorage.setItem(key, v); } catch { /* private mode */ } },
};

export function loadSettings(): Settings {
  const d: Settings = { sensitivity: 1, reducedMotion: false, volume: 0.7 };
  try {
    const raw = JSON.parse(store.get(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    if (typeof raw.sensitivity === 'number' && raw.sensitivity > 0) d.sensitivity = raw.sensitivity;
    if (typeof raw.reducedMotion === 'boolean') d.reducedMotion = raw.reducedMotion;
    if (typeof raw.volume === 'number') d.volume = raw.volume;
  } catch { /* corrupted storage: keep defaults */ }
  return d;
}

export const saveSettings = (s: Settings): void => store.set(SETTINGS_KEY, JSON.stringify(s));

export function loadBest(): number | null {
  const v = Number(store.get(BEST_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export const saveBest = (seconds: number): void => store.set(BEST_KEY, String(seconds));

export function formatTime(seconds: number): string {
  const cs = Math.round(seconds * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor(cs / 100) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
}
