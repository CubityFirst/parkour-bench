import { formatTime } from '../game/GameState';

/** Minimal in-game HUD: crosshair, timer, checkpoint toast, hints, speed. */
export class HUD {
  private root = document.getElementById('hud')!;
  private timerEl = document.getElementById('timer')!;
  private cpEl = document.getElementById('checkpoint-label')!;
  private hintEl = document.getElementById('hint')!;
  private toastEl = document.getElementById('toast')!;
  private speedEl = document.getElementById('speed-bar')!;
  private clickEl = document.getElementById('click-to-play')!;
  private toastTimeout = 0;
  private currentHint: string | null = null;

  show(): void {
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
    this.clickEl.classList.add('hidden');
    this.hintEl.classList.remove('visible');
    this.toastEl.classList.remove('visible');
    this.currentHint = null;
  }

  setClickToPlay(visible: boolean): void {
    this.clickEl.classList.toggle('hidden', !visible);
  }

  setTimer(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  setCheckpoint(index: number, total: number): void {
    this.cpEl.textContent = `CHECKPOINT ${index}/${total}`;
  }

  setSpeed(fraction: number): void {
    this.speedEl.style.width = `${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%`;
  }

  hint(text: string | null): void {
    if (text === this.currentHint) return;
    this.currentHint = text;
    if (text) {
      this.hintEl.textContent = text;
      this.hintEl.classList.add('visible');
    } else {
      this.hintEl.classList.remove('visible');
    }
  }

  toast(text: string, ms = 1800): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('visible');
    window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => this.toastEl.classList.remove('visible'), ms);
  }
}
