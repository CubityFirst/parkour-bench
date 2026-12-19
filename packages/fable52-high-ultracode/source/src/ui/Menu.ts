import { DEFAULT_SETTINGS } from '../core/constants';
import { formatTime } from '../core/format';
import { SENSITIVITY_MAX, SENSITIVITY_MIN, loadBestTime } from '../game/Settings';
import type { SettingsStore } from '../game/Settings';

export interface MenuCallbacks {
  /** "Start Game" on the main menu. */
  onStart(): void;
  /** Pause menu "Resume". */
  onResume(): void;
  /** Pause menu "Restart from Checkpoint". */
  onRestartCheckpoint(): void;
  /** Pause menu "Restart Run" and finish screen "Restart". */
  onRestartRun(): void;
  /** Pause menu / finish screen "Main Menu". */
  onQuitToMenu(): void;
  onUiSound?(kind: 'hover' | 'click'): void;
}

export interface FinishResult {
  timeMs: number;
  previousBestMs: number | null;
  isNewBest: boolean;
}

export type MenuScreen = 'main' | 'pause' | 'finish';

/** Sub-screens that can be opened from the main menu and the pause menu. */
export type MenuSubScreen = 'controls' | 'settings';

type SectionName = MenuScreen | MenuSubScreen;
type ButtonVariant = 'primary' | 'default';

/**
 * Keyboard activation (Enter / Space) is ignored for this long after a screen
 * appears. The player is usually still hammering Space (jump) when the pause
 * or finish screen comes up; without the lock that press would hit the focused
 * button and e.g. restart the run before the finish screen was even seen.
 */
const KEY_LOCK_MS: Record<MenuScreen, number> = { main: 0, pause: 350, finish: 700 };

/** The control table from the game brief: key caps on the left, action on the right. */
const CONTROL_ROWS: ReadonlyArray<{ keys: readonly string[]; separator?: string; action: string }> = [
  { keys: ['W', 'A', 'S', 'D'], action: 'Move' },
  { keys: ['Mouse'], action: 'Look around' },
  { keys: ['Shift'], action: 'Sprint' },
  { keys: ['Space'], action: 'Jump' },
  // C first: it is the key the game teaches (see the "Slide key" note below the table).
  { keys: ['C', 'Ctrl'], separator: '/', action: 'Slide' },
  { keys: ['E'], action: 'Vault / interact' },
  { keys: ['R'], action: 'Restart from checkpoint' },
  { keys: ['Esc'], action: 'Pause / unlock mouse' },
];

const TECHNIQUES: ReadonlyArray<{ name: string; text: string }> = [
  {
    name: 'Wall run',
    text: 'Run or jump off the end of a red plank: the red wall carries you across.',
  },
  {
    name: 'Ledge grab',
    text: 'Jump into a ledge to pull yourself up onto it.',
  },
  {
    name: 'Slide key',
    text: 'Use C. Ctrl slides too, but Ctrl + W is the browser shortcut that closes the tab.',
  },
];

const FOCUSABLE_SELECTOR = 'button:not([disabled]):not([tabindex="-1"]), input:not([disabled])';
/** Everything that gives hover feedback. */
const HOVERABLE_SELECTOR = '.btn, .segmented__option, .slider';

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** Two-option switch drawn as a segmented control (a radio group with roving focus). */
interface SegmentedControl {
  element: HTMLElement;
  /** Reflects the stored value without firing a change. */
  sync(value: boolean): void;
}

/**
 * Main menu, pause menu and finish screen, plus the Controls and Settings
 * sub-screens they share. Pure DOM; the game renders behind it.
 *
 * The menu never changes game state on its own: buttons only call the
 * callbacks, and the game decides when to call show*() / hide().
 */
export class Menu {
  private readonly root: HTMLElement;
  private readonly settings: SettingsStore;
  private readonly callbacks: MenuCallbacks;

  private screen: MenuScreen | null = null;
  private subView: MenuSubScreen | null = null;

  private readonly sections: Record<SectionName, HTMLElement>;
  private readonly notice: HTMLElement;
  /** The button that opened the current sub-screen; gets focus back when it closes. */
  private subViewOpener: HTMLElement | null = null;

  // Main menu
  private bestRow!: HTMLElement;
  private bestValue!: HTMLElement;

