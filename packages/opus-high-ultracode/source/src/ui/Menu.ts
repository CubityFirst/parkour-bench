/**
 * Menu screens: title (main), pause, finish and a simple loading screen.
 *
 * Layout
 *  - Main: a translucent left-side panel over the live 3D city, with the
 *    title, START / CONTROLS, the settings block and the best time.
 *  - Pause: a centered panel with actions on the left and settings on the right.
 *  - Finish: a centered panel with the completion time, best time and an
 *    optional NEW BEST tag.
 *  - Main and pause panels can swap their content for a shared CONTROLS view.
 *
 * The settings block is one component (`SettingsControls`) instantiated for
 * the main and pause panels; both instances are kept in sync. Every change
 * reports a fresh copy of the settings object through `onSettingsChanged`.
 *
 * Input isolation: while a screen is visible it captures pointer events, and
 * pointer/mouse/click/wheel events are stopped at the menu root so a menu
 * click never reaches the canvas or document-level game listeners.
 */
import type { CameraMotion, Settings } from '../game/GameState';
import { formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart(): void; // main menu START (a user gesture: integrator requests pointer lock synchronously inside it)
  onResume(): void; // pause menu RESUME (user gesture)
  onRestartCheckpoint(): void; // pause menu
  onRestartLevel(): void; // pause menu + finish screen RESTART (user gesture)
  onQuitToMenu(): void; // pause + finish screen MAIN MENU
  onSettingsChanged(s: Settings): void; // every change, live (integrator persists & applies)
  onUiSound(): void; // play click sound on any button press
}

type ScreenId = 'main' | 'pause' | 'finish' | 'loading';

/** Events stopped at the menu root so they never reach game listeners. */
const ISOLATED_EVENTS = [
  'click',
  'dblclick',
  'mousedown',
  'mouseup',
  'pointerdown',
  'pointerup',
  'contextmenu',
  'wheel',
] as const;

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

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

function label(text: string): HTMLSpanElement {
  return el('span', 'rf-label', text);
}

function kbd(text: string): HTMLElement {
  return el('kbd', 'rf-kbd', text);
}

function sectionHead(text: string): HTMLDivElement {
  const head = el('div', 'rf-section-head');
  head.appendChild(label(text));
  return head;
}

function formatBest(best: number | null): string {
  return best !== null && Number.isFinite(best) && best > 0 ? formatTime(best) : '—';
}

let uidCounter = 0;
function uid(prefix: string): string {
  uidCounter += 1;
  return `rf-${prefix}-${uidCounter}`;
}

// ---------------------------------------------------------------------------
// Settings component
// ---------------------------------------------------------------------------

interface RangeSpec {
  key: 'sensitivity' | 'fov' | 'volume';
  name: string;
  min: number;
  max: number;
  step: number;
  format(v: number): string;
}

