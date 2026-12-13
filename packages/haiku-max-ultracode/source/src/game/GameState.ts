export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

/** The subset of the Web Storage API the game uses. Tests pass a plain object. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface GameSettings {
  /** Multiplier on mouse look speed. 1 is the default. */
  sensitivity: number;
  /** Scales down head bob, roll and landing dips. */
  reducedMotion: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = { sensitivity: 1, reducedMotion: false };
export const MIN_SENSITIVITY = 0.3;
export const MAX_SENSITIVITY = 2.5;

const SETTINGS_KEY = 'rooftop-flow.settings';
const BEST_KEY = 'rooftop-flow.best-ms';

function numberOr(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function loadSettings(storage: KeyValueStorage | null): GameSettings {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      sensitivity: numberOr(parsed.sensitivity, DEFAULT_SETTINGS.sensitivity, MIN_SENSITIVITY, MAX_SENSITIVITY),
      reducedMotion: parsed.reducedMotion === true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage: KeyValueStorage | null, settings: GameSettings): void {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be full or disabled. Settings still apply for this session.
  }
}

export function loadBestTime(storage: KeyValueStorage | null): number | null {
  try {
    const raw = storage?.getItem(BEST_KEY);
    if (!raw) return null;
    const ms = Number(raw);
    return Number.isFinite(ms) && ms > 0 ? ms : null;
  } catch {
    return null;
  }
}

export function saveBestTime(storage: KeyValueStorage | null, ms: number): void {
  try {
    storage?.setItem(BEST_KEY, String(Math.round(ms)));
  } catch {
    // Best time is a convenience. Losing it must not break the finish screen.
  }
}

/** Formats milliseconds as mm:ss.cc, the way the HUD timer and finish screen show it. */
export function formatTime(ms: number): string {
  const totalCentiseconds = Math.max(0, Math.floor(ms / 10));
  const centiseconds = totalCentiseconds % 100;
  const seconds = Math.floor(totalCentiseconds / 100) % 60;
  const minutes = Math.floor(totalCentiseconds / 6000);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`;
}

export interface RunResult {
  timeMs: number;
  bestMs: number | null;
  newBest: boolean;
}

/** Run timer and phase. Pure state, so the timer and best-time rules can be checked without a browser. */
export class RunState {
  phase: GamePhase = 'menu';
  elapsedMs = 0;
  bestTimeMs: number | null;

  constructor(bestTimeMs: number | null) {
    this.bestTimeMs = bestTimeMs;
  }

  /** Starts a fresh run from the beginning of the level. */
  beginRun(): void {
    this.phase = 'playing';
    this.elapsedMs = 0;
  }

  /** The run timer keeps counting through checkpoint respawns, so a fall costs real time. */
  advance(dtMs: number): void {
    if (this.phase === 'playing') this.elapsedMs += dtMs;
  }

  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
  }

  resume(): void {
    if (this.phase === 'paused') this.phase = 'playing';
  }

  toMenu(): void {
    this.phase = 'menu';
  }

  /** Ends the run. Only a strictly faster time replaces the stored best. */
  complete(): RunResult {
    this.phase = 'finished';
    const timeMs = this.elapsedMs;
    const newBest = this.bestTimeMs === null || timeMs < this.bestTimeMs;
    if (newBest) this.bestTimeMs = timeMs;
    return { timeMs, bestMs: this.bestTimeMs, newBest };
  }
}
