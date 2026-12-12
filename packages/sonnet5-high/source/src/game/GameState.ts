export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  mouseSensitivity: number;
  reduceCameraMotion: boolean;
}

const SETTINGS_KEY = 'rooftopflow.settings.v1';
const BEST_TIME_KEY = 'rooftopflow.besttime.v1';

export class GameState {
  mode: GameMode = 'menu';
  elapsedTime = 0;
  checkpointIndex = 0;
  settings: Settings;
  bestTime: number | null;

  constructor() {
    this.settings = this.loadSettings();
    this.bestTime = this.loadBestTime();
  }

  private loadSettings(): Settings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          mouseSensitivity: typeof parsed.mouseSensitivity === 'number' ? parsed.mouseSensitivity : 1,
          reduceCameraMotion: !!parsed.reduceCameraMotion,
        };
      }
    } catch {
      /* ignore corrupt settings */
    }
    return { mouseSensitivity: 1, reduceCameraMotion: false };
  }

  saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
  }

  private loadBestTime(): number | null {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    return raw ? parseFloat(raw) : null;
  }

  saveBestTimeIfBetter(time: number): boolean {
    if (this.bestTime === null || time < this.bestTime) {
      this.bestTime = time;
      localStorage.setItem(BEST_TIME_KEY, time.toString());
      return true;
    }
    return false;
  }

  reset() {
    this.elapsedTime = 0;
    this.checkpointIndex = 0;
  }
}
