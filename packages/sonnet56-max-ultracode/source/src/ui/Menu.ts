/** Main menu, controls, settings, pause and finish screens. */
import { formatTime, type Settings } from '../game/Settings.ts';
import { buildControls } from './controlsView.ts';
import { arrowIcon, el, keyCap, richText } from './dom.ts';
import { buildSettings, type SettingsHooks } from './settingsPanel.ts';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartLevel(): void;
  onMainMenu(): void;
  /** Called on every change; the menu has already mutated `settings`. */
  onSettingsChange(settings: Settings): void;
  /** For interface sounds. */
  onUiSound(kind: 'hover' | 'click'): void;
}

export interface PauseInfo {
  time: number;
  sectionName: string;
}

export interface FinishInfo {
  time: number;
  /** Best time before this run, null on the first completion. */
  previousBest: number | null;
  best: number;
  isNewBest: boolean;
  falls: number;
  /** Time spent in each section, in course order. */
  splits: { name: string; seconds: number }[];
}

export type MenuScreen = 'main' | 'pause' | 'finish' | null;

/**
 * A key still held from play (Space to jump, say) must never press a button that has only just
 * appeared. Keyboard-style activations without a matching key-down on the button are ignored for
 * this long after a screen opens. On the finish screen a fresh press waits just as long.
 */
const KEY_GUARD_MS = 600;
const NOTICE_MS = 4500;

type View = 'main' | 'pause' | 'finish' | 'controls';

const VIEW_LABELS: Record<View, string> = {
  main: 'Main menu',
  pause: 'Paused',
  finish: 'Level complete',
  controls: 'Controls',
};

interface ButtonOptions {
  primary?: boolean;
  /** Key cap shown on the right of the button. */
  key?: string;
}

export class Menu {
  screen: MenuScreen = null;
  private readonly element: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private readonly settings: Settings;
  private readonly hooks: SettingsHooks;
  private readonly abort = new AbortController();

  private best: number | null = null;
  private pauseInfo: PauseInfo = { time: 0, sectionName: '' };
  /** Leaves the controls view; null while it is not open. */
  private back: (() => void) | null = null;
  /** The button that received the latest Enter or Space key-down. */
  private armed: HTMLButtonElement | null = null;
  private shownAt = 0;
  private noticeElement: HTMLElement | null = null;
  private noticeTimer = 0;

  constructor(container: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.callbacks = callbacks;
    this.settings = settings;
    this.hooks = {
      onChange: () => this.callbacks.onSettingsChange(this.settings),
      onUiSound: (kind) => this.callbacks.onUiSound(kind),
    };
    this.element = el('div', 'menu');
    this.element.hidden = true;
    container.appendChild(this.element);

    const signal = this.abort.signal;
    document.addEventListener('keydown', (event) => this.onKeyDown(event), { signal });
    document.addEventListener(
      'keyup',
      (event) => {
        if (event.key === 'Tab' && this.focusedButton()) this.callbacks.onUiSound('hover');
      },
      { signal },
    );
  }

  showMain(best: number | null): void {
    this.screen = 'main';
    this.best = best;
    this.renderMain('start');
  }

  showPause(info: PauseInfo): void {
    this.screen = 'pause';
    this.pauseInfo = info;
    this.renderPause('resume');
  }

  showFinish(info: FinishInfo): void {
    this.screen = 'finish';
    this.renderFinish(info);
  }

  hide(): void {
    this.screen = null;
    this.back = null;
    this.armed = null;
    this.clearNotice();
    this.element.hidden = true;
    delete this.element.dataset.screen;
    this.element.replaceChildren();
  }

  /** Show a short message on the current screen (for example when pointer lock was refused). */
  notice(text: string): void {
    if (!this.screen) return;
    this.clearNotice();
    const note = el('p', 'menu-notice', text);
    note.setAttribute('role', 'alert');
    this.element.append(note);
    this.noticeElement = note;
    this.noticeTimer = window.setTimeout(() => this.clearNotice(), NOTICE_MS);
  }

  dispose(): void {
    this.abort.abort();
    this.clearNotice();
    this.element.remove();
  }

