/**
 * Menus for ROOFTOP FLOW: main menu, controls, settings, pause, finish screen and
 * the click-to-continue prompt. All DOM is built inside the #menu root; styling
 * lives in src/styles/main.css (classes prefixed `rf-`).
 *
 * Behaviour the game core relies on:
 *  - every callback runs synchronously inside the click or keydown handler that
 *    triggered it, because the core requests pointer lock / fullscreen there and
 *    needs the user gesture;
 *  - Escape steps back: out of Controls/Settings to the parent screen, and from the
 *    click-to-continue prompt to the pause menu. It never resumes the game
 *    (re-acquiring pointer lock needs a click);
 *  - R or Enter on the finish screen restarts the level, exactly like its Restart
 *    button (onStart);
 *  - every settings change emits a fresh copy of the full Settings object, whether
 *    it comes from the Settings screen or the main menu's quick settings (mouse
 *    sensitivity, camera motion); both views show the same single settings copy.
 *
 * Every actionable element is a real <button> carrying a data-action attribute
 * (start, resume, restart-checkpoint, restart-level, quit, controls, settings,
 * back, toggle, choose), which also makes the menus easy to drive from tests.
 */
import type { CameraMotion, GraphicsQuality, Settings } from '../game/Settings';
import { deltaTone, displayedDelta, formatDelta, formatRunTime, prefersReducedMotion } from './HUD';

export interface FinishData {
  /** This run's time in seconds. */
  time: number;
  /** Best time before this run (seconds), or null if none. */
  previousBest: number | null;
  isNewBest: boolean;
  /** Run time (seconds) when each checkpoint was reached, in order. */
  splits: number[];
  /** Splits of the best run for delta display, or null. */
  bestSplits: number[] | null;
  /** How many times the player respawned during this run. */
  respawns: number;
}

export interface MenuCallbacks {
  /** "Start Game" on the main menu, and Restart (button, R or Enter) on the finish screen. */
  onStart(): void;
  /** "Resume" on the pause menu, or the click-to-continue prompt. */
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartLevel(): void;
  onQuitToMenu(): void;
  /** Called immediately whenever any setting changes. The game persists and applies it. */
  onSettingsChange(settings: Settings): void;
  /** Optional UI sound hook. */
  onUiSound?(kind: 'click' | 'hover'): void;
}

// ---------------------------------------------------------------------------
// Tuning knobs
// ---------------------------------------------------------------------------

/** A second click on the same start/resume/restart/quit button within this window is ignored (ms). */
const DOUBLE_CLICK_GUARD_MS = 350;
/** Duration of the finish-time count-up (ms). Skipped with prefers-reduced-motion. */
const COUNT_UP_MS = 750;
/**
 * The finish screen ignores its R / Enter restart keys for this long after it appears
 * (ms), so a key pressed while crossing the gate cannot skip straight past the result.
 */
const FINISH_KEY_DELAY_MS = 400;
/** Minimum gap between hover sounds so sweeping across a list doesn't machine-gun (ms). */
const HOVER_SOUND_GAP_MS = 45;

// ---------------------------------------------------------------------------
// Types and small helpers
// ---------------------------------------------------------------------------

type ScreenId = 'main' | 'pause' | 'controls' | 'settings' | 'finish' | 'resume';
type ParentScreen = 'main' | 'pause';
type RangeSetting = 'sensitivity' | 'fov' | 'volume';
type BoolSetting = 'invertY' | 'bloom' | 'showHints' | 'fullscreen';

const SCREEN_IDS: readonly ScreenId[] = ['main', 'pause', 'controls', 'settings', 'finish', 'resume'];
const RANGE_SETTINGS: readonly RangeSetting[] = ['sensitivity', 'fov', 'volume'];
const BOOL_SETTINGS: readonly BoolSetting[] = ['invertY', 'bloom', 'showHints', 'fullscreen'];
const CAMERA_MOTIONS: readonly CameraMotion[] = ['full', 'reduced'];
const QUALITIES: readonly GraphicsQuality[] = ['low', 'medium', 'high'];
/** Actions that hand control back to the game; guarded against double clicks. */
const TERMINAL_ACTIONS: ReadonlySet<string> = new Set(['start', 'resume', 'restart-checkpoint', 'restart-level', 'quit']);

