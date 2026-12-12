/**
 * Global game state: phase machine, run timer, persisted settings and best time.
 */

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse look multiplier, 0.2 .. 3 */
  mouseSensitivity: number;
  /** Dampens head bob, roll, tilt and landing dip. */
  reducedCameraMotion: boolean;
}

const SETTINGS_KEY = 'rooftop-flow:settings';
const BEST_KEY = 'rooftop-flow:best-time';

function loadSettings(): Settings {
  const defaults: Settings = { mouseSensitivity: 1, reducedCameraMotion: false };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number'
          ? Math.min(3, Math.max(0.2, parsed.mouseSensitivity))
          : defaults.mouseSensitivity,
      reducedCameraMotion: !!parsed.reducedCameraMotion
    };
  } catch {
    return defaults;
  }
}

function loadBest(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const value = raw ? parseFloat(raw) : NaN;
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds * 10) % 10);
  return `${m}:${s.toString().padStart(2, '0')}.${tenths}`;
}

export class GameState {
  phase: GamePhase = 'menu';
  /** Seconds elapsed in the current run. */
  runTime = 0;
  bestTime: number | null = loadBest();
  settings: Settings = loadSettings();

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* storage unavailable (private mode) — settings stay in memory */
    }
  }

  startRun(): void {
    this.runTime = 0;
    this.phase = 'playing';
  }

  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
  }

  resume(): void {
    if (this.phase === 'paused') this.phase = 'playing';
  }

  toMenu(): void {
    this.phase = 'menu';
    this.runTime = 0;
  }

  /** Records a finished run; returns true when it is a new best time. */
  finishRun(time: number): boolean {
    this.phase = 'finished';
    this.runTime = time;
    const isBest = this.bestTime === null || time < this.bestTime;
    if (isBest) {
      this.bestTime = time;
      try {
        localStorage.setItem(BEST_KEY, String(time));
      } catch {
        /* ignore */
      }
    }
    return isBest;
  }
}
