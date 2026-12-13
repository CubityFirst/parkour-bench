/**
 * ROOFTOP FLOW - menus.
 *
 * All five screens (main, controls, settings, pause, finish) are built once in
 * the constructor and then only toggled with a class, so opening a menu never
 * touches the parser. A single delegated click listener on the container reads
 * `data-action`, which means the one shared BACK button can be re-parented
 * between the controls and settings panels without re-wiring anything.
 *
 * The panels sit over the live 3D scene, so every plate carries a scrim with a
 * blurred backdrop where the browser supports it (see main.css).
 */

import type { GameSettings } from '../core/Types.ts';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartLevel(): void;
  onRestartCheckpoint(): void;
  onQuitToMenu(): void;
  onSettingsChange(settings: GameSettings): void;
}

type ScreenName = 'main' | 'controls' | 'settings' | 'pause' | 'finish';

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

const KEY_ROWS: ReadonlyArray<{ keys: readonly string[]; name: string }> = [
  { keys: ['W', 'A', 'S', 'D'], name: 'Move' },
  { keys: ['Mouse'], name: 'Look' },
  { keys: ['Shift'], name: 'Sprint' },
  { keys: ['Space'], name: 'Jump' },
  { keys: ['Ctrl', 'C'], name: 'Slide' },
  { keys: ['E'], name: 'Vault / climb' },
  { keys: ['R'], name: 'Restart at checkpoint' },
  { keys: ['Esc'], name: 'Pause' },
];

function keysMarkup(): string {
  let rows = '';
  for (const row of KEY_ROWS) {
    let keys = '';
    for (const key of row.keys) keys += '<kbd class="rf-kbd">' + key + '</kbd>';
    rows +=
      '<div class="rf-keys__row"><div class="rf-keys__keys">' +
      keys +
      '</div><div class="rf-keys__name">' +
      row.name +
      '</div></div>';
  }
  return rows;
}

const KEYS_HTML = keysMarkup();

