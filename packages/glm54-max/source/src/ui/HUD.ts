/**
 * HUD - the minimal in-game overlay: crosshair, timer, checkpoint toast,
 * contextual hints and a speed vignette.
 */

import { formatTime } from '../game/Settings.ts';

export class HUD {
  private readonly root: HTMLElement;
  private readonly timer: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastText: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly hintKey: HTMLElement;
  private readonly hintText: HTMLElement;
  private readonly vignette: HTMLElement;
  private toastTimer = 0;
  private hintTimer = 0;
  private activeHint: string | null = null;

  constructor(document: Document) {
    const get = (id: string): HTMLElement => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`missing #${id}`);
      return el;
    };
    this.root = get('hud');
    this.timer = get('timer');
    this.toast = get('checkpoint-toast');
    this.toastText = get('checkpoint-text');
    this.hint = get('hint');
    this.hintKey = get('hint-key');
    this.hintText = get('hint-text');
    this.vignette = get('vignette');
  }

  show(): void {
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
    this.hideHint();
    this.toast.classList.remove('show');
  }

  setTimer(seconds: number): void {
    this.timer.textContent = formatTime(seconds);
  }

  showCheckpoint(label: string, index: number, total: number): void {
    this.toastText.textContent = `CHECKPOINT ${index}/${total}  ·  ${label}`;
    this.toast.classList.add('show');
    this.toastTimer = 2.4;
  }

  showHint(id: string, key: string, text: string): void {
    if (this.activeHint !== id) {
      this.activeHint = id;
      this.hintKey.textContent = key;
      this.hintText.textContent = text;
      this.hint.classList.remove('hidden');
      // Restart the fade-in transition.
      this.hint.classList.remove('show');
      void this.hint.offsetWidth;
      this.hint.classList.add('show');
    }
    this.hintTimer = 1.2;
  }

  hideHint(): void {
    this.activeHint = null;
    this.hintTimer = 0;
    this.hint.classList.remove('show');
    window.setTimeout(() => {
      if (!this.activeHint) this.hint.classList.add('hidden');
    }, 300);
  }

  /** Call every frame; hints linger briefly after the player leaves their trigger. */
  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('show');
    }
    if (this.activeHint) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hideHint();
    }
  }

  setVignette(k: number): void {
    this.vignette.style.opacity = Math.min(1, Math.max(0, k)).toFixed(3);
  }
}
