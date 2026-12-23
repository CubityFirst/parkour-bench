/**
 * The menus: main menu, pause menu and finish screen, plus two sub-screens that open from both the
 * main menu and the pause menu: the key to the line (the controls) and the rest of the settings.
 *
 * A panel is a list of sign rows (see SignRows). Exactly one row is selected at a time: it is the
 * one holding DOM focus, so arrow keys, W / S, Tab and the pointer all move the same selection.
 * Every settings control reads and writes the shared `Settings` object and is redrawn when a
 * setting changes anywhere else.
 */
import { GAME } from '../core/Meta';
import { SETTINGS_LIMITS, type CameraMotion, type QualityLevel, type Settings, type SettingsData } from '../core/Settings';
import type { AudioCue } from '../audio/AudioManager';
import { formatDelta, formatTime, type BestRecord, type FinishResult } from '../game/GameState';
import { FullscreenControl } from './Fullscreen';
import { createMarkTile, createStrip, createWordmark, type RouteMark } from './Marks';
import { createActionRow, createSliderRow, createStepperRow, createToggleRow, type SignRow } from './SignRows';
import { add, el, ownStopName, signedDelta, stopNumber } from './dom';

export interface MenuCallbacks {
  /** Start Game on the main menu. */
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  /** Restart on the pause menu and the finish screen. */
  onRestartRun(): void;
  onQuitToMenu(): void;
  /** UI feedback sounds. */
  onSound(cue: AudioCue): void;
}

export interface PauseView {
  time: number;
  checkpointIndex: number;
  checkpointCount: number;
  checkpointName: string;
}

export interface FinishView {
  result: FinishResult;
  /** One row per checkpoint after the start; `split` is null if that checkpoint was skipped. */
  stops: Array<{ name: string; split: number | null; delta: number | null }>;
}

export type MenuScreen = 'none' | 'main' | 'pause' | 'finish';

/** What a panel is showing: its own list of rows, or one of the two sub-screens. */
type PanelView = 'root' | 'controls' | 'more';

const LINE_LABEL = 'Line M / Roof service';

/**
 * The four marks, with the word the course hints use for each pattern ("slide under the fringe")
 * and the move it asks for. Kept short enough to stand on one line beside its tile.
 */
const ROUTE_MARKS: ReadonlyArray<{ mark: RouteMark; name: string; meaning: string }> = [
  { mark: 'along', name: 'Along', meaning: 'Dashes: run along' },
  { mark: 'over', name: 'Over', meaning: 'Bar: vault or climb' },
  { mark: 'under', name: 'Under', meaning: 'Fringe: slide under' },
  { mark: 'through', name: 'Through', meaning: 'Ring: pass through' },
];

/** `either` marks keys that are alternatives rather than a group pressed together. */
const KEY_LIST: ReadonlyArray<{ keys: readonly string[]; either?: boolean; action: string }> = [
  { keys: ['W', 'A', 'S', 'D'], action: 'Move' },
  { keys: ['Mouse'], action: 'Look' },
  { keys: ['Shift'], action: 'Sprint' },
  { keys: ['Space'], action: 'Jump (hold for height)' },
  { keys: ['C', 'Ctrl'], either: true, action: 'Slide' },
  { keys: ['E'], action: 'Vault / climb' },
  { keys: ['R'], action: 'Back to the last stop' },
  { keys: ['Backspace'], action: 'Restart the run' },
  { keys: ['Esc'], action: 'Pause' },
];

/** Fullscreen is advised only where it really keeps Ctrl+W from the browser (see FullscreenControl.capturesKeys). */
const KEY_ADVICE = 'Ctrl+W closes a browser tab, so slide with C.';
const KEY_ADVICE_FULLSCREEN = 'Ctrl+W closes a browser tab, so slide with C or play in fullscreen.';
/** Shown in the notice area of the pause menu while the game has nothing to report. */
const PAUSE_HINT = 'Press Esc or click the view to carry on.';

