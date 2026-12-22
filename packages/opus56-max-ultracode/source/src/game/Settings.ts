export type Quality = 'auto' | 'high' | 'medium' | 'low';

export interface SettingsData {
  /** Multiplier on mouse movement, 0.2 to 3. */
  sensitivity: number;
  invertY: boolean;
  /** Horizontal field of view in degrees on a 16:9 screen, before speed widens it. */
  fov: number;
  /** Turns head bob, roll, landing dips and edge blur right down. */
  reduceMotion: boolean;
  /** 0 to 1. */
  volume: number;
  quality: Quality;
  /** Go fullscreen while running. In Chromium this also stops Ctrl+W closing the tab. */
  fullscreen: boolean;
}

const STORAGE_KEY = 'halyard.settings';

const DEFAULTS: SettingsData = {
  sensitivity: 1,
  invertY: false,
  fov: 96,
  reduceMotion: false,
  volume: 0.8,
  quality: 'auto',
  fullscreen: true,
};

/** Player preferences, remembered between visits. */
export class Settings {
  readonly data: SettingsData;
  private readonly listeners = new Set<(data: SettingsData) => void>();

  constructor() {
    this.data = { ...DEFAULTS };
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) this.data.reduceMotion = true;
    const stored = readJson(STORAGE_KEY);
    if (stored && typeof stored === 'object') this.adopt(stored as Record<string, unknown>);
  }

  set<K extends keyof SettingsData>(key: K, value: SettingsData[K]): void {
    this.data[key] = value;
    writeJson(STORAGE_KEY, this.data);
    for (const listener of this.listeners) listener(this.data);
  }

  /** Calls back immediately and then on every change. */
  observe(listener: (data: SettingsData) => void): void {
    this.listeners.add(listener);
    listener(this.data);
  }

  /** Takes over stored values, ignoring anything missing, malformed or out of range. */
  private adopt(stored: Record<string, unknown>): void {
    const { data } = this;
    data.sensitivity = numberIn(stored.sensitivity, 0.2, 3, data.sensitivity);
    data.fov = numberIn(stored.fov, 80, 115, data.fov);
    data.volume = numberIn(stored.volume, 0, 1, data.volume);
    if (typeof stored.invertY === 'boolean') data.invertY = stored.invertY;
    if (typeof stored.reduceMotion === 'boolean') data.reduceMotion = stored.reduceMotion;
    if (typeof stored.fullscreen === 'boolean') data.fullscreen = stored.fullscreen;
    if (['auto', 'high', 'medium', 'low'].includes(stored.quality as string)) data.quality = stored.quality as Quality;
  }
}

function numberIn(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** Storage can be blocked entirely (private windows, embedded frames), so it is always optional. */
export function readJson(key: string): unknown {
  try {
    const text = window.localStorage.getItem(key);
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing useful to do: the game simply will not remember this.
  }
}
