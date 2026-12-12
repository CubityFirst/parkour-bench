/**
 * GameState — tiny central store for game phase, settings and timing.
 * Kept framework-free so UI and systems can read/write it directly.
 */

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse look sensitivity (0.3 .. 2.0 multiplier). */
  sensitivity: number;
  /** Reduce camera motion (head bob, roll, fov kick) for comfort. */
  reduceMotion: boolean;
  /** Master audio on/off. */
  sound: boolean;
}

const SETTINGS_KEY = 'rooftopflow.settings';
const BEST_KEY = 'rooftopflow.besttime';

export class GameState {
  phase: Phase = 'menu';

  settings: Settings = {
    sensitivity: 1,
    reduceMotion: false,
    sound: true,
  };

  /** Elapsed run time in seconds. */
  runTime = 0;
  /** Whether the timer is actively counting. */
  timerRunning = false;

  /** Best time in seconds, or null if none saved. */
  bestTime: number | null = null;
  /** Set true the moment a run beats the stored best. */
  achievedBest = false;

  constructor() {
    this.loadSettings();
    this.loadBest();
  }

  // ---- Timer ----
  resetTimer() {
    this.runTime = 0;
    this.timerRunning = false;
    this.achievedBest = false;
  }

  startTimer() {
    this.timerRunning = true;
  }

  tickTimer(dt: number) {
    if (this.timerRunning) this.runTime += dt;
  }

  /** Finish the run, persist a new best if beaten. Returns achievedBest. */
  finishRun(): boolean {
    this.timerRunning = false;
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      this.saveBest();
      this.achievedBest = true;
    }
    return this.achievedBest;
  }

  // ---- Persistence ----
  private loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) Object.assign(this.settings, JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* ignore */
    }
  }

  private loadBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw !== null) {
        const v = parseFloat(raw);
        if (!Number.isNaN(v)) this.bestTime = v;
      }
    } catch {
      /* ignore */
    }
  }

  private saveBest() {
    try {
      if (this.bestTime !== null) localStorage.setItem(BEST_KEY, String(this.bestTime));
    } catch {
      /* ignore */
    }
  }
}

/** Format seconds as M:SS.mmm for display. */
export function formatTime(seconds: number): { main: string; ms: string } {
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total * 1000) % 1000);
  const main = `${m}:${s.toString().padStart(2, '0')}`;
  return { main, ms: ms.toString().padStart(3, '0') };
}