/** Stops drawn on the strip under the wordmark. */
const BRAND_STRIP_STOPS = 7;
/** Minimum time between two value-change cues: a dragged slider reports many changes a second. */
const TICK_INTERVAL_MS = 70;
/** The finish screen ignores clicks and presses until its wipe is over: nothing is chosen from a screen not yet seen. */
const FINISH_ARM_DELAY_MS = 450;
/** Distance the panel scrolls per key press when there is no other row to move to. */
const SCROLL_STEP = 96;

/** Keys that press the selected row. They act once per press, however long they are held. */
const ACTIVATION_KEYS: ReadonlySet<string> = new Set(['Enter', 'NumpadEnter', 'Space']);
/** Keys that move the selection or adjust a value. Holding one down repeats it. */
const REPEATING_KEYS: ReadonlySet<string> = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
]);

/** Key names for events that arrive without a physical key code (some synthetic or remapped input). */
const CODE_BY_KEY: Readonly<Record<string, string>> = {
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  Enter: 'Enter',
  ' ': 'Space',
  Escape: 'Escape',
  w: 'KeyW',
  a: 'KeyA',
  s: 'KeyS',
  d: 'KeyD',
  p: 'KeyP',
  r: 'KeyR',
};

/** Physical key of an event, so W A S D stay where they are on every keyboard layout. */
function physicalKey(event: KeyboardEvent): string {
  return event.code || CODE_BY_KEY[event.key] || CODE_BY_KEY[(event.key ?? '').toLowerCase()] || '';
}

function deltaChip(delta: number): HTMLElement {
  return el('span', delta < 0 ? 'chip is-ahead' : 'chip is-behind', signedDelta(formatDelta(delta)));
}

export class Menu {
  private readonly root = el('div', 'menu');
  private readonly fullscreen: FullscreenControl;
  private readonly unsubscribeSettings: () => void;
  private readonly listeners = new AbortController();

  private current: MenuScreen = 'none';
  private view: PanelView = 'root';
  private panel: HTMLElement | null = null;
  private rows: SignRow[] = [];
  /** Row of the root view that opened the current sub-screen; selected again on the way back. */
  private returnIndex = 0;
  private notice: string | null = null;
  private noticeElement: HTMLElement | null = null;
  private best: BestRecord | null = null;
  private pauseView: PauseView | null = null;

  /** `performance.now()` when the current screen opened. */
  private openedAt = 0;
  /** `performance.now()` before which presses are ignored. */
  private armedAt = 0;
  /** Enter or Space, while a press of it has been acted on and its release is still to come. */
  private activationKeyDown = '';
  /** The key whose press this menu last acted on and which is still down, so holding it may repeat. */
  private repeatingKey = '';
  private lastTickAt = 0;
  /** Row whose selection was last announced with a sound. */
  private soundedIndex = -1;
  /** True while the menu itself is placing the selection, which should be silent. */
  private placingFocus = false;
  private pointerX = -1;
  private pointerY = -1;

  constructor(
    private readonly parent: HTMLElement,
    private readonly settings: Settings,
    private readonly callbacks: MenuCallbacks,
  ) {
    this.root.hidden = true;
    this.fullscreen = new FullscreenControl(() => this.syncRows());
    this.unsubscribeSettings = settings.onChange(() => {
      this.syncMotion();
      this.syncRows();
    });
    this.syncMotion();

    const options = { signal: this.listeners.signal } as const;
    this.setInputMode('pointer');
    this.root.addEventListener('keydown', this.handleKeyDown, options);
    window.addEventListener('keyup', this.handleKeyUp, options);
    this.root.addEventListener('pointermove', this.handlePointerMove, options);
    this.root.addEventListener('pointerdown', () => this.setInputMode('pointer'), options);
    this.root.addEventListener('focusin', this.handleFocusIn, options);
    parent.appendChild(this.root);
  }

  get screen(): MenuScreen {
    return this.current;
  }

  showMain(best: BestRecord | null): void {
    this.best = best;
    this.openPanel('main');
  }

