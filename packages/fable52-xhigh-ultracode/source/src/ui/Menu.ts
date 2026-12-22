/**
 * Menu overlays (plain DOM): title screen, controls reference, pause menu and the finish screen.
 *
 * The game keeps rendering behind the menus, so every screen is a single column on a
 * soft scrim in the left part of the view rather than a full-screen panel.
 * The look lives in styles/main.css.
 */
import { formatTime, SENSITIVITY_MAX, SENSITIVITY_MIN } from '../game/Settings';
import type { Settings, SettingsData } from '../game/Settings';

export type MenuScreen = 'none' | 'main' | 'controls' | 'pause' | 'finish';

export interface MenuCallbacks {
  /** "Start Game" on the main menu. Called synchronously inside the click (user gesture). */
  onStart(): void;
  /** "Resume" on the pause menu. Called synchronously inside the click (user gesture). */
  onResume(): void;
  /** Restart the whole run from the level start (pause menu and finish screen). */
  onRestartRun(): void;
  /** Respawn at the latest checkpoint (pause menu). */
  onRestartCheckpoint(): void;
  /** Back to the main menu. */
  onQuitToMenu(): void;
  /** Optional UI feedback sounds. */
  onUiSound?(kind: 'hover' | 'click'): void;
}

export interface FinishSummary {
  /** Completion time in seconds. */
  time: number;
  /** Best time after this run (seconds), or null when there is none: the run was not recorded and nothing is on record. */
  best: number | null;
  /** Best time before this run, or null when this was the first completion. */
  previousBest: number | null;
  isNewBest: boolean;
  /** False for a run the debug API took part in: its time is shown but never stored. */
  recorded: boolean;
  /** Time at which each checkpoint was reached, in route order. */
  splits: { label: string; time: number }[];
  /** Number of respawns during the run. */
  respawns: number;
}

type OverlayScreen = Exclude<MenuScreen, 'none'>;

const OVERLAY_SCREENS: readonly OverlayScreen[] = ['main', 'controls', 'pause', 'finish'];

const TAGLINE = 'Find the line. Keep the speed.';
/** Finish screen, under the time of a run that the debug API took part in. */
const UNRECORDED_NOTE = 'Debug run, not recorded';
/** Shown in place of a best time while there is none. */
const NO_TIME = '\u2013';

/**
 * Enter / Space are ignored for a moment after a screen opens, so a jump that was mashed while
 * crossing the finish line (or the key press that opened the screen) cannot dismiss it unseen.
 */
const KEY_GUARD_MS = 250;
const FINISH_KEY_GUARD_MS = 800;

/**
 * Mirrored onto the UI root while camera motion is set to Reduced. The HUD shares that
 * root, and its speed-streak overlay switches off through this class (see main.css).
 */
const MOTION_REDUCED_CLASS = 'is-motion-reduced';

interface ControlEntry {
  action: string;
  /** Extra detail shown next to the action name. */
  note?: string;
  keys: readonly string[];
  /** The keys are alternatives ("Ctrl / C") rather than a set that belongs together ("W A S D"). */
  either?: boolean;
}

const CONTROL_ENTRIES: readonly ControlEntry[] = [
  { action: 'Move', note: 'or the arrow keys', keys: ['W', 'A', 'S', 'D'] },
  { action: 'Look', keys: ['Mouse'] },
  { action: 'Sprint', keys: ['Shift'] },
  { action: 'Jump', note: 'hold for height', keys: ['Space'] },
  { action: 'Slide', keys: ['Ctrl', 'C'], either: true },
  { action: 'Vault / climb', keys: ['E'] },
  { action: 'Restart from checkpoint', keys: ['R'] },
  { action: 'Pause', keys: ['Esc', 'P'], either: true },
];

const TECHNIQUE_TIPS: readonly { title: string; text: string }[] = [
  { title: 'Wall run', text: 'Jump alongside a wall and hold W. Jump again to leap off.' },
  { title: 'Ledges', text: 'Jump toward an edge to climb it.' },
  { title: 'Flow', text: 'Keep sprinting to build momentum.' },
];

/** One screen: its root element and the button that receives focus when it opens. */
interface ScreenView {
  screen: HTMLElement;
  primary: HTMLButtonElement;
}

