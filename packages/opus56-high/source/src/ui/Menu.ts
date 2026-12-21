import { formatDelta, formatTime, type RunRecord, type Settings } from '../game/GameState';
import { el } from './dom';

export interface MenuActions {
  start(): void;
  resume(): void;
  restartRun(): void;
  restartCheckpoint(): void;
  quit(): void;
  settingsChanged(settings: Settings): void;
}

type Screen = 'main' | 'controls' | 'pause' | 'finish';

const CONTROLS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Mouse'], 'Look'],
  [['Shift'], 'Sprint (hold)'],
  [['Space'], 'Jump. Hold it for more height'],
  [['Ctrl', 'C'], 'Slide while running'],
  [['E'], 'Vault low obstacles'],
  [['R'], 'Back to the last checkpoint'],
  [['Esc'], 'Pause and free the mouse'],
];

/** Main menu, controls, pause and finish screens. */
export class Menu {
  private readonly root = el('div', 'menu');
  private readonly screens: Record<Screen, HTMLElement>;
  private readonly note = el('p', 'menu-note');
  private readonly bestLabel = el('p', 'menu-best');
  private readonly finishBody = el('div', 'finish-body');
  private controlsReturn: Screen = 'main';
  private current: Screen | null = null;

  constructor(
    parent: HTMLElement,
    private readonly settings: Settings,
    private readonly actions: MenuActions,
  ) {
    this.note.setAttribute('role', 'status');
    this.screens = {
      main: this.buildMain(),
      controls: this.buildControls(),
      pause: this.buildPause(),
      finish: this.buildFinish(),
    };
    this.root.append(...Object.values(this.screens));
    parent.append(this.root);
  }

  show(screen: Screen | null): void {
    this.current = screen;
    this.root.classList.toggle('is-open', screen !== null);
    this.root.dataset.screen = screen ?? '';
    for (const [name, node] of Object.entries(this.screens)) node.hidden = name !== screen;
    this.setNote('');
    if (screen === null) {
      (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    // The same settings controls are shared by the main and pause screens.
    this.screens[screen].querySelector('.settings-slot')?.append(this.settingsPanel);
    this.screens[screen].querySelector('.note-slot')?.append(this.note);
    this.screens[screen].querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true });
  }

  setNote(text: string): void {
    this.note.textContent = text;
  }

  setBest(best: RunRecord | null): void {
    this.bestLabel.textContent = best ? `Best run ${formatTime(best.time)}` : 'One route, six sections, about ninety seconds.';
  }

  showFinish(run: RunRecord, previous: RunRecord | null, names: string[], falls: number): void {
    const isBest = !previous || run.time < previous.time;
    const best = isBest ? run : previous;
    const figures = el(
      'div',
      'finish-times',
      el('div', '', el('span', '', 'Time'), el('strong', '', formatTime(run.time))),
      el('div', '', el('span', '', 'Best'), el('strong', '', formatTime(best.time))),
    );
    const verdict = !previous
      ? 'First run on the board.'
      : isBest
        ? `New best, ${formatDelta(run.time - previous.time)} s.`
        : `${formatDelta(run.time - previous.time)} s off your best.`;
    const fallText = falls === 0 ? 'No falls.' : falls === 1 ? 'One fall.' : `${falls} falls.`;

    const rows = names.map((name, i) => {
      const reached = run.splits[i];
      const before = i === 0 ? 0 : run.splits[i - 1];
      const row = el('tr', '', el('th', '', name), el('td', '', formatTime(reached - before)));
      if (previous) {
        const delta = reached - before - (previous.splits[i] - (i === 0 ? 0 : previous.splits[i - 1]));
        row.append(el('td', delta <= 0 ? 'is-ahead' : 'is-behind', Number.isFinite(delta) ? formatDelta(delta) : ''));
      }
      return row;
    });
    this.finishBody.replaceChildren(figures, el('p', 'finish-verdict', `${verdict} ${fallText}`), el('table', 'splits', el('tbody', '', ...rows)));
    this.show('finish');
  }

  // ----------------------------------------------------------------- screens