const MARKUP = `
<section class="rf-screen rf-screen--main" id="screen-main" role="dialog" aria-modal="true" aria-labelledby="rf-title">
  <div class="rf-panel rf-panel--main">
    <div class="rf-main">
      <div class="rf-main__id">
        <h1 class="rf-title" id="rf-title">ROOFTOP FLOW</h1>
        <p class="rf-subtitle">First-person rooftop parkour</p>
        <dl class="rf-meta">
          <dt class="rf-label">Best time</dt>
          <dd class="rf-meta__value" id="main-best">No time set</dd>
        </dl>
      </div>
      <nav class="rf-actions" aria-label="Main menu">
        <button class="rf-btn rf-btn--primary" id="btn-start" type="button" data-action="start">START</button>
        <button class="rf-btn" id="btn-controls" type="button" data-action="controls">CONTROLS</button>
        <button class="rf-btn" id="btn-settings" type="button" data-action="settings">SETTINGS</button>
        <p class="rf-note">Click START, then move the mouse to look.<br />Press ESC at any time to pause.</p>
      </nav>
    </div>
  </div>
</section>

<section class="rf-screen rf-screen--controls" id="screen-controls" role="dialog" aria-modal="true" aria-labelledby="controls-heading">
  <div class="rf-panel rf-panel--wide">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading" id="controls-heading">CONTROLS</h2>
    <div class="rf-split">
      <div class="rf-keys">${KEYS_HTML}</div>
      <div>
        <p class="rf-subheading">Technique</p>
        <ul class="rf-notes">
          <li>Red means traversable &mdash; vault it, run it, or land on it.</li>
          <li>Jump at a red panel with <kbd class="rf-kbd">W</kbd> held to run along the wall, then jump again to leave it.</li>
          <li>Sprint, then hold <kbd class="rf-kbd">Ctrl</kbd> to slide under the low ducts.</li>
          <li>Catch a ledge in mid-air while holding forward and you mantle it automatically.</li>
          <li>Speed is carried through vaults and slides &mdash; never stop moving.</li>
        </ul>
      </div>
    </div>
    <div class="rf-footer" data-slot="back"></div>
  </div>
</section>

<section class="rf-screen rf-screen--settings" id="screen-settings" role="dialog" aria-modal="true" aria-labelledby="settings-heading">
  <div class="rf-panel rf-panel--narrow">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading" id="settings-heading">SETTINGS</h2>
    <div class="rf-fields">
      <div class="rf-field">
        <label class="rf-field__label" for="set-sensitivity">Mouse sensitivity</label>
        <output class="rf-field__value" id="val-sensitivity" for="set-sensitivity" aria-live="off">1.00</output>
        <input class="rf-range" id="set-sensitivity" type="range" min="0.25" max="3" step="0.05"
               aria-label="Mouse sensitivity" data-setting="sensitivity" />
        <span class="rf-field__hint">Multiplier on the look speed.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-camera-motion">Camera motion</label>
        <output class="rf-field__value" id="val-camera-motion" for="set-camera-motion" aria-live="off">100%</output>
        <input class="rf-range" id="set-camera-motion" type="range" min="0" max="1" step="0.05"
               aria-label="Camera motion" data-setting="cameraMotion" />
        <span class="rf-field__hint">Head bob, strafe roll and landing dip.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-volume">Volume</label>
        <output class="rf-field__value" id="val-volume" for="set-volume" aria-live="off">100%</output>
        <input class="rf-range" id="set-volume" type="range" min="0" max="1" step="0.05"
               aria-label="Volume" data-setting="volume" />
        <span class="rf-field__hint">Master level for footsteps, wind and chimes.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-high-quality">High quality</label>
        <input class="rf-check" id="set-high-quality" type="checkbox" data-setting="highQuality" />
        <span class="rf-field__hint">Sharper shadows and richer lighting.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-stats">Show stats</label>
        <input class="rf-check" id="set-stats" type="checkbox" data-setting="showStats" />
        <span class="rf-field__hint">Frame rate readout in the corner.</span>
      </div>
    </div>
    <div class="rf-footer" data-slot="back"></div>
  </div>
</section>

<section class="rf-screen rf-screen--pause" id="screen-pause" role="dialog" aria-modal="true" aria-labelledby="pause-heading">
  <div class="rf-panel rf-panel--wide">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading" id="pause-heading">PAUSED</h2>
    <div class="rf-split">
      <nav class="rf-actions" aria-label="Pause menu">
        <button class="rf-btn rf-btn--primary" id="btn-resume" type="button" data-action="resume">RESUME</button>
        <button class="rf-btn" id="btn-restart-checkpoint" type="button" data-action="restart-checkpoint">RESTART CHECKPOINT</button>
        <button class="rf-btn" id="btn-restart-level" type="button" data-action="restart-level">RESTART LEVEL</button>
        <button class="rf-btn" id="btn-pause-settings" type="button" data-action="settings">SETTINGS</button>
        <button class="rf-btn" id="btn-quit" type="button" data-action="quit">MAIN MENU</button>
      </nav>
      <div>
        <p class="rf-subheading">Controls</p>
        <div class="rf-keys">${KEYS_HTML}</div>
      </div>
    </div>
  </div>
</section>

<section class="rf-screen rf-screen--finish" id="screen-finish" role="dialog" aria-modal="true" aria-labelledby="finish-heading">
  <div class="rf-panel rf-panel--narrow">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading rf-heading--huge" id="finish-heading">LEVEL COMPLETE</h2>
    <p class="rf-finish__time" id="finish-time">0:00.000</p>
    <div class="rf-finish__rule" aria-hidden="true"></div>
    <div class="rf-finish__row">
      <p class="rf-finish__best">Best <span id="finish-best">&mdash;</span></p>
      <p class="rf-badge" id="finish-badge" hidden>New best</p>
    </div>
    <nav class="rf-actions rf-actions--row" aria-label="Finish menu">
      <button class="rf-btn rf-btn--primary" id="btn-finish-restart" type="button" data-action="finish-restart">RESTART</button>
      <button class="rf-btn" id="btn-finish-menu" type="button" data-action="finish-menu">MAIN MENU</button>
    </nav>
  </div>
</section>
`;

function query(root: ParentNode, selector: string): HTMLElement {
  const el = root.querySelector(selector);
  if (el === null) throw new Error('Menu: markup is missing ' + selector);
  return el as HTMLElement;
}

function clampNum(v: number, lo: number, hi: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return v < lo ? lo : v > hi ? hi : v;
}

function pad2(n: number): string {
  return n < 10 ? '0' + n : '' + n;
}

function pad3(n: number): string {
  if (n < 10) return '00' + n;
  if (n < 100) return '0' + n;
  return '' + n;
}

/** M:SS.mmm, truncated rather than rounded so a time never reads 0:60.000. */
function formatTime(seconds: number): string {
  const value = Number.isFinite(seconds) ? seconds : 0;
  const totalMs = value > 0 ? Math.floor(value * 1000) : 0;
  const ms = totalMs % 1000;
  const totalSec = (totalMs - ms) / 1000;
  const sec = totalSec % 60;
  const min = (totalSec - sec) / 60;
  return min + ':' + pad2(sec) + '.' + pad3(ms);
}

function percent(v: number): string {
  return Math.round(v * 100) + '%';
}

