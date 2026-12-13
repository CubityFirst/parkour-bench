export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

const BEST_TIME_KEY = 'rooftop-flow-best-time';

/** Run timing, phase and locally-persisted best time. */
export class GameState {
  phase: GamePhase = 'menu';
  runTime = 0;
  bestTime: number | null = null;

  constructor() {
    this.loadBest();
  }

  startRun(): void {
    this.phase = 'playing';
    this.runTime = 0;
  }

  tick(dt: number): void {
    if (this.phase === 'playing') this.runTime += dt;
  }

  finish(): number {
    this.phase = 'finished';
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      this.saveBest();
    }
    return this.runTime;
  }

  private loadBest(): void {
    try {
      const raw = localStorage.getItem(BEST_TIME_KEY);
      this.bestTime = raw !== null ? parseFloat(raw) : null;
      if (this.bestTime !== null && !isFinite(this.bestTime)) this.bestTime = null;
    } catch {
      this.bestTime = null;
    }
  }

  private saveBest(): void {
    try {
      if (this.bestTime !== null) localStorage.setItem(BEST_TIME_KEY, String(this.bestTime));
    } catch {
      /* ignore storage errors */
    }
  }

  static format(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${m}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }
}
