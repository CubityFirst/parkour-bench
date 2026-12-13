import type { GameSettings } from '../types';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const SETTINGS_KEY = 'rooftop-flow:settings';
const BEST_KEY = 'rooftop-flow:best';

const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  reduceMotion: false,
  masterVolume: 0.7,
};

/** Holds the high-level game phase, run timer, best-time and user settings. */
export class GameState {
  phase: Phase = 'menu';
  runTime = 0; // seconds elapsed in the current run
  bestTime: number | null = null;
  settings: GameSettings;

  constructor() {
    this.settings = this.loadSettings();
    this.bestTime = this.loadBest();
  }

  startRun(): void {
    this.runTime = 0;
    this.phase = 'playing';
  }

  tick(dt: number): void {
    if (this.phase === 'playing') this.runTime += dt;
  }

  /** Record a finish; returns true if it was a new best. */
  finish(): boolean {
    this.phase = 'finished';
    let isBest = false;
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      this.saveBest(this.runTime);
      isBest = true;
    }
    return isBest;
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* storage unavailable (private mode) — ignore */
    }
  }

  private loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GameSettings>;
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch {
      /* ignore */
    }
    return { ...DEFAULT_SETTINGS };
  }

  private loadBest(): number | null {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw) {
        const v = Number(raw);
        return Number.isFinite(v) ? v : null;
      }
    } catch {
      /* ignore */
    }
    return null;
  }

  private saveBest(t: number): void {
    try {
      localStorage.setItem(BEST_KEY, String(t));
    } catch {
      /* ignore */
    }
  }

  static formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds * 1000) % 1000);
    return `${m}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }
}
