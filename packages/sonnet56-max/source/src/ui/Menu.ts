/** Title, controls, settings, pause and finish screens. */

import { formatTime, type Settings } from '../game/GameState.ts';
import { el, keycap, logo } from './dom.ts';

export type Panel = 'title' | 'controls' | 'settings' | 'pause' | 'finish' | 'none';

export interface MenuActions {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  restartRun(): void;
  quit(): void;
  fullscreen(): void;
  settingsChanged(): void;
  click(): void;
}

export interface Result {
  time: number;
  best: number | null;
  record: boolean;
  falls: number;
  sections: { name: string; time: number }[];
}

const CONTROLS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['MOUSE'], 'Look around'],
  [['SHIFT'], 'Sprint'],
  [['SPACE'], 'Jump — hold for height'],
  [['C', 'CTRL'], 'Slide'],
  [['E'], 'Vault or climb'],
  [['R'], 'Restart from checkpoint'],
  [['ESC'], 'Pause and free the mouse'],
];

export class Menu {
  readonly element = el('div', { class: 'menu' });
  private readonly settings: Settings;
  private readonly actions: MenuActions;
  private panel: Panel = 'none';
  private parent: Panel = 'title';
  private best: number | null = null;
  private result: Result | null = null;
  private notice = '';

  constructor(settings: Settings, actions: MenuActions) {
    this.settings = settings;
    this.actions = actions;
  }

  get current(): Panel {
    return this.panel;
  }

  setBest(best: number | null): void {
    this.best = best;
  }

  setNotice(notice: string): void {
    this.notice = notice;
    if (this.panel !== 'none') this.render();
  }

  showResult(result: Result): void {
    this.result = result;
    this.show('finish');
  }

  show(panel: Panel): void {
    // Controls and settings return to whichever screen opened them.
    if (panel === 'controls' || panel === 'settings') {
      if (this.panel === 'title' || this.panel === 'pause') this.parent = this.panel;
    }
    this.panel = panel;
    this.notice = '';
    this.render();
  }

  /** Back out of a sub-panel; returns false if there was nothing to close. */
  back(): boolean {
    if (this.panel !== 'controls' && this.panel !== 'settings') return false;
    this.show(this.parent);
    return true;
  }

  private button(label: string, action: () => void, kind = ''): HTMLButtonElement {
    const button = el('button', { type: 'button', class: `button ${kind}`.trim() }, label);
    button.addEventListener('click', () => {
      this.actions.click();
      action();
    });
    return button;
  }

  private render(): void {
    this.element.className = `menu menu-${this.panel}`;
    this.element.hidden = this.panel === 'none';
    if (this.panel === 'none') {
      this.element.replaceChildren();
      return;
    }
    const build = {
      title: () => this.title(),
      controls: () => this.controls(),
      settings: () => this.settingsPanel(),
      pause: () => this.pause(),
      finish: () => this.finish(),
    };
    const card = el('div', { class: 'card', role: 'dialog' }, ...build[this.panel]());
    if (this.notice) card.append(el('p', { class: 'notice', role: 'alert' }, this.notice));
    this.element.replaceChildren(card);
    card.querySelector<HTMLButtonElement>('button.primary')?.focus({ preventScroll: true });
  }

  private title(): Node[] {
    return [
      el('div', { class: 'eyebrow' }, 'DELIVERY 07 · HARBOR RELAY'),
      el('h1', { class: 'wordmark' }, logo(), 'VERMILION'),
      el('p', { class: 'tagline' }, 'Six rooftops. One package. Follow the red.'),
      el(
        'div',
        { class: 'stack' },
        this.button('Start run', () => this.actions.start(), 'primary'),
        this.button('Controls', () => this.show('controls')),
        this.button('Settings', () => this.show('settings')),
      ),
      el('div', { class: 'quick' }, this.sensitivitySetting(), this.motionSetting()),
      el(
        'div',
        { class: 'best-line' },
        this.best === null ? 'No delivery on record' : el('span', {}, 'Best time ', el('b', {}, formatTime(this.best))),
      ),
    ];
  }

  private controls(): Node[] {
    return [
      el('h2', {}, 'Controls'),
      el('dl', { class: 'controls' }, ...CONTROLS.flatMap(([keys, label]) => [el('dt', {}, ...keys.map(keycap)), el('dd', {}, label)])),
      el(
        'ul',
        { class: 'tips' },
        el('li', {}, el('b', {}, 'Wall run: '), 'jump alongside a tall wall and keep holding W. Space kicks off.'),
        el('li', {}, el('b', {}, 'Ledges: '), 'face a ledge and hold W while airborne to pull yourself up.'),
        el('li', {}, el('b', {}, 'Flow: '), 'slides add speed, and jumping out of one keeps it.'),
      ),
      this.button('Back', () => this.back(), 'primary'),
    ];
  }

