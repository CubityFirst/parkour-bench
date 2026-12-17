import { SETTINGS_LIMITS, formatTime } from './Settings';
import type { GameSettings, SettingsStore } from './Settings';

export type MenuScreen = 'main' | 'pause' | 'finish' | 'controls';

export interface MenuCallbacks {
  /** "Start Run" on the main menu. */
  onStart(): void;
  /** "Resume" on the pause menu. */
  onResume(): void;
  /** "Restart run" on the pause menu and "Restart" on the finish screen. */
  onRestartRun(): void;
  /** "Restart from checkpoint" on the pause menu. */
  onRestartCheckpoint(): void;
  /** "Quit to menu" on the pause menu and "Menu" on the finish screen. */
  onQuit(): void;
  /** Fired after any setting changed (already saved to the SettingsStore). */
  onSettingsChanged(settings: GameSettings): void;
  /** Optional: fired on every button / toggle activation, for a UI click sound. */
  onUiClick(): void;
}

export interface FinishResult {
  /** Completion time of this run, seconds. */
  time: number;
  /** Best time after this run, seconds (null hides the row value). */
  best: number | null;
  isNewBest: boolean;
}

/** The controls table from the design brief. */
export const CONTROLS: ReadonlyArray<readonly [keys: string, action: string]> = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump  /  jump off a wall'],
  ['C / Ctrl', 'Slide'],
  ['E', 'Vault / interact'],
  ['R', 'Restart from checkpoint'],
  ['Esc', 'Pause / unlock mouse'],
];

const FOCUSABLE = 'button:not([disabled]), input:not([disabled])';
/**
 * The pause and finish screens open in the middle of play, with the jump key possibly held or
 * being mashed and the primary button already focused. Their buttons ignore activation for
 * this long, and ignore any key that was already down (or went down) inside that window.
 */
const OPEN_GUARD_MS = 450;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
  parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  parent?.appendChild(node);
  return node;
}

/** One rendered copy of the settings block (main and pause menus each own one). */
interface SettingsPanel {
  sync(settings: GameSettings): void;
}

let uid = 0;

/**
 * Main menu, pause menu, finish screen and controls reference, built from plain DOM and
 * laid over the live 3D scene. The menu only reports intent through callbacks: it never
 * hides itself, so the game decides when to call hide() (normally once pointer lock is
 * acquired) or which screen to show next.
 */
export class Menu {
  readonly element: HTMLDivElement;

  private readonly store: SettingsStore;
  private readonly callbacks: Partial<MenuCallbacks>;
  private readonly screens: Record<MenuScreen, HTMLElement>;
  private readonly panels: SettingsPanel[] = [];

  private readonly mainBestEl: HTMLParagraphElement;
  private readonly finishTimeEl: HTMLElement;
  private readonly finishBestEl: HTMLElement;
  private readonly finishFlagEl: HTMLElement;

  private current: MenuScreen | null = null;
  /** Screen the controls reference returns to. */
  private controlsReturn: MenuScreen = 'main';
  private controlsReturnFocus: HTMLElement | null = null;
  /** performance.now() until which button activations are ignored (see OPEN_GUARD_MS). */
  private guardUntil = 0;
  /** Enter / Space keys that must be released before they may activate a button again. */
  private readonly staleKeys = new Set<string>();
  /** Enter / Space keys whose press started cleanly on the open screen. */
  private readonly freshKeys = new Set<string>();
  private readonly unsubscribe: () => void;

  constructor(root: HTMLElement, store: SettingsStore, callbacks: Partial<MenuCallbacks> = {}) {
    this.store = store;
    this.callbacks = callbacks;

    this.element = el('div', 'menu');
    this.element.inert = true;
    this.element.setAttribute('aria-hidden', 'true');

    const main = this.buildMain();
    const pause = this.buildPause();
    const finish = this.buildFinish();
    const controls = this.buildControls();
    this.screens = { main: main.section, pause, finish: finish.section, controls };
    this.mainBestEl = main.best;
    this.finishTimeEl = finish.time;
    this.finishBestEl = finish.best;
    this.finishFlagEl = finish.flag;

    for (const section of Object.values(this.screens)) {
      section.hidden = true;
      this.element.appendChild(section);
    }

    this.element.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keydown', this.onActivationKeyDown, true);
    window.addEventListener('keyup', this.onActivationKeyUp, true);
    window.addEventListener('blur', this.onWindowBlur);
    // Keep stray clicks on the veil from reaching the canvas and grabbing pointer lock.
    this.element.addEventListener('mousedown', (event) => event.stopPropagation());
    this.element.addEventListener('click', (event) => event.stopPropagation());

    // Settings changed elsewhere (or by the other panel) keep every control in sync.
    this.unsubscribe = store.onChange((settings) => this.applySettings(settings));
    this.applySettings(store.get());

    root.appendChild(this.element);
  }

