/**
 * Player-facing settings, persisted in localStorage.
 * Shared by the game core, the menu UI and the renderer.
 */

export type CameraMotion = 'full' | 'reduced';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface Settings {
  /** Mouse sensitivity multiplier (0.1 – 3.0). 1.0 = 0.0022 rad per pixel. */
  sensitivity: number;
  invertY: boolean;
  /** Base vertical field of view in degrees (70 – 100). Speed widens it slightly. */
  fov: number;
  /** 'reduced' scales down head bob, roll, landing dips and FOV kick. */
  cameraMotion: CameraMotion;
  /** Master volume 0 – 1. */
  volume: number;
  /**
   * Renderer quality preset (shadow resolution and softness, pixel ratio, city density).
   * Until the settings are first saved, it follows the GPU (defaultQualityForGpu).
   */
  quality: GraphicsQuality;
  /**
   * Optional subtle bloom on the sun and bright glints. Off by default: it costs an extra
   * HDR post-processing chain, and it is paused automatically when frames run slow.
   */
  bloom: boolean;
  /** Show contextual control hints during the run. */
  showHints: boolean;
  /**
   * Enter fullscreen when a run starts and lock the keyboard (Chrome/Edge) so
   * browser shortcuts such as Ctrl+W cannot interrupt a slide.
   */
  fullscreen: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  sensitivity: 1,
  invertY: false,
  fov: 82,
  cameraMotion: 'full',
  volume: 0.7,
  quality: 'high',
  bloom: false,
  showHints: true,
  fullscreen: false,
});

const SETTINGS_KEY = 'rooftop-flow.settings.v1';

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Integrated, mobile and software renderers, by the WebGL renderer string. They start on
 * 'medium': 'high' (4096 shadow map, 1.5x pixel ratio) is sized for discrete GPUs.
 */
const MODEST_GPU = /intel|mali|adreno|powervr|swiftshader|llvmpipe|microsoft basic render/i;

/** Default quality preset for a GPU, from its WebGL renderer string ('' when unknown). */
export function defaultQualityForGpu(rendererName: string): GraphicsQuality {
  return MODEST_GPU.test(rendererName) ? 'medium' : 'high';
}

/**
 * Validates and clamps every field so corrupt storage can never break the game. Missing or
 * invalid fields take their value from `defaults`.
 */
export function sanitizeSettings(
  raw: Partial<Settings> | null | undefined,
  defaults: Readonly<Settings> = DEFAULT_SETTINGS,
): Settings {
  const s: Settings = { ...defaults };
  if (!raw || typeof raw !== 'object') return s;
  if (typeof raw.sensitivity === 'number' && Number.isFinite(raw.sensitivity)) {
    s.sensitivity = clamp(raw.sensitivity, 0.1, 3);
  }
  if (typeof raw.invertY === 'boolean') s.invertY = raw.invertY;
  if (typeof raw.fov === 'number' && Number.isFinite(raw.fov)) s.fov = clamp(Math.round(raw.fov), 70, 100);
  if (raw.cameraMotion === 'full' || raw.cameraMotion === 'reduced') s.cameraMotion = raw.cameraMotion;
  if (typeof raw.volume === 'number' && Number.isFinite(raw.volume)) s.volume = clamp(raw.volume, 0, 1);
  if (raw.quality === 'low' || raw.quality === 'medium' || raw.quality === 'high') s.quality = raw.quality;
  if (typeof raw.bloom === 'boolean') s.bloom = raw.bloom;
  if (typeof raw.showHints === 'boolean') s.showHints = raw.showHints;
  if (typeof raw.fullscreen === 'boolean') s.fullscreen = raw.fullscreen;
  return s;
}

/** Stored settings; `defaults` fills in whatever was never saved (all of it on a first run). */
export function loadSettings(defaults: Readonly<Settings> = DEFAULT_SETTINGS): Settings {
  const store = safeStorage();
  if (!store) return { ...defaults };
  try {
    const text = store.getItem(SETTINGS_KEY);
    return sanitizeSettings(text ? (JSON.parse(text) as Partial<Settings>) : null, defaults);
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings: Settings): void {
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    /* storage full or blocked: settings simply won't persist */
  }
}

/** 1.0 for full camera motion, a gentler factor for 'reduced'. */
export function cameraMotionScale(settings: Settings): number {
  return settings.cameraMotion === 'reduced' ? 0.35 : 1;
}
