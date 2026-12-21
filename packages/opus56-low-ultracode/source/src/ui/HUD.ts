import { formatTime } from '../game/GameState.ts';
import type { Hint } from '../world/Level.ts';

const el = (id: string): HTMLElement => document.getElementById(id)!;

/** In-run overlay. Writes to the DOM only when something changed. */
export class HUD {
  private readonly root = el('hud');
  private readonly timer = el('timer');
  private readonly hintBox = el('hint');
  private readonly notice = el('notice');
  private readonly fade = el('fade');
  private shownTime = '';
  private shownHint: Hint | null = null;
  private noticeTimer = 0;

  set visible(v: boolean) {
    this.root.hidden = !v;
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.shownTime) this.timer.textContent = this.shownTime = text;
  }

  setHint(hint: Hint | null): void {
    if (hint === this.shownHint) return;
    this.shownHint = hint;
    this.hintBox.classList.toggle('on', hint !== null);
    if (!hint) return;
    const keys = hint.keys.map((k) => {
      const kbd = document.createElement('kbd');
      kbd.textContent = k;
      return kbd;
    });
    this.hintBox.replaceChildren(...keys, hint.text);
  }

  checkpoint(name: string, time: number, delta: number | null): void {
    const title = document.createElement('strong');
    title.textContent = name;
    const sub = document.createElement('span');
    sub.textContent = formatTime(time);
    this.notice.replaceChildren(title, sub);
    if (delta !== null) {
      const diff = document.createElement('em');
      diff.textContent = `${delta < 0 ? '-' : '+'}${Math.abs(delta).toFixed(2)}`;
      diff.className = delta < 0 ? 'ahead' : 'behind';
      this.notice.append(diff);
    }
    this.notice.classList.add('on');
    clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => this.notice.classList.remove('on'), 2200);
  }

  clearNotice(): void {
    clearTimeout(this.noticeTimer);
    this.notice.classList.remove('on');
  }

  /** White flash that hides the respawn cut. */
  flash(): void {
    this.fade.classList.remove('run');
    void this.fade.offsetWidth; // restart the animation
    this.fade.classList.add('run');
  }
}
