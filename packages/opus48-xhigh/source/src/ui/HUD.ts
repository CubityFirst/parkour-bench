import { formatTime } from '../game/GameState';

/**
 * HUD - the minimal in-game overlay: crosshair, run timer, speed readout,
 * movement-state tag, best time, contextual hints, checkpoint toasts, a speed
 * vignette and the respawn flash. Pure DOM, driven by the Game each frame.
 */
export class HUD {
  private root: HTMLDivElement;
  private brand: HTMLDivElement;
  private crosshair: HTMLDivElement;
  private timerMain: HTMLSpanElement;
  private timerMs: HTMLSpanElement;
  private speedEl: HTMLDivElement;
  private stateEl: HTMLDivElement;
  private bestEl: HTMLElement;
  private hintEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private vignette: HTMLDivElement;
  private fade: HTMLDivElement;

  private toastTimer = 0;
  private currentHint = '';

  constructor(parent: HTMLElement) {
    this.brand = document.createElement('div');
    this.brand.className = 'corner-brand hidden';
    this.brand.innerHTML = 'ROOFTOP <span>FLOW</span>';
    parent.appendChild(this.brand);

    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.className = 'hidden';
    this.root.innerHTML = `
      <div class="vignette"></div>
      <div class="crosshair"></div>
      <div class="timer"><span class="t-main">0:00</span>.<span class="ms t-ms">000</span></div>
      <div class="hud-bl">
        <div class="speed">0<small>KM/H</small></div>
        <div class="section">RUN</div>
      </div>
      <div class="hud-br">BEST<br><b class="best">--:--</b></div>
      <div class="hint"></div>
      <div class="toast"></div>
    `;
    parent.appendChild(this.root);

    this.fade = document.createElement('div');
    this.fade.id = 'fade';
    parent.appendChild(this.fade);

    this.crosshair = this.root.querySelector('.crosshair')!;
    this.timerMain = this.root.querySelector('.t-main')!;
    this.timerMs = this.root.querySelector('.t-ms')!;
    this.speedEl = this.root.querySelector('.speed')!;
    this.stateEl = this.root.querySelector('.section')!;
    this.bestEl = this.root.querySelector('.best')!;
    this.hintEl = this.root.querySelector('.hint')!;
    this.toastEl = this.root.querySelector('.toast')!;
    this.vignette = this.root.querySelector('.vignette')!;
  }

  show() {
    this.root.classList.remove('hidden');
    this.brand.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
    this.brand.classList.add('hidden');
  }

  setTimer(seconds: number) {
    const { main, ms } = formatTime(seconds);
    this.timerMain.textContent = main;
    this.timerMs.textContent = ms;
  }

  setSpeed(kmh: number) {
    this.speedEl.innerHTML = `${kmh}<small>KM/H</small>`;
  }

  setState(label: string) {
    if (this.stateEl.textContent !== label) this.stateEl.textContent = label;
  }

  setBest(seconds: number | null) {
    if (seconds === null) {
      this.bestEl.textContent = '--:--';
    } else {
      const { main, ms } = formatTime(seconds);
      this.bestEl.textContent = `${main}.${ms}`;
    }
  }

  setCrosshairActive(active: boolean) {
    this.crosshair.classList.toggle('active', active);
  }

  setVignetteSpeed(on: boolean) {
    this.vignette.classList.toggle('speed', on);
  }

  showHint(text: string | null) {
    if (text === this.currentHint) return;
    this.currentHint = text ?? '';
    if (text) {
      // bold any [KEY] tokens
      this.hintEl.innerHTML = text.replace(/\[([^\]]+)\]/g, '<span class="kbd">$1</span>');
      this.hintEl.classList.add('show');
    } else {
      this.hintEl.classList.remove('show');
    }
  }

  toast(text: string) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTimer = 2.2;
  }

  flash() {
    this.fade.classList.add('show');
    // next frame remove to trigger fade-out
    requestAnimationFrame(() => {
      setTimeout(() => this.fade.classList.remove('show'), 60);
    });
  }

  update(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
  }
}
