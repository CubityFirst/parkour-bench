import { GameState } from '../game/GameState';

/**
 * Minimal in-game HUD: crosshair, run timer, speed readout, a checkpoint toast
 * and contextual control hints. Pure DOM — cheap and crisp.
 */
export class HUD {
  private root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private vignette: HTMLDivElement;

  private toastTimer = 0;
  private currentHintId: string | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.innerHTML = `
      <div class="crosshair"><span></span><span></span></div>
      <div class="hud-top">
        <div class="hud-timer">0:00.000</div>
        <div class="hud-speed">0 <small>km/h</small></div>
      </div>
      <div class="hud-toast"></div>
      <div class="hud-hint"></div>
      <div class="speed-vignette"></div>
    `;
    parent.appendChild(this.root);

    this.timerEl = this.root.querySelector('.hud-timer')!;
    this.speedEl = this.root.querySelector('.hud-speed')!;
    this.toastEl = this.root.querySelector('.hud-toast')!;
    this.hintEl = this.root.querySelector('.hud-hint')!;
    this.vignette = this.root.querySelector('.speed-vignette')!;
    this.setVisible(false);
  }

  setVisible(v: boolean): void {
    this.root.style.display = v ? 'block' : 'none';
  }

  update(time: number, speed: number, speedFrac: number, dt: number): void {
    this.timerEl.textContent = GameState.formatTime(time);
    // Convert m/s to a punchy km/h readout.
    this.speedEl.innerHTML = `${Math.round(speed * 3.6)} <small>km/h</small>`;
    this.vignette.style.opacity = (speedFrac * 0.5).toFixed(2);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove('show');
      }
    }
  }

  showToast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTimer = 2.2;
  }

  /** Show/replace the contextual hint; pass null id to clear. */
  setHint(id: string | null, text: string): void {
    if (id === this.currentHintId) return;
    this.currentHintId = id;
    if (id === null) {
      this.hintEl.classList.remove('show');
    } else {
      this.hintEl.textContent = text;
      this.hintEl.classList.add('show');
    }
  }

  dispose(): void {
    this.root.remove();
  }
}
