import { formatTime } from '../game/GameState';

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Missing element #${id}`);
  return e as T;
}

/** HUD - minimal in-game overlay: timer, speed, checkpoint toast, hints, crosshair. */
export class HUD {
  private readonly root = el('hud');
  private readonly timer = el('timer');
  private readonly speed = el('speed-value');
  private readonly toast = el('toast');
  private readonly hint = el('hint');
  private readonly vignette = el('speed-vignette');
  private readonly progress = el('route-progress-bar');
  private readonly fade = el('fade');
  private toastTimer = 0;
  private hintTimer = 0;
  private lastTimerText = '';
  private lastSpeed = -1;
  private lastProgress = -1;

  setVisible(v: boolean): void {
    this.root.classList.toggle('hidden', !v);
  }

  setTimer(seconds: number): void {
    const t = formatTime(seconds);
    if (t !== this.lastTimerText) { this.timer.textContent = t; this.lastTimerText = t; }
  }

  setSpeed(metersPerSecond: number): void {
    const v = Math.round(metersPerSecond);
    if (v !== this.lastSpeed) { this.speed.textContent = String(v); this.lastSpeed = v; }
    const k = Math.max(0, Math.min(1, (metersPerSecond - 8.5) / 4));
    this.vignette.style.opacity = (k * 0.55).toFixed(2);
  }

  setProgress(fraction: number): void {
    const p = Math.round(Math.max(0, Math.min(1, fraction)) * 1000) / 10;
    if (p !== this.lastProgress) { this.progress.style.width = `${p}%`; this.lastProgress = p; }
  }

  showToast(text: string, ms = 2200): void {
    this.toast.textContent = text;
    this.toast.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('show'), ms);
  }

  showHint(text: string, ms = 4200): void {
    this.hint.textContent = text;
    this.hint.classList.add('show');
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.hint.classList.remove('show'), ms);
  }

  clearHint(): void {
    window.clearTimeout(this.hintTimer);
    this.hint.classList.remove('show');
  }

  /** White flash used for respawns. Resolves when the screen is fully covered. */
  fadeOut(): Promise<void> {
    this.fade.classList.add('on');
    return new Promise(res => window.setTimeout(res, 190));
  }

  fadeIn(): void {
    this.fade.classList.remove('on');
  }

  reset(): void {
    this.toast.classList.remove('show');
    this.clearHint();
    this.setTimer(0);
    this.setProgress(0);
    this.fade.classList.remove('on');
  }
}