  // Finish screen
  private finishTime!: HTMLElement;
  private finishBadge!: HTMLElement;
  private finishBestValue!: HTMLElement;
  private finishDeltaLabel!: HTMLElement;
  private finishDeltaValue!: HTMLElement;
  /** The replaced best time, shown in front of the delta on a new-best run. */
  private finishPreviousValue!: HTMLElement;
  private finishDeltaRow!: HTMLElement;

  // Settings sub-screen
  private sensitivityInput!: HTMLInputElement;
  private sensitivityValue!: HTMLElement;
  private volumeInput!: HTMLInputElement;
  private volumeValue!: HTMLElement;
  private motionControl!: SegmentedControl;
  private bloomControl!: SegmentedControl;

  /** Enter / Space presses that started inside the menu (see onKeyDown). */
  private readonly armedKeys = new Set<string>();
  private keyLockUntil = 0;
  /** True while the menu itself moves focus (screen change, hover), so no "hover" sound plays for it. */
  private quietFocus = false;
  /** The control under the pointer, as of its last REAL movement (see onPointerMove). */
  private hoveredControl: HTMLElement | null = null;
  private lastPointerX = Number.NaN;
  private lastPointerY = Number.NaN;
  private readonly unsubscribeSettings: () => void;

  constructor(root: HTMLElement, settings: SettingsStore, callbacks: MenuCallbacks) {
    this.root = root;
    this.settings = settings;
    this.callbacks = callbacks;

    root.classList.add('menu');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.replaceChildren();

    // Backdrop: a slanted white sheet on the left with a thin red edge. The 3D
    // world stays visible on the right.
    const scrim = createElement('div', 'menu__scrim');
    scrim.setAttribute('aria-hidden', 'true');
    scrim.append(createElement('div', 'menu__sheet'), createElement('div', 'menu__edge'));

    this.sections = {
      main: this.buildMainScreen(),
      pause: this.buildPauseScreen(),
      finish: this.buildFinishScreen(),
      controls: this.buildControlsScreen(),
      settings: this.buildSettingsScreen(),
    };

    this.notice = createElement('p', 'menu__notice');
    this.notice.setAttribute('role', 'status');

    const column = createElement('div', 'menu__column');
    column.append(...Object.values(this.sections), this.notice);

    root.append(scrim, column, this.buildKeyLegend());

    this.syncSettingsControls();
    this.unsubscribeSettings = this.settings.subscribe(() => this.syncSettingsControls());

    // Capture phase on window: the menu sees keys before the game's own
    // handlers, so an Esc that closes a sub-screen can be kept from the game.
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);

    root.addEventListener('pointermove', this.onPointerMove);
    root.addEventListener('pointerleave', () => {
      this.hoveredControl = null;
    });
    // Keyboard navigation (arrows / Tab) gets the same "hover" tick as the mouse.
    root.addEventListener('focusin', (event) => {
      if (this.quietFocus || !(event.target instanceof HTMLElement)) return;
      if (event.target.matches(HOVERABLE_SELECTOR) && event.target.matches(':focus-visible')) this.playSound('hover');
    });

