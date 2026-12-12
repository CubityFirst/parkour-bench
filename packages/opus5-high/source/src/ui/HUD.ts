/** Thin wrapper over the HUD markup in index.html. */

import { clamp, formatTime } from '../core/Util';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export class HUD {
  private root = $('hud');
  private timer = $('timer');
  private section = $('section-label');
  private speedBar = $('speed-bar');
  private speedFill!: HTMLElement;
  private speedValue = $('speed-value');
  private badge = $('state-badge');
  private hint = $('hint');
  private toastEl = $('toast');
  private vignette = $('vignette');
  private speedlines = $('speedlines');
  private flash = $('flash');
  private crosshair = $('crosshair');

  private toastTimer = 0;
  private hintTimer = 0;
  private lastHint = '';

  constructor() {
    this.speedFill = this.speedBar.querySelector('i') as HTMLElement;
  }

  show(): void {
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  setTime(seconds: number): void {
    this.timer.textContent = formatTime(seconds);
  }

  setSection(label: string): void {
    this.section.textContent = label;
  }

  setSpeed(speed: number, maxSpeed: number): void {
    const r = clamp(speed / maxSpeed, 0, 1.15);
    this.speedFill.style.width = `${Math.min(100, r * 100)}%`;
    this.speedBar.classList.toggle('fast', r > 0.93);
    this.speedValue.innerHTML = `${speed.toFixed(1)} <small>m/s</small>`;
  }

  setState(label: string): void {
    this.badge.textContent = label;
    this.badge.classList.toggle('on', label.length > 0);
    this.crosshair.classList.toggle('active', label === 'WALL RUN' || label === 'VAULT');
  }

  /** Speed-driven screen effects. */
  setIntensity(speed01: number, danger: number): void {
    this.speedlines.style.opacity = String(clamp((speed01 - 0.72) * 1.6, 0, 0.5));
    this.vignette.style.opacity = String(clamp(danger, 0, 0.85));
  }

  toast(main: string, sub = ''): void {
    this.toastEl.innerHTML = sub ? `${main}<span class="sub">${sub}</span>` : main;
    this.toastEl.classList.add('on');
    this.toastTimer = 2.1;
  }

  setHint(text: string): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    if (!text) {
      this.hint.classList.remove('on');
      return;
    }
    this.hint.innerHTML = text;
    this.hint.classList.add('on');
    this.hintTimer = 5.5;
  }

  flashScreen(red = false, strength = 0.75): void {
    this.flash.classList.toggle('red', red);
    this.flash.style.transition = 'none';
    this.flash.style.opacity = String(strength);
    // force reflow so the transition restarts
    void this.flash.offsetWidth;
    this.flash.style.transition = 'opacity 0.45s ease-out';
    this.flash.style.opacity = '0';
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('on');
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) {
        this.hint.classList.remove('on');
        this.lastHint = '';
      }
    }
  }
}
