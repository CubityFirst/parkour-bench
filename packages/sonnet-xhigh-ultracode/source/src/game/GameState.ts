/**
 * GameState - the top-level state machine, the run timer, and local persistence
 * (settings + best time in localStorage; every access is guarded so private-mode or
 * blocked storage can never break the game).
 */
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../config';
import type { RunResult, Settings } from '../types';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

/** Clamp every field to its legal range (used for stored and UI-provided values alike). */
export function sanitizeSettings(raw: Partial<Settings> | null | undefined): Settings {
  const s = raw ?? {};
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  return {
    mouseSensitivity: clamp(num(s.mouseSensitivity, DEFAULT_SETTINGS.mouseSensitivity), 0.2, 3.0),
    reduceMotion: typeof s.reduceMotion === 'boolean' ? s.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
    volume: clamp(num(s.volume, DEFAULT_SETTINGS.volume), 0, 1),
  };
}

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
    /* storage unavailable (private mode / quota): the game just does not persist */
  }
}

export function loadSettings(): Settings {
  const raw = readStorage(STORAGE_KEYS.settings);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return sanitizeSettings(JSON.parse(raw) as Partial<Settings>);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  writeStorage(STORAGE_KEYS.settings, JSON.stringify(settings));
}

export function loadBestTime(): number | null {
  const raw = readStorage(STORAGE_KEYS.bestTime);
  if (raw === null) return null;
  const v = Number(raw);
  return Number.isFinite(v) && v > 0 ? v : null;
}

export class GameState {
  phase: Phase = 'menu';
  /** Run time in seconds, advanced by the fixed step only while the run is active. */
  runTime = 0;
  /** True once the player has made their first move of the run (the clock starts then). */
  runStarted = false;
  bestTime: number | null = loadBestTime();
  settings: Settings = loadSettings();

  /** Clears the per-run state (timer, started flag). Best time and settings persist. */
  resetRun(): void {
    this.runTime = 0;
    this.runStarted = false;
  }

  /** Records a finished run; persists and returns the result for the finish screen. */
  completeRun(): RunResult {
    const time = this.runTime;
    const previous = this.bestTime;
    const newBest = previous === null || time < previous;
    if (newBest) {
      this.bestTime = time;
      writeStorage(STORAGE_KEYS.bestTime, String(time));
    }
    return { time, best: this.bestTime ?? time, newBest };
  }
}
