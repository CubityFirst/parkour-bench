import type { GamePhase, Settings } from '../types';

const BEST_KEY = 'rooftop-flow.best';
const SETTINGS_KEY = 'rooftop-flow.settings';

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  sensitivity: 1,
  reducedMotion: false,
  volume: 0.7,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Format seconds as M:SS.mmm. */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const totalMs = Math.round(seconds * 1000);
  const minutes = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${minutes}:${secs < 10 ? '0' : ''}${secs}.${ms < 10 ? '00' : ms < 100 ? '0' : ''}${ms}`;
}

/** Load settings from localStorage, falling back to defaults for anything missing or invalid. */
export function loadSettings(): Settings {
  const settings: Settings = { ...DEFAULT_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings> | null;
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)) {
          settings.sensitivity = clamp(parsed.sensitivity, 0.2, 3);
        }
        if (typeof parsed.reducedMotion === 'boolean') settings.reducedMotion = parsed.reducedMotion;
        if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
          settings.volume = clamp(parsed.volume, 0, 1);
        }
      }
    }
  } catch {
    // Storage unavailable or corrupt: defaults are fine.
  }
  return settings;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore (private mode / quota).
  }
}

/** Best completion time in seconds, or null if the level has never been finished. */
export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    // Ignore.
  }
}

/** Phase, run timer, respawn counter and best-time bookkeeping for one play session. */
export class GameState {
  phase: GamePhase = 'menu';
  /** Run time in seconds; advances by the fixed step while playing. */
  time = 0;
  respawns = 0;
  best: number | null = loadBestTime();

  resetRun(): void {
    this.time = 0;
    this.respawns = 0;
  }

  /** Record a finished run. Returns the (possibly updated) best time and whether it is new. */
  recordFinish(): { best: number; isNewBest: boolean } {
    const previous = loadBestTime();
    const isNewBest = previous === null || this.time < previous;
    const best = isNewBest ? this.time : (previous as number);
    if (isNewBest) saveBestTime(best);
    this.best = best;
    return { best, isNewBest };
  }
}
