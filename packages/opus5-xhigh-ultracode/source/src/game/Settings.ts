const KEY = 'rooftop-flow/settings/v1';

export interface GameSettings {
  /** Mouse look multiplier, 0.2 - 3.0. */
  sensitivity: number;
  /** Procedural camera motion, 0 - 1. */
  cameraMotion: number;
  /** Master volume, 0 - 1. */
  volume: number;
  /** Subtle bloom on bright surfaces. */
  bloom: boolean;
  /** Sprint without holding shift. */
  autoSprint: boolean;
  /** Base field of view in degrees. */
  fov: number;
  /** Show the speed readout on the HUD. */
  showSpeed: boolean;
  /** Invert vertical mouse look. */
  invertY: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1,
  cameraMotion: 1,
  volume: 0.7,
  bloom: true,
  autoSprint: false,
  fov: 76,
  showSpeed: true,
  invertY: false,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable - settings just will not persist */
  }
}

const BEST_KEY = 'rooftop-flow/best-time/v1';

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    /* ignore */
  }
}
