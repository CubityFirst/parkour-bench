/**
 * ROOFTOP FLOW - menu screens (main, pause, level complete, click-to-resume) and the Controls / Settings sub-panels.
 *
 * One `.menu` overlay lives inside the menu root. Every screen is a freshly built `.menu-panel` (so the CSS
 * entrance animation replays and no stale state survives). Settings widgets bind live to the SettingsStore:
 * a single store subscription refreshes whichever controls are currently on screen.
 *
 * Contract with the game loop (main.ts):
 *  - Button callbacks run synchronously inside the click handler (user gesture for audio unlock / pointer lock).
 *  - The menu never hides itself after a callback; main.ts calls hide() / show*() as it sees fit.
 *  - Escape is only consumed inside the Controls / Settings sub-panels (acts as Back). On the top-level screens the
 *    key is untouched so main.ts keeps full control of it.
 */
import type { SettingsStore } from '../game/Settings';
import type { GameSettings } from '../types';
import { formatTime } from '../utils/math';
import { el, keycap } from './dom';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartLevel(): void;
  onQuitToMenu(): void;
}

type Screen = 'main' | 'pause' | 'finish' | 'resume' | 'controls' | 'settings';

/** The top-level screen a sub-panel returns to with Back. */
type TopState =
  | { kind: 'main'; best: number | null }
  | { kind: 'pause'; time: number; checkpoint: string }
  | { kind: 'finish'; time: number; best: number | null; isNewBest: boolean }
  | { kind: 'resume' };

type SettingsListener = (s: Readonly<GameSettings>) => void;

interface SliderSpec {
  label: string;
  min: number;
  max: number;
  step: number;
  /** Settings value -> slider position. */
  read(s: Readonly<GameSettings>): number;
  /** Slider position -> settings patch. */
  write(v: number): Partial<GameSettings>;
  format(v: number): string;
}

const SENSITIVITY: SliderSpec = {
  label: 'MOUSE SENSITIVITY',
  min: 0.2,
  max: 3,
  step: 0.1,
  read: (s) => s.sensitivity,
  write: (v) => ({ sensitivity: v }),
  format: (v) => v.toFixed(1),
};

const FOV: SliderSpec = {
  label: 'FIELD OF VIEW',
  min: 60,
  max: 100,
  step: 1,
  read: (s) => s.fov,
  write: (v) => ({ fov: v }),
  format: (v) => `${Math.round(v)}°`,
};

const VOLUME: SliderSpec = {
  label: 'MASTER VOLUME',
  min: 0,
  max: 100,
  step: 1,
  read: (s) => Math.round(s.volume * 100),
  write: (v) => ({ volume: v / 100 }),
  format: (v) => `${Math.round(v)}%`,
};

/** Controls table. Each row is a list of alternative key groups (shown with a "/" between them). */
const CONTROL_ROWS: ReadonlyArray<{ keys: readonly (readonly string[])[]; action: string }> = [
  { keys: [['W', 'A', 'S', 'D']], action: 'Move' },
  { keys: [['Mouse']], action: 'Look around' },
  { keys: [['Shift']], action: 'Sprint' },
  { keys: [['Space']], action: 'Jump (hold for higher)' },
  { keys: [['Ctrl'], ['C']], action: 'Slide' },
  { keys: [['E']], action: 'Vault / interact' },
  { keys: [['R']], action: 'Restart from checkpoint' },
  { keys: [['Esc']], action: 'Pause / unlock mouse' },
];

const TIPS: ReadonlyArray<{ title: string; text: string }> = [
  {
    title: 'WALL RUNS',
    text: 'Red walls can be run. Hit one at speed while airborne, nearly parallel to it, and jump to kick off.',
  },
  {
    title: 'LEDGE GRABS',
    text: 'Jump at a ledge and you will pull yourself up. Press E to vault low obstacles without losing pace.',
  },
  {
    title: 'MOMENTUM',
    text: 'Keep sprinting: speed builds the longer you run. Slide under obstacles and chain moves instead of stopping.',
  },
];

