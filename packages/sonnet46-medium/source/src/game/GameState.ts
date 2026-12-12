export type Phase = 'menu' | 'controls' | 'playing' | 'paused' | 'finished';

export class GameState {
  phase: Phase = 'menu';
  timer = 0;
  bestTime = Infinity;
  checkpointIndex = 0;
  sensitivity = 0.002;
  reducedMotion = false;

  loadBest() {
    const v = localStorage.getItem('rf_best');
    if (v) this.bestTime = parseFloat(v);
  }

  saveBest(t: number) {
    if (t < this.bestTime) {
      this.bestTime = t;
      localStorage.setItem('rf_best', String(t));
    }
  }

  formatTime(s: number) {
    if (!isFinite(s)) return '--:--.---';
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toFixed(3).padStart(6, '0')}`;
  }
}
