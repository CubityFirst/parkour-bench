import { formatTime } from '../game/GameState';
import type { Hint } from '../world/Level';

const $ = (id: string) => document.getElementById(id)!;

/** In-run overlay: clock, progress, notices and contextual hints. */
export class HUD {
  private readonly root = $('hud');
  private readonly clock = $('clock');
  private readonly notice = $('notice');
  private readonly hint = $('hint');
  private readonly fade = $('fade');
  private readonly ticks: HTMLElement[] = [];
  private shown: Hint | null = null;
  private noticeTimer = 0;

  constructor(checkpoints: number) {
    for (let i = 0; i < checkpoints; i++) {
      const tick = document.createElement('i');
      $('progress').append(tick);
      this.ticks.push(tick);
    }
  }

  setVisible(on: boolean): void {
    this.root.classList.toggle('on', on);
  }

  setTime(t: number): void {
    this.clock.textContent = formatTime(t);
  }

  setProgress(done: number): void {
    this.ticks.forEach((el, i) => el.classList.toggle('done', i < done));
  }

  notify(title: string, delta: number | null = null): void {
    this.notice.replaceChildren();
    const name = document.createElement('b');
    name.textContent = title;
    this.notice.append(name);
    if (delta !== null) {
      const d = document.createElement('span');
      d.textContent = `${delta < 0 ? '−' : '+'}${Math.abs(delta).toFixed(2)}`;
      d.className = delta < 0 ? 'ahead' : 'behind';
      this.notice.append(d);
    }
    this.notice.classList.add('on');
    window.clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => this.clearNotice(), 2000);
  }

  clearNotice(): void {
    this.notice.classList.remove('on');
  }

  setHint(hint: Hint | null): void {
    if (hint === this.shown) return;
    this.shown = hint;
    this.hint.classList.toggle('on', !!hint);
    if (!hint) return;
    this.hint.replaceChildren(...hint.keys.map((k) => {
      const el = document.createElement('kbd');
      el.textContent = k;
      return el;
    }), hint.text);
  }

  /** White flash that covers the cut after a fall. */
  flash(): void {
    this.fade.classList.remove('go');
    void this.fade.offsetWidth;
    this.fade.classList.add('go');
  }
}
