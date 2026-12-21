import type { Settings } from '../core/Settings.ts';
import { formatTime } from '../game/GameState.ts';

type Panel = 'main' | 'controls' | 'pause' | 'finish';

export interface MenuActions {
  start(): void;
  resume(): void;
  restart(): void;
  quit(): void;
  settings(s: Settings): void;
}

export interface FinishInfo { time: number; best: number; previous: number | null; falls: number }

const CONTROLS: [string, string][] = [
  ['W A S D', 'Move'], ['Mouse', 'Look'], ['Shift', 'Sprint'], ['Space', 'Jump, hold for height'],
  ['C or Ctrl', 'Slide, crouch, roll out of a big drop'], ['E', 'Vault, grab a cable'],
  ['R', 'Back to checkpoint'], ['Esc', 'Pause'],
];

/** Main, controls, pause and finish screens. */
export class Menu {
  private readonly root = document.createElement('div');
  private readonly settings: Settings;
  private readonly actions: MenuActions;
  private back: Panel = 'main';
  private notice = '';

  constructor(parent: HTMLElement, settings: Settings, actions: MenuActions) {
    this.settings = settings;
    this.actions = actions;
    this.root.className = 'menu';
    parent.append(this.root);
    this.root.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (button) this.run(button.dataset.do!);
    });
    this.root.addEventListener('input', (e) => this.edit(e.target as HTMLInputElement));
  }

  private run(action: string): void {
    if (action === 'start') this.actions.start();
    if (action === 'resume') this.actions.resume();
    if (action === 'restart') this.actions.restart();
    if (action === 'quit') this.actions.quit();
    if (action === 'controls') this.draw('controls');
    if (action === 'back') this.draw(this.back);
  }

  private edit(el: HTMLInputElement): void {
    const s = this.settings;
    if (el.name === 'sensitivity') s.sensitivity = Number(el.value);
    if (el.name === 'volume') s.volume = Number(el.value);
    if (el.name === 'reducedMotion') s.reducedMotion = el.checked;
    if (el.name === 'fullscreen') s.fullscreen = el.checked;
    const out = this.root.querySelector(`output[for="${el.name}"]`);
    if (out) out.textContent = this.readout(el.name);
    this.actions.settings(s);
  }

  private readout(name: string): string {
    return name === 'volume' ? `${Math.round(this.settings.volume * 100)}%` : this.settings.sensitivity.toFixed(2);
  }

  hide(): void {
    this.root.className = 'menu';
    this.root.replaceChildren();
    (document.activeElement as HTMLElement | null)?.blur();
  }

  main(best: number | null): void {
    this.best = best;
    this.draw('main');
  }
  private best: number | null = null;

  pause(notice = ''): void {
    this.notice = notice;
    this.draw('pause');
  }

  finish(info: FinishInfo): void {
    this.info = info;
    this.draw('finish');
  }
  private info: FinishInfo | null = null;

  private draw(panel: Panel): void {
    if (panel !== 'controls') this.back = panel;
    this.root.className = `menu on ${panel}`;
    this.root.innerHTML = `<section>${this.body(panel)}</section>`;
    this.root.querySelector<HTMLButtonElement>('button.go')?.focus({ preventScroll: true });
  }

  private body(panel: Panel): string {
    switch (panel) {
      case 'main':
        return `<h1>PARAPET</h1>
          <p class="lead">Fifteen rooftops, one line. Run it clean.</p>
          <nav><button class="go" data-do="start">Start game</button><button data-do="controls">Controls</button></nav>
          ${this.settingsForm()}
          <p class="best">${this.best === null ? 'No finished run yet' : `Best run <b>${formatTime(this.best)}</b>`}</p>`;
      case 'controls':
        return `<h2>Controls</h2>
          <dl>${CONTROLS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
          <p class="note">Wall runs, ledge climbs and cables start on their own when you jump at them holding W. Playing in a window? Slide with C, because Ctrl + W closes the tab.</p>
          <nav><button class="go" data-do="back">Back</button></nav>`;
      case 'pause':
        return `<h2>Paused</h2>
          <p class="notice" role="alert">${this.notice}</p>
          <nav><button class="go" data-do="resume">Resume</button><button data-do="restart">Restart run</button>
          <button data-do="controls">Controls</button><button data-do="quit">Main menu</button></nav>
          ${this.settingsForm()}`;
      case 'finish': {
        const { time, best, previous, falls } = this.info!;
        const record = previous === null || time < previous;
        const gap = previous === null ? 'First finish' : record ? `New best by ${(previous - time).toFixed(2)} s` : `${(time - previous).toFixed(2)} s off your best`;
        return `<h2>LEVEL COMPLETE</h2>
          <p class="result${record ? ' record' : ''}">${formatTime(time)}</p>
          <p class="gap">${gap}</p>
          <dl><div><dt>Best time</dt><dd>${formatTime(best)}</dd></div><div><dt>Falls</dt><dd>${falls}</dd></div></dl>
          <nav><button class="go" data-do="restart">Restart</button><button data-do="quit">Main menu</button></nav>`;
      }
    }
  }

  private settingsForm(): string {
    const s = this.settings;
    const slider = (name: string, label: string, min: number, max: number, step: number, value: number): string =>
      `<label for="${name}">${label}<output for="${name}">${this.readout(name)}</output></label>
       <input type="range" id="${name}" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}">`;
    const check = (name: string, label: string, on: boolean): string =>
      `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
    return `<form onsubmit="return false">
      ${slider('sensitivity', 'Mouse sensitivity', 0.2, 3, 0.05, s.sensitivity)}
      ${slider('volume', 'Sound', 0, 1, 0.05, s.volume)}
      ${check('reducedMotion', 'Reduce camera motion', s.reducedMotion)}
      ${check('fullscreen', 'Play in fullscreen', s.fullscreen)}
    </form>`;
  }
}
