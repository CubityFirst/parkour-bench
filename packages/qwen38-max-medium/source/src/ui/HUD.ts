import { formatTime } from '../game/GameState';

/**
 * Minimal in-game HUD: crosshair, run timer, checkpoint toasts and
 * contextual control hints.
 */
export class HUD {
  private readonly root: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private toastTimer = 0;
  private hintTimer = 0;
  private hintText = '';

  constructor() {
    this.root = document.getElementById('hud')!;
    this.timerEl = document.getElementById('timer')!;
    this.toastEl = document.getElementById('toast')!;
    this.hintEl = document.getElementById('hint')!;
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
    if (!visible) {
      this.hideHint();
      this.toastEl.classList.remove('show');
    }
  }

  setTimer(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 1600);
  }

  /** Shows a contextual hint; identical consecutive calls keep it on screen. */
  showHint(text: string): void {
    if (this.hintText !== text) {
      this.hintText = text;
      this.hintEl.textContent = text;
    }
    this.hintEl.classList.add('show');
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.hideHint(), 3200);
  }

  hideHint(): void {
    this.hintEl.classList.remove('show');
    this.hintText = '';
  }
}
