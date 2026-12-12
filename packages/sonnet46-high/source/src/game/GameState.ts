export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface CheckpointData {
  position: { x: number; y: number; z: number };
  index: number;
}

export class GameState {
  phase: GamePhase = 'menu';
  currentCheckpoint = 0;
  checkpoints: CheckpointData[] = [];
  startTime = 0;
  elapsedTime = 0;
  bestTime: number | null = null;
  mouseSensitivity = 0.002;
  reducedMotion = false;

  constructor() {
    const saved = localStorage.getItem('rooftopflow_best');
    if (saved) this.bestTime = parseFloat(saved);
  }

  startRun() {
    this.phase = 'playing';
    this.startTime = performance.now();
    this.currentCheckpoint = 0;
  }

  activateCheckpoint(index: number) {
    if (index > this.currentCheckpoint) {
      this.currentCheckpoint = index;
    }
  }

  finish() {
    this.phase = 'finished';
    this.elapsedTime = (performance.now() - this.startTime) / 1000;
    if (this.bestTime === null || this.elapsedTime < this.bestTime) {
      this.bestTime = this.elapsedTime;
      localStorage.setItem('rooftopflow_best', String(this.bestTime));
    }
  }

  getElapsed(): number {
    if (this.phase === 'playing') {
      return (performance.now() - this.startTime) / 1000;
    }
    return this.elapsedTime;
  }

  formatTime(t: number): string {
    const m = Math.floor(t / 60);
    const s = (t % 60).toFixed(2).padStart(5, '0');
    return m > 0 ? `${m}:${s}` : s;
  }
}
