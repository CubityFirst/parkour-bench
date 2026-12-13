export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export type ParkourAction =
  | 'idle'
  | 'run'
  | 'sprint'
  | 'air'
  | 'slide'
  | 'wallrun'
  | 'vault'
  | 'mantle'
  | 'zipline';

export interface GameSettings {
  mouseSensitivity: number; // 0.25 .. 2.5, default 1.0
  reducedCameraMotion: boolean;
  muted: boolean;
}

export interface RunStats {
  elapsedTime: number;
  bestTime: number | null;
  isNewBest: boolean;
  respawns: number;
  maxSpeed: number;
  currentSection: number;
  totalSections: number;
  checkpointIndex: number;
  totalCheckpoints: number;
}

export interface ContextualPrompt {
  key: string;
  label: string;
  accent?: boolean;
}

export interface PlayerTelemetry {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  horizontalSpeed: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
  action: ParkourAction;
  wallSide: -1 | 0 | 1; // -1 = left wall, +1 = right wall
  canVault: boolean;
  canZipline: boolean;
  height: number;
  eyeHeight: number;
}

const SETTINGS_STORAGE_KEY = 'rooftop_flow_settings_v1';
const BEST_TIME_STORAGE_KEY = 'rooftop_flow_best_time_v1';

export function loadSettings(): GameSettings {
  const defaults: GameSettings = {
    mouseSensitivity: 1.0,
    reducedCameraMotion: false,
    muted: false,
  };
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number' && Number.isFinite(parsed.mouseSensitivity)
          ? Math.min(2.5, Math.max(0.25, parsed.mouseSensitivity))
          : defaults.mouseSensitivity,
      reducedCameraMotion: Boolean(parsed.reducedCameraMotion),
      muted: Boolean(parsed.muted),
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors (private browsing / quota).
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = window.localStorage.getItem(BEST_TIME_STORAGE_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    window.localStorage.setItem(BEST_TIME_STORAGE_KEY, seconds.toFixed(3));
  } catch {
    // Ignore storage errors.
  }
}

export function formatRunTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const hundredths = Math.floor((safe * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}
