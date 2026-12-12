import { GameState } from '../game/GameState';

/** Minimal in-game HUD: timer, checkpoint flash, contextual hints, crosshair, speed readout. */
export class HUD {
  private readonly hud = document.getElementById('hud') as HTMLElement;
  private readonly timerEl = document.getElementById('hud-timer') as HTMLElement;
  private readonly checkpointEl = document.getElementById('hud-checkpoint') as HTMLElement;
  private readonly hintEl = document.getElementById('hud-hint') as HTMLElement;
  private readonly crosshairEl = document.getElementById('crosshair') as HTMLElement;
  private readonly speedEl = document.getElementById('speed-fov-indicator') as HTMLElement;

  private checkpointTimer = 0;
  private hintTimer = 0;

  show(): void {
    this.hud.classList.remove('hidden');
    this.crosshairEl.classList.add('visible');
  }

  hide(): void {
    this.hud.classList.add('hidden');
    this.crosshairEl.classList.remove('visible');
  }

  setTimer(seconds: number): void {
    this.timerEl.textContent = GameState.formatTime(seconds);
  }

  setSpeed(metersPerSecond: number): void {
    this.speedEl.textContent = `${metersPerSecond.toFixed(1)} m/s`;
  }

  flashCheckpoint(): void {
    this.checkpointEl.textContent = 'CHECKPOINT';
    this.checkpointEl.classList.add('show');
    this.checkpointTimer = 1.6;
  }

  showHint(text: string, duration = 4): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.add('show');
    this.hintTimer = duration;
  }

  update(dt: number): void {
    if (this.checkpointTimer > 0) {
      this.checkpointTimer -= dt;
      if (this.checkpointTimer <= 0) this.checkpointEl.classList.remove('show');
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintEl.classList.remove('show');
    }
  }
}
