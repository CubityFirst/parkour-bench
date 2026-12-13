import { GameState } from '../game/GameState';

export class HUD {
  private root: HTMLElement;
  private timerEl: HTMLElement;
  private speedEl: HTMLElement;
  private checkpointEl: HTMLElement;
  private hintEl: HTMLElement;
  private checkpointTimeout: number | null = null;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud hidden';
    this.root.innerHTML = `
      <div class="hud-crosshair"></div>
      <div class="hud-top-left">
        <div class="hud-label">TIME</div>
        <div class="hud-timer" id="hud-timer">00:00.00</div>
      </div>
      <div class="hud-top-right">
        <div class="hud-label">SPEED</div>
        <div class="hud-speed" id="hud-speed">0.0 <span class="hud-unit">m/s</span></div>
      </div>
      <div class="hud-checkpoint hidden" id="hud-checkpoint">CHECKPOINT REACHED</div>
      <div class="hud-hint hidden" id="hud-hint"></div>
    `;
    container.appendChild(this.root);

    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.speedEl = this.root.querySelector('#hud-speed')!;
    this.checkpointEl = this.root.querySelector('#hud-checkpoint')!;
    this.hintEl = this.root.querySelector('#hud-hint')!;
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  public update(elapsedTime: number, speed: number, hint: string | null): void {
    this.timerEl.textContent = GameState.formatTime(elapsedTime);
    this.speedEl.innerHTML = `${speed.toFixed(1)} <span class="hud-unit">m/s</span>`;

    if (hint) {
      this.hintEl.textContent = hint;
      this.hintEl.classList.remove('hidden');
    } else {
      this.hintEl.classList.add('hidden');
    }
  }

  public showCheckpointNotification(name: string): void {
    this.checkpointEl.textContent = `CHECKPOINT · ${name}`;
    this.checkpointEl.classList.remove('hidden');
    if (this.checkpointTimeout !== null) {
      window.clearTimeout(this.checkpointTimeout);
    }
    this.checkpointTimeout = window.setTimeout(() => {
      this.checkpointEl.classList.add('hidden');
    }, 2400);
  }
}
