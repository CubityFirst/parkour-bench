import { GameState } from '../game/GameState';

/** In-game heads-up display: crosshair, timer, speed, hints and toasts. */
export class HUD {
  readonly root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private toastTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="crosshair"></div>
      <div class="hud-top">
        <div class="timer" id="hud-timer">0:00.00</div>
      </div>
      <div class="hud-bottom">
        <div class="speed" id="hud-speed">0 <span>km/h</span></div>
        <div class="hint" id="hud-hint"></div>
      </div>
      <div class="toast" id="hud-toast"></div>
    `;
    parent.appendChild(this.root);
    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.speedEl = this.root.querySelector('#hud-speed')!;
    this.hintEl = this.root.querySelector('#hud-hint')!;
    this.toastEl = this.root.querySelector('#hud-toast')!;
  }

  show(visible: boolean): void {
    this.root.style.display = visible ? 'block' : 'none';
  }

  update(state: GameState, speed: number, dt: number): void {
    this.timerEl.textContent = GameState.format(state.runTime);
    // Convert m/s to a punchy "km/h"-ish readout.
    this.speedEl.innerHTML = `${Math.round(speed * 3.6)} <span>km/h</span>`;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('visible');
    }
  }

  setHint(text: string): void {
    if (this.hintEl.textContent !== text) this.hintEl.textContent = text;
  }

  toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('visible');
    this.toastTimer = 2.2;
  }

  dispose(): void {
    this.root.remove();
  }
}
