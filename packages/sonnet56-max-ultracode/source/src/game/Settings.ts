/** Player preferences and the best time, persisted in localStorage. */

export type CameraMotion = 'full' | 'reduced';
export type EffectsQuality = 'high' | 'low';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2..3 (1 = default). */
  sensitivity: number;
  /** "reduced" removes head bob, camera roll, FOV kick and softens landing motion. */
  cameraMotion: CameraMotion;
  /** 0..1 */
  masterVolume: number;
  /** 0..1, soundtrack only. */
  musicVolume: number;
  /** "low" turns off post processing and reduces shadow and pixel resolution. */
  effects: EffectsQuality;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  cameraMotion: 'full',
  masterVolume: 0.8,
  musicVolume: 0.5,
  effects: 'high',
};

const SETTINGS_KEY = 'vermilion-line.settings';
const BEST_KEY = 'vermilion-line.best';

const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing or blocked storage: the game still works, it just forgets.
  }
};

const unit = (value: unknown, fallback: number, min = 0, max = 1): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function loadSettings(): Settings {
  let stored: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const parsed: unknown = JSON.parse(read(SETTINGS_KEY) ?? '{}');
    // "null" parses without complaint, and there is nothing to read from it.
    if (typeof parsed === 'object' && parsed !== null) stored = parsed;
  } catch {
    // Unreadable: keep the defaults.
  }
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const motion = stored.cameraMotion;
  return {
    sensitivity: unit(stored.sensitivity, DEFAULT_SETTINGS.sensitivity, 0.2, 3),
    cameraMotion: motion === 'full' || motion === 'reduced' ? motion : prefersReduced ? 'reduced' : 'full',
    masterVolume: unit(stored.masterVolume, DEFAULT_SETTINGS.masterVolume),
    musicVolume: unit(stored.musicVolume, DEFAULT_SETTINGS.musicVolume),
    effects: stored.effects === 'low' ? 'low' : 'high',
  };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadBestTime(): number | null {
  const value = Number(read(BEST_KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function saveBestTime(seconds: number): void {
  write(BEST_KEY, String(seconds));
}

/** mm:ss.cc */
export function formatTime(seconds: number): string {
  const centiseconds = Math.max(0, Math.floor(seconds * 100));
  const minutes = Math.floor(centiseconds / 6000);
  const rest = (centiseconds % 6000) / 100;
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(2).padStart(5, '0')}`;
}
