export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  reducedMotion: boolean;
}

const SETTINGS_KEY = 'rooftopflow_settings_v1';
const BEST_TIME_KEY = 'rooftopflow_best_time_v1';

export class GameState {
  mode: GameMode = 'menu';
  elapsedTime = 0;
  finalTime = 0;
  settings: Settings;

  constructor() {
    this.settings = GameState.loadSettings();
  }

  static loadSettings(): Settings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Settings>;
        return { sensitivity: parsed.sensitivity ?? 1, reducedMotion: !!parsed.reducedMotion };
      }
    } catch {}
    return { sensitivity: 1, reducedMotion: false };
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {}
  }

  static getBestTime(): number | null {
    try {
      const raw = localStorage.getItem(BEST_TIME_KEY);
      return raw ? parseFloat(raw) : null;
    } catch {
      return null;
    }
  }

  static saveBestTimeIfBetter(time: number): boolean {
    const best = GameState.getBestTime();
    if (best === null || time < best) {
      try {
        localStorage.setItem(BEST_TIME_KEY, String(time));
      } catch {}
      return true;
    }
    return false;
  }
}
