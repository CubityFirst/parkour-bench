export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Multiplier on mouse look speed. */
  sensitivity: number;
  /** Reduces head bob, roll, FOV kick and landing shake. */
  reduceMotion: boolean;
}

const SETTINGS_KEY = 'rooftop-flow.settings';
const BEST_KEY = 'rooftop-flow.best-time';

export function loadSettings(): Settings {
  const fallback: Settings = { sensitivity: 1, reduceMotion: false };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      sensitivity: typeof parsed.sensitivity === 'number' ? parsed.sensitivity : fallback.sensitivity,
      reduceMotion: typeof parsed.reduceMotion === 'boolean' ? parsed.reduceMotion : fallback.reduceMotion,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage may be unavailable (private mode). Settings then last for this session only.
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    // Ignored: the best time just won't persist.
  }
}

/** Run timer. Only advances while the game is actively playing, so pausing stops it. */
export class RunTimer {
  private elapsed = 0;
  private running = false;

  reset(): void {
    this.elapsed = 0;
    this.running = false;
  }

  start(): void {
    this.running = true;
  }

  stop(): void {
    this.running = false;
  }

  tick(dt: number): void {
    if (this.running) this.elapsed += dt;
  }

  get seconds(): number {
    return this.elapsed;
  }
}

/** Formats seconds as m:ss.cc. */
export function formatTime(seconds: number): string {
  const totalCs = Math.floor(seconds * 100);
  const minutes = Math.floor(totalCs / 6000);
  const secs = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${minutes}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

/** Top-level run state: menu, playing, paused or finished. */
export class GameState {
  phase: Phase = 'menu';
}