  private buildMain(): HTMLElement {
    const title = el('h1', 'title', 'Parapet');
    return el(
      'section',
      'panel panel-main',
      title,
      this.bestLabel,
      el('div', 'buttons', this.button('Start game', () => this.actions.start(), true), this.button('Controls', () => this.openControls('main'))),
      el('div', 'note-slot'),
      el('div', 'settings-slot'),
    );
  }

  private buildControls(): HTMLElement {
    const list = el('dl', 'controls');
    for (const [keys, action] of CONTROLS) {
      list.append(el('dt', '', ...keys.map((k) => el('kbd', '', k))), el('dd', '', action));
    }
    return el(
      'section',
      'panel',
      el('h2', '', 'Controls'),
      list,
      el(
        'ul',
        'tips',
        el('li', '', 'Red marks the way: edges to jump from, ducts to slide under, walls to run along.'),
        el('li', '', 'Jump beside a wall and keep holding W to run along it. Press Space to leap off.'),
        el('li', '', 'Keep holding W at a ledge and you will pull yourself up.'),
        el('li', '', 'Linking moves builds flow, which raises your top speed. Stopping drains it.'),
      ),
      el('div', 'buttons', this.button('Back', () => this.show(this.controlsReturn), true)),
    );
  }

  private buildPause(): HTMLElement {
    return el(
      'section',
      'panel',
      el('h2', '', 'Paused'),
      el(
        'div',
        'buttons buttons-stack',
        this.button('Resume', () => this.actions.resume(), true),
        this.button('Restart from checkpoint', () => this.actions.restartCheckpoint()),
        this.button('Restart run', () => this.actions.restartRun()),
        this.button('Controls', () => this.openControls('pause')),
        this.button('Quit to menu', () => this.actions.quit()),
      ),
      el('div', 'note-slot'),
      el('div', 'settings-slot'),
    );
  }

  private buildFinish(): HTMLElement {
    return el(
      'section',
      'panel panel-finish',
      el('h2', '', 'LEVEL COMPLETE'),
      this.finishBody,
      el('div', 'buttons', this.button('Restart', () => this.actions.restartRun(), true), this.button('Main menu', () => this.actions.quit())),
      el('div', 'note-slot'),
    );
  }

  private openControls(from: Screen): void {
    this.controlsReturn = from;
    this.show('controls');
  }

  /** Esc inside the controls screen steps back, matching every other menu. */
  back(): boolean {
    if (this.current !== 'controls') return false;
    this.show(this.controlsReturn);
    return true;
  }

  private button(label: string, action: () => void, primary = false): HTMLButtonElement {
    const node = el('button', primary ? 'primary' : '', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  // ---------------------------------------------------------------- settings

  private panel: HTMLElement | null = null;

  private get settingsPanel(): HTMLElement {
    this.panel ??= el(
      'div',
      'settings',
      this.slider('Mouse sensitivity', 'sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2)),
      this.slider('Field of view', 'fov', 60, 95, 1, (v) => `${v}\u00b0`),
      this.slider('Volume', 'volume', 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`),
      this.toggle('Reduce camera motion', 'reducedMotion'),
      this.toggle('Play in full screen', 'fullscreen'),
    );
    return this.panel;
  }

  private slider(
    label: string,
    key: 'sensitivity' | 'fov' | 'volume',
    min: number,
    max: number,
    step: number,
    format: (value: number) => string,
  ): HTMLElement {
    const input = el('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(this.settings[key]);
    const output = el('output', '', format(this.settings[key]));
    const paint = () => input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`);
    paint();
    input.addEventListener('input', () => {
      this.settings[key] = Number(input.value);
      output.textContent = format(this.settings[key]);
      paint();
      this.actions.settingsChanged(this.settings);
    });
    return el('label', 'setting', el('span', '', label), input, output);
  }

  private toggle(label: string, key: 'reducedMotion' | 'fullscreen'): HTMLElement {
    const input = el('input');
    input.type = 'checkbox';
    input.checked = this.settings[key];
    input.addEventListener('change', () => {
      this.settings[key] = input.checked;
      this.actions.settingsChanged(this.settings);
    });
    return el('label', 'setting setting-toggle', el('span', '', label), input, el('i'));
  }
}
