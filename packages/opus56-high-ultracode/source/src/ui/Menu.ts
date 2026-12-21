import type { Settings } from '../game/Settings.ts';
import { el, keyCaps } from './dom.ts';
import { formatDelta, formatOptionalTime, formatTime, toKilometresPerHour } from './format.ts';
import { createFigure, createWordmark } from './Pictograms.ts';
import type { FigureName } from './Pictograms.ts';
import { ALL_SETTINGS, SettingsControls } from './SettingsControls.ts';

export interface RunResult {
  time: number;
  best: number | null;
  isNewBest: boolean;
  falls: number;
  /** Metres per second. */
  topSpeed: number;
  splits: { name: string; time: number; delta: number | null }[];
}

export interface MenuActions {
  start(): void;
  resume(): void;
  restartRun(): void;
  restartCheckpoint(): void;
  quit(): void;
  settingsChanged(settings: Settings): void;
  uiSound(kind: 'hover' | 'click'): void;
}

/** Chrome and Edge can keep Ctrl+W from closing a full-screen page; Firefox cannot. */
const KEYBOARD_LOCK = 'keyboard' in navigator;

type Screen = 'loading' | 'main' | 'pause' | 'finish' | 'none';
type Panel = 'controls' | 'settings';
type View = Exclude<Screen, 'none'> | Panel;

const CONTROLS: readonly { figure: FigureName; keys: string[]; action: string; note?: string }[] = [
  { figure: 'move', keys: ['W', 'A', 'S', 'D'], action: 'Move' },
  { figure: 'look', keys: ['Mouse'], action: 'Look around' },
  { figure: 'sprint', keys: ['Shift'], action: 'Sprint' },
  { figure: 'jump', keys: ['Space'], action: 'Jump', note: 'Hold it to jump higher' },
  { figure: 'wall', keys: ['Space'], action: 'Wall run', note: 'Jump along a wall at speed, press again to leap off' },
  { figure: 'slide', keys: ['Ctrl', 'C'], action: 'Slide', note: 'Press while running' },
  { figure: 'land', keys: ['C'], action: 'Soft landing', note: 'Hold C when landing to keep your speed' },
  { figure: 'vault', keys: ['E'], action: 'Vault, climb, grab' },
  { figure: 'restart', keys: ['R'], action: 'Restart from checkpoint' },
  { figure: 'pause', keys: ['Esc'], action: 'Pause and free the mouse' },
];

/** After a screen appears mid-run, leftover jump presses must not hit its focused button. */
const KEY_GUARD_MS = { pause: 250, finish: 700 } as const;

export class Menu {
  private readonly actions: MenuActions;
  private readonly settingsControls: SettingsControls;
  private readonly slab = el('div', 'slab');
  private readonly message = el('p', 'message');
  private readonly views: Record<View, HTMLElement>;
  private readonly bestTime = el('strong', 'best__time');
  private readonly finishBody = el('div', 'result');

  private screen: Screen = 'none';
  private panelOpener: HTMLElement | null = null;
  private keysAcceptedAt = 0;
  private readonly swallowedKeys = new Set<string>();

  constructor(root: HTMLElement, settings: Settings, actions: MenuActions) {
    this.actions = actions;
    this.settingsControls = new SettingsControls(settings, (changed) => actions.settingsChanged(changed));
    this.views = {
      loading: this.createLoading(),
      main: this.createMain(),
      pause: this.createPause(),
      finish: this.createFinish(),
      controls: this.createControls(),
      settings: this.createSettings(),
    };
    this.slab.append(...Object.values(this.views));
    this.slab.inert = true;
    this.message.role = 'status';
    this.message.hidden = true;
    root.append(this.slab, this.message);

    this.setBest(null);
    this.listenForSounds();
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
  }

  /** The screen on display. Controls and Settings count as part of the screen they were opened from. */
  get current(): string {
    return this.screen;
  }

  show(screen: 'loading' | 'main' | 'pause' | 'none'): void {
    this.setScreen(screen);
  }

  showFinish(result: RunResult): void {
    this.finishBody.replaceChildren(...createResult(result));
    this.setScreen('finish');
  }

