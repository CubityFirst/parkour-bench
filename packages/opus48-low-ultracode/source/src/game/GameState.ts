export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number; // 0.4 .. 3
  reducedMotion: boolean;
}

const BEST_KEY = 'rooftopflow.best';
const SETTINGS_KEY = 'rooftopflow.settings';

export class GameState {
  phase: Phase = 'menu';
  runTime = 0;
  running = false;
  settings: Settings = { sensitivity: 1.0, reducedMotion: false };

  constructor() {
    this.loadSettings();
  }

  get bestTime(): number | null {
    const v = localStorage.getItem(BEST_KEY);
    return v ? parseFloat(v) : null;
  }

  /** Returns true if this run set a new record. */
  recordTime(t: number): boolean {
    const best = this.bestTime;
    if (best === null || t < best) {
      localStorage.setItem(BEST_KEY, t.toFixed(3));
      return true;
    }
    return false;
  }

  startRun() {
    this.runTime = 0;
    this.running = true;
    this.phase = 'playing';
  }

  tick(dt: number) {
    if (this.running && this.phase === 'playing') this.runTime += dt;
  }

  saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
  }
  private loadSettings() {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      try {
        Object.assign(this.settings, JSON.parse(raw));
      } catch {
        /* ignore */
      }
    }
  }
}

export function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const cs = Math.floor((t * 100) % 100);
  return `${m}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
}
