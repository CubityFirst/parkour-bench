// Central shared enums and small plain-data types used across modules.

export enum AppScreen {
  Menu = 'menu',
  Controls = 'controls',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}

export interface Settings {
  mouseSensitivity: number; // 0.5 - 3.0
  reduceCameraMotion: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  mouseSensitivity: 1.0,
  reduceCameraMotion: false,
};

export const SETTINGS_KEY = 'rooftop-flow-settings';
export const BEST_TIME_KEY = 'rooftop-flow-best-time';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore storage errors */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    return raw ? parseFloat(raw) : null;
  } catch {
    return null;
  }
}

export function saveBestTime(t: number) {
  try {
    localStorage.setItem(BEST_TIME_KEY, t.toString());
  } catch {
    /* ignore */
  }
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}
