/**
 * REDLINE menus: main menu (over the live camera flyby), pause menu, finish screen,
 * the Controls dialog and the shared settings controls.
 *
 * - Plain DOM styled by src/styles/main.css (`.rl-menu`, `.rl-screen*`, `.rl-panel`, `.rl-btn*` ...).
 * - Button callbacks run synchronously inside the click event, so the game can request
 *   pointer lock from them (it needs the user gesture).
 * - One settings block is built once and moved between the main and pause panels, so both
 *   menus always show the same live values. Every change calls `onSettingsChange` at once.
 * - Optional UI sounds: dispatches `CustomEvent('ui-sound', { detail: 'hover' | 'click' })` on window.
 */

import { DEFAULT_SETTINGS } from '../game/types';
import type { CameraMotion, FinishResult, GraphicsQuality, Settings } from '../game/types';
import {
  createKeycaps,
  formatCentiseconds,
  formatClock,
  formatTime,
  pad2,
  toCentiseconds,
  uiRef,
  uiText,
} from './HUD';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuitToMenu(): void;
  onSettingsChange(settings: Settings): void;
}

export type MenuScreen = 'main' | 'pause' | 'finish';
/** `detail` of the `CustomEvent('ui-sound')` dispatched on window by menu interactions. */
export type UiSoundKind = 'hover' | 'click';

const SCREENS: readonly MenuScreen[] = ['main', 'pause', 'finish'];

/** Duration of the fade-out when the menu hides (matches --rl-base in main.css). */
const LEAVE_MS = 200;
/** Keyboard activation of the finish screen's buttons is ignored for this long after it opens. */
const FINISH_KEYBOARD_ARM_MS = 500;

const SENSITIVITY_RANGE = { min: 0.1, max: 3, step: 0.05 } as const;
const FOV_RANGE = { min: 70, max: 100, step: 1 } as const;
const VOLUME_RANGE = { min: 0, max: 100, step: 1 } as const;

/** Elements that play a hover sound when the pointer enters them. */
const HOVER_SOUND_TARGETS = 'button, summary, .rl-seg__opt, .rl-switch';
/** Elements that play a hover sound when reached by keyboard focus. */
const FOCUS_SOUND_TARGETS = 'button, summary';

interface ControlRow {
  readonly keys: readonly string[];
  readonly action: string;
  readonly note?: string;
}

const CONTROL_ROWS: readonly ControlRow[] = [
  { keys: ['W', 'A', 'S', 'D'], action: 'Move' },
  { keys: ['Mouse'], action: 'Look around' },
  { keys: ['Shift'], action: 'Sprint' },
  { keys: ['Space'], action: 'Jump', note: 'hold for higher' },
  { keys: ['Ctrl', '/', 'C'], action: 'Slide', note: 'and crouch' },
  { keys: ['E'], action: 'Vault / climb' },
  { keys: ['R'], action: 'Restart from checkpoint' },
  { keys: ['Esc'], action: 'Pause' },
];

const ARROW_ICON =
  '<svg class="rl-btn__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
  '<path d="M1.5 8h12M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>';

const CLOSE_ICON =
  '<svg class="rl-icon-btn__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
  '<path d="M3 3l10 10M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>';

let menuInstanceCount = 0;