  // ---------------------------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------------------------

  private renderMain(focus: 'start' | 'controls'): void {
    const start = this.button('Start Game', () => this.callbacks.onStart(), { primary: true });
    const controls = this.button('Controls', () => this.openControls(() => this.renderMain('controls')));
    const bestLine =
      this.best !== null && el('p', 'best', el('span', 'eyebrow', 'Best time'), el('strong', '', formatTime(this.best)));

    this.present(
      'main',
      el(
        'section',
        'menu-lead',
        el(
          'header',
          'brand',
          el('p', 'eyebrow', 'Courier run · Halden Reach'),
          el('h1', 'title', el('span', '', 'Vermilion'), ' ', el('span', 'title-accent', 'Line')),
          el('div', 'brand-line'),
          el('p', 'subtitle', 'Cross the rooftops. Deliver the parcel to the Beacon.'),
        ),
        el('nav', 'actions', start, controls),
        bestLine,
      ),
      el('aside', 'card card--settings', buildSettings(this.settings, this.hooks)),
      el('p', 'menu-footnote', ...richText('[F] Fullscreen   [Esc] Pause')),
    );
    this.focus(focus === 'start' ? start : controls);
  }

  private renderPause(focus: 'resume' | 'controls'): void {
    const resume = this.button('Resume', () => this.callbacks.onResume(), { primary: true });
    const checkpoint = this.button('Restart from checkpoint', () => this.callbacks.onRestartCheckpoint(), { key: 'R' });
    const level = this.button('Restart level', () => this.callbacks.onRestartLevel());
    const controls = this.button('Controls', () => this.openControls(() => this.renderPause('controls')));
    const main = this.button('Main menu', () => this.callbacks.onMainMenu());
    const { time, sectionName } = this.pauseInfo;

    this.present(
      'pause',
      el(
        'div',
        'card card--pause',
        el(
          'header',
          'card-header',
          el('div', '', el('p', 'eyebrow', 'Paused'), el('h2', 'heading', sectionName)),
          el('div', 'card-time', el('span', 'eyebrow', 'Run time'), el('strong', '', formatTime(time))),
        ),
        el(
          'div',
          'pause-grid',
          el('nav', 'actions', resume, checkpoint, level, controls, main),
          el('div', 'pause-settings', buildSettings(this.settings, this.hooks)),
        ),
      ),
    );
    this.focus(focus === 'resume' ? resume : controls);
  }

  private renderFinish(info: FinishInfo): void {
    const restart = this.button('Restart', () => this.callbacks.onRestartLevel(), { primary: true });
    const main = this.button('Main menu', () => this.callbacks.onMainMenu());

    let comparison = 'First delivery. That is the time to beat.';
    if (info.previousBest !== null) {
      // Compare the figures as they are printed (truncated to centiseconds).
      const difference = (Math.floor(info.time * 100) - Math.floor(info.previousBest * 100)) / 100;
      comparison =
        difference < 0
          ? `${(-difference).toFixed(2)} s faster than your previous best`
          : `${difference.toFixed(2)} s behind your best`;
    }

    const splits = el('ol', 'splits');
    for (const split of info.splits) {
      splits.append(el('li', '', el('span', 'splits-name', split.name), el('span', 'splits-time', formatTime(split.seconds))));
    }

    this.present(
      'finish',
      el(
        'div',
        'card card--finish',
        el(
          'header',
          'finish-header',
          el('p', 'eyebrow', 'Parcel delivered to the Beacon'),
          el('h2', 'finish-title', 'LEVEL COMPLETE'),
        ),
        el(
          'div',
          'finish-grid',
          el(
            'div',
            'finish-summary',
            el('span', 'eyebrow', 'Your time'),
            el('strong', 'finish-time', formatTime(info.time)),
            el('p', info.isNewBest ? 'finish-compare is-better' : 'finish-compare', comparison),
            el(
              'div',
              'stat',
              el('span', 'eyebrow', 'Best time'),
              el('strong', '', formatTime(info.best)),
              info.isNewBest && el('span', 'badge', 'New best'),
            ),
            el('div', 'stat', el('span', 'eyebrow', 'Falls'), el('strong', '', String(info.falls))),
          ),
          el('div', 'finish-splits', el('h3', 'subhead', 'Splits'), splits),
        ),
        el('nav', 'actions actions--row', restart, main),
      ),
    );
    this.focus(restart);
  }