export class Menu {
  private el: HTMLDivElement;
  private callbacks: MenuCallbacks;
  private settings: GameSettings;
  private screens: Record<ScreenName, HTMLElement>;

  private backBtn: HTMLButtonElement;
  private mainBestEl: HTMLElement;
  private finishTimeEl: HTMLElement;
  private finishBestEl: HTMLElement;
  private finishBadgeEl: HTMLElement;

  private sensitivityInput: HTMLInputElement;
  private motionInput: HTMLInputElement;
  private volumeInput: HTMLInputElement;
  private qualityInput: HTMLInputElement;
  private statsInput: HTMLInputElement;
  private sensitivityOut: HTMLElement;
  private motionOut: HTMLElement;
  private volumeOut: HTMLElement;

  private current: ScreenName | null = null;
  /** Screen the shared BACK button returns to. */
  private returnTo: ScreenName = 'main';
  private bestTime: number | null = null;

  private handleClick = (ev: MouseEvent): void => {
    const target = ev.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest('[data-action]');
    if (btn === null) return;
    switch (btn.getAttribute('data-action')) {
      case 'start':
        this.hide();
        this.callbacks.onStart();
        break;
      case 'resume':
        this.hide();
        this.callbacks.onResume();
        break;
      case 'restart-checkpoint':
        this.hide();
        this.callbacks.onRestartCheckpoint();
        break;
      case 'restart-level':
      case 'finish-restart':
        this.hide();
        this.callbacks.onRestartLevel();
        break;
      case 'quit':
      case 'finish-menu':
        this.callbacks.onQuitToMenu();
        break;
      case 'controls':
        this.showControls();
        break;
      case 'settings':
        this.showSettings();
        break;
      case 'back':
        this.goBack();
        break;
      default:
        break;
    }
  };

  /**
   * Keeps Tab inside the open dialog and lets Escape back out of the two
   * sub-screens. Scoped to the menu, so it never fights Input.ts: Escape on
   * `main`, `pause` and `finish` is left alone for Game to handle.
   */
  private handleKeyDown = (ev: KeyboardEvent): void => {
    if (this.current === null) return;
    if (ev.key === 'Escape') {
      if (this.current === 'controls' || this.current === 'settings') {
        ev.preventDefault();
        ev.stopPropagation();
        this.goBack();
      }
      return;
    }
    if (ev.key !== 'Tab') return;
    const screen = this.screens[this.current];
    const items = screen.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const inside = active instanceof HTMLElement && screen.contains(active);
    if (ev.shiftKey) {
      if (!inside || active === first) {
        ev.preventDefault();
        last.focus();
      }
    } else if (!inside || active === last) {
      ev.preventDefault();
      first.focus();
    }
  };

  private handleInput = (): void => {
    this.settings = this.readInputs();
    this.syncReadouts();
    this.callbacks.onSettingsChange({
      sensitivity: this.settings.sensitivity,
      cameraMotion: this.settings.cameraMotion,
      volume: this.settings.volume,
      highQuality: this.settings.highQuality,
      showStats: this.settings.showStats,
    });
  };

  constructor(root: HTMLElement, settings: GameSettings, callbacks: MenuCallbacks) {
    const el = document.createElement('div');
    el.className = 'rf-menu';
    el.innerHTML = MARKUP;
    root.appendChild(el);

    this.el = el;
    this.callbacks = callbacks;
    this.settings = {
      sensitivity: clampNum(settings.sensitivity, 0.25, 3, 1),
      cameraMotion: clampNum(settings.cameraMotion, 0, 1, 1),
      volume: clampNum(settings.volume, 0, 1, 0.8),
      highQuality: settings.highQuality === true,
      showStats: settings.showStats === true,
    };

    this.screens = {
      main: query(el, '#screen-main'),
      controls: query(el, '#screen-controls'),
      settings: query(el, '#screen-settings'),
      pause: query(el, '#screen-pause'),
      finish: query(el, '#screen-finish'),
    };

    this.mainBestEl = query(el, '#main-best');
    this.finishTimeEl = query(el, '#finish-time');
    this.finishBestEl = query(el, '#finish-best');
    this.finishBadgeEl = query(el, '#finish-badge');

    this.sensitivityInput = query(el, '#set-sensitivity') as HTMLInputElement;
    this.motionInput = query(el, '#set-camera-motion') as HTMLInputElement;
    this.volumeInput = query(el, '#set-volume') as HTMLInputElement;
    this.qualityInput = query(el, '#set-high-quality') as HTMLInputElement;
    this.statsInput = query(el, '#set-stats') as HTMLInputElement;
    this.sensitivityOut = query(el, '#val-sensitivity');
    this.motionOut = query(el, '#val-camera-motion');
    this.volumeOut = query(el, '#val-volume');

    const back = document.createElement('button');
    back.type = 'button';
    back.id = 'btn-back';
    back.className = 'rf-btn rf-btn--quiet';
    back.setAttribute('data-action', 'back');
    back.textContent = 'BACK';
    this.backBtn = back;
    query(this.screens.controls, '[data-slot="back"]').appendChild(back);

    this.syncInputs();

    el.addEventListener('click', this.handleClick);
    el.addEventListener('keydown', this.handleKeyDown);
    this.sensitivityInput.addEventListener('input', this.handleInput);
    this.motionInput.addEventListener('input', this.handleInput);
    this.volumeInput.addEventListener('input', this.handleInput);
    this.qualityInput.addEventListener('input', this.handleInput);
    this.statsInput.addEventListener('input', this.handleInput);
  }

