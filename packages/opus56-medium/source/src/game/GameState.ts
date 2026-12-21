export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

/** Phase, run clock and splits. No rendering and no input. */
export class GameState {
  phase: Phase = 'menu';
  time = 0;
  /** The clock waits for the runner's first move. */
  running = false;
  falls = 0;
  splits: number[] = [];

  resetRun(): void {
    this.time = 0;
    this.running = false;
    this.falls = 0;
    this.splits = [];
  }
}

export function formatTime(seconds: number): string {
  const cs = Math.floor(seconds * 100 + 1e-6);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${Math.floor(cs / 6000)}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}
