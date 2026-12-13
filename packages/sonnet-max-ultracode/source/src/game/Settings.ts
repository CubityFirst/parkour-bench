import type { GameSettings } from '../types';
import { clamp } from '../utils/math';

const SETTINGS_KEY = 'rooftopflow.settings.v1';
const BEST_TIME_KEY = 'rooftopflow.besttime.v1';

export const DEFAULT_SETTINGS: Readonly<GameSettings> = {
  sensitivity: 1,
  reduceMotion: false,
  volume: 0.7,
  fov: 75,
};

type Subscriber = (settings: Readonly<GameSettings>) => void;

/** Safe localStorage access (private browsing / blocked storage must never break the game). */
function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function sanitize(raw: Partial<GameSettings>): GameSettings {
  const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  return {
    sensitivity: clamp(num(raw.sensitivity, DEFAULT_SETTINGS.sensitivity), 0.2, 3),
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
    volume: clamp(num(raw.volume, DEFAULT_SETTINGS.volume), 0, 1),
    fov: clamp(num(raw.fov, DEFAULT_SETTINGS.fov), 60, 100),
  };
}

/** Persistent user settings with change subscriptions. */
export class SettingsStore {
  private current: GameSettings;
  private readonly subscribers = new Set<Subscriber>();

  constructor() {
    let parsed: Partial<GameSettings> = {};
    const raw = readStorage(SETTINGS_KEY);
    if (raw) {
      try {
        parsed = JSON.parse(raw) as Partial<GameSettings>;
      } catch {
        parsed = {};
      }
    }
    this.current = sanitize({ ...DEFAULT_SETTINGS, ...parsed });
  }

  get(): Readonly<GameSettings> {
    return this.current;
  }

  /** Merge, sanitise, persist and notify. */
  set(partial: Partial<GameSettings>): void {
    this.current = sanitize({ ...this.current, ...partial });
    writeStorage(SETTINGS_KEY, JSON.stringify(this.current));
    for (const fn of this.subscribers) fn(this.current);
  }

  /** Subscribe to changes; returns an unsubscribe function. */
  subscribe(fn: Subscriber): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }
}

/** Best completion time (seconds) stored locally, or null. */
export function loadBestTime(): number | null {
  const raw = readStorage(BEST_TIME_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Stores `time` if it beats the current best. Returns whether it is a new best. */
export function saveBestTime(time: number): boolean {
  const best = loadBestTime();
  if (best === null || time < best) {
    writeStorage(BEST_TIME_KEY, String(time));
    return true;
  }
  return false;
}