export class Menu {
  private readonly container: HTMLElement;
  private panel: HTMLElement | null = null;
  /** Currently displayed screen (null = hidden). */
  private screen: Screen | null = null;
  private top: TopState | null = null;
  /** Refresh functions of the settings widgets that are currently on screen. */
  private bindings: SettingsListener[] = [];
  private pendingFocus: string | null = null;
  private uid = 0;
  private escHandled = false;
  private disposed = false;
  private readonly unsubscribe: () => void;

  constructor(
    root: HTMLElement,
    private readonly settings: SettingsStore,
    private readonly callbacks: MenuCallbacks,
  ) {
    this.container = el('div', 'menu');
    this.container.setAttribute('role', 'dialog');
    this.container.setAttribute('aria-modal', 'true');
    this.container.setAttribute('aria-label', 'ROOFTOP FLOW menu');
    root.appendChild(this.container);

    this.unsubscribe = settings.subscribe((s) => {
      for (const fn of this.bindings) fn(s);
    });

    this.container.addEventListener('click', this.onContainerClick);
    this.container.addEventListener('keydown', this.onContainerKeyDown);
    // Capture phase on window: runs before any game-level Escape handling, so a sub-panel's Back wins.
    window.addEventListener('keydown', this.onWindowKeyDown, true);
    window.addEventListener('keyup', this.onWindowKeyUp, true);
  }

  get visible(): boolean {
    return this.screen !== null;
  }

  /* ------------------------------------------------------------------------------------------------ */
  /*  Public screens                                                                                   */
  /* ------------------------------------------------------------------------------------------------ */

  showMain(bestTime: number | null): void {
    this.open({ kind: 'main', best: bestTime });
  }

  showPause(runTime: number, checkpointLabel: string): void {
    this.open({ kind: 'pause', time: runTime, checkpoint: checkpointLabel });
  }

  showFinish(time: number, bestTime: number | null, isNewBest: boolean): void {
    this.open({ kind: 'finish', time, best: bestTime, isNewBest });
  }

  /** "CLICK TO RESUME": shown when pointer lock could not be re-acquired. A click anywhere resumes. */
  showResumePrompt(): void {
    this.open({ kind: 'resume' });
  }

  hide(): void {
    if (this.disposed) return;
    this.panel?.remove();
    this.panel = null;
    this.bindings = [];
    this.screen = null;
    this.top = null;
    this.pendingFocus = null;
    this.container.className = 'menu';
    this.container.removeAttribute('data-screen');
  }

  dispose(): void {
    if (this.disposed) return;
    this.hide();
    this.disposed = true;
    this.unsubscribe();
    this.container.removeEventListener('click', this.onContainerClick);
    this.container.removeEventListener('keydown', this.onContainerKeyDown);
    window.removeEventListener('keydown', this.onWindowKeyDown, true);
    window.removeEventListener('keyup', this.onWindowKeyUp, true);
    this.container.remove();
  }

  /* ------------------------------------------------------------------------------------------------ */
  /*  Navigation                                                                                       */
  /* ------------------------------------------------------------------------------------------------ */

  private open(state: TopState): void {
    if (this.disposed) return;
    this.top = state;
    this.pendingFocus = null;
    this.renderTop();
  }

  private renderTop(): void {
    const t = this.top;
    if (!t) return;
    switch (t.kind) {
      case 'main':
        return this.renderMain(t.best);
      case 'pause':
        return this.renderPause(t.time, t.checkpoint);
      case 'finish':
        return this.renderFinish(t.time, t.best, t.isNewBest);
      case 'resume':
        return this.renderResume();
    }
  }

  private openSub(screen: 'controls' | 'settings'): void {
    if (screen === 'controls') this.renderControls();
    else this.renderSettings();
  }

  /** Back from a sub-panel: re-render the top-level screen and put focus on the button that opened the sub-panel. */
  private back(): void {
    const from = this.screen;
    this.pendingFocus = from === 'controls' || from === 'settings' ? from : null;
    this.renderTop();
  }

