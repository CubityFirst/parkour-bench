/** Player-adjustable options, persisted in localStorage. */
export interface Settings {
  /** Mouse sensitivity multiplier (1 = default). */
  sensitivity: number;
  /** Tone down bob, roll, FOV kick and shakes. */
  reduceMotion: boolean;
  /** Master volume 0..1. */
  volume: number;
}

const KEY = 'rooftop-flow-settings';

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reduceMotion: false,
  volume: 0.7,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      return {
        sensitivity: clamp(Number(parsed.sensitivity ?? 1), 0.2, 3),
        reduceMotion: Boolean(parsed.reduceMotion),
        volume: clamp(Number(parsed.volume ?? 0.7), 0, 1),
      };
    }
  } catch {
    /* storage unavailable: fall through to defaults */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}
