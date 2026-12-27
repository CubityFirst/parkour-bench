export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export type ParkourAction =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'airborne'
  | 'slide'
  | 'crouch'
  | 'wallrun-left'
  | 'wallrun-right'
  | 'vault'
  | 'mantle'
  | 'zipline';

export interface GameSettings {
  mouseSensitivity: number; // 0.2 to 2.5 (default 1.0)
  reducedMotion: boolean;
  muted: boolean;
  volume: number; // 0 to 1
}

export interface SplitRecord {
  index: number;
  name: string;
  time: number;
}

export interface RunStats {
  elapsedTime: number;
  currentCheckpoint: number;
  totalCheckpoints: number;
  splits: SplitRecord[];
  bestTime: number | null;
  isNewBest: boolean;
  respawns: number;
}

const STORAGE_SETTINGS_KEY = 'crestline_settings_v1';
const STORAGE_BEST_KEY = 'crestline_best_time_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  reducedMotion: false,
  muted: false,
  volume: 0.75,
};

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number'
          ? Math.max(0.2, Math.min(2.5, parsed.mouseSensitivity))
          : DEFAULT_SETTINGS.mouseSensitivity,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_SETTINGS.reducedMotion,
      muted:
        typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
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
    window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_BEST_KEY);
    if (!raw) return null;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    window.localStorage.setItem(STORAGE_BEST_KEY, seconds.toFixed(3));
  } catch {
    // Ignore storage errors
  }
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
