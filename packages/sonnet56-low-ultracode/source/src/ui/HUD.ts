/** In-run overlay: crosshair, timer, speed bar, hints, toasts and the respawn fade. */
import { MOVE } from '../config.ts';
import { formatTime } from '../game/GameState.ts';

const div = (cls: string, parent: HTMLElement): HTMLDivElement => {
  const e = document.createElement('div');
  e.className = cls;
  parent.appendChild(e);
  return e;
};

export class HUD {
  private readonly el: HTMLDivElement;
  private readonly timer: HTMLDivElement;
  private readonly speedFill: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly toastTitle: HTMLDivElement;
  private readonly toastSub: HTMLDivElement;
  private readonly fade: HTMLDivElement;
  private readonly capture: HTMLDivElement;
  private toastTimer = 0;
  private timeText = '';
  private speedStep = -1;

  constructor(root: HTMLElement) {
    this.el = div('hud hidden', root);
    this.fade = div('hud-fade', this.el);
    div('hud-cross', this.el);
    this.timer = div('hud-timer', this.el);
    this.speedFill = div('hud-speed-fill', div('hud-speed', this.el));
    this.hint = div('hud-hint hidden', this.el);
    this.toast = div('hud-toast', this.el);
    this.toastTitle = div('hud-toast-title', this.toast);
    this.toastSub = div('hud-toast-sub', this.toast);
    this.capture = div('hud-capture hidden', this.el);
    this.capture.textContent = 'Click to capture the mouse';
    this.setTime(0);
  }

  show(visible: boolean): void { this.el.classList.toggle('hidden', !visible); }

  /** Clears run state. The hint is left alone: the game only pushes it when it changes. */
  reset(): void {
    window.clearTimeout(this.toastTimer);
    this.toast.classList.remove('on');
    for (const a of this.fade.getAnimations()) a.cancel();
    this.setTime(0);
    this.setSpeed(0);
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.timeText) this.timer.textContent = this.timeText = text;
    this.capture.classList.toggle('hidden', !!document.pointerLockElement);
  }

  setSpeed(mps: number): void {
    const step = Math.round(Math.min(1, Math.max(0, mps / MOVE.speedCap)) * 100);
    if (step === this.speedStep) return;
    this.speedStep = step;
    this.speedFill.style.transform = `scaleX(${step / 100})`;
    this.speedFill.classList.toggle('fast', mps > MOVE.runSpeed + 0.5);
  }

  setHint(text: string | null): void {
    if (text) this.hint.textContent = text;
    this.hint.classList.toggle('hidden', !text);
  }

  notify(title: string, sub?: string): void {
    this.toastTitle.textContent = title;
    this.toastSub.textContent = sub ?? '';
    this.toast.classList.add('on');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('on'), 2600);
  }

  /** White fade used when respawning. */
  flash(): void {
    this.fade.animate([{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: 550, easing: 'ease-out' });
  }

  dispose(): void {
    window.clearTimeout(this.toastTimer);
    this.el.remove();
  }
}
