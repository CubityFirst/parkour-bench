import { MOUSE_SENSITIVITY_DEFAULT } from '../core/Constants.ts';
import { clamp, formatTime } from '../core/MathUtils.ts';
import type { Settings } from '../game/GameState.ts';

/**
 * Mouse sensitivity is exposed to the player as a plain multiplier of the
 * default (1.00x), because radians-per-pixel means nothing to anyone.
 * 0.20x .. 4.00x maps to 0.00044 .. 0.0088 rad/px, inside the range that
 * `loadSettings()` is willing to persist.
 */
const SENS_MIN_PCT = 20;
const SENS_MAX_PCT = 400;
const SENS_STEP_PCT = 5;

/** How long the closing fade runs before the panel is unmounted. */
const CLOSE_MS = 200;

/** The full key table from the brief. */
const KEY_TABLE: ReadonlyArray<readonly [string, string]> = [
  ['W A S D', 'Move'],
  ['MOUSE', 'Look around'],
  ['SHIFT', 'Sprint'],
  ['SPACE', 'Jump'],
  ['CTRL / C', 'Slide'],
  ['E', 'Vault / interact'],
  ['R', 'Restart from checkpoint'],
  ['ESC', 'Pause / unlock mouse'],
];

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

interface Stat {
  readonly root: HTMLDivElement;
  readonly value: HTMLDivElement;
}

/**
 * Main menu / pause menu / finish screen.
 *
 * Exactly one panel is mounted in the DOM at a time, so a `data-testid` is
 * never ambiguous and a hidden panel can never be queried or tabbed into.
 *
 * Escape is deliberately NOT handled here - the game owns it, because pausing
 * is also tied to pointer-lock state.
 */
export class Menu {
  onStart: (() => void) | null = null;
  onResume: (() => void) | null = null;
  onRestart: (() => void) | null = null;
  onQuit: (() => void) | null = null;
  onSettingsChanged: ((s: Settings) => void) | null = null;

  private readonly settings: Settings;
  private readonly el: HTMLDivElement;
  private readonly sheet: HTMLDivElement;

  private readonly mainPanel: HTMLElement;
  private readonly pausePanel: HTMLElement;
  private readonly finishPanel: HTMLElement;

  /** Best time row on the main menu, plus its rule, hidden together. */
  private readonly mainStats: HTMLDivElement;
  private readonly mainBest: Stat;
  /** Finish screen readouts - the time is the hero, the rest is a footnote. */
  private readonly finishTimeEl: HTMLDivElement;
  private readonly finishBadge: HTMLSpanElement;
  private readonly finishMeta: HTMLDivElement;
  private readonly finishBestLabel: HTMLSpanElement;
  private readonly finishBestValue: HTMLSpanElement;
  private readonly finishDelta: HTMLSpanElement;

  /** Every settings widget instance refreshes through these. */
  private readonly syncers: Array<() => void> = [];
  /** Listener/teardown callbacks collected for dispose(). */
  private readonly cleanups: Array<() => void> = [];

  private current: HTMLElement | null = null;
  private closeTimer: number | null = null;
  private _visible = false;