function isOneOf<T extends string>(list: readonly T[], value: string | undefined): value is T {
  return value !== undefined && (list as readonly string[]).includes(value);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function query<T extends HTMLElement = HTMLElement>(parent: ParentNode, selector: string): T {
  const found = parent.querySelector<T>(selector);
  if (!found) throw new Error(`Menu: missing element ${selector}`);
  return found;
}

function queryAll<T extends HTMLElement = HTMLElement>(parent: ParentNode, selector: string): T[] {
  const found = Array.from(parent.querySelectorAll<T>(selector));
  if (found.length === 0) throw new Error(`Menu: missing element ${selector}`);
  return found;
}

/** Keycap markup for the static screens (HUD hints build the same element in code). */
function key(label: string, modifier = ''): string {
  return `<kbd class="rf-key${modifier ? ` ${modifier}` : ''}">${label}</kbd>`;
}

// ---------------------------------------------------------------------------
// Static markup. Only constant strings go through innerHTML; everything dynamic
// (times, splits, settings values) is written with textContent / DOM methods.
// ---------------------------------------------------------------------------

const STREAK = '<span class="rf-streak" aria-hidden="true"></span>';
const BACK_BUTTON = `<div class="rf-foot"><button type="button" class="rf-btn rf-btn--back" data-action="back" aria-keyshortcuts="Escape">Back<span class="rf-btn__key" aria-hidden="true">${key('Esc')}</span></button></div>`;

/*
 * Settings rows. The same builders serve the Settings screen and the main menu's
 * quick settings: a setting may have several controls (data-setting) and readouts
 * (data-value-for); Menu keeps all of them in sync from its single settings copy.
 */

function rangeField(setting: RangeSetting, label: string, min: number, max: number, step: number): string {
  // The readout is aria-hidden: the slider announces the same value via aria-valuetext.
  return `
    <label class="rf-field rf-field--range">
      <span class="rf-field__label">${label}</span>
      <span class="rf-field__value" data-value-for="${setting}" aria-hidden="true"></span>
      <input class="rf-range" type="range" min="${min}" max="${max}" step="${step}" data-setting="${setting}" />
    </label>`;
}

function switchField(setting: BoolSetting, label: string, note = ''): string {
  const text = note
    ? `<span class="rf-field__text"><span class="rf-field__label">${label}</span><span class="rf-field__note">${note}</span></span>`
    : `<span class="rf-field__label">${label}</span>`;
  return `
    <button type="button" class="rf-field rf-field--switch" role="switch" aria-checked="false" data-action="toggle" data-setting="${setting}">
      ${text}<span class="rf-switch" aria-hidden="true"></span>
    </button>`;
}

function choiceField(setting: 'cameraMotion' | 'quality', label: string, options: readonly [string, string][]): string {
  const buttons = options
    .map(
      ([value, text]) =>
        `<button type="button" class="rf-seg__btn" aria-pressed="false" data-action="choose" data-setting="${setting}" data-value="${value}">${text}</button>`,
    )
    .join('');
  return `
    <div class="rf-field rf-field--choice" role="group" aria-label="${label}">
      <span class="rf-field__label">${label}</span>
      <span class="rf-seg">${buttons}</span>
    </div>`;
}

const SENSITIVITY_FIELD = rangeField('sensitivity', 'Mouse sensitivity', 0.1, 3, 0.05);
const CAMERA_MOTION_FIELD = choiceField('cameraMotion', 'Camera motion', [
  ['full', 'Full'],
  ['reduced', 'Reduced'],
]);

const MAIN_HTML = `
<section class="rf-screen rf-sheet rf-sheet--main" data-screen-id="main" aria-label="Main menu">
  <header class="rf-brand">
    <h1 class="rf-title"><span class="rf-title__line">ROOFTOP</span> <span class="rf-title__line rf-title__line--accent">FLOW${STREAK}</span></h1>
    <p class="rf-subtitle">MERIDIAN HEIGHTS</p>
    <p class="rf-tagline">Six sections. One clean line across the rooftops.</p>
  </header>
  <nav class="rf-nav" aria-label="Main menu">
    <button type="button" class="rf-btn rf-btn--primary" data-action="start" style="--i:0">Start Game</button>
    <button type="button" class="rf-btn" data-action="controls" style="--i:1">Controls</button>
    <button type="button" class="rf-btn" data-action="settings" style="--i:2">Settings</button>
  </nav>
  <div class="rf-quick" role="group" aria-label="Quick settings">
    <p class="rf-quick__title" aria-hidden="true">Quick settings</p>
    ${SENSITIVITY_FIELD}
    ${CAMERA_MOTION_FIELD}
  </div>
  <footer class="rf-best" data-ref="best"></footer>
</section>`;

const PAUSE_NOTE = 'Click <b>Resume</b> to recapture the mouse.';
const GRAPHICS_LOST_NOTE = 'Graphics reset: waiting for the GPU. Reload the page if this lasts.';

const PAUSE_HTML = `
<section class="rf-screen rf-sheet" data-screen-id="pause" aria-label="Paused">
  <header class="rf-brand">
    <p class="rf-eyebrow">MERIDIAN HEIGHTS</p>
    <h2 class="rf-title rf-title--pause"><span class="rf-title__line rf-title__line--accent">PAUSED${STREAK}</span></h2>
  </header>
  <nav class="rf-nav" aria-label="Pause menu">
    <button type="button" class="rf-btn rf-btn--primary" data-action="resume" style="--i:0">Resume</button>
    <button type="button" class="rf-btn" data-action="restart-checkpoint" style="--i:1">Restart from checkpoint</button>
    <button type="button" class="rf-btn" data-action="restart-level" style="--i:2">Restart level</button>
    <div class="rf-nav__rule" aria-hidden="true"></div>
    <button type="button" class="rf-btn" data-action="controls" style="--i:3">Controls</button>
    <button type="button" class="rf-btn" data-action="settings" style="--i:4">Settings</button>
    <div class="rf-nav__rule" aria-hidden="true"></div>
    <button type="button" class="rf-btn rf-btn--quiet" data-action="quit" style="--i:5">Quit to menu</button>
  </nav>
  <p class="rf-footnote" data-ref="pause-note" aria-live="polite">${PAUSE_NOTE}</p>
</section>`;

const CONTROLS_HTML = `
<section class="rf-screen rf-sheet rf-sheet--wide" data-screen-id="controls" aria-label="Controls">
  <header class="rf-head">
    <p class="rf-eyebrow">HOW TO RUN</p>
    <h2 class="rf-heading">CONTROLS${STREAK}</h2>
  </header>
  <div class="rf-scroll">
    <dl class="rf-keys">
      <div class="rf-keys__row"><dt>${key('W')}${key('A')}${key('S')}${key('D')}</dt><dd>Move <span class="rf-keys__aside">or arrow keys</span></dd></div>
      <div class="rf-keys__row"><dt>${key('Mouse')}</dt><dd>Look</dd></div>
      <div class="rf-keys__row"><dt>${key('Shift')}</dt><dd>Sprint</dd></div>
      <div class="rf-keys__row"><dt>${key('Space', 'rf-key--space')}</dt><dd>Jump <span class="rf-keys__aside">hold for height &middot; off walls</span></dd></div>
      <div class="rf-keys__row"><dt>${key('C')}<span class="rf-keys__or">/</span>${key('Ctrl')}</dt><dd>Slide <span class="rf-keys__aside">crouch when slow</span></dd></div>
      <div class="rf-keys__row"><dt>${key('E')}</dt><dd>Vault / climb</dd></div>
      <div class="rf-keys__row"><dt>${key('R')}</dt><dd>Restart from checkpoint</dd></div>
      <div class="rf-keys__row"><dt>${key('Esc')}</dt><dd>Pause</dd></div>
    </dl>
    <p class="rf-note">Slide with ${key('C')} &mdash; it avoids browser ${key('Ctrl')} shortcuts such as Ctrl+W.</p>
    <h3 class="rf-subheading">Parkour tips</h3>
    <ul class="rf-tips">
      <li><b>Sprint before gaps.</b> Speed carries you further.</li>
      <li><b>Hold ${key('W')} into a ledge</b> to climb it.</li>
      <li><b>Wall-run:</b> jump alongside a red wall and keep holding ${key('W')}.</li>
      <li><b>Slide under red ducts</b> to keep your momentum.</li>
      <li><b>Zipline:</b> jump into the red cable or press ${key('E')} under it. <span class="rf-nowrap">${key('Space', 'rf-key--space')} lets go.</span></li>
    </ul>
  </div>
  ${BACK_BUTTON}
</section>`;

const SETTINGS_HTML = `
<section class="rf-screen rf-sheet rf-sheet--wide" data-screen-id="settings" aria-label="Settings">
  <header class="rf-head">
    <p class="rf-eyebrow">OPTIONS</p>
    <h2 class="rf-heading">SETTINGS${STREAK}</h2>
  </header>
  <div class="rf-scroll rf-fields">
    ${SENSITIVITY_FIELD}
    ${switchField('invertY', 'Invert Y')}
    ${rangeField('fov', 'Field of view', 70, 100, 1)}
    ${CAMERA_MOTION_FIELD}
    ${rangeField('volume', 'Volume', 0, 100, 1)}
    ${choiceField('quality', 'Graphics quality', [
      ['low', 'Low'],
      ['medium', 'Medium'],
      ['high', 'High'],
    ])}
    ${switchField('bloom', 'Bloom', 'Subtle glow on the sun; costs performance')}
    ${switchField('showHints', 'Show hints')}
    ${switchField('fullscreen', 'Fullscreen + key lock', 'Locks Ctrl shortcuts in Chrome/Edge')}
  </div>
  ${BACK_BUTTON}
</section>`;

const FINISH_HTML = `
<section class="rf-screen rf-screen--finish" data-screen-id="finish" aria-label="Level complete">
  <div class="rf-card">
    <header class="rf-card__head">
      <p class="rf-eyebrow">MERIDIAN HEIGHTS</p>
      <h2 class="rf-heading rf-heading--xl">LEVEL COMPLETE${STREAK}</h2>
    </header>
    <div class="rf-finish">
      <div class="rf-finish__result">
        <p class="rf-finish__label">FINAL TIME</p>
        <div class="rf-finish__time" data-ref="time">00:00.00</div>
        <div class="rf-finish__badge-slot" data-ref="badge-slot"><span class="rf-badge" data-ref="new-best"><span>NEW BEST</span></span></div>
        <dl class="rf-stats">
          <div class="rf-stats__row">
            <dt>Previous best</dt>
            <dd><span data-ref="prev-best"></span><span class="rf-delta" data-ref="prev-delta"></span></dd>
          </div>
          <div class="rf-stats__row">
            <dt>Respawns</dt>
            <dd><span data-ref="respawns"></span><span class="rf-tag" data-ref="clean">CLEAN RUN</span></dd>
          </div>
        </dl>
      </div>
      <div class="rf-finish__splits">
        <h3 class="rf-subheading">Splits</h3>
        <table class="rf-splits">
          <thead><tr><th scope="col">Checkpoint</th><th scope="col">Time</th><th scope="col">vs best</th></tr></thead>
          <tbody data-ref="splits"></tbody>
        </table>
      </div>
    </div>
    <div class="rf-card__actions">
      <button type="button" class="rf-btn rf-btn--primary" data-action="start" data-ref="restart" aria-keyshortcuts="R">Restart<span class="rf-btn__key" aria-hidden="true">${key('R')}</span></button>
      <button type="button" class="rf-btn" data-action="quit">Main Menu</button>
    </div>
  </div>
</section>`;

const RESUME_HTML = `
<button type="button" class="rf-screen rf-resume" data-screen-id="resume" data-action="resume">
  <span class="rf-resume__chip">
    <span class="rf-resume__mouse" aria-hidden="true"></span>
    <span class="rf-resume__label">CLICK TO CONTINUE</span>
    <span class="rf-resume__alt">${key('Esc')}Menu</span>
  </span>
</button>`;

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

export class Menu {
  private _visible = false;
  private readonly callbacks: MenuCallbacks;
  /** The menu's own copy of the settings; a fresh copy is emitted on every change. */
  private settings: Settings;
  private readonly menuEl: HTMLDivElement;
  private readonly screens: Record<ScreenId, HTMLElement>;
  private current: ScreenId | null = null;
  /** Screen that opened Controls/Settings, and the button to refocus on Back. */
  private subParent: ParentScreen = 'main';
  private subOpener: HTMLElement | null = null;
  private lastAction: { button: HTMLElement; at: number } | null = null;
  private lastHoverAt = -Infinity;
  private countUpRaf = 0;
  /** performance.now() when the finish screen last appeared (gates its restart keys). */
  private finishShownAt = 0;

  private readonly bestEl: HTMLElement;
  /** Every slider / readout per setting: Settings screen plus the main menu's quick settings. */
  private readonly rangeInputs: Record<RangeSetting, HTMLInputElement[]>;
  private readonly rangeValues: Record<RangeSetting, HTMLElement[]>;
  private readonly switches: Record<BoolSetting, HTMLButtonElement>;
  private readonly segments: HTMLButtonElement[];
  private readonly finishTimeEl: HTMLElement;
  private readonly badgeSlotEl: HTMLElement;
  private readonly newBestEl: HTMLElement;
  private readonly prevBestEl: HTMLElement;
  private readonly prevDeltaEl: HTMLElement;
  private readonly respawnsEl: HTMLElement;
  private readonly cleanEl: HTMLElement;
  private readonly splitsBody: HTMLElement;
  private readonly finishRestartButton: HTMLButtonElement;
  private readonly pauseNoteEl: HTMLElement;

  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.settings = { ...settings };
    this.callbacks = callbacks;

    const menu = document.createElement('div');
    menu.className = 'rf-menu';
    menu.innerHTML =
      '<div class="rf-veil"></div>' + MAIN_HTML + PAUSE_HTML + CONTROLS_HTML + SETTINGS_HTML + FINISH_HTML + RESUME_HTML;
    this.menuEl = menu;

    const screen = (id: ScreenId): HTMLElement => query(menu, `[data-screen-id="${id}"]`);
    this.screens = {
      main: screen('main'),
      pause: screen('pause'),
      controls: screen('controls'),
      settings: screen('settings'),
      finish: screen('finish'),
      resume: screen('resume'),
    };

    this.bestEl = query(menu, '[data-ref="best"]');
    const range = (s: RangeSetting): HTMLInputElement[] => queryAll<HTMLInputElement>(menu, `input[data-setting="${s}"]`);
    const rangeValue = (s: RangeSetting): HTMLElement[] => queryAll(menu, `[data-value-for="${s}"]`);
    this.rangeInputs = { sensitivity: range('sensitivity'), fov: range('fov'), volume: range('volume') };
    this.rangeValues = { sensitivity: rangeValue('sensitivity'), fov: rangeValue('fov'), volume: rangeValue('volume') };
    const toggle = (s: BoolSetting): HTMLButtonElement => query<HTMLButtonElement>(menu, `button[data-action="toggle"][data-setting="${s}"]`);
    this.switches = {
      invertY: toggle('invertY'),
      bloom: toggle('bloom'),
      showHints: toggle('showHints'),
      fullscreen: toggle('fullscreen'),
    };
    this.segments = Array.from(menu.querySelectorAll<HTMLButtonElement>('button[data-action="choose"]'));

    this.finishTimeEl = query(menu, '[data-ref="time"]');
    this.badgeSlotEl = query(menu, '[data-ref="badge-slot"]');
    this.newBestEl = query(menu, '[data-ref="new-best"]');
    this.prevBestEl = query(menu, '[data-ref="prev-best"]');
    this.prevDeltaEl = query(menu, '[data-ref="prev-delta"]');
    this.respawnsEl = query(menu, '[data-ref="respawns"]');
    this.cleanEl = query(menu, '[data-ref="clean"]');
    this.splitsBody = query(menu, '[data-ref="splits"]');
    this.finishRestartButton = query<HTMLButtonElement>(menu, '[data-ref="restart"]');
    this.pauseNoteEl = query(menu, '[data-ref="pause-note"]');

    menu.addEventListener('click', this.onClick);
    menu.addEventListener('input', this.onInput);
    menu.addEventListener('change', this.onChange);
    for (const button of menu.querySelectorAll<HTMLButtonElement>('button')) {
      // The full-screen resume prompt is not a "button" visually; no hover tick for it.
      if (!button.classList.contains('rf-resume')) button.addEventListener('pointerenter', this.onButtonEnter);
    }
    // Capture phase so Escape in a sub-panel is consumed before the game sees it.
    window.addEventListener('keydown', this.onKeyDown, true);

    this.syncSettingsUI();
    this.renderBest(null);
    this.applyClosed();
    root.appendChild(menu);
  }

  /** Main menu (title, Start Game, Controls, Settings, quick settings, best time). */
  showMain(bestTime: number | null): void {
    this.renderBest(bestTime);
    this.show('main');
  }

  /** Pause menu: Resume, Restart checkpoint, Restart level, Controls, Settings, Quit to menu. */
  showPause(): void {
    this.show('pause');
  }

  /** Pause-screen note while the GPU context is lost (Resume waits until it is restored). */
  setGraphicsLost(lost: boolean): void {
    this.pauseNoteEl.innerHTML = lost ? GRAPHICS_LOST_NOTE : PAUSE_NOTE;
  }

  /** "LEVEL COMPLETE" screen with time, best time, splits and Restart (also R / Enter). */
  showFinish(data: FinishData): void {
    this.renderFinish(data);
    this.show('finish');
    this.finishShownAt = performance.now();
    this.startCountUp(data.time);
    if (data.isNewBest && !prefersReducedMotion()) {
      this.newBestEl.animate(
        [
          { opacity: 0, transform: 'skewX(-12deg) scale(0.6)' },
          { opacity: 1, transform: 'skewX(-12deg) scale(1.08)', offset: 0.7 },
          { opacity: 1, transform: 'skewX(-12deg) scale(1)' },
        ],
        { duration: 380, delay: COUNT_UP_MS - 120, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' },
      );
    }
  }

  /** "Click to continue" overlay used when pointer lock must be re-acquired; Esc opens the pause menu. */
  showResumePrompt(): void {
    this.show('resume');
  }

  /** Removes every menu screen and the dimming so gameplay is unobstructed. */
  hide(): void {
    this.stopCountUp();
    // A focused menu button would otherwise swallow Space/Enter during gameplay.
    this.blurInside();
    this.applyClosed();
  }

  get visible(): boolean {
    return this._visible;
  }

  /**
   * Replaces the menu's settings copy when the game changes a setting itself
   * (e.g. the debug API's setQuality). Does not call onSettingsChange.
   */
  setSettings(settings: Settings): void {
    this.settings = { ...settings };
    this.syncSettingsUI();
  }

  /** Removes listeners and DOM. */
  dispose(): void {
    this.stopCountUp();
    window.removeEventListener('keydown', this.onKeyDown, true);
    this.menuEl.remove();
    this._visible = false;
  }

  // -------------------------------------------------------------------------
  // Screen state
  // -------------------------------------------------------------------------

  private show(id: ScreenId): void {
    if (id !== 'finish') this.stopCountUp();
    // Focus must not linger on a control of a screen that is about to go inert;
    // not every browser moves it away by itself.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && this.menuEl.contains(focused) && !this.screens[id].contains(focused)) {
      focused.blur();
    }
    this.current = id;
    this._visible = true;
    this.lastAction = null; // a new screen context: allow its buttons immediately
    for (const screenId of SCREEN_IDS) {
      const node = this.screens[screenId];
      const active = screenId === id;
      node.classList.toggle('rf-is-active', active);
      // inert keeps hidden screens out of the tab order and away from clicks.
      node.inert = !active;
    }
    const sub = id === 'controls' || id === 'settings';
    const context: ScreenId = sub ? this.subParent : id;
    const veil = context === 'pause' ? 'pause' : context === 'finish' ? 'finish' : context === 'resume' ? 'resume' : 'none';
    const m = this.menuEl;
    m.classList.add('rf-is-open');
    m.dataset.screen = id;
    m.dataset.veil = veil;
    // HUD visibility hint for the CSS (:has()): hidden behind the main menu and the
    // finish screen; while paused only the timer / checkpoint plate stays visible.
    m.dataset.hud = context === 'main' || context === 'finish' ? 'off' : context === 'pause' ? 'pause' : 'on';
  }

  private applyClosed(): void {
    for (const screenId of SCREEN_IDS) {
      const node = this.screens[screenId];
      node.classList.remove('rf-is-active');
      node.inert = true;
    }
    const m = this.menuEl;
    m.classList.remove('rf-is-open');
    m.dataset.screen = 'none';
    m.dataset.veil = 'none';
    m.dataset.hud = 'on';
    this.current = null;
    this.subOpener = null;
    this._visible = false;
  }

  /**
   * Opens Controls/Settings. Focus only follows keyboard navigation (show() drops it
   * otherwise): after a mouse click, an invisible focus on "Back" or a slider would
   * let a stray Space/arrow key close the panel or change a setting unnoticed.
   */
  private openSub(id: 'controls' | 'settings', opener: HTMLElement, viaKeyboard: boolean): void {
    if (this.current === 'main' || this.current === 'pause') this.subParent = this.current;
    this.subOpener = opener;
    this.show(id);
    const screen = this.screens[id];
    const scroller = screen.querySelector('.rf-scroll');
    if (scroller) scroller.scrollTop = 0;
    if (viaKeyboard) screen.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
  }

  private closeSub(viaKeyboard: boolean): void {
    const opener = this.subOpener;
    this.subOpener = null;
    this.show(this.subParent);
    if (viaKeyboard && opener?.isConnected) opener.focus({ preventScroll: true });
  }

  /** Drops focus from a menu control (it may sit on a screen that was just hidden). */
  private blurInside(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.menuEl.contains(active)) active.blur();
  }

  // -------------------------------------------------------------------------
  // Events
  // -------------------------------------------------------------------------

  private readonly onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest<HTMLButtonElement>('button[data-action]');
    const current = this.current;
    if (!button || current === null || !this.screens[current].contains(button)) return;
    const action = button.dataset.action ?? '';

    if (TERMINAL_ACTIONS.has(action)) {
      const now = performance.now();
      const last = this.lastAction;
      if (last && last.button === button && now - last.at < DOUBLE_CLICK_GUARD_MS) return;
      this.lastAction = { button, at: now };
    }

    // Callbacks run synchronously right here: the core needs this user gesture.
    const cb = this.callbacks;
    // Enter/Space on a focused button produce a click with detail 0; mouse clicks count >= 1.
    const viaKeyboard = event.detail === 0;
    switch (action) {
      case 'start':
        cb.onStart();
        break;
      case 'resume':
        cb.onResume();
        break;
      case 'restart-checkpoint':
        cb.onRestartCheckpoint();
        break;
      case 'restart-level':
        cb.onRestartLevel();
        break;
      case 'quit':
        cb.onQuitToMenu();
        break;
      case 'controls':
      case 'settings':
        this.openSub(action, button, viaKeyboard);
        break;
      case 'back':
        this.closeSub(viaKeyboard);
        break;
      case 'toggle':
        this.toggleSetting(button.dataset.setting);
        break;
      case 'choose':
        this.chooseSetting(button.dataset.setting, button.dataset.value);
        break;
      default:
        return;
    }
    this.sound('click');
  };

  private readonly onButtonEnter = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    const now = performance.now();
    if (now - this.lastHoverAt < HOVER_SOUND_GAP_MS) return;
    this.lastHoverAt = now;
    this.sound('hover');
  };

  /** Range inputs fire 'input' continuously while dragging: apply live. */
  private readonly onInput = (event: Event): void => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'range') return;
    const raw = Number(input.value);
    if (!Number.isFinite(raw)) return;
    const s = this.settings;
    switch (input.dataset.setting) {
      case 'sensitivity': {
        const v = Math.round(clamp(raw, 0.1, 3) * 100) / 100;
        if (v === s.sensitivity) return;
        s.sensitivity = v;
        break;
      }
      case 'fov': {
        const v = clamp(Math.round(raw), 70, 100);
        if (v === s.fov) return;
        s.fov = v;
        break;
      }
      case 'volume': {
        const v = clamp(Math.round(raw), 0, 100) / 100;
        if (v === s.volume) return;
        s.volume = v;
        break;
      }
      default:
        return;
    }
    this.syncRanges();
    this.emitSettings();
  };

  /** 'change' fires once a slider is released (or per keyboard step): one tick of feedback. */
  private readonly onChange = (event: Event): void => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'range') this.sound('click');
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this._visible) return;
    if (event.key === 'Escape' || event.key === 'Esc') {
      this.stepBack(event);
      return;
    }
    if (this.current === 'finish' && this.restartFromFinish(event)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') this.moveFocus(event);
  };

  /**
   * Escape steps back one level: out of Controls/Settings, or from the click-to-continue
   * prompt to the pause menu, so Resume, Settings and Quit stay reachable even when the
   * browser keeps refusing pointer lock. It never resumes the game: re-acquiring
   * pointer lock requires a click.
   */
  private stepBack(event: KeyboardEvent): void {
    const current = this.current;
    if (current !== 'controls' && current !== 'settings' && current !== 'resume') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (current === 'resume') this.show('pause');
    else this.closeSub(true);
  }

  /**
   * R or Enter on the finish screen restarts the level. The Restart button is clicked
   * programmatically, so the same callback, double-activation guard and click sound
   * apply, still inside this keydown's user activation (pointer lock needs it).
   * Enter on another focused button (Main Menu) keeps its usual meaning, browser
   * shortcuts such as Ctrl+R pass through, and the keys do nothing until the screen
   * has been up for FINISH_KEY_DELAY_MS. Returns true when the key was consumed.
   */
  private restartFromFinish(event: KeyboardEvent): boolean {
    const isR = event.code === 'KeyR';
    if ((!isR && event.key !== 'Enter') || event.ctrlKey || event.metaKey || event.altKey) return false;
    const focused = document.activeElement;
    if (!isR && focused instanceof HTMLButtonElement && this.screens.finish.contains(focused)) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat && performance.now() - this.finishShownAt >= FINISH_KEY_DELAY_MS) {
      this.finishRestartButton.click();
    }
    return true;
  }

  /**
   * Up/Down arrows walk the buttons and sliders of the current screen. On a slider
   * they move on as well (preventDefault cancels the value step), so the walk can
   * never get stuck there; Left/Right still adjust the slider's value.
   */
  private moveFocus(event: KeyboardEvent): void {
    const current = this.current;
    if (current === null || current === 'resume') return;
    const items = Array.from(this.screens[current].querySelectorAll<HTMLElement>('button, input'));
    if (items.length === 0) return;
    const active = document.activeElement;
    const index = active instanceof HTMLElement ? items.indexOf(active) : -1;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length;
    event.preventDefault();
    items[next]?.focus();
  }

  private sound(kind: 'click' | 'hover'): void {
    this.callbacks.onUiSound?.(kind);
  }

  // -------------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------------

  private toggleSetting(setting: string | undefined): void {
    if (!isOneOf(BOOL_SETTINGS, setting)) return;
    this.settings[setting] = !this.settings[setting];
    this.syncSwitches();
    this.emitSettings();
  }

  private chooseSetting(setting: string | undefined, value: string | undefined): void {
    const s = this.settings;
    if (setting === 'cameraMotion' && isOneOf(CAMERA_MOTIONS, value)) {
      if (s.cameraMotion === value) return;
      s.cameraMotion = value;
    } else if (setting === 'quality' && isOneOf(QUALITIES, value)) {
      if (s.quality === value) return;
      s.quality = value;
    } else {
      return;
    }
    this.syncSegments();
    this.emitSettings();
  }

  private emitSettings(): void {
    this.callbacks.onSettingsChange({ ...this.settings });
  }

  private syncSettingsUI(): void {
    this.syncRanges();
    this.syncSwitches();
    this.syncSegments();
  }

  /** Writes the settings into every slider and readout (Settings screen and quick settings alike). */
  private syncRanges(): void {
    const s = this.settings;
    const fov = Math.round(s.fov);
    const volume = Math.round(s.volume * 100);
    const values: Record<RangeSetting, number> = { sensitivity: s.sensitivity, fov, volume };
    /** [readout text, spoken aria-valuetext] */
    const texts: Record<RangeSetting, readonly [string, string]> = {
      sensitivity: [s.sensitivity.toFixed(2), s.sensitivity.toFixed(2)],
      fov: [`${fov}°`, `${fov} degrees`],
      volume: [`${volume}%`, `${volume} percent`],
    };
    for (const setting of RANGE_SETTINGS) {
      const [shown, spoken] = texts[setting];
      for (const input of this.rangeInputs[setting]) {
        const min = Number(input.min);
        const max = Number(input.max);
        const value = clamp(values[setting], min, max);
        // Don't rewrite the value under an active drag unless it really differs.
        if (Math.abs(Number(input.value) - value) > 1e-6) input.value = String(value);
        input.style.setProperty('--rf-fill', `${((value - min) / (max - min)) * 100}%`);
        input.setAttribute('aria-valuetext', spoken);
      }
      for (const readout of this.rangeValues[setting]) readout.textContent = shown;
    }
  }

  private syncSwitches(): void {
    for (const setting of BOOL_SETTINGS) {
      this.switches[setting].setAttribute('aria-checked', String(this.settings[setting]));
    }
  }

  private syncSegments(): void {
    for (const button of this.segments) {
      const setting = button.dataset.setting;
      const selected =
        (setting === 'cameraMotion' && button.dataset.value === this.settings.cameraMotion) ||
        (setting === 'quality' && button.dataset.value === this.settings.quality);
      button.setAttribute('aria-pressed', String(selected));
    }
  }

  // -------------------------------------------------------------------------
  // Content
  // -------------------------------------------------------------------------

  private renderBest(bestTime: number | null): void {
    const label = document.createElement('span');
    label.className = 'rf-best__label';
    if (bestTime !== null && Number.isFinite(bestTime) && bestTime > 0) {
      label.textContent = 'BEST';
      const time = document.createElement('span');
      time.className = 'rf-best__time';
      time.textContent = formatRunTime(bestTime);
      this.bestEl.replaceChildren(label, ' ', time);
    } else {
      label.textContent = 'NO RECORD YET';
      label.classList.add('rf-best__label--empty');
      this.bestEl.replaceChildren(label);
    }
  }

  private renderFinish(data: FinishData): void {
    this.badgeSlotEl.hidden = !data.isNewBest;

    // Deltas come from the displayed (truncated) times so they always add up on screen.
    const prev = data.previousBest;
    const hasPrev = prev !== null && Number.isFinite(prev) && prev > 0;
    const finishDelta = hasPrev && Number.isFinite(data.time) ? displayedDelta(data.time, prev) : null;
    this.prevBestEl.textContent = hasPrev ? formatRunTime(prev) : 'NONE YET';
    this.prevBestEl.classList.toggle('rf-muted', !hasPrev);
    setDelta(this.prevDeltaEl, finishDelta);

    const respawns = Number.isFinite(data.respawns) ? Math.max(0, Math.floor(data.respawns)) : 0;
    this.respawnsEl.textContent = String(respawns);
    this.cleanEl.hidden = respawns > 0;

    const rows: HTMLTableRowElement[] = [];
    data.splits.forEach((split, i) => {
      const best = data.bestSplits?.[i];
      const valid = Number.isFinite(split) && typeof best === 'number' && Number.isFinite(best);
      rows.push(splitRow(`CP ${i + 1}`, split, valid ? displayedDelta(split, best) : null, false));
    });
    rows.push(splitRow('FINISH', data.time, finishDelta, true));
    this.splitsBody.replaceChildren(...rows);
  }

  /** Counts the big finish time up from zero (a short "tally"), or sets it directly. */
  private startCountUp(target: number): void {
    this.stopCountUp();
    if (prefersReducedMotion() || !(target > 0)) {
      this.finishTimeEl.textContent = formatRunTime(target);
      return;
    }
    this.finishTimeEl.textContent = formatRunTime(0);
    const start = performance.now();
    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / COUNT_UP_MS);
      const eased = 1 - (1 - t) ** 3;
      this.finishTimeEl.textContent = formatRunTime(target * eased);
      this.countUpRaf = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    this.countUpRaf = requestAnimationFrame(tick);
  }

  private stopCountUp(): void {
    if (this.countUpRaf !== 0) cancelAnimationFrame(this.countUpRaf);
    this.countUpRaf = 0;
  }
}

/** Writes a signed, coloured delta into el (or hides it when there is nothing to compare). */
function setDelta(el: HTMLElement, delta: number | null): void {
  if (delta === null || !Number.isFinite(delta)) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.hidden = false;
  el.textContent = formatDelta(delta);
  el.className = `rf-delta rf-delta--${deltaTone(delta)}`;
}

function splitRow(label: string, time: number, delta: number | null, total: boolean): HTMLTableRowElement {
  const row = document.createElement('tr');
  if (total) row.className = 'rf-splits__total';
  const name = document.createElement('th');
  name.scope = 'row';
  name.textContent = label;
  const value = document.createElement('td');
  value.textContent = formatRunTime(time);
  const diff = document.createElement('td');
  if (delta === null || !Number.isFinite(delta)) {
    diff.textContent = '—';
    diff.className = 'rf-muted';
  } else {
    const chip = document.createElement('span');
    setDelta(chip, delta);
    diff.append(chip);
  }
  row.append(name, value, diff);
  return row;
}