const RANGE_SPECS: readonly RangeSpec[] = [
  {
    key: 'sensitivity',
    name: 'Mouse sensitivity',
    min: 0.2,
    max: 3,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  { key: 'fov', name: 'Field of view', min: 70, max: 100, step: 1, format: (v) => `${Math.round(v)}°` },
  { key: 'volume', name: 'Volume', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
];

interface RangeControl {
  spec: RangeSpec;
  input: HTMLInputElement;
  value: HTMLSpanElement;
}

/**
 * One settings block (sliders, camera-motion segmented toggle, switches).
 * It never owns the settings: it reads them through `getSettings` and
 * reports edits through `onEdit`, which the Menu applies and broadcasts.
 */
class SettingsControls {
  readonly element: HTMLDivElement;
  private readonly ranges: RangeControl[] = [];
  private readonly motionButtons: Record<CameraMotion, HTMLButtonElement>;
  private readonly bloomSwitch: HTMLButtonElement;
  private readonly fullscreenSwitch: HTMLButtonElement;

  constructor(
    private readonly onEdit: (patch: Partial<Settings>, withSound: boolean) => void,
  ) {
    this.element = el('div', 'rf-settings');

    for (const spec of RANGE_SPECS) this.element.appendChild(this.buildRange(spec));

    // Camera motion: Full / Reduced segmented toggle.
    const motion = el('div', 'rf-setting');
    const motionTop = el('div', 'rf-setting__top');
    const motionName = el('span', 'rf-setting__name', 'Camera motion');
    motionName.id = uid('motion');
    motionTop.appendChild(motionName);
    const seg = el('div', 'rf-seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-labelledby', motionName.id);
    const makeSeg = (value: CameraMotion, text: string): HTMLButtonElement => {
      const b = el('button', 'rf-seg__btn', text);
      b.type = 'button';
      b.addEventListener('click', () => this.onEdit({ cameraMotion: value }, true));
      seg.appendChild(b);
      return b;
    };
    this.motionButtons = { full: makeSeg('full', 'Full'), reduced: makeSeg('reduced', 'Reduced') };
    motion.append(motionTop, seg);
    this.element.appendChild(motion);

    // Switches.
    this.bloomSwitch = this.buildSwitch('Bloom', 'Soft glow on bright surfaces', () => ({
      bloom: this.bloomSwitch.getAttribute('aria-checked') !== 'true',
    }));
    this.fullscreenSwitch = this.buildSwitch(
      'Fullscreen + key lock (safer Ctrl slide)',
      'Applies when the run starts',
      () => ({ fullscreen: this.fullscreenSwitch.getAttribute('aria-checked') !== 'true' }),
    );
    this.element.append(this.bloomSwitch, this.fullscreenSwitch);
  }

  /** Reflects `s` in every control without emitting change events. */
  sync(s: Settings): void {
    for (const r of this.ranges) {
      const v = s[r.spec.key];
      // Only write when different so an in-progress drag isn't disturbed.
      if (Number(r.input.value) !== v) r.input.value = String(v);
      this.paintRange(r, v);
    }
    this.motionButtons.full.setAttribute('aria-pressed', String(s.cameraMotion === 'full'));
    this.motionButtons.reduced.setAttribute('aria-pressed', String(s.cameraMotion === 'reduced'));
    this.bloomSwitch.setAttribute('aria-checked', String(s.bloom));
    this.fullscreenSwitch.setAttribute('aria-checked', String(s.fullscreen));
  }

  private buildRange(spec: RangeSpec): HTMLDivElement {
    const row = el('div', 'rf-setting');
    const top = el('div', 'rf-setting__top');
    const name = el('label', 'rf-setting__name', spec.name);
    const value = el('span', 'rf-setting__value');
    const input = el('input', 'rf-range');
    input.type = 'range';
    input.id = uid(spec.key);
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    name.htmlFor = input.id;
    top.append(name, value);
    row.append(top, input);

    const control: RangeControl = { spec, input, value };
    this.ranges.push(control);
    input.addEventListener('input', () => {
      const v = Math.min(spec.max, Math.max(spec.min, Number(input.value)));
      if (!Number.isFinite(v)) return;
      this.paintRange(control, v);
      this.onEdit({ [spec.key]: v } as Partial<Settings>, false);
    });
    return row;
  }

  /** Updates the value readout, fill percentage and accessible value text. */
  private paintRange(r: RangeControl, v: number): void {
    const text = r.spec.format(v);
    if (r.value.textContent !== text) r.value.textContent = text;
    const pct = ((v - r.spec.min) / (r.spec.max - r.spec.min)) * 100;
    r.input.style.setProperty('--p', `${pct.toFixed(2)}%`);
    r.input.setAttribute('aria-valuetext', text);
  }

  private buildSwitch(title: string, detail: string, toggle: () => Partial<Settings>): HTMLButtonElement {
    const b = el('button', 'rf-switch');
    b.type = 'button';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', 'false');
    const text = el('span', 'rf-switch__text', title);
    text.appendChild(el('small', undefined, detail));
    b.append(text, el('span', 'rf-switch__track'));
    b.addEventListener('click', () => this.onEdit(toggle(), true));
    return b;
  }
}

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

export class Menu {
  private readonly callbacks: MenuCallbacks;
  private settings: Settings;

  private readonly rootEl: HTMLDivElement;
  private readonly screens: Record<ScreenId, HTMLDivElement>;
  private readonly settingsBlocks: SettingsControls[] = [];

  private readonly mainPanel: HTMLDivElement;
  private readonly pausePanel: HTMLDivElement;
  private readonly mainBest: HTMLSpanElement;
  private readonly finishTime: HTMLDivElement;
  private readonly finishBest: HTMLSpanElement;
  private readonly finishTag: HTMLSpanElement;
  private readonly loadingText: HTMLDivElement;

  private current: ScreenId | null = null;
  private notice!: HTMLDivElement;
  private noticeTimer = 0;

  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.callbacks = callbacks;
    this.settings = { ...settings };

    this.rootEl = el('div', 'rf-menu');
    for (const type of ISOLATED_EVENTS) {
      this.rootEl.addEventListener(type, (e) => e.stopPropagation());
    }
    // Esc inside a CONTROLS view returns to that panel's home view.
    this.rootEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const panel = this.current === 'main' ? this.mainPanel : this.current === 'pause' ? this.pausePanel : null;
      if (panel && panel.classList.contains('is-controls')) {
        e.preventDefault();
        e.stopPropagation();
        this.setControlsView(panel, false);
      }
    });

    // --- Main ---------------------------------------------------------------
    const main = this.buildScreen('main', 'Main menu');
    main.appendChild(el('div', 'rf-main-wash'));
    this.mainPanel = el('div', 'rf-panel rf-panel--side');
    this.mainBest = el('span', 'rf-best__value', '—');
    this.mainPanel.append(this.buildMainHome(), this.buildControlsView(this.mainPanel));
    const corner = el('div', 'rf-main-corner');
    corner.appendChild(label('One route · Six sections · Keep moving'));
    main.append(this.mainPanel, corner);

    // --- Pause --------------------------------------------------------------
    const pause = this.buildScreen('pause', 'Paused');
    pause.appendChild(el('div', 'rf-scrim'));
    this.pausePanel = el('div', 'rf-panel rf-panel--center rf-panel--pause');
    this.pausePanel.append(this.buildPauseHome(), this.buildControlsView(this.pausePanel));
    pause.appendChild(this.pausePanel);

    // --- Finish -------------------------------------------------------------
    const finish = this.buildScreen('finish', 'Level complete');
    finish.appendChild(el('div', 'rf-scrim'));
    const finishPanel = el('div', 'rf-panel rf-panel--center rf-panel--finish');
    const finishHead = el('div', 'rf-heading');
    finishHead.append(label('Run complete'), el('h2', 'rf-heading__title', 'Level complete'));
    this.finishTime = el('div', 'rf-finish-time', formatTime(0));
    const finishMeta = el('div', 'rf-finish-meta');
    this.finishBest = el('span', 'rf-best__value', '—');
    this.finishTag = el('span', 'rf-tag', 'New best');
    this.finishTag.hidden = true;
    finishMeta.append(label('Best'), this.finishBest, this.finishTag);
    const finishButtons = el('div', 'rf-btn-row');
    finishButtons.append(
      this.button('Restart', () => this.callbacks.onRestartLevel(), true),
      this.button('Main menu', () => this.callbacks.onQuitToMenu()),
    );
    finishPanel.append(finishHead, label('Time'), this.finishTime, finishMeta, finishButtons);
    finish.appendChild(finishPanel);

    // --- Loading ------------------------------------------------------------
    const loading = this.buildScreen('loading', 'Loading');
    loading.classList.add('rf-screen--loading');
    const loadingBox = el('div', 'rf-loading');
    loadingBox.setAttribute('role', 'status');
    this.loadingText = el('div', 'rf-label rf-loading__text', 'Loading');
    loadingBox.append(
      el('div', 'rf-loading__brand', 'ROOFTOP FLOW'),
      this.loadingText,
      el('div', 'rf-loading__bar'),
    );
    loading.appendChild(loadingBox);

    this.screens = { main, pause, finish, loading };
    // Small notice line (e.g. "mouse capture blocked, click again") shown over any screen.
    this.notice = el('div', 'rf-notice');
    this.notice.setAttribute('role', 'status');
    this.notice.hidden = true;
    this.rootEl.append(main, pause, finish, loading, this.notice);
    root.appendChild(this.rootEl);

    this.syncSettings();
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /** Title screen. */
  showMain(bestTime: number | null): void {
    this.mainBest.textContent = formatBest(bestTime);
    this.setControlsView(this.mainPanel, false);
    this.mainPanel.scrollTop = 0;
    this.show('main');
  }

  showPause(): void {
    this.setControlsView(this.pausePanel, false);
    this.show('pause');
  }

  showFinish(time: number, best: number | null, isNewBest: boolean): void {
    this.finishTime.textContent = formatTime(time);
    this.finishBest.textContent = formatBest(best);
    this.finishTag.hidden = !isNewBest;
    this.show('finish');
  }

  /** Simple centered loading text, shown before the world is built. */
  showLoading(text: string): void {
    this.loadingText.textContent = text;
    this.show('loading');
  }

  hideAll(): void {
    this.show(null);
  }

  /** Shows (or clears with null) a short notice above the menus. Auto-hides after 4 s. */
  setNotice(text: string | null): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.textContent = text ?? '';
    this.notice.hidden = !text;
    if (text) this.noticeTimer = window.setTimeout(() => (this.notice.hidden = true), 4000);
  }

  /** True while any menu screen (including loading) is visible. */
  isOpen(): boolean {
    return this.current !== null;
  }

  /** Syncs controls if settings were changed elsewhere (no callback fired). */
  setSettings(s: Settings): void {
    this.settings = { ...s };
    this.syncSettings();
  }

  // -------------------------------------------------------------------------
  // Screen management
  // -------------------------------------------------------------------------

  private show(id: ScreenId | null): void {
    // Drop focus from any menu control so a later Space/Enter press in-game
    // can't re-activate a hidden button.
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.rootEl.contains(active)) active.blur();

    this.current = id;
    for (const key of Object.keys(this.screens) as ScreenId[]) {
      const screen = this.screens[key];
      const visible = key === id;
      screen.classList.toggle('is-visible', visible);
      screen.setAttribute('aria-hidden', String(!visible));
      screen.inert = !visible;
    }
  }

  private setControlsView(panel: HTMLElement, on: boolean): void {
    panel.classList.toggle('is-controls', on);
    panel.scrollTop = 0;
  }

  /** Applies a settings patch from a control, re-syncs and notifies. */
  private applyEdit(patch: Partial<Settings>, withSound: boolean): void {
    if (withSound) this.callbacks.onUiSound();
    this.settings = { ...this.settings, ...patch };
    this.syncSettings();
    this.callbacks.onSettingsChanged({ ...this.settings });
  }

  private syncSettings(): void {
    for (const block of this.settingsBlocks) block.sync(this.settings);
  }

  // -------------------------------------------------------------------------
  // Builders
  // -------------------------------------------------------------------------

  private buildScreen(id: ScreenId, aria: string): HTMLDivElement {
    const screen = el('div', `rf-screen rf-screen--${id}`);
    screen.setAttribute('role', id === 'loading' ? 'presentation' : 'dialog');
    screen.setAttribute('aria-label', aria);
    screen.setAttribute('aria-hidden', 'true');
    screen.inert = true;
    return screen;
  }

  /** A real <button> that plays the UI sound, then runs `action`. */
  private button(text: string, action: () => void, primary = false, quiet = false): HTMLButtonElement {
    const b = el('button', 'rf-btn', text);
    b.type = 'button';
    if (primary) b.classList.add('rf-btn--primary');
    if (quiet) b.classList.add('rf-btn--quiet');
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onUiSound();
      action();
    });
    return b;
  }

  private newSettingsBlock(): HTMLDivElement {
    const block = new SettingsControls((patch, withSound) => this.applyEdit(patch, withSound));
    this.settingsBlocks.push(block);
    return block.element;
  }

  private buildMainHome(): HTMLDivElement {
    const view = el('div', 'rf-view rf-view--home');

    const titleBlock = el('div', 'rf-title-block');
    const title = el('h1', 'rf-title');
    title.setAttribute('aria-label', 'Rooftop Flow');
    const line1 = el('span', 'rf-title__line', 'ROOFTOP');
    const line2 = el('span', 'rf-title__line rf-title__line--light', 'FLOW');
    line2.appendChild(el('span', 'rf-title__dot'));
    title.append(line1, line2);
    const subtitle = el('p', 'rf-subtitle');
    subtitle.append(
      label('A first-person rooftop run'),
      document.createTextNode('Sprint, slide and wall-run across a white city in the sky. Keep your momentum.'),
    );
    titleBlock.append(el('span', 'rf-accent-bar'), title, subtitle);

    const buttons = el('div', 'rf-btn-stack');
    buttons.append(
      this.button('Start game', () => this.callbacks.onStart(), true),
      this.button('Controls', () => this.setControlsView(this.mainPanel, true)),
    );

    const best = el('div', 'rf-best');
    best.append(label('Best'), this.mainBest);

    view.append(titleBlock, buttons, best, sectionHead('Settings'), this.newSettingsBlock());
    return view;
  }

  private buildPauseHome(): HTMLDivElement {
    const view = el('div', 'rf-view rf-view--home');
    const head = el('div', 'rf-heading');
    head.append(label('Run on hold'), el('h2', 'rf-heading__title', 'Paused'));

    const grid = el('div', 'rf-pause-grid');

    const actions = el('div', 'rf-pause-actions');
    const stack = el('div', 'rf-btn-stack');
    stack.append(
      this.button('Resume', () => this.callbacks.onResume(), true),
      this.button('Restart checkpoint', () => this.callbacks.onRestartCheckpoint()),
      this.button('Restart level', () => this.callbacks.onRestartLevel()),
      this.button('Main menu', () => this.callbacks.onQuitToMenu()),
      this.button('Controls', () => this.setControlsView(this.pausePanel, true), false, true),
    );
    actions.append(sectionHead('Run'), stack);

    const settings = el('div');
    settings.append(sectionHead('Settings'), this.newSettingsBlock());

    grid.append(actions, settings);
    view.append(head, grid);
    return view;
  }

  /** CONTROLS view (key table, tips, Ctrl note, BACK) for the given panel. */
  private buildControlsView(panel: HTMLElement): HTMLDivElement {
    const view = el('div', 'rf-view rf-view--controls');
    const head = el('div', 'rf-heading');
    head.append(label('How to move'), el('h2', 'rf-heading__title', 'Controls'));

    const rows: Array<[keys: string[], action: string, detail?: string]> = [
      [['W', 'A', 'S', 'D'], 'Move'],
      [['Mouse'], 'Look'],
      [['Shift'], 'Sprint'],
      [['Space'], 'Jump', 'hold = higher; works off walls'],
      [['Ctrl', 'C'], 'Slide'],
      [['E'], 'Vault / interact'],
      [['R'], 'Restart from checkpoint'],
      [['Esc'], 'Pause'],
    ];
    const table = el('table', 'rf-controls-table');
    const body = el('tbody');
    for (const [keys, action, detail] of rows) {
      const tr = el('tr');
      const th = el('th');
      th.scope = 'row';
      if (keys.length === 2 && keys[0] === 'Ctrl') {
        th.append(kbd(keys[0]), el('span', 'rf-or', '/'), kbd(keys[1]));
      } else {
        for (const k of keys) th.appendChild(kbd(k));
      }
      const td = el('td', undefined, action);
      if (detail) {
        td.append(document.createTextNode(' '), el('small', undefined, `(${detail})`));
      }
      tr.append(th, td);
      body.appendChild(tr);
    }
    table.appendChild(body);

    const note = el('p', 'rf-note');
    note.append(
      document.createTextNode('Browsers reserve '),
      kbd('Ctrl'),
      document.createTextNode('+'),
      kbd('W'),
      document.createTextNode(
        ' (closes the tab), so C is the safer slide key unless the fullscreen key lock setting is on.',
      ),
    );

    const tips = el('ol', 'rf-tips');
    for (const tip of [
      'Sprint before gaps — momentum carries you',
      'Jump toward a red wall while sprinting, hold W to wall-run, Space to kick off',
      'Jump at ledges to climb up automatically',
    ]) {
      tips.appendChild(el('li', undefined, tip));
    }

    const back = this.button('Back', () => {
      this.setControlsView(panel, false);
      // Return keyboard focus to the panel's first button for keyboard users.
      panel.querySelector<HTMLButtonElement>('.rf-view--home .rf-btn')?.focus({ preventScroll: true });
    });

    view.append(head, table, note, sectionHead('Tips'), tips, el('div', 'rf-btn-stack'));
    view.lastElementChild?.appendChild(back);
    return view;
  }
}
