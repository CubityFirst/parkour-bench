export type GamePhase = 'menu' | 'playing' | 'paused' | 'complete';

export interface GameSettings {
  mouseSensitivity: number;
  cameraMotion: boolean;
}

export interface RunStats {
  time: number;
  checkpoints: number;
  falls: number;
  topSpeed: number;
}

export interface BestRun {
  time: number;
  date: string;
}

export const STARTING_CHECKPOINTS = 4;

const SETTINGS_KEY = 'rooftop-flow-settings-v1';
const BEST_KEY = 'rooftop-flow-best-v1';

export const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  cameraMotion: true,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const totalMs = Math.floor(seconds * 1000);
  const minutes = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadSettings(): GameSettings {
  const stored = safeParse<Partial<GameSettings>>(localStorage.getItem(SETTINGS_KEY));
  return {
    mouseSensitivity: clamp(
      typeof stored?.mouseSensitivity === 'number' ? stored.mouseSensitivity : DEFAULT_SETTINGS.mouseSensitivity,
      0.3,
      2.5,
    ),
    cameraMotion:
      typeof stored?.cameraMotion === 'boolean' ? stored.cameraMotion : DEFAULT_SETTINGS.cameraMotion,
  };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be blocked in private browsing; settings simply won't persist.
  }
}

export function loadBestRun(): BestRun | null {
  const stored = safeParse<BestRun>(localStorage.getItem(BEST_KEY));
  if (!stored || typeof stored.time !== 'number' || !Number.isFinite(stored.time)) return null;
  return stored;
}

export function saveBestRun(run: BestRun): void {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage failures.
  }
}
