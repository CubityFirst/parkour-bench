export type GamePhase = 'menu' | 'controls' | 'playing' | 'paused' | 'finished';

const BEST_TIME_KEY = 'rooftop-flow-best-time';

export class GameState {
  phase: GamePhase = 'menu';
  elapsed = 0;
  running = false;

  startRun() {
    this.elapsed = 0;
    this.running = true;
  }

  tick(dt: number) {
    if (this.running) this.elapsed += dt;
  }

  stopRun() {
    this.running = false;
  }

  getBestTime(): number | null {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    return raw ? parseFloat(raw) : null;
  }

  saveBestTime(time: number): number {
    const best = this.getBestTime();
    if (best === null || time < best) {
      localStorage.setItem(BEST_TIME_KEY, time.toFixed(2));
      return time;
    }
    return best;
  }

  static formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds - m * 60;
    return `${m.toString().padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
  }
}
