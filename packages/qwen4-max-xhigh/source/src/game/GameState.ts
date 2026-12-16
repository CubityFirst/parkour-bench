export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  motion: 'full' | 'reduced';
  sound: boolean;
}

const SETTINGS_KEY = 'rooftopflow.settings';
const BEST_KEY = 'rooftopflow.best';

export const DEFAULT_SETTINGS: Settings = { sensitivity: 1, motion: 'full', sound: true };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      sensitivity: clamp(Number(parsed.sensitivity) || 1, 0.3, 3),
      motion: parsed.motion === 'reduced' ? 'reduced' : 'full',
      sound: parsed.sound !== false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* private mode etc. */
  }
}

export function loadBest(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function saveBest(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    /* ignore */
  }
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}
