// Game phase, player settings and the locally saved record.

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Multiplier on mouse look speed. */
  sensitivity: number;
  reducedMotion: boolean;
  volume: number;
}

export interface Record {
  time: number;
  splits: number[];
}

const SETTINGS_KEY = 'vermilion-line.settings';
const RECORD_KEY = 'vermilion-line.best';

// Storage can be blocked (private windows, sandboxed frames); the game still runs.
function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* not saved */
  }
}

export function loadSettings(): Settings {
  const prefersStill = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { sensitivity: 1, reducedMotion: prefersStill, volume: 0.7, ...read<Partial<Settings>>(SETTINGS_KEY) };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}

export function loadRecord(): Record | null {
  const record = read<Record>(RECORD_KEY);
  return record && Number.isFinite(record.time) && Array.isArray(record.splits) ? record : null;
}

export function saveRecord(record: Record): void {
  write(RECORD_KEY, record);
}

export function formatTime(seconds: number): string {
  const hundredths = Math.floor(seconds * 100);
  const m = Math.floor(hundredths / 6000);
  const s = Math.floor(hundredths / 100) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`;
}