  setBest(best: number | null): void {
    this.bestTime.textContent = best === null ? 'Not set yet' : formatTime(best);
    this.bestTime.classList.toggle('best__time--empty', best === null);
  }

  setMessage(text: string | null): void {
    this.message.hidden = text === null;
    this.message.textContent = text ?? '';
    this.slab.classList.toggle('slab--halted', text !== null);
  }

  private setScreen(screen: Screen): void {
    this.screen = screen;
    this.panelOpener = null;
    this.message.dataset.screen = screen;
    if (screen === 'none') {
      // The slab keeps its content while it slides away, but can no longer be reached by keys or clicks.
      if (this.slab.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      this.slab.inert = true;
      this.slab.classList.remove('slab--open');
      return;
    }
    const guard = screen === 'pause' || screen === 'finish' ? KEY_GUARD_MS[screen] : 0;
    this.keysAcceptedAt = performance.now() + guard;
    this.slab.inert = false;
    this.slab.classList.add('slab--open');
    this.showView(screen);
  }

  private showView(view: View): void {
    this.slab.dataset.view = view;
    for (const [name, element] of Object.entries(this.views)) element.hidden = name !== view;
    this.slab.scrollTop = 0;
    this.focusables()[0]?.focus({ preventScroll: true });
  }

  private openPanel(panel: Panel, opener: HTMLElement): void {
    this.panelOpener = opener;
    this.showView(panel);
  }

  private closePanel(): void {
    if (this.screen === 'none') return;
    const opener = this.panelOpener;
    this.panelOpener = null;
    this.showView(this.screen);
    opener?.focus({ preventScroll: true });
  }

  /** Tab stops of the visible view, in order. A radio group is a single stop, at its checked option. */
  private focusables(): HTMLElement[] {
    const view = this.slab.dataset.view as View;
    return [...this.views[view].querySelectorAll<HTMLElement>('button, input:not([type=radio]), input:checked')];
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.screen === 'none') return;
    if (event.code === 'Space' || event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Escape') {
      if (event.repeat || performance.now() < this.keysAcceptedAt) {
        this.swallowedKeys.add(event.code);
        event.preventDefault();
        return;
      }
      this.swallowedKeys.delete(event.code);
    }
    if (event.code === 'Escape') {
      if (this.panelOpener) {
        event.preventDefault();
        this.actions.uiSound('click');
        this.closePanel();
      }
      // Esc does not resume: browsers refuse to lock the mouse from that key.
      return;
    }
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') this.moveFocus(event);
  };

