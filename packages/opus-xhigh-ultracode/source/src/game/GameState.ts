import { DEFAULT_SETTINGS, type FinishResult, type Settings } from './types';

/** Run phases. */
export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const SETTINGS_KEY = 'redline.settings.v1';
const BEST_KEY = 'redline.bestTime.v1';

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (privacy mode); the game still works without persistence.
  }
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Validates persisted settings so a corrupted entry can never break the game. */
export function sanitizeSettings(raw: Partial<Settings> | null | undefined): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  return {
    sensitivity: clamp(Number(s.sensitivity) || DEFAULT_SETTINGS.sensitivity, 0.1, 3),
    cameraMotion: s.cameraMotion === 'reduced' ? 'reduced' : 'full',
    invertY: s.invertY === true,
    fov: clamp(Number(s.fov) || DEFAULT_SETTINGS.fov, 70, 100),
    quality: s.quality === 'performance' ? 'performance' : 'high',
    volume: clamp(Number.isFinite(Number(s.volume)) ? Number(s.volume) : DEFAULT_SETTINGS.volume, 0, 1),
  };
}

/**
 * Run state: phase, timer, falls, settings and the locally saved best time.
 * The timer advances in fixed simulation steps, so it is frame-rate independent.
 */
export class GameState {
  phase: Phase = 'menu';
  /** Seconds since the run timer started. */
  runTime = 0;
  /** The timer starts on the first movement after spawning at the start line. */
  timerRunning = false;
  falls = 0;
  checkpoint = 0;
  section = 0;
  settings: Settings;
  bestTime: number | null;

  constructor() {
    let parsed: Partial<Settings> | null = null;
    try {
      const raw = storageGet(SETTINGS_KEY);
      parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : null;
    } catch {
      parsed = null;
    }
    this.settings = sanitizeSettings(parsed);
    const best = Number(storageGet(BEST_KEY));
    this.bestTime = Number.isFinite(best) && best > 0 ? best : null;
  }

  setSettings(settings: Settings): void {
    this.settings = sanitizeSettings(settings);
    storageSet(SETTINGS_KEY, JSON.stringify(this.settings));
  }

  resetRun(): void {
    this.runTime = 0;
    this.timerRunning = false;
    this.falls = 0;
    this.checkpoint = 0;
    this.section = 0;
  }

  /** Records a finished run and returns the result for the finish screen. */
  finishRun(): FinishResult {
    const time = this.runTime;
    const previousBest = this.bestTime;
    const newBest = previousBest === null || time < previousBest;
    if (newBest) {
      this.bestTime = time;
      storageSet(BEST_KEY, time.toFixed(3));
    }
    this.timerRunning = false;
    return { time, best: this.bestTime, newBest, falls: this.falls, previousBest };
  }
}
