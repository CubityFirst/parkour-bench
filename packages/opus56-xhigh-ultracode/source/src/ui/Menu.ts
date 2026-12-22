import { formatDelta, formatTime, timeDelta, type RunResult } from '../game/GameState';
import type { QualitySetting, Settings } from '../game/Settings';
import { choiceRow, sliderRow } from './controls';
import { Dial } from './Dial';
import { element, keyCap, svg } from './dom';
import { KEY_BINDINGS, TECHNIQUES } from './manual';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  /** Back to the latest checkpoint, clock keeps running. */
  onRestartCheckpoint(): void;
  /** New run from the start line. */
  onRestartRun(): void;
  onQuit(): void;
  /** Another page of the menu was opened. */
  onNavigate(): void;
  /** Called after any setting was changed (the settings object is updated in place). */
  onSettingsChanged(): void;
  onHover(): void;
  onClick(): void;
}

type Screen = 'main' | 'pause' | 'finish' | 'settings' | 'controls';

/** Keys ignored for this long after the finish: the runner may still be holding or tapping Space. */
const FINISH_KEY_DELAY = 700;

/**
 * Main menu, settings, controls, pause and finish screens.
 *
 * All of them share one white page with a round window onto the city. The current screen is published
 * as data-screen on the UI root; main.css derives the place and size of the window from it, so
 * changing screens moves the window and closing the menu opens it until it fills the view.
 */
export class Menu {
  private readonly root = element('div', 'menu');
  private readonly dial = new Dial();
  private readonly content = element('main', 'screen');
  private readonly events = new AbortController();

  private screen: Screen | null = null;
  /** Where Settings and Controls lead back to. */
  private home: 'main' | 'pause' = 'main';
  private best: number | null = null;
  private keysReadyAt = 0;
  private hovered: Element | null = null;

  constructor(
    private readonly parent: HTMLElement,
    private readonly settings: Settings,
    private readonly callbacks: MenuCallbacks,
  ) {
    this.root.append(element('div', 'page'), this.dial.root, this.content);
    parent.append(this.root);
    this.publishMotion();

    const { signal } = this.events;
    // On the window, so that the keyboard keeps working after a click next to the buttons.
    window.addEventListener('keydown', this.onKeyDown, { signal });
    this.root.addEventListener('pointerover', this.onPointerOver, { signal });
  }

  showMain(best: number | null): void {
    this.best = best;
    this.openMain();
  }

  showPause(): void {
    this.openPause();
  }

  showFinish(result: RunResult): void {
    this.best = result.best;
    const starts = sectionStarts(result);
    const durations = starts.map((start, i) => (starts[i + 1] ?? result.time) - start);
    const restart = this.button('Restart', this.callbacks.onRestartRun, 'primary');

    const facts = element('dl', 'facts');
    const fact = (label: Node | string, value: string): void => {
      facts.append(element('div', '', element('dt', '', label), element('dd', '', value)));
    };
    fact(result.isNewBest ? element('strong', 'badge', 'New best time') : 'Best time', formatTime(result.best));
    if (result.delta !== null) {
      fact(result.isNewBest ? 'Against old best' : 'Against best', formatDelta(result.delta));
    }
    fact('Falls', String(result.falls));

    const table = element('table', 'splits');
    table.setAttribute('aria-label', 'Time per section');
    table.append(element('thead', '', tableRow('th', 'col', ['', 'Section', 'Split', 'Clock'])));
    const body = element('tbody');
    result.splits.forEach(({ name }, i) => {
      const end = starts[i + 1] ?? result.time;
      // Rounded like the clock, so that the splits add up to the time above.
      const split = durations[i] > 0 ? timeDelta(end, starts[i]).toFixed(2) : '\u2013';
      body.append(tableRow('td', null, [String(i + 1), name, split, formatTime(end)]));
    });
    table.append(body);

    this.dial.setCaption();
    this.dial.showSections(durations);
    this.open(
      'finish',
      [
        element('h1', 'finish-title', 'LEVEL COMPLETE'),
        element('p', 'finish-time', formatTime(result.time)),
        facts,
        table,
        this.message(),
        element('div', 'actions', restart, this.button('Main menu', this.callbacks.onQuit)),
      ],
      restart,
    );
    this.keysReadyAt = performance.now() + FINISH_KEY_DELAY;
  }

  /** Short status line, e.g. when the browser delays locking the mouse. Empty string clears it. */
  setMessage(text: string): void {
    const line = this.content.querySelector('.message');
    if (line) line.textContent = text;
  }

  /** Middle of the part of the window that is on screen, as fractions of the view. */
  pictureFrame(): { x: number; y: number } {
    return this.dial.visibleCentre();
  }

  hide(): void {
    this.screen = null;
    this.parent.dataset.screen = 'none';
    this.content.replaceChildren();
  }

  dispose(): void {
    this.events.abort();
    this.root.remove();
    delete this.parent.dataset.screen;
    delete this.parent.dataset.motion;
  }

