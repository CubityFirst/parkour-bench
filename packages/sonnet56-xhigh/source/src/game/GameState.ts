/** Screen state plus the few things worth remembering between visits. */

export type Screen = 'title' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse sensitivity multiplier. */
  sensitivity: number;
  reducedMotion: boolean;
  volume: number;
  highQuality: boolean;
}

const SETTINGS_KEY = 'vermilion-line.settings';
const BEST_KEY = 'vermilion-line.best';

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private windows may refuse storage; the game still works.
  }
}

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function loadSettings(): Settings {
  const saved = read<Partial<Settings>>(SETTINGS_KEY) ?? {};
  const prefersStill = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return {
    sensitivity: clamp(saved.sensitivity, 0.2, 3, 1),
    reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : prefersStill,
    volume: clamp(saved.volume, 0, 1, 0.7),
    highQuality: typeof saved.highQuality === 'boolean' ? saved.highQuality : true,
  };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}

export function loadBest(): number | null {
  const best = read<number>(BEST_KEY);
  return typeof best === 'number' && best > 0 ? best : null;
}

export function saveBest(time: number): void {
  write(BEST_KEY, time);
}

export function formatTime(seconds: number): string {
  const hundredths = Math.floor(seconds * 100 + 1e-6);
  const minutes = Math.floor(hundredths / 6000);
  const rest = ((hundredths % 6000) / 100).toFixed(2).padStart(5, '0');
  return `${minutes}:${rest}`;
}
