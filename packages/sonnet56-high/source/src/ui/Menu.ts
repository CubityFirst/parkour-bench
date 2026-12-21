// Title, controls, pause and finish screens.

import { formatTime, type Record, type Settings } from '../game/GameState.ts';

export interface MenuActions {
  start(): void;
  resume(): void;
  restart(): void;
  checkpoint(): void;
  quit(): void;
  settingsChanged(): void;
}

export type Screen = 'main' | 'controls' | 'pause' | 'finish' | null;

export interface FinishSummary {
  time: number;
  best: Record;
  previous: Record | null;
  newBest: boolean;
  splits: { name: string; time: number }[];
  falls: number;
}

const CONTROLS: [string, string][] = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump (hold for height) · kick off walls · leave the cable'],
  ['C / Ctrl', 'Slide (keeps your momentum)'],
  ['E', 'Vault low obstacles'],
  ['R', 'Restart from checkpoint'],
  ['Esc / P', 'Pause and free the mouse'],
];

export class Menu {
  private readonly root = document.createElement('div');
  private screen: Screen = null;
  private back: Screen = 'main';
  private readonly settings: Settings;

  constructor(parent: HTMLElement, settings: Settings, actions: MenuActions) {
    this.settings = settings;
    const settingsBlock = `
      <div class="settings">
        <label>Mouse sensitivity <input data-setting="sensitivity" type="range" min="0.2" max="3" step="0.05"><output></output></label>
        <label>Sound volume <input data-setting="volume" type="range" min="0" max="1" step="0.05"><output></output></label>
        <label class="check"><input data-setting="reducedMotion" type="checkbox"> Reduce camera motion</label>
      </div>`;

    this.root.className = 'menu';
    this.root.innerHTML = `
      <section data-screen="main" class="screen main">
        <p class="kicker">Rooftop courier time trial</p>
        <h1>VERMILION<br><em>LINE</em></h1>
        <p class="blurb">One parcel. Six rooftops' worth of trouble. Follow the red and don't look down.</p>
        <div class="buttons">
          <button data-action="start" class="primary">Start Game</button>
          <button data-action="controls">Controls</button>
        </div>
        ${settingsBlock}
        <p class="record"></p>
      </section>
      <section data-screen="controls" class="screen controls">
        <h2>Controls</h2>
        <dl>${CONTROLS.map(([key, what]) => `<dt>${key}</dt><dd>${what}</dd>`).join('')}</dl>
        <p class="note">Jump at a red wall while holding W to run along it. Jump at a ledge while holding W to climb it.<br>
        Ctrl + W closes browser tabs, so C is the safer slide key.</p>
        <div class="buttons"><button data-action="back" class="primary">Back</button></div>
      </section>
      <section data-screen="pause" class="screen pause">
        <h2>Paused</h2>
        <div class="buttons column">
          <button data-action="resume" class="primary">Resume</button>
          <button data-action="checkpoint">Restart from checkpoint</button>
          <button data-action="restart">Restart run</button>
          <button data-action="controls">Controls</button>
          <button data-action="quit">Main menu</button>
        </div>
        ${settingsBlock}
      </section>
      <section data-screen="finish" class="screen finish">
        <p class="kicker">Parcel delivered</p>
        <h2>LEVEL COMPLETE</h2>
        <div class="result"><span>Time</span><b class="time"></b></div>
        <div class="result best-row"><span>Best</span><b class="best"></b><i class="delta"></i></div>
        <table class="splits"></table>
        <p class="falls"></p>
        <div class="buttons">
          <button data-action="restart" class="primary">Restart</button>
          <button data-action="quit">Main menu</button>
        </div>
      </section>`;
    parent.appendChild(this.root);

    this.root.addEventListener('click', (event) => {
      const action = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
      if (!action) return;
      if (action === 'controls') {
        this.back = this.screen;
        this.show('controls');
      } else if (action === 'back') this.show(this.back);
      else actions[action as Exclude<keyof MenuActions, 'settingsChanged'>]();
    });

    this.root.addEventListener('input', (event) => {
      const input = event.target as HTMLInputElement;
      const key = input.dataset.setting as keyof Settings | undefined;
      if (!key) return;
      if (key === 'reducedMotion') this.settings.reducedMotion = input.checked;
      else this.settings[key] = Number(input.value);
      this.syncSettings();
      actions.settingsChanged();
    });
    this.syncSettings();
  }

  get current(): Screen {
    return this.screen;
  }

  show(screen: Screen): void {
    this.screen = screen;
    for (const section of this.root.querySelectorAll<HTMLElement>('[data-screen]')) {
      section.classList.toggle('active', section.dataset.screen === screen);
    }
    this.root.classList.toggle('open', screen !== null);
    (document.activeElement as HTMLElement | null)?.blur();
    // Not on the finish screen: a jump press just after the line must not restart the run.
    if (screen && screen !== 'finish') this.root.querySelector<HTMLButtonElement>(`[data-screen="${screen}"] .primary`)?.focus({ preventScroll: true });
  }

  setRecord(record: Record | null): void {
    this.query('.record').textContent = record ? `Personal best  ${formatTime(record.time)}` : '';
  }

  showFinish(summary: FinishSummary): void {
    this.query('.finish .time').textContent = formatTime(summary.time);
    this.query('.finish .best').textContent = formatTime(summary.best.time);
    const delta = this.query('.finish .delta');
    if (summary.previous) {
      const diff = summary.time - summary.previous.time;
      delta.textContent = `${summary.newBest ? 'NEW BEST ' : ''}${diff < 0 ? '−' : '+'}${Math.abs(diff).toFixed(2)}s`;
    } else delta.textContent = 'FIRST DELIVERY';
    delta.classList.toggle('good', summary.newBest);
    this.query('.finish .splits').innerHTML = summary.splits
      .map((s) => `<tr><td>${s.name}</td><td>${formatTime(s.time)}</td></tr>`)
      .join('');
    this.query('.finish .falls').textContent =
      summary.falls === 0 ? 'Clean run: no restarts.' : `Restarts from checkpoint: ${summary.falls}`;
    this.show('finish');
  }

  private query(selector: string): HTMLElement {
    return this.root.querySelector<HTMLElement>(selector)!;
  }

  private syncSettings(): void {
    for (const input of this.root.querySelectorAll<HTMLInputElement>('[data-setting]')) {
      const key = input.dataset.setting as keyof Settings;
      if (key === 'reducedMotion') input.checked = this.settings.reducedMotion;
      else {
        input.value = String(this.settings[key]);
        const output = input.nextElementSibling as HTMLOutputElement;
        output.textContent = key === 'volume' ? `${Math.round(this.settings.volume * 100)}%` : `${this.settings.sensitivity.toFixed(2)}×`;
      }
    }
  }
}
