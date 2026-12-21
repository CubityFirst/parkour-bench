import { formatTime } from '../game/GameState.ts';
import type { Hint } from '../world/Course.ts';

/** In-run overlay. Only touches the DOM when something changed. */
export class HUD {
  private readonly root = document.createElement('div');
  private readonly timer: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly cross: HTMLElement;
  private readonly fade: HTMLElement;
  private toastLeft = 0;
  private hintKey = '';

  constructor(parent: HTMLElement) {
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="fade"></div>
      <div class="cross"><span>E</span></div>
      <div class="timer">0:00.00</div>
      <div class="toast" role="status"></div>
      <div class="hint"></div>`;
    const get = (s: string): HTMLElement => this.root.querySelector<HTMLElement>(s)!;
    this.timer = get('.timer');
    this.toast = get('.toast');
    this.hint = get('.hint');
    this.cross = get('.cross');
    this.fade = get('.fade');
    parent.append(this.root);
  }

  setVisible(on: boolean): void { this.root.classList.toggle('on', on); }

  update(time: number, hint: Hint | null, canVault: boolean, dt: number): void {
    const text = formatTime(time);
    if (this.timer.textContent !== text) this.timer.textContent = text;
    this.cross.classList.toggle('ready', canVault);
    const key = hint ? hint.keys + hint.text : '';
    if (key !== this.hintKey) {
      this.hintKey = key;
      this.hint.classList.toggle('on', hint !== null);
      if (hint) {
        const keys = document.createElement('b');
        keys.textContent = hint.keys;
        this.hint.replaceChildren(keys, document.createTextNode(hint.text));
      }
    }
    if (this.toastLeft > 0) {
      this.toastLeft -= dt;
      if (this.toastLeft <= 0) this.toast.classList.remove('on');
    }
  }

  checkpoint(name: string, number: number, total: number, delta: number | null): void {
    const title = document.createElement('b');
    title.textContent = name;
    const info = document.createElement('span');
    info.textContent = `Checkpoint ${number} of ${total}`;
    this.toast.replaceChildren(title, info);
    if (delta !== null) {
      const d = document.createElement('i');
      d.className = delta <= 0 ? 'ahead' : 'behind';
      d.textContent = `${delta <= 0 ? '−' : '+'}${Math.abs(delta).toFixed(2)}`;
      this.toast.append(d);
    }
    this.toast.classList.add('on');
    this.toastLeft = 2.6;
  }

  clear(): void {
    this.toast.classList.remove('on');
    this.toastLeft = 0;
  }

  /** Brief white-out covering a respawn. */
  flash(): void {
    this.fade.getAnimations().forEach((a) => a.cancel());
    this.fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
  }
}
