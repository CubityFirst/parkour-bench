/** Player preferences and records, persisted in localStorage when it is available. */

export interface Settings {
  /** Mouse look multiplier, 0.2 .. 3. */
  sensitivity: number;
  /** Turns off head bob, camera roll and landing dips, and narrows the speed FOV. */
  reducedMotion: boolean;
  /** Sound level, 0 .. 1. */
  volume: number;
  /** Base vertical field of view in degrees at walking pace, 55 .. 90. */
  fov: number;
}

export interface Records {
  bestTime: number | null;
  /** Checkpoint times of the best run by checkpoint index; skipped ones are undefined. */
  bestSplits: (number | undefined)[];
}

export const DEFAULT_SETTINGS: Settings = { sensitivity: 1, reducedMotion: false, volume: 0.7, fov: 68 };

const SETTINGS_KEY = 'cinnabar.settings.v1';
const RECORDS_KEY = 'cinnabar.records.v1';

const clampNumber = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

function read(key: string): Record<string, unknown> {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function write(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or storage disabled: the game still works, records just are not kept.
  }
}

export function loadSettings(): Settings {
  const s = read(SETTINGS_KEY);
  return {
    sensitivity: clampNumber(s.sensitivity, 0.2, 3, DEFAULT_SETTINGS.sensitivity),
    reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : prefersReducedMotion(),
    volume: clampNumber(s.volume, 0, 1, DEFAULT_SETTINGS.volume),
    fov: clampNumber(s.fov, 55, 90, DEFAULT_SETTINGS.fov),
  };
}

export const saveSettings = (s: Settings): void => write(SETTINGS_KEY, s);

export function loadRecords(): Records {
  const r = read(RECORDS_KEY);
  const best = typeof r.bestTime === 'number' && r.bestTime > 0 && Number.isFinite(r.bestTime) ? r.bestTime : null;
  // Positions matter, so a missing split stays a gap rather than being closed up.
  const splits = Array.isArray(r.bestSplits) ? r.bestSplits.map((n) => (typeof n === 'number' ? n : undefined)) : [];
  return { bestTime: best, bestSplits: best === null ? [] : splits };
}

export const saveRecords = (r: Records): void => write(RECORDS_KEY, r);

function prefersReducedMotion(): boolean {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}
