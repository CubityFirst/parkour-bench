export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Settings {
  mouseSensitivity: number;
  reducedMotion: boolean;
}

export class GameState {
  phase: Phase = 'menu';
  elapsedMs = 0;
  bestMs: number | null = null;
  checkpointIndex = 0;

  settings: Settings = {
    mouseSensitivity: 0.002,
    reducedMotion: false,
  };

  constructor() {
    const saved = localStorage.getItem('rf_best');
    if (saved) this.bestMs = parseFloat(saved);
    const sens = localStorage.getItem('rf_sens');
    if (sens) this.settings.mouseSensitivity = parseFloat(sens);
  }

  saveBest() {
    localStorage.setItem('rf_best', String(this.elapsedMs));
    this.bestMs = this.elapsedMs;
  }

  saveSens() {
    localStorage.setItem('rf_sens', String(this.settings.mouseSensitivity));
  }

  formatTime(ms: number): string {
    const s = Math.floor(ms / 1000);
    const cents = Math.floor((ms % 1000) / 10);
    return `${s}.${String(cents).padStart(2, '0')}`;
  }
}
