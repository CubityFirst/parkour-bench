import { GameState } from '../game/GameState';

export class HUD {
  private hud = document.getElementById('hud')!;
  private timerEl = document.getElementById('hud-timer')!;
  private checkpointEl = document.getElementById('hud-checkpoint')!;
  private hintEl = document.getElementById('hud-hint')!;
  private crosshair = document.getElementById('crosshair')!;
  private checkpointTimeout: number | undefined;

  show() {
    this.hud.classList.remove('hidden');
    this.crosshair.classList.add('visible');
  }

  hide() {
    this.hud.classList.add('hidden');
    this.crosshair.classList.remove('visible');
  }

  updateTimer(state: GameState) {
    this.timerEl.textContent = GameState.formatTime(state.elapsed);
  }

  flashCheckpoint() {
    this.checkpointEl.textContent = 'CHECKPOINT';
    this.checkpointEl.classList.remove('hidden');
    this.checkpointEl.classList.add('show');
    window.clearTimeout(this.checkpointTimeout);
    this.checkpointTimeout = window.setTimeout(() => {
      this.checkpointEl.classList.remove('show');
    }, 1400);
  }

  setHint(text: string) {
    this.hintEl.textContent = text;
  }
}
