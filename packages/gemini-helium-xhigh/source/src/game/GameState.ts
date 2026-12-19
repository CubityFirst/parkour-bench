export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export type ParkourAction =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'airborne'
  | 'slide'
  | 'wallrun-left'
  | 'wallrun-right'
  | 'vault'
  | 'mantle'
  | 'zipline';

export interface GameSettings {
  mouseSensitivity: number; // 0.3 .. 2.5
  reduceMotion: boolean;
  muted: boolean;
  fov: number; // 75 .. 100
  bloom: boolean;
}

export interface CheckpointSplit {
  index: number;
  label: string;
  time: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  elapsedTime: number;
  bestTime: number | null;
  currentSection: string;
  checkpointIndex: number;
  totalCheckpoints: number;
  speed: number;
  action: ParkourAction;
  contextHint: string | null;
  checkpointToast: string | null;
  splits: CheckpointSplit[];
  pointerLocked: boolean;
  isNewBest: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  reduceMotion: false,
  muted: false,
  fov: 84,
  bloom: true,
};

const SETTINGS_KEY = 'rooftop-flow-settings-v1';
const BEST_TIME_KEY = 'rooftop-flow-best-time-v1';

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
      reduceMotion: Boolean(parsed.reduceMotion),
      muted: Boolean(parsed.muted),
      fov:
        typeof parsed.fov === 'number'
          ? Math.min(100, Math.max(70, parsed.fov))
          : DEFAULT_SETTINGS.fov,
      bloom: typeof parsed.bloom === 'boolean' ? parsed.bloom : DEFAULT_SETTINGS.bloom,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors (private browsing / restricted context)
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

export function saveBestTime(time: number): boolean {
  const prev = loadBestTime();
  if (prev === null || time < prev) {
    try {
      localStorage.setItem(BEST_TIME_KEY, String(time));
    } catch {
      // Ignore storage errors
    }
    return true;
  }
  return false;
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped - Math.floor(clamped)) * 100);
  const mStr = mins < 10 ? `0${mins}` : `${mins}`;
  const sStr = secs < 10 ? `0${secs}` : `${secs}`;
  const hStr = hundredths < 10 ? `0${hundredths}` : `${hundredths}`;
  return `${mStr}:${sStr}.${hStr}`;
}
