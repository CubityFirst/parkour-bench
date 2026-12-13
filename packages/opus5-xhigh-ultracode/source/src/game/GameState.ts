import { loadBestTime, saveBestTime } from './Settings';

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

/** Run state: timer, checkpoint progress and the locally stored best time. */
export class GameState {
  phase: Phase = 'menu';
  runTime = 0;
  checkpointIndex = -1;
  bestTime: number | null = loadBestTime();
  lastTime: number | null = null;
  isNewBest = false;
  respawns = 0;

  startRun(): void {
    this.phase = 'playing';
    this.runTime = 0;
    this.checkpointIndex = -1;
    this.isNewBest = false;
    this.respawns = 0;
  }

  tick(dt: number): void {
    if (this.phase === 'playing') this.runTime += dt;
  }

  finish(): void {
    this.phase = 'finished';
    this.lastTime = this.runTime;
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      this.isNewBest = true;
      saveBestTime(this.runTime);
    }
  }
}

/** mm:ss.mmm */
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}
