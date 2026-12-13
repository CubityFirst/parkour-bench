export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  sensitivity: number;
  reducedMotion: boolean;
  audioEnabled: boolean;
}

const STORAGE_BEST_TIME = 'rooftop_flow_best_time_ms';
const STORAGE_SETTINGS = 'rooftop_flow_settings_v1';

export class GameState {
  public phase: GamePhase = 'menu';
  public runTimeSeconds = 0;
  public bestTimeSeconds: number | null = null;
  public settings: GameSettings = {
    sensitivity: 1.0,
    reducedMotion: false,
    audioEnabled: true,
  };

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const savedBest = localStorage.getItem(STORAGE_BEST_TIME);
      if (savedBest) {
        const parsed = Number(savedBest);
        if (Number.isFinite(parsed) && parsed > 0) {
          this.bestTimeSeconds = parsed / 1000;
        }
      }
      const savedSettings = localStorage.getItem(STORAGE_SETTINGS);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<GameSettings>;
        if (typeof parsed.sensitivity === 'number') {
          this.settings.sensitivity = Math.max(0.3, Math.min(2.5, parsed.sensitivity));
        }
        if (typeof parsed.reducedMotion === 'boolean') {
          this.settings.reducedMotion = parsed.reducedMotion;
        }
        if (typeof parsed.audioEnabled === 'boolean') {
          this.settings.audioEnabled = parsed.audioEnabled;
        }
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  public saveSettings(): void {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(this.settings));
    } catch {
      // Ignore
    }
  }

  /**
   * Records a finished run time. Returns true if it is a new personal best.
   */
  public recordCompletion(seconds: number): boolean {
    const isBest = this.bestTimeSeconds === null || seconds < this.bestTimeSeconds;
    if (isBest) {
      this.bestTimeSeconds = seconds;
      try {
        localStorage.setItem(STORAGE_BEST_TIME, String(Math.round(seconds * 1000)));
      } catch {
        // Ignore
      }
    }
    return isBest;
  }
}

export function formatRunTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const centis = Math.floor((safe * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}
