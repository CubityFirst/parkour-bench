/**
 * Persistent settings, best-time storage and the high-level game mode.
 * Everything that survives a page reload lives here (localStorage).
 */

export type CameraMotion = 'full' | 'reduced';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.1 .. 3.0 (1.0 = default). */
  sensitivity: number;
  /** 'reduced' scales down head bob, roll, FOV kick and landing shake. */
  cameraMotion: CameraMotion;
  /** Base horizontal-ish field of view in degrees (vertical FOV used by three.js). */
  fov: number;
  /** Master volume 0..1. */
  volume: number;
  /** Request fullscreen + keyboard lock on start (stops Ctrl+W closing the tab while sliding). */
  fullscreen: boolean;
  /** Invert vertical mouse look. */
  invertY: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1.0,
  cameraMotion: 'full',
  fov: 78,
  volume: 0.7,
  fullscreen: true,
  invertY: false,
};

const SETTINGS_KEY = 'skyline-flow.settings.v1';
const BEST_KEY = 'skyline-flow.best.v1';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const s = { ...DEFAULT_SETTINGS, ...parsed };
    s.sensitivity = clampNum(s.sensitivity, 0.1, 3, DEFAULT_SETTINGS.sensitivity);
    s.fov = clampNum(s.fov, 60, 100, DEFAULT_SETTINGS.fov);
    s.volume = clampNum(s.volume, 0, 1, DEFAULT_SETTINGS.volume);
    if (s.cameraMotion !== 'full' && s.cameraMotion !== 'reduced') s.cameraMotion = 'full';
    s.fullscreen = !!s.fullscreen;
    s.invertY = !!s.invertY;
    return s;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable (private mode) — settings just won't persist */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** Stores the time if it beats the previous best. Returns true when it is a new record. */
export function submitTime(ms: number): boolean {
  const best = loadBestTime();
  if (best === null || ms < best) {
    try {
      localStorage.setItem(BEST_KEY, String(Math.round(ms)));
    } catch {
      /* ignore */
    }
    return true;
  }
  return false;
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.min(max, Math.max(min, n));
}

/** Formats milliseconds as m:ss.cc */
export function formatTime(ms: number): string {
  const total = Math.max(0, ms) / 1000;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const cs = Math.floor((total * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export enum GameMode {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}
