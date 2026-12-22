/** Player preferences, kept in localStorage. */

export type QualitySetting = 'auto' | 'low' | 'medium' | 'high';

export interface Settings {
  /** Mouse sensitivity multiplier (1 = default). */
  sensitivity: number;
  invertY: boolean;
  /** Tones down head bob, roll, landing shake, speed FOV and speed streaks. */
  reduceMotion: boolean;
  /** Horizontal field of view in degrees for a 16:9 view. */
  fov: number;
  /** Master volume 0..1. */
  volume: number;
  quality: QualitySetting;
  /** Go fullscreen while running (also keeps browser shortcuts out of the way). */
  fullscreen: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  invertY: false,
  reduceMotion: false,
  fov: 100,
  volume: 0.7,
  quality: 'auto',
  fullscreen: true,
};

export const SENSITIVITY_MIN = 0.2;
export const SENSITIVITY_MAX = 3;
export const FOV_MIN = 80;
export const FOV_MAX = 115;

const KEY = 'parapet.settings';

function num(v: unknown, fallback: number, lo: number, hi: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

/** Safe wrappers: storage can be unavailable (private mode, sandboxed frames). */
export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the game simply forgets the value when it is closed.
  }
}

export function loadSettings(): Settings {
  const d = DEFAULT_SETTINGS;
  let raw: Record<string, unknown> = {};
  try {
    const text = readStorage(KEY);
    if (text) {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === 'object') raw = parsed as Record<string, unknown>;
    }
  } catch {
    raw = {};
  }
  const quality = raw.quality;
  return {
    sensitivity: num(raw.sensitivity, d.sensitivity, SENSITIVITY_MIN, SENSITIVITY_MAX),
    invertY: bool(raw.invertY, d.invertY),
    reduceMotion: bool(raw.reduceMotion, d.reduceMotion),
    fov: num(raw.fov, d.fov, FOV_MIN, FOV_MAX),
    volume: num(raw.volume, d.volume, 0, 1),
    quality: quality === 'low' || quality === 'medium' || quality === 'high' || quality === 'auto' ? quality : d.quality,
    fullscreen: bool(raw.fullscreen, d.fullscreen),
  };
}

export function saveSettings(settings: Settings): void {
  writeStorage(KEY, JSON.stringify(settings));
}

/** Converts the 16:9 horizontal field of view of the settings to the camera's vertical one. */
export function verticalFov(horizontalDegrees: number): number {
  const h = (horizontalDegrees * Math.PI) / 180;
  return (2 * Math.atan(Math.tan(h / 2) * (9 / 16)) * 180) / Math.PI;
}
