/** Run state: what screen we are on, how long the current run has taken. */

import { loadBestTime, saveBestTime } from '../core/Settings';

export const enum Phase {
  Loading = 'loading',
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}

export function formatTime(seconds: number): { main: string; ms: string } {
  const clamped = Math.max(0, seconds);
  const m = Math.floor(clamped / 60);
  const s = Math.floor(clamped % 60);
  const ms = Math.floor((clamped % 1) * 100);
  return {
    main: `${m}:${String(s).padStart(2, '0')}`,
    ms: `.${String(ms).padStart(2, '0')}`,
  };
}

export class GameState {
  phase: Phase = Phase.Loading;
  time = 0;
  running = false;
  deaths = 0;
  best: number | null = loadBestTime();
  /** True when the run that just finished set a new personal best. */
  lastWasRecord = false;
  lastTime = 0;

  startRun(): void {
    this.time = 0;
    this.deaths = 0;
    this.running = true;
    this.lastWasRecord = false;
  }

  tick(dt: number): void {
    if (this.running) this.time += dt;
  }

  finishRun(): void {
    this.running = false;
    this.lastTime = this.time;
    if (this.best === null || this.time < this.best) {
      this.best = this.time;
      this.lastWasRecord = true;
      saveBestTime(this.time);
    }
  }
}
