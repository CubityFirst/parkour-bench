import { formatTime } from '../game/GameState';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing UI element #' + id);
  return node as T;
}

/**
 * In-game HUD: timer, speedometer, state tag, checkpoint toasts and the
 * contextual hint line. All DOM, all driven once per rendered frame.
 */
export class HUD {
  private root = el('hud');
  private timer = el('timer');
  private speedValue = el('speed-value');
  private stateTag = el('state-tag');
  private toast = el('toast');
  private hint = el('hint');
  private crosshair = el('crosshair');
  private vignette = el('vignette');

  private hintTimeout = 0;
  private lastSpeed = -1;
  private lastState = '';
  private lastTimeText = '';

  show(): void {
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  update(time: number, speedMs: number, stateLabel: string, nearInteractive: boolean): void {
    const text = formatTime(time);
    if (text !== this.lastTimeText) {
      this.timer.textContent = text;
      this.lastTimeText = text;
    }

    const kmh = Math.round(speedMs * 3.6);
    if (kmh !== this.lastSpeed) {
      this.speedValue.textContent = String(kmh);
      this.lastSpeed = kmh;
    }

    if (stateLabel !== this.lastState) {
      this.stateTag.textContent = stateLabel;
      this.stateTag.classList.toggle('show', stateLabel !== '');
      this.lastState = stateLabel;
    }

    this.crosshair.classList.toggle('active', nearInteractive);
  }

  setDanger(on: boolean): void {
    this.vignette.classList.toggle('show', on);
  }

  showToast(text: string): void {
    this.toast.textContent = text;
    this.toast.classList.remove('show');
    // Force a reflow so the animation restarts on repeated toasts.
    void this.toast.offsetWidth;
    this.toast.classList.add('show');
  }

  showHint(html: string, seconds = 6): void {
    this.hint.innerHTML = html;
    this.hint.classList.add('show');
    window.clearTimeout(this.hintTimeout);
    this.hintTimeout = window.setTimeout(() => {
      this.hint.classList.remove('show');
    }, seconds * 1000);
  }

  clearHint(): void {
    window.clearTimeout(this.hintTimeout);
    this.hint.classList.remove('show');
  }
}
