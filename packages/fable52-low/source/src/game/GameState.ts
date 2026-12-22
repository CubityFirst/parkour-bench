/** Game flow state and the small bits of data that persist between sessions. */
export type GameState = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2 – 3. */
  sensitivity: number;
  /** When true, head bob, roll and FOV kick are strongly reduced. */
  reducedMotion: boolean;
}

const SETTINGS_KEY = 'loftline.settings.v1';
const BEST_KEY = 'loftline.best.v1';

export function loadSettings(): Settings {
  const s: Settings = { sensitivity: 1, reducedMotion: false };
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    if (typeof raw.sensitivity === 'number' && isFinite(raw.sensitivity)) {
      s.sensitivity = Math.min(3, Math.max(0.2, raw.sensitivity));
    }
    if (typeof raw.reducedMotion === 'boolean') s.reducedMotion = raw.reducedMotion;
  } catch {
    // Storage unavailable or corrupt: fall back to defaults.
  }
  return s;
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Ignore: settings simply will not persist.
  }
}

export function loadBestTime(): number | null {
  try {
    const v = Number(localStorage.getItem(BEST_KEY));
    return isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    // Ignore.
  }
}

export function formatTime(seconds: number): string {
  const cs = Math.floor(seconds * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor(cs / 100) % 60;
  const c = cs % 100;
  return `${m}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}
