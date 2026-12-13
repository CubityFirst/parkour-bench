import { CAM } from '../core/constants';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number; // rad/px
  reducedMotion: boolean;
  volume: number; // 0..1
}

const BEST_KEY = 'rooftopflow.bestTime';
const SETTINGS_KEY = 'rooftopflow.settings';

/** Run state, timer, locally-persisted best time and settings. */
export class GameState {
  phase: Phase = 'menu';
  runTime = 0;
  bestTime: number | null = null;
  checkpointIndex = 0;
  settings: Settings = {
    sensitivity: CAM.mouseSensitivity,
    reducedMotion: false,
    volume: 0.8,
  };

  constructor() {
    this.loadBest();
    this.loadSettings();
  }

  startRun(): void {
    this.phase = 'playing';
    this.runTime = 0;
    this.checkpointIndex = 0;
  }
  tick(dt: number): void {
    if (this.phase === 'playing') this.runTime += dt;
  }
  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
  }
  resume(): void {
    if (this.phase === 'paused') this.phase = 'playing';
  }

  /** Marks the run finished; returns the time and whether it's a new best. */
  finish(): { time: number; best: number; isNew: boolean } {
    this.phase = 'finished';
    const time = this.runTime;
    const isNew = this.bestTime === null || time < this.bestTime;
    if (isNew) {
      this.bestTime = time;
      this.saveBest();
    }
    return { time, best: this.bestTime!, isNew };
  }

  private loadBest(): void {
    try {
      const v = localStorage.getItem(BEST_KEY);
      if (v !== null) {
        const n = parseFloat(v);
        if (Number.isFinite(n)) this.bestTime = n;
      }
    } catch {
      /* storage unavailable */
    }
  }
  private saveBest(): void {
    try {
      if (this.bestTime !== null) localStorage.setItem(BEST_KEY, String(this.bestTime));
    } catch {
      /* ignore */
    }
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const s = JSON.parse(raw) as Partial<Settings>;
      if (typeof s.sensitivity === 'number') {
        this.settings.sensitivity = Math.min(
          CAM.mouseSensitivityMax,
          Math.max(CAM.mouseSensitivityMin, s.sensitivity),
        );
      }
      if (typeof s.reducedMotion === 'boolean') this.settings.reducedMotion = s.reducedMotion;
      if (typeof s.volume === 'number') this.settings.volume = Math.min(1, Math.max(0, s.volume));
    } catch {
      /* ignore */
    }
  }
  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* ignore */
    }
  }

  /** mm:ss.mmm (or ss.mmm under a minute). */
  static format(seconds: number): string {
    const ms = Math.floor((seconds % 1) * 1000);
    const total = Math.floor(seconds);
    const s = total % 60;
    const m = Math.floor(total / 60);
    const pad = (n: number, w: number) => String(n).padStart(w, '0');
    return m > 0 ? `${m}:${pad(s, 2)}.${pad(ms, 3)}` : `${s}.${pad(ms, 3)}`;
  }
}
