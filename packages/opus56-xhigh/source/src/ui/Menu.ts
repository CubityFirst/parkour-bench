import { formatDelta, formatTime } from '../game/GameState.ts';
import type { RunResult } from '../game/GameState.ts';
import type { Settings, SettingsData } from '../game/Settings.ts';
import { el, keyCap } from './dom.ts';

export interface MenuActions {
  start(): void;
  resume(): void;
  restart(): void;
  quit(): void;
  click(): void;
}

type Screen = 'none' | 'loading' | 'main' | 'pause' | 'finish' | 'error';

const QUALITIES = ['auto', 'low', 'medium', 'high'] as const;

const CONTROLS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['MOUSE'], 'Look'],
  [['SHIFT'], 'Sprint (hold)'],
  [['SPACE'], 'Jump. Hold for height; press again on a wall to kick off'],
  [['C', 'CTRL'], 'Slide. Also softens a hard landing'],
  [['E'], 'Vault a low obstacle, grab a cable'],
  [['R'], 'Back to the last checkpoint. Hold to restart the run'],
  [['ESC'], 'Pause and free the mouse'],
];

/** Title, pause and finish screens, plus settings. All share one white panel. */
export class Menu {
  readonly root = el('div', { class: 'menu' });
  private readonly panel = el('section', { class: 'panel', attrs: { role: 'dialog', 'aria-label': 'Parapet' } });
  private readonly progress = el('span', { class: 'ledge-edge' });
  private readonly progressLabel = el('p', { class: 'loading-label', text: 'Loading', attrs: { role: 'status' } });
  private readonly settings: Settings;
  private readonly actions: MenuActions;
  private screen: Screen = 'none';
  private showingControls = false;
  private bestTime: number | null = null;
  private notice = '';

  constructor(settings: Settings, actions: MenuActions) {
    this.settings = settings;
    this.actions = actions;
    this.root.append(this.panel);
  }

  private open(screen: Screen, ...content: Node[]): void {
    this.screen = screen;
    this.root.dataset['screen'] = screen;
    this.panel.replaceChildren(...content);
    this.root.classList.add('is-open');
    // Start keyboard users on the main action.
    if (screen !== 'loading') this.panel.querySelector<HTMLButtonElement>('button.primary')?.focus({ preventScroll: true });
  }