  /** Replace the current panel with a fresh one; returns it. */
  private mount(screen: Screen, layout: 'left' | 'center', modifier = ''): HTMLElement {
    this.panel?.remove();
    this.bindings = [];
    const panel = el('div', modifier ? `menu-panel ${modifier}` : 'menu-panel');
    this.screen = screen;
    this.container.className = `menu is-open menu--${layout}`;
    this.container.setAttribute('data-screen', screen);
    this.container.appendChild(panel);
    this.panel = panel;
    return panel;
  }

  /** Move keyboard focus to the requested control (or the screen's default) once the panel is built. */
  private settle(panel: HTMLElement): void {
    let target: HTMLElement | null = null;
    if (this.pendingFocus) target = panel.querySelector<HTMLElement>(`[data-focus="${this.pendingFocus}"]`);
    target ??= panel.querySelector<HTMLElement>('[data-autofocus]');
    this.pendingFocus = null;
    target?.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------------------------------ */
  /*  Screens                                                                                          */
  /* ------------------------------------------------------------------------------------------------ */

  private renderMain(best: number | null): void {
    const p = this.mount('main', 'left', 'menu-panel--main');

    const title = el('h1', 'menu-title');
    title.append(el('span', '', 'ROOFTOP'), document.createTextNode(' '), el('span', 'accent', 'FLOW'));
    p.append(title, el('p', 'menu-tagline', 'Run the skyline. Keep your momentum.'));

    const start = this.button('START GAME', () => this.callbacks.onStart(), { primary: true, focus: 'start' });
    start.setAttribute('data-autofocus', '');
    const row = el('div', 'menu-row');
    row.append(
      this.button('CONTROLS', () => this.openSub('controls'), { focus: 'controls' }),
      this.button('SETTINGS', () => this.openSub('settings'), { focus: 'settings' }),
    );
    const actions = el('div', 'menu-stack menu-actions');
    actions.append(start, row);
    p.appendChild(actions);

    if (best !== null) {
      const sec = el('div', 'menu-section');
      sec.appendChild(this.stat('BEST TIME', formatTime(best)));
      p.appendChild(sec);
    }

    // The product spec wants sensitivity + camera motion directly on the first screen.
    const quick = el('div', 'menu-section menu-quick');
    quick.append(el('div', 'menu-eyebrow', 'QUICK SETTINGS'), this.slider(SENSITIVITY), this.reduceMotionToggle());
    p.appendChild(quick);

    this.settle(p);
  }

  private renderPause(time: number, checkpoint: string): void {
    const p = this.mount('pause', 'left', 'menu-panel--pause');
    p.append(el('div', 'menu-eyebrow', 'ROOFTOP FLOW'), el('h2', 'menu-heading', 'PAUSED'));

    const stats = el('div', 'menu-stats');
    stats.append(this.stat('TIME', formatTime(time)), this.stat('CHECKPOINT', checkpoint === '' ? 'Start' : checkpoint));
    p.appendChild(stats);

    const resume = this.button('RESUME', () => this.callbacks.onResume(), { primary: true, focus: 'resume' });
    resume.setAttribute('data-autofocus', '');
    const row = el('div', 'menu-row');
    row.append(
      this.button('CONTROLS', () => this.openSub('controls'), { focus: 'controls' }),
      this.button('SETTINGS', () => this.openSub('settings'), { focus: 'settings' }),
    );
    const stack = el('div', 'menu-stack');
    stack.append(
      resume,
      this.button('RESTART FROM CHECKPOINT', () => this.callbacks.onRestartCheckpoint()),
      this.button('RESTART LEVEL', () => this.callbacks.onRestartLevel()),
      row,
      this.button('QUIT TO MENU', () => this.callbacks.onQuitToMenu()),
    );
    p.appendChild(stack);
    this.settle(p);
  }

  private renderFinish(time: number, best: number | null, isNewBest: boolean): void {
    const p = this.mount('finish', 'center', 'menu-panel--center menu-panel--finish');
    p.append(el('div', 'menu-eyebrow', 'ROOFTOP FLOW'), el('h2', 'menu-heading', 'LEVEL COMPLETE'));

    const big = el('div', 'menu-bigtime', formatTime(time));
    p.appendChild(big);
    if (isNewBest) p.appendChild(el('div', 'badge', 'NEW BEST'));

    // A new best is by definition this run's time, whichever way the caller ordered save and display.
    const shownBest = isNewBest ? time : (best ?? time);
    const stats = el('div', 'menu-stats');
    stats.appendChild(this.stat('BEST TIME', formatTime(shownBest)));
    p.appendChild(stats);

    const again = this.button('RESTART', () => this.callbacks.onRestartLevel(), { primary: true, focus: 'restart' });
    again.setAttribute('data-autofocus', '');
    const stack = el('div', 'menu-stack');
    stack.append(again, this.button('MAIN MENU', () => this.callbacks.onQuitToMenu(), { focus: 'menu' }));
    p.appendChild(stack);
    this.settle(p);
  }

  private renderResume(): void {
    const p = this.mount('resume', 'center', 'menu-panel--resume');
    p.setAttribute('role', 'button');
    p.tabIndex = 0;
    p.setAttribute('data-autofocus', '');
    p.append(
      el('div', 'resume-dot'),
      el('div', 'resume-title', 'CLICK TO RESUME'),
      el('div', 'resume-sub', 'Mouse control was released'),
    );
    this.settle(p);
  }

  private renderControls(): void {
    const p = this.mount('controls', 'left', 'menu-panel--wide');
    p.append(el('div', 'menu-eyebrow', 'ROOFTOP FLOW'), el('h2', 'menu-heading', 'CONTROLS'));

    const grid = el('div', 'controls-grid');

    const table = el('table', 'key-table');
    const body = el('tbody');
    for (const row of CONTROL_ROWS) {
      const tr = el('tr');
      const th = el('th');
      th.scope = 'row';
      const keys = el('span', 'key-keys');
      row.keys.forEach((group, gi) => {
        if (gi > 0) keys.appendChild(el('span', 'key-sep', '/'));
        for (const k of group) keys.appendChild(keycap(k));
      });
      th.appendChild(keys);
      tr.append(th, el('td', '', row.action));
      body.appendChild(tr);
    }
    table.appendChild(body);

    const tips = el('ul', 'tips');
    for (const tip of TIPS) {
      const li = el('li', 'tip');
      li.append(el('b', '', tip.title), document.createTextNode(tip.text));
      tips.appendChild(li);
    }
    grid.append(table, tips);
    p.appendChild(grid);

    const back = this.backButton();
    back.setAttribute('data-autofocus', '');
    p.appendChild(back);
    this.settle(p);
  }

  private renderSettings(): void {
    const p = this.mount('settings', 'left', 'menu-panel--settings');
    p.append(el('div', 'menu-eyebrow', 'ROOFTOP FLOW'), el('h2', 'menu-heading', 'SETTINGS'));

    const fields = el('div', 'menu-fields');
    const sens = this.slider(SENSITIVITY);
    sens.querySelector('input')?.setAttribute('data-autofocus', '');
    fields.append(sens, this.slider(FOV), this.slider(VOLUME), this.reduceMotionToggle());
    p.append(fields, this.backButton());
    this.settle(p);
  }

  /* ------------------------------------------------------------------------------------------------ */
  /*  Widgets                                                                                          */
  /* ------------------------------------------------------------------------------------------------ */

  private button(
    label: string,
    onClick: () => void,
    opts: { primary?: boolean; focus?: string } = {},
  ): HTMLButtonElement {
    const b = el('button', opts.primary ? 'btn btn--primary' : 'btn');
    b.type = 'button';
    b.appendChild(el('span', 'btn-label', label));
    if (opts.primary) b.appendChild(el('span', 'btn-arrow'));
    if (opts.focus) b.setAttribute('data-focus', opts.focus);
    // Direct handler: callbacks run synchronously inside the user gesture.
    b.addEventListener('click', () => onClick());
    return b;
  }

  private backButton(): HTMLButtonElement {
    const b = this.button('BACK', () => this.back(), { focus: 'back' });
    b.classList.add('btn--back');
    return b;
  }

  /** Label / value line. */
  private stat(label: string, value: string): HTMLElement {
    const row = el('div', 'stat');
    row.append(el('span', 'stat-label', label), el('span', 'stat-value', value));
    return row;
  }

  /** Labelled range slider with a numeric readout, bound live to the settings store. */
  private slider(spec: SliderSpec): HTMLElement {
    const id = `rf-field-${++this.uid}`;
    const wrap = el('div', 'field');
    const head = el('div', 'field-head');
    const label = el('label', 'field-label', spec.label);
    label.htmlFor = id;
    const out = el('output', 'field-value');
    out.setAttribute('for', id);
    head.append(label, out);

    const input = el('input', 'slider');
    input.type = 'range';
    input.id = id;
    // min / max / step must be set before value, otherwise the browser clamps against the 0..100 defaults.
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);

    const refresh: SettingsListener = (s) => {
      const v = spec.read(s);
      if (Math.abs(Number(input.value) - v) > 1e-6) input.value = String(v);
      const text = spec.format(v);
      if (out.textContent !== text) out.textContent = text;
      input.setAttribute('aria-valuetext', text);
      input.style.setProperty('--fill', `${(((v - spec.min) / (spec.max - spec.min)) * 100).toFixed(2)}%`);
    };
    input.addEventListener('input', () => {
      const v = Number(input.value);
      if (Number.isFinite(v)) this.settings.set(spec.write(v));
    });
    this.bindings.push(refresh);
    refresh(this.settings.get());

    wrap.append(head, input);
    return wrap;
  }

