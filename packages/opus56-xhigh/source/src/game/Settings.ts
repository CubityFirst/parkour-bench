import type { Quality } from '../render/Pipeline.ts';

export interface SettingsData {
  /** Multiplier on mouse movement. */
  sensitivity: number;
  /** Vertical field of view in degrees at walking pace. */
  fov: number;
  volume: number;
  /** Cuts head bob, tilt, landing dips, zoom and edge blur right down. */
  reduceMotion: boolean;
  /** 'auto' starts on high and steps down if the graphics card cannot keep up. */
  quality: Quality | 'auto';
  fullscreen: boolean;
}

const KEY = 'parapet.settings';

/** localStorage can be missing or blocked; the game must run without it. */
export const storage = {
  read<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  },
  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing or full storage: carry on without saving.
    }
  },
};

const number = (value: unknown, lo: number, hi: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : fallback;

export class Settings {
  readonly data: SettingsData;
  private readonly listeners: ((data: SettingsData) => void)[] = [];

  constructor() {
    const saved = storage.read<Partial<SettingsData>>(KEY) ?? {};
    const prefersLess = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.data = {
      sensitivity: number(saved.sensitivity, 0.2, 3, 1),
      fov: number(saved.fov, 55, 85, 68),
      volume: number(saved.volume, 0, 1, 0.7),
      reduceMotion: typeof saved.reduceMotion === 'boolean' ? saved.reduceMotion : prefersLess,
      quality: saved.quality === 'low' || saved.quality === 'medium' || saved.quality === 'high' ? saved.quality : 'auto',
      fullscreen: saved.fullscreen === true,
    };
  }

  set<K extends keyof SettingsData>(key: K, value: SettingsData[K]): void {
    this.data[key] = value;
    storage.write(KEY, this.data);
    for (const listener of this.listeners) listener(this.data);
  }

  onChange(listener: (data: SettingsData) => void): void {
    this.listeners.push(listener);
  }
}
