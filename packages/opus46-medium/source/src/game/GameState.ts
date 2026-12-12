export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export class GameState {
  phase: GamePhase = 'menu';
  timer = 0;
  bestTime: number | null = null;
  currentCheckpoint = 0;
  mouseSensitivity = 0.002;
  cameraMotion = 0.7;

  constructor() {
    const saved = localStorage.getItem('rooftop-flow-best');
    if (saved) this.bestTime = parseFloat(saved);
  }

  resetRun() {
    this.timer = 0;
    this.currentCheckpoint = 0;
  }

  saveBest(time: number) {
    if (this.bestTime === null || time < this.bestTime) {
      this.bestTime = time;
      localStorage.setItem('rooftop-flow-best', time.toString());
    }
  }

  formatTime(t: number): string {
    const mins = Math.floor(t / 60);
    const secs = t % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(3)}`;
  }
}
