import { clamp } from '../util/math';

export type QualitySetting = 'auto' | 'high' | 'medium' | 'low';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2 - 3. */
  sensitivity: number;
  /** Turns off head bob, roll, tilt and speed blur, and softens everything else. */
  reducedMotion: boolean;
  /** Horizontal-ish field of view in degrees at rest (vertical FOV is derived from it). */
  fov: number;
  /** Master volume 0 - 1. */
  volume: number;
  quality: QualitySetting;
  invertY: boolean;
  fullscreen: boolean;
}

const KEY = 'white-noon.settings';

const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
  fov: 100,
  volume: 0.7,
  quality: 'auto',
  invertY: false,
  fullscreen: false,
};

/** localStorage can be missing or blocked; the game then simply forgets between visits. */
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
    // Not fatal.
  }
}

function systemPrefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export function loadSettings(): Settings {
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    reducedMotion: systemPrefersReducedMotion(),
  };
  let stored: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const parsed: unknown = JSON.parse(readStorage(KEY) ?? '{}');
    if (parsed && typeof parsed === 'object') stored = parsed;
  } catch {
    // Damaged entry: use the defaults.
  }
  const number = (value: unknown, min: number, max: number, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
  const flag = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);
  settings.sensitivity = number(stored.sensitivity, 0.2, 3, settings.sensitivity);
  settings.fov = number(stored.fov, 80, 120, settings.fov);
  settings.volume = number(stored.volume, 0, 1, settings.volume);
  settings.reducedMotion = flag(stored.reducedMotion, settings.reducedMotion);
  settings.invertY = flag(stored.invertY, settings.invertY);
  settings.fullscreen = flag(stored.fullscreen, settings.fullscreen);
  if (stored.quality === 'high' || stored.quality === 'medium' || stored.quality === 'low') {
    settings.quality = stored.quality;
  }
  return settings;
}

export function saveSettings(settings: Settings): void {
  const stored: Partial<Settings> = { ...settings };
  // Only a choice that differs from the system is remembered; otherwise the game keeps following it.
  if (settings.reducedMotion === systemPrefersReducedMotion()) delete stored.reducedMotion;
  writeStorage(KEY, JSON.stringify(stored));
}
