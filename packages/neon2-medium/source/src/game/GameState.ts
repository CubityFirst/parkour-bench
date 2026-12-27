export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export type MovementAction =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'air'
  | 'slide'
  | 'wallrun-left'
  | 'wallrun-right'
  | 'vault'
  | 'mantle'
  | 'zipline';

export interface GameSettings {
  mouseSensitivity: number; // 0.3 to 2.5, default 1.0
  reducedMotion: boolean;
  masterVolume: number; // 0 to 1, default 0.7
}

export interface HudSnapshot {
  elapsedTime: number;
  speed: number; // m/s horizontal
  maxSpeed: number;
  action: MovementAction;
  sectionIndex: number;
  sectionName: string;
  checkpointIndex: number;
  totalCheckpoints: number;
  contextHint: string | null;
  actionPrompt: string | null;
  bestTime: number | null;
}

const SETTINGS_KEY = 'skyline_stride_settings_v1';
const BEST_TIME_KEY = 'skyline_stride_best_time_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  reducedMotion: false,
  masterVolume: 0.7,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number'
          ? Math.min(2.5, Math.max(0.3, parsed.mouseSensitivity))
          : DEFAULT_SETTINGS.mouseSensitivity,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_SETTINGS.reducedMotion,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.masterVolume))
          : DEFAULT_SETTINGS.masterVolume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors in private/restricted environments
  }
}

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

export function saveBestTime(seconds: number): number {
  const existing = loadBestTime();
  const best = existing === null ? seconds : Math.min(existing, seconds);
  try {
    localStorage.setItem(BEST_TIME_KEY, best.toFixed(3));
  } catch {
    // Ignore storage errors
  }
  return best;
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped % 1) * 100);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const cc = String(hundredths).padStart(2, '0');
  return `${mm}:${ss}.${cc}`;
}