  /** CAMERA MOTION switch ("Reduce camera motion"). A real checkbox (Space toggles) with a custom face. */
  private reduceMotionToggle(): HTMLElement {
    const label = el('label', 'toggle');
    const input = el('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');

    const text = el('span', 'toggle-text');
    text.append(el('span', 'field-label', 'CAMERA MOTION'), el('span', 'toggle-sub', 'Reduce camera motion'));
    label.append(input, text, el('span', 'switch-ui'));

    const refresh: SettingsListener = (s) => {
      if (input.checked !== s.reduceMotion) input.checked = s.reduceMotion;
      input.setAttribute('aria-checked', String(s.reduceMotion));
    };
    input.addEventListener('change', () => this.settings.set({ reduceMotion: input.checked }));
    this.bindings.push(refresh);
    refresh(this.settings.get());
    return label;
  }

  /* ------------------------------------------------------------------------------------------------ */
  /*  Events                                                                                           */
  /* ------------------------------------------------------------------------------------------------ */

  /** Click anywhere on the resume prompt resumes (any other screen: buttons handle their own clicks). */
  private readonly onContainerClick = (): void => {
    if (this.screen === 'resume') this.callbacks.onResume();
  };

  private readonly onContainerKeyDown = (e: KeyboardEvent): void => {
    if (this.screen === 'resume') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.callbacks.onResume();
      }
      return;
    }
    // Arrow keys walk through the buttons (sliders keep their arrow-key behaviour).
    const target = e.target;
    if (!(target instanceof HTMLButtonElement) || !this.panel) return;
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    const prev = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
    if (!next && !prev) return;
    const buttons = Array.from(this.panel.querySelectorAll<HTMLButtonElement>('button.btn'));
    const i = buttons.indexOf(target);
    if (i < 0) return;
    e.preventDefault();
    buttons[(i + (next ? 1 : buttons.length - 1)) % buttons.length]?.focus();
  };

  /**
   * Escape = Back, but only inside Controls / Settings. Swallowed completely (also the auto-repeat of the same
   * key press) so the game's own Escape handling does not see the press that merely closed a sub-panel.
   */
  private readonly onWindowKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    const inSub = this.screen === 'controls' || this.screen === 'settings';
    if (inSub || (this.escHandled && e.repeat)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (inSub) {
        this.escHandled = true;
        this.back();
      }
    }
  };

  private readonly onWindowKeyUp = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.escHandled = false;
  };
}
