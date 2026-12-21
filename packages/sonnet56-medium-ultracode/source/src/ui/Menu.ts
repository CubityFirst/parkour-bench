/** Main, pause and finish screens drawn as a translucent panel over the live 3D view. */
import type { Settings } from '../types';
import { formatTime } from './HUD';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuit(): void;
  onSettings(s: Settings): void;
}

interface FinishResult {
  time: number;
  best: number;
  isNewBest: boolean;
  falls: number;
  splits: { label: string; time: number }[];
}

type Screen = 'main' | 'pause' | 'finish';

const CONTROLS: [keys: string[], action: string][] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Mouse'], 'Look around'],
  [['Shift'], 'Sprint'],
  [['Space'], 'Jump (hold to jump higher)'],
  [['C', 'Ctrl'], 'Slide'],
  [['E'], 'Vault'],
  [['R'], 'Restart at checkpoint'],
  [['Esc'], 'Pause'],
];

const TIPS: [title: string, text: string][] = [
  ['Wall run', 'Sprint, jump alongside a wall and keep moving forward. Jump again to kick off.'],
  ['Ledge grab', 'Just short of a roof edge? Keep heading into it and you will pull yourself up.'],
  ['Red ramps', 'Jump while on a vermilion ramp to launch much higher and farther.'],
  ['Cables', 'Jump into a taut cable to catch it and ride it down.'],
];

/**
 * Original wordmark letterforms: [advance width, stroke path]. Strokes are 16
 * wide on a 100 tall grid and clipped to it, so angled ends finish flat.
 */
const GLYPHS: Record<string, [number, string]> = {
  V: [68, 'M5 -12 L34 90 L63 -12'],
  E: [50, 'M50 8 H8 V92 H50 M8 50 H42'],
  R: [58, 'M8 112 V8 H48 V52 H8 M28 52 L55 112'],
  M: [76, 'M8 112 V8 L38 62 L68 8 V112'],
  I: [16, 'M8 -12 V112'],
  L: [46, 'M8 -12 V92 H46'],
  O: [62, 'M8 8 H54 V92 H8 Z'],
  N: [62, 'M8 112 V8 L54 92 V-12'],
};

const SVG_NS = 'http://www.w3.org/2000/svg';
let wordmarkCount = 0;

function svgEl(tag: string, attrs: Record<string, string>, parent?: Element): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  parent?.appendChild(node);
  return node;
}

function buildWordmark(word: string): SVGElement {
  const gap = 14;
  const clipId = `wordmark-clip-${++wordmarkCount}`;
  const svg = svgEl('svg', { class: 'wordmark', role: 'img', 'aria-label': word });
  const clip = svgEl('clipPath', { id: clipId }, svgEl('defs', {}, svg));
  svgEl('rect', { x: '-10', y: '0', width: '100', height: '100' }, clip);
  let x = 0;
  for (const letter of word) {
    const [width, d] = GLYPHS[letter];
    const group = svgEl('g', { transform: `translate(${x} 0)`, 'clip-path': `url(#${clipId})` }, svg);
    svgEl('path', { d }, group);
    x += width + gap;
  }
  svg.setAttribute('viewBox', `0 0 ${x - gap} 100`);
  return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent: HTMLElement,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  parent.appendChild(node);
  return node;
}