  showPause(view: PauseView): void {
    this.pauseView = view;
    this.openPanel('pause');
  }

  showFinish(view: FinishView): void {
    this.clear();
    this.current = 'finish';
    this.view = 'root';
    this.root.dataset.screen = 'finish';
    this.root.hidden = false;
    this.openedAt = performance.now();
    this.armedAt = this.openedAt + FINISH_ARM_DELAY_MS;
    this.rows = this.buildFinish(view);
    this.selectRow(0, false);
  }

  hide(): void {
    this.clear();
    this.current = 'none';
    this.view = 'root';
    this.root.hidden = true;
    delete this.root.dataset.screen;
    // A notice belongs to the pause it was raised in; the next pause starts without one.
    this.notice = null;
  }

  /** Message shown on the pause menu, e.g. when the browser refuses to capture the mouse. */
  setNotice(text: string | null): void {
    this.notice = text;
    // The notice area is on the pause menu itself. A message that arrives while the controls or
    // the settings are open (P asks to resume from there too) brings that menu back, so it is seen.
    if (text !== null && this.current === 'pause' && this.view !== 'root') {
      this.view = 'root';
      this.renderView(0);
    } else {
      this.showNotice();
    }
  }

  /**
   * Keyboard navigation while a menu is open: the game forwards each key press here once.
   * Returns true if the key was used, so the game should not act on it as well.
   */
  handleKey(event: KeyboardEvent): boolean {
    if (this.current === 'none') return false;
    // A press that began before this screen opened belongs to whatever opened it. The Escape that
    // pauses a run reaches the game twice (as gameplay input, then as a menu key): read here as
    // well, it would resume the run it has just paused.
    if (event.timeStamp <= this.openedAt) return true;
    this.setInputMode('keys');
    // Chords belong to the browser (Ctrl+R, Alt+Left ...).
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    const code = physicalKey(event);
    const used = this.useKey(code, event);
    this.repeatingKey = used ? code : '';
    if (used) event.preventDefault();
    return used;
  }

  dispose(): void {
    this.listeners.abort();
    this.unsubscribeSettings();
    this.fullscreen.dispose();
    this.hide();
    this.root.remove();
    delete this.parent.dataset.motion;
  }

  // ------------------------------------------------------------------ keys and selection

