export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  motion: number;
  fov: number;
  bloom: boolean;
  hands: boolean;
  audio: boolean;
}

const SETTINGS_KEY = 'rooftop-flow.settings';
const BEST_KEY = 'rooftop-flow.best';

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  motion: 1,
  fov: 78,
  bloom: true,
  hands: true,
  audio: true,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* storage disabled */ }
}

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const v = raw === null ? NaN : Number(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch { return null; }
}

export function saveBestTime(seconds: number) {
  try { localStorage.setItem(BEST_KEY, String(seconds)); } catch { /* storage disabled */ }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

/** Run-scoped stats shown on the finish screen. */
export class RunStats {
  time = 0;
  running = false;
  falls = 0;
  checkpoints = 0;
  topSpeed = 0;
  wallRuns = 0;
  vaults = 0;

  reset() {
    this.time = 0;
    this.running = false;
    this.falls = 0;
    this.checkpoints = 0;
    this.topSpeed = 0;
    this.wallRuns = 0;
    this.vaults = 0;
  }
}
