/**
 * Settings - player preferences and the best time, persisted in localStorage.
 */

export type CameraMotion = 'full' | 'reduced';

export interface Settings {
  sensitivity: number;
  cameraMotion: CameraMotion;
  bloom: boolean;
  volume: number;
}

const KEY = 'rooftop-flow.settings.v1';
const BEST_KEY = 'rooftop-flow.best.v1';

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1.0,
  cameraMotion: 'full',
  bloom: true,
  volume: 0.8,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      sensitivity: typeof parsed.sensitivity === 'number' ? clamp(parsed.sensitivity, 0.2, 3) : DEFAULT_SETTINGS.sensitivity,
      cameraMotion: parsed.cameraMotion === 'reduced' ? 'reduced' : 'full',
      bloom: typeof parsed.bloom === 'boolean' ? parsed.bloom : DEFAULT_SETTINGS.bloom,
      volume: typeof parsed.volume === 'number' ? clamp(parsed.volume, 0, 1) : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable (private mode) - preferences simply won't persist */
  }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function saveBestTime(time: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(time));
  } catch {
    /* ignore */
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total - Math.floor(total)) * 1000);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}
