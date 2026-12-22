import { formatDelta, formatTime } from '../game/GameState';
import { element, keyCap } from './dom';

const NOTICE_SECONDS = 2.2;
/** Two keys for the same move. All other keys of a hint belong together. */
const SLIDE_KEYS = ['C', 'Ctrl'];

/**
 * In-game overlay. Everything sits on the vertical axis of the view, like the hands of a dial at
 * noon: clock and section marks at twelve, key hints at six, the crosshair in the middle.
 */
export class HUD {
  private readonly root = element('div', 'hud');
  private readonly time = document.createTextNode('');
  private readonly ticks = element('div', 'hud-ticks');
  private readonly notice = element('div', 'hud-notice');
  private readonly hint = element('div', 'hud-hint');
  private shownTime = '';
  private noticeTimer = 0;

  constructor(parent: HTMLElement) {
    this.ticks.setAttribute('role', 'img');
    this.notice.setAttribute('role', 'status');
    this.hint.setAttribute('role', 'status');
    const clock = element('div', 'hud-clock', element('div', 'hud-time', this.time), this.ticks);
    this.root.append(element('div', 'hud-dot'), element('div', 'hud-top', clock, this.notice), this.hint);
    this.setTime(0);
    this.setVisible(false);
    parent.append(this.root);
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }

  /** Clears notices and the clock (new run). */
  reset(): void {
    this.hideNotice();
    this.setTime(0);
  }

  /** Called every frame: only touches the page when the text really differs. */
  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text === this.shownTime) return;
    this.shownTime = text;
    this.time.data = text;
  }

  /** Section progress; index is 0-based. */
  setSection(index: number, count: number): void {
    while (this.ticks.childElementCount < count) this.ticks.append(element('i'));
    while (this.ticks.childElementCount > count) this.ticks.lastElementChild!.remove();
    [...this.ticks.children].forEach((tick, i) => {
      tick.className = i < index ? 'done' : i === index ? 'current' : '';
    });
    this.ticks.setAttribute('aria-label', `Section ${index + 1} of ${count}`);
  }

  /** Announces a section, with the difference to the best run if there is one. `index` is 0-based. */
  showCheckpoint(name: string, index: number, delta: number | null): void {
    const content = [element('span', 'hud-notice-number', String(index + 1)), element('span', 'hud-notice-name', name)];
    if (delta !== null) content.push(element('span', 'hud-notice-delta', formatDelta(delta)));
    this.notice.replaceChildren(...content);
    this.notice.classList.add('visible');
    window.clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => this.hideNotice(), NOTICE_SECONDS * 1000);
  }

  private hideNotice(): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.classList.remove('visible');
  }

  /** Stays until the next call; null hides it. */
  setHint(hint: { keys: string[]; text: string } | null): void {
    // The old text stays in place while the plate fades out.
    if (hint) this.hint.replaceChildren(...keyCaps(hint.keys), element('span', 'hud-hint-text', hint.text));
    this.hint.classList.toggle('visible', hint !== null);
  }

  dispose(): void {
    window.clearTimeout(this.noticeTimer);
    this.root.remove();
  }
}

function keyCaps(keys: string[]): HTMLElement[] {
  if (!SLIDE_KEYS.every((key) => keys.includes(key))) return keys.map(keyCap);
  const [first, second] = SLIDE_KEYS.map(keyCap);
  return [first, element('span', 'or', 'or'), second];
}