/** The settings rows exist once and are moved into whichever screen is showing them. */
interface SettingsPanel {
  element: HTMLElement;
  sync(values: Readonly<SettingsData>): void;
}

interface BoundControl<T> {
  row: HTMLElement;
  set(value: T): void;
}

interface SliderOptions {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  format(value: number): string;
  commit(value: number): void;
}

interface ToggleOptions {
  id: string;
  label: string;
  /** Captions of the two positions; the first one is the "on" state. */
  on: string;
  off: string;
  commit(on: boolean): void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createScreen(name: OverlayScreen, label: string, wide = false): { screen: HTMLElement; panel: HTMLElement } {
  const screen = el('section', `menu__screen menu__screen--${name}`);
  screen.setAttribute('aria-label', label);
  const panel = el('div', wide ? 'menu__panel menu__panel--wide' : 'menu__panel');
  screen.append(panel);
  return { screen, panel };
}

/** The upward chevron from the page icon, drawn in the current text colour. */
function createBrandMark(): SVGSVGElement {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('class', 'menu__mark');
  svg.setAttribute('viewBox', '7 8 18 14');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(namespace, 'path');
  path.setAttribute('d', 'M7 22 16 8l9 14h-5l-4-6.5L12 22z');
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

function createNotice(): HTMLParagraphElement {
  const notice = el('p', 'menu__notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  return notice;
}

/** A time as two elements, so the hundredths can be set smaller than the minutes and seconds. */
function setTimeParts(target: HTMLElement, seconds: number): void {
  const text = formatTime(seconds);
  target.replaceChildren(
    el('span', undefined, text.slice(0, -3)),
    el('span', 'menu__time-fraction', text.slice(-3)),
  );
}

/**
 * A time in hundredths of a second, exactly as formatTime prints it. Differences are taken
 * between these, so every derived figure adds up to the times shown next to it.
 */
function shownHundredths(seconds: number): number {
  const [minutes, rest] = formatTime(seconds).split(':');
  return Number(minutes) * 6000 + Math.round(Number(rest) * 100);
}

/** A duration given in hundredths, e.g. "12.58" or "1:04.10". */
function formatDuration(hundredths: number): string {
  const total = Math.max(0, hundredths);
  const minutes = Math.floor(total / 6000);
  const seconds = ((total % 6000) / 100).toFixed(2);
  return minutes > 0 ? `${minutes}:${seconds.padStart(5, '0')}` : seconds;
}

/** Signed difference in hundredths, e.g. "\u22120.82" or "+1:04.10". */
function formatDelta(hundredths: number): string {
  return (hundredths < 0 ? '\u2212' : '+') + formatDuration(Math.abs(hundredths));
}

export class Menu {
  private readonly root: HTMLElement;
  private readonly settings: Settings;
  private readonly callbacks: MenuCallbacks;
  /** Aborting this removes every DOM listener the menu registered. */
  private readonly listeners = new AbortController();
  private readonly unsubscribeSettings: () => void;

  private readonly container: HTMLDivElement;
  private readonly views: Record<OverlayScreen, ScreenView>;
  private readonly settingsPanel: SettingsPanel;
  private readonly settingsSlots: Record<'main' | 'pause', HTMLElement>;
  private readonly notices: readonly HTMLElement[];
  private readonly bestTime: { row: HTMLElement; value: HTMLElement };
  private readonly fillFinish: (summary: FinishSummary) => void;

  private current: MenuScreen = 'none';
  /** The screen the Back button of the controls screen returns to. */
  private controlsOrigin: 'main' | 'pause' = 'main';
  /** `performance.now()` before which keyboard activation is still ignored. */
  private keysLiveAt = 0;

  /**
   * Creates the overlays inside `root`. Reads and writes `settings` (mouse sensitivity,
   * camera motion, volume, fullscreen) and shows the saved best time on the main menu.
   */
  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.root = root;
    this.settings = settings;
    this.callbacks = callbacks;

    this.container = el('div', 'menu');
    this.container.dataset.screen = 'none';
    this.settingsPanel = this.buildSettings();

    const main = this.buildMainScreen();
    const controls = this.buildControlsScreen();
    const pause = this.buildPauseScreen();
    const finish = this.buildFinishScreen();
    this.views = { main: main.view, controls, pause: pause.view, finish: finish.view };
    this.settingsSlots = { main: main.settingsSlot, pause: pause.settingsSlot };
    // The one settings panel lives on the title screen until the pause menu borrows it.
    this.settingsSlots.main.append(this.settingsPanel.element);
    this.notices = [main.notice, pause.notice];
    this.bestTime = main.bestTime;
    this.fillFinish = finish.fill;

    this.container.append(el('div', 'menu__scrim'));
    for (const name of OVERLAY_SCREENS) this.container.append(this.views[name].screen);
    root.append(this.container);

    this.applySettings(settings.values);
    this.unsubscribeSettings = settings.onChange((values) => this.applySettings(values));

    window.addEventListener('keydown', this.onKeyDown, { signal: this.listeners.signal });
    window.addEventListener('keyup', this.onKeyUp, { signal: this.listeners.signal });
  }

  get screen(): MenuScreen {
    return this.current;
  }

  /** Switches the visible screen ('none' hides every overlay). */
  show(screen: MenuScreen): void {
    if (screen === 'main') this.refreshBestTime();
    if (screen === this.current) return;

    if (screen === 'controls') this.controlsOrigin = this.current === 'pause' ? 'pause' : 'main';
    this.current = screen;

    if (screen === 'main' || screen === 'pause') this.settingsSlots[screen].append(this.settingsPanel.element);

    // Screens that interrupt a run sit on an evenly dimmed view; the title screen leaves the backdrop clear.
    const interruptsRun =
      screen === 'pause' || screen === 'finish' || (screen === 'controls' && this.controlsOrigin === 'pause');
    this.container.dataset.screen = screen;
    this.container.classList.toggle('is-open', screen !== 'none');
    this.container.classList.toggle('is-dimmed', interruptsRun);
    for (const name of OVERLAY_SCREENS) this.views[name].screen.classList.toggle('is-active', name === screen);

    if (screen === 'none') {
      // A hidden button must not keep keyboard focus: Space (jump) or Enter would "press" it mid-run.
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && this.container.contains(focused)) focused.blur();
      return;
    }
    this.keysLiveAt = performance.now() + (screen === 'finish' ? FINISH_KEY_GUARD_MS : KEY_GUARD_MS);
    const view = this.views[screen];
    view.screen.scrollTop = 0;
    view.primary.focus({ preventScroll: true });
  }

  /** Fills and shows the finish screen ("LEVEL COMPLETE", time, best time, restart). */
  showFinish(summary: FinishSummary): void {
    this.fillFinish(summary);
    this.show('finish');
  }

  /** Short status line on the pause / main screen, e.g. "Click to capture the mouse". Null or blank hides it. */
  setNotice(text: string | null): void {
    const message = text?.trim() ?? '';
    for (const notice of this.notices) {
      notice.textContent = message;
      notice.hidden = message === '';
    }
  }

  dispose(): void {
    this.listeners.abort();
    this.unsubscribeSettings();
    this.container.remove();
    this.root.classList.remove(MOTION_REDUCED_CLASS);
    this.current = 'none';
  }

  // ------------------------------------------------------------------ screens

  private buildMainScreen(): {
    view: ScreenView;
    settingsSlot: HTMLElement;
    notice: HTMLElement;
    bestTime: { row: HTMLElement; value: HTMLElement };
  } {
    const { screen, panel } = createScreen('main', 'Main menu');

    const bestRow = el('p', 'menu__best');
    bestRow.hidden = true;
    const bestValue = el('span', 'menu__best-value');
    bestRow.append(el('span', 'menu__kicker', 'Best time'), bestValue);

    const start = this.createButton('btn-start', 'Start Game', true, () => this.callbacks.onStart());
    const controls = this.createButton('btn-controls', 'Controls', false, () => this.show('controls'));
    const actions = el('div', 'menu__actions');
    actions.append(start, controls);

    const settingsSlot = el('div');
    const notice = createNotice();
    panel.append(
      createBrandMark(),
      el('h1', 'menu__logo', 'UPDRAFT'),
      el('p', 'menu__tagline', TAGLINE),
      bestRow,
      actions,
      settingsSlot,
      notice,
    );
    return { view: { screen, primary: start }, settingsSlot, notice, bestTime: { row: bestRow, value: bestValue } };
  }

  private buildControlsScreen(): ScreenView {
    const { screen, panel } = createScreen('controls', 'Controls', true);

    const keys = el('dl', 'menu__keys');
    for (const entry of CONTROL_ENTRIES) {
      const term = el('dt', undefined, entry.action);
      if (entry.note) term.append(el('span', 'menu__key-note', entry.note));
      const caps = el('dd');
      entry.keys.forEach((key, index) => {
        if (index > 0 && entry.either) caps.append(el('span', 'menu__key-or', '/'));
        caps.append(el('kbd', 'keycap', key));
      });
      const row = el('div', 'menu__key-row');
      row.append(term, caps);
      keys.append(row);
    }
    const keyColumn = el('div', 'menu__column');
    keyColumn.append(el('h3', 'menu__kicker', 'Keyboard and mouse'), keys);

    const tips = el('ul', 'menu__tips');
    for (const tip of TECHNIQUE_TIPS) {
      const item = el('li', 'menu__tip');
      item.append(el('h4', 'menu__tip-title', tip.title), el('p', 'menu__tip-text', tip.text));
      tips.append(item);
    }
    const tipColumn = el('div', 'menu__column');
    tipColumn.append(el('h3', 'menu__kicker', 'Technique'), tips);

    const columns = el('div', 'menu__columns');
    columns.append(keyColumn, tipColumn);

    const back = this.createButton('btn-back', 'Back', false, () => this.leaveControls());
    const actions = el('div', 'menu__actions menu__actions--narrow');
    actions.append(back);

    panel.append(el('h2', 'menu__heading', 'Controls'), columns, actions);
    return { screen, primary: back };
  }

  private buildPauseScreen(): { view: ScreenView; settingsSlot: HTMLElement; notice: HTMLElement } {
    const { screen, panel } = createScreen('pause', 'Pause menu');

    const resume = this.createButton('btn-resume', 'Resume', true, () => this.callbacks.onResume());
    const actions = el('div', 'menu__actions');
    actions.append(
      resume,
      this.createButton('btn-checkpoint', 'Restart from checkpoint', false, () => this.callbacks.onRestartCheckpoint()),
      this.createButton('btn-restart-run', 'Restart run', false, () => this.callbacks.onRestartRun()),
      this.createButton('btn-pause-controls', 'Controls', false, () => this.show('controls')),
      this.createButton('btn-quit', 'Quit to menu', false, () => this.callbacks.onQuitToMenu()),
    );

    const settingsSlot = el('div');
    const notice = createNotice();
    panel.append(el('h2', 'menu__heading', 'Paused'), actions, settingsSlot, notice);
    return { view: { screen, primary: resume }, settingsSlot, notice };
  }

  private buildFinishScreen(): { view: ScreenView; fill(summary: FinishSummary): void } {
    const { screen, panel } = createScreen('finish', 'Level complete');

    const time = el('p', 'menu__finish-time');

    const badge = el('span', 'menu__badge', 'New best');
    const delta = el('span', 'menu__delta');
    const deltaNote = el('span');
    const status = el('p', 'menu__finish-status');
    status.append(badge, delta, deltaNote);

    const best = el('dd');
    const respawns = el('dd');
    const stats = el('dl', 'menu__stats');
    for (const [label, value] of [
      ['Best time', best],
      ['Respawns', respawns],
    ] as const) {
      const stat = el('div', 'menu__stat');
      stat.append(el('dt', 'menu__kicker', label), value);
      stats.append(stat);
    }

    const splits = el('table', 'menu__splits');
    const headRow = el('tr');
    for (const title of ['Checkpoint', 'Split', 'Section']) {
      const cell = el('th', undefined, title);
      cell.scope = 'col';
      headRow.append(cell);
    }
    const head = el('thead');
    head.append(headRow);
    const body = el('tbody');
    splits.append(head, body);

    const restart = this.createButton('btn-finish-restart', 'Restart', true, () => this.callbacks.onRestartRun());
    const quit = this.createButton('btn-finish-menu', 'Main menu', false, () => this.callbacks.onQuitToMenu());
    const actions = el('div', 'menu__actions');
    actions.append(restart, quit);

    panel.append(el('h2', 'menu__finish-heading', 'LEVEL COMPLETE'), time, status, stats, splits, actions);

    /** One table row: the time a point of the route was reached and how long the stretch before it took. */
    const splitRow = (index: string, label: string, at: number, previousAt: number, total = false): HTMLElement => {
      const name = el('th');
      name.scope = 'row';
      name.append(el('span', 'menu__split-index', index), label);
      const section = shownHundredths(at) - shownHundredths(previousAt);
      const row = el('tr', total ? 'is-total' : undefined);
      row.append(name, el('td', undefined, formatTime(at)), el('td', undefined, formatDuration(section)));
      return row;
    };

    const fill = (summary: FinishSummary): void => {
      setTimeParts(time, summary.time);

      badge.hidden = !summary.isNewBest;
      // A new best is measured against the time it replaced; any other run against the standing best.
      const reference = summary.isNewBest ? summary.previousBest : summary.best;
      if (!summary.recorded) {
        delta.textContent = '';
        deltaNote.textContent = UNRECORDED_NOTE;
      } else if (reference === null) {
        delta.textContent = '';
        deltaNote.textContent = 'First completed run';
      } else {
        const difference = shownHundredths(summary.time) - shownHundredths(reference);
        delta.textContent = formatDelta(difference);
        delta.classList.toggle('is-ahead', difference < 0);
        deltaNote.textContent = summary.isNewBest
          ? 'on your previous best'
          : difference === 0
            ? 'level with your best'
            : 'behind your best';
      }

      if (summary.best === null) best.textContent = NO_TIME;
      else setTimeParts(best, summary.best);
      respawns.textContent = String(summary.respawns);

      const rows: HTMLElement[] = [];
      let previous = 0;
      summary.splits.forEach((split, index) => {
        rows.push(splitRow(String(index + 1), split.label, split.time, previous));
        previous = split.time;
      });
      rows.push(splitRow('', 'Finish', summary.time, previous, true));
      body.replaceChildren(...rows);
      splits.hidden = summary.splits.length === 0;
    };

    return { view: { screen, primary: restart }, fill };
  }

  // ----------------------------------------------------------------- controls

  private listen<K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ): void {
    target.addEventListener(type, handler, { signal: this.listeners.signal });
  }

