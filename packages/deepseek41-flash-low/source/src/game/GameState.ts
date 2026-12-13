export enum GameState {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}

export interface GameSettings {
  sensitivity: number;
  motion: 'full' | 'reduced' | 'off';
  volume: number;
}

const KEY = {
  best: 'rooftop-flow.best-time',
  settings: 'rooftop-flow.settings',
};

export const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1,
  motion: 'full',
  volume: 0.6,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(KEY.settings);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      sensitivity: typeof parsed.sensitivity === 'number' ? parsed.sensitivity : DEFAULT_SETTINGS.sensitivity,
      motion:
        parsed.motion === 'reduced' || parsed.motion === 'off' || parsed.motion === 'full'
          ? parsed.motion
          : DEFAULT_SETTINGS.motion,
      volume: typeof parsed.volume === 'number' ? parsed.volume : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: GameSettings): void {
  try {
    localStorage.setItem(KEY.settings, JSON.stringify(s));
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(KEY.best);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(KEY.best, String(seconds));
  } catch {
    /* ignore */
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