  close(): void {
    this.screen = 'none';
    this.root.classList.remove('is-open');
    this.showingControls = false;
    this.notice = '';
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  /** The wordmark stands on a ledge whose red end is the launch edge. */
  private wordmark(): HTMLElement {
    return el('header', { class: 'wordmark' },
      el('h1', { text: 'Parapet' }),
      el('span', { class: 'ledge' }, this.progress),
    );
  }

  loading(): void {
    this.progress.style.transform = 'scaleX(0)';
    this.open('loading', this.wordmark(), this.progressLabel);
  }

  setProgress(done: number, label: string): void {
    this.progress.style.transform = `scaleX(${done})`;
    this.progressLabel.textContent = label;
  }

  error(message: string): void {
    this.open('error', this.wordmark(), el('p', { class: 'lead', text: message }));
  }

  main(best: number | null): void {
    this.bestTime = best;
    this.progress.style.transform = '';
    if (this.showingControls) {
      this.open('main', this.wordmark(), this.controls(() => this.main(best)));
      return;
    }
    this.open('main',
      this.wordmark(),
      el('p', { class: 'lead', text: best === null
        ? 'One line across the roofs. Follow the red and don\u2019t look down for long.'
        : `Best run ${formatTime(best)}` }),
      el('nav', { class: 'actions' },
        this.button('Start game', () => this.actions.start(), 'primary'),
        this.button('Controls', () => { this.showingControls = true; this.main(best); }),
      ),
      this.settingsBlock(),
    );
  }

  pause(time: number, notice = ''): void {
    this.notice = notice;
    if (this.showingControls) {
      this.open('pause', this.heading('Paused', formatTime(time)), this.controls(() => this.pause(time)));
      return;
    }
    this.open('pause',
      this.heading('Paused', formatTime(time)),
      el('p', { class: 'lead', text: this.notice, attrs: { role: 'status' } }),
      el('nav', { class: 'actions' },
        this.button('Resume', () => this.actions.resume(), 'primary'),
        this.button('Restart run', () => this.actions.restart()),
        this.button('Controls', () => { this.showingControls = true; this.pause(time); }),
        this.button('Main menu', () => this.actions.quit()),
      ),
      this.settingsBlock(),
    );
  }

  finish(result: RunResult, names: string[]): void {
    this.showingControls = false;
    const rows = names.map((name, i) => {
      const at = result.splits[i];
      const reference = result.isBest ? undefined : result.best.splits[i];
      const delta = at !== undefined && reference !== undefined ? at - reference : null;
      return el('tr', {},
        el('th', { text: name, attrs: { scope: 'row' } }),
        el('td', { text: at === undefined ? '\u2013' : formatTime(at) }),
        el('td', { class: delta !== null && delta <= 0 ? 'is-ahead' : '', text: delta === null ? '' : formatDelta(delta) }),
      );
    });
    let verdict = 'First clear. That is the time to beat.';
    if (result.previous !== null) {
      verdict = result.isBest
        ? `New best, by ${(result.previous - result.time).toFixed(2)} s`
        : `${formatDelta(result.time - result.best.time)} s on your best`;
    }
    this.open('finish',
      this.heading('Level complete', formatTime(result.time)),
      el('p', { class: 'lead', text: verdict, attrs: { role: 'status' } }),
      el('dl', { class: 'facts' },
        el('div', {}, el('dt', { text: 'Best time' }), el('dd', { text: formatTime(result.best.time) })),
        el('div', {}, el('dt', { text: 'Falls' }), el('dd', { text: String(result.falls) })),
      ),
      el('nav', { class: 'actions' },
        this.button('Restart', () => this.actions.restart(), 'primary'),
        this.button('Main menu', () => this.actions.quit()),
      ),
      el('table', { class: 'splits' }, el('tbody', {}, ...rows)),
    );
  }

  /** Redraws whichever screen is open, after a sub-page changed. */
  get current(): Screen {
    return this.screen;
  }

  private heading(title: string, value: string): HTMLElement {
    return el('header', { class: 'heading' },
      el('h2', { text: title }),
      el('p', { class: 'big-time', text: value }),
      el('span', { class: 'ledge' }, el('span', { class: 'ledge-edge' })),
    );
  }

  private button(label: string, action: () => void, kind = ''): HTMLButtonElement {
    const node = el('button', { class: kind, text: label, attrs: { type: 'button' } });
    node.addEventListener('click', () => {
      this.actions.click();
      action();
    });
    return node;
  }

  private controls(back: () => void): HTMLElement {
    return el('div', { class: 'controls' },
      el('dl', {}, ...CONTROLS.map(([keys, text]) => el('div', {},
        el('dt', {}, ...keys.map(keyCap)),
        el('dd', { text }),
      ))),
      el('p', { class: 'fine', text: 'In a browser window, Ctrl with W closes the tab. Use C to slide, or turn on full screen.' }),
      el('nav', { class: 'actions' }, this.button('Back', () => { this.showingControls = false; back(); }, 'primary')),
    );
  }

  // ---------------------------------------------------------------- settings

  private settingsBlock(): HTMLElement {
    const { data } = this.settings;
    return el('div', { class: 'settings' },
      this.slider('Mouse sensitivity', 'sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2)),
      this.slider('Field of view', 'fov', 55, 85, 1, (v) => `${v}\u00b0`),
      this.slider('Sound', 'volume', 0, 1, 0.05, (v) => (v === 0 ? 'Off' : `${Math.round(v * 100)}`)),
      this.choice('Camera motion', [['Full', !data.reduceMotion], ['Reduced', data.reduceMotion]],
        (i) => this.settings.set('reduceMotion', i === 1)),
      this.choice('Graphics', QUALITIES.map((q) => [q[0]!.toUpperCase() + q.slice(1), data.quality === q]),
        (i) => this.settings.set('quality', QUALITIES[i]!)),
      this.choice('Full screen', [['Off', !data.fullscreen], ['On', data.fullscreen]],
        (i) => this.settings.set('fullscreen', i === 1)),
    );
  }

  private slider(label: string, key: 'sensitivity' | 'fov' | 'volume', min: number, max: number, step: number, show: (v: number) => string): HTMLElement {
    const id = `set-${key}`;
    const value = this.settings.data[key];
    const input = el('input', { attrs: { id, type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) } });
    const output = el('output', { text: show(value), attrs: { for: id } });
    const paint = (v: number): void => input.style.setProperty('--fill', `${((v - min) / (max - min)) * 100}%`);
    paint(value);
    input.addEventListener('input', () => {
      const v = Number(input.value);
      this.settings.set(key, v as SettingsData[typeof key]);
      output.textContent = show(v);
      paint(v);
    });
    return el('div', { class: 'setting' }, el('label', { text: label, attrs: { for: id } }), input, output);
  }

  private choice(label: string, options: [string, boolean][], pick: (index: number) => void): HTMLElement {
    const group = el('div', { class: 'segments', attrs: { role: 'group', 'aria-label': label } });
    const buttons = options.map(([text, on], i) => {
      const b = el('button', { text, attrs: { type: 'button', 'aria-pressed': String(on) } });
      b.addEventListener('click', () => {
        this.actions.click();
        buttons.forEach((other, k) => other.setAttribute('aria-pressed', String(k === i)));
        pick(i);
      });
      return b;
    });
    group.append(...buttons);
    return el('div', { class: 'setting' }, el('span', { text: label }), group);
  }

  get best(): number | null {
    return this.bestTime;
  }
}
