export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  mouseSensitivity: number;
  reduceMotion: boolean;
}

const BEST_TIME_KEY = 'rooftop-flow-best-time';
const SETTINGS_KEY = 'rooftop-flow-settings';

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    if (!raw) return null;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): boolean {
  const prev = loadBestTime();
  if (prev === null || seconds < prev) {
    try {
      localStorage.setItem(BEST_TIME_KEY, seconds.toFixed(3));
    } catch {
      // Ignore storage errors
    }
    return true;
  }
  return false;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        mouseSensitivity:
          typeof parsed.mouseSensitivity === 'number'
            ? Math.min(2.5, Math.max(0.2, parsed.mouseSensitivity))
            : 1.0,
        reduceMotion: Boolean(parsed.reduceMotion),
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    mouseSensitivity: 1.0,
    reduceMotion: false,
  };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped - Math.floor(clamped)) * 100);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const hh = String(hundredths).padStart(2, '0');
  return `${mm}:${ss}.${hh}`;
}
