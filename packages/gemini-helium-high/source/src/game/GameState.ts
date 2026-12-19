export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  mouseSensitivity: number; // 0.3 to 2.5
  reduceMotion: boolean;
  volume: number; // 0 to 1
}

export interface RunStats {
  elapsedTime: number;
  bestTime: number | null;
  checkpointIndex: number;
  totalCheckpoints: number;
  sectionName: string;
  respawns: number;
  speed: number; // horizontal m/s
  isSprinting: boolean;
  activeAction: ParkourActionLabel;
  contextHint: string | null;
  isNewBest: boolean;
}

export type ParkourActionLabel =
  | ''
  | 'SPRINT'
  | 'SLIDE'
  | 'WALL RUN'
  | 'VAULT'
  | 'MANTLE'
  | 'ZIPLINE';

const SETTINGS_KEY = 'rooftop-flow-settings-v1';
const BEST_TIME_KEY = 'rooftop-flow-best-time-v1';

export const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  reduceMotion: false,
  volume: 0.65,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number'
          ? Math.max(0.3, Math.min(2.5, parsed.mouseSensitivity))
          : DEFAULT_SETTINGS.mouseSensitivity,
      reduceMotion: Boolean(parsed.reduceMotion),
      volume:
        typeof parsed.volume === 'number'
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors (private browsing, sandboxed iframe, etc.)
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_TIME_KEY, seconds.toFixed(3));
  } catch {
    // Ignore storage errors
  }
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