  private useKey(code: string, event: KeyboardEvent): boolean {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        return this.move(-1);
      case 'ArrowDown':
      case 'KeyS':
        return this.move(1);
      case 'ArrowLeft':
      case 'KeyA':
        return this.adjust(-1);
      case 'ArrowRight':
      case 'KeyD':
        return this.adjust(1);
      case 'Enter':
      case 'NumpadEnter':
        return this.activate(code);
      case 'Space':
        // The jump key is the one most likely to be held, or hammered, across the finish line. On
        // the finish screen it is swallowed and presses nothing: Enter, R or a click restart.
        return this.current === 'finish' ? true : this.activate(code);
      case 'KeyR':
        return this.current === 'finish' ? this.restartFromFinish() : false;
      case 'Escape':
        return this.escape(event);
      case 'KeyP':
        return this.resumeFromControl(event);
      default:
        return false;
    }
  }

  /**
   * Whether the selection is being moved by keys or by the pointer. The style sheet frames the
   * selected row only for keys: a row the pointer rests on needs no second marker.
   */
  private setInputMode(mode: 'keys' | 'pointer'): void {
    if (this.root.dataset.input !== mode) this.root.dataset.input = mode;
  }

  /**
   * Auto-repeat arrives here rather than through `handleKey`. Moving and adjusting repeat while
   * their key is held; a held Enter or Space never presses a button again and again.
   *
   * Only a key that went down on this menu repeats. One still held from the run (forward, say,
   * across the finish line) keeps sending repeats to whatever row holds the focus: they must
   * neither rattle the selection nor reach the native control underneath.
   */
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.setInputMode('keys');
    if (!event.repeat || this.current === 'none' || event.ctrlKey || event.metaKey || event.altKey) return;
    const code = physicalKey(event);
    if (ACTIVATION_KEYS.has(code)) {
      event.preventDefault();
    } else if (REPEATING_KEYS.has(code)) {
      event.preventDefault();
      if (code === this.repeatingKey) this.useKey(code, event);
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const code = physicalKey(event);
    if (code === this.repeatingKey) this.repeatingKey = '';
    // Enter and Space are acted on when they go down. Some browsers click the focused control when
    // Space comes back up regardless, which would act a second time (and switch a switch back), so
    // the release of a press that has been acted on is not allowed to do anything.
    if (this.activationKeyDown !== '' && code === this.activationKeyDown) {
      this.activationKeyDown = '';
      event.preventDefault();
    } else if (code === 'Space' && this.current === 'finish') {
      // Space let go on the finish screen, perhaps held since the last jump of the run: its release
      // must not click the button that has just been given the focus.
      event.preventDefault();
    }
  };

  /** The pointer selects the row it travels over, like a finger running down a timetable. */
  private readonly handlePointerMove = (event: PointerEvent): void => {
    // Browsers replay the last pointer position when the layout under it changes; only real
    // travel may move the selection away from where the keyboard put it.
    if (event.clientX === this.pointerX && event.clientY === this.pointerY) return;
    this.pointerX = event.clientX;
    this.pointerY = event.clientY;
    this.setInputMode('pointer');
    const target = event.target;
    if (!(target instanceof Node)) return;
    const index = this.rows.findIndex((row) => row.element.contains(target));
    if (index >= 0 && index !== this.selectedIndex()) this.selectRow(index, true, false);
  };

  private readonly handleFocusIn = (): void => {
    const index = this.selectedIndex();
    if (index === this.soundedIndex) return;
    this.soundedIndex = index;
    if (index >= 0 && !this.placingFocus) this.callbacks.onSound('uiMove');
  };

  /** Index of the row that holds the focus, or -1. */
  private selectedIndex(): number {
    const active = document.activeElement;
    if (!active || !this.root.contains(active)) return -1;
    return this.rows.findIndex((row) => row.element.contains(active));
  }

  private selectRow(index: number, audible: boolean, reveal = true): void {
    const row = this.rows[index];
    if (!row) return;
    this.placingFocus = !audible;
    row.focusTarget.focus({ preventScroll: true });
    this.placingFocus = false;
    if (reveal) row.element.scrollIntoView({ block: 'nearest' });
  }

  private move(direction: -1 | 1): boolean {
    const count = this.rows.length;
    if (count === 0) return false;
    const selected = this.selectedIndex();
    const next = selected < 0 ? (direction > 0 ? 0 : count - 1) : (selected + direction + count) % count;
    if (next === selected) {
      // A panel with a single row (the key to the line) is read by scrolling it.
      this.panel?.scrollBy({ top: direction * SCROLL_STEP });
      return true;
    }
    this.selectRow(next, true);
    return true;
  }

  private adjust(direction: -1 | 1): boolean {
    const row = this.rows[this.selectedIndex()];
    if (row?.adjust) {
      row.adjust(direction);
      return true;
    }
    // The buttons of the finish screen sit side by side, so Left and Right move between them.
    return this.current === 'finish' ? this.move(direction) : false;
  }

  private activate(code: string): boolean {
    const selected = this.selectedIndex();
    // With the focus elsewhere on the page, Enter means the first row: Start, Resume or Restart.
    const row = this.rows[selected < 0 ? 0 : selected];
    if (!row?.activate) return false;
    this.activationKeyDown = code;
    row.activate();
    return true;
  }

  private escape(event: KeyboardEvent): boolean {
    if (this.view !== 'root') {
      this.leaveView();
      return true;
    }
    return this.resumeFromControl(event);
  }

  /**
   * Escape and P on the pause menu resume, which is the game's business. But the game ignores keys
   * that come from form controls, so with a slider, a stepper or a switch selected it would never
   * hear them. Those presses are answered here instead.
   */
  private resumeFromControl(event: KeyboardEvent): boolean {
    if (this.current !== 'pause' || !(event.target instanceof HTMLInputElement)) return false;
    this.callbacks.onResume();
    return true;
  }

  /** R on the finish screen does what its Restart button does, whichever button holds the focus. */
  private restartFromFinish(): boolean {
    this.choose(() => this.callbacks.onRestartRun());
    return true;
  }

  /** Run a row's action in the same call stack as the click or key press that chose it. */
  private choose(action: () => void, cue: AudioCue = 'uiSelect'): void {
    if (performance.now() < this.armedAt) return;
    this.callbacks.onSound(cue);
    action();
  }

  // ------------------------------------------------------------------ settings

  private change<K extends keyof SettingsData>(key: K, value: SettingsData[K]): void {
    const before = this.settings.value[key];
    this.settings.set(key, value);
    if (this.settings.value[key] !== before) this.tick();
  }

  private tick(): void {
    const now = performance.now();
    if (now - this.lastTickAt < TICK_INTERVAL_MS) return;
    this.lastTickAt = now;
    this.callbacks.onSound('uiMove');
  }

  private syncRows(): void {
    for (const row of this.rows) row.sync?.();
  }

  /**
   * Mirrors the camera motion setting onto the overlay container. The style sheet uses it to still
   * the interface as well (menus and HUD alike): only fades remain when the setting is Off.
   */
  private syncMotion(): void {
    this.parent.dataset.motion = this.settings.value.cameraMotion;
  }

  private sensitivityRow(): SignRow {
    const limits = SETTINGS_LIMITS.mouseSensitivity;
    return createSliderRow({
      label: 'Mouse sensitivity',
      min: limits.min,
      max: limits.max,
      step: limits.step,
      keyStep: limits.step,
      read: () => this.settings.value.mouseSensitivity,
      write: (value) => this.change('mouseSensitivity', value),
      format: (value) => `${value.toFixed(2)}x`,
    });
  }

  private cameraMotionRow(): SignRow {
    return createStepperRow<CameraMotion>({
      label: 'Camera motion',
      stops: [
        { value: 'full', label: 'Full' },
        { value: 'reduced', label: 'Reduced' },
        { value: 'off', label: 'Off' },
      ],
      read: () => this.settings.value.cameraMotion,
      write: (value) => this.change('cameraMotion', value),
    });
  }

  private moreRows(): SignRow[] {
    const view = SETTINGS_LIMITS.fieldOfView;
    const volume = SETTINGS_LIMITS.masterVolume;
    const rows: SignRow[] = [
      createSliderRow({
        label: 'Field of view',
        min: view.min,
        max: view.max,
        step: view.step,
        keyStep: view.step,
        read: () => this.settings.value.fieldOfView,
        write: (value) => this.change('fieldOfView', value),
        format: (value) => `${Math.round(value)}\u00b0`,
      }),
      createSliderRow({
        label: 'Volume',
        min: volume.min,
        max: volume.max,
        step: volume.step,
        keyStep: 0.05,
        read: () => this.settings.value.masterVolume,
        write: (value) => this.change('masterVolume', value),
        format: (value) => `${Math.round(value * 100)}%`,
      }),
      createToggleRow({
        label: 'Invert Y',
        read: () => this.settings.value.invertY,
        write: (value) => this.change('invertY', value),
      }),
      createToggleRow({
        label: 'Always sprint',
        read: () => this.settings.value.alwaysSprint,
        write: (value) => this.change('alwaysSprint', value),
      }),
      createStepperRow<QualityLevel>({
        label: 'Graphics quality',
        stops: [
          { value: 'high', label: 'High' },
          { value: 'medium', label: 'Medium' },
          { value: 'low', label: 'Low' },
        ],
        read: () => this.settings.value.quality,
        write: (value) => this.change('quality', value),
      }),
    ];
    if (this.fullscreen.available) {
      rows.push(
        createToggleRow({
          label: 'Fullscreen',
          read: () => this.fullscreen.active,
          write: (value) => {
            this.fullscreen.set(value);
            this.tick();
          },
        }),
      );
    }
    return rows;
  }

  // ------------------------------------------------------------------ panel (main and pause)

  private clear(): void {
    this.root.replaceChildren();
    this.panel = null;
    this.noticeElement = null;
    this.rows = [];
    this.soundedIndex = -1;
    this.armedAt = 0;
    this.repeatingKey = '';
  }

  private openPanel(screen: 'main' | 'pause'): void {
    this.clear();
    this.current = screen;
    this.view = 'root';
    this.root.dataset.screen = screen;
    this.root.hidden = false;
    this.openedAt = performance.now();
    if (screen === 'pause') this.root.appendChild(el('div', 'menu-veil'));
    this.panel = el('section', 'menu-panel');
    this.panel.setAttribute('aria-label', screen === 'pause' ? 'Paused' : `${GAME.title} main menu`);
    this.root.appendChild(this.panel);
    this.renderView(0);
  }

  /** Rebuild the panel for the current view and select one of its rows. */
  private renderView(selected: number): void {
    const panel = this.panel;
    if (!panel) return;
    const view = el('div', 'menu-view');
    this.noticeElement = null;
    if (this.view === 'controls') this.rows = this.buildControls(view);
    else if (this.view === 'more') this.rows = this.buildMore(view);
    else if (this.current === 'pause') this.rows = this.buildPause(view);
    else this.rows = this.buildMain(view);
    panel.dataset.view = this.view;
    panel.replaceChildren(view);
    panel.scrollTop = 0;
    this.fitWordmark(view);
    this.soundedIndex = -1;
    this.selectRow(selected, false);
  }

  /**
   * Tells the style sheet how wide the wordmark is per unit of its font size, so that it can be
   * set to span the column exactly whichever font of the stack this system has.
   */
  private fitWordmark(view: HTMLElement): void {
    const mark = view.querySelector<HTMLElement>('.wordmark');
    if (!mark) return;
    const fontSize = parseFloat(getComputedStyle(mark).fontSize);
    const width = mark.offsetWidth;
    if (fontSize > 0 && width > 0) this.root.style.setProperty('--wordmark-em', (width / fontSize).toFixed(3));
  }

  private enterView(view: PanelView): void {
    this.returnIndex = Math.max(0, this.selectedIndex());
    this.view = view;
    // On the settings sub-screen the first setting is selected rather than the way back.
    this.renderView(view === 'more' ? 1 : 0);
  }

  private leaveView(): void {
    this.callbacks.onSound('uiBack');
    this.view = 'root';
    this.renderView(this.returnIndex);
  }

  private rowList(rows: readonly SignRow[]): HTMLElement {
    const list = el('div', 'rows');
    for (const row of rows) list.appendChild(row.element);
    return list;
  }

  private backRow(): SignRow {
    return createActionRow({ label: 'Back', variant: 'row-back', keyHint: 'Esc', onActivate: () => this.leaveView() });
  }

  private viewHead(title: string): HTMLElement {
    return add(el('header', 'view-head'), el('p', 'brand-label', LINE_LABEL), el('h2', 'view-title', title));
  }

  private buildMain(view: HTMLElement): SignRow[] {
    const rows = [
      createActionRow({
        label: 'Start game',
        variant: 'row-primary',
        onActivate: () => this.choose(() => this.callbacks.onStart()),
      }),
      createActionRow({ label: 'Controls', onActivate: () => this.choose(() => this.enterView('controls')) }),
      this.sensitivityRow(),
      this.cameraMotionRow(),
      createActionRow({ label: 'More settings', onActivate: () => this.choose(() => this.enterView('more')) }),
    ];
    const brand = add(
      el('header', 'brand'),
      el('p', 'brand-label', LINE_LABEL),
      add(el('div', 'brand-mark'), createWordmark(), createStrip(BRAND_STRIP_STOPS)),
      el('p', 'brand-tagline', GAME.tagline),
    );
    add(view, brand, this.rowList(rows));
    if (this.best) {
      add(
        view,
        add(el('footer', 'best'), el('span', 'best-label', 'Best time'), el('span', 'best-time', formatTime(this.best.time))),
      );
    }
    return rows;
  }

  private buildPause(view: HTMLElement): SignRow[] {
    const rows = [
      createActionRow({
        label: 'Resume',
        variant: 'row-primary',
        onActivate: () => this.choose(() => this.callbacks.onResume()),
      }),
      createActionRow({ label: 'Last stop', onActivate: () => this.choose(() => this.callbacks.onRestartCheckpoint()) }),
      createActionRow({ label: 'Restart run', onActivate: () => this.choose(() => this.callbacks.onRestartRun()) }),
      // A key forgotten in the middle of a run is looked up here, without giving the run up.
      createActionRow({ label: 'Controls', onActivate: () => this.choose(() => this.enterView('controls')) }),
      this.sensitivityRow(),
      this.cameraMotionRow(),
      createActionRow({ label: 'More settings', onActivate: () => this.choose(() => this.enterView('more')) }),
      createActionRow({
        label: 'Quit to menu',
        onActivate: () => this.choose(() => this.callbacks.onQuitToMenu(), 'uiBack'),
      }),
    ];

    const head = this.viewHead('Paused');
    head.classList.add('is-pause');
    const paused = this.pauseView;
    if (paused) {
      // Where the run stands: time, stop reached and, if it has one of its own, the name of the stop.
      const parts = add(
        el('span', 'pause-parts'),
        el('span', 'pause-part is-fixed', formatTime(paused.time)),
        el(
          'span',
          'pause-part is-fixed',
          `Stop ${stopNumber(paused.checkpointIndex)} of ${String(paused.checkpointCount).padStart(2, '0')}`,
        ),
      );
      const name = ownStopName(paused.checkpointName);
      if (name !== null) parts.appendChild(el('span', 'pause-part', name));
      head.appendChild(add(el('p', 'pause-line'), parts));
    }
    this.noticeElement = el('p', 'menu-notice');
    this.noticeElement.setAttribute('role', 'status');
    this.noticeElement.setAttribute('aria-live', 'polite');
    this.showNotice();
    head.appendChild(this.noticeElement);

    add(view, head, this.rowList(rows));
    return rows;
  }

  /**
   * The notice area keeps its place and size whether or not there is a notice. A message that
   * says "click Resume again" must not push Resume out from under the pointer as it appears.
   */
  private showNotice(): void {
    const area = this.noticeElement;
    if (!area) return;
    area.textContent = this.notice ?? PAUSE_HINT;
    area.classList.toggle('is-alert', this.notice !== null);
  }

  private buildControls(view: HTMLElement): SignRow[] {
    const back = this.backRow();

    const marks = el('ul', 'key-marks');
    for (const entry of ROUTE_MARKS) {
      marks.appendChild(
        add(
          el('li', 'key-mark'),
          createMarkTile(entry.mark),
          add(el('div'), el('strong', 'key-mark-name', entry.name), el('span', '', entry.meaning)),
        ),
      );
    }

    const keys = el('dl', 'key-list');
    for (const entry of KEY_LIST) {
      const caps = el('dt', 'key-caps');
      entry.keys.forEach((key, index) => {
        if (entry.either && index > 0) caps.appendChild(el('span', 'key-or', 'or'));
        caps.appendChild(el('kbd', 'keycap', key));
      });
      // With "always sprint" on, Shift is the key that eases off instead.
      const action = entry.action === 'Sprint' && this.settings.value.alwaysSprint ? 'Ease to a run' : entry.action;
      keys.appendChild(add(el('div', 'key-row'), caps, el('dd', '', action)));
    }

    add(view, this.viewHead('Key to the line'), this.rowList([back]), marks, keys, el('p', 'key-advice', this.fullscreen.capturesKeys ? KEY_ADVICE_FULLSCREEN : KEY_ADVICE));
    return [back];
  }

  private buildMore(view: HTMLElement): SignRow[] {
    const rows = [this.backRow(), ...this.moreRows()];
    add(view, this.viewHead('More settings'), this.rowList(rows));
    return rows;
  }

  // ------------------------------------------------------------------ finish screen

  private buildFinish(view: FinishView): SignRow[] {
    const result = view.result;
    const time = formatTime(result.time);
    const rows = [
      createActionRow({
        label: 'Restart',
        variant: 'row-primary',
        keyHint: 'Enter',
        onActivate: () => this.choose(() => this.callbacks.onRestartRun()),
      }),
      createActionRow({ label: 'Menu', onActivate: () => this.choose(() => this.callbacks.onQuitToMenu(), 'uiBack') }),
    ];

    const title = el('h1', 'finish-title', 'LEVEL COMPLETE');
    const clock = el('p', 'finish-time', time);
    clock.setAttribute('aria-label', `Completion time ${time}`);
    // Times of ten minutes and more have one more digit to fit on the line.
    if (time.length > 7) clock.classList.add('is-long');
    const kicker = add(el('p', 'finish-kicker'), el('span', 'terminus-mark'), el('span', '', 'Terminus'));

    const lead = add(el('div', 'finish-lead'), kicker, title, clock);
    if (result.isNewBest) {
      add(
        lead,
        add(el('p', 'finish-stamp'), el('strong', 'finish-stamp-main', 'New best'), el('span', '', 'Timetable revised')),
      );
    }
    add(lead, add(el('div', 'finish-actions'), rows[0]!.element, rows[1]!.element));

    const stats = el('dl', 'finish-stats');
    const stat = (label: string, value: string, emphasis = false): void => {
      add(stats, add(el('div', emphasis ? 'stat is-ahead' : 'stat'), el('dt', '', label), el('dd', '', value)));
    };
    stat('Best', formatTime(result.best));
    if (result.previousBest !== null) {
      const headway = result.time - result.previousBest;
      stat('Headway', signedDelta(formatDelta(headway)), headway < 0);
    }
    if (result.respawns > 0) stat(result.respawns === 1 ? 'Return to a stop' : 'Returns to a stop', String(result.respawns));

    const stops = el('ol', 'finish-stops');
    view.stops.forEach((stop, index) => {
      const row = el('li', stop.split === null ? 'finish-stop is-skipped' : 'finish-stop');
      add(
        row,
        el('span', 'finish-stop-number', stopNumber(index + 1)),
        el('span', 'finish-stop-name', ownStopName(stop.name) ?? ''),
        el('span', 'finish-stop-time', stop.split === null ? 'Skipped' : formatTime(stop.split)),
        stop.delta === null ? null : deltaChip(stop.delta),
      );
      stops.appendChild(row);
    });
    stops.appendChild(
      add(
        el('li', 'finish-stop is-terminus'),
        el('span', 'finish-stop-number'),
        el('span', 'finish-stop-name', 'Terminus'),
        el('span', 'finish-stop-time', time),
        result.previousBest === null ? null : deltaChip(result.time - result.previousBest),
      ),
    );

    const card = add(el('section', 'finish-card'), el('p', 'brand-label', 'Line M / Timetable'), stats, stops);
    card.setAttribute('aria-label', 'Timetable of this run');

    // The ground stays put while the sheet scrolls over it in windows too small to show it whole.
    const finish = add(
      el('div', 'finish'),
      el('div', 'finish-ground'),
      add(el('div', 'finish-scroll'), add(el('div', 'finish-body'), lead, card)),
    );
    finish.setAttribute('role', 'dialog');
    finish.setAttribute('aria-label', 'Level complete');
    this.root.appendChild(finish);
    return rows;
  }
}
