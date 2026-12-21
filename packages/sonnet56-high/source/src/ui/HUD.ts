// The in-run overlay. Built once, then only text and classes change.

import { formatTime } from '../game/GameState.ts';

export class HUD {
  private readonly root = document.createElement('div');
  private readonly timer: HTMLElement;
  private readonly best: HTMLElement;
  private readonly speed: HTMLElement;
  private readonly progress: HTMLElement;
  private readonly section: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly fadeLayer: HTMLElement;
  private readonly rush: HTMLElement;
  private cache = new Map<HTMLElement, string>();
  private sectionTimer = 0;
  private toastTimer = 0;

  constructor(parent: HTMLElement) {
    this.root.className = 'hud hidden';
    this.root.innerHTML = `
      <div class="rush"></div>
      <div class="crosshair"></div>
      <div class="progress"><i></i></div>
      <div class="timer-box"><div class="timer">0:00.00</div><div class="best"></div></div>
      <div class="section"></div>
      <div class="toast"></div>
      <div class="prompt"></div>
      <div class="hint"></div>
      <div class="speed"><b>0</b><span>km/h</span></div>
      <div class="fade"></div>`;
    parent.appendChild(this.root);
    const q = (selector: string) => this.root.querySelector<HTMLElement>(selector)!;
    this.timer = q('.timer');
    this.best = q('.best');
    this.speed = q('.speed b');
    this.progress = q('.progress i');
    this.section = q('.section');
    this.toast = q('.toast');
    this.hint = q('.hint');
    this.prompt = q('.prompt');
    this.fadeLayer = q('.fade');
    this.rush = q('.rush');
  }

  show(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  reset(best: number | null): void {
    this.section.classList.remove('on');
    this.toast.classList.remove('on');
    this.sectionTimer = this.toastTimer = 0;
    this.set(this.best, best === null ? 'no record yet' : `best ${formatTime(best)}`);
    this.setHint('');
    this.setPrompt('');
  }

  update(dt: number, time: number, speed: number, progress: number): void {
    this.set(this.timer, formatTime(time));
    this.set(this.speed, String(Math.round(speed * 3.6)));
    this.progress.style.transform = `scaleX(${progress.toFixed(3)})`;
    this.rush.style.opacity = Math.max(0, Math.min(1, (speed - 8) / 7)).toFixed(2);
    if (this.sectionTimer > 0 && (this.sectionTimer -= dt) <= 0) this.section.classList.remove('on');
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.toast.classList.remove('on');
  }

  showSection(name: string): void {
    this.section.textContent = name;
    this.section.classList.add('on');
    this.sectionTimer = 3.2;
  }

  showToast(title: string, detail: string): void {
    this.toast.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = title;
    const small = document.createElement('span');
    small.textContent = detail;
    this.toast.append(strong, small);
    this.toast.classList.add('on');
    this.toastTimer = 2.4;
  }

  setHint(text: string): void {
    this.set(this.hint, text);
    this.hint.classList.toggle('on', text !== '');
  }

  setPrompt(text: string): void {
    this.set(this.prompt, text);
    this.prompt.classList.toggle('on', text !== '');
  }

  /** White-out used when respawning. */
  flash(): void {
    this.fadeLayer.classList.remove('go');
    void this.fadeLayer.offsetWidth; // restart the CSS animation
    this.fadeLayer.classList.add('go');
  }

  private set(element: HTMLElement, text: string): void {
    if (this.cache.get(element) === text) return;
    this.cache.set(element, text);
    element.textContent = text;
  }
}