function menuMarkup(id: string): string {
  return `
<section class="rl-screen rl-screen--main" data-ref="screenMain" aria-labelledby="${id}-main-title" hidden>
  <div class="rl-panel" data-ref="panelMain">
    <header class="rl-brand">
      <h1 class="rl-brand__title" id="${id}-main-title">REDLINE</h1>
      <div class="rl-brand__rule" aria-hidden="true"><span class="rl-brand__rule-red"></span></div>
      <p class="rl-brand__sub">ROOFTOP PARKOUR</p>
    </header>
    <nav class="rl-actions" aria-label="Main menu">
      <button type="button" class="rl-btn rl-btn--primary" data-action="start" data-ref="startButton"><span class="rl-btn__label">Start Game</span>${ARROW_ICON}</button>
      <button type="button" class="rl-btn" data-action="controls" aria-haspopup="dialog"><span class="rl-btn__label">Controls</span>${ARROW_ICON}</button>
    </nav>
    <p class="rl-best" data-ref="mainBest" hidden><span class="rl-best__label">BEST</span> <span class="rl-best__time" data-ref="mainBestTime"></span></p>
    <div class="rl-slot" data-ref="mainSlot"></div>
    <footer class="rl-panel__foot">
      <p class="rl-hint">Click Start to capture the mouse. <kbd class="rl-key rl-key--inline">Esc</kbd> to pause.</p>
    </footer>
  </div>
</section>

<section class="rl-screen rl-screen--pause" data-ref="screenPause" aria-labelledby="${id}-pause-title" hidden>
  <div class="rl-panel" data-ref="panelPause">
    <header class="rl-brand">
      <p class="rl-brand__kicker">REDLINE</p>
      <h1 class="rl-brand__title rl-brand__title--compact" id="${id}-pause-title">PAUSED</h1>
      <div class="rl-brand__rule" aria-hidden="true"><span class="rl-brand__rule-red"></span></div>
    </header>
    <nav class="rl-actions" aria-label="Pause menu">
      <button type="button" class="rl-btn rl-btn--primary" data-action="resume" data-ref="resumeButton"><span class="rl-btn__label">Resume</span>${ARROW_ICON}</button>
      <button type="button" class="rl-btn" data-action="restart-checkpoint"><span class="rl-btn__label">Restart from checkpoint</span><kbd class="rl-key rl-btn__key" aria-hidden="true">R</kbd></button>
      <button type="button" class="rl-btn" data-action="restart-run"><span class="rl-btn__label">Restart run</span>${ARROW_ICON}</button>
      <button type="button" class="rl-btn" data-action="controls" aria-haspopup="dialog"><span class="rl-btn__label">Controls</span>${ARROW_ICON}</button>
    </nav>
    <div class="rl-slot" data-ref="pauseSlot"></div>
    <footer class="rl-panel__foot">
      <button type="button" class="rl-btn rl-btn--quiet" data-action="quit"><span class="rl-btn__label">Main menu</span>${ARROW_ICON}</button>
    </footer>
  </div>
</section>

<section class="rl-screen rl-screen--finish" data-ref="screenFinish" aria-labelledby="${id}-finish-title" hidden>
  <div class="rl-finish" data-ref="panelFinish">
    <header class="rl-brand">
      <p class="rl-brand__kicker">REDLINE</p>
      <h1 class="rl-finish__title" id="${id}-finish-title">LEVEL COMPLETE</h1>
      <div class="rl-brand__rule" aria-hidden="true"><span class="rl-brand__rule-red"></span></div>
    </header>
    <div class="rl-finish__result">
      <p class="rl-label">Time</p>
      <p class="rl-finish__time"><span data-ref="finishClock"></span><span class="rl-finish__time-frac" data-ref="finishFrac"></span></p>
      <p class="rl-finish__flags" data-ref="finishFlags">
        <span class="rl-badge" data-ref="finishBadge">NEW BEST</span>
        <span class="rl-finish__delta" data-ref="finishDelta"></span>
      </p>
    </div>
    <dl class="rl-stats">
      <div class="rl-stat"><dt>Best</dt><dd data-ref="finishBest"></dd></div>
      <div class="rl-stat"><dt>Previous best</dt><dd data-ref="finishPrevious"></dd></div>
      <div class="rl-stat"><dt>Falls</dt><dd data-ref="finishFalls"></dd></div>
    </dl>
    <div class="rl-finish__actions">
      <button type="button" class="rl-btn rl-btn--primary" data-action="restart-run" data-ref="finishRestartButton"><span class="rl-btn__label">Restart</span>${ARROW_ICON}</button>
      <button type="button" class="rl-btn" data-action="quit"><span class="rl-btn__label">Main menu</span>${ARROW_ICON}</button>
    </div>
  </div>
</section>

<div class="rl-modal" data-ref="controlsModal" role="dialog" aria-modal="true" aria-labelledby="${id}-controls-title" hidden>
  <div class="rl-modal__card">
    <header class="rl-modal__head">
      <div class="rl-modal__heading">
        <p class="rl-brand__kicker">How to run</p>
        <h2 class="rl-modal__title" id="${id}-controls-title">Controls</h2>
      </div>
      <button type="button" class="rl-icon-btn" data-action="close-controls" data-ref="controlsClose" aria-label="Close controls">${CLOSE_ICON}</button>
    </header>
    <div class="rl-modal__body">
      <table class="rl-keys">
        <caption class="rl-visually-hidden">Keyboard and mouse controls</caption>
        <tbody data-ref="controlsRows"></tbody>
      </table>
      <div class="rl-tips">
        <h3 class="rl-label">Tips</h3>
        <ol class="rl-tips__list">
          <li>Jump at a wall while sprinting to <strong>wall-run</strong>. Jump again to kick off it.</li>
          <li>Sprint into a ledge to <strong>climb</strong> onto it.</li>
          <li>Press <kbd class="rl-key rl-key--inline">Ctrl</kbd> / <kbd class="rl-key rl-key--inline">C</kbd> just before a hard landing to <strong>roll</strong>.</li>
          <li><kbd class="rl-key rl-key--inline">C</kbd> is safer than <kbd class="rl-key rl-key--inline">Ctrl</kbd> in a browser: shortcuts such as Ctrl + W close the tab.</li>
        </ol>
      </div>
    </div>
    <footer class="rl-modal__foot">
      <button type="button" class="rl-btn rl-btn--inline" data-action="close-controls"><span class="rl-btn__label">Back</span>${ARROW_ICON}</button>
    </footer>
  </div>
</div>
`;
}

