/** HUD - minimal in-game overlay: crosshair, timer, section label, contextual hint, toasts, fades. */
import { formatTime } from '../game/GameState';

export class HUD {
  private root = document.getElementById('hud')!;
  private timer = document.getElementById('timer')!;
  private section = document.getElementById('section-label')!;
  private speedLabel = document.getElementById('speed-label')!;
  private hint = document.getElementById('hint')!;
  private toastEl = document.getElementById('toast')!;
  private vignette = document.getElementById('speed-vignette')!;
  private fadeEl = document.getElementById('fade')!;
  private toastTimer = 0;
  private lastHint = '';
  private lastSection = '';
  private lastTimerText = '';

  show(v: boolean): void { this.root.classList.toggle('hidden', !v); }

  setTimer(t: number): void {
    const s = formatTime(t);
    if (s !== this.lastTimerText) { this.timer.textContent = s; this.lastTimerText = s; }
  }

  setSection(name: string): void {
    if (name !== this.lastSection) { this.section.textContent = name; this.lastSection = name; }
  }

  setSpeed(mps: number): void {
    this.speedLabel.textContent = `${(mps * 3.6).toFixed(0)} km/h`;
  }

  setHint(text: string): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    this.hint.textContent = text;
    this.hint.classList.toggle('visible', text.length > 0);
  }

  toast(text: string, kind: 'default' | 'bad' = 'default'): void {
    this.toastEl.textContent = text;
    this.toastEl.className = `show ${kind}`;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => { this.toastEl.className = ''; }, 1800);
  }

  setVignette(strength: number): void { this.vignette.style.opacity = String(Math.max(0, Math.min(1, strength))); }

  /** Quick white flash used on respawn. */
  flash(): void {
    this.fadeEl.classList.remove('flash');
    void this.fadeEl.offsetWidth; // restart the CSS animation
    this.fadeEl.classList.add('flash');
  }
}