  /** The screen currently shown, or null when the menu is hidden. */
  get screen(): MenuScreen | null {
    return this.current;
  }

  get isVisible(): boolean {
    return this.current !== null;
  }

  showMain(): void {
    this.refreshMainBest();
    // The scene keeps moving behind the main menu (see .menu.is-live in main.css).
    this.element.classList.add('is-live');
    this.open('main');
  }

  showPause(): void {
    this.element.classList.remove('is-live');
    this.armGuard();
    this.open('pause');
  }

  showFinish(result: FinishResult): void {
    this.finishTimeEl.textContent = formatTime(result.time);
    this.finishBestEl.textContent = formatTime(result.best);
    this.finishFlagEl.hidden = !result.isNewBest;
    this.screens.finish.classList.toggle('is-new-best', result.isNewBest);
    this.element.classList.remove('is-live');
    this.armGuard();
    this.open('finish');
  }

  /** Opens the controls reference on top of whichever screen is showing. */
  showControls(): void {
    if (this.current === 'controls') return;
    this.controlsReturn = this.current ?? 'main';
    const active = document.activeElement;
    this.controlsReturnFocus = active instanceof HTMLElement ? active : null;
    this.open('controls');
  }

  hide(): void {
    if (this.current === null) return;
    this.screens[this.current].hidden = true;
    this.current = null;
    this.element.classList.remove('is-open');
    this.element.inert = true;
    this.element.setAttribute('aria-hidden', 'true');
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.element.contains(active)) active.blur();
  }

  dispose(): void {
    this.unsubscribe();
    this.element.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keydown', this.onActivationKeyDown, true);
    window.removeEventListener('keyup', this.onActivationKeyUp, true);
    window.removeEventListener('blur', this.onWindowBlur);
    this.element.remove();
    this.current = null;
  }

  /* ------------------------------------------------------------------ */
  /* Screen switching and focus                                           */
  /* ------------------------------------------------------------------ */

  private open(screen: MenuScreen, focusTarget?: HTMLElement | null): void {
    if (this.current && this.current !== screen) this.screens[this.current].hidden = true;
    this.current = screen;
    const section = this.screens[screen];
    section.hidden = false;
    this.element.dataset.screen = screen;
    this.element.inert = false;
    this.element.removeAttribute('aria-hidden');
    this.element.classList.add('is-open');
    section.scrollTop = 0;

    const target =
      focusTarget && section.contains(focusTarget)
        ? focusTarget
        : section.querySelector<HTMLElement>('[data-autofocus]');
    // preventScroll: the menu is laid out to fit, focusing must not nudge the page.
    target?.focus({ preventScroll: true });
  }

  private armGuard(): void {
    this.guardUntil = performance.now() + OPEN_GUARD_MS;
    this.freshKeys.clear();
  }

  /** Should this button click be ignored? (Too soon after opening, or from a key held over from play.) */
  private isGuarded(event: MouseEvent): boolean {
    if (performance.now() < this.guardUntil) return true;
    // detail 0 = activated from the keyboard (or by script) rather than by a pointer click.
    return event.detail === 0 && this.staleKeys.size > 0;
  }

  private readonly onActivationKeyDown = (event: KeyboardEvent): void => {
    const code = event.code;
    if (code !== 'Space' && code !== 'Enter' && code !== 'NumpadEnter') return;
    if (!this.current) return;
    if (event.repeat) {
      // Auto-repeat of a key that was pressed before this screen opened.
      if (!this.freshKeys.has(code)) this.staleKeys.add(code);
    } else if (performance.now() < this.guardUntil) {
      this.staleKeys.add(code);
    } else {
      this.freshKeys.add(code);
    }
  };

  private readonly onActivationKeyUp = (event: KeyboardEvent): void => {
    const code = event.code;
    this.freshKeys.delete(code);
    // Space activates a button on key-up: the click it causes must still see the key as stale.
    if (this.staleKeys.has(code)) window.setTimeout(() => this.staleKeys.delete(code), 0);
  };

  /** Key-ups are not delivered while the window is unfocused: forget what was held. */
  private readonly onWindowBlur = (): void => {
    this.staleKeys.clear();
    this.freshKeys.clear();
  };

  private closeControls(): void {
    const focus = this.controlsReturnFocus;
    this.controlsReturnFocus = null;
    if (this.controlsReturn === 'main') this.refreshMainBest();
    this.open(this.controlsReturn, focus);
  }

  private focusables(): HTMLElement[] {
    if (!this.current) return [];
    return Array.from(this.screens[this.current].querySelectorAll<HTMLElement>(FOCUSABLE));
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.current) return;

    if (event.key === 'Escape' && this.current === 'controls') {
      event.preventDefault();
      event.stopPropagation();
      this.closeControls();
      return;
    }

    const items = this.focusables();
    if (items.length === 0) return;
    const active = document.activeElement as HTMLElement | null;
    const index = active ? items.indexOf(active) : -1;

    // Focus trap: Tab cycles inside the open screen instead of escaping to the page.
    if (event.key === 'Tab') {
      event.preventDefault();
      const step = event.shiftKey ? -1 : 1;
      const next = index === -1 ? 0 : (index + step + items.length) % items.length;
      items[next].focus();
      return;
    }

    // Up/Down walks the list. Sliders and the motion toggle keep Left/Right for themselves.
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = index === -1 ? 0 : (index + step + items.length) % items.length;
      items[next].focus();
    }
  };

  /* ------------------------------------------------------------------ */
  /* Screen construction                                                  */
  /* ------------------------------------------------------------------ */

  private buildSection(name: MenuScreen, label: string): HTMLElement {
    const section = el('section', `menu-screen menu-screen--${name}`);
    section.setAttribute('role', 'dialog');
    section.setAttribute('aria-modal', 'true');
    section.setAttribute('aria-label', label);
    return section;
  }

  private button(
    parent: HTMLElement,
    label: string,
    action: () => void,
    variant: 'primary' | 'plain' = 'plain',
  ): HTMLButtonElement {
    const button = el('button', `menu-button menu-button--${variant}`, '', parent);
    button.type = 'button';
    el('span', 'menu-button-label', label, button);
    if (variant === 'primary') {
      button.dataset.autofocus = '';
      const arrow = el('span', 'menu-button-arrow', '', button);
      arrow.setAttribute('aria-hidden', 'true');
    }
    // Native <button> gives Enter/Space activation for free.
    button.addEventListener('click', (event) => {
      if (this.isGuarded(event)) return;
      this.callbacks.onUiClick?.();
      action();
    });
    return button;
  }

  private buildMain(): { section: HTMLElement; best: HTMLParagraphElement } {
    const section = this.buildSection('main', 'Main menu');
    const column = el('div', 'menu-column', '', section);

    const header = el('header', 'menu-header', '', column);
    el('p', 'menu-eyebrow', 'First-person rooftop run', header);
    const title = el('h1', 'menu-title', '', header);
    el('span', 'menu-title-line', 'ROOFTOP', title);
    el('span', 'menu-title-line menu-title-line--accent', 'FLOW', title);
    el(
      'p',
      'menu-tagline',
      'Sprint, slide and wall-run across a harbour skyline. Follow the green line. Keep your speed.',
      header,
    );

    const actions = el('nav', 'menu-actions', '', column);
    actions.setAttribute('aria-label', 'Main menu');
    this.button(actions, 'Start Run', () => this.callbacks.onStart?.(), 'primary');
    this.button(actions, 'Controls', () => this.showControls());

    this.buildSettings(column);

    const best = el('p', 'menu-best', '', column);
    return { section, best };
  }

  private buildPause(): HTMLElement {
    const section = this.buildSection('pause', 'Pause menu');
    const column = el('div', 'menu-column', '', section);

    const header = el('header', 'menu-header', '', column);
    el('p', 'menu-eyebrow', 'Rooftop Flow', header);
    el('h2', 'menu-heading', 'PAUSED', header);

    const actions = el('nav', 'menu-actions', '', column);
    actions.setAttribute('aria-label', 'Pause menu');
    this.button(actions, 'Resume', () => this.callbacks.onResume?.(), 'primary');
    this.button(actions, 'Restart from checkpoint', () => this.callbacks.onRestartCheckpoint?.());
    this.button(actions, 'Restart run', () => this.callbacks.onRestartRun?.());
    this.button(actions, 'Controls', () => this.showControls());
    this.button(actions, 'Quit to menu', () => this.callbacks.onQuit?.());

    this.buildSettings(column);
    return section;
  }

  private buildFinish(): {
    section: HTMLElement;
    time: HTMLElement;
    best: HTMLElement;
    flag: HTMLElement;
  } {
    const section = this.buildSection('finish', 'Level complete');
    const column = el('div', 'menu-column', '', section);

    const header = el('header', 'menu-header', '', column);
    el('p', 'menu-eyebrow', 'Run finished', header);
    el('h2', 'menu-heading', 'LEVEL COMPLETE', header);

    const results = el('dl', 'menu-results', '', column);
    results.setAttribute('aria-live', 'polite');

    const timeRow = el('div', 'menu-result menu-result--time', '', results);
    el('dt', 'menu-result-label', 'Time', timeRow);
    const timeValue = el('dd', 'menu-result-value', '', timeRow);
    const time = el('span', 'menu-result-number', '', timeValue);
    const flag = el('span', 'menu-flag', 'NEW BEST', timeValue);
    flag.hidden = true;

    const bestRow = el('div', 'menu-result menu-result--best', '', results);
    el('dt', 'menu-result-label', 'Best', bestRow);
    const bestValue = el('dd', 'menu-result-value', '', bestRow);
    const best = el('span', 'menu-result-number', '', bestValue);

    const actions = el('nav', 'menu-actions', '', column);
    actions.setAttribute('aria-label', 'Finish screen');
    this.button(actions, 'Restart', () => this.callbacks.onRestartRun?.(), 'primary');
    this.button(actions, 'Menu', () => this.callbacks.onQuit?.());

    return { section, time, best, flag };
  }

  private buildControls(): HTMLElement {
    const section = this.buildSection('controls', 'Controls');
    const column = el('div', 'menu-column', '', section);

    const header = el('header', 'menu-header', '', column);
    el('p', 'menu-eyebrow', 'Reference', header);
    el('h2', 'menu-heading', 'CONTROLS', header);

    const table = el('table', 'menu-controls', '', column);
    const head = el('thead', '', '', table);
    const headRow = el('tr', '', '', head);
    for (const label of ['Key', 'Action']) {
      const th = el('th', '', label, headRow);
      th.scope = 'col';
    }
    const body = el('tbody', '', '', table);
    for (const [keys, action] of CONTROLS) {
      const row = el('tr', '', '', body);
      const keyCell = el('td', 'menu-controls-keys', '', row);
      // "C / Ctrl" renders as two key caps with a quiet separator.
      const alternatives = keys.split(' / ');
      alternatives.forEach((keyName, i) => {
        if (i > 0) el('span', 'menu-controls-or', '/', keyCell);
        el('kbd', '', keyName, keyCell);
      });
      el('td', 'menu-controls-action', action, row);
    }

    el(
      'p',
      'menu-note',
      'Wall runs start on their own when you jump along a green wall with speed. Ledges within reach are climbed automatically.',
      column,
    );
    el(
      'p',
      'menu-note',
      'Slide with C. Ctrl works too, but Ctrl+W is the browser shortcut that closes the tab; the browser asks first while a run is in progress.',
      column,
    );

    const actions = el('nav', 'menu-actions', '', column);
    actions.setAttribute('aria-label', 'Controls');
    this.button(actions, 'Back', () => this.closeControls(), 'primary');
    return section;
  }

  /* ------------------------------------------------------------------ */
  /* Settings block                                                       */
  /* ------------------------------------------------------------------ */

  private buildSettings(parent: HTMLElement): void {
    const id = ++uid;
    const group = el('div', 'menu-settings', '', parent);
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Settings');
    el('p', 'menu-settings-title', 'Settings', group);

    const sens = SETTINGS_LIMITS.mouseSensitivity;
    const sensitivity = this.slider(group, {
      id: `rf-sensitivity-${id}`,
      label: 'Mouse sensitivity',
      min: sens.min,
      max: sens.max,
      step: sens.step,
      format: (value) => `${value.toFixed(2)}×`,
      commit: (value) => this.commit({ mouseSensitivity: value }),
    });

    // Camera motion: a two-option segmented control built on native radio inputs.
    const motionRow = el('div', 'menu-setting', '', group);
    const motionLabelId = `rf-motion-label-${id}`;
    const motionLabel = el('span', 'menu-setting-label', 'Camera motion', motionRow);
    motionLabel.id = motionLabelId;
    const segmented = el('div', 'menu-segmented', '', motionRow);
    segmented.setAttribute('role', 'radiogroup');
    segmented.setAttribute('aria-labelledby', motionLabelId);
    const radios: Array<{ input: HTMLInputElement; reduce: boolean }> = [];
    for (const option of [
      { text: 'Full', reduce: false },
      { text: 'Reduced', reduce: true },
    ]) {
      const wrap = el('label', 'menu-segment', '', segmented);
      const input = el('input', '', '', wrap);
      input.type = 'radio';
      input.name = `rf-motion-${id}`;
      input.value = option.reduce ? 'reduced' : 'full';
      el('span', 'menu-segment-text', option.text, wrap);
      input.addEventListener('change', () => {
        if (!input.checked) return;
        this.callbacks.onUiClick?.();
        this.commit({ reduceMotion: option.reduce });
      });
      radios.push({ input, reduce: option.reduce });
    }

    const vol = SETTINGS_LIMITS.volume;
    const volume = this.slider(group, {
      id: `rf-volume-${id}`,
      label: 'Master volume',
      min: vol.min * 100,
      max: vol.max * 100,
      step: 1,
      format: (value) => `${Math.round(value)}%`,
      commit: (value) => this.commit({ volume: value / 100 }),
    });

    this.panels.push({
      sync: (settings) => {
        sensitivity.set(settings.mouseSensitivity);
        volume.set(settings.volume * 100);
        for (const radio of radios) radio.input.checked = radio.reduce === settings.reduceMotion;
      },
    });
  }

  private slider(
    parent: HTMLElement,
    options: {
      id: string;
      label: string;
      min: number;
      max: number;
      step: number;
      format(value: number): string;
      commit(value: number): void;
    },
  ): { set(value: number): void } {
    const row = el('div', 'menu-setting', '', parent);
    const label = el('label', 'menu-setting-label', options.label, row);
    label.htmlFor = options.id;

    const control = el('div', 'menu-slider', '', row);
    const input = el('input', 'menu-range', '', control);
    input.type = 'range';
    input.id = options.id;
    input.min = String(options.min);
    input.max = String(options.max);
    input.step = String(options.step);
    const output = el('output', 'menu-slider-value', '', control);
    output.htmlFor.add(options.id);

    const paint = (value: number): void => {
      const text = options.format(value);
      output.textContent = text;
      input.setAttribute('aria-valuetext', text);
      // Drives the filled part of the track in CSS.
      const fraction = (value - options.min) / (options.max - options.min || 1);
      input.style.setProperty('--fill', `${Math.round(Math.min(1, Math.max(0, fraction)) * 1000) / 10}%`);
    };

    input.addEventListener('input', () => {
      const value = Number.parseFloat(input.value);
      if (!Number.isFinite(value)) return;
      paint(value);
      options.commit(value);
    });

    return {
      set: (value: number) => {
        // Do not fight the user's drag: skip writes that would not change the control.
        if (Number.parseFloat(input.value) !== value) input.value = String(value);
        paint(value);
      },
    };
  }

  private commit(patch: Partial<GameSettings>): void {
    // The store notifies applySettings() through onChange, which re-syncs both panels.
    const settings = this.store.update(patch);
    this.callbacks.onSettingsChanged?.(settings);
  }

  private applySettings(settings: GameSettings): void {
    for (const panel of this.panels) panel.sync(settings);
    // The in-game "Reduced" choice also calms UI transitions (see main.css).
    document.documentElement.dataset.motion = settings.reduceMotion ? 'reduced' : 'full';
  }

  private refreshMainBest(): void {
    const best = this.store.getBestTime();
    this.mainBestEl.textContent = '';
    if (best === null) {
      this.mainBestEl.hidden = true;
      return;
    }
    this.mainBestEl.hidden = false;
    el('span', 'menu-best-label', 'Best time', this.mainBestEl);
    el('span', 'menu-best-value', formatTime(best), this.mainBestEl);
  }
}
