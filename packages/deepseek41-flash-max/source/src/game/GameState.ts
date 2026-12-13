export type GamePhase = 'loading' | 'menu' | 'playing' | 'paused' | 'respawning' | 'complete';

export interface Settings {
  sensitivity: number;
  reducedMotion: boolean;
  sound: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
  sound: true,
};

const SETTINGS_KEY = 'rooftop-flow.settings.v1';
const BEST_KEY = 'rooftop-flow.best.v1';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      sensitivity:
        typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)
          ? Math.min(2.5, Math.max(0.3, parsed.sensitivity))
          : DEFAULT_SETTINGS.sensitivity,
      reducedMotion: parsed.reducedMotion === true,
      sound: parsed.sound !== false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* localStorage may be unavailable in private browsing */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(time: number): void {
  try {
    localStorage.setItem(BEST_KEY, time.toFixed(3));
  } catch {
    /* ignore */
  }
}

export interface RunState {
  time: number;
  falls: number;
  checkpointIndex: number;
  checkpointCount: number;
  finished: boolean;
}

export const makeRunState = (checkpointCount: number): RunState => ({
  time: 0,
  falls: 0,
  checkpointIndex: 0,
  checkpointCount,
  finished: false,
});