function settingsMarkup(id: string): string {
  return `
<h2 class="rl-settings__title">Settings</h2>
<div class="rl-field">
  <div class="rl-field__head">
    <label class="rl-field__label" for="${id}-sensitivity">Mouse sensitivity</label>
    <output class="rl-field__value" for="${id}-sensitivity" data-ref="sensitivityValue"></output>
  </div>
  <input class="rl-range" id="${id}-sensitivity" type="range" min="${SENSITIVITY_RANGE.min}" max="${SENSITIVITY_RANGE.max}" step="${SENSITIVITY_RANGE.step}" data-ref="sensitivity">
</div>
<div class="rl-field">
  <div class="rl-field__head"><span class="rl-field__label" id="${id}-camera-label">Camera motion</span></div>
  <div class="rl-seg" role="radiogroup" aria-labelledby="${id}-camera-label">
    <label class="rl-seg__opt"><input type="radio" name="${id}-camera" value="full" data-ref="cameraFull"><span>Full</span></label>
    <label class="rl-seg__opt"><input type="radio" name="${id}-camera" value="reduced" data-ref="cameraReduced"><span>Reduced</span></label>
  </div>
</div>
<details class="rl-more" data-ref="more">
  <summary class="rl-more__summary"><span>More settings</span><span class="rl-more__icon" aria-hidden="true"></span></summary>
  <div class="rl-more__body">
    <div class="rl-field">
      <div class="rl-field__head">
        <label class="rl-field__label" for="${id}-fov">Field of view</label>
        <output class="rl-field__value" for="${id}-fov" data-ref="fovValue"></output>
      </div>
      <input class="rl-range" id="${id}-fov" type="range" min="${FOV_RANGE.min}" max="${FOV_RANGE.max}" step="${FOV_RANGE.step}" data-ref="fov">
    </div>
    <label class="rl-switch">
      <span class="rl-field__label">Invert Y axis</span>
      <input class="rl-switch__input" type="checkbox" role="switch" data-ref="invertY">
      <span class="rl-switch__track" aria-hidden="true"></span>
    </label>
    <div class="rl-field">
      <div class="rl-field__head">
        <label class="rl-field__label" for="${id}-volume">Master volume</label>
        <output class="rl-field__value" for="${id}-volume" data-ref="volumeValue"></output>
      </div>
      <input class="rl-range" id="${id}-volume" type="range" min="${VOLUME_RANGE.min}" max="${VOLUME_RANGE.max}" step="${VOLUME_RANGE.step}" data-ref="volume">
    </div>
    <div class="rl-field">
      <div class="rl-field__head"><span class="rl-field__label" id="${id}-quality-label">Graphics quality</span></div>
      <div class="rl-seg" role="radiogroup" aria-labelledby="${id}-quality-label">
        <label class="rl-seg__opt"><input type="radio" name="${id}-quality" value="high" data-ref="qualityHigh"><span>High</span></label>
        <label class="rl-seg__opt"><input type="radio" name="${id}-quality" value="performance" data-ref="qualityPerformance"><span>Performance</span></label>
      </div>
    </div>
  </div>
</details>
`;
}

