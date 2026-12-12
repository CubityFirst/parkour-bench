/**
 * HUD — the minimal in-game overlay: crosshair, run timer, speed readout,
 * current section, contextual move state, control hints and the checkpoint
 * toast. Pure DOM; updated each frame from the game loop.
 */

import { formatTime } from '../game/GameState';

export class HUD {
  readonly root: HTMLDivElement;

  private timerMain: HTMLElement;
  private timerMs: HTMLElement;
  private speedVal: HTMLElement;
  private speedBar: HTMLElement;
  private sectionEl: HTMLElement;
  private moveEl: HTMLElement;
  private crosshair: HTMLElement;
  private toast: HTMLElement;
  private toastBig: HTMLElement;
  private hints: HTMLElement;
  private flashEl: HTMLElement;

  private toastTimer = 0;
  private hintsFaded = false;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.innerHTML = `
      <div class="crosshair"></div>
      <div class="timer"><span class="main">0:00</span><span class="ms">.000</span></div>
      <div class="hints">
        <div><b>WASD</b> move &nbsp; <b>Shift</b> sprint &nbsp; <b>Space</b> jump</div>
        <div><b>Ctrl/C</b> slide &nbsp; <b>E</b> vault &nbsp; <b>R</b> restart &nbsp; <b>Esc</b> pause</div>
        <div style="opacity:.8;margin-top:4px">Sprint at a wall to <b>wall-run</b> · slide under red ducts</div>
      </div>
      <div class="status">
        <div class="section">WARM-UP</div>
        <div class="speed"><b>0</b><span>KM/H</span></div>
        <div class="speedbar"><i></i></div>
      </div>
      <div class="movestate"></div>
      <div class="toast">
        <div class="big">CHECKPOINT</div>
        <div class="sub"></div>
      </div>
      <div class="flash"></div>
    `;
    parent.appendChild(this.root);

    this.timerMain = this.root.querySelector('.timer .main')!;
    this.timerMs = this.root.querySelector('.timer .ms')!;
    this.speedVal = this.root.querySelector('.speed b')!;
    this.speedBar = this.root.querySelector('.speedbar i')!;
    this.sectionEl = this.root.querySelector('.section')!;
    this.moveEl = this.root.querySelector('.movestate')!;
    this.crosshair = this.root.querySelector('.crosshair')!;
    this.toast = this.root.querySelector('.toast')!;
    this.toastBig = this.root.querySelector('.toast .sub')!;
    this.hints = this.root.querySelector('.hints')!;
    this.flashEl = this.root.querySelector('.flash')!;
  }

  show() {
    this.root.classList.add('active');
  }

  hide() {
    this.root.classList.remove('active');
  }

  setTimer(seconds: number) {
    const { main, ms } = formatTime(seconds);
    this.timerMain.textContent = main;
    this.timerMs.textContent = '.' + ms;
  }

  /** speed in m/s -> shown as km/h for a punchier readout. */
  setSpeed(speed: number, maxSpeed: number) {
    const kmh = Math.round(speed * 3.6);
    this.speedVal.textContent = String(kmh);
    const frac = Math.max(0, Math.min(1, speed / maxSpeed));
    this.speedBar.style.width = (frac * 100).toFixed(0) + '%';
  }

  setSection(name: string) {
    if (this.sectionEl.textContent !== name) this.sectionEl.textContent = name;
  }

  setMoveState(label: string, interactive: boolean) {
    if (label) {
      this.moveEl.textContent = label;
      this.moveEl.classList.add('show');
    } else {
      this.moveEl.classList.remove('show');
    }
    this.crosshair.classList.toggle('active', interactive);
  }

  showCheckpoint(name: string) {
    this.toastBig.textContent = name;
    this.toast.classList.add('show');
    this.toastTimer = 1.8;
  }

  /** Red flash used on respawn. */
  flash() {
    this.flashEl.classList.add('red');
    this.flashEl.style.opacity = '0.5';
    requestAnimationFrame(() => {
      this.flashEl.style.opacity = '0';
    });
  }

  update(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('show');
    }
    // Fade control hints a few seconds into play.
    if (!this.hintsFaded) {
      this.hintTime += dt;
      if (this.hintTime > 9) {
        this.hints.style.opacity = '0';
        this.hintsFaded = true;
      }
    }
  }

  private hintTime = 0;

  resetHints() {
    this.hintTime = 0;
    this.hintsFaded = false;
    this.hints.style.opacity = '1';
  }
}
