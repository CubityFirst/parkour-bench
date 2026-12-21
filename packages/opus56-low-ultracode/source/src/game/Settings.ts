export interface SettingsData {
  sensitivity: number;
  reduceMotion: boolean;
  effects: boolean;
  fullscreen: boolean;
  volume: number;
}

const KEY = 'whiteline.settings';
const DEFAULTS: SettingsData = { sensitivity: 1, reduceMotion: false, effects: true, fullscreen: true, volume: 0.7 };

/** localStorage can be blocked (private windows, embeds); never let it break the game. */
export function readStore(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
export function writeStore(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not persisted */ }
}

const clamp = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

export function loadSettings(): SettingsData {
  const s = (readStore(KEY) ?? {}) as Partial<SettingsData>;
  const prefersCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    sensitivity: clamp(s.sensitivity, 0.2, 3, DEFAULTS.sensitivity),
    reduceMotion: flag(s.reduceMotion, prefersCalm),
    effects: flag(s.effects, DEFAULTS.effects),
    fullscreen: flag(s.fullscreen, DEFAULTS.fullscreen),
    volume: clamp(s.volume, 0, 1, DEFAULTS.volume),
  };
}
export const saveSettings = (s: SettingsData): void => writeStore(KEY, s);
