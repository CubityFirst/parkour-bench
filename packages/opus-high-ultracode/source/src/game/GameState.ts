/**
 * Game-wide state helpers: the high-level state enum, persisted settings,
 * best-time storage and time formatting. Pure data, no rendering.
 */

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export type CameraMotion = 'full' | 'reduced';

export interface Settings {
  /** Mouse sensitivity multiplier (0.2 – 3.0, default 1). */
  sensitivity: number;
  /** Camera motion: 'reduced' scales head bob, roll, FOV kick and shakes down. */
  cameraMotion: CameraMotion;
  /** Master volume 0 – 1. */
  volume: number;
  /** Subtle bloom post effect (costs some GPU time). */
  bloom: boolean;
  /** Base field of view in degrees (70 – 100). */
  fov: number;
  /** Request fullscreen + keyboard lock on start (lets Ctrl be used safely for sliding). */
  fullscreen: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  cameraMotion: 'full',
  volume: 0.7,
  bloom: true,
  fov: 80,
  fullscreen: false,
};

const SETTINGS_KEY = 'rooftop-flow.settings.v1';
const BEST_KEY = 'rooftop-flow.best.v1';

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const s: Settings = { ...DEFAULT_SETTINGS, ...parsed };
    s.sensitivity = clamp(Number(s.sensitivity) || 1, 0.2, 3);
    s.volume = clamp(Number(s.volume), 0, 1);
    if (Number.isNaN(s.volume)) s.volume = DEFAULT_SETTINGS.volume;
    s.fov = clamp(Number(s.fov) || 80, 70, 100);
    s.cameraMotion = s.cameraMotion === 'reduced' ? 'reduced' : 'full';
    s.bloom = !!s.bloom;
    s.fullscreen = !!s.fullscreen;
    return s;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable (private mode) – settings stay in memory */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw == null) return null;
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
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

/** Formats seconds as m:ss.cc (e.g. 1:05.32). */
export function formatTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  const whole = Math.floor(rest);
  const cents = Math.floor((rest - whole) * 100);
  return `${m}:${String(whole).padStart(2, '0')}.${String(cents).padStart(2, '0')}`;
}
