/**
 * In-game heads-up display: timer, speed, section label, toasts, hints,
 * crosshair, respawn flash, speed vignette and the click-to-resume prompt.
 * Per-frame setters only touch the DOM when the displayed value changes.
 */
import { formatTime } from '../game/GameState';

function div(className: string, parent?: HTMLElement): HTMLDivElement {
  const d = document.createElement('div');
  d.className = className;
  parent?.appendChild(d);
  return d;
}

export class HUD {
  private readonly el: HTMLDivElement;
  private readonly vignette: HTMLDivElement;
  private readonly timeEl: HTMLDivElement;
  private readonly speedEl: HTMLDivElement;
  private readonly sectionEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly toastLabel: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private readonly crosshair: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;
  private readonly messageEl: HTMLDivElement;
  private readonly resumeEl: HTMLButtonElement;

  private lastTime = '';
  private lastSpeed = '';
  private lastSection = '';
  private lastCrosshair = '';
  private lastSpeedFx = -1;
  private toastTimer = 0;
  private hintTimer = 0;
  private messageTimer = 0;
  private resumeHandler: (() => void) | null = null;

  constructor(root: HTMLElement) {
    // Vignette + flash are full-screen layers at the bottom of the HUD stack.
    this.el = div('hud hidden', root);
    this.vignette = div('hud-vignette', this.el);
    this.flashEl = div('hud-flash', this.el);

    const top = div('hud-top', this.el);
    this.timeEl = div('hud-time', top);
    this.speedEl = div('hud-speed', top);
    this.timeEl.textContent = formatTime(0);

    this.sectionEl = div('hud-section', this.el);

    this.toastEl = div('hud-toast', this.el);
    const toastTitle = div('hud-toast-title', this.toastEl);
    toastTitle.textContent = 'CHECKPOINT';
    this.toastLabel = div('hud-toast-label', this.toastEl);

    this.hintEl = div('hud-hint', this.el);
    this.crosshair = div('hud-crosshair', this.el);
    this.messageEl = div('hud-message', this.el);

    this.resumeEl = document.createElement('button');
    this.resumeEl.type = 'button';
    this.resumeEl.className = 'hud-resume';
    this.resumeEl.textContent = 'Click to resume';
    this.resumeEl.addEventListener('click', () => this.resumeHandler?.());
    this.el.appendChild(this.resumeEl);
  }

  show(): void {
    this.el.classList.remove('hidden');
  }

  hide(): void {
    this.el.classList.add('hidden');
    this.setClickToResume(false);
  }

  setTime(ms: number): void {
    const s = formatTime(ms);
    if (s !== this.lastTime) {
      this.lastTime = s;
      this.timeEl.textContent = s;
    }
  }

  setSpeed(mps: number): void {
    const s = `${Math.max(0, mps).toFixed(1)} m/s`;
    if (s !== this.lastSpeed) {
      this.lastSpeed = s;
      this.speedEl.textContent = s;
    }
  }

  setSection(index: number, total: number, name: string): void {
    const pad = (n: number): string => String(n).padStart(2, '0');
    const key = `${index}|${total}|${name}`;
    if (key === this.lastSection) return;
    this.lastSection = key;
    this.sectionEl.replaceChildren();
    const num = document.createElement('span');
    num.className = 'hud-section-num';
    num.textContent = `${pad(index)} / ${pad(total)}`;
    const nm = document.createElement('span');
    nm.className = 'hud-section-name';
    nm.textContent = name.toUpperCase();
    this.sectionEl.append(num, nm);
  }

  showCheckpoint(label: string): void {
    this.toastLabel.textContent = label;
    this.restartAnim(this.toastEl);
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('visible'), 2000);
  }

  /** `text` may contain <kbd> markup; it is trusted game text, not user input. */
  showHint(text: string, durationMs = 4000): void {
    this.hintEl.innerHTML = text;
    this.hintEl.classList.add('visible');
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.clearHint(), durationMs);
  }

  clearHint(): void {
    window.clearTimeout(this.hintTimer);
    this.hintEl.classList.remove('visible');
  }

  setCrosshairState(state: 'normal' | 'hidden' | 'action'): void {
    if (state === this.lastCrosshair) return;
    this.lastCrosshair = state;
    this.crosshair.classList.toggle('hidden', state === 'hidden');
    this.crosshair.classList.toggle('action', state === 'action');
  }

  flashRespawn(): void {
    // Snap to opaque without transition, then fade out on the next frame.
    this.flashEl.classList.add('on');
    void this.flashEl.offsetWidth; // force reflow so the class change commits
    requestAnimationFrame(() => this.flashEl.classList.remove('on'));
  }

  showMessage(text: string, durationMs = 1200): void {
    this.messageEl.textContent = text;
    this.restartAnim(this.messageEl);
    window.clearTimeout(this.messageTimer);
    this.messageTimer = window.setTimeout(
      () => this.messageEl.classList.remove('visible'),
      durationMs,
    );
  }

  setClickToResume(visible: boolean): void {
    this.resumeEl.classList.toggle('visible', visible);
  }

  setClickToResumeHandler(fn: () => void): void {
    this.resumeHandler = fn;
  }

  /** Fades in a white radial edge vignette for high speed (0..1). */
  setSpeedEffect(amount01: number): void {
    const a = Math.round(Math.min(1, Math.max(0, amount01)) * 100) / 100;
    if (a === this.lastSpeedFx) return;
    this.lastSpeedFx = a;
    this.vignette.style.opacity = String(a);
  }

  /** Re-trigger a CSS entrance transition by removing/re-adding `visible`. */
  private restartAnim(node: HTMLElement): void {
    node.classList.remove('visible');
    void node.offsetWidth;
    node.classList.add('visible');
  }
}
