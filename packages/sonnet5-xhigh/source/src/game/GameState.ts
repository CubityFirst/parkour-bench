export type GameMode = 'menu' | 'controls' | 'playing' | 'paused' | 'finished';

export interface Settings {
  mouseSensitivity: number;
  reducedCameraMotion: boolean;
}

const SETTINGS_KEY = 'rooftop-flow.settings';
const BEST_TIME_KEY = 'rooftop-flow.best-time';

const DEFAULT_SETTINGS: Settings = {
  mouseSensitivity: 1,
  reducedCameraMotion: false,
};

export class GameState {
  mode: GameMode = 'menu';
  settings: Settings;
  elapsed = 0;
  checkpointIndex = 0;
  finishTime: number | null = null;

  constructor() {
    this.settings = this.loadSettings();
  }

  private loadSettings(): Settings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* localStorage unavailable (private mode, quota) — settings simply won't persist */
    }
  }

  getBestTime(): number | null {
    try {
      const raw = localStorage.getItem(BEST_TIME_KEY);
      return raw ? parseFloat(raw) : null;
    } catch {
      return null;
    }
  }

  setBestTime(t: number): void {
    try {
      localStorage.setItem(BEST_TIME_KEY, t.toFixed(3));
    } catch {
      /* ignore */
    }
  }

  static formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds - m * 60;
    return `${m.toString().padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
  }
}