export class Menu {
  private readonly el: HTMLDivElement;
  private readonly callbacks: MenuCallbacks;
  private readonly screens: Readonly<Record<MenuScreen, HTMLElement>>;
  /** Scrollable container of each screen, reset to the top when the screen opens. */
  private readonly panels: Readonly<Record<MenuScreen, HTMLElement>>;
  private readonly initialFocus: Readonly<Record<MenuScreen, HTMLButtonElement>>;

  private readonly mainBest: HTMLElement;
  private readonly mainBestText: Text;

  private readonly finishClockText: Text;
  private readonly finishFracText: Text;
  private readonly finishFlags: HTMLElement;
  private readonly finishBadge: HTMLElement;
  private readonly finishDelta: HTMLElement;
  private readonly finishDeltaText: Text;
  private readonly finishBestText: Text;
  private readonly finishPreviousText: Text;
  private readonly finishFallsText: Text;

  private readonly controlsModal: HTMLElement;
  private readonly controlsClose: HTMLButtonElement;

  // Shared settings block (moved between the main and pause panels).
  private readonly settingsEl: HTMLElement;
  private readonly mainSlot: HTMLElement;
  private readonly pauseSlot: HTMLElement;
  private readonly moreDetails: HTMLDetailsElement;
  private readonly sensitivityInput: HTMLInputElement;
  private readonly sensitivityValue: Text;
  private readonly fovInput: HTMLInputElement;
  private readonly fovValue: Text;
  private readonly volumeInput: HTMLInputElement;
  private readonly volumeValue: Text;
  private readonly invertYInput: HTMLInputElement;
  private readonly cameraInputs: Readonly<Record<CameraMotion, HTMLInputElement>>;
  private readonly qualityInputs: Readonly<Record<GraphicsQuality, HTMLInputElement>>;

  private settings: Settings;
  private screen: MenuScreen | null = null;
  /** Bumped on every show/hide; lets button handlers detect whether the game already changed the menu. */
  private stateVersion = 0;
  private lastBest: number | null = null;
  /** performance.now() when the current screen was shown. */
  private shownAt = 0;
  private leaveTimer: number | undefined;
  private controlsReturnFocus: HTMLElement | null = null;
  private lastHoverTarget: Element | null = null;
  /** True while the menu moves focus programmatically (no hover sound for that). */
  private quietFocus = false;