  /** Up and Down walk through the rows; Left and Right are left to the sliders and radio groups. */
  private moveFocus(event: KeyboardEvent): void {
    const stops = this.focusables();
    if (stops.length < 2) return;
    event.preventDefault();
    const index = stops.indexOf(document.activeElement as HTMLElement);
    const step = event.code === 'ArrowDown' ? 1 : -1;
    const next = index < 0 ? 0 : (index + step + stops.length) % stops.length;
    stops[next].focus();
  }

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    // Firefox presses a button on key-up, so a swallowed key has to be stopped there too.
    if (this.swallowedKeys.delete(event.code)) event.preventDefault();
  };

  private listenForSounds(): void {
    let hovered: Element | null = null;
    this.slab.addEventListener('pointerover', (event) => {
      const target = (event.target as Element).closest('button, .choice');
      if (target && target !== hovered) this.actions.uiSound('hover');
      hovered = target;
    });
    this.slab.addEventListener('click', (event) => {
      if ((event.target as Element).closest('button, input[type=radio]')) this.actions.uiSound('click');
    }, true);
  }

  private createLoading(): HTMLElement {
    return el('section', 'view view--title', createTitle('p'), el('p', 'loading-note', 'Building the city'));
  }

  private createMain(): HTMLElement {
    return el('section', 'view view--title',
      createTitle('h1'),
      el('p', 'lede', 'Cross the city by its rooftops. Red marks the way.'),
      el('nav', 'actions',
        createAction('Start Game', () => this.actions.start(), 'primary'),
        this.createPanelAction('Controls', 'controls'),
        this.createPanelAction('Settings', 'settings'),
      ),
      this.settingsControls.createRows(['sensitivity', 'cameraMotion'], { notes: false }),
      el('p', 'best', el('span', '', 'Best time'), this.bestTime),
    );
  }

  private createPause(): HTMLElement {
    return el('section', 'view',
      el('h2', 'heading heading--large', 'Paused'),
      el('nav', 'actions',
        createAction('Resume', () => this.actions.resume(), 'primary'),
        createAction('Restart from checkpoint', () => this.actions.restartCheckpoint()),
        createAction('Restart run', () => this.actions.restartRun()),
        this.createPanelAction('Controls', 'controls'),
        this.createPanelAction('Settings', 'settings'),
        createAction('Quit to menu', () => this.actions.quit()),
      ),
      this.settingsControls.createRows(['sensitivity', 'cameraMotion'], { notes: false }),
    );
  }

  private createFinish(): HTMLElement {
    return el('section', 'view view--finish',
      el('h2', 'finish-heading', 'LEVEL COMPLETE'),
      this.finishBody,
      el('nav', 'actions actions--row',
        createAction('Restart', () => this.actions.restartRun(), 'primary'),
        createAction('Main menu', () => this.actions.quit()),
      ),
    );
  }

  private createControls(): HTMLElement {
    const rows = CONTROLS.map(({ figure, keys, action, note }) => {
      const description = el('dd', 'control__action', action);
      if (note) description.append(el('small', '', note));
      return el('div', 'control', createFigure(figure), el('dt', '', keyCaps(keys)), description);
    });
    return el('section', 'view',
      this.createPanelHeader('Controls'),
      el('dl', 'controls', ...rows),
      el('p', 'footnote', el('strong', '', 'Ctrl + W closes the tab in most browsers.'), KEYBOARD_LOCK ? ' Slide with C, or play in full screen, where Ctrl is safe.' : ' Slide with C to be safe.'),
    );
  }

  private createSettings(): HTMLElement {
    return el('section', 'view', this.createPanelHeader('Settings'), this.settingsControls.createRows(ALL_SETTINGS, { notes: true }));
  }

  private createPanelHeader(title: string): HTMLElement {
    const back = el('button', 'back', 'Back', keyCaps(['Esc']));
    back.type = 'button';
    back.addEventListener('click', () => this.closePanel());
    return el('header', 'panel-header', el('h2', 'heading', title), back);
  }

  private createPanelAction(label: string, panel: Panel): HTMLButtonElement {
    const button = createAction(label, () => this.openPanel(panel, button));
    return button;
  }
}

function createAction(label: string, onClick: () => void, kind: 'primary' | 'plain' = 'plain'): HTMLButtonElement {
  const button = el('button', `action action--${kind}`, label);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

/** The wordmark with the red beam that carries its last letter out over the city. */
function createTitle(tag: 'h1' | 'p'): HTMLElement {
  const name = el('span', 'visually-hidden', 'PARAPET');
  return el(tag, 'title', name, createWordmark(), el('span', 'title__beam'));
}

function createResult(result: RunResult): HTMLElement[] {
  const time = el('p', 'result__time', formatTime(result.time));
  if (result.isNewBest) time.append(el('span', 'result__flag', 'New best'));

  const facts = el('dl', 'facts', ...[
    ['Best time', formatOptionalTime(result.best)],
    ['Top speed', `${toKilometresPerHour(result.topSpeed)} km/h`],
    ['Falls', String(result.falls)],
  ].map(([label, value]) => el('div', '', el('dt', '', label), el('dd', '', value))));

  const rows = result.splits.map((split) => el('tr', '',
    el('th', '', split.name), el('td', '', formatTime(split.time)), el('td', '', createDelta(split.delta))));
  const table = el('table', 'splits',
    el('thead', '', el('tr', '', el('th', '', 'Split'), el('th', '', 'Time'), el('th', '', 'To best'))),
    el('tbody', '', ...rows));

  return rows.length > 0 ? [time, facts, table] : [time, facts];
}

export function createDelta(delta: number | null): HTMLElement {
  if (delta === null) return el('span', 'delta', '\u2013');
  return el('span', delta < 0 ? 'delta delta--ahead' : 'delta', formatDelta(delta));
}