  // ------------------------------------------------------------------ screens

  private openMain(): void {
    this.home = 'main';
    const start = this.button('Start Game', this.callbacks.onStart, 'primary');
    this.dial.showMinutes();
    if (this.best === null) this.dial.setCaption('No best time yet');
    else this.dial.setCaption('Best time ', element('strong', '', formatTime(this.best)));
    this.open(
      'main',
      [
        element('h1', 'title', wordmark()),
        element('p', 'tagline', 'Cross the city while the shadows are short.'),
        start,
        this.message(),
        element('div', 'pair', this.settingsButton(), this.controlsButton()),
        this.sensitivityRow(),
        this.motionRow(),
      ],
      start,
    );
  }

  private openPause(): void {
    this.home = 'pause';
    const { onResume, onRestartCheckpoint, onRestartRun, onQuit } = this.callbacks;
    const resume = this.button('Resume', onResume, 'primary');
    this.dial.showMinutes();
    // The running clock of the HUD takes the place of the caption.
    this.dial.setCaption();
    this.open(
      'pause',
      [
        element('h1', 'heading', 'Paused'),
        resume,
        this.message(),
        this.button('Restart from checkpoint', onRestartCheckpoint),
        this.button('Restart run', onRestartRun),
        element('div', 'pair', this.settingsButton(), this.controlsButton()),
        this.button('Quit to main menu', onQuit),
      ],
      resume,
    );
  }

  private openSettings(): void {
    const { settings } = this;
    const sensitivity = this.sensitivityRow();
    const onOff = [
      { label: 'Off', value: false },
      { label: 'On', value: true },
    ];
    const qualities: { label: string; value: QualitySetting }[] = [
      { label: 'Auto', value: 'auto' },
      { label: 'High', value: 'high' },
      { label: 'Medium', value: 'medium' },
      { label: 'Low', value: 'low' },
    ];
    this.dial.setCaption();
    this.open(
      'settings',
      [
        element('h1', 'heading', 'Settings'),
        element(
          'div',
          'rows',
          sensitivity,
          choiceRow({
            label: 'Invert vertical look',
            options: onOff,
            value: settings.invertY,
            onChange: (value) => this.change({ invertY: value }),
          }),
          this.motionRow(),
          sliderRow({
            label: 'Field of view',
            min: 80,
            max: 120,
            step: 1,
            value: settings.fov,
            format: (value) => `${value}\u00b0`,
            onInput: (value) => this.apply({ fov: value }),
            onCommit: this.callbacks.onClick,
          }),
          sliderRow({
            label: 'Volume',
            min: 0,
            max: 100,
            step: 5,
            value: Math.round(settings.volume * 100),
            format: (value) => `${value}%`,
            onInput: (value) => this.apply({ volume: value / 100 }),
            onCommit: this.callbacks.onClick,
          }),
          choiceRow({
            label: 'Graphics',
            options: qualities,
            value: settings.quality,
            onChange: (value) => this.change({ quality: value }),
          }),
          choiceRow({
            label: 'Fullscreen on start',
            note: 'In Chrome and Edge this also keeps Ctrl+W from closing the tab in the middle of a slide.',
            options: onOff,
            value: settings.fullscreen,
            onChange: (value) => this.change({ fullscreen: value }),
          }),
        ),
        this.backButton(),
      ],
      sensitivity.querySelector('input')!,
    );
  }

  private openControls(): void {
    const back = this.backButton();
    const table = element('table', 'keys');
    table.setAttribute('aria-label', 'Keys');
    for (const { keys, either, action } of KEY_BINDINGS) {
      const caps = element('th');
      caps.scope = 'row';
      keys.forEach((key, i) => {
        if (either && i > 0) caps.append(element('span', 'or', 'or'));
        caps.append(keyCap(key));
      });
      table.append(element('tr', '', caps, element('td', '', action)));
    }
    const techniques = element('dl', 'techniques');
    for (const { name, text } of TECHNIQUES) {
      techniques.append(element('div', '', element('dt', '', name), element('dd', '', text)));
    }
    this.dial.setCaption();
    this.open(
      'controls',
      [element('h1', 'heading', 'Controls'), element('div', 'columns', table, techniques), back],
      back,
    );
  }

  private openPage(open: () => void): void {
    this.callbacks.onNavigate();
    open();
  }

  private goBack(): void {
    const opener = this.screen;
    if (this.home === 'pause') this.openPause();
    else this.openMain();
    this.content.querySelector<HTMLElement>(`[data-opens="${opener}"]`)?.focus();
  }

