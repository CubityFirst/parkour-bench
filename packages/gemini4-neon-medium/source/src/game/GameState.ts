export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

export type MovementState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'air'
  | 'slide'
  | 'wallrun_left'
  | 'wallrun_right'
  | 'vault'
  | 'mantle';

export interface GameSettings {
  sensitivity: number;
  reducedMotion: boolean;
  audioEnabled: boolean;
}

const BEST_TIME_KEY = 'rooftop_flow_best_time_v1';
const SETTINGS_KEY = 'rooftop_flow_settings_v1';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        sensitivity: typeof parsed.sensitivity === 'number' ? Math.min(2.5, Math.max(0.2, parsed.sensitivity)) : 1.0,
        reducedMotion: Boolean(parsed.reducedMotion),
        audioEnabled: parsed.audioEnabled !== false,
      };
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return {
    sensitivity: 1.0,
    reducedMotion: false,
    audioEnabled: true,
  };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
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

export function saveBestTime(seconds: number): boolean {
  const prev = loadBestTime();
  const isNewBest = prev === null || seconds < prev;
  if (isNewBest) {
    try {
      localStorage.setItem(BEST_TIME_KEY, seconds.toFixed(3));
    } catch {
      // Ignore storage errors
    }
  }
  return isNewBest;
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
