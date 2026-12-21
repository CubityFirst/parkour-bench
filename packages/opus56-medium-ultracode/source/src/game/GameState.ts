export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface RunResult {
  time: number;
  /** Best time including this run. */
  best: number;
  /** The best before this run, or null on a first finish. */
  previousBest: number | null;
  isRecord: boolean;
  falls: number;
  /** m/s */
  topSpeed: number;
}

/** Everything about the current attempt that is not physics. */
export class RunState {
  phase: GamePhase = 'menu';
  time = 0;
  /** The clock waits for the first real input. */
  started = false;
  falls = 0;
  topSpeed = 0;
  splits: number[] = [];

  resetRun(): void {
    this.time = 0;
    this.started = false;
    this.falls = 0;
    this.topSpeed = 0;
    this.splits = [];
  }
}

/** 83.456 -> "1:23.45" */
export function formatTime(seconds: number): string {
  const hundredths = Math.floor(seconds * 100 + 1e-6);
  const minutes = Math.floor(hundredths / 6000);
  const rest = hundredths % 6000;
  return `${minutes}:${String(Math.floor(rest / 100)).padStart(2, '0')}.${String(rest % 100).padStart(2, '0')}`;
}
