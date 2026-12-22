export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse sensitivity multiplier, 1 is the default. */
  sensitivity: number;
  /** Tones down head bob, roll, landing dips and field-of-view changes. */
  reducedMotion: boolean;
  /** Master volume, 0..1. */
  volume: number;
  /** Base vertical field of view in degrees. */
  fov: number;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
  volume: 0.7,
  fov: 80,
};

/** Radians of camera rotation per pixel of mouse travel at sensitivity 1. */
export const BASE_LOOK_SPEED = 0.0021;

const SETTINGS_KEY = 'loftline.settings.v1';
const BEST_KEY = 'loftline.best.v1';

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    // Storage can be blocked (private mode, file:// pages). The game still runs.
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore: nothing useful to do when storage is unavailable */
  }
}

export function loadSettings(): Settings {
  const data = readJson(SETTINGS_KEY) as Partial<Settings> | null;
  const s = { ...DEFAULT_SETTINGS };
  if (data && typeof data === 'object') {
    if (typeof data.sensitivity === 'number') s.sensitivity = clamp(data.sensitivity, 0.2, 3);
    if (typeof data.reducedMotion === 'boolean') s.reducedMotion = data.reducedMotion;
    if (typeof data.volume === 'number') s.volume = clamp(data.volume, 0, 1);
    if (typeof data.fov === 'number') s.fov = clamp(data.fov, 65, 100);
  }
  return s;
}

export function saveSettings(settings: Settings): void {
  writeJson(SETTINGS_KEY, settings);
}

export interface RunRecord {
  /** Finish time in seconds. */
  time: number;
  /** Time at each checkpoint, by checkpoint index. Null where one was not recorded. */
  splits: Array<number | null>;
}

export function loadBest(): RunRecord | null {
  const data = readJson(BEST_KEY) as Partial<RunRecord> | null;
  if (!data || typeof data.time !== 'number' || !Number.isFinite(data.time) || data.time <= 0) return null;
  // Positions matter: entry i belongs to checkpoint i, so gaps are kept as null.
  const splits = Array.isArray(data.splits)
    ? Array.from(data.splits, (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null))
    : [];
  return { time: data.time, splits };
}

export function saveBest(record: RunRecord): void {
  writeJson(BEST_KEY, record);
}

/** 62.451 -> "1:02.45" */
export function formatTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;
  const whole = Math.floor(rest);
  const hundredths = Math.floor((rest - whole) * 100);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

/** -1.234 -> "-1.23", 0.5 -> "+0.50" */
export function formatDelta(seconds: number): string {
  const sign = seconds < 0 ? '-' : '+';
  return `${sign}${Math.abs(seconds).toFixed(2)}`;
}

/** Run clock. Starts on the player's first input and stops at the finish gate. */
export class RunTimer {
  time = 0;
  running = false;
  started = false;
  splits: Array<number | null> = [0];

  reset(): void {
    this.time = 0;
    this.running = false;
    this.started = false;
    this.splits = [0];
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.running = true;
  }

  stop(): void {
    this.running = false;
  }

  tick(dt: number): void {
    if (this.running) this.time += dt;
  }
}
