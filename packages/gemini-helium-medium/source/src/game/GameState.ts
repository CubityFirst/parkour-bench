export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  mouseSensitivity: number;
  reduceMotion: boolean;
}

const BEST_TIME_KEY = 'rooftop-flow:best-time-ms';
const SETTINGS_KEY = 'rooftop-flow:settings';

export class GameState {
  phase: GamePhase = 'menu';
  runTimeSec = 0;
  bestTimeSec: number | null = null;
  lastRunIsRecord = false;
  currentSectionIndex = 0;
  currentSectionName = '01 // LAUNCH';
  progress = 0;
  settings: GameSettings;

  constructor() {
    this.bestTimeSec = this.loadBestTime();
    this.settings = this.loadSettings();
  }

  private loadBestTime(): number | null {
    try {
      const raw = localStorage.getItem(BEST_TIME_KEY);
      if (!raw) return null;
      const ms = Number(raw);
      return Number.isFinite(ms) && ms > 0 ? ms / 1000 : null;
    } catch {
      return null;
    }
  }

  private saveBestTime(sec: number): void {
    try {
      localStorage.setItem(BEST_TIME_KEY, String(Math.round(sec * 1000)));
    } catch {
      // Ignore storage errors (private browsing, etc.)
    }
  }

  private loadSettings(): GameSettings {
    const defaults: GameSettings = { mouseSensitivity: 1.0, reduceMotion: false };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        mouseSensitivity:
          typeof parsed.mouseSensitivity === 'number' &&
          Number.isFinite(parsed.mouseSensitivity)
            ? Math.min(2.5, Math.max(0.2, parsed.mouseSensitivity))
            : defaults.mouseSensitivity,
        reduceMotion:
          typeof parsed.reduceMotion === 'boolean'
            ? parsed.reduceMotion
            : defaults.reduceMotion,
      };
    } catch {
      return defaults;
    }
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore
    }
  }

  startNewRun(): void {
    this.phase = 'playing';
    this.runTimeSec = 0;
    this.lastRunIsRecord = false;
    this.currentSectionIndex = 0;
    this.currentSectionName = '01 // LAUNCH';
    this.progress = 0;
  }

  completeRun(): boolean {
    this.phase = 'finished';
    if (this.bestTimeSec === null || this.runTimeSec < this.bestTimeSec) {
      this.bestTimeSec = this.runTimeSec;
      this.saveBestTime(this.runTimeSec);
      this.lastRunIsRecord = true;
      return true;
    }
    this.lastRunIsRecord = false;
    return false;
  }
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
