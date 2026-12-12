import { GameState, formatTime } from '../game/GameState';

/** Minimal in-game HUD: crosshair, timer, speed, section labels, hints, toasts. */
export class HUD {
  private root: HTMLElement;
  private timerEl!: HTMLElement;
  private bestEl!: HTMLElement;
  private speedEl!: HTMLElement;
  private sectionEl!: HTMLElement;
  private hintEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private crosshairEl!: HTMLElement;
  private vignetteEl!: HTMLElement;
  private flashEl!: HTMLElement;

  private sectionTimeout = 0;
  private hintTimeout = 0;
  private toastTimeout = 0;

  constructor(parent: HTMLElement, private state: GameState) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.className = 'hidden';
    this.root.innerHTML = `
      <div class="vignette"></div>
      <div class="crosshair"></div>
      <div class="timer">0:00.00<span class="best"></span></div>
      <div class="section-label"></div>
      <div class="speed"><span class="num">0</span> <span class="unit">KM/H</span></div>
      <div class="context-hint"></div>
      <div class="toast"></div>
      <div class="flash"></div>
    `;
    parent.appendChild(this.root);
    this.timerEl = this.q('.timer');
    this.bestEl = this.q('.timer .best');
    this.speedEl = this.q('.speed .num');
    this.sectionEl = this.q('.section-label');
    this.hintEl = this.q('.context-hint');
    this.toastEl = this.q('.toast');
    this.crosshairEl = this.q('.crosshair');
    this.vignetteEl = this.q('.vignette');
    this.flashEl = this.q('.flash');
  }

  private q<T extends HTMLElement = HTMLElement>(sel: string): T {
    return this.root.querySelector(sel) as T;
  }

  show() {
    this.root.classList.remove('hidden');
    const best = this.state.bestTime;
    this.bestEl.textContent = best !== null ? `BEST ${formatTime(best)}` : '';
  }
  hide() {
    this.root.classList.add('hidden');
  }

  update(dt: number, speedMs: number) {
    this.timerEl.firstChild!.textContent = formatTime(this.state.runTime);
    // m/s -> km/h feel number
    const kmh = Math.round(speedMs * 3.6);
    this.speedEl.textContent = kmh.toString();
    // speed vignette + crosshair scale
    const frac = Math.min(1, speedMs / 11);
    this.vignetteEl.style.boxShadow = `inset 0 0 ${120 + frac * 180}px rgba(10,20,50,${0.12 + frac * 0.22})`;
    this.crosshairEl.style.transform = `scale(${1 + frac * 0.8})`;

    if (this.sectionTimeout > 0) {
      this.sectionTimeout -= dt;
      if (this.sectionTimeout <= 0) this.sectionEl.style.opacity = '0';
    }
    if (this.hintTimeout > 0) {
      this.hintTimeout -= dt;
      if (this.hintTimeout <= 0) this.hintEl.style.opacity = '0';
    }
    if (this.toastTimeout > 0) {
      this.toastTimeout -= dt;
      if (this.toastTimeout <= 0) this.toastEl.classList.remove('show');
    }
  }

  showSection(name: string) {
    this.sectionEl.textContent = name;
    this.sectionEl.style.opacity = '1';
    this.sectionTimeout = 2.4;
  }

  showHint(text: string, duration = 4) {
    this.hintEl.textContent = text;
    this.hintEl.style.opacity = '1';
    this.hintTimeout = duration;
  }
  clearHint() {
    this.hintEl.style.opacity = '0';
    this.hintTimeout = 0;
  }

  toast(main: string, sub = '') {
    this.toastEl.innerHTML = `${main}${sub ? `<span class="sub">${sub}</span>` : ''}`;
    this.toastEl.classList.add('show');
    this.toastTimeout = 1.8;
  }

  flash() {
    this.flashEl.style.transition = 'none';
    this.flashEl.style.opacity = '0.6';
    requestAnimationFrame(() => {
      this.flashEl.style.transition = 'opacity 0.4s ease';
      this.flashEl.style.opacity = '0';
    });
  }
}
