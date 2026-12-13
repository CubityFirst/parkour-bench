/**
 * ROOFTOP FLOW - persisted user settings.
 *
 * Everything that comes back out of localStorage is treated as hostile: the blob
 * can be absent, truncated, hand-edited, or written by an older build with a
 * different field set. Each field is therefore parsed, range-checked and merged
 * over `defaultSettings()` individually - a corrupt value can only ever cost you
 * that one field, and can never produce a NaN sensitivity (which would silently
 * poison the camera yaw for the whole session).
 */

import { STORAGE_SETTINGS } from '../core/Constants.ts';
import { clamp } from '../core/MathUtils.ts';
import type { GameSettings } from '../core/Types.ts';

/** Matches the documented range of `GameSettings.sensitivity`. */
const SENSITIVITY_MIN = 0.25;
const SENSITIVITY_MAX = 3.0;

/** localStorage access throws outright in some privacy modes. */
function getStore(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/** A finite number inside [lo, hi], or `fallback` for anything else. */
function readNumber(value: unknown, fallback: number, lo: number, hi: number): number {
  let n: number;
  if (typeof value === 'number') {
    n = value;
  } else if (typeof value === 'string' && value.trim() !== '') {
    n = Number(value);
  } else {
    return fallback;
  }
  if (!Number.isFinite(n)) return fallback;
  return clamp(n, lo, hi);
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

export function defaultSettings(): GameSettings {
  return {
    sensitivity: 1.0,
    cameraMotion: 1.0,
    volume: 0.7,
    highQuality: true,
    showStats: false,
  };
}

export function loadSettings(): GameSettings {
  const base = defaultSettings();
  const store = getStore();
  if (store === null) return base;

  let raw: string | null = null;
  try {
    raw = store.getItem(STORAGE_SETTINGS);
  } catch {
    return base;
  }
  if (raw === null || raw === '') return base;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return base;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return base;

  // Field-by-field merge over the defaults: a settings blob saved by an older
  // build simply keeps the default for anything it did not know about.
  const o = parsed as Record<string, unknown>;
  return {
    sensitivity: readNumber(o.sensitivity, base.sensitivity, SENSITIVITY_MIN, SENSITIVITY_MAX),
    cameraMotion: readNumber(o.cameraMotion, base.cameraMotion, 0, 1),
    volume: readNumber(o.volume, base.volume, 0, 1),
    highQuality: readBoolean(o.highQuality, base.highQuality),
    showStats: readBoolean(o.showStats, base.showStats),
  };
}

export function saveSettings(s: GameSettings): void {
  const store = getStore();
  if (store === null) return;

  const base = defaultSettings();
  // Sanitise on the way out too, so a bad value from a UI control can never be
  // written to disk and reloaded next session.
  const clean: GameSettings = {
    sensitivity: readNumber(s.sensitivity, base.sensitivity, SENSITIVITY_MIN, SENSITIVITY_MAX),
    cameraMotion: readNumber(s.cameraMotion, base.cameraMotion, 0, 1),
    volume: readNumber(s.volume, base.volume, 0, 1),
    highQuality: readBoolean(s.highQuality, base.highQuality),
    showStats: readBoolean(s.showStats, base.showStats),
  };

  try {
    store.setItem(STORAGE_SETTINGS, JSON.stringify(clean));
  } catch {
    /* Quota exceeded or storage blocked: settings just will not persist. */
  }
}
