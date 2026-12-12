export interface Settings {
  sensitivity: number; // 0.2 .. 3
  reducedMotion: boolean;
  volume: number; // 0..1
}

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const SETTINGS_KEY = 'rooftop-flow.settings';
const BEST_KEY = 'rooftop-flow.best';

export function loadSettings(): Settings {
  const def: Settings = { sensitivity: 1, reducedMotion: false, volume: 0.7 };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...def, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return def;
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export function loadBest(): number | null {
  try {
    const v = Number(localStorage.getItem(BEST_KEY));
    return v > 0 ? v : null;
  } catch { return null; }
}

export function saveBest(t: number): void {
  try { localStorage.setItem(BEST_KEY, String(t)); } catch { /* ignore */ }
}

export function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}
