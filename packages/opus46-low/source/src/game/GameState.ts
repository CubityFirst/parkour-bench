export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export class GameState {
  phase: GamePhase = 'menu';
  timer = 0;
  bestTime: number | null = null;
  currentCheckpoint = 0;
  sensitivity = 0.002;
  camMotion = 0.7;

  constructor() {
    const saved = localStorage.getItem('rf-best');
    if (saved) this.bestTime = parseFloat(saved);
    const sens = localStorage.getItem('rf-sens');
    if (sens) this.sensitivity = parseFloat(sens);
  }

  saveBest(time: number) {
    if (this.bestTime === null || time < this.bestTime) {
      this.bestTime = time;
      localStorage.setItem('rf-best', time.toString());
    }
  }

  formatTime(t: number): string {
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const ms = Math.floor((t % 1) * 1000);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
  }
}