  constructor(root: HTMLElement, initial: Settings, callbacks: MenuCallbacks) {
    this.callbacks = callbacks;
    this.settings = sanitizeSettings(initial);
    const id = `rl-menu-${++menuInstanceCount}`;

    this.el = document.createElement('div');
    this.el.className = 'rl-menu';
    this.el.innerHTML = menuMarkup(id);
    this.el.hidden = true;
    this.el.inert = true;

    const el = this.el;
    this.screens = {
      main: uiRef(el, 'screenMain', HTMLElement),
      pause: uiRef(el, 'screenPause', HTMLElement),
      finish: uiRef(el, 'screenFinish', HTMLElement),
    };
    this.panels = {
      main: uiRef(el, 'panelMain', HTMLElement),
      pause: uiRef(el, 'panelPause', HTMLElement),
      finish: uiRef(el, 'panelFinish', HTMLElement),
    };
    this.initialFocus = {
      main: uiRef(el, 'startButton', HTMLButtonElement),
      pause: uiRef(el, 'resumeButton', HTMLButtonElement),
      finish: uiRef(el, 'finishRestartButton', HTMLButtonElement),
    };

    this.mainBest = uiRef(el, 'mainBest', HTMLElement);
    this.mainBestText = uiText(uiRef(el, 'mainBestTime', HTMLElement));

    this.finishClockText = uiText(uiRef(el, 'finishClock', HTMLElement));
    this.finishFracText = uiText(uiRef(el, 'finishFrac', HTMLElement));
    this.finishFlags = uiRef(el, 'finishFlags', HTMLElement);
    this.finishBadge = uiRef(el, 'finishBadge', HTMLElement);
    this.finishDelta = uiRef(el, 'finishDelta', HTMLElement);
    this.finishDeltaText = uiText(this.finishDelta);
    this.finishBestText = uiText(uiRef(el, 'finishBest', HTMLElement));
    this.finishPreviousText = uiText(uiRef(el, 'finishPrevious', HTMLElement));
    this.finishFallsText = uiText(uiRef(el, 'finishFalls', HTMLElement));

    this.controlsModal = uiRef(el, 'controlsModal', HTMLElement);
    this.controlsClose = uiRef(el, 'controlsClose', HTMLButtonElement);
    this.buildControlRows(uiRef(el, 'controlsRows', HTMLTableSectionElement));

    this.mainSlot = uiRef(el, 'mainSlot', HTMLElement);
    this.pauseSlot = uiRef(el, 'pauseSlot', HTMLElement);

    this.settingsEl = document.createElement('section');
    this.settingsEl.className = 'rl-settings';
    this.settingsEl.setAttribute('aria-label', 'Settings');
    this.settingsEl.innerHTML = settingsMarkup(id);
    const settingsEl = this.settingsEl;
    this.moreDetails = uiRef(settingsEl, 'more', HTMLDetailsElement);
    this.sensitivityInput = uiRef(settingsEl, 'sensitivity', HTMLInputElement);
    this.sensitivityValue = uiText(uiRef(settingsEl, 'sensitivityValue', HTMLOutputElement));
    this.fovInput = uiRef(settingsEl, 'fov', HTMLInputElement);
    this.fovValue = uiText(uiRef(settingsEl, 'fovValue', HTMLOutputElement));
    this.volumeInput = uiRef(settingsEl, 'volume', HTMLInputElement);
    this.volumeValue = uiText(uiRef(settingsEl, 'volumeValue', HTMLOutputElement));
    this.invertYInput = uiRef(settingsEl, 'invertY', HTMLInputElement);
    this.cameraInputs = {
      full: uiRef(settingsEl, 'cameraFull', HTMLInputElement),
      reduced: uiRef(settingsEl, 'cameraReduced', HTMLInputElement),
    };
    this.qualityInputs = {
      high: uiRef(settingsEl, 'qualityHigh', HTMLInputElement),
      performance: uiRef(settingsEl, 'qualityPerformance', HTMLInputElement),
    };
    this.mainSlot.append(this.settingsEl);
    this.syncSettingsControls();

    this.el.addEventListener('click', this.handleClick);
    this.el.addEventListener('pointerover', this.handlePointerOver);
    this.el.addEventListener('focusin', this.handleFocusIn);
    this.settingsEl.addEventListener('input', this.handleSettingsInput);
    this.settingsEl.addEventListener('change', this.handleSettingsChange);
    this.moreDetails.addEventListener('toggle', this.handleMoreToggle);
    // Capture phase so Escape closes the Controls dialog before the game sees it as "pause".
    window.addEventListener('keydown', this.handleKeyDown, true);

    root.append(this.el);
  }

  /** True while a menu screen is shown (false during the hide fade). */
  get isOpen(): boolean {
    return this.screen !== null;
  }

  get current(): MenuScreen | null {
    return this.screen;
  }

  /** True while the Controls dialog is open (Escape closes it instead of reaching the game). */
  get controlsOpen(): boolean {
    return !this.controlsModal.hidden;
  }

  /** Main menu over the live flyby. Focuses "Start Game" so Enter starts the run. */
  showMain(bestTime: number | null): void {
    this.lastBest = bestTime;
    const hasBest = bestTime !== null && Number.isFinite(bestTime) && bestTime > 0;
    if (hasBest) this.mainBestText.data = formatTime(bestTime);
    this.mainBest.hidden = !hasBest;
    this.mainSlot.append(this.settingsEl);
    this.showScreen('main');
  }

  /** Pause menu over the frozen frame. Focuses "Resume". */
  showPause(): void {
    this.pauseSlot.append(this.settingsEl);
    this.showScreen('pause');
  }