  private openControls(leave: () => void): void {
    const goBack = (): void => {
      this.back = null;
      leave();
    };
    const backButton = this.button('Back', goBack, { key: 'Esc' });
    this.present(
      'controls',
      el(
        'div',
        'card card--controls',
        el('header', 'card-header', el('div', '', el('p', 'eyebrow', 'How to run'), el('h2', 'heading', 'Controls')), backButton),
        buildControls(),
      ),
    );
    this.back = goBack;
    this.focus(backButton);
  }

  // ---------------------------------------------------------------------------------------------
  // Building blocks
  // ---------------------------------------------------------------------------------------------

  private present(view: View, ...content: Node[]): void {
    this.back = null;
    this.armed = null;
    this.clearNotice();
    this.shownAt = performance.now();
    this.element.className = `menu menu--${view}`;
    this.element.dataset.screen = this.screen ?? '';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-label', VIEW_LABELS[view]);
    this.element.replaceChildren(el('div', 'menu-scrim'), ...content);
    this.element.hidden = false;
    this.element.scrollTop = 0;
  }

  private button(label: string, action: () => void, options: ButtonOptions = {}): HTMLButtonElement {
    const button = el('button', options.primary ? 'button button--primary' : 'button', el('span', 'button-label', label));
    button.type = 'button';
    if (options.key) button.append(keyCap(options.key));
    else if (options.primary) button.append(arrowIcon('button-arrow'));

    button.addEventListener('pointerenter', () => this.callbacks.onUiSound('hover'));
    // Space is the jump key, so a player still jumping across the line must not restart by accident
    // and lose the results.
    let early = false;
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (!event.repeat) early = this.screen === 'finish' && performance.now() - this.shownAt < KEY_GUARD_MS;
      if (early || event.repeat) event.preventDefault();
      else this.armed = button;
    });
    // Space acts on release, so an early press is cancelled there too.
    button.addEventListener('keyup', (event) => {
      if (early && event.key === ' ') event.preventDefault();
    });
    button.addEventListener('click', (event) => {
      const keyless = event.isTrusted && event.detail === 0 && this.armed !== button;
      if (keyless && performance.now() - this.shownAt < KEY_GUARD_MS) return;
      this.armed = null;
      this.callbacks.onUiSound('click');
      // Called straight from the click handler: the game requests pointer lock from inside it.
      action();
    });
    return button;
  }

  private focus(button: HTMLButtonElement): void {
    button.focus({ preventScroll: true });
  }

  private focusedButton(): HTMLButtonElement | null {
    const active = document.activeElement;
    return active instanceof HTMLButtonElement && this.element.contains(active) ? active : null;
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (!this.screen || event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.code === 'Escape' && this.back) {
      event.preventDefault();
      this.back();
      return;
    }

    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      const current = this.focusedButton();
      if (!current) return;
      const buttons = Array.from(this.element.querySelectorAll('button'));
      const step = event.code === 'ArrowDown' ? 1 : -1;
      const next = buttons[(buttons.indexOf(current) + step + buttons.length) % buttons.length];
      event.preventDefault();
      if (next !== current) {
        this.focus(next);
        this.callbacks.onUiSound('hover');
      }
      return;
    }

    // Pause-screen shortcuts: the same keys that work during play.
    if (this.screen === 'pause' && !this.back && !event.repeat && (event.code === 'KeyP' || event.code === 'KeyR')) {
      event.preventDefault();
      // The game's own key handling must not see this press once play resumes.
      event.stopPropagation();
      this.callbacks.onUiSound('click');
      if (event.code === 'KeyP') this.callbacks.onResume();
      else this.callbacks.onRestartCheckpoint();
    }
  }

  private clearNotice(): void {
    window.clearTimeout(this.noticeTimer);
    this.noticeElement?.remove();
    this.noticeElement = null;
  }
}