  private createButton(id: string, label: string, primary: boolean, activate: () => void): HTMLButtonElement {
    const button = el('button', primary ? 'menu__btn menu__btn--primary' : 'menu__btn', label);
    button.type = 'button';
    button.id = id;
    this.listen(button, 'click', () => {
      // The action runs first and synchronously: the game needs the user gesture to capture the
      // mouse, and its handler is also what unlocks audio for the click sound that follows.
      activate();
      this.callbacks.onUiSound?.('click');
    });
    this.listen(button, 'pointerenter', () => this.callbacks.onUiSound?.('hover'));
    return button;
  }

  private createSlider(options: SliderOptions): BoundControl<number> {
    const row = el('div', 'menu__setting');
    const label = el('label', 'menu__setting-label', options.label);
    label.htmlFor = options.id;

    const input = el('input', 'menu__slider');
    input.type = 'range';
    input.id = options.id;
    input.min = String(options.min);
    input.max = String(options.max);
    input.step = String(options.step);
    const readout = el('output', 'menu__readout');
    readout.htmlFor.add(options.id);

    const control = el('div', 'menu__range');
    control.append(input, readout);
    row.append(label, control);

    this.listen(input, 'input', () => options.commit(input.valueAsNumber));
    return {
      row,
      set: (value) => {
        if (input.valueAsNumber !== value) input.value = String(value);
        const fraction = (value - options.min) / (options.max - options.min);
        input.style.setProperty('--pct', String(Math.min(1, Math.max(0, fraction))));
        const text = options.format(value);
        readout.textContent = text;
        input.setAttribute('aria-valuetext', text);
      },
    };
  }

