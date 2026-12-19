import { formatTime } from '../game/GameState';
import { MovementTelemetry } from '../player/PlayerPhysics';

export class HUD {
  private readonly root: HTMLDivElement;
  private readonly timerEl: HTMLDivElement;
  private readonly speedEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private toastTimer = 0;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud hidden';

    const crosshair = document.createElement('div');
    crosshair.className = 'crosshair';

    this.timerEl = document.createElement('div');
    this.timerEl.className = 'hud-timer';
    this.timerEl.textContent = '00:00.00';

    this.speedEl = document.createElement('div');
    this.speedEl.className = 'hud-speed';
    this.speedEl.textContent = '0.0 m/s';

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'hud-toast';

    this.hintEl = document.createElement('div');
    this.hintEl.className = 'hud-hint';

    this.root.append(crosshair, this.timerEl, this.speedEl, this.toastEl, this.hintEl);
    container.appendChild(this.root);
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    this.toastTimer = 2.2;
  }

  public update(elapsedTime: number, telemetry: MovementTelemetry, dt: number): void {
    this.timerEl.textContent = formatTime(elapsedTime);
    this.speedEl.textContent = `${telemetry.speed.toFixed(1)} m/s`;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove('visible');
      }
    }

    let hint = '';
    if (telemetry.canVault && !telemetry.vaulting) {
      hint = 'PRESS [E] TO VAULT';
    } else if (telemetry.wallRunning) {
      hint = 'PRESS [SPACE] TO WALL-JUMP';
    } else if (telemetry.canWallRun) {
      hint = 'HOLD [W] TO WALL-RUN';
    } else if (telemetry.sliding) {
      hint = 'SLIDING — [SPACE] TO JUMP';
    }
    this.hintEl.textContent = hint;
    this.hintEl.classList.toggle('visible', hint.length > 0);
  }
}