  private open(screen: Screen, content: HTMLElement[], focus: HTMLElement): void {
    this.screen = screen;
    this.keysReadyAt = 0;
    this.parent.dataset.screen = screen;
    this.content.replaceChildren(...content);
    this.content.scrollTop = 0;
    focus.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ building blocks

  private button(label: string, action: () => void, kind: 'primary' | 'plain' | 'back' = 'plain'): HTMLButtonElement {
    const button = element('button', kind, element('span', '', label));
    button.type = 'button';
    button.addEventListener('click', () => {
      this.callbacks.onClick();
      action();
    });
    return button;
  }

  private backButton(): HTMLButtonElement {
    const button = this.button('Back', () => this.goBack(), 'back');
    const key = keyCap('Esc');
    key.setAttribute('aria-hidden', 'true');
    button.append(key);
    return button;
  }

  private settingsButton(): HTMLButtonElement {
    const button = this.button('Settings', () => this.openPage(() => this.openSettings()));
    button.dataset.opens = 'settings';
    return button;
  }

  private controlsButton(): HTMLButtonElement {
    const button = this.button('Controls', () => this.openPage(() => this.openControls()));
    button.dataset.opens = 'controls';
    return button;
  }

  private message(): HTMLElement {
    const line = element('p', 'message');
    line.setAttribute('role', 'status');
    return line;
  }

  private sensitivityRow(): HTMLElement {
    return sliderRow({
      label: 'Mouse sensitivity',
      min: 0.2,
      max: 3,
      step: 0.05,
      value: this.settings.sensitivity,
      format: (value) => value.toFixed(2),
      onInput: (value) => this.apply({ sensitivity: value }),
      onCommit: this.callbacks.onClick,
    });
  }

  private motionRow(): HTMLElement {
    return choiceRow({
      label: 'Camera motion',
      options: [
        { label: 'Full', value: false },
        { label: 'Reduced', value: true },
      ],
      value: this.settings.reducedMotion,
      onChange: (value) => this.change({ reducedMotion: value }),
    });
  }

  private apply(changes: Partial<Settings>): void {
    Object.assign(this.settings, changes);
    this.publishMotion();
    this.callbacks.onSettingsChanged();
  }

  private change(changes: Partial<Settings>): void {
    this.apply(changes);
    this.callbacks.onClick();
  }

  /** The interface keeps still, too, when the player asks for less motion. */
  private publishMotion(): void {
    this.parent.dataset.motion = this.settings.reducedMotion ? 'reduced' : 'full';
  }

  // ------------------------------------------------------------ mouse, keyboard

  private readonly onPointerOver = (event: PointerEvent): void => {
    const target = (event.target as Element).closest('button, .choice-option, .slider');
    if (target && target !== this.hovered) this.callbacks.onHover();
    this.hovered = target;
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.screen || event.ctrlKey || event.altKey || event.metaKey) return;
    switch (event.key) {
      case ' ':
      case 'Enter':
        // A key that is still down from the run must not press the button that just appeared.
        if (event.repeat || performance.now() < this.keysReadyAt) event.preventDefault();
        else if (!this.content.contains(document.activeElement)) this.moveFocus(0, event);
        break;
      case 'Escape':
        if (this.screen === 'settings' || this.screen === 'controls') {
          event.preventDefault();
          this.callbacks.onClick();
          this.goBack();
        }
        break;
      case 'ArrowDown':
        this.moveFocus(1, event);
        break;
      case 'ArrowUp':
        this.moveFocus(-1, event);
        break;
      case 'ArrowRight':
      case 'ArrowLeft':
        // Sliders and choices use these keys themselves.
        if (!(document.activeElement instanceof HTMLInputElement)) {
          this.moveFocus(event.key === 'ArrowRight' ? 1 : -1, event);
        }
        break;
    }
  };

  /** Steps through everything that can be operated; a group of choices counts as one stop. */
  private moveFocus(step: number, event: KeyboardEvent): void {
    event.preventDefault();
    const stops = [...this.content.querySelectorAll<HTMLElement>('button, .slider, .choice input:checked')];
    const current = stops.indexOf(document.activeElement as HTMLElement);
    // Nothing focused, e.g. after a click next to the buttons: start with the most likely one.
    const primary = Math.max(0, stops.findIndex((stop) => stop.matches('.primary')));
    stops[current < 0 ? primary : (current + step + stops.length) % stops.length]?.focus();
    this.callbacks.onHover();
  }
}

function wordmark(): SVGElement {
  return svg('<svg class="wordmark" role="img" aria-label="White Noon"><use href="#wordmark"/></svg>');
}

function tableRow(tag: 'th' | 'td', scope: string | null, cells: string[]): HTMLElement {
  return element(
    'tr',
    '',
    ...cells.map((text) => {
      const cell = element(tag, '', text);
      if (scope) cell.scope = scope;
      return cell;
    }),
  );
}

/**
 * When each section began. A missed checkpoint carries a late time; it then begins together with the
 * next section, so it has no length and its time counts towards the section before.
 */
function sectionStarts({ splits, time }: RunResult): number[] {
  const starts = splits.map((split) => split.time);
  for (let i = starts.length - 1; i >= 0; i--) starts[i] = Math.min(starts[i], starts[i + 1] ?? time);
  return starts;
}
