/** Title, pause and finish screens. */
import { formatTime, type Settings } from '../game/GameState.ts';

export interface MenuActions {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  quit(): void;
  settings(s: Settings): void;
}

const CONTROLS: [string, string][] = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump (hold for height)'],
  ['C / Ctrl', 'Slide (hold for longer). C is recommended: browsers reserve Ctrl+W'],
  ['E', 'Vault'],
  ['R', 'Restart from checkpoint'],
  ['Esc / P', 'Pause'],
];

const TIPS: [string, string][] = [
  ['Wall run', 'Jump alongside a long wall, look along it and hold W. Jump again to kick off.'],
  ['Cable', 'Jump into the red cable to ride it. Jump or slide to let go.'],
  ['Springboard', 'Jump while standing on the red board for extra height.'],
];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent.appendChild(e);
  return e;
};

export class Menu {
  private readonly el: HTMLDivElement;
  private readonly actions: MenuActions;
  private settings: Settings;

  constructor(root: HTMLElement, settings: Settings, actions: MenuActions) {
    this.settings = { ...settings };
    this.actions = actions;
    this.el = el('div', 'menu hidden', root);
  }

  showMain(best: number | null): void {
    const panel = this.open('main');
    el('div', 'menu-kicker', panel, 'Rooftop courier');
    const title = el('h1', 'menu-title', panel, 'VERMILION');
    el('span', '', title, 'LINE');
    el('p', 'menu-lead', panel, 'Carry the package across the roofs to the red signal mast.');
    this.button(panel, 'Start Run', () => this.actions.start(), true);
    const toggle = this.button(panel, 'Controls', () => {
      const hidden = controls.classList.toggle('hidden');
      toggle.setAttribute('aria-expanded', String(!hidden));
    });
    toggle.setAttribute('aria-expanded', 'false');
    this.settingsBlock(panel);
    if (best !== null) el('div', 'menu-best', panel, `Best time ${formatTime(best)}`);
    const controls = this.controlsPanel();
  }

  showPause(): void {
    const panel = this.open('pause');
    el('h2', 'menu-heading', panel, 'Paused');
    this.button(panel, 'Resume', () => this.actions.resume(), true);
    this.button(panel, 'Restart from checkpoint', () => this.actions.restartCheckpoint());
    this.button(panel, 'Restart run', () => this.actions.start());
    this.button(panel, 'Main menu', () => this.actions.quit());
    this.settingsBlock(panel);
  }

  showFinish(time: number, best: number | null, isRecord: boolean): void {
    const panel = this.open('finish');
    el('h2', 'menu-heading', panel, 'LEVEL COMPLETE');
    el('div', 'menu-label', panel, 'Your time');
    el('div', 'menu-time', panel, formatTime(time));
    el('div', 'menu-best', panel, `Best time ${formatTime(best ?? time)}`);
    if (isRecord) el('div', 'menu-badge', panel, 'New record');
    this.button(panel, 'Restart', () => this.actions.start(), true);
    this.button(panel, 'Main menu', () => this.actions.quit());
  }

  hide(): void {
    this.el.classList.add('hidden');
    this.el.replaceChildren();
  }

  dispose(): void { this.el.remove(); }

  private open(screen: 'main' | 'pause' | 'finish'): HTMLDivElement {
    this.el.replaceChildren();
    this.el.className = `menu menu-${screen}`;
    return el('div', 'menu-panel', this.el);
  }

  private button(parent: HTMLElement, label: string, run: () => void, primary = false): HTMLButtonElement {
    const b = el('button', primary ? 'btn btn-primary' : 'btn', parent, label);
    b.type = 'button';
    b.addEventListener('click', () => {
      b.blur(); // so that Space during play cannot press it again
      run();
    });
    return b;
  }

  private controlsPanel(): HTMLDivElement {
    const box = el('div', 'menu-controls hidden', this.el);
    el('h3', '', box, 'Controls');
    const list = el('dl', '', box);
    for (const [key, what] of CONTROLS) {
      el('dt', '', list, key);
      el('dd', '', list, what);
    }
    el('h3', '', box, 'Tips');
    for (const [name, tip] of TIPS) el('b', '', el('p', '', box), `${name}. `).after(tip);
    return box;
  }

  private settingsBlock(parent: HTMLElement): void {
    const box = el('div', 'menu-settings', parent);
    this.slider(box, 'Mouse sensitivity', 0.2, 3, 0.05, this.settings.sensitivity,
      (v) => `${v.toFixed(2)}x`, (v) => this.change({ sensitivity: v }));
    this.slider(box, 'Volume', 0, 1, 0.05, this.settings.volume,
      (v) => `${Math.round(v * 100)}%`, (v) => this.change({ volume: v }));
    const label = el('label', 'menu-check', box);
    const check = el('input', '', label);
    check.type = 'checkbox';
    check.checked = this.settings.reducedMotion;
    el('span', '', label, 'Reduce camera motion');
    check.addEventListener('change', () => {
      check.blur();
      this.change({ reducedMotion: check.checked });
    });
  }

  private slider(parent: HTMLElement, name: string, min: number, max: number, step: number, value: number,
    format: (v: number) => string, apply: (v: number) => void): void {
    const label = el('label', 'menu-slider', parent);
    el('span', '', label, name);
    const out = el('output', '', label, format(value));
    const input = el('input', '', label);
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.addEventListener('input', () => {
      out.textContent = format(input.valueAsNumber);
      apply(input.valueAsNumber);
    });
    input.addEventListener('change', () => input.blur());
  }

  private change(part: Partial<Settings>): void {
    this.settings = { ...this.settings, ...part };
    this.actions.settings(this.settings);
  }
}
