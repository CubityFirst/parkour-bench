/** Run state, settings and saved times. No rendering and no DOM beyond localStorage. */

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2 to 3. */
  sensitivity: number;
  /** Turns off head bob, camera roll, landing dips and speed FOV. */
  reducedMotion: boolean;
  /** Base horizontal-ish field of view in vertical degrees. */
  fov: number;
  /** Master volume, 0 to 1. */
  volume: number;
}

export interface RunResult {
  time: number;
  best: number;
  isNewBest: boolean;
  /** The record before this run, if there was one. */
  previous: number | null;
  /** Times respawned during this run. */
  falls: number;
  /** Run time at each checkpoint reached, in order. */
  splits: { name: string; time: number }[];
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
  fov: 78,
  volume: 0.7,
};

const SETTINGS_KEY = 'vermilion-line.settings';
const BEST_KEY = 'vermilion-line.best';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage can be blocked; the game still works
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore: nothing to do if storage is unavailable
  }
}

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;

export function loadSettings(): Settings {
  let stored: Partial<Settings> = {};
  try {
    stored = JSON.parse(read(SETTINGS_KEY) ?? '{}') ?? {};
  } catch {
    stored = {};
  }
  const prefersReduced =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    sensitivity: clamp(stored.sensitivity, 0.2, 3, DEFAULT_SETTINGS.sensitivity),
    reducedMotion: typeof stored.reducedMotion === 'boolean' ? stored.reducedMotion : prefersReduced,
    fov: clamp(stored.fov, 65, 100, DEFAULT_SETTINGS.fov),
    volume: clamp(stored.volume, 0, 1, DEFAULT_SETTINGS.volume),
  };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadBestTime(): number | null {
  const value = Number(read(BEST_KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Stores the time if it beats the record and reports the result. */
export function recordTime(time: number): { best: number; isNewBest: boolean; previous: number | null } {
  const previous = loadBestTime();
  if (previous === null || time < previous) {
    write(BEST_KEY, String(time));
    return { best: time, isNewBest: true, previous };
  }
  return { best: previous, isNewBest: false, previous };
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds * 100));
  const minutes = Math.floor(total / 6000);
  const secs = Math.floor((total % 6000) / 100);
  const hundredths = total % 100;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
