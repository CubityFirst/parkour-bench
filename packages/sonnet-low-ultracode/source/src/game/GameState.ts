/** GameState - high level state machine values, user settings and the locally stored best time. */

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  sensitivity: number;
  reduceMotion: boolean;
  muted: boolean;
}

const SETTINGS_KEY = 'rooftop-flow.settings.v1';
const BEST_KEY = 'rooftop-flow.best.v1';

const DEFAULTS: Settings = { sensitivity: 1, reduceMotion: false, muted: false };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch { /* storage unavailable */ }
  return { ...DEFAULTS };
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export function loadBest(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw) { const v = parseFloat(raw); if (isFinite(v) && v > 0) return v; }
  } catch { /* ignore */ }
  return null;
}

export function saveBest(t: number): void {
  try { localStorage.setItem(BEST_KEY, String(t)); } catch { /* ignore */ }
}

export function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}

/** State of the current run (timer + stats). */
export class RunState {
  time = 0;
  started = false;
  falls = 0;
  reset(): void { this.time = 0; this.started = false; this.falls = 0; }
}
