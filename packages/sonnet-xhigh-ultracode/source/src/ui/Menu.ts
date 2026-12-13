/**
 * Menu overlays: title screen, controls panel, pause menu and the level-complete screen.
 *
 * All screens live in the DOM permanently and are shown / hidden with a class (opacity +
 * visibility transitions), so there is no per-frame JS and no layout work while playing.
 * Layout and look are entirely in styles/main.css.
 *
 * Contract notes
 *  - Start / Resume / Restart callbacks run synchronously inside the click handler, so the
 *    game may request pointer lock from them (it needs a user gesture).
 *  - After Start / Resume / Restart run, the menu closes itself - unless the callback already
 *    opened another screen, in which case that screen is left alone.
 *  - "Main menu" only calls onQuitToMenu(); the game is expected to answer with showMain().
 *  - ESC handling is the game's job.
 */
import { DEFAULT_SETTINGS } from '../config';
import type { MenuCallbacks, RunResult, Settings } from '../types';
import { el, formatTime, renderKeyText } from './format';

type ScreenId = 'main' | 'pause' | 'finish' | 'controls';
type Backdrop = 'none' | 'side' | 'veil';
type Action = 'start' | 'resume' | 'restart-run' | 'restart-checkpoint' | 'quit' | 'controls' | 'back';

const SENSITIVITY = { min: 0.2, max: 3.0, step: 0.05 } as const;
const VOLUME = { min: 0, max: 1, step: 0.01 } as const;

/** Rows of the controls panel. Same `{KEY}` syntax as the HUD hints. */
const CONTROL_ROWS: ReadonlyArray<readonly [keys: string, action: string]> = [
  ['{W}{A}{S}{D}', 'Move'],
  ['{Mouse}', 'Look around'],
  ['{Shift}', 'Sprint'],
  ['{Space}', 'Jump (hold = higher)'],
  ['{Ctrl} / {C}', 'Slide'],
  ['{E}', 'Vault'],
  ['{R}', 'Restart from checkpoint'],
  ['{Esc}', 'Pause'],
];

const TIPS: readonly string[] = [
  'Wall-run by jumping at red-marked walls while sprinting.',
  'Slide under low ducts to keep your speed.',
  'Hold sprint to build momentum.',
];

/** Snaps to the slider grid and trims float noise (0.1 + 0.2 style artefacts). */
function snap(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(4));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Returns a clamped, grid-snapped copy; invalid numbers fall back to the defaults. */
function sanitizeSettings(s: Settings): Settings {
  const sens = Number.isFinite(s.mouseSensitivity) ? s.mouseSensitivity : DEFAULT_SETTINGS.mouseSensitivity;
  const vol = Number.isFinite(s.volume) ? s.volume : DEFAULT_SETTINGS.volume;
  return {
    mouseSensitivity: clamp(snap(sens, SENSITIVITY.step), SENSITIVITY.min, SENSITIVITY.max),
    reduceMotion: Boolean(s.reduceMotion),
    volume: clamp(snap(vol, VOLUME.step), VOLUME.min, VOLUME.max),
  };
}

function button(label: string, action: Action, variant: 'primary' | 'secondary' | 'row'): HTMLButtonElement {
  const b = el('button', `rf-btn rf-btn--${variant}`, label);
  b.type = 'button';
  b.dataset.action = action;
  return b;
}

/** Marks an element for the staggered entrance animation (see `.rf-rise` in main.css). */
function rise<T extends HTMLElement>(node: T, order: number): T {
  node.classList.add('rf-rise');
  node.style.setProperty('--i', String(order));
  return node;
}

interface RangeControl {
  row: HTMLElement;
  input: HTMLInputElement;
  out: HTMLElement;
}

/** One copy of the settings block (the main menu and the pause menu each own one). */
interface SettingsView {
  block: HTMLElement;
  sensitivity: RangeControl;
  volume: RangeControl;
  reduce: { row: HTMLElement; input: HTMLInputElement; out: HTMLElement };
}

export class Menu {
  private readonly host: HTMLElement;
  private readonly rootEl: HTMLDivElement;
  private readonly callbacks: MenuCallbacks;
  private readonly abort = new AbortController();
  private readonly screens = {} as Record<ScreenId, HTMLElement>;
  private readonly views: SettingsView[] = [];

  private settings: Settings;
  private current: ScreenId | null = null;
  /** Screen the controls panel was opened from (and returns to). */
  private controlsFrom: 'main' | 'pause' = 'main';
  /** Bumped on every screen change so callbacks that reshow a menu are detected. */
  private stamp = 0;

  private bestRow!: HTMLElement;
  private bestTime!: HTMLElement;
  private finishTime!: HTMLElement;
  private finishBest!: HTMLElement;
  private finishTag!: HTMLElement;

  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.host = root;
    this.callbacks = callbacks;
    this.settings = sanitizeSettings(settings);

