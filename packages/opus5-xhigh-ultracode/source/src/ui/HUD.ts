import { formatTime } from '../game/GameState';
import { CFG } from '../player/PlayerConfig';
import type { MoveMode } from '../player/PlayerState';

export interface HudFrame {
  time: number;
  speed: number;
  mode: MoveMode;
  checkpoint: number;
  checkpointTotal: number;
  fps: number;
  showSpeed: boolean;
  showFps: boolean;
  canVault: boolean;
}

const MODE_LABEL: Partial<Record<MoveMode, string>> = {
  slide: 'slide',
  wallrun: 'wall run',
  vault: 'vault',
  mantle: 'climb',
};

/** Minimal in-game overlay: crosshair, timer, speed, hints and toasts. */
export class HUD {
  readonly root = document.createElement('div');
  private timerEl: HTMLElement;
  private metaEl: HTMLElement;
  private speedEl: HTMLElement;
  private speedValue: HTMLElement;
  private speedBar: HTMLElement;
  private stateTag: HTMLElement;
  private hintEl: HTMLElement;
  private toastEl: HTMLElement;
  private toastLabel: HTMLElement;
  private toastSub: HTMLElement;
  private crosshair: HTMLElement;
  private flash: HTMLElement;
  private fpsEl: HTMLElement;
  private hintTimer = 0;
  private toastTimer = 0;

  constructor(parent: HTMLElement) {
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="vignette"></div>
      <div class="crosshair"></div>
      <div class="timer"><span class="main">00:00</span><span class="ms">.000</span></div>
      <div class="meta"></div>
      <div class="speed">
        <div class="value">0</div>
        <div class="unit">km/h</div>
        <div class="bar"><i></i></div>
      </div>
      <div class="state-tag"></div>
      <div class="hint"></div>
      <div class="toast"><div class="label"></div><div class="sub"></div></div>
      <div class="fall-flash"></div>
      <div class="fps"></div>
    `;
    parent.appendChild(this.root);
    const q = <T extends HTMLElement>(sel: string): T => this.root.querySelector(sel) as T;
    this.timerEl = q('.timer');
    this.metaEl = q('.meta');
    this.speedEl = q('.speed');
    this.speedValue = q('.speed .value');
    this.speedBar = q('.speed .bar i');
    this.stateTag = q('.state-tag');
    this.hintEl = q('.hint');
    this.toastEl = q('.toast');
    this.toastLabel = q('.toast .label');
    this.toastSub = q('.toast .sub');
    this.crosshair = q('.crosshair');
    this.flash = q('.fall-flash');
    this.fpsEl = q('.fps');
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('visible', visible);
  }

  private metaHtml = '';

  update(dt: number, f: HudFrame): void {
    const text = formatTime(f.time);
    const dot = text.lastIndexOf('.');
    (this.timerEl.firstElementChild as HTMLElement).textContent = text.slice(0, dot);
    (this.timerEl.lastElementChild as HTMLElement).textContent = text.slice(dot);

    // innerHTML re-parses and rebuilds two elements; only pay for it when the
    // checkpoint actually changes rather than on every rendered frame.
    const meta = `<span>checkpoint <b>${Math.max(0, f.checkpoint + 1)}</b> / ${f.checkpointTotal}</span>`;
    if (meta !== this.metaHtml) {
      this.metaHtml = meta;
      this.metaEl.innerHTML = meta;
    }

    this.speedEl.style.display = f.showSpeed ? '' : 'none';
    if (f.showSpeed) {
      this.speedValue.textContent = String(Math.round(f.speed * 3.6));
      const pct = Math.min(f.speed / (CFG.slideBoost * 1.05), 1) * 100;
      this.speedBar.style.width = `${pct.toFixed(1)}%`;
    }

    const label = MODE_LABEL[f.mode];
    this.stateTag.textContent = label ? label : '';
    this.stateTag.classList.toggle('on', Boolean(label));

    this.crosshair.classList.toggle('action', f.canVault);

    this.fpsEl.style.display = f.showFps ? '' : 'none';
    if (f.showFps) this.fpsEl.textContent = `${Math.round(f.fps)} FPS`;

    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintEl.classList.remove('on');
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('on');
    }
  }

  showHint(text: string, seconds = 5): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.add('on');
    this.hintTimer = seconds;
  }

  hideHint(): void {
    this.hintTimer = 0;
    this.hintEl.classList.remove('on');
  }

  showToast(label: string, sub = '', seconds = 2.2): void {
    this.toastLabel.textContent = label;
    this.toastSub.textContent = sub;
    this.toastEl.classList.add('on');
    this.toastTimer = seconds;
  }

  flashFall(): void {
    this.flash.classList.add('on');
    window.setTimeout(() => this.flash.classList.remove('on'), 90);
  }
}
