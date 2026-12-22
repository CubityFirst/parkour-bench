export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number; // multiplier, 1 = default
  reducedMotion: boolean;
  volume: number; // 0..1
  autoSprint: boolean;
}

const SETTINGS_KEY = 'fleetfoot.settings.v1';
const BEST_KEY = 'fleetfoot.best.v1';

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reducedMotion: false,
  volume: 0.7,
  autoSprint: false,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      sensitivity: clamp(Number(parsed.sensitivity ?? 1) || 1, 0.2, 3),
      reducedMotion: Boolean(parsed.reducedMotion),
      volume: clamp(Number(parsed.volume ?? 0.7), 0, 1),
      autoSprint: Boolean(parsed.autoSprint),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable: settings simply do not persist */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    /* ignore */
  }
}

/** Per-run bookkeeping. */
export class RunState {
  time = 0;
  /** The clock starts on the first movement input so menus never cost time. */
  started = false;
  falls = 0;
  topSpeed = 0;

  reset(): void {
    this.time = 0;
    this.started = false;
    this.falls = 0;
    this.topSpeed = 0;
  }
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;
  const whole = Math.floor(rest);
  const hundredths = Math.floor((rest - whole) * 100);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
