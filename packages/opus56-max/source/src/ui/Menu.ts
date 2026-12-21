import { formatDelta, formatTime, type BestRun, type RunResult } from '../game/GameState.ts';
import { SENSITIVITY_RANGE, type Settings } from '../game/Settings.ts';
import type { Level } from '../world/Level.ts';
import { chevrons, el, keycaps } from './dom.ts';
import { RouteProfile } from './RouteProfile.ts';

export interface MenuActions {
  start: () => void;
  resume: () => void;
  restartFromCheckpoint: () => void;
  restartRun: () => void;
  quit: () => void;
  /** Called for every change, with the settings object already updated. */
  settingsChanged: () => void;
  click: () => void;
}

export type MenuView = 'loading' | 'main' | 'controls' | 'pause' | 'finish' | 'error';

const CONTROLS: readonly (readonly [action: string, keys: readonly string[], joiner?: string])[] = [
  ['Move', ['W', 'A', 'S', 'D'], ''],
  ['Look', ['Mouse']],
  ['Sprint', ['Shift']],
  ['Jump, leap off a wall', ['Space']],
  ['Slide', ['Ctrl', 'C']],
  ['Vault, grab', ['E']],
  ['Back to checkpoint', ['R']],
  ['Pause', ['Esc']],
];

const TIPS: readonly (readonly [title: string, text: string])[] = [
  ['Wall run', 'Jump at a long wall at an angle and keep holding W.'],
  ['Climb', 'Jump at a ledge and keep holding W.'],
  ['Momentum', 'Keep moving and chain your moves. The red line under the clock shows how fast you can go.'],
];

/**
 * One sheet of paper that slides in from the left for every menu. Its stepped
 * edge is cut in CSS; this class only decides what is written on it.
 */
export class Menu {
  readonly element: HTMLElement;
  private readonly views = new Map<MenuView, HTMLElement>();
  private readonly settings: Settings;
  private readonly actions: MenuActions;
  private readonly level: Level;
  private readonly loadingProfile: RouteProfile;
  private readonly mainBest = el('p', 'best');
  private readonly pauseTime = el('p', 'pause-time');
  private readonly refreshers: (() => void)[] = [];
  private view: MenuView = 'loading';
  private behindControls: MenuView = 'main';

  constructor(level: Level, settings: Settings, actions: MenuActions) {
    this.level = level;
    this.settings = settings;
    this.actions = actions;
    this.loadingProfile = new RouteProfile(level.route, { track: true });
    this.loadingProfile.setProgress(0);
    this.element = el('div', 'sheet');
    this.addView('loading', this.title(this.loadingProfile), el('p', 'loading-text', 'Loading'));
    this.addView('main', ...this.buildMain());
    this.addView('controls', ...this.buildControls());
    this.addView('pause', ...this.buildPause());
    this.addView('finish');
    this.addView('error');
    this.show('loading');
  }

  get current(): MenuView | null {
    return this.element.classList.contains('is-open') ? this.view : null;
  }

  /** Width of the strip on the left that the open sheet hides, in pixels. */
  get coveredWidth(): number {
    return this.current ? (this.views.get(this.view)?.offsetWidth ?? 0) : 0;
  }

  show(view: MenuView): void {
    this.view = view;
    for (const refresh of this.refreshers) refresh();
    for (const [name, element] of this.views) element.hidden = name !== view;
    this.element.dataset['view'] = view;
    this.element.classList.add('is-open');
    this.element.inert = false;
    const first = this.views.get(view)?.querySelector<HTMLElement>('[data-first]');
    // Enter works at once, without drawing a focus ring nobody asked for.
    first?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  }

  hide(): void {
    this.element.classList.remove('is-open');
    this.element.inert = true;
  }

  /** Handles Esc. Returns false when the game should react to it instead. */
  back(): boolean {
    if (this.current !== 'controls') return false;
    this.show(this.behindControls);
    return true;
  }

  setProgress(share: number): void {
    this.loadingProfile.setProgress(share);
  }

  setBest(best: BestRun | null): void {
    this.mainBest.replaceChildren(
      ...(best ? ['Best time ', el('strong', '', formatTime(best.time))] : ['Reach the red gate as fast as you can.']),
    );
  }

