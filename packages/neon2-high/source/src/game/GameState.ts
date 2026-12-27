export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  mouseSensitivity: number; // 0.2 to 2.5, default 1.0
  reduceMotion: boolean;
  audioEnabled: boolean;
}

export interface RunStats {
  elapsedTime: number;
  bestTime: number | null;
  isNewBest: boolean;
  respawns: number;
  peakSpeed: number;
  currentSectionIndex: number;
  checkpointsReached: number;
  totalCheckpoints: number;
}

export interface SectionInfo {
  index: number;
  code: string;
  name: string;
  hint: string;
}

const STORAGE_BEST_KEY = 'crestline_best_time_v1';
const STORAGE_SETTINGS_KEY = 'crestline_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  reduceMotion: false,
  audioEnabled: true,
};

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
    // Ignore storage quota / privacy errors
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number' &&
        parsed.mouseSensitivity >= 0.2 &&
        parsed.mouseSensitivity <= 2.5
          ? parsed.mouseSensitivity
          : DEFAULT_SETTINGS.mouseSensitivity,
      reduceMotion: Boolean(parsed.reduceMotion),
      audioEnabled:
        typeof parsed.audioEnabled === 'boolean'
          ? parsed.audioEnabled
          : DEFAULT_SETTINGS.audioEnabled,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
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
