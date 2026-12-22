/**
 * Player-adjustable settings and the locally saved best time.
 * Persisted in localStorage; every access is guarded so the game still runs when
 * storage is unavailable (private windows, file:// pages, tests).
 */
export interface SettingsData {
  /** Mouse sensitivity multiplier, 0.2 .. 3.0 (1 = default). */
  sensitivity: number;
  /** Reduces head bob, camera roll, tilt and FOV changes. */
  reduceMotion: boolean;
  /** Master volume 0 .. 1. */
  volume: number;
  /** Try to enter fullscreen (and lock the keyboard where supported) while playing. */
  fullscreen: boolean;
}

export const DEFAULT_SETTINGS: SettingsData = {
  sensitivity: 1,
  reduceMotion: false,
  volume: 0.7,
  fullscreen: true,
};

export const SENSITIVITY_MIN = 0.2;
export const SENSITIVITY_MAX = 3;

const SETTINGS_KEY = 'updraft.settings.v1';
const BEST_TIME_KEY = 'updraft.bestTime.v1';

type Listener = (settings: Readonly<SettingsData>) => void;

function readStorage(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    /* storage unavailable: settings simply do not persist */
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** A stored number is only trusted when it really is one: `null` or "fast" must not turn into 0. */
function numberOr(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** A stored best time, or null when the text is not a usable time. */
function parseBestTime(raw: string | null): number | null {
  // An empty string would read as 0, and nobody finishes in no time at all.
  if (raw === null || raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export class Settings {
  private data: SettingsData = { ...DEFAULT_SETTINGS };
  /** Best time known to this session. Kept here too, so records still work when storage does not. */
  private bestTime: number | null = null;
  private readonly listeners = new Set<Listener>();

  constructor() {
    const raw = readStorage(SETTINGS_KEY);
    if (raw) {
      try {
        this.data = Settings.sanitize(JSON.parse(raw));
      } catch {
        this.data = { ...DEFAULT_SETTINGS };
      }
    }
  }

  /** Builds valid settings from anything: every field that is missing or of the wrong type gets its default. */
  private static sanitize(stored: unknown): SettingsData {
    const data: Partial<Record<keyof SettingsData, unknown>> =
      typeof stored === 'object' && stored !== null ? stored : {};
    return {
      sensitivity: numberOr(data.sensitivity, DEFAULT_SETTINGS.sensitivity, SENSITIVITY_MIN, SENSITIVITY_MAX),
      reduceMotion: booleanOr(data.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
      volume: numberOr(data.volume, DEFAULT_SETTINGS.volume, 0, 1),
      fullscreen: booleanOr(data.fullscreen, DEFAULT_SETTINGS.fullscreen),
    };
  }

  get values(): Readonly<SettingsData> {
    return this.data;
  }

  /** Updates one or more settings, saves them and notifies listeners. */
  set(patch: Partial<SettingsData>): void {
    this.data = Settings.sanitize({ ...this.data, ...patch });
    writeStorage(SETTINGS_KEY, JSON.stringify(this.data));
    for (const listener of this.listeners) listener(this.data);
  }

  /** Subscribes to changes. Returns an unsubscribe function. */
  onChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Best completion time in seconds, or null when the level has not been finished yet. */
  getBestTime(): number | null {
    // Storage is read every time (another tab may have set a faster time) and the faster of
    // the two counts: without storage the session's own best is all there is.
    const stored = parseBestTime(readStorage(BEST_TIME_KEY));
    if (stored !== null && (this.bestTime === null || stored < this.bestTime)) this.bestTime = stored;
    return this.bestTime;
  }

  /** Records a finished run. Returns true when it is a new best time. */
  submitTime(seconds: number): boolean {
    const best = this.getBestTime();
    if (best === null || seconds < best) {
      this.bestTime = seconds;
      writeStorage(BEST_TIME_KEY, String(seconds));
      return true;
    }
    return false;
  }
}

/** Formats seconds as m:ss.cc (e.g. 1:07.42). */
export function formatTime(seconds: number): string {
  // Work in whole hundredths (with a tiny epsilon) so exact values such as 83.47 never print one low.
  const totalHundredths = Math.floor(Math.max(0, seconds) * 100 + 1e-6);
  const minutes = Math.floor(totalHundredths / 6000);
  const whole = Math.floor((totalHundredths - minutes * 6000) / 100);
  const hundredths = totalHundredths % 100;
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
