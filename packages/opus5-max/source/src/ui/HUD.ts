/**
 * In-game HUD: crosshair, run timer, speed read-out, contextual hints and
 * checkpoint toasts. Plain DOM — cheap, crisp at any resolution, and it keeps
 * text out of the 3D scene.
 */

import { MoveState } from '../player/PlayerController';
import { formatTime } from '../game/GameState';

export interface HudFrame {
  time: number;
  speed: number;
  maxSpeed: number;
  state: MoveState;
  prompt: '' | 'vault' | 'mantle' | 'wallrun';
  section: string;
  checkpointsReached: number;
  checkpointsTotal: number;
  fps: number;
}

const STATE_LABEL: Record<number, string> = {
  [MoveState.Slide]: 'SLIDE',
  [MoveState.WallRun]: 'WALL RUN',
  [MoveState.Vault]: 'VAULT',
  [MoveState.Mantle]: 'CLIMB',
};

export class HUD {
  private readonly root: HTMLDivElement;
  private readonly timerEl: HTMLDivElement;
  private readonly sectionEl: HTMLDivElement;
  private readonly speedNum: HTMLSpanElement;
  private readonly speedFill: HTMLDivElement;
  private readonly speedo: HTMLDivElement;
  private readonly stateEl: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly crosshair: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;
  private readonly speedlines: HTMLDivElement;
  private readonly fpsEl: HTMLDivElement;
  private readonly cornerEl: HTMLDivElement;
  private readonly lockEl: HTMLDivElement;

  private hintTimer = 0;
  private flashAmount = 0;
  private flashDecay = 2.5;

  constructor(parent: HTMLElement) {
    const root = document.createElement('div');
    root.id = 'hud';
    root.innerHTML = `
      <div class="vignette"></div>
      <div class="speedlines"></div>
      <div class="crosshair"><i class="dot"></i><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i></div>
      <div class="timer"><span class="main">0:00</span><span class="ms">.00</span></div>
      <div class="section-label"></div>
      <div class="speedo">
        <div><span class="num">0</span><span class="unit">km/h</span></div>
        <div class="bar"><div class="fill"></div></div>
        <div class="state"></div>
      </div>
      <div class="hud-corner"></div>
      <div class="hint"></div>
      <div class="toast"><div class="big"></div><div class="sub"></div></div>
      <div class="fps"></div>
      <div class="lock-prompt">Click to capture the mouse</div>
      <div class="flash"></div>
    `;
    parent.appendChild(root);
    this.root = root;

    const q = <T extends HTMLElement>(sel: string): T => root.querySelector(sel) as T;
    this.timerEl = q('.timer');
    this.sectionEl = q('.section-label');
    this.speedNum = q('.speedo .num');
    this.speedFill = q('.speedo .fill');
    this.speedo = q('.speedo');
    this.stateEl = q('.speedo .state');
    this.hintEl = q('.hint');
    this.toastEl = q('.toast');
    this.crosshair = q('.crosshair');
    this.flashEl = q('.flash');
    this.speedlines = q('.speedlines');
    this.fpsEl = q('.fps');
    this.cornerEl = q('.hud-corner');
    this.lockEl = q('.lock-prompt');
  }

  setActive(active: boolean): void {
    this.root.classList.toggle('active', active);
  }

  /** Shown while a run is live but the mouse is not captured. */
  setLockPrompt(show: boolean): void {
    this.lockEl.classList.toggle('show', show);
  }

  setFpsVisible(v: boolean): void {
    this.fpsEl.style.display = v ? 'block' : 'none';
  }

  update(dt: number, f: HudFrame): void {
    const t = formatTime(f.time);
    (this.timerEl.firstElementChild as HTMLElement).textContent = t.main;
    (this.timerEl.lastElementChild as HTMLElement).textContent = t.ms;

    this.sectionEl.textContent = f.section;
    this.cornerEl.innerHTML = `Checkpoint <b>${f.checkpointsReached}</b> / ${f.checkpointsTotal}`;

    const kmh = Math.round(f.speed * 3.6);
    this.speedNum.textContent = String(kmh);
    const ratio = Math.min(1, f.speed / f.maxSpeed);
    this.speedFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    this.speedo.classList.toggle('fast', f.speed > f.maxSpeed * 0.92);

    const label = STATE_LABEL[f.state] ?? '';
    if (this.stateEl.textContent !== label) this.stateEl.textContent = label;
    this.stateEl.classList.toggle('on', label !== '');

    this.crosshair.classList.toggle('hot', f.prompt !== '');
    this.speedlines.style.opacity = String(Math.max(0, (ratio - 0.78) * 1.9));

    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintEl.classList.remove('show');
    }

    if (this.flashAmount > 0) {
      this.flashAmount = Math.max(0, this.flashAmount - dt * this.flashDecay);
      this.flashEl.style.opacity = String(this.flashAmount);
    }

    this.fpsEl.textContent = `${Math.round(f.fps)} FPS`;
  }

  showHint(html: string, hold = 4): void {
    this.hintEl.innerHTML = html;
    this.hintEl.classList.add('show');
    this.hintTimer = hold;
  }

  hideHint(): void {
    this.hintTimer = 0;
    this.hintEl.classList.remove('show');
  }

  toast(big: string, sub = ''): void {
    const bigEl = this.toastEl.querySelector('.big') as HTMLElement;
    const subEl = this.toastEl.querySelector('.sub') as HTMLElement;
    bigEl.textContent = big;
    subEl.textContent = sub;
    this.toastEl.classList.remove('show');
    // Force a reflow so the animation restarts.
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');
  }

  flash(color: 'white' | 'red', amount = 0.55, decay = 2.5): void {
    this.flashEl.classList.toggle('red', color === 'red');
    this.flashAmount = amount;
    this.flashDecay = decay;
    this.flashEl.style.opacity = String(amount);
  }

  dispose(): void {
    this.root.remove();
  }
}