function button(parent: HTMLElement, label: string, onClick: () => void, primary = false): HTMLButtonElement {
  const node = el('button', primary ? 'btn btn-primary' : 'btn', parent, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

export class Menu {
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private readonly content: HTMLDivElement;
  private readonly notice: HTMLDivElement;
  private settings: Settings;
  private readonly callbacks: MenuCallbacks;
  private screen: Screen = 'main';
  private best: number | null = null;
  private inControls = false;

  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.settings = { ...settings };
    this.callbacks = callbacks;
    this.overlay = el('div', 'menu', root);
    this.overlay.hidden = true;
    this.panel = el('div', 'menu-panel', this.overlay);
    this.panel.tabIndex = -1;
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-label', 'Game menu');
    this.content = el('div', 'menu-content', this.panel);
    this.notice = el('div', 'menu-notice', this.panel);
    this.notice.setAttribute('role', 'status');
    this.notice.hidden = true;
    this.overlay.addEventListener('keydown', this.onKeyDown);
  }

  get visible(): boolean {
    return !this.overlay.hidden;
  }

  showMain(best: number | null): void {
    this.best = best;
    this.open('main');
    const header = el('header', 'menu-header', this.content);
    el('h1', 'menu-title', header).appendChild(buildWordmark('VERMILION'));
    el('p', 'menu-tagline', header, 'Run the white rooftops. Follow the red.');

    const actions = el('div', 'menu-actions', this.content);
    button(actions, 'Start Game', () => this.callbacks.onStart(), true);
    this.controlsButton(actions);
    this.settingsSection();

    const bestRow = el('div', 'menu-best', this.content);
    el('span', '', bestRow, 'Best time');
    el('strong', '', bestRow, best === null ? '--:--.--' : formatTime(best));
  }

  showPause(): void {
    this.open('pause');
    el('h2', 'menu-heading', this.content, 'Paused');
    const actions = el('div', 'menu-actions', this.content);
    button(actions, 'Resume', () => this.callbacks.onResume(), true);
    button(actions, 'Restart from checkpoint', () => this.callbacks.onRestartCheckpoint());
    button(actions, 'Restart run', () => this.callbacks.onRestartRun());
    this.controlsButton(actions);
    button(actions, 'Main menu', () => this.callbacks.onQuit());
    this.settingsSection();
  }

  showFinish(result: FinishResult): void {
    this.open('finish');
    el('h2', 'menu-heading', this.content, 'LEVEL COMPLETE');
    if (result.isNewBest) el('div', 'menu-badge', this.content, 'New best');
    el('div', 'finish-time', this.content, formatTime(result.time));

    const stats = el('dl', 'finish-stats', this.content);
    for (const [name, value] of [
      ['Best time', formatTime(result.best)],
      ['Falls', String(result.falls)],
    ]) {
      const cell = el('div', '', stats);
      el('dt', '', cell, name);
      el('dd', '', cell, value);
    }

    if (result.splits.length > 0) {
      const table = el('table', 'finish-splits', this.content);
      el('caption', '', table, 'Splits');
      const body = el('tbody', '', table);
      for (const split of result.splits) {
        const row = el('tr', '', body);
        el('td', '', row, split.label);
        el('td', '', row, formatTime(split.time));
      }
    }

    const actions = el('div', 'menu-actions', this.content);
    button(actions, 'Restart', () => this.callbacks.onRestartRun(), true);
    button(actions, 'Main menu', () => this.callbacks.onQuit());
  }

  hide(): void {
    // Drop focus so Space / Enter during play cannot press a hidden button.
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.overlay.contains(active)) active.blur();
    this.overlay.hidden = true;
  }

  setNotice(text: string | null): void {
    this.notice.textContent = text ?? '';
    this.notice.hidden = !text;
  }

  dispose(): void {
    this.hide();
    this.overlay.removeEventListener('keydown', this.onKeyDown);
    this.overlay.remove();
  }

  private open(screen: Screen): void {
    this.screen = screen;
    this.inControls = false;
    this.content.textContent = '';
    this.panel.dataset.screen = screen;
    delete this.panel.dataset.view;
    this.overlay.hidden = false;
    this.overlay.scrollTop = 0;
    // Focus the panel, not a button: a key still held from play must not click anything.
    this.panel.focus({ preventScroll: true });
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' && this.inControls) {
      e.stopPropagation();
      this.closeControls();
    } else if (e.code === 'Space' || e.code === 'Enter') {
      if (e.repeat) e.preventDefault();
      // Keep game key handlers from cancelling native button / checkbox activation.
      if (e.target !== this.panel) e.stopPropagation();
    }
  };

  private controlsButton(parent: HTMLElement): void {
    button(parent, 'Controls', () => this.showControls()).dataset.role = 'controls';
  }

  private showControls(): void {
    this.inControls = true;
    this.panel.dataset.view = 'controls';
    this.content.textContent = '';
    this.overlay.scrollTop = 0;
    el('h2', 'menu-heading', this.content, 'Controls');

    const list = el('dl', 'controls-list', this.content);
    for (const [keys, action] of CONTROLS) {
      const term = el('dt', '', list);
      for (const key of keys) el('kbd', 'keycap', term, key);
      el('dd', '', list, action);
    }

    const tips = el('ul', 'controls-tips', this.content);
    for (const [title, text] of TIPS) {
      const item = el('li', '', tips);
      el('strong', '', item, title);
      item.append(` ${text}`);
    }

    const actions = el('div', 'menu-actions', this.content);
    button(actions, 'Back', () => this.closeControls(), true).focus({ preventScroll: true });
  }

  private closeControls(): void {
    if (this.screen === 'pause') this.showPause();
    else this.showMain(this.best);
    this.content.querySelector<HTMLButtonElement>('[data-role="controls"]')?.focus();
  }

  private update(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    this.callbacks.onSettings({ ...this.settings });
  }

  private settingsSection(): void {
    const section = el('fieldset', 'menu-settings', this.content);
    el('legend', '', section, 'Settings');

    this.slider(section, 'Mouse sensitivity', 0.2, 3, 0.05, this.settings.sensitivity,
      (v) => `${v.toFixed(2)}x`, (sensitivity) => this.update({ sensitivity }));
    this.slider(section, 'Volume', 0, 1, 0.05, this.settings.volume,
      (v) => `${Math.round(v * 100)}%`, (volume) => this.update({ volume }));

    const motion = el('label', 'setting', section);
    el('span', 'setting-name', motion, 'Camera motion');
    const select = el('select', '', motion);
    for (const [value, label] of [['full', 'Full'], ['reduced', 'Reduced']]) {
      el('option', '', select, label).value = value;
    }
    select.value = this.settings.reduceMotion ? 'reduced' : 'full';
    select.addEventListener('change', () => this.update({ reduceMotion: select.value === 'reduced' }));

    const fullscreen = el('label', 'setting setting-check', section);
    const box = el('input', '', fullscreen);
    box.type = 'checkbox';
    box.checked = this.settings.fullscreen;
    box.addEventListener('change', () => this.update({ fullscreen: box.checked }));
    el('span', '', fullscreen, 'Fullscreen (lets Ctrl work safely)');
  }

  private slider(
    parent: HTMLElement,
    name: string,
    min: number,
    max: number,
    step: number,
    value: number,
    format: (v: number) => string,
    onChange: (v: number) => void,
  ): void {
    const label = el('label', 'setting', parent);
    el('span', 'setting-name', label, name);
    const input = el('input', '', label);
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    const output = el('output', 'setting-value', label, format(value));
    input.addEventListener('input', () => {
      const v = Number(input.value);
      output.textContent = format(v);
      onChange(v);
    });
  }
}