    this.render();
  }

  /** The visible top-level screen, or null while the menu is hidden. */
  get current(): MenuScreen | null {
    return this.screen;
  }

  /** The open Controls / Settings sub-screen, or null on a root screen. */
  get subScreen(): MenuSubScreen | null {
    return this.subView;
  }

  showMain(): void {
    const best = loadBestTime();
    this.bestRow.hidden = best === null;
    if (best !== null) this.bestValue.textContent = formatTime(best);
    this.open('main');
  }

  showPause(): void {
    this.open('pause');
  }

  showFinish(result: FinishResult): void {
    const { timeMs, previousBestMs, isNewBest } = result;
    this.finishTime.textContent = formatTime(timeMs);
    this.finishBadge.hidden = !isNewBest;

    if (isNewBest) {
      // This run IS the best now; show what it replaced and by how much.
      this.finishBestValue.textContent = formatTime(timeMs);
      this.finishDeltaRow.hidden = previousBestMs === null;
      if (previousBestMs !== null) {
        this.finishDeltaLabel.textContent = 'Previous best';
        this.finishPreviousValue.textContent = formatTime(previousBestMs);
        this.finishDeltaValue.textContent = `\u2212${formatTime(Math.max(0, previousBestMs - timeMs))}`;
      }
    } else {
      const best = previousBestMs ?? timeMs;
      this.finishBestValue.textContent = formatTime(best);
      this.finishDeltaRow.hidden = false;
      this.finishDeltaLabel.textContent = 'Behind best';
      this.finishPreviousValue.textContent = '';
      this.finishDeltaValue.textContent = `+${formatTime(Math.max(0, timeMs - best))}`;
    }
    this.finishDeltaValue.classList.toggle('stat__value--gain', isNewBest);
    this.open('finish');
  }

  hide(): void {
    if (this.screen === null) return;
    this.screen = null;
    this.subView = null;
    this.subViewOpener = null;
    this.armedKeys.clear();
    this.setNotice(null);
    // Drop focus so Space / Enter during play can never activate a hidden button.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && this.root.contains(focused)) focused.blur();
    this.render();
  }

  /**
   * Detaches the menu from the window and the settings store (game teardown /
   * hot reload). The DOM is left in place; the menu must not be used afterwards.
   */
  dispose(): void {
    this.hide();
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    this.root.removeEventListener('pointermove', this.onPointerMove);
    this.unsubscribeSettings();
  }

  /** Small message line under the visible screen. Cleared by hide() and when switching to another screen. */
  setNotice(text: string | null): void {
    const value = text === null || text === '' ? null : text;
    // The old text stays in place while the line fades out.
    if (value !== null) this.notice.textContent = value;
    this.notice.classList.toggle('is-visible', value !== null);
  }

  // -------------------------------------------------------------------------
  // Screen switching
  // -------------------------------------------------------------------------

  private open(screen: MenuScreen): void {
    const switchingScreens = this.screen !== null && this.screen !== screen;
    if (switchingScreens) this.setNotice(null);
    const alreadyShown = this.screen === screen && this.subView === null;

    this.screen = screen;
    this.subView = null;
    this.subViewOpener = null;
    this.render();
    if (alreadyShown) return;

    this.armedKeys.clear();
    this.keyLockUntil = performance.now() + KEY_LOCK_MS[screen];

    if (screen === 'finish') {
      // No button is pre-selected here: a late jump press must not restart the
      // run. Enter still triggers Restart (see onKeyDown), arrows pick a button.
      this.focusQuietly(this.sections.finish);
    } else {
      this.focusFirstControl();
    }
  }

  private openSubView(view: MenuSubScreen, opener: HTMLElement, viaKeyboard: boolean): void {
    if (this.screen === null || this.screen === 'finish') return;
    this.subView = view;
    this.subViewOpener = opener;
    this.render();
    // Keyboard users land on the first control. For mouse users nothing is
    // pre-selected (no focus ring on a slider they did not touch); arrows and
    // Tab still start from the top of the section.
    if (viaKeyboard) this.focusFirstControl();
    else this.focusQuietly(this.sections[view]);
  }

  private closeSubView(): void {
    if (this.subView === null) return;
    const opener = this.subViewOpener;
    this.subView = null;
    this.subViewOpener = null;
    this.render();
    if (opener !== null) this.focusQuietly(opener);
    else this.focusFirstControl();
  }

  private activeSection(): HTMLElement | null {
    if (this.screen === null) return null;
    return this.sections[this.subView ?? this.screen];
  }

  /** Shows exactly one section (or none) and mirrors the state on the root for the CSS. */
  private render(): void {
    const active = this.activeSection();
    // A new section may appear under a resting cursor: hover styles wait for real movement.
    this.root.classList.remove('is-pointer-live');
    this.hoveredControl = null;
    for (const section of Object.values(this.sections)) section.hidden = section !== active;

    const isOpen = this.screen !== null;
    this.root.classList.toggle('is-open', isOpen);
    this.root.inert = !isOpen;
    if (isOpen) {
      this.root.dataset.screen = this.screen!;
      this.root.dataset.view = this.subView ?? 'root';
      const labels: Record<SectionName, string> = {
        main: 'Rooftop Flow main menu',
        pause: 'Paused',
        finish: 'Level complete',
        controls: 'Controls',
        settings: 'Settings',
      };
      this.root.setAttribute('aria-label', labels[this.subView ?? this.screen!]);
    }
  }

  // -------------------------------------------------------------------------
  // Keyboard
  // -------------------------------------------------------------------------

  private focusableControls(): HTMLElement[] {
    const section = this.activeSection();
    if (section === null) return [];
    return Array.from(section.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  }

  /** Moves focus without the hover sound (used when the menu, not the player, picks the element). */
  private focusQuietly(element: HTMLElement | undefined): void {
    if (element === undefined) return;
    this.quietFocus = true;
    element.focus({ preventScroll: true });
    this.quietFocus = false;
  }

  private focusFirstControl(): void {
    this.focusQuietly(this.focusableControls()[0]);
  }

  /** Arrow up / down: moves focus through the controls of the visible section, wrapping around. */
  private moveFocus(direction: 1 | -1): void {
    const controls = this.focusableControls();
    if (controls.length === 0) return;
    const currentIndex = controls.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number;
    if (currentIndex === -1) nextIndex = direction === 1 ? 0 : controls.length - 1;
    else nextIndex = (currentIndex + direction + controls.length) % controls.length;
    this.root.classList.remove('is-pointer-live');
    controls[nextIndex]!.focus({ preventScroll: true });
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.screen === null) return;

    const isEnter = event.code === 'Enter' || event.code === 'NumpadEnter';
    if (isEnter || event.code === 'Space') {
      // Only a press that STARTED on this screen (not a key still held from
      // gameplay, not auto-repeat, not inside the lock window) may activate.
      if (event.repeat || performance.now() < this.keyLockUntil) {
        event.preventDefault();
        return;
      }
      this.armedKeys.add(event.code);

      // Enter with nothing selected triggers the screen's primary button.
      const focused = document.activeElement;
      const hasFocusedControl =
        focused instanceof HTMLElement && this.root.contains(focused) && focused.matches(FOCUSABLE_SELECTOR);
      if (isEnter && !hasFocusedControl) {
        const primary = this.activeSection()?.querySelector<HTMLButtonElement>('.btn--primary');
        if (primary) {
          event.preventDefault();
          primary.click();
        }
      }
      return;
    }

    switch (event.code) {
      case 'Escape':
        // Esc only goes back from a sub-screen. On a root screen it is left to
        // the game, which owns pause / resume through pointer lock.
        if (this.subView !== null) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.callbacks.onUiSound?.('click');
          this.closeSubView();
        }
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.moveFocus(-1);
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (this.screen === null) return;
    // A button activates on Space key-UP. Swallow it when the matching
    // key-down did not happen on this screen (Space held since gameplay).
    if (event.code === 'Space' && !this.armedKeys.has('Space')) event.preventDefault();
    this.armedKeys.delete(event.code);
  };

  // -------------------------------------------------------------------------
  // Shared building blocks
  // -------------------------------------------------------------------------

  private playSound(kind: 'hover' | 'click'): void {
    this.callbacks.onUiSound?.(kind);
  }

  /**
   * Hover feedback, driven only by REAL pointer movement.
   *
   * When pointer lock ends, the cursor reappears wherever it was when the run
   * started - often right on top of a button of the screen that just opened -
   * and the browser then reports hover events although nothing moved. Reacting
   * to those would select (focus) that button, and the next stray Space press
   * would activate it. Comparing screen coordinates filters them out.
   */
  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.screenX === this.lastPointerX && event.screenY === this.lastPointerY) return;
    this.lastPointerX = event.screenX;
    this.lastPointerY = event.screenY;

    this.root.classList.add('is-pointer-live');

    const control = event.target instanceof Element ? event.target.closest<HTMLElement>(HOVERABLE_SELECTOR) : null;
    if (control === this.hoveredControl) return;
    this.hoveredControl = control;
    if (control === null) return;

    this.playSound('hover');
    // Hovering selects a button, so mouse and keyboard never highlight two at once.
    if (control.classList.contains('btn')) this.focusQuietly(control);
  };

  /** `onClick` receives the button and whether it was activated by keyboard (Enter / Space) rather than the pointer. */
  private createButton(
    label: string,
    onClick: (button: HTMLButtonElement, viaKeyboard: boolean) => void,
    variant: ButtonVariant = 'default',
  ): HTMLButtonElement {
    const button = createElement('button', `btn btn--${variant}`);
    button.type = 'button';
    const arrow = createElement('span', 'btn__arrow');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(createElement('span', 'btn__label', label), arrow);
    button.addEventListener('click', (event) => {
      this.playSound('click');
      // A click synthesised from Enter / Space has detail 0; a real pointer click counts presses.
      onClick(button, event.detail === 0);
    });
    return button;
  }

  private createButtonList(...buttons: HTMLElement[]): HTMLElement {
    const list = createElement('div', 'btn-list');
    list.append(...buttons);
    return list;
  }

  private createBackButton(): HTMLButtonElement {
    const button = this.createButton('Back', () => this.closeSubView());
    button.classList.add('btn--back');
    return button;
  }

  private createScreen(name: SectionName, title: string, large: boolean): HTMLElement {
    const section = createElement('section', `screen screen--${name}`);
    section.tabIndex = -1; // focusable by script only (see open())
    section.append(createElement('h2', large ? 'screen__title screen__title--large' : 'screen__title', title));
    return section;
  }

  // -------------------------------------------------------------------------
  // Screens
  // -------------------------------------------------------------------------

  private buildMainScreen(): HTMLElement {
    const section = createElement('section', 'screen screen--main');
    section.tabIndex = -1;

    // Wordmark: heavy "ROOFTOP" over a light, forward-leaning "FLOW" that
    // trails off into red speed streaks.
    const wordmark = createElement('h1', 'wordmark');
    wordmark.setAttribute('aria-label', 'Rooftop Flow');
    const top = createElement('span', 'wordmark__top', 'ROOFTOP');
    const bottom = createElement('span', 'wordmark__bottom');
    const streaks = createElement('span', 'wordmark__streaks');
    streaks.append(createElement('i', ''), createElement('i', ''), createElement('i', ''));
    bottom.append(createElement('span', 'wordmark__flow', 'FLOW'), streaks);
    for (const part of [top, bottom]) part.setAttribute('aria-hidden', 'true');
    wordmark.append(top, bottom);

    const tagline = createElement('p', 'tagline', 'Run the skyline. Never lose your momentum.');

    const buttons = this.createButtonList(
      this.createButton('Start Game', () => this.callbacks.onStart(), 'primary'),
      this.createButton('Controls', (button, viaKeyboard) => this.openSubView('controls', button, viaKeyboard)),
      this.createButton('Settings', (button, viaKeyboard) => this.openSubView('settings', button, viaKeyboard)),
    );

    this.bestRow = createElement('div', 'best');
    this.bestRow.hidden = true;
    this.bestValue = createElement('span', 'best__value');
    this.bestRow.append(createElement('span', 'best__label', 'Best time'), this.bestValue);

    section.append(wordmark, tagline, buttons, this.bestRow);
    return section;
  }

  private buildPauseScreen(): HTMLElement {
    const section = this.createScreen('pause', 'Paused', true);
    section.append(
      this.createButtonList(
        this.createButton('Resume', () => this.callbacks.onResume(), 'primary'),
        this.createButton('Restart from Checkpoint', () => this.callbacks.onRestartCheckpoint()),
        this.createButton('Restart Run', () => this.callbacks.onRestartRun()),
        this.createButton('Controls', (button, viaKeyboard) => this.openSubView('controls', button, viaKeyboard)),
        this.createButton('Settings', (button, viaKeyboard) => this.openSubView('settings', button, viaKeyboard)),
        this.createButton('Main Menu', () => this.callbacks.onQuitToMenu()),
      ),
    );
    return section;
  }

  private buildFinishScreen(): HTMLElement {
    const section = createElement('section', 'screen screen--finish');
    section.tabIndex = -1;

    const heading = createElement('h2', 'finish__heading', 'Level complete');

    const timeRow = createElement('div', 'finish__time-row');
    this.finishTime = createElement('div', 'finish__time', formatTime(0));
    this.finishBadge = createElement('span', 'badge', 'New best');
    this.finishBadge.hidden = true;
    timeRow.append(this.finishTime, this.finishBadge);

    const stats = createElement('div', 'finish__stats');
    const bestRow = createElement('div', 'stat');
    this.finishBestValue = createElement('span', 'stat__value');
    bestRow.append(createElement('span', 'stat__label', 'Best time'), this.finishBestValue);
    this.finishDeltaRow = createElement('div', 'stat');
    this.finishDeltaLabel = createElement('span', 'stat__label');
    const deltaGroup = createElement('span', 'stat__group');
    this.finishPreviousValue = createElement('span', 'stat__value stat__value--muted');
    this.finishDeltaValue = createElement('span', 'stat__value');
    deltaGroup.append(this.finishPreviousValue, this.finishDeltaValue);
    this.finishDeltaRow.append(this.finishDeltaLabel, deltaGroup);
    stats.append(bestRow, this.finishDeltaRow);

    const buttons = this.createButtonList(
      this.createButton('Restart', () => this.callbacks.onRestartRun(), 'primary'),
      this.createButton('Main Menu', () => this.callbacks.onQuitToMenu()),
    );

    section.append(heading, timeRow, stats, buttons);
    return section;
  }

  private buildControlsScreen(): HTMLElement {
    const section = this.createScreen('controls', 'Controls', false);

    const table = createElement('dl', 'controls');
    for (const row of CONTROL_ROWS) {
      const keys = createElement('dt', 'controls__keys');
      row.keys.forEach((keyName, index) => {
        if (index > 0 && row.separator) keys.append(createElement('span', 'controls__separator', row.separator));
        keys.append(createElement('kbd', 'key', keyName));
      });
      table.append(keys, createElement('dd', 'controls__action', row.action));
    }

    const techniques = createElement('div', 'techniques');
    for (const technique of TECHNIQUES) {
      const item = createElement('p', 'technique');
      item.append(createElement('strong', 'technique__name', technique.name), technique.text);
      techniques.append(item);
    }

    section.append(table, techniques, this.createButtonList(this.createBackButton()));
    return section;
  }

  private buildSettingsScreen(): HTMLElement {
    const section = this.createScreen('settings', 'Settings', false);
    const list = createElement('div', 'settings');

    // Mouse sensitivity ------------------------------------------------------
    const sensitivity = this.createSliderRow('Mouse sensitivity', SENSITIVITY_MIN, SENSITIVITY_MAX, 0.05);
    this.sensitivityInput = sensitivity.input;
    this.sensitivityValue = sensitivity.value;
    this.sensitivityInput.addEventListener('input', () => {
      this.settings.set({ sensitivity: Number(this.sensitivityInput.value) });
    });

    // Camera motion ----------------------------------------------------------
    this.motionControl = this.createSegmented('Camera motion', 'Full', 'Reduced', (reduced) => {
      this.settings.set({ reduceMotion: reduced });
    });
    const motionRow = this.createToggleRow(
      'Camera motion',
      'Reduced tones down head bob, roll, wall-run tilt and the speed zoom.',
      this.motionControl.element,
    );

    // Volume -----------------------------------------------------------------
    const volume = this.createSliderRow('Volume', 0, 100, 1);
    this.volumeInput = volume.input;
    this.volumeValue = volume.value;
    this.volumeInput.addEventListener('input', () => {
      this.settings.set({ volume: Number(this.volumeInput.value) / 100 });
    });
    // A click when the slider is released lets the player hear the new level.
    this.volumeInput.addEventListener('change', () => this.playSound('click'));

    // Bloom ------------------------------------------------------------------
    // The segmented helper reports "second option selected"; for bloom the second option is Off.
    this.bloomControl = this.createSegmented('Bloom', 'On', 'Off', (off) => {
      this.settings.set({ bloom: !off });
    });
    const bloomRow = this.createToggleRow('Bloom', 'A soft glow on sunlit surfaces.', this.bloomControl.element);

    list.append(sensitivity.row, motionRow, volume.row, bloomRow);

    const reset = this.createButton('Reset to defaults', () => this.settings.set({ ...DEFAULT_SETTINGS }));
    reset.classList.add('btn--text');

    const actions = this.createButtonList(this.createBackButton(), reset);
    actions.classList.add('btn-list--row');
    section.append(list, actions);
    return section;
  }

  private createSliderRow(label: string, min: number, max: number, step: number): { row: HTMLElement; input: HTMLInputElement; value: HTMLElement } {
    const row = createElement('label', 'setting setting--slider');
    const head = createElement('span', 'setting__head');
    const value = createElement('span', 'setting__value');
    head.append(createElement('span', 'setting__label', label), value);

    const input = createElement('input', 'slider');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.setAttribute('aria-label', label);
    // Left / right adjust the value. Up / down are taken by onKeyDown (which
    // prevents the native "change value" default) to move between rows.

    row.append(head, input);
    return { row, input, value };
  }

  private createToggleRow(label: string, description: string, control: HTMLElement): HTMLElement {
    const row = createElement('div', 'setting setting--toggle');
    const text = createElement('div', 'setting__text');
    text.append(createElement('span', 'setting__label', label), createElement('span', 'setting__description', description));
    row.append(text, control);
    return row;
  }

  /**
   * Two-option segmented control. `onChange(true)` means the SECOND option was
   * chosen. Left / right arrows switch options; only the selected option is in
   * the tab order (roving tabindex), like a native radio group.
   */
  private createSegmented(groupLabel: string, firstLabel: string, secondLabel: string, onChange: (secondSelected: boolean) => void): SegmentedControl {
    const element = createElement('div', 'segmented');
    element.setAttribute('role', 'radiogroup');
    element.setAttribute('aria-label', groupLabel);

    const options = [firstLabel, secondLabel].map((label) => {
      const option = createElement('button', 'segmented__option', label);
      option.type = 'button';
      option.setAttribute('role', 'radio');
      return option;
    });
    element.append(...options);

    const sync = (secondSelected: boolean): void => {
      options.forEach((option, index) => {
        const selected = (index === 1) === secondSelected;
        option.setAttribute('aria-checked', String(selected));
        option.classList.toggle('is-selected', selected);
        option.tabIndex = selected ? 0 : -1;
      });
    };

    const choose = (index: number, moveFocus: boolean): void => {
      const wasSelected = options[index]!.classList.contains('is-selected');
      if (!wasSelected) {
        this.playSound('click');
        onChange(index === 1); // the store notifies back, which calls sync()
      }
      if (moveFocus) options[index]!.focus({ preventScroll: true });
    };

    options.forEach((option, index) => {
      option.addEventListener('click', () => choose(index, false));
      option.addEventListener('keydown', (event) => {
        if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
          event.preventDefault();
          choose(event.code === 'ArrowRight' ? 1 : 0, true);
        }
      });
    });

    return { element, sync };
  }

  /** Pushes the stored settings into the settings controls. */
  private syncSettingsControls(): void {
    const current = this.settings.get();

    this.sensitivityInput.value = String(current.sensitivity);
    this.sensitivityValue.textContent = `${current.sensitivity.toFixed(2)}\u00d7`;
    this.setSliderFill(this.sensitivityInput, (current.sensitivity - SENSITIVITY_MIN) / (SENSITIVITY_MAX - SENSITIVITY_MIN));

    const volumePercent = Math.round(current.volume * 100);
    this.volumeInput.value = String(volumePercent);
    this.volumeValue.textContent = `${volumePercent}%`;
    this.setSliderFill(this.volumeInput, current.volume);

    this.motionControl.sync(current.reduceMotion);
    this.bloomControl.sync(!current.bloom);
  }

  /** The filled part of the slider track is drawn by the CSS from this variable. */
  private setSliderFill(input: HTMLInputElement, ratio: number): void {
    input.style.setProperty('--fill', `${(Math.min(1, Math.max(0, ratio)) * 100).toFixed(1)}%`);
  }

  /** Bottom-left key legend. "Esc Back" only shows on sub-screens (CSS, via data-view). */
  private buildKeyLegend(): HTMLElement {
    const legend = createElement('div', 'menu__legend');
    legend.setAttribute('aria-hidden', 'true');
    const entries: ReadonlyArray<{ keys: string[]; label: string; subScreenOnly?: boolean }> = [
      { keys: ['\u2191', '\u2193'], label: 'Navigate' },
      { keys: ['Enter'], label: 'Select' },
      { keys: ['Esc'], label: 'Back', subScreenOnly: true },
    ];
    for (const entry of entries) {
      const item = createElement('span', entry.subScreenOnly ? 'legend legend--sub' : 'legend');
      for (const keyName of entry.keys) item.append(createElement('kbd', 'key key--small', keyName));
      item.append(createElement('span', 'legend__label', entry.label));
      legend.append(item);
    }
    return legend;
  }
}
