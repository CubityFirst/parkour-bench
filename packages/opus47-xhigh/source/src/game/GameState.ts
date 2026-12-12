export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export class GameState {
  phase: GamePhase = 'menu';
  runTime = 0;
  bestTime: number | null = null;
  bestKey = 'rooftop-flow.best-time.v1';

  loadBest(): void {
    try {
      const raw = localStorage.getItem(this.bestKey);
      if (raw != null) {
        const n = Number(raw);
        if (Number.isFinite(n) && n > 0) this.bestTime = n;
      }
    } catch {}
  }

  saveBest(time: number): boolean {
    if (this.bestTime == null || time < this.bestTime) {
      this.bestTime = time;
      try { localStorage.setItem(this.bestKey, String(time)); } catch {}
      return true;
    }
    return false;
  }
}
