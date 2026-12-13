import type { GamePhase, Settings } from '../types';

const BEST_TIME_KEY = 'rooftop-flow.best-time';
const SETTINGS_KEY = 'rooftop-flow.settings';

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
};

/** Phase, run timer and saved progress (best time, settings) in localStorage. */
export class GameState {
  phase: GamePhase = 'menu';
  /** Seconds of the current run; counts only while playing. */
  runTime = 0;
  /** Final time of the run that just completed, if any. */
  completedTime: number | null = null;
  settings: Settings = loadSettings();
  bestTime: number | null = loadBestTime();

  startRun(): void {
    this.runTime = 0;
    this.completedTime = null;
    this.phase = 'playing';
  }

  /** Returns true when this run set a new best time. */
  completeRun(): boolean {
    this.phase = 'complete';
    this.completedTime = this.runTime;
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      try {
        localStorage.setItem(BEST_TIME_KEY, String(this.bestTime));
      } catch {
        // Storage can be unavailable (private mode); the best time then lasts for this session only.
      }
      return true;
    }
    return false;
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Settings simply won't persist when storage is unavailable.
    }
  }
}

function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      sensitivity: typeof parsed.sensitivity === 'number' ? clamp(parsed.sensitivity, 0.2, 3) : DEFAULT_SETTINGS.sensitivity,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Formats seconds as m:ss.cc for the HUD and finish screen. */
export function formatTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  const secs = total - minutes * 60;
  return `${minutes}:${secs.toFixed(2).padStart(5, '0')}`;
}