  private createToggle(options: ToggleOptions): BoundControl<boolean> {
    const row = el('div', 'menu__setting');
    const label = el('span', 'menu__setting-label', options.label);
    label.id = `${options.id}-label`;

    const button = el('button', 'menu__toggle');
    button.type = 'button';
    button.id = options.id;
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-labelledby', label.id);
    const onOption = el('span', 'menu__toggle-option', options.on);
    const offOption = el('span', 'menu__toggle-option', options.off);
    button.append(onOption, offOption);
    row.append(label, button);

    let state = false;
    this.listen(button, 'click', (event) => {
      // A pointer click lands on one of the two captions and selects that one;
      // keyboard activation targets the button itself and simply flips the switch.
      const next = event.target === onOption ? true : event.target === offOption ? false : !state;
      if (next !== state) options.commit(next);
      this.callbacks.onUiSound?.('click');
    });
    this.listen(button, 'pointerenter', () => this.callbacks.onUiSound?.('hover'));
    return {
      row,
      set: (on) => {
        state = on;
        button.setAttribute('aria-checked', String(on));
        button.dataset.value = (on ? options.on : options.off).toLowerCase();
        onOption.classList.toggle('is-selected', on);
        offOption.classList.toggle('is-selected', !on);
      },
    };
  }

  private buildSettings(): SettingsPanel {
    const sensitivity = this.createSlider({
      id: 'opt-sensitivity',
      label: 'Mouse sensitivity',
      min: SENSITIVITY_MIN,
      max: SENSITIVITY_MAX,
      step: 0.05,
      format: (value) => `${value.toFixed(2)}\u00d7`,
      commit: (value) => this.settings.set({ sensitivity: value }),
    });
    const motion = this.createToggle({
      id: 'opt-motion',
      label: 'Camera motion',
      on: 'Full',
      off: 'Reduced',
      commit: (full) => this.settings.set({ reduceMotion: !full }),
    });
    const volume = this.createSlider({
      id: 'opt-volume',
      label: 'Volume',
      min: 0,
      max: 1,
      step: 0.05,
      format: (value) => `${Math.round(value * 100)}%`,
      commit: (value) => this.settings.set({ volume: value }),
    });
    const fullscreen = this.createToggle({
      id: 'opt-fullscreen',
      label: 'Fullscreen while playing',
      on: 'On',
      off: 'Off',
      commit: (on) => this.settings.set({ fullscreen: on }),
    });

    const element = el('div', 'menu__settings');
    element.setAttribute('role', 'group');
    element.setAttribute('aria-label', 'Settings');
    element.append(el('p', 'menu__kicker', 'Settings'), sensitivity.row, motion.row, volume.row, fullscreen.row);
    return {
      element,
      sync: (values) => {
        sensitivity.set(values.sensitivity);
        motion.set(!values.reduceMotion);
        volume.set(values.volume);
        fullscreen.set(values.fullscreen);
      },
    };
  }