  setPauseTime(time: number, place: string): void {
    this.pauseTime.replaceChildren(el('strong', '', formatTime(time)), ` ${place}`);
  }

  /** Shows that the browser is still handing over the mouse. */
  setWaiting(waiting: boolean): void {
    this.element.classList.toggle('is-waiting', waiting);
  }

  showFinish(result: RunResult, splits: readonly number[]): void {
    const { time, falls, previousBest, isRecord } = result;
    const best = previousBest ? Math.min(previousBest.time, time) : time;
    const verdict = isRecord
      ? previousBest
        ? `New best time, ${formatDelta(time - previousBest.time)}`
        : 'First best time set'
      : `Best time ${formatTime(best)}, ${formatDelta(time - best)}`;

    const rows = this.level.checkpoints.map((checkpoint, i) => ({
      name: (i === 0 ? this.level.spawn : (this.level.checkpoints[i - 1] ?? checkpoint)).name,
      at: splits[i],
      before: previousBest?.splits[i],
    }));
    const last = this.level.checkpoints.at(-1);
    if (last) rows.push({ name: last.name, at: time, before: previousBest?.time });
    const body = el('tbody');
    for (const { name, at, before } of rows) {
      const delta = at !== undefined && typeof before === 'number' && before > 0 ? at - before : null;
      const change = el('td', delta !== null && delta > 0 ? 'is-behind' : '', delta === null ? '' : formatDelta(delta));
      const heading = el('th', '', name);
      heading.scope = 'row';
      body.append(el('tr', '', heading, el('td', '', at === undefined ? '' : formatTime(at)), change));
    }

    const caption = el(
      'caption',
      '',
      el('span', '', 'Clock at the end of each section'),
      el('span', '', falls === 0 ? 'No falls' : falls === 1 ? '1 fall' : `${falls} falls`),
    );
    const profile = new RouteProfile(this.level.route);
    const view = this.views.get('finish') as HTMLElement;
    view.replaceChildren(
      el('h1', 'headline', 'LEVEL COMPLETE'),
      profile.element,
      el(
        'div',
        'result',
        el('p', 'result-time', formatTime(time)),
        el('p', isRecord ? 'result-verdict is-record' : 'result-verdict', verdict),
      ),
      el('table', 'splits', caption, body),
      el(
        'div',
        'buttons',
        this.primary('Restart', this.actions.restartRun),
        this.secondary('Main menu', this.actions.quit),
      ),
    );
    this.show('finish');
  }

  showError(title: string, text: string, retry: string | null): void {
    const view = this.views.get('error') as HTMLElement;
    view.replaceChildren(
      el('h1', 'headline', title),
      el('p', 'error-text', text),
      retry ? el('div', 'buttons', this.primary(retry, () => window.location.reload())) : '',
    );
    this.show('error');
  }

  // ----------------------------------------------------------------- views

  private addView(name: MenuView, ...children: Node[]): void {
    const view = el('section', `view view-${name}`, ...children);
    view.hidden = true;
    this.views.set(name, view);
    this.element.append(view);
  }

  private title(profile: RouteProfile): HTMLElement {
    return el('header', 'title', el('h1', 'wordmark', 'PARAPET'), profile.element as unknown as Node);
  }

  private buildMain(): Node[] {
    return [
      this.title(new RouteProfile(this.level.route)),
      this.mainBest,
      el(
        'div',
        'buttons',
        this.primary('Start Game', this.actions.start),
        this.secondary('Controls', () => this.openControls('main')),
      ),
      this.buildSettings(),
    ];
  }

  private buildPause(): Node[] {
    return [
      el('h1', 'headline', 'Paused'),
      this.pauseTime,
      el(
        'div',
        'buttons',
        this.primary('Resume', this.actions.resume),
        this.secondary('Restart from checkpoint', this.actions.restartFromCheckpoint),
        this.secondary('Restart run', this.actions.restartRun),
        this.secondary('Controls', () => this.openControls('pause')),
        this.secondary('Quit to menu', this.actions.quit),
      ),
      this.buildSettings(),
    ];
  }

  private openControls(from: MenuView): void {
    this.behindControls = from;
    this.show('controls');
  }

