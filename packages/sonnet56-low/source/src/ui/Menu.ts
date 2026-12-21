import { formatTime } from '../game/GameState.ts';
import type { GameState, Settings } from '../game/GameState.ts';

export interface MenuActions {
  start(): void;
  resume(): void;
  checkpoint(): void;
  restart(): void;
  quit(): void;
  settings(s: Settings): void;
}

type Screen = 'main' | 'controls' | 'pause' | 'finish' | 'none';

const CONTROLS: [string, string][] = [
  ['W A S D', 'Move'], ['Mouse', 'Look'], ['Shift', 'Sprint'], ['Space', 'Jump (hold for height)'],
  ['C / Ctrl', 'Slide (C is safer: browsers own Ctrl+W)'], ['E', 'Vault a low obstacle'],
  ['R', 'Restart from checkpoint'], ['Backspace', 'Restart the whole run'], ['Esc', 'Pause and free the mouse'],
  ['Wall run', 'Jump beside a red wall while holding W'], ['Ledges', 'Hold W into an edge to climb it'],
];

export class Menu {
  private el = document.createElement('div');
  private screen: Screen = 'main';
  private back: Screen = 'main';
  private record = false;
  private note = '';
  private state: GameState;
  private actions: MenuActions;

  constructor(root: HTMLElement, state: GameState, actions: MenuActions) {
    this.state = state;
    this.actions = actions;
    this.el.className = 'menu';
    root.appendChild(this.el);
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('input', (e) => this.onInput(e));
    this.show('main');
  }

  show(screen: Screen, record = false): void {
    this.screen = screen;
    this.record = record;
    this.note = '';
    this.render();
  }

  /** Shown when the browser refuses to capture the mouse. */
  warn(text: string): void { this.note = text; this.render(); }

  private settingsHtml(): string {
    const s = this.state.settings;
    return `<label class="row">Mouse sensitivity
        <input type="range" min="0.2" max="2.5" step="0.05" value="${s.sensitivity}" data-s="sensitivity"><output>${s.sensitivity.toFixed(2)}</output></label>
      <label class="row">Camera motion
        <button data-a="motion">${s.motion ? 'Full' : 'Reduced'}</button></label>`;
  }

  private render(): void {
    const best = this.state.best === null ? '' : `<p class="best">Best ${formatTime(this.state.best)}</p>`;
    const button = (a: string, text: string, primary = false) => `<button data-a="${a}" class="${primary ? 'primary' : ''}">${text}</button>`;
    let html = '';
    if (this.screen === 'main') {
      html = `<h1>VERMILION<br><span>LINE</span></h1><p class="tag">Courier run across the white quarter</p>
        ${button('start', 'Start Game', true)}${button('controls', 'Controls')}${this.settingsHtml()}${best}`;
    } else if (this.screen === 'controls') {
      html = `<h2>Controls</h2><dl>${CONTROLS.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${button('back', 'Back', true)}`;
    } else if (this.screen === 'pause') {
      html = `<h2>Paused</h2>${button('resume', 'Resume', true)}${button('checkpoint', 'Restart from checkpoint')}
        ${button('restart', 'Restart run')}${button('controls', 'Controls')}${this.settingsHtml()}${button('quit', 'Main menu')}`;
    } else if (this.screen === 'finish') {
      html = `<h2>LEVEL COMPLETE</h2><div class="result">${formatTime(this.state.time)}</div>
        ${this.record ? '<p class="record">New best time</p>' : ''}${best}<p class="tag">Falls: ${this.state.falls}</p>
        ${button('restart', 'Restart', true)}${button('quit', 'Main menu')}`;
    }
    if (this.note) html += `<p class="record">${this.note}</p>`;
    this.el.className = `menu ${this.screen}${this.screen === 'none' ? ' hidden' : ''}`;
    this.el.innerHTML = `<div class="panel">${html}</div>`;
  }

  private onClick(e: Event): void {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'controls') { this.back = this.screen; this.show('controls'); }
    else if (a === 'back') this.show(this.back);
    else if (a === 'motion') {
      this.state.settings.motion = !this.state.settings.motion;
      this.actions.settings(this.state.settings);
      this.render();
    } else (this.actions[a as 'start' | 'resume' | 'checkpoint' | 'restart' | 'quit'])();
  }

  private onInput(e: Event): void {
    const t = e.target as HTMLInputElement;
    if (t.dataset.s !== 'sensitivity') return;
    this.state.settings.sensitivity = Number(t.value);
    t.nextElementSibling!.textContent = Number(t.value).toFixed(2);
    this.actions.settings(this.state.settings);
  }
}
