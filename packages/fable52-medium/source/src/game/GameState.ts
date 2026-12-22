export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2 .. 3. */
  sensitivity: number;
  /** When true, head bob / roll / FOV changes are strongly reduced. */
  reducedMotion: boolean;
}

const SETTINGS_KEY = 'dawnline.settings';
const BEST_KEY = 'dawnline.bestTime';

export function loadSettings(): Settings {
  const settings: Settings = { sensitivity: 1, reducedMotion: false };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      if (typeof parsed.sensitivity === 'number' && isFinite(parsed.sensitivity)) {
        settings.sensitivity = Math.min(3, Math.max(0.2, parsed.sensitivity));
      }
      if (typeof parsed.reducedMotion === 'boolean') settings.reducedMotion = parsed.reducedMotion;
    }
  } catch {
    // Storage unavailable or corrupt: fall back to defaults.
  }
  return settings;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore: settings simply will not persist.
  }
}

export function loadBestTime(): number | null {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return isFinite(value) && value > 0 ? value : null;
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
  const total = Math.max(0, Math.floor(seconds * 100));
  const m = Math.floor(total / 6000);
  const s = Math.floor(total / 100) % 60;
  const c = total % 100;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(m)}:${pad(s)}.${pad(c)}`;
}