  /** Finish screen with the run summary. Focuses "Restart". */
  showFinish(result: FinishResult): void {
    const timeCs = toCentiseconds(result.time);
    this.finishClockText.data = formatClock(timeCs);
    this.finishFracText.data = `.${pad2(timeCs % 100)}`;

    const best = result.best ?? result.time;
    this.finishBestText.data = formatTime(best);
    const previous = result.previousBest;
    const hasPrevious = previous !== null && Number.isFinite(previous) && previous > 0;
    this.finishPreviousText.data = hasPrevious ? formatTime(previous) : '—';
    this.finishFallsText.data = String(Math.max(0, Math.floor(result.falls)));

    this.finishBadge.hidden = !result.newBest;
    if (hasPrevious) {
      // Compare the displayed (floored) values so the delta always matches the numbers on screen.
      const deltaCs = timeCs - toCentiseconds(previous);
      this.finishDeltaText.data = deltaCs > 0 ? `${formatDelta(deltaCs)} off best` : formatDelta(deltaCs);
      this.finishDelta.classList.toggle('is-faster', deltaCs < 0);
      this.finishDelta.hidden = false;
    } else {
      this.finishDelta.hidden = true;
    }
    this.finishFlags.hidden = this.finishBadge.hidden && this.finishDelta.hidden;

    this.lastBest = result.best;
    this.showScreen('finish');
  }

  /** Hides the menu (short fade). Blurs any focused control so in-game keys never activate it. */
  hide(): void {
    this.closeControls(false);
    if (this.screen === null) return;
    this.screen = null;
    this.stateVersion++;
    this.blurFocusInside();
    this.el.inert = true;
    this.el.classList.add('is-leaving');
    window.clearTimeout(this.leaveTimer);
    this.leaveTimer = window.setTimeout(() => {
      this.leaveTimer = undefined;
      this.el.hidden = true;
      this.el.classList.remove('is-leaving');
    }, LEAVE_MS);
  }

  /** Updates the controls to match `settings` (does not call onSettingsChange). */
  setSettings(settings: Settings): void {
    this.settings = sanitizeSettings(settings);
    this.syncSettingsControls();
  }

  dispose(): void {
    window.clearTimeout(this.leaveTimer);
    window.removeEventListener('keydown', this.handleKeyDown, true);
    this.el.removeEventListener('click', this.handleClick);
    this.el.removeEventListener('pointerover', this.handlePointerOver);
    this.el.removeEventListener('focusin', this.handleFocusIn);
    this.settingsEl.removeEventListener('input', this.handleSettingsInput);
    this.settingsEl.removeEventListener('change', this.handleSettingsChange);
    this.moreDetails.removeEventListener('toggle', this.handleMoreToggle);
    this.el.remove();
    this.screen = null;
  }

  /* ------------------------------------------------------------------------ */
  /* Screens                                                                  */
  /* ------------------------------------------------------------------------ */

  private showScreen(name: MenuScreen): void {
    this.closeControls(false);
    window.clearTimeout(this.leaveTimer);
    this.leaveTimer = undefined;
    this.el.classList.remove('is-leaving');
    this.el.hidden = false;
    this.el.inert = false;
    for (const key of SCREENS) this.screens[key].hidden = key !== name;
    this.el.dataset.screen = name;
    this.screen = name;
    this.shownAt = performance.now();
    this.stateVersion++;
    this.panels[name].scrollTop = 0;
    this.focusQuietly(this.initialFocus[name]);
  }

  /**
   * Runs a game callback synchronously (inside the click, so pointer lock can be requested).
   * If the callback did not change the menu itself, apply the sensible default afterwards.
   */
  private runAction(action: () => void, fallback: 'hide' | 'main'): void {
    const version = this.stateVersion;
    action();
    if (version !== this.stateVersion) return;
    if (fallback === 'main') this.showMain(this.lastBest);
    else this.hide();
  }

  private openControls(): void {
    if (this.screen === null || this.controlsOpen) return;
    const active = document.activeElement;
    this.controlsReturnFocus = active instanceof HTMLElement && this.el.contains(active) ? active : null;
    this.controlsModal.hidden = false;
    // Make the screen behind the dialog unreachable (keeps Tab inside the dialog).
    for (const key of SCREENS) this.screens[key].inert = true;
    this.focusQuietly(this.controlsClose);
  }

  private closeControls(restoreFocus: boolean): void {
    if (this.controlsModal.hidden) return;
    this.controlsModal.hidden = true;
    for (const key of SCREENS) this.screens[key].inert = false;
    const returnTo = this.controlsReturnFocus;
    this.controlsReturnFocus = null;
    if (restoreFocus && returnTo?.isConnected) this.focusQuietly(returnTo);
  }

