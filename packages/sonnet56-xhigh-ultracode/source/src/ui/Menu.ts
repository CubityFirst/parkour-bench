/**
 * Main menu, pause menu, controls sheet and finish screen. The menu only reports intent through
 * `MenuCallbacks`; the game decides when a screen opens or closes.
 */
import type { Settings } from '../game/Settings.ts';
import { formatDelta, formatTime } from './format.ts';
import type { FinishResult, MenuCallbacks, MenuView } from './types.ts';

type ScreenName = 'main' | 'pause' | 'finish';

interface SidePanel {
  screen: HTMLElement;
  scroll: HTMLElement;
  view: HTMLElement;
  primary: HTMLButtonElement;
  controlsButton: HTMLButtonElement;
  settingsSlot: HTMLElement;
}

interface SliderSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format(value: number): string;
  apply(value: number): void;
}

/** The finish screen can appear mid-jump: keys pressed this soon after must not skip it. */
const KEY_GRACE_MS = 600;

/** Same silhouette as the page icon. */
const MARK_SVG =
  '<svg viewBox="5 6 22 18" aria-hidden="true" focusable="false"><path d="M5 24 16 6l11 18h-7l-4-7-4 7Z" fill="currentColor"/></svg>';

const KEY_ROWS: readonly (readonly [keys: readonly string[], action: string])[] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Mouse'], 'Look'],
  [['Shift'], 'Sprint'],
  [['Space'], 'Jump (hold for higher)'],
  [['Ctrl', 'C'], 'Slide'],
  [['E'], 'Vault / grab cable'],
  [['R'], 'Restart from checkpoint'],
  [['Esc'], 'Pause'],
];