  // -------------------------------------------------------------------- state

  /** Reflects the settings in the controls (also when something other than the menu changed them). */
  private applySettings(values: Readonly<SettingsData>): void {
    this.settingsPanel.sync(values);
    this.root.classList.toggle(MOTION_REDUCED_CLASS, values.reduceMotion);
  }

  private refreshBestTime(): void {
    const best = this.settings.getBestTime();
    this.bestTime.row.hidden = best === null;
    if (best !== null) setTimeParts(this.bestTime.value, best);
  }

  private leaveControls(): void {
    this.show(this.controlsOrigin);
  }

  /** Moves keyboard focus to the next / previous control of the open screen, wrapping around. */
  private moveFocus(step: 1 | -1): void {
    if (this.current === 'none') return;
    const items = Array.from(this.views[this.current].screen.querySelectorAll<HTMLElement>('button, input'));
    if (items.length === 0) return;
    const index = items.findIndex((item) => item === document.activeElement);
    const next = index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length;
    items[next].focus();
    this.callbacks.onUiSound?.('hover');
  }

  private isMenuButton(target: EventTarget | null): target is HTMLButtonElement {
    return target instanceof HTMLButtonElement && this.container.contains(target);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.current === 'none' || event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === 'Escape') {
      if (this.current === 'controls') {
        event.preventDefault();
        this.leaveControls();
      }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      // Up / Down walk the menu (on sliders too); Left / Right stay free to adjust a slider.
      event.preventDefault();
      this.moveFocus(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && this.isMenuButton(event.target)) {
      // Activate the button here instead of relying on the browser default: the game's own key
      // handling may cancel the default for Space (its jump key), which would leave the menu dead.
      event.preventDefault();
      if (!event.repeat && performance.now() >= this.keysLiveAt) event.target.click();
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    // Browsers that click a button on Space key-up must not fire a second click after the one above.
    if (this.current !== 'none' && event.key === ' ' && this.isMenuButton(event.target)) event.preventDefault();
  };
}
