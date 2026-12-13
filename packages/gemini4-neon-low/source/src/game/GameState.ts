export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  sensitivity: number; // 0.5 to 2.5 multiplier
  reducedMotion: boolean;
}

const BEST_TIME_KEY = 'rooftop_flow_best_time_v1';
const SETTINGS_KEY = 'rooftop_flow_settings_v1';

export class GameState {
  public mode: GameMode = 'menu';
  public elapsedTime = 0;
  public bestTime: number | null = null;
  public settings: GameSettings = {
    sensitivity: 1.0,
    reducedMotion: false,
  };

  constructor() {
    this.load();
  }

  public load(): void {
    try {
      const bt = localStorage.getItem(BEST_TIME_KEY);
      if (bt !== null) {
        const parsed = parseFloat(bt);
        if (!Number.isNaN(parsed) && parsed > 0) this.bestTime = parsed;
      }
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (typeof parsed.sensitivity === 'number') {
          this.settings.sensitivity = parsed.sensitivity;
        }
        if (typeof parsed.reducedMotion === 'boolean') {
          this.settings.reducedMotion = parsed.reducedMotion;
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  public saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore
    }
  }

  public recordCompletionTime(time: number): boolean {
    const isNewBest = this.bestTime === null || time < this.bestTime;
    if (isNewBest) {
      this.bestTime = time;
      try {
        localStorage.setItem(BEST_TIME_KEY, time.toFixed(3));
      } catch {
        // Ignore
      }
    }
    return isNewBest;
  }

  public static formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  }
}
