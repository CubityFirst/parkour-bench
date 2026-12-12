export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const BEST_KEY = 'rooftop-flow:best';
const SETTINGS_KEY = 'rooftop-flow:settings';

export interface Settings {
  sensitivity: number;
  motion: number;
}

export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return (
    String(m).padStart(2, '0') +
    ':' +
    String(s).padStart(2, '0') +
    '.' +
    String(cs).padStart(2, '0')
  );
}

/**
 * Run timing, persisted best time and user settings.
 * The timer is accumulated from the game loop's own delta rather than from
 * wall-clock stamps, so pausing can never leak time into a run.
 */
export class GameState {
  phase: Phase = 'menu';
  runTime = 0;
  finalTime = 0;
  isNewBest = false;

  settings: Settings = { sensitivity: 1, motion: 1 };

  constructor() {
    this.loadSettings();
  }

  startRun(): void {
    this.runTime = 0;
    this.finalTime = 0;
    this.isNewBest = false;
    this.phase = 'playing';
  }

  tick(dt: number): void {
    if (this.phase === 'playing') this.runTime += dt;
  }

  finish(): number {
    this.finalTime = this.runTime;
    this.phase = 'finished';
    const best = this.bestTime;
    if (best === null || this.finalTime < best) {
      this.isNewBest = true;
      try {
        localStorage.setItem(BEST_KEY, String(this.finalTime));
      } catch {
        /* storage unavailable — best time just isn't persisted */
      }
    }
    return this.finalTime;
  }

  get bestTime(): number | null {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (!raw) return null;
      const v = Number(raw);
      return isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* ignore */
    }
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Settings>;
      if (typeof parsed.sensitivity === 'number') {
        this.settings.sensitivity = Math.min(3, Math.max(0.3, parsed.sensitivity));
      }
      if (typeof parsed.motion === 'number') {
        this.settings.motion = Math.min(1, Math.max(0, parsed.motion));
      }
    } catch {
      /* ignore malformed settings */
    }
  }
}