  private buildControls(): Node[] {
    const list = el('dl', 'controls');
    for (const [action, keys, joiner] of CONTROLS) {
      list.append(el('div', '', el('dt', '', action), el('dd', '', keycaps(keys, joiner ?? 'or'))));
    }
    const tips = el('dl', 'tips');
    for (const [title, text] of TIPS) tips.append(el('div', '', el('dt', '', title), el('dd', '', text)));
    return [
      el('h1', 'headline', 'Controls'),
      list,
      el(
        'p',
        'footnote',
        'Hold R to restart the whole run.',
        el('br'),
        'In a window or Firefox, use C: Ctrl+W closes tabs.',
      ),
      tips,
      el('div', 'buttons', this.primary('Back', () => this.show(this.behindControls))),
    ];
  }

  private buildSettings(): HTMLElement {
    const { settings } = this;
    return el(
      'div',
      'settings',
      this.slider('Mouse sensitivity', SENSITIVITY_RANGE, (value) => value.toFixed(2), {
        read: () => settings.sensitivity,
        write: (value) => (settings.sensitivity = value),
      }),
      this.choice('Camera motion', [['full', 'Full'], ['reduced', 'Reduced']] as const, {
        read: () => settings.cameraMotion,
        write: (value) => (settings.cameraMotion = value),
      }),
      this.slider('Sound', { min: 0, max: 1, step: 0.05 }, (value) => `${Math.round(value * 100)}%`, {
        read: () => settings.volume,
        write: (value) => (settings.volume = value),
      }),
      this.choice('Fullscreen', [['on', 'On'], ['off', 'Off']] as const, {
        read: () => (settings.fullscreen ? 'on' : 'off'),
        write: (value) => (settings.fullscreen = value === 'on'),
      }),
    );
  }

  // ---------------------------------------------------------------- pieces

  private button(className: string, label: string, action: () => void): HTMLButtonElement {
    const button = el('button', className, el('span', '', label));
    button.type = 'button';
    button.addEventListener('click', () => {
      this.actions.click();
      action();
    });
    return button;
  }

  private primary(label: string, action: () => void): HTMLButtonElement {
    const button = this.button('button-primary', label, action);
    button.append(chevrons());
    button.dataset['first'] = '';
    return button;
  }

  private secondary(label: string, action: () => void): HTMLButtonElement {
    return this.button('button-secondary', label, action);
  }

  private slider(
    label: string,
    range: { min: number; max: number; step: number },
    format: (value: number) => string,
    setting: { read: () => number; write: (value: number) => void },
  ): HTMLElement {
    const input = el('input');
    input.type = 'range';
    input.min = String(range.min);
    input.max = String(range.max);
    input.step = String(range.step);
    const output = el('output');
    const refresh = (): void => {
      const value = setting.read();
      input.value = String(value);
      output.textContent = format(value);
      input.style.setProperty('--fill', String((value - range.min) / (range.max - range.min)));
    };
    input.addEventListener('input', () => {
      setting.write(Number(input.value));
      refresh();
      this.actions.settingsChanged();
    });
    this.refreshers.push(refresh);
    refresh();
    return el('label', 'setting', el('span', 'setting-name', label), input, output);
  }

  private choice<T extends string>(
    label: string,
    options: readonly (readonly [value: T, text: string])[],
    setting: { read: () => T; write: (value: T) => void },
  ): HTMLElement {
    const name = `choice-${this.refreshers.length}`;
    const title = el('span', 'setting-name', label);
    title.id = `${name}-label`;
    const picker = el('div', 'choice');
    picker.setAttribute('role', 'radiogroup');
    picker.setAttribute('aria-labelledby', title.id);
    const inputs = options.map(([value, text]) => {
      const input = el('input');
      input.type = 'radio';
      input.name = name;
      input.value = value;
      input.addEventListener('change', () => {
        setting.write(value);
        this.actions.click();
        this.actions.settingsChanged();
      });
      picker.append(el('label', '', input, el('span', '', text)));
      return input;
    });
    this.refreshers.push(() => {
      for (const input of inputs) input.checked = input.value === setting.read();
    });
    return el('div', 'setting', title, picker);
  }
}
