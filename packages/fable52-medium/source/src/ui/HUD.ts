import { formatTime } from '../game/GameState.ts';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** In-game overlay: timer, speed, checkpoint toast and contextual hints. */
export class HUD {
  private root = byId('hud');
  private timer = byId('timer');
  private speedValue = byId('speed-value');
  private speedBar = byId('speed-bar').firstElementChild as HTMLElement;
  private toast = byId('toast');
  private hint = byId('hint');
  private flash = byId('flash');
  private toastTimeout = 0;
  private lastTimerText = '';
  private lastSpeed = -1;
  private lastHint = '';

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimerText) {
      this.timer.textContent = text;
      this.lastTimerText = text;
    }
  }

  /** speed in metres per second. */
  setSpeed(speed: number): void {
    const kmh = Math.round(speed * 3.6);
    if (kmh === this.lastSpeed) return;
    this.lastSpeed = kmh;
    this.speedValue.textContent = String(kmh);
    this.speedBar.style.width = `${Math.min(100, (speed / 12.5) * 100)}%`;
  }

  showToast(text: string): void {
    this.toast.textContent = text;
    this.toast.classList.add('show');
    window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => this.toast.classList.remove('show'), 1800);
  }

  setHint(text: string): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    if (text) {
      this.hint.textContent = text;
      this.hint.classList.add('show');
    } else {
      this.hint.classList.remove('show');
    }
  }

  /** Brief white flash used when respawning. */
  flashScreen(): void {
    this.flash.classList.add('on');
    // Force a style flush so removing the class animates the fade-out.
    void this.flash.offsetWidth;
    this.flash.classList.remove('on');
  }
}