    this.rootEl = el('div', 'rf-menu');
    this.rootEl.dataset.backdrop = 'none';
    this.rootEl.append(el('div', 'rf-backdrop rf-backdrop--side'), el('div', 'rf-backdrop rf-backdrop--veil'));

    this.screens.main = this.buildMain();
    this.screens.controls = this.buildControls();
    this.screens.pause = this.buildPause();
    this.screens.finish = this.buildFinish();
    this.rootEl.append(this.screens.main, this.screens.controls, this.screens.pause, this.screens.finish);

    const { signal } = this.abort;
    this.rootEl.addEventListener('click', this.onClick, { signal });
    this.rootEl.addEventListener('keydown', this.onKeyDown, { signal });

    this.syncViews();
    this.host.appendChild(this.rootEl);
  }

  /** True while any menu screen (including the controls panel) is showing. */
  get isOpen(): boolean {
    return this.current !== null;
  }

  /** Title screen. `bestTime` (seconds) is shown when not null. */
  showMain(bestTime: number | null): void {
    const hasBest = bestTime !== null && Number.isFinite(bestTime) && bestTime > 0;
    this.bestRow.hidden = !hasBest;
    if (hasBest) this.bestTime.textContent = formatTime(bestTime);
    this.activate('main', 'side');
  }

  showPause(): void {
    this.activate('pause', 'veil');
  }

  showFinish(result: RunResult): void {
    this.finishTime.textContent = formatTime(result.time);
    this.finishBest.textContent = formatTime(result.best);
    this.finishTag.hidden = !result.newBest;
    this.activate('finish', 'veil');
  }

  /** Hides everything and drops keyboard focus so Space / Enter in-game can't re-press a button. */
  hide(): void {
    this.stamp++;
    this.current = null;
    for (const screen of Object.values(this.screens)) screen.classList.remove('is-active');
    this.rootEl.dataset.backdrop = 'none';
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && this.rootEl.contains(focused)) focused.blur();
  }

  /** Pushes externally changed settings (e.g. loaded from storage) into the controls. Does not fire the callback. */
  setSettings(s: Settings): void {
    this.settings = sanitizeSettings(s);
    this.syncViews();
  }

  dispose(): void {
    this.abort.abort();
    this.hide();
    this.rootEl.remove();
    this.views.length = 0;
  }

  /* ------------------------------------------------------------------ */
  /* Screen switching                                                    */
  /* ------------------------------------------------------------------ */

  private activate(id: ScreenId, backdrop: Backdrop, focusSelector = '[data-autofocus]'): void {
    this.stamp++;
    this.current = id;
    for (const key of Object.keys(this.screens) as ScreenId[]) {
      this.screens[key].classList.toggle('is-active', key === id);
    }
    this.rootEl.dataset.backdrop = backdrop;
    // The screen is already visible after this style flush, so focus() takes effect immediately.
    this.screens[id].querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
  }

  private openControls(): void {
    this.controlsFrom = this.current === 'pause' ? 'pause' : 'main';
    this.screens.controls.dataset.from = this.controlsFrom;
    this.activate('controls', this.controlsFrom === 'pause' ? 'veil' : 'side');
  }

  private closeControls(): void {
    const target = this.controlsFrom;
    this.activate(target, target === 'pause' ? 'veil' : 'side', '[data-action="controls"]');
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  private readonly onClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest<HTMLButtonElement>('button[data-action]');
    if (!btn) return;

    switch (btn.dataset.action as Action) {
      case 'start':
        this.fireAndClose(() => this.callbacks.onStart());
        break;
      case 'resume':
        this.fireAndClose(() => this.callbacks.onResume());
        break;
      case 'restart-run':
        this.fireAndClose(() => this.callbacks.onRestartRun());
        break;
      case 'restart-checkpoint':
        this.fireAndClose(() => this.callbacks.onRestartCheckpoint());
        break;
      case 'quit':
        this.callbacks.onQuitToMenu();
        break;
      case 'controls':
        this.openControls();
        break;
      case 'back':
        this.closeControls();
        break;
    }
  };

  /** Runs a game callback inside the click gesture, then closes the menu unless the callback changed screens. */
  private fireAndClose(callback: () => void): void {
    const before = this.stamp;
    callback();
    if (this.stamp === before) this.hide();
  }

  /** Up / Down move between the buttons of the active screen (sliders keep their native arrow keys). */
  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const from = event.target;
    if (!(from instanceof HTMLButtonElement)) return;
    const screen = from.closest('.rf-screen');
    if (!screen) return;
    const buttons = Array.from(screen.querySelectorAll<HTMLButtonElement>('button[data-action]'));
    const at = buttons.indexOf(from);
    if (at < 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    buttons[(at + step + buttons.length) % buttons.length].focus();
  };

  private readonly onSettingsInput = (view: SettingsView): void => {
    this.settings = sanitizeSettings({
      mouseSensitivity: Number(view.sensitivity.input.value),
      reduceMotion: view.reduce.input.checked,
      volume: Number(view.volume.input.value),
    });
    this.syncViews();
    this.callbacks.onSettingsChange({ ...this.settings });
  };

  /* ------------------------------------------------------------------ */
  /* Settings block                                                      */
  /* ------------------------------------------------------------------ */

  private createRange(id: string, label: string, limits: { min: number; max: number; step: number }): RangeControl {
    const row = el('div', 'rf-setting');
    const text = el('label', 'rf-setting__label', label);
    text.htmlFor = id;
    const input = el('input', 'rf-range');
    input.type = 'range';
    input.id = id;
    input.min = String(limits.min);
    input.max = String(limits.max);
    input.step = String(limits.step);
    const control = el('div', 'rf-setting__control');
    control.appendChild(input);
    const out = el('span', 'rf-setting__value');
    out.setAttribute('aria-hidden', 'true');
    row.append(text, control, out);
    return { row, input, out };
  }

  private createSwitch(id: string, label: string): SettingsView['reduce'] {
    const row = el('div', 'rf-setting rf-setting--switch');
    const text = el('label', 'rf-setting__label', label);
    text.htmlFor = id;
    const input = el('input', 'rf-switch__input');
    input.type = 'checkbox';
    input.id = id;
    input.setAttribute('role', 'switch');
    const track = el('span', 'rf-switch__track');
    track.appendChild(el('span', 'rf-switch__knob'));
    const wrap = el('label', 'rf-switch');
    wrap.append(input, track);
    const control = el('div', 'rf-setting__control');
    control.appendChild(wrap);
    const out = el('span', 'rf-setting__value');
    out.setAttribute('aria-hidden', 'true');
    row.append(text, control, out);
    return { row, input, out };
  }

  /** `stacked` puts each slider under its label (for the narrow pause column). */
  private createSettingsBlock(stacked: boolean): HTMLElement {
    const n = this.views.length;
    const block = el('div', stacked ? 'rf-settings rf-settings--stack' : 'rf-settings');
    block.setAttribute('role', 'group');
    block.setAttribute('aria-label', 'Settings');

    const sensitivity = this.createRange(`rf-sens-${n}`, 'Mouse sensitivity', SENSITIVITY);
    const reduce = this.createSwitch(`rf-reduce-${n}`, 'Reduce camera motion');
    const volume = this.createRange(`rf-volume-${n}`, 'Volume', VOLUME);
    block.append(el('div', 'rf-settings__title', 'SETTINGS'), sensitivity.row, reduce.row, volume.row);

    const view: SettingsView = { block, sensitivity, volume, reduce };
    this.views.push(view);
    block.addEventListener('input', () => this.onSettingsInput(view), { signal: this.abort.signal });
    return block;
  }

  /** Writes `this.settings` into every settings block (value, read-out and slider fill). */
  private syncViews(): void {
    const { mouseSensitivity, reduceMotion, volume } = this.settings;
    for (const view of this.views) {
      this.syncRange(view.sensitivity, mouseSensitivity, SENSITIVITY, `${mouseSensitivity.toFixed(2)}×`);
      this.syncRange(view.volume, volume, VOLUME, `${Math.round(volume * 100)}%`);
      view.reduce.input.checked = reduceMotion;
      view.reduce.input.setAttribute('aria-checked', String(reduceMotion));
      view.reduce.out.textContent = reduceMotion ? 'ON' : 'OFF';
    }
  }

  private syncRange(control: RangeControl, value: number, limits: { min: number; max: number }, text: string): void {
    const raw = String(value);
    if (control.input.value !== raw) control.input.value = raw;
    control.out.textContent = text;
    // Drives the filled part of the track (see .rf-range in main.css).
    const fill = ((value - limits.min) / (limits.max - limits.min)) * 100;
    control.input.style.setProperty('--fill', `${fill}%`);
  }

  /* ------------------------------------------------------------------ */
  /* Screen construction                                                 */
  /* ------------------------------------------------------------------ */

  private screen(id: ScreenId, label: string): HTMLElement {
    const section = el('section', `rf-screen rf-screen--${id}`);
    section.setAttribute('role', 'dialog');
    section.setAttribute('aria-modal', 'true');
    section.setAttribute('aria-label', label);
    return section;
  }

  private buildMain(): HTMLElement {
    const screen = this.screen('main', 'Main menu');
    const panel = el('div', 'rf-panel rf-panel--main');

    const title = el('h1', 'rf-title');
    const line2 = el('span', 'rf-title__line');
    line2.append(el('span', undefined, 'FLOW'), el('i', 'rf-title__slash'));
    title.append(el('span', undefined, 'ROOFTOP'), line2);

    const tagline = el('p', 'rf-tagline', 'Run the rooftops. Never lose momentum.');

    this.bestRow = el('div', 'rf-best');
    this.bestRow.hidden = true;
    this.bestTime = el('span', 'rf-best__time');
    this.bestRow.append(el('span', 'rf-best__label', 'BEST'), this.bestTime);

    const start = button('Start game', 'start', 'primary');
    start.dataset.autofocus = '';
    const actions = el('div', 'rf-actions');
    actions.append(start, button('Controls', 'controls', 'secondary'));

    const settings = this.createSettingsBlock(false);
    const foot = el('p', 'rf-foot', 'The mouse is captured while you play. Esc pauses.');

    panel.append(
      rise(title, 0),
      rise(tagline, 1),
      rise(this.bestRow, 2),
      rise(actions, 3),
      rise(settings, 4),
      rise(foot, 5),
    );
    screen.appendChild(panel);
    return screen;
  }

  private buildControls(): HTMLElement {
    const screen = this.screen('controls', 'Controls');
    screen.dataset.from = 'main';
    const panel = el('div', 'rf-panel rf-panel--controls');

    const heading = el('h2', 'rf-heading');
    heading.append(el('i', 'rf-heading__slash'), document.createTextNode('CONTROLS'));

    const list = el('ul', 'rf-controls');
    for (const [keys, action] of CONTROL_ROWS) {
      const item = el('li');
      const keyCell = el('span', 'rf-controls__keys');
      renderKeyText(keyCell, keys);
      item.append(keyCell, el('span', 'rf-controls__action', action));
      list.appendChild(item);
    }

    const tips = el('ul', 'rf-tips');
    for (const tip of TIPS) tips.appendChild(el('li', undefined, tip));

    const back = button('Back', 'back', 'secondary');
    back.dataset.autofocus = '';

    panel.append(rise(heading, 0), rise(list, 1), rise(tips, 2), rise(back, 3));
    screen.appendChild(panel);
    return screen;
  }

  private buildPause(): HTMLElement {
    const screen = this.screen('pause', 'Paused');
    const sheet = el('div', 'rf-sheet');

    const heading = el('h2', 'rf-heading rf-heading--large');
    heading.append(el('i', 'rf-heading__slash'), document.createTextNode('PAUSED'));

    const resume = button('Resume', 'resume', 'primary');
    resume.dataset.autofocus = '';
    const list = el('nav', 'rf-list');
    list.setAttribute('aria-label', 'Pause menu');
    list.append(
      resume,
      button('Restart from checkpoint', 'restart-checkpoint', 'row'),
      button('Restart run', 'restart-run', 'row'),
      button('Controls', 'controls', 'row'),
      button('Main menu', 'quit', 'row'),
    );

    const side = el('div', 'rf-sheet__side');
    side.appendChild(this.createSettingsBlock(true));

    // Grid areas (main.css): heading across the top, buttons left, settings right.
    sheet.append(rise(heading, 0), rise(list, 1), rise(side, 2));
    screen.appendChild(sheet);
    return screen;
  }

  private buildFinish(): HTMLElement {
    const screen = this.screen('finish', 'Level complete');
    const card = el('div', 'rf-finish');

    const eyebrow = el('p', 'rf-finish__eyebrow');
    eyebrow.append(el('i', 'rf-heading__slash'), document.createTextNode('ROOFTOP FLOW'));

    const title = el('h2', 'rf-finish__title', 'LEVEL COMPLETE');

    this.finishTime = el('div', 'rf-finish__time');
    const timeBlock = el('div', 'rf-finish__timeblock');
    timeBlock.append(el('span', 'rf-finish__label', 'YOUR TIME'), this.finishTime);

    this.finishBest = el('span', 'rf-finish__best-time');
    this.finishTag = el('span', 'rf-tag');
    this.finishTag.appendChild(el('span', undefined, 'NEW BEST'));
    this.finishTag.hidden = true;
    const bestRow = el('div', 'rf-finish__best');
    bestRow.append(el('span', 'rf-finish__label', 'BEST'), this.finishBest, this.finishTag);

    const restart = button('Restart', 'restart-run', 'primary');
    restart.dataset.autofocus = '';
    const actions = el('div', 'rf-actions');
    actions.append(restart, button('Main menu', 'quit', 'secondary'));

    card.append(rise(eyebrow, 0), rise(title, 1), rise(timeBlock, 2), rise(bestRow, 3), rise(actions, 4));
    screen.appendChild(card);
    return screen;
  }
}