  constructor(root: HTMLElement, settings: Settings) {
    this.settings = settings;

    this.el = el('div', 'menu');
    this.el.setAttribute('data-testid', 'menu-root');
    this.el.hidden = true;

    this.sheet = el('div', 'menu-sheet');
    this.el.appendChild(this.sheet);

    /* ----------------------------------------------------- main menu */
    this.mainPanel = this.makePanel('ROOFTOP FLOW');
    this.mainPanel.appendChild(el('p', 'panel-kicker', 'FIRST PERSON TIME TRIAL'));
    const title = el('h1', 'panel-title', 'ROOFTOP FLOW');
    this.mainPanel.appendChild(title);
    this.mainPanel.appendChild(el('div', 'title-rule'));
    this.mainPanel.appendChild(
      el('p', 'panel-tagline', 'Six rooftops, one clean line - never stop moving.'),
    );

    const mainBody = el('div', 'panel-body');
    const mainActions = el('div', 'actions');
    mainActions.appendChild(
      this.makeButton('START RUN', 'start-button', 'btn btn--primary', () => this.onStart?.()),
    );
    mainBody.appendChild(mainActions);
    mainBody.appendChild(this.makeControlsDisclosure());
    mainBody.appendChild(this.makeSettings());

    this.mainStats = el('div', 'stats');
    this.mainBest = this.makeStat('BEST TIME');
    this.mainStats.appendChild(this.mainBest.root);
    mainBody.appendChild(this.mainStats);
    mainBody.appendChild(
      el('p', 'panel-note', 'Pointer locks on start - press ESC at any time to pause.'),
    );
    this.mainPanel.appendChild(mainBody);

    /* --------------------------------------------------------- pause */
    this.pausePanel = this.makePanel('Paused');
    this.pausePanel.appendChild(el('p', 'panel-kicker', 'RUN IN PROGRESS'));
    this.pausePanel.appendChild(el('h2', 'panel-title panel-title--sub', 'PAUSED'));
    this.pausePanel.appendChild(el('div', 'title-rule'));

    const pauseBody = el('div', 'panel-body');
    const pauseActions = el('div', 'actions');
    pauseActions.appendChild(
      this.makeButton('RESUME', 'resume-button', 'btn btn--primary', () => this.onResume?.()),
    );
    pauseActions.appendChild(
      this.makeButton('RESTART RUN', 'restart-button', 'btn', () => this.onRestart?.()),
    );
    pauseActions.appendChild(
      this.makeButton('MAIN MENU', 'quit-button', 'btn btn--ghost', () => this.onQuit?.()),
    );
    pauseBody.appendChild(pauseActions);
    pauseBody.appendChild(this.makeSettings());
    this.pausePanel.appendChild(pauseBody);

    /* -------------------------------------------------------- finish */
    this.finishPanel = this.makePanel('Level complete');
    this.finishPanel.setAttribute('data-testid', 'finish-screen');
    this.finishPanel.appendChild(el('p', 'panel-kicker', 'FINISH LINE CROSSED'));
    this.finishPanel.appendChild(el('h2', 'panel-title panel-title--sub', 'LEVEL COMPLETE'));
    this.finishPanel.appendChild(el('div', 'title-rule'));

    const finishBody = el('div', 'panel-body');

    // Hero: the run time, with the NEW BEST pill sitting on its baseline.
    const hero = el('div', 'hero');
    hero.appendChild(el('div', 'stat-label', 'YOUR TIME'));
    const heroRow = el('div', 'hero-row');
    this.finishTimeEl = el('div', 'hero-value', '--:--');
    this.finishBadge = el('span', 'badge', 'NEW BEST');
    this.finishBadge.hidden = true;
    heroRow.appendChild(this.finishTimeEl);
    heroRow.appendChild(this.finishBadge);
    hero.appendChild(heroRow);
    finishBody.appendChild(hero);

    // Secondary: previous/best time and the delta, on one quiet line.
    this.finishMeta = el('div', 'meta');
    this.finishBestLabel = el('span', 'meta-label', 'BEST TIME');
    this.finishBestValue = el('span', 'meta-value', '--:--');
    this.finishDelta = el('span', 'meta-delta', '');
    this.finishMeta.appendChild(this.finishBestLabel);
    this.finishMeta.appendChild(this.finishBestValue);
    this.finishMeta.appendChild(this.finishDelta);
    finishBody.appendChild(this.finishMeta);

    const finishActions = el('div', 'actions actions--spaced');
    finishActions.appendChild(
      this.makeButton('RESTART', 'restart-button', 'btn btn--primary', () => this.onRestart?.()),
    );
    finishActions.appendChild(
      this.makeButton('MAIN MENU', 'quit-button', 'btn', () => this.onQuit?.()),
    );
    finishBody.appendChild(finishActions);
    this.finishPanel.appendChild(finishBody);

    root.appendChild(this.el);
  }

  /* ------------------------------------------------------------ public */

  get visible(): boolean {
    return this._visible;
  }

