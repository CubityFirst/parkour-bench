/** Main menu, controls sheet, pause menu and finish screen (plain DOM). */
import { formatTime } from '../game/GameState.ts';
import type { Settings } from '../game/GameState.ts';

export interface MenuActions {
  start(): void;
  resume(): void;
  restart(): void;
  quit(): void;
  settingsChanged(s: Settings): void;
}

type Screen = 'main' | 'pause' | 'finish' | 'none';

const CONTROLS: Array<[string, string]> = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump · hold for height · kick off walls'],
  ['Ctrl / C', 'Slide'],
  ['E', 'Vault'],
  ['R', 'Back to checkpoint'],
  ['M', 'Mute sound'],
  ['Esc', 'Pause'],
];

export class Menu {
  private root: HTMLElement;
  private screens: Record<Exclude<Screen, 'none'>, HTMLElement>;
  private controls: HTMLElement;
  private settings: Settings;
  private actions: MenuActions;
  private current: Screen = 'none';

  constructor(parent: HTMLElement, settings: Settings, actions: MenuActions) {
    this.settings = settings;
    this.actions = actions;
    this.root = document.createElement('div');
    this.root.className = 'menu';

    const settingsBlock = `
      <div class="settings">
        <label class="row"><span>Mouse sensitivity</span>
          <input type="range" min="0.2" max="3" step="0.05" data-set="sens" />
          <output data-set="sensOut"></output></label>
        <label class="row"><span>Camera motion</span>
          <button type="button" class="toggle" data-set="motion"></button></label>
      </div>`;

    this.root.innerHTML = `
      <section class="screen main" data-screen="main">
        <div class="brand"><h1>LOFT<em>LINE</em></h1><p>A rooftop time trial. One line across the skyline — run it clean.</p></div>
        <nav>
          <button class="btn primary" data-act="start">Start Game</button>
          <button class="btn" data-act="controls">Controls</button>
        </nav>
        ${settingsBlock}
        <p class="best" data-out="menuBest"></p>
      </section>
      <section class="screen pause" data-screen="pause">
        <h2>Paused</h2>
        <p class="msg" data-out="pauseMsg"></p>
        <nav>
          <button class="btn primary" data-act="resume">Resume</button>
          <button class="btn" data-act="restart">Restart Run</button>
          <button class="btn" data-act="controls">Controls</button>
          <button class="btn" data-act="quit">Main Menu</button>
        </nav>
        ${settingsBlock}
      </section>
      <section class="screen finish" data-screen="finish">
        <h2>LEVEL COMPLETE</h2>
        <div class="result">
          <div><span>Time</span><strong data-out="time"></strong></div>
          <div><span>Best</span><strong data-out="best"></strong></div>
        </div>
        <p class="msg" data-out="record"></p>
        <nav>
          <button class="btn primary" data-act="restart">Restart</button>
          <button class="btn" data-act="quit">Main Menu</button>
        </nav>
      </section>
      <section class="sheet" data-screen="controls">
        <div class="sheet-card">
          <h2>Controls</h2>
          <dl>${CONTROLS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
          <p class="tip">Speed carries. Slide into a jump, run the painted walls, and vault instead of stopping.</p>
          <button class="btn primary" data-act="closeControls">Back</button>
        </div>
      </section>`;
    parent.appendChild(this.root);

    const screen = (k: string) => this.root.querySelector<HTMLElement>(`[data-screen="${k}"]`)!;
    this.screens = { main: screen('main'), pause: screen('pause'), finish: screen('finish') };
    this.controls = screen('controls');

    this.root.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!btn) return;
      switch (btn.dataset.act) {
        case 'start': this.actions.start(); break;
        case 'resume': this.actions.resume(); break;
        case 'restart': this.actions.restart(); break;
        case 'quit': this.actions.quit(); break;
        case 'controls': this.controls.classList.add('on'); break;
        case 'closeControls': this.controls.classList.remove('on'); break;
      }
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-set="sens"]').forEach((el) => {
      el.addEventListener('input', () => {
        this.settings.sensitivity = Number(el.value);
        this.syncSettings();
        this.actions.settingsChanged(this.settings);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-set="motion"]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        this.settings.reducedMotion = !this.settings.reducedMotion;
        this.syncSettings();
        this.actions.settingsChanged(this.settings);
      });
    });
    this.syncSettings();
  }

  get controlsOpen(): boolean {
    return this.controls.classList.contains('on');
  }

  closeControls(): void {
    this.controls.classList.remove('on');
  }

  private syncSettings(): void {
    this.root.querySelectorAll<HTMLInputElement>('[data-set="sens"]').forEach((el) => {
      el.value = String(this.settings.sensitivity);
    });
    this.root.querySelectorAll<HTMLElement>('[data-set="sensOut"]').forEach((el) => {
      el.textContent = `${this.settings.sensitivity.toFixed(2)}×`;
    });
    this.root.querySelectorAll<HTMLElement>('[data-set="motion"]').forEach((el) => {
      el.textContent = this.settings.reducedMotion ? 'Reduced' : 'Full';
      el.classList.toggle('alt', this.settings.reducedMotion);
    });
  }

  private out(key: string): HTMLElement {
    return this.root.querySelector<HTMLElement>(`[data-out="${key}"]`)!;
  }

  show(screen: Screen): void {
    this.current = screen;
    this.controls.classList.remove('on');
    for (const [k, el] of Object.entries(this.screens)) el.classList.toggle('on', k === screen);
    this.root.classList.toggle('on', screen !== 'none');
    this.root.dataset.screen = screen;
  }

  get screen(): Screen {
    return this.current;
  }

  showMain(best: number | null): void {
    this.out('menuBest').textContent = best ? `Best time  ${formatTime(best)}` : '';
    this.show('main');
  }

  showPause(message = ''): void {
    this.out('pauseMsg').textContent = message;
    this.show('pause');
  }

  showFinish(time: number, best: number, isRecord: boolean, falls: number): void {
    this.out('time').textContent = formatTime(time);
    this.out('best').textContent = formatTime(best);
    const fallText = falls === 0 ? 'No falls.' : falls === 1 ? '1 fall.' : `${falls} falls.`;
    this.out('record').textContent = isRecord ? `New best time. ${fallText}` : fallText;
    this.show('finish');
  }
}
