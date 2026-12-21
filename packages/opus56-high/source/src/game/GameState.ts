export type Phase = 'menu' | 'running' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  fov: number;
  volume: number;
  reducedMotion: boolean;
  fullscreen: boolean;
}

export interface RunRecord {
  time: number;
  /** Elapsed time on reaching each checkpoint after the start. */
  splits: number[];
}

const SETTINGS_KEY = 'parapet.settings';
const BEST_KEY = 'parapet.best';

const DEFAULTS: Settings = { sensitivity: 1, fov: 74, volume: 0.7, reducedMotion: false, fullscreen: true };

export function loadSettings(): Settings {
  const stored = read<Partial<Settings>>(SETTINGS_KEY);
  // Honour the system preference until the player chooses for themselves.
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { ...DEFAULTS, reducedMotion, ...stored };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}

export function loadBest(): RunRecord | null {
  const best = read<RunRecord>(BEST_KEY);
  return best && Number.isFinite(best.time) && Array.isArray(best.splits) ? best : null;
}

export function saveBest(record: RunRecord): void {
  write(BEST_KEY, record);
}

export function formatTime(seconds: number): string {
  const hundredths = Math.floor(seconds * 100 + 1e-6);
  const m = Math.floor(hundredths / 6000);
  const s = Math.floor(hundredths / 100) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`;
}

export function formatDelta(seconds: number): string {
  return `${seconds < 0 ? '\u2212' : '+'}${Math.abs(seconds).toFixed(2)}`;
}

// Storage can be unavailable (private windows, embedded frames); the game runs without it.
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
    // Nothing useful to do: the setting simply will not persist.
  }
}
