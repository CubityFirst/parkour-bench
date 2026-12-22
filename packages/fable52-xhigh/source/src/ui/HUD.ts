import { formatDelta, formatTime } from '../game/GameState';
import { Tuning } from '../player/PlayerTuning';

function el<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`HUD element missing: ${selector}`);
  return found;
}

/**
 * In-run interface: run clock, checkpoint progress, speed, hints, toasts and
 * the crosshair. Plain DOM over the canvas. Values are only written when they
 * change, so the HUD costs nothing in a steady frame.
 */
export class HUD {
  private readonly timerValue: HTMLElement;
  private readonly progress: HTMLElement;
  private readonly split: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastLabel: HTMLElement;
  private readonly toastTitle: HTMLElement;
  private readonly toastSub: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly hintKeys: HTMLElement;
  private readonly hintText: HTMLElement;
  private readonly speedBar: HTMLElement;
  private readonly speedFill: HTMLElement;
  private readonly speedValue: HTMLElement;
  private readonly vignette: HTMLElement;

  private lastTimer = '';
  private lastSpeed = -1;
  private lastFill = -1;
  private lastVignette = -1;
  private hintKey = '';
  private toastTimer = 0;
  private splitTimer = 0;
  private flow = false;

  constructor(
    private readonly root: HTMLElement,
    private readonly fade: HTMLElement,
  ) {
    root.innerHTML = `
      <div class="hud-vignette"></div>
      <div class="hud-top">
        <div class="hud-timer">
          <span class="hud-timer-label">RUN</span>
          <span class="hud-timer-value">0:00.00</span>
        </div>
        <div class="hud-progress" aria-hidden="true"></div>
        <div class="hud-split"></div>
      </div>
      <div class="hud-crosshair"></div>
      <div class="hud-toast" role="status">
        <div class="hud-toast-label"></div>
        <div class="hud-toast-title"></div>
        <div class="hud-toast-sub"></div>
      </div>
      <div class="hud-hint"><span class="hud-hint-keys"></span><span class="hud-hint-text"></span></div>
      <div class="hud-speed">
        <div class="hud-speed-bar"><i></i></div>
        <div class="hud-speed-value"><b>0</b> KM/H</div>
      </div>`;
    this.timerValue = el(root, '.hud-timer-value');
    this.progress = el(root, '.hud-progress');
    this.split = el(root, '.hud-split');
    this.toast = el(root, '.hud-toast');
    this.toastLabel = el(root, '.hud-toast-label');
    this.toastTitle = el(root, '.hud-toast-title');
    this.toastSub = el(root, '.hud-toast-sub');
    this.hint = el(root, '.hud-hint');
    this.hintKeys = el(root, '.hud-hint-keys');
    this.hintText = el(root, '.hud-hint-text');
    this.speedBar = el(root, '.hud-speed-bar');
    this.speedFill = el(root, '.hud-speed-bar i');
    this.speedValue = el(root, '.hud-speed-value b');
    this.vignette = el(root, '.hud-vignette');
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }

  /** Creates one progress tick per checkpoint, plus one for the finish. */
  setProgressTotal(total: number): void {
    this.progress.innerHTML = '';
    for (let i = 0; i < total; i++) this.progress.appendChild(document.createElement('i'));
  }

  setProgress(done: number): void {
    const ticks = this.progress.children;
    for (let i = 0; i < ticks.length; i++) ticks[i].classList.toggle('is-done', i < done);
  }

  setTimer(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimer) {
      this.lastTimer = text;
      this.timerValue.textContent = text;
    }
  }

  setSpeed(speed: number, motion: number): void {
    const kmh = Math.round(speed * 3.6);
    if (kmh !== this.lastSpeed) {
      this.lastSpeed = kmh;
      this.speedValue.textContent = String(kmh);
    }
    const fill = Math.round(Math.min(1, speed / Tuning.slideMaxSpeed) * 200) / 200;
    if (fill !== this.lastFill) {
      this.lastFill = fill;
      this.speedFill.style.transform = `scaleX(${fill})`;
    }
    const flow = speed > Tuning.sprintBaseSpeed + 0.25;
    if (flow !== this.flow) {
      this.flow = flow;
      this.speedBar.classList.toggle('is-flow', flow);
    }
    // A faint brightening at the edges of the view at speed.
    const v = Math.round(Math.min(1, Math.max(0, (speed - 8) / 4.5)) * motion * 20) / 20;
    if (v !== this.lastVignette) {
      this.lastVignette = v;
      this.vignette.style.opacity = String(v * 0.5);
    }
  }

  /** Shows a control hint. Pass null to hide it. */
  setHint(keys: ReadonlyArray<string> | null, text = ''): void {
    const key = keys ? `${keys.join('+')}|${text}` : '';
    if (key === this.hintKey) return;
    this.hintKey = key;
    if (!keys) {
      this.hint.classList.remove('is-shown');
      return;
    }
    this.hintKeys.innerHTML = '';
    keys.forEach((k, i) => {
      if (i > 0 && keys.length === 2) {
        const or = document.createElement('em');
        or.textContent = 'or';
        this.hintKeys.appendChild(or);
      }
      const kbd = document.createElement('kbd');
      kbd.textContent = k;
      this.hintKeys.appendChild(kbd);
    });
    this.hintText.textContent = text;
    this.hint.classList.add('is-shown');
  }

  showToast(label: string, title: string, sub: string, seconds = 2.2): void {
    this.toastLabel.textContent = label;
    this.toastTitle.textContent = title;
    this.toastSub.textContent = sub;
    this.toastSub.hidden = sub === '';
    this.toast.classList.add('is-shown');
    this.toastTimer = seconds;
  }

  /** Shows the gap to the best run under the clock. */
  showSplit(delta: number | null, seconds = 3.5): void {
    if (delta === null) {
      this.split.classList.remove('is-shown');
      return;
    }
    this.split.textContent = formatDelta(delta);
    this.split.classList.toggle('is-ahead', delta <= 0);
    this.split.classList.toggle('is-behind', delta > 0);
    this.split.classList.add('is-shown');
    this.splitTimer = seconds;
  }

  setFade(opacity: number): void {
    this.fade.style.opacity = opacity <= 0.001 ? '0' : opacity.toFixed(3);
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('is-shown');
    }
    if (this.splitTimer > 0) {
      this.splitTimer -= dt;
      if (this.splitTimer <= 0) this.split.classList.remove('is-shown');
    }
  }

  reset(): void {
    this.toastTimer = 0;
    this.splitTimer = 0;
    this.toast.classList.remove('is-shown');
    this.split.classList.remove('is-shown');
    this.setHint(null);
    this.setTimer(0);
    this.setProgress(0);
    this.setSpeed(0, 0);
  }
}