  showMain(bestTime: number | null): void {
    this.mainBest.value.textContent = bestTime === null ? '--:--' : formatTime(bestTime);
    // Hide the whole block, not just the figure, so no orphan rule is left.
    this.mainStats.hidden = bestTime === null;
    this.open(this.mainPanel);
  }

  showPause(): void {
    this.open(this.pausePanel);
  }

  showFinish(time: number, best: number | null, isNewBest: boolean): void {
    this.finishTimeEl.textContent = formatTime(time);
    this.finishBadge.hidden = !isNewBest;

    // `best` is the best time *before* this run, so a new best turns the row
    // into "previous best, and by how much you beat it".
    if (best === null) {
      this.finishBestLabel.textContent = 'FIRST CLEAN RUN';
      this.finishBestValue.hidden = true;
      this.finishDelta.hidden = true;
    } else {
      this.finishBestLabel.textContent = isNewBest ? 'PREVIOUS BEST' : 'BEST TIME';
      this.finishBestValue.textContent = formatTime(best);
      this.finishBestValue.hidden = false;
      const diff = time - best;
      this.finishDelta.textContent = `${diff < 0 ? '−' : '+'}${formatTime(Math.abs(diff))}`;
      this.finishDelta.classList.toggle('is-up', diff < 0);
      this.finishDelta.hidden = false;
    }

    this.open(this.finishPanel);
  }

  hide(): void {
    if (!this._visible && this.current === null) return;
    this._visible = false;
    this.el.classList.remove('is-open');

    // Never leave focus parked on a button that is about to vanish.
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.el.contains(active)) active.blur();