const TIPS: readonly (readonly [title: string, text: string])[] = [
  ['Wall running', 'Jump alongside a red wall at speed and hold W to run it. Space kicks you off and away.'],
  ['Rolling', 'Press slide just before a hard landing to roll out of it and keep your speed.'],
  ['Zipline', 'Leap into the cable to catch it, or press E beneath it. Space hops off, slide drops.'],
];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class Menu implements MenuView {
  private readonly root: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private settings: Settings;
  private current: ScreenName | null = null;
  private controlsOpen = false;
  private finishOpenedAt = 0;

  private readonly fullscreenLabels: HTMLElement[] = [];
  private readonly pauseNotice = el('p', 'notice');
  /** Shared by the main and pause panels, and moved into whichever one is showing. */
  private readonly settingsBlock: HTMLElement;
  private readonly controlsView: HTMLElement;
  private readonly backButton: HTMLButtonElement;

  private readonly main: SidePanel;
  private readonly pause: SidePanel;
  private readonly best = el('div', 'best');
  private readonly bestValue = el('span', 'best-value');
  private readonly finishScreen = el('section', 'screen screen-finish');
  private readonly finishCard = el('div', 'card');

  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.settings = { ...settings };
    root.classList.toggle('reduced-motion', settings.reducedMotion);
    this.pauseNotice.setAttribute('role', 'status');
    this.pauseNotice.hidden = true;

    this.settingsBlock = this.buildSettings();
    this.backButton = this.button('Back', 'btn btn-back', () => this.closeControls());
    this.controlsView = this.buildControls();
    this.main = this.buildMain();
    this.pause = this.buildPause();
    this.finishScreen.setAttribute('aria-label', 'Level complete');
    this.finishScreen.append(this.finishCard);
    this.finishScreen.addEventListener('keydown', this.guardFinishKeys);
    this.finishScreen.addEventListener('keyup', this.guardFinishKeys);
    root.append(this.main.screen, this.pause.screen, this.finishScreen);

    // Capture phase, so an Escape used to leave a sub panel never reaches the game.
    window.addEventListener('keydown', this.onKeyDown, true);
    document.addEventListener('fullscreenchange', this.syncFullscreen);
    this.syncFullscreen();
  }

  get open(): boolean {
    return this.current !== null;
  }

  showMain(bestTime: number | null): void {
    this.best.hidden = bestTime === null;
    this.bestValue.textContent = bestTime === null ? '' : formatTime(bestTime);
    this.showSide('main', this.main);
  }

  showPause(): void {
    this.showSide('pause', this.pause);
  }

  showFinish(result: FinishResult): void {
    this.buildFinish(result);
    this.switchTo('finish');
    this.finishOpenedAt = performance.now();
    this.finishCard.scrollTop = 0;
    this.finishCard.querySelector<HTMLButtonElement>('.btn-primary')?.focus({ preventScroll: true });
  }

  hide(): void {
    // A hidden button must not keep focus, or Space during play would press it again.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && this.root.contains(focused)) focused.blur();
    this.setNotice(null);
    this.switchTo(null);
  }

  setNotice(text: string | null): void {
    this.pauseNotice.textContent = text ?? '';
    this.pauseNotice.hidden = !text;
  }

  // ---------------------------------------------------------------------------------------
  // Screen switching
  // ---------------------------------------------------------------------------------------

  private showSide(name: ScreenName, panel: SidePanel): void {
    // Asked twice for the same screen: keep the player's place in it.
    if (this.current === name) return;
    this.switchTo(name);
    panel.settingsSlot.append(this.settingsBlock);
    panel.scroll.scrollTop = 0;
    panel.primary.focus({ preventScroll: true });
  }

  private switchTo(name: ScreenName | null): void {
    this.leaveControls();
    this.current = name;
    this.main.screen.classList.toggle('is-open', name === 'main');
    this.pause.screen.classList.toggle('is-open', name === 'pause');
    this.finishScreen.classList.toggle('is-open', name === 'finish');
    if (name === null) delete this.root.dataset.screen;
    else this.root.dataset.screen = name;
  }

  private activePanel(): SidePanel | null {
    return this.current === 'main' ? this.main : this.current === 'pause' ? this.pause : null;
  }

  private openControls(): void {
    const panel = this.activePanel();
    if (!panel) return;
    this.controlsOpen = true;
    panel.view.hidden = true;
    panel.scroll.append(this.controlsView);
    panel.scroll.scrollTop = 0;
    this.backButton.focus({ preventScroll: true });
  }

  private closeControls(): void {
    const panel = this.activePanel();
    this.leaveControls();
    panel?.controlsButton.focus();
  }

  private leaveControls(): void {
    if (!this.controlsOpen) return;
    this.controlsOpen = false;
    this.controlsView.remove();
    this.main.view.hidden = false;
    this.pause.view.hidden = false;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.controlsOpen) return;
    event.stopPropagation();
    this.closeControls();
  };

  private readonly guardFinishKeys = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.code !== 'Space') return;
    if (event.repeat || performance.now() - this.finishOpenedAt < KEY_GRACE_MS) event.preventDefault();
  };

  private readonly syncFullscreen = (): void => {
    const text = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    for (const label of this.fullscreenLabels) label.textContent = text;
  };

  // ---------------------------------------------------------------------------------------
  // Building blocks
  // ---------------------------------------------------------------------------------------

  private button(label: string, className: string, action: () => void): HTMLButtonElement {
    const button = el('button', className);
    button.type = 'button';
    button.append(el('span', 'btn-label', label));
    button.addEventListener('click', () => {
      this.callbacks.onClick();
      action();
    });
    return button;
  }

  private primaryButton(label: string, action: () => void): HTMLButtonElement {
    const button = this.button(label, 'btn btn-primary', action);
    const arrow = el('span', 'btn-arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(arrow);
    return button;
  }

  private sidePanelShell(name: 'main' | 'pause', label: string): { screen: HTMLElement; scroll: HTMLElement; view: HTMLElement } {
    const screen = el('section', `screen screen-${name}`);
    screen.setAttribute('aria-label', label);
    const side = el('div', 'side');
    const scroll = el('div', 'side-scroll');
    const view = el('div', 'side-view');
    scroll.append(view);
    side.append(scroll);
    screen.append(side);
    return { screen, scroll, view };
  }

  /** The "Controls" and "Fullscreen" pair both side panels share. */
  private utilityRow(): { row: HTMLElement; controlsButton: HTMLButtonElement } {
    const row = el('div', 'btn-row');
    const controlsButton = this.button('Controls', 'btn btn-secondary', () => this.openControls());
    const fullscreen = this.button('Fullscreen', 'btn btn-secondary', () => this.callbacks.onToggleFullscreen());
    this.fullscreenLabels.push(fullscreen.firstElementChild as HTMLElement);
    row.append(controlsButton, fullscreen);
    return { row, controlsButton };
  }

  private buildMain(): SidePanel {
    const shell = this.sidePanelShell('main', 'Main menu');

    const brand = el('header', 'brand');
    const mark = el('div', 'brand-mark');
    mark.innerHTML = MARK_SVG;
    brand.append(mark, el('h1', 'brand-title', 'CINNABAR'), el('p', 'brand-sub', 'Meridian Heights · Rooftop time trial'));

    this.best.hidden = true;
    this.best.append(el('span', 'best-label', 'Best time'), this.bestValue);

    const primary = this.primaryButton('Start run', () => this.callbacks.onStart());
    const { row, controlsButton } = this.utilityRow();
    const settingsSlot = el('div', 'settings-slot');

    shell.view.append(brand, this.best, primary, row, settingsSlot);
    return { ...shell, primary, controlsButton, settingsSlot };
  }

  private buildPause(): SidePanel {
    const shell = this.sidePanelShell('pause', 'Pause menu');

    const header = el('header', 'heading');
    header.append(el('p', 'kicker', 'Cinnabar · Meridian Heights'), el('h2', 'title', 'Paused'));

    const primary = this.primaryButton('Resume', () => this.callbacks.onResume());
    const checkpoint = this.button('Restart from checkpoint', 'btn btn-secondary', () => this.callbacks.onRestartCheckpoint());
    const run = this.button('Restart run', 'btn btn-secondary', () => this.callbacks.onRestartRun());
    const { row, controlsButton } = this.utilityRow();
    const settingsSlot = el('div', 'settings-slot');
    const quit = this.button('Quit to menu', 'btn btn-quiet', () => this.callbacks.onQuitToMenu());

    shell.view.append(header, this.pauseNotice, primary, checkpoint, run, row, settingsSlot, quit);
    return { ...shell, primary, controlsButton, settingsSlot };
  }

  private buildControls(): HTMLElement {
    const view = el('div', 'side-view controls-view');

    const header = el('header', 'heading heading-back');
    header.append(el('h2', 'title', 'Controls'), this.backButton);

    const keys = el('dl', 'keys');
    for (const [names, action] of KEY_ROWS) {
      const term = el('dt', 'key-caps');
      term.append(...names.map((name) => el('kbd', 'cap', name)));
      keys.append(term, el('dd', 'key-action', action));
    }

    const tips = el('div', 'tips');
    for (const [title, text] of TIPS) {
      const tip = el('div', 'tip');
      tip.append(el('h3', 'tip-title', title), el('p', 'tip-text', text));
      tips.append(tip);
    }

    const note = el(
      'p',
      'note',
      'In a normal browser window, C is the safer slide key because Ctrl+W closes the tab. The Fullscreen button lets you use Ctrl safely in Chrome and Edge.',
    );

    view.append(header, keys, tips, note);
    return view;
  }

  // ---------------------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------------------

  private change(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    this.root.classList.toggle('reduced-motion', this.settings.reducedMotion);
    this.callbacks.onSettingsChange({ ...this.settings });
  }

  private buildSettings(): HTMLElement {
    const block = el('div', 'settings');
    block.append(
      el('h2', 'settings-title', 'Settings'),
      this.slider({
        id: 'set-sensitivity',
        label: 'Mouse sensitivity',
        min: 0.2,
        max: 3,
        step: 0.05,
        value: this.settings.sensitivity,
        format: (v) => `${v.toFixed(2)}×`,
        apply: (v) => this.change({ sensitivity: v }),
      }),
      this.slider({
        id: 'set-fov',
        label: 'Field of view',
        min: 55,
        max: 90,
        step: 1,
        value: this.settings.fov,
        format: (v) => `${Math.round(v)}°`,
        apply: (v) => this.change({ fov: v }),
      }),
      this.slider({
        id: 'set-volume',
        label: 'Volume',
        min: 0,
        max: 1,
        step: 0.05,
        value: this.settings.volume,
        format: (v) => (v <= 0 ? 'Off' : `${Math.round(v * 100)}%`),
        apply: (v) => this.change({ volume: v }),
      }),
      this.motionToggle(),
    );
    return block;
  }

  private slider(spec: SliderSpec): HTMLElement {
    const field = el('div', 'field');
    const label = el('label', 'field-label', spec.label);
    label.htmlFor = spec.id;
    const output = el('output', 'field-value', spec.format(spec.value));
    output.htmlFor.add(spec.id);

    const input = el('input', 'range');
    input.type = 'range';
    input.id = spec.id;
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    input.value = String(spec.value);
    const paint = (value: number): void => {
      input.style.setProperty('--fill', `${((value - spec.min) / (spec.max - spec.min)) * 100}%`);
      output.textContent = spec.format(value);
    };
    paint(spec.value);
    input.addEventListener('input', () => {
      const value = Math.round(input.valueAsNumber * 100) / 100;
      paint(value);
      spec.apply(value);
    });

    field.append(label, output, input);
    return field;
  }

  private motionToggle(): HTMLElement {
    const field = el('div', 'field field-toggle');
    const label = el('span', 'field-label', 'Camera motion');
    label.id = 'set-motion-label';
    const group = el('div', 'segmented');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', label.id);

    const options: HTMLButtonElement[] = [];
    const mark = (): void => {
      options.forEach((option, i) => option.setAttribute('aria-pressed', String((i === 1) === this.settings.reducedMotion)));
    };
    for (const [text, reduced] of [['Full', false], ['Reduced', true]] as const) {
      options.push(
        this.button(text, 'segment', () => {
          this.change({ reducedMotion: reduced });
          mark();
        }),
      );
    }
    mark();
    group.append(...options);
    field.append(label, group);
    return field;
  }

  // ---------------------------------------------------------------------------------------
  // Finish screen
  // ---------------------------------------------------------------------------------------

  private buildFinish(result: FinishResult): void {
    const header = el('header', 'heading');
    header.append(el('p', 'kicker', 'Meridian Heights'), el('h2', 'title title-large', 'LEVEL COMPLETE'));

    const summary = el('div', 'result');
    const best = el('div', 'result-best');
    best.append(el('span', 'best-label', 'Best time'), el('span', 'best-value', formatTime(result.best)));
    if (result.isNewBest) best.append(el('span', 'tag', 'NEW BEST'));

    let compare = 'First completion. This is the time to beat.';
    if (result.previousBest !== null) {
      compare = result.isNewBest
        ? `${(result.previousBest - result.time).toFixed(2)} s faster than your previous best.`
        : `${formatDelta(result.time - result.best)} s against your best.`;
    }

    const stats = el('dl', 'stats');
    for (const [name, value, unit] of [
      ['Falls', String(result.falls), ''],
      ['Top speed', String(Math.round(result.topSpeed * 3.6)), 'km/h'],
    ]) {
      const stat = el('div', 'stat');
      const figure = el('dd', 'stat-value', value);
      if (unit) figure.append(el('span', 'stat-unit', unit));
      stat.append(el('dt', 'stat-name', name), figure);
      stats.append(stat);
    }

    const actions = el('div', 'actions');
    actions.append(
      this.primaryButton('Restart', () => this.callbacks.onRestartRun()),
      this.button('Main menu', 'btn btn-secondary', () => this.callbacks.onQuitToMenu()),
    );

    summary.append(
      el('p', 'result-label', 'Your time'),
      el('p', 'result-time', formatTime(result.time)),
      best,
      el('p', 'result-compare', compare),
      stats,
      actions,
    );

    const body = el('div', 'result-body');
    body.append(summary, this.buildSplits(result.splits));
    this.finishCard.replaceChildren(header, body);
  }

  private buildSplits(splits: FinishResult['splits']): HTMLElement {
    const table = el('table', 'splits');
    table.append(el('caption', 'splits-title', 'Checkpoint splits'));

    const headRow = el('tr', '');
    for (const text of ['Section', 'Time', 'Delta']) {
      const cell = el('th', '', text);
      cell.scope = 'col';
      headRow.append(cell);
    }
    const head = el('thead', '');
    head.append(headRow);

    const body = el('tbody', '');
    for (const split of splits) {
      const row = el('tr', '');
      const delta = el('td', 'split-delta');
      if (split.delta === null) delta.textContent = '—';
      else {
        const state = Math.abs(split.delta) < 0.005 ? 'even' : split.delta < 0 ? 'ahead' : 'behind';
        const chip = el('span', `delta is-${state}`, formatDelta(split.delta));
        chip.title = state;
        delta.append(chip);
      }
      row.append(el('td', 'split-name', split.name), el('td', 'split-time', formatTime(split.time)), delta);
      body.append(row);
    }
    table.append(head, body);
    return table;
  }
}
