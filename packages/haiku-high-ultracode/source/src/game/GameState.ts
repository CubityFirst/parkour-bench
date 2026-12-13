export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

const BEST_KEY = 'rooftop-flow-best-ms';

/** Best completion time in milliseconds, or null if the level has never been finished. */
export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveBestTime(ms: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(Math.round(ms)));
  } catch {
    // Ignore storage failures.
  }
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

/** Formats milliseconds as mm:ss.cc. */
export function formatTime(ms: number | null): string {
  if (ms === null) return '--';
  const total = Math.max(0, ms);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const centiseconds = Math.floor((total % 1000) / 10);
  return `${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`;
}
