import { formatTime } from '../game/GameState';

function el(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node;
}

/** In-game overlay: timer, speed, contextual hints, checkpoint toasts and respawn flash. */
export class HUD {
  private readonly root = el('hud');
  private readonly timer = el('timer');
  private readonly speed = el('speed');
  private readonly hint = el('hint');
  private readonly toast = el('toast');
  private readonly flash = el('flash');
  private toastTimer: number | undefined;
  private currentHint: string | null = null;

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  setTime(ms: number): void {
    this.timer.textContent = formatTime(ms);
  }

  setSpeed(metresPerSecond: number): void {
    this.speed.textContent = `${metresPerSecond.toFixed(1)} m/s`;
  }

  setHint(text: string | null): void {
    if (text === this.currentHint) return;
    this.currentHint = text;
    if (text) {
      this.hint.textContent = text;
      this.hint.classList.remove('hidden');
    } else {
      this.hint.classList.add('hidden');
    }
  }

  showToast(text: string): void {
    this.toast.textContent = text;
    this.toast.classList.remove('hidden', 'pop');
    void this.toast.offsetWidth; // restart the CSS animation
    this.toast.classList.add('pop');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.add('hidden'), 2200);
  }

  flashScreen(): void {
    this.flash.classList.remove('go');
    void this.flash.offsetWidth;
    this.flash.classList.add('go');
  }
}