  showMain(bestTime: number | null): void {
    this.bestTime = bestTime;
    this.mainBestEl.textContent = bestTime === null ? 'No time set' : formatTime(bestTime);
    this.showScreen('main');
  }

  showPause(): void {
    this.showScreen('pause');
  }

  showFinish(timeSeconds: number, bestSeconds: number | null, isNewBest: boolean): void {
    this.bestTime = bestSeconds;
    this.finishTimeEl.textContent = formatTime(timeSeconds);
    this.finishBestEl.textContent = bestSeconds === null ? '--:--' : formatTime(bestSeconds);
    this.finishBadgeEl.hidden = !isNewBest;
    this.showScreen('finish');
  }

  showControls(): void {
    this.returnTo = this.current === 'pause' ? 'pause' : 'main';
    this.mountBack('controls');
    this.showScreen('controls');
  }

  hide(): void {
    if (this.current !== null) {
      this.screens[this.current].classList.remove('is-active');
      this.current = null;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.el.contains(active)) active.blur();
  }

  get visible(): boolean {
    return this.current !== null;
  }

  dispose(): void {
    this.el.removeEventListener('click', this.handleClick);
    this.el.removeEventListener('keydown', this.handleKeyDown);
    this.sensitivityInput.removeEventListener('input', this.handleInput);
    this.motionInput.removeEventListener('input', this.handleInput);
    this.volumeInput.removeEventListener('input', this.handleInput);
    this.qualityInput.removeEventListener('input', this.handleInput);
    this.statsInput.removeEventListener('input', this.handleInput);
    this.el.remove();
  }

  private showSettings(): void {
    this.returnTo = this.current === 'pause' ? 'pause' : 'main';
    this.syncInputs();
    this.mountBack('settings');
    this.showScreen('settings');
  }

  private goBack(): void {
    if (this.current !== 'controls' && this.current !== 'settings') return;
    if (this.returnTo === 'pause') this.showPause();
    else this.showMain(this.bestTime);
  }

  /** The single #btn-back element lives in whichever sub-screen is open. */
  private mountBack(screen: ScreenName): void {
    const slot = query(this.screens[screen], '[data-slot="back"]');
    if (this.backBtn.parentNode !== slot) slot.appendChild(this.backBtn);
  }

  private showScreen(name: ScreenName): void {
    if (this.current !== null && this.current !== name) {
      this.screens[this.current].classList.remove('is-active');
    }
    const screen = this.screens[name];
    screen.classList.add('is-active');
    screen.scrollTop = 0;
    const panel = screen.querySelector<HTMLElement>('.rf-panel');
    if (panel !== null) panel.scrollTop = 0;
    this.current = name;
    const first = screen.querySelector<HTMLElement>(FOCUSABLE);
    if (first !== null) first.focus();
  }

  private readInputs(): GameSettings {
    return {
      sensitivity: clampNum(parseFloat(this.sensitivityInput.value), 0.25, 3, this.settings.sensitivity),
      cameraMotion: clampNum(parseFloat(this.motionInput.value), 0, 1, this.settings.cameraMotion),
      volume: clampNum(parseFloat(this.volumeInput.value), 0, 1, this.settings.volume),
      highQuality: this.qualityInput.checked,
      showStats: this.statsInput.checked,
    };
  }

  private syncInputs(): void {
    this.sensitivityInput.value = '' + this.settings.sensitivity;
    this.motionInput.value = '' + this.settings.cameraMotion;
    this.volumeInput.value = '' + this.settings.volume;
    this.qualityInput.checked = this.settings.highQuality;
    this.statsInput.checked = this.settings.showStats;
    this.syncReadouts();
  }

  private syncReadouts(): void {
    this.sensitivityOut.textContent = this.settings.sensitivity.toFixed(2);
    this.motionOut.textContent = percent(this.settings.cameraMotion);
    this.volumeOut.textContent = percent(this.settings.volume);
  }
}
