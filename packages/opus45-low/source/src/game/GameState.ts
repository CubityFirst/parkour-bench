export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  mouseSensitivity: number;
  cameraMotion: boolean;
}

export class GameState {
  phase: GamePhase = 'menu';
  timer = 0;
  bestTime: number | null = null;
  currentCheckpoint = 0;
  settings: Settings = {
    mouseSensitivity: 0.5,
    cameraMotion: true,
  };

  constructor() {
    this.loadBestTime();
    this.loadSettings();
  }

  loadBestTime(): void {
    const saved = localStorage.getItem('skyline-runner-best');
    if (saved) {
      this.bestTime = parseFloat(saved);
    }
  }

  saveBestTime(time: number): boolean {
    if (this.bestTime === null || time < this.bestTime) {
      this.bestTime = time;
      localStorage.setItem('skyline-runner-best', time.toString());
      return true;
    }
    return false;
  }

  loadSettings(): void {
    const saved = localStorage.getItem('skyline-runner-settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.settings = { ...this.settings, ...parsed };
      } catch {
        // Use defaults
      }
    }
  }

  saveSettings(): void {
    localStorage.setItem('skyline-runner-settings', JSON.stringify(this.settings));
  }

  reset(): void {
    this.timer = 0;
    this.currentCheckpoint = 0;
  }
}
