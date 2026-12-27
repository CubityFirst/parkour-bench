export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  sensitivity: number;
  reducedMotion: boolean;
}

const STORAGE_BEST_TIME = 'skyline_stride_best_time_ms';
const STORAGE_SETTINGS = 'skyline_stride_settings';

export class GameState {
  public mode: GameMode = 'menu';
  public elapsedMs = 0;
  public currentSection = 'SECTION 1 — ROOFTOP START';
  public bestTimeMs: number | null = null;
  public settings: GameSettings = {
    sensitivity: 1.0,
    reducedMotion: false,
  };

  constructor() {
    this.loadPersisted();
  }

  private loadPersisted(): void {
    try {
      const savedBest = localStorage.getItem(STORAGE_BEST_TIME);
      if (savedBest !== null) {
        const parsed = Number(savedBest);
        if (Number.isFinite(parsed) && parsed > 0) {
          this.bestTimeMs = parsed;
        }
      }
      const savedSettings = localStorage.getItem(STORAGE_SETTINGS);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<GameSettings>;
        if (typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)) {
          this.settings.sensitivity = Math.min(2.5, Math.max(0.2, parsed.sensitivity));
        }
        if (typeof parsed.reducedMotion === 'boolean') {
          this.settings.reducedMotion = parsed.reducedMotion;
        }
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  public saveSettings(): void {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
  }

  public recordCompletion(timeMs: number): boolean {
    const isNewRecord = this.bestTimeMs === null || timeMs < this.bestTimeMs;
    if (isNewRecord) {
      this.bestTimeMs = timeMs;
      try {
        localStorage.setItem(STORAGE_BEST_TIME, String(Math.round(timeMs)));
      } catch {
        // Ignore storage errors
      }
    }
    return isNewRecord;
  }

  public static formatTime(ms: number): string {
    const totalSeconds = Math.max(0, ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const centiseconds = Math.floor((totalSeconds * 100) % 100);
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    const cc = String(centiseconds).padStart(2, '0');
    return `${mm}:${ss}.${cc}`;
  }
}
