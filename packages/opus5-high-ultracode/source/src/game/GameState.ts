import { MOUSE_SENSITIVITY_DEFAULT } from '../core/Constants.ts';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Radians of yaw per pixel of mouse movement. */
  sensitivity: number;
  /** When true, head bob / roll / landing kick are strongly reduced. */
  reduceMotion: boolean;
  /** Master audio toggle. */
  audioEnabled: boolean;
  /** Soft shadows + bloom-ish extras. */
  highQuality: boolean;
}

const SETTINGS_KEY = 'rooftopflow.settings.v1';
const BEST_KEY = 'rooftopflow.best.v1';

export function defaultSettings(): Settings {
  return {
    sensitivity: MOUSE_SENSITIVITY_DEFAULT,
    reduceMotion: false,
    audioEnabled: true,
    highQuality: true,
  };
}

export function loadSettings(): Settings {
  const base = defaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    if (typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)) {
      base.sensitivity = Math.min(0.012, Math.max(0.0004, parsed.sensitivity));
    }
    if (typeof parsed.reduceMotion === 'boolean') base.reduceMotion = parsed.reduceMotion;
    if (typeof parsed.audioEnabled === 'boolean') base.audioEnabled = parsed.audioEnabled;
    if (typeof parsed.highQuality === 'boolean') base.highQuality = parsed.highQuality;
  } catch {
    /* corrupt or unavailable storage - fall back to defaults */
  }
  return base;
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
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

export function saveBestTime(t: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(t));
  } catch {
    /* ignore */
  }
}

/** One-frame events produced by the player, consumed by audio / HUD / camera. */
export interface PlayerEvents {
  jumped: boolean;
  landed: boolean;
  /** Downward speed at the moment of landing, m/s. */
  landingSpeed: number;
  slideStart: boolean;
  slideEnd: boolean;
  wallRunStart: boolean;
  wallRunEnd: boolean;
  wallJump: boolean;
  vaultStart: boolean;
  mantleStart: boolean;
  footstep: boolean;
  bonk: boolean;
}

export function emptyEvents(): PlayerEvents {
  return {
    jumped: false,
    landed: false,
    landingSpeed: 0,
    slideStart: false,
    slideEnd: false,
    wallRunStart: false,
    wallRunEnd: false,
    wallJump: false,
    vaultStart: false,
    mantleStart: false,
    footstep: false,
    bonk: false,
  };
}

/**
 * ORs `src` into `dst`, keeping the strongest landing.
 *
 * The player clears its event flags at the start of every fixed step, but the
 * consumers (audio, HUD, view model) only run once per rendered frame. At
 * 60 fps with a 120 Hz simulation that is two steps per frame, so without this
 * latch roughly half of all footsteps, jumps and landings would be silently
 * dropped - and more than that on a slower machine.
 */
export function mergeEvents(dst: PlayerEvents, src: PlayerEvents): void {
  dst.jumped = dst.jumped || src.jumped;
  dst.landed = dst.landed || src.landed;
  if (src.landingSpeed > dst.landingSpeed) dst.landingSpeed = src.landingSpeed;
  dst.slideStart = dst.slideStart || src.slideStart;
  dst.slideEnd = dst.slideEnd || src.slideEnd;
  dst.wallRunStart = dst.wallRunStart || src.wallRunStart;
  dst.wallRunEnd = dst.wallRunEnd || src.wallRunEnd;
  dst.wallJump = dst.wallJump || src.wallJump;
  dst.vaultStart = dst.vaultStart || src.vaultStart;
  dst.mantleStart = dst.mantleStart || src.mantleStart;
  dst.footstep = dst.footstep || src.footstep;
  dst.bonk = dst.bonk || src.bonk;
}

/** Copies every field of `src` onto `dst`. */
export function copyEvents(dst: PlayerEvents, src: PlayerEvents): void {
  dst.jumped = src.jumped;
  dst.landed = src.landed;
  dst.landingSpeed = src.landingSpeed;
  dst.slideStart = src.slideStart;
  dst.slideEnd = src.slideEnd;
  dst.wallRunStart = src.wallRunStart;
  dst.wallRunEnd = src.wallRunEnd;
  dst.wallJump = src.wallJump;
  dst.vaultStart = src.vaultStart;
  dst.mantleStart = src.mantleStart;
  dst.footstep = src.footstep;
  dst.bonk = src.bonk;
}

export function clearEvents(e: PlayerEvents): void {
  e.jumped = false;
  e.landed = false;
  e.landingSpeed = 0;
  e.slideStart = false;
  e.slideEnd = false;
  e.wallRunStart = false;
  e.wallRunEnd = false;
  e.wallJump = false;
  e.vaultStart = false;
  e.mantleStart = false;
  e.footstep = false;
  e.bonk = false;
}