  private slider(label: string, min: number, max: number, step: number, value: number, format: (v: number) => string, apply: (v: number) => void): HTMLElement {
    const output = el('output', {}, format(value));
    const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label });
    input.value = String(value);
    input.addEventListener('input', () => {
      apply(Number(input.value));
      output.textContent = format(Number(input.value));
      this.actions.settingsChanged();
    });
    return el('label', { class: 'setting' }, el('span', {}, label), input, output);
  }

  private choice(label: string, options: [string, boolean][], value: boolean, apply: (v: boolean) => void): HTMLElement {
    const group = el('div', { class: 'segmented', role: 'group', 'aria-label': label });
    for (const [name, option] of options) {
      const button = el('button', { type: 'button', 'aria-pressed': String(option === value) }, name);
      button.addEventListener('click', () => {
        this.actions.click();
        apply(option);
        this.actions.settingsChanged();
        // Update in place, so keyboard focus stays on the control just used.
        for (const other of group.children) other.setAttribute('aria-pressed', String(other === button));
      });
      group.append(button);
    }
    return el('div', { class: 'setting' }, el('span', {}, label), group);
  }

  private sensitivitySetting(): HTMLElement {
    const s = this.settings;
    return this.slider('Mouse sensitivity', 0.2, 3, 0.05, s.sensitivity, (v) => `${v.toFixed(2)}×`, (v) => (s.sensitivity = v));
  }

  private motionSetting(): HTMLElement {
    const s = this.settings;
    return this.choice('Camera motion', [['Full', false], ['Reduced', true]], s.reducedMotion, (v) => (s.reducedMotion = v));
  }

  private settingsPanel(): Node[] {
    const s = this.settings;
    return [
      el('h2', {}, 'Settings'),
      this.sensitivitySetting(),
      this.slider('Field of view', 58, 92, 1, s.fov, (v) => `${v}°`, (v) => (s.fov = v)),
      this.motionSetting(),
      this.slider('Volume', 0, 1, 0.05, s.volume, (v) => `${Math.round(v * 100)}%`, (v) => (s.volume = v)),
      this.choice('Music', [['On', true], ['Off', false]], s.music, (v) => (s.music = v)),
      el(
        'div',
        { class: 'setting' },
        el('span', {}, 'Display'),
        this.button('Toggle fullscreen', () => this.actions.fullscreen(), 'small'),
      ),
      el('p', { class: 'footnote' }, 'In fullscreen, Chrome and Edge also stop Ctrl+W from closing the tab mid-slide.'),
      this.button('Back', () => this.back(), 'primary'),
    ];
  }

  private pause(): Node[] {
    return [
      el('h2', {}, 'Paused'),
      el(
        'div',
        { class: 'stack' },
        this.button('Resume', () => this.actions.resume(), 'primary'),
        this.button('Restart from checkpoint', () => this.actions.restartCheckpoint()),
        this.button('Restart run', () => this.actions.restartRun()),
        this.button('Controls', () => this.show('controls')),
        this.button('Settings', () => this.show('settings')),
        this.button('Main menu', () => this.actions.quit(), 'quiet'),
      ),
    ];
  }

  private finish(): Node[] {
    const result = this.result!;
    let previous = 0;
    const rows = result.sections.map((section, i) => {
      const split = section.time - previous;
      previous = section.time;
      return el('tr', {}, el('td', {}, String(i + 1).padStart(2, '0')), el('td', {}, section.name), el('td', {}, formatTime(split)));
    });
    return [
      el('div', { class: 'eyebrow' }, 'PACKAGE DELIVERED'),
      el('h2', { class: 'complete' }, 'LEVEL COMPLETE'),
      el('div', { class: 'final-time' }, formatTime(result.time)),
      el(
        'div',
        { class: 'best-line' },
        result.record ? el('em', {}, 'NEW BEST') : null,
        el('span', {}, 'Best time ', el('b', {}, formatTime(result.best ?? result.time))),
        el('span', {}, result.falls === 0 ? 'No falls' : `${result.falls} ${result.falls === 1 ? 'fall' : 'falls'}`),
      ),
      el('table', { class: 'splits' }, el('tbody', {}, ...rows)),
      el(
        'div',
        { class: 'row' },
        this.button('Restart', () => this.actions.restartRun(), 'primary'),
        this.button('Main menu', () => this.actions.quit()),
      ),
    ];
  }
}
