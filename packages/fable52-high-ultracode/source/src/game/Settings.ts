import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../core/constants';
import type { Settings } from '../core/types';

/** Valid range of the mouse sensitivity multiplier (see `Settings.sensitivity`). */
export const SENSITIVITY_MIN = 0.2;
export const SENSITIVITY_MAX = 3;

type SettingsListener = (settings: Readonly<Settings>) => void;

// ---------------------------------------------------------------------------
// Safe localStorage access
// ---------------------------------------------------------------------------
// localStorage can be missing (Node tests), disabled (privacy modes throw a
// SecurityError as soon as the property is touched) or full. None of that may
// ever break the game, so every access goes through these two helpers.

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
    // Storage unavailable or full: the value simply lives in memory for this session.
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * Builds a fully valid Settings object from untrusted data (old saves, hand
 * edited storage, partial patches). Every field is checked on its own, so one
 * broken value never throws away the rest.
 */
function sanitizeSettings(raw: unknown, fallback: Readonly<Settings>): Settings {
  const source: Record<string, unknown> =
    typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const sensitivity = clampNumber(source.sensitivity, SENSITIVITY_MIN, SENSITIVITY_MAX, fallback.sensitivity);
  const volume = clampNumber(source.volume, 0, 1, fallback.volume);
  return {
    // Rounded so slider steps do not accumulate floating point noise in storage.
    sensitivity: Math.round(sensitivity * 100) / 100,
    reduceMotion: asBoolean(source.reduceMotion, fallback.reduceMotion),
    volume: Math.round(volume * 100) / 100,
    bloom: asBoolean(source.bloom, fallback.bloom),
  };
}

function settingsEqual(a: Readonly<Settings>, b: Readonly<Settings>): boolean {
  return (
    a.sensitivity === b.sensitivity &&
    a.reduceMotion === b.reduceMotion &&
    a.volume === b.volume &&
    a.bloom === b.bloom
  );
}

// ---------------------------------------------------------------------------
// Settings store
// ---------------------------------------------------------------------------

/**
 * The player's options, persisted in localStorage. The menu writes to it and
 * the camera / audio / renderer subscribe to it.
 */
export class SettingsStore {
  private current: Settings;
  private readonly listeners = new Set<SettingsListener>();

  constructor() {
    let stored: unknown = null;
    const text = readStorage(STORAGE_KEYS.settings);
    if (text !== null) {
      try {
        stored = JSON.parse(text);
      } catch {
        stored = null; // corrupt save: fall back to the defaults
      }
    }
    this.current = sanitizeSettings(stored, DEFAULT_SETTINGS);
  }

  /** The current settings. The returned object is replaced (never mutated) on change. */
  get(): Readonly<Settings> {
    return this.current;
  }

  /** Applies a partial change: clamps it, persists it and notifies subscribers (only when something changed). */
  set(patch: Partial<Settings>): void {
    const next = sanitizeSettings({ ...this.current, ...patch }, this.current);
    if (settingsEqual(next, this.current)) return;
    this.current = next;
    writeStorage(STORAGE_KEYS.settings, JSON.stringify(next));
    // Iterate over a copy so a listener may unsubscribe while being notified.
    for (const listener of [...this.listeners]) listener(next);
  }

  /** Registers a change listener (not called immediately). Returns the unsubscribe function. */
  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

// ---------------------------------------------------------------------------
// Best time
// ---------------------------------------------------------------------------

/** Best completed run in milliseconds, or null when the level has never been finished. */
export function loadBestTime(): number | null {
  const text = readStorage(STORAGE_KEYS.bestTime);
  if (text === null) return null;
  const ms = Number(text);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/**
 * Stores a completed run time. Only ever lowers the stored value, so it is
 * safe to call after every finished run without checking the old best first.
 */
export function saveBestTime(ms: number): void {
  if (!Number.isFinite(ms) || ms <= 0) return;
  const rounded = Math.round(ms);
  const existing = loadBestTime();
  if (existing !== null && existing <= rounded) return;
  writeStorage(STORAGE_KEYS.bestTime, String(rounded));
}