  private buildControlRows(tbody: HTMLTableSectionElement): void {
    for (const row of CONTROL_ROWS) {
      const tr = document.createElement('tr');
      const keysCell = document.createElement('th');
      keysCell.scope = 'row';
      keysCell.append(createKeycaps(row.keys));
      const actionCell = document.createElement('td');
      actionCell.textContent = row.action;
      if (row.note) {
        const note = document.createElement('span');
        note.className = 'rl-keys__note';
        note.textContent = ` (${row.note})`;
        actionCell.append(note);
      }
      tr.append(keysCell, actionCell);
      tbody.append(tr);
    }
  }

  private focusQuietly(target: HTMLElement): void {
    this.quietFocus = true;
    try {
      target.focus({ preventScroll: true });
    } finally {
      this.quietFocus = false;
    }
  }

  private blurFocusInside(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.el.contains(active)) active.blur();
  }

  /* ------------------------------------------------------------------------ */
  /* Settings                                                                 */
  /* ------------------------------------------------------------------------ */

  private syncSettingsControls(): void {
    const s = this.settings;
    this.sensitivityInput.value = String(s.sensitivity);
    this.fovInput.value = String(Math.round(s.fov));
    this.volumeInput.value = String(Math.round(s.volume * 100));
    this.renderRangeValues();
    this.cameraInputs.full.checked = s.cameraMotion === 'full';
    this.cameraInputs.reduced.checked = s.cameraMotion === 'reduced';
    this.qualityInputs.high.checked = s.quality === 'high';
    this.qualityInputs.performance.checked = s.quality === 'performance';
    this.invertYInput.checked = s.invertY;
  }

  /** Updates the numeric read-outs and the red fill of the three sliders. */
  private renderRangeValues(): void {
    const s = this.settings;
    this.sensitivityValue.data = s.sensitivity.toFixed(2);
    this.fovValue.data = `${Math.round(s.fov)}°`;
    this.volumeValue.data = `${Math.round(s.volume * 100)}%`;
    setRangeFill(this.sensitivityInput, s.sensitivity, SENSITIVITY_RANGE.min, SENSITIVITY_RANGE.max);
    setRangeFill(this.fovInput, s.fov, FOV_RANGE.min, FOV_RANGE.max);
    setRangeFill(this.volumeInput, s.volume * 100, VOLUME_RANGE.min, VOLUME_RANGE.max);
  }

  private emitSettings(): void {
    // Hand out a copy so the game can keep it without aliasing the menu's state.
    this.callbacks.onSettingsChange({ ...this.settings });
  }

  /* ------------------------------------------------------------------------ */
  /* Event handlers                                                           */
  /* ------------------------------------------------------------------------ */

  private readonly handleClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    // Click on the dimmed backdrop around the Controls card closes it.
    if (target === this.controlsModal) {
      emitUiSound('click');
      this.closeControls(true);
      return;
    }
    const button = target.closest<HTMLButtonElement>('button[data-action]');
    if (!button || !this.el.contains(button) || button.disabled || this.screen === null) return;
    // The finish screen appears mid-run with "Restart" focused: a jump key pressed right as the
    // player crosses the line must not restart at once. Keyboard-activated clicks are trusted
    // clicks with detail 0; mouse clicks and scripted .click() calls are never blocked.
    if (
      this.screen === 'finish' &&
      event.isTrusted &&
      event.detail === 0 &&
      performance.now() - this.shownAt < FINISH_KEYBOARD_ARM_MS
    ) {
      return;
    }
    emitUiSound('click');
    const callbacks = this.callbacks;
    switch (button.dataset.action) {
      case 'start':
        this.runAction(() => callbacks.onStart(), 'hide');
        break;
      case 'resume':
        this.runAction(() => callbacks.onResume(), 'hide');
        break;
      case 'restart-checkpoint':
        this.runAction(() => callbacks.onRestartCheckpoint(), 'hide');
        break;
      case 'restart-run':
        this.runAction(() => callbacks.onRestartRun(), 'hide');
        break;
      case 'quit':
        this.runAction(() => callbacks.onQuitToMenu(), 'main');
        break;
      case 'controls':
        this.openControls();
        break;
      case 'close-controls':
        this.closeControls(true);
        break;
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.controlsOpen) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.closeControls(true);
      return;
    }
    // A key still held from gameplay (Space for a high jump) auto-repeats into the default button
    // that was just focused when a menu pops up mid-run; only fresh presses may activate controls.
    if (
      event.repeat &&
      this.screen !== null &&
      (event.key === 'Enter' || event.key === ' ') &&
      event.target instanceof Element &&
      this.el.contains(event.target)
    ) {
      event.preventDefault();
    }
  };

  private readonly handleSettingsInput = (event: Event): void => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'range') return;
    const value = Number.parseFloat(input.value);
    if (!Number.isFinite(value)) return;
    if (input === this.sensitivityInput) {
      this.settings = { ...this.settings, sensitivity: roundTo(value, 2) };
    } else if (input === this.fovInput) {
      this.settings = { ...this.settings, fov: Math.round(value) };
    } else if (input === this.volumeInput) {
      this.settings = { ...this.settings, volume: roundTo(value / 100, 2) };
    } else {
      return;
    }
    this.renderRangeValues();
    this.emitSettings();
  };

  private readonly handleSettingsChange = (event: Event): void => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type === 'range') return;
    if (input === this.cameraInputs.full || input === this.cameraInputs.reduced) {
      this.settings = { ...this.settings, cameraMotion: this.cameraInputs.reduced.checked ? 'reduced' : 'full' };
    } else if (input === this.qualityInputs.high || input === this.qualityInputs.performance) {
      this.settings = { ...this.settings, quality: this.qualityInputs.performance.checked ? 'performance' : 'high' };
    } else if (input === this.invertYInput) {
      this.settings = { ...this.settings, invertY: input.checked };
    } else {
      return;
    }
    emitUiSound('click');
    this.emitSettings();
  };

  private readonly handleMoreToggle = (): void => {
    if (this.screen === null) return;
    emitUiSound('click');
    // Short windows (e.g. 1024x600): the revealed fields open below the fold of the scrolling
    // panel, so bring them into view. 'nearest' does nothing when they already fit.
    if (this.moreDetails.open) {
      this.moreDetails.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  };

  private readonly handlePointerOver = (event: PointerEvent): void => {
    const target = event.target instanceof Element ? event.target.closest(HOVER_SOUND_TARGETS) : null;
    if (target === this.lastHoverTarget) return;
    this.lastHoverTarget = target;
    if (target && !(target instanceof HTMLButtonElement && target.disabled)) emitUiSound('hover');
  };

  private readonly handleFocusIn = (event: FocusEvent): void => {
    if (this.quietFocus) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.matches(FOCUS_SOUND_TARGETS) && isFocusVisible(target)) {
      emitUiSound('hover');
    }
  };
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function emitUiSound(kind: UiSoundKind): void {
  window.dispatchEvent(new CustomEvent<UiSoundKind>('ui-sound', { detail: kind }));
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isFocusVisible(el: HTMLElement): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false; // very old engines without :focus-visible
  }
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Clamps every field to the ranges the controls support (keeps any extra fields untouched). */
function sanitizeSettings(settings: Settings): Settings {
  return {
    ...settings,
    sensitivity: roundTo(
      clampNumber(settings.sensitivity, SENSITIVITY_RANGE.min, SENSITIVITY_RANGE.max, DEFAULT_SETTINGS.sensitivity),
      2,
    ),
    cameraMotion: settings.cameraMotion === 'reduced' ? 'reduced' : 'full',
    invertY: settings.invertY === true,
    fov: Math.round(clampNumber(settings.fov, FOV_RANGE.min, FOV_RANGE.max, DEFAULT_SETTINGS.fov)),
    quality: settings.quality === 'performance' ? 'performance' : 'high',
    volume: clampNumber(settings.volume, 0, 1, DEFAULT_SETTINGS.volume),
  };
}

/** Sets the `--fill` custom property the slider track gradient uses (WebKit/Blink). */
function setRangeFill(input: HTMLInputElement, value: number, min: number, max: number): void {
  const percent = ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100;
  input.style.setProperty('--fill', `${percent.toFixed(2)}%`);
}

/** Signed delta in centiseconds: "−1.23 s", "+0.40 s", "+1:02.34" (minus sign is U+2212). */
function formatDelta(deltaCs: number): string {
  const sign = deltaCs < 0 ? '−' : deltaCs > 0 ? '+' : '±';
  const magnitude = Math.abs(deltaCs);
  if (magnitude >= 6000) return sign + formatCentiseconds(magnitude);
  return `${sign}${Math.floor(magnitude / 100)}.${pad2(magnitude % 100)} s`;
}
