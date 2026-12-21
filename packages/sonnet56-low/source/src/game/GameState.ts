export type Mode = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings { sensitivity: number; motion: boolean; }

const BEST = 'vermilion-line.best';
const SETTINGS = 'vermilion-line.settings';

function read<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; }
  catch { return null; }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

export class GameState {
  mode: Mode = 'menu';
  time = 0;
  falls = 0;
  best: number | null = read<number>(BEST);
  settings: Settings = { sensitivity: 1, motion: true, ...read<Partial<Settings>>(SETTINGS) };

  saveSettings(): void { write(SETTINGS, this.settings); }

  /** Records a finish and returns true when it beats the stored best. */
  finish(): boolean {
    const record = this.best === null || this.time < this.best;
    if (record) { this.best = this.time; write(BEST, this.time); }
    return record;
  }
}

export function formatTime(t: number): string {
  const c = Math.floor(t * 100);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(Math.floor(c / 6000))}:${two(Math.floor(c / 100) % 60)}.${two(c % 100)}`;
}
