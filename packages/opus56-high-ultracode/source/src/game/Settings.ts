export interface Settings {
  /** Mouse sensitivity multiplier, 0.2..3. */
  sensitivity: number;
  invertY: boolean;
  /** 'full' or 'reduced': reduced removes bob, tilt, FOV kick and speed blur. */
  cameraMotion: 'full' | 'reduced';
  /** Vertical field of view at rest, degrees, 55..90. */
  fov: number;
  /** Master volume, 0..1. */
  volume: number;
  /** Sprint without holding Shift (Shift then walks). */
  autoSprint: boolean;
  /** Full screen also stops the browser from acting on Ctrl+W mid-slide. */
  fullscreen: boolean;
  quality: 'auto' | 'high' | 'low';
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  sensitivity: 1,
  invertY: false,
  cameraMotion: 'full',
  fov: 72,
  volume: 0.7,
  autoSprint: false,
  fullscreen: true,
  quality: 'auto',
};

const STORAGE_KEY = 'parapet.settings.v1';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function loadSettings(): Settings {
  const settings: Settings = { ...DEFAULT_SETTINGS };
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (stored && typeof stored === 'object') {
      for (const key of Object.keys(settings) as (keyof Settings)[]) {
        const value = (stored as Record<string, unknown>)[key];
        if (typeof value === typeof settings[key]) Object.assign(settings, { [key]: value });
      }
    }
  } catch {
    // Blocked or corrupt storage: play with the defaults.
  }
  settings.sensitivity = clamp(settings.sensitivity, 0.2, 3);
  settings.fov = clamp(settings.fov, 55, 90);
  settings.volume = clamp(settings.volume, 0, 1);
  if (settings.cameraMotion !== 'reduced') settings.cameraMotion = 'full';
  if (settings.quality !== 'high' && settings.quality !== 'low') settings.quality = 'auto';
  return settings;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private mode: the settings simply last for this visit.
  }
}
