/**
 * Player-facing settings and the best run time, persisted in localStorage under the
 * "rooftop-flow." prefix. Every storage access is guarded: in private mode, sandboxed
 * iframes or with storage disabled the game simply keeps the values in memory.
 */

export interface GameSettings {
  /** Look-speed multiplier. 1 = default feel. Range SETTINGS_LIMITS.mouseSensitivity. */
  mouseSensitivity: number;
  /** True = "Reduced" camera motion (no bob / roll / FOV kick, softer landing). */
  reduceMotion: boolean;
  /** Master volume, 0..1. */
  volume: number;
}

export const STORAGE_PREFIX = 'rooftop-flow.';

export const SETTINGS_LIMITS = {
  mouseSensitivity: { min: 0.2, max: 3, step: 0.05 },
  volume: { min: 0, max: 1, step: 0.01 },
} as const;

export const DEFAULT_SETTINGS: Readonly<GameSettings> = Object.freeze({
  mouseSensitivity: 1,
  reduceMotion: false,
  volume: 0.7,
});

const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;
const BEST_TIME_KEY = `${STORAGE_PREFIX}bestTime`;

export type SettingsListener = (settings: GameSettings) => void;

export interface TimeSubmission {
  /** The best time after this submission, seconds. */
  best: number;
  /** True when the submitted time beat (or set) the stored best. */
  isNewBest: boolean;
  /** The best time before this submission, or null if there was none. */
  previousBest: number | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Coerces anything (old saves, hand-edited JSON, partial patches) into valid settings. */
export function sanitizeSettings(raw: unknown): GameSettings {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const sens = SETTINGS_LIMITS.mouseSensitivity;
  const vol = SETTINGS_LIMITS.volume;
  return {
    mouseSensitivity: clamp(
      finiteOr(source.mouseSensitivity, DEFAULT_SETTINGS.mouseSensitivity),
      sens.min,
      sens.max,
    ),
    reduceMotion:
      typeof source.reduceMotion === 'boolean' ? source.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
    volume: clamp(finiteOr(source.volume, DEFAULT_SETTINGS.volume), vol.min, vol.max),
  };
}

/** localStorage wrapper that never throws and falls back to an in-memory map. */
class SafeStorage {
  private readonly memory = new Map<string, string>();
  private readonly backend: Storage | null;

  constructor() {
    this.backend = SafeStorage.detect();
  }

  private static detect(): Storage | null {
    try {
      const storage = globalThis.localStorage;
      if (!storage) return null;
      const probe = `${STORAGE_PREFIX}probe`;
      storage.setItem(probe, '1');
      storage.removeItem(probe);
      return storage;
    } catch {
      return null;
    }
  }

  get persistent(): boolean {
    return this.backend !== null;
  }

  get(key: string): string | null {
    try {
      if (this.backend) {
        const value = this.backend.getItem(key);
        if (value !== null) return value;
      }
    } catch {
      /* fall through to memory */
    }
    return this.memory.get(key) ?? null;
  }

  set(key: string, value: string): void {
    this.memory.set(key, value);
    try {
      this.backend?.setItem(key, value);
    } catch {
      /* quota or access error: the in-memory copy still serves this session */
    }
  }

  remove(key: string): void {
    this.memory.delete(key);
    try {
      this.backend?.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

export class SettingsStore {
  private readonly storage = new SafeStorage();
  private readonly listeners = new Set<SettingsListener>();
  private settings: GameSettings;
  private bestTime: number | null;

  constructor() {
    this.settings = this.loadSettings();
    this.bestTime = this.loadBestTime();
  }

  /** False when localStorage is unavailable and values only live for this page load. */
  get isPersistent(): boolean {
    return this.storage.persistent;
  }

  /** A copy of the current settings. */
  get(): GameSettings {
    return { ...this.settings };
  }

  /** Applies a partial change, persists it and notifies listeners. Returns the new settings. */
  update(patch: Partial<GameSettings>): GameSettings {
    const next = sanitizeSettings({ ...this.settings, ...patch });
    const changed =
      next.mouseSensitivity !== this.settings.mouseSensitivity ||
      next.reduceMotion !== this.settings.reduceMotion ||
      next.volume !== this.settings.volume;
    this.settings = next;
    if (changed) {
      this.storage.set(SETTINGS_KEY, JSON.stringify(next));
      const snapshot = this.get();
      for (const listener of this.listeners) listener(snapshot);
    }
    return this.get();
  }

  /** Restores the defaults (best time is kept). */
  reset(): GameSettings {
    return this.update({ ...DEFAULT_SETTINGS });
  }

  /** Subscribes to changes. Returns an unsubscribe function. */
  onChange(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Best completion time in seconds, or null when no run has been finished yet. */
  getBestTime(): number | null {
    return this.bestTime;
  }

  /** Records a finished run and reports whether it is a new best. */
  submitTime(seconds: number): TimeSubmission {
    const previousBest = this.bestTime;
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return { best: previousBest ?? 0, isNewBest: false, previousBest };
    }
    const isNewBest = previousBest === null || seconds < previousBest;
    if (isNewBest) {
      this.bestTime = seconds;
      this.storage.set(BEST_TIME_KEY, seconds.toFixed(3));
    }
    return { best: this.bestTime ?? seconds, isNewBest, previousBest };
  }

  clearBestTime(): void {
    this.bestTime = null;
    this.storage.remove(BEST_TIME_KEY);
  }

  private loadSettings(): GameSettings {
    const raw = this.storage.get(SETTINGS_KEY);
    if (raw === null) return { ...DEFAULT_SETTINGS };
    try {
      return sanitizeSettings(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private loadBestTime(): number | null {
    const raw = this.storage.get(BEST_TIME_KEY);
    if (raw === null) return null;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  }
}

/**
 * Formats seconds as mm:ss.cc (centiseconds, truncated so the clock never shows a time
 * that has not been reached yet). Invalid input renders as "--:--.--".
 */
export function formatTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--.--';
  }
  // The small epsilon keeps values such as 1.15 (stored as 1.1499999) from dropping a centisecond.
  const totalCentis = Math.floor(seconds * 100 + 1e-6);
  const centis = totalCentis % 100;
  const totalSeconds = Math.floor(totalCentis / 100);
  const secs = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(minutes)}:${pad(secs)}.${pad(centis)}`;
}
