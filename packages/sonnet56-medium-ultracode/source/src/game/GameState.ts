/** Application phase and the few things persisted between visits. */
import type { Settings } from '../types';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const SETTINGS_KEY = 'vermilion.settings';
const BEST_KEY = 'vermilion.best';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked; the game still works.
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function loadSettings(): Settings {
  const defaults: Settings = {
    sensitivity: 1,
    reduceMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    volume: 0.7,
    // Keyboard lock (which keeps Ctrl+W from closing the tab) needs fullscreen.
    fullscreen: 'keyboard' in navigator,
  };
  try {
    const stored = JSON.parse(read(SETTINGS_KEY) ?? '{}') as Partial<Record<keyof Settings, unknown>> | null;
    // Take each field only if it is usable: a bad number here would break the camera.
    const num = (v: unknown, min: number, max: number, fallback: number) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
    const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
    return {
      sensitivity: num(stored?.sensitivity, 0.2, 3, defaults.sensitivity),
      reduceMotion: bool(stored?.reduceMotion, defaults.reduceMotion),
      volume: num(stored?.volume, 0, 1, defaults.volume),
      fullscreen: bool(stored?.fullscreen, defaults.fullscreen),
    };
  } catch {
    return defaults;
  }
}

export const saveSettings = (s: Settings): void => write(SETTINGS_KEY, JSON.stringify(s));

export function loadBest(): number | null {
  const v = Number(read(BEST_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export const saveBest = (time: number): void => write(BEST_KEY, String(time));
