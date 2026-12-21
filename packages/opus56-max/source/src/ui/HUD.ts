import { formatDelta, formatTime } from '../game/GameState.ts';
import type { HintSpec } from '../world/Level.ts';
import { el, keycaps } from './dom.ts';

const NOTICE_SECONDS = 2.6;

/** What is on screen during a run: clock, crosshair, hints and notices. */
export class HUD {
  readonly element: HTMLElement;
  /** A key that hints leave out, because the browser would act on it as well. */
  avoidedKey: string | null = null;
  private readonly clock = el('span', 'clock-time', formatTime(0));
  private readonly momentum = el('span', 'clock-momentum');
  private readonly notice = el('div', 'notice');
  private readonly hint = el('div', 'hint');
  private readonly restart = el('div', 'restart', el('span', '', 'Restarting run'), el('span', 'restart-bar'));

  private shownTime = '';
  private shownMomentum = -1;
  private shownHint: HintSpec | null = null;
  private noticeTimer = 0;

  constructor() {
    this.notice.setAttribute('role', 'status');
    this.element = el(
      'div',
      'hud',
      el('div', 'clock', this.clock, this.momentum),
      el('div', 'crosshair'),
      this.notice,
      this.hint,
      this.restart,
    );
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.element.classList.toggle('is-visible', visible);
  }

  update(time: number, momentum: number): void {
    const text = formatTime(time);
    if (text !== this.shownTime) {
      this.shownTime = text;
      this.clock.textContent = text;
    }
    const share = Math.round(momentum * 100) / 100;
    if (share !== this.shownMomentum) {
      this.shownMomentum = share;
      this.momentum.style.transform = `scaleX(${share})`;
    }
  }

  /** @param delta seconds compared with the best run, or null without one */
  showCheckpoint(number: number, name: string, delta: number | null): void {
    const split = el('span', 'notice-split', delta === null ? 'Checkpoint' : formatDelta(delta));
    split.classList.toggle('is-behind', delta !== null && delta > 0);
    this.notice.replaceChildren(el('span', 'notice-number', String(number)), el('span', 'notice-name', name), split);
    this.notice.classList.remove('is-visible');
    // Reading the size makes the browser notice the restart of the animation.
    void this.notice.offsetWidth;
    this.notice.classList.add('is-visible');
    window.clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => this.notice.classList.remove('is-visible'), NOTICE_SECONDS * 1000);
  }

  hideNotice(): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.classList.remove('is-visible');
  }

  showHint(hint: HintSpec | null): void {
    if (hint === this.shownHint) return;
    this.shownHint = hint;
    // The old text stays in place while the plate fades out.
    if (hint) {
      const keys = hint.keys.filter((key) => key !== this.avoidedKey);
      this.hint.replaceChildren(keycaps(keys), el('span', '', hint.text));
    }
    this.hint.classList.toggle('is-visible', hint !== null);
  }

  /** @param share how long the restart key has been held, 0..1 */
  showRestart(share: number): void {
    this.restart.classList.toggle('is-visible', share > 0);
    this.restart.style.setProperty('--share', share.toFixed(3));
  }
}