    if (this.closeTimer !== null) window.clearTimeout(this.closeTimer);
    this.closeTimer = window.setTimeout(() => {
      this.closeTimer = null;
      this.el.hidden = true;
      if (this.current) {
        this.current.remove();
        this.current = null;
      }
    }, CLOSE_MS);
  }

  dispose(): void {
    if (this.closeTimer !== null) {
      window.clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
    for (const fn of this.cleanups) fn();
    this.cleanups.length = 0;
    this.el.remove();
  }

  /* ----------------------------------------------------------- internal */

  /** Mounts `panel` as the only panel and fades the overlay in. */
  private open(panel: HTMLElement): void {
    if (this.closeTimer !== null) {
      window.clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }

    // Panels always show the live settings values.
    this.syncSettings();

    // Un-hide first: transitions do not run on a `display: none` subtree.
    this.el.hidden = false;

    if (this.current !== panel) {
      if (this.current) this.current.remove();
      panel.classList.add('is-entering');
      this.sheet.appendChild(panel);
      this.current = panel;
    }
    this.sheet.scrollTop = 0;

    // One forced style flush turns the "entering" offset into the start of the
    // transition instead of the final value.
    void this.sheet.offsetWidth;
    panel.classList.remove('is-entering');
    this.el.classList.add('is-open');

    this._visible = true;
    // Focus the panel itself, not a button: a stray Space press while paused
    // must not activate RESUME or RESTART.
    panel.focus({ preventScroll: true });
  }

  private makePanel(label: string): HTMLElement {
    const panel = el('section', 'panel');
    panel.tabIndex = -1;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', label);
    return panel;
  }

  private makeButton(
    label: string,
    testid: string,
    className: string,
    handler: () => void,
  ): HTMLButtonElement {
    const button = el('button', className, label);
    button.type = 'button';
    button.setAttribute('data-testid', testid);
    const onClick = (): void => handler();
    button.addEventListener('click', onClick);
    this.cleanups.push(() => button.removeEventListener('click', onClick));
    return button;
  }

  private makeStat(label: string): Stat {
    const root = el('div', 'stat');
    root.appendChild(el('div', 'stat-label', label));
    const value = el('div', 'stat-value', '--:--');
    root.appendChild(value);
    return { root, value };
  }

  /** Native <details> disclosure holding the full key table. */
  private makeControlsDisclosure(): HTMLElement {
    const details = el('details', 'disclosure');
    const summary = el('summary', undefined, 'CONTROLS');
    details.appendChild(summary);

    const list = el('dl', 'keys');
    for (const [key, action] of KEY_TABLE) {
      const dt = el('dt');
      dt.appendChild(el('span', 'key-cap', key));
      list.appendChild(dt);
      list.appendChild(el('dd', undefined, action));
    }
    details.appendChild(list);
    return details;
  }

  /**
   * Builds one instance of the settings block. The main menu and the pause menu
   * each get their own instance; `syncSettings()` keeps every instance in step
   * with the single shared `Settings` object.
   */
  private makeSettings(): HTMLElement {
    const wrap = el('div', 'settings');
    wrap.appendChild(el('div', 'settings-head', 'SETTINGS'));

    /* ---- mouse sensitivity ------------------------------------------ */
    const sensField = el('div', 'field');
    const sensId = `rf-sens-${this.syncers.length}`;
    const sensLabel = el('label', 'field-label', 'Mouse sensitivity');
    sensLabel.htmlFor = sensId;
    sensField.appendChild(sensLabel);

    const sensControl = el('div', 'field-control');
    const sens = el('input');
    sens.type = 'range';
    sens.id = sensId;
    sens.min = String(SENS_MIN_PCT);
    sens.max = String(SENS_MAX_PCT);
    sens.step = String(SENS_STEP_PCT);
    const sensValue = el('span', 'field-value', '1.00\u00d7');
    sensControl.appendChild(sens);
    sensControl.appendChild(sensValue);
    sensField.appendChild(sensControl);
    wrap.appendChild(sensField);

    const onSens = (): void => {
      const pct = clamp(Number(sens.value) || 100, SENS_MIN_PCT, SENS_MAX_PCT);
      this.settings.sensitivity = (pct / 100) * MOUSE_SENSITIVITY_DEFAULT;
      this.emit();
    };
    sens.addEventListener('input', onSens);
    this.cleanups.push(() => sens.removeEventListener('input', onSens));

    /* ---- reduce camera motion ---------------------------------------- */
    const motion = this.makeToggle(
      wrap,
      'Reduce camera motion',
      `rf-motion-${this.syncers.length}`,
      (checked) => {
        this.settings.reduceMotion = checked;
      },
    );

    /* ---- audio -------------------------------------------------------- */
    const audio = this.makeToggle(wrap, 'Audio', `rf-audio-${this.syncers.length}`, (checked) => {
      this.settings.audioEnabled = checked;
    });

    this.syncers.push(() => {
      const pct = clamp(
        Math.round((this.settings.sensitivity / MOUSE_SENSITIVITY_DEFAULT) * 100),
        SENS_MIN_PCT,
        SENS_MAX_PCT,
      );
      sens.value = String(pct);
      sens.setAttribute('aria-valuetext', `${(pct / 100).toFixed(2)} times`);
      sensValue.textContent = `${(pct / 100).toFixed(2)}\u00d7`;
      motion.checked = this.settings.reduceMotion;
      audio.checked = this.settings.audioEnabled;
    });

    return wrap;
  }

  /** A single checkbox row appended to `wrap`. */
  private makeToggle(
    wrap: HTMLElement,
    label: string,
    id: string,
    apply: (checked: boolean) => void,
  ): HTMLInputElement {
    const field = el('div', 'field');
    const text = el('label', 'field-label', label);
    text.htmlFor = id;
    field.appendChild(text);

    const control = el('div', 'field-control');
    const box = el('input');
    box.type = 'checkbox';
    box.id = id;
    control.appendChild(box);
    field.appendChild(control);
    wrap.appendChild(field);

    const onChange = (): void => {
      apply(box.checked);
      this.emit();
    };
    box.addEventListener('change', onChange);
    this.cleanups.push(() => box.removeEventListener('change', onChange));
    return box;
  }

  /** Pushes the mutated settings out and re-syncs the other panel's widgets. */
  private emit(): void {
    this.syncSettings();
    this.onSettingsChanged?.(this.settings);
  }

  private syncSettings(): void {
    for (const sync of this.syncers) sync();
  }
}
