import { formatDelta, formatTime } from '../game/GameState';
import type { Hint } from '../world/CourseBuilder';
import { el } from './dom';

/** In-run overlay: crosshair, timer, flow line, hints and checkpoint notices. */
export class HUD {
  private readonly root = el('div', 'hud');
  private readonly timer = el('div', 'hud-timer', '0:00.00');
  private readonly progress = el('div', 'hud-progress');
  private readonly flow = el('i');
  private readonly hint = el('div', 'hud-hint');
  private readonly notice = el('div', 'hud-notice');
  private shownHint: Hint | null = null;
  private noticeTimeout = 0;

  constructor(parent: HTMLElement) {
    this.notice.setAttribute('role', 'status');
    this.root.append(
      el('div', 'hud-crosshair'),
      el('div', 'hud-clock', this.timer, el('div', 'hud-flow', this.flow), this.progress),
      this.notice,
      this.hint,
    );
    parent.append(this.root);
  }

  set visible(value: boolean) {
    this.root.classList.toggle('is-visible', value);
  }

  update(time: number, flow: number): void {
    this.timer.textContent = formatTime(time);
    this.flow.style.transform = `scaleX(${flow.toFixed(3)})`;
  }

  setProgress(index: number, count: number): void {
    this.progress.replaceChildren(
      ...Array.from({ length: count }, (_, i) => el('span', i <= index ? 'is-done' : '')),
    );
  }

  setHint(hint: Hint | null): void {
    if (hint === this.shownHint) return;
    this.shownHint = hint;
    if (hint) {
      this.hint.replaceChildren(
        el('span', 'keys', ...hint.keys.map((k) => el('kbd', '', k))),
        el('span', '', hint.text),
      );
    }
    this.hint.classList.toggle('is-visible', hint !== null);
  }

  /** Brief notice; `delta` compares against the best run where one exists. */
  showNotice(title: string, detail: string, delta: number | null = null): void {
    const row = el('div', 'hud-notice-detail', detail);
    if (delta !== null) row.append(el('b', delta <= 0 ? 'is-ahead' : 'is-behind', formatDelta(delta)));
    this.notice.replaceChildren(el('div', 'hud-notice-title', title), row);
    this.notice.classList.add('is-visible');
    clearTimeout(this.noticeTimeout);
    this.noticeTimeout = window.setTimeout(() => this.notice.classList.remove('is-visible'), 2400);
  }

  reset(): void {
    this.setHint(null);
    this.notice.classList.remove('is-visible');
  }
}
