import { formatTime } from '../game/GameState';

const $ = (id: string) => document.getElementById(id)!;

/** In-game overlay: timer, speed, section name, hints, toasts. */
export class HUD {
  private root = $('hud');
  private timer = $('timer');
  private speed = $('speed-val');
  private section = $('section');
  private hint = $('hint');
  private toast = $('toast');
  private vignette = $('vignette');
  private toastTimer = 0;
  private currentHint = '';

  show(v: boolean): void { this.root.classList.toggle('hidden', !v); }
  setTime(t: number): void { this.timer.textContent = formatTime(t); }
  setSpeed(s: number): void { this.speed.textContent = s.toFixed(1); }
  setSection(name: string): void { this.section.textContent = name; }
  setSpeedFx(k: number): void { this.vignette.style.opacity = String(Math.max(0, Math.min(1, k))); }

  setHint(text: string | null): void {
    const t = text ?? '';
    if (t === this.currentHint) return;
    this.currentHint = t;
    if (t) { this.hint.textContent = t; this.hint.classList.add('show'); }
    else this.hint.classList.remove('show');
  }

  showToast(text: string, dur = 1.8): void {
    this.toast.textContent = text;
    this.toast.classList.add('show');
    this.toastTimer = dur;
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('show');
    }
  }
}
