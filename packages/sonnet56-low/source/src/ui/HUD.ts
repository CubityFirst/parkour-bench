import { formatTime } from '../game/GameState.ts';

export class HUD {
  private el = document.createElement('div');
  private timer: HTMLElement;
  private section: HTMLElement;
  private toast: HTMLElement;
  private hintEl: HTMLElement;
  private fade: HTMLElement;
  private toastTimer = 0;
  private hintText = '';

  constructor(root: HTMLElement) {
    this.el.className = 'hud hidden';
    this.el.innerHTML = `
      <div class="fade"></div><div class="crosshair"></div>
      <div class="timer-box"><div class="timer">00:00.00</div><div class="section"></div></div>
      <div class="toast"></div><div class="hint"></div>`;
    root.appendChild(this.el);
    const q = (s: string) => this.el.querySelector<HTMLElement>(s)!;
    this.timer = q('.timer'); this.section = q('.section'); this.toast = q('.toast');
    this.hintEl = q('.hint'); this.fade = q('.fade');
  }

  show(visible: boolean): void { this.el.classList.toggle('hidden', !visible); }

  update(dt: number, time: number, hint: string): void {
    this.timer.textContent = formatTime(time);
    if (hint !== this.hintText) {
      this.hintText = hint;
      this.hintEl.textContent = hint;
    }
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.toast.classList.remove('on');
  }

  setSection(name: string): void { this.section.textContent = name; }

  notify(text: string): void {
    this.toast.textContent = text;
    this.toast.classList.add('on');
    this.toastTimer = 2;
  }

  clear(): void { this.toast.classList.remove('on'); this.toastTimer = 0; }

  flash(): void {
    this.fade.classList.remove('flash');
    void this.fade.offsetWidth;
    this.fade.classList.add('flash');
  }
}
