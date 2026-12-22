import { formatTime, type RunResult, type Settings } from '../game/GameState';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuit(): void;
  onSettings(settings: Settings): void;
}

type Screen = 'main' | 'pause' | 'finish';

/** Keys a player may still be holding or mashing when a screen opens. */
const ACTIVATION_KEYS = new Set([' ', 'Enter']);
/** The finish screen ignores those keys this long, so a last jump can't restart the run. */
const FINISH_GUARD_MS = 600;

type SliderSetting = 'sensitivity' | 'fov' | 'volume';

const SLIDERS: Record<
  SliderSetting,
  { label: string; min: number; max: number; step: number; format: (value: number) => string }
> = {
  sensitivity: { label: 'Mouse sensitivity', min: 0.2, max: 3, step: 0.05, format: (v) => `${v.toFixed(2)}×` },
  fov: { label: 'Field of view', min: 65, max: 100, step: 1, format: (v) => `${Math.round(v)}°` },
  volume: { label: 'Volume', min: 0, max: 1, step: 0.05, format: (v) => `${Math.round(v * 100)}%` },
};

const KEYS: [keys: string[], action: string][] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Mouse'], 'Look around'],
  [['Shift'], 'Sprint'],
  [['Space'], 'Jump (hold longer to go higher)'],
  [['C', 'Ctrl'], 'Slide'],
  [['E'], 'Vault / interact'],
  [['R'], 'Restart from checkpoint'],
  [['Esc'], 'Pause'],
];

const MOVES: [move: string, how: string][] = [
  ['Wall run', 'Jump beside a red wall and hold W'],
  ['Climb', 'Jump at a ledge while holding W'],
  ['Ramp', 'Jump from the red ramp'],
  ['Cable', 'Jump into it'],
];

const slider = (name: SliderSetting): string => {
  const { label, min, max, step } = SLIDERS[name];
  return `
    <label class="setting">
      <span class="setting-name">${label}</span>
      <input type="range" data-setting="${name}" min="${min}" max="${max}" step="${step}">
      <output data-value="${name}"></output>
    </label>`;
};

const settingsBlock = (): string => `
  <section class="settings" aria-label="Settings">
    <h2>Settings</h2>
    ${slider('sensitivity')}
    ${slider('fov')}
    ${slider('volume')}
    <div class="setting" role="radiogroup" aria-label="Camera motion">
      <span class="setting-name">Camera motion</span>
      <span class="segmented">
        <label><input type="radio" name="motion" value="full"><span>Full</span></label>
        <label><input type="radio" name="motion" value="reduced"><span>Reduced</span></label>
      </span>
    </div>
  </section>`;

const controlsButton = `
  <button type="button" class="button" data-action="controls" aria-expanded="false" aria-controls="menu-controls">Controls</button>`;

const controlsPanel = (): string => `
  <section class="controls" id="menu-controls" aria-label="Controls" hidden>
    <header>
      <h2>Controls</h2>
      <button type="button" class="button small" data-action="close-controls">Close</button>
    </header>
    <dl class="keys">
      ${KEYS.map(
        ([keys, action]) =>
          `<div><dt>${keys.map((key) => `<kbd>${key}</kbd>`).join('')}</dt><dd>${action}</dd></div>`,
      ).join('')}
    </dl>
    <h3>Moves</h3>
    <dl class="moves">
      ${MOVES.map(([move, how]) => `<div><dt>${move}</dt><dd>${how}</dd></div>`).join('')}
    </dl>
    <p class="note">Ctrl+W closes a browser tab, so <kbd>C</kbd> is the safer slide key.</p>
  </section>`;

const mainTemplate = (best: number | null): string => `
  <div class="column">
    <header class="brand">
      <p class="eyebrow">Calder Heights courier run</p>
      <h1><span>Vermilion</span><span class="brand-line">Line</span></h1>
      <p class="tagline">Run the rooftops. Follow the red to the gate.</p>
    </header>
    <div class="actions">
      <button type="button" class="button primary" data-action="start">Start run</button>
      ${controlsButton}
    </div>
    ${settingsBlock()}
    ${best === null ? '' : `<p class="best"><span>Best time</span><strong>${formatTime(best)}</strong></p>`}
  </div>
  ${controlsPanel()}`;

const pauseTemplate = (): string => `
  <div class="column">
    <header class="brand compact">
      <p class="eyebrow">Vermilion Line</p>
      <h1><span class="brand-line">Paused</span></h1>
    </header>
    <div class="actions stacked">
      <button type="button" class="button primary" data-action="resume">Resume</button>
      <p class="note">Click to resume. If the mouse stays free, click the view once more.</p>
    </div>
    <div class="actions grid">
      <button type="button" class="button" data-action="checkpoint">Restart from checkpoint</button>
      <button type="button" class="button" data-action="restart">Restart run</button>
      ${controlsButton}
      <button type="button" class="button" data-action="quit">Quit to menu</button>
    </div>
    ${settingsBlock()}
  </div>
  ${controlsPanel()}`;

function finishTemplate({ time, best, isNewBest, previous, falls, splits }: RunResult): string {
  const record = isNewBest
    ? `<span class="badge">New best</span><span>Best <strong>${formatTime(best)}</strong></span>${
        previous === null ? '' : `<span>Previous ${formatTime(previous)}</span>`
      }`
    : `<span>Best <strong>${formatTime(best)}</strong></span><span class="behind">+${formatTime(time - best)}</span>`;
  const stops = [...splits, { name: 'Red Gate', time }];
  const rows = stops
    .map(
      (stop, index) => `
        <li>
          <span class="stop-name">${stop.name}</span>
          <span class="stop-leg">+${formatTime(stop.time - (stops[index - 1]?.time ?? 0))}</span>
          <span class="stop-time">${formatTime(stop.time)}</span>
        </li>`,
    )
    .join('');
  return `
    <div class="card" role="dialog" aria-labelledby="finish-title">
      <p class="eyebrow">Delivery complete</p>
      <h1 id="finish-title">Level complete</h1>
      <p class="result-time">${formatTime(time)}</p>
      <p class="result-record">${record}<span class="falls">Falls <strong>${falls}</strong></span></p>
      <ol class="splits" aria-label="Checkpoint splits">${rows}</ol>
      <div class="actions">
        <button type="button" class="button primary" data-action="restart">Restart</button>
        <button type="button" class="button" data-action="quit">Main menu</button>
      </div>
    </div>`;
}

export class Menu {
  private readonly element = document.createElement('div');
  private settings: Settings;
  /** Activation keys that went down freshly while the current screen was open. */
  private readonly armed = new Set<string>();
  private guardUntil = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: MenuCallbacks,
    settings: Settings,
  ) {
    this.settings = { ...settings };
    this.element.className = 'menu';
    this.element.hidden = true;
    this.element.addEventListener('click', this.onClick);
    this.element.addEventListener('input', this.onInput);
    this.element.addEventListener('keydown', this.onKeyDown);
    this.element.addEventListener('keyup', this.onKeyUp);
    root.appendChild(this.element);
  }

  showMain(best: number | null): void {
    this.open('main', mainTemplate(best), 'start');
  }

  showPause(): void {
    this.open('pause', pauseTemplate(), 'resume');
  }

  showFinish(result: RunResult): void {
    this.open('finish', finishTemplate(result), 'restart');
    this.guardUntil = performance.now() + FINISH_GUARD_MS;
  }

  hide(): void {
    // A button that kept focus would be pressed again by the jump key.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && this.element.contains(focused)) focused.blur();
    this.element.hidden = true;
    this.element.replaceChildren();
    delete this.root.dataset.screen;
  }

  dispose(): void {
    this.hide();
    this.element.remove();
  }

  private open(screen: Screen, html: string, focus: string): void {
    this.armed.clear();
    this.guardUntil = 0;
    this.element.innerHTML = html;
    this.element.dataset.screen = screen;
    // The stylesheet uses this to tidy the HUD while a menu is up.
    this.root.dataset.screen = screen;
    this.element.hidden = false;
    this.syncSettings();
    this.button(focus)?.focus({ preventScroll: true });
  }

  private button(action: string): HTMLButtonElement | null {
    return this.element.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
  }

  private syncSettings(): void {
    for (const name of Object.keys(SLIDERS) as SliderSetting[]) {
      const input = this.element.querySelector<HTMLInputElement>(`[data-setting="${name}"]`);
      if (!input) continue;
      input.value = String(this.settings[name]);
      this.showValue(name, input);
    }
    const motion = this.settings.reducedMotion ? 'reduced' : 'full';
    const radio = this.element.querySelector<HTMLInputElement>(`input[name="motion"][value="${motion}"]`);
    if (radio) radio.checked = true;
  }

  private showValue(name: SliderSetting, input: HTMLInputElement): void {
    const { min, max, format } = SLIDERS[name];
    const value = this.settings[name];
    this.element.querySelector(`[data-value="${name}"]`)!.textContent = format(value);
    input.setAttribute('aria-valuetext', format(value));
    input.style.setProperty('--fill', `${((value - min) / (max - min)) * 100}%`);
  }

  private setControlsOpen(open: boolean): void {
    const panel = this.element.querySelector<HTMLElement>('.controls');
    const toggle = this.button('controls');
    if (!panel || !toggle) return;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    (open ? this.button('close-controls') : toggle)?.focus({ preventScroll: true });
  }

  private readonly onClick = (event: MouseEvent): void => {
    const target = (event.target as Element).closest<HTMLButtonElement>('button[data-action]');
    if (!target) return;
    switch (target.dataset.action) {
      case 'start':
        this.callbacks.onStart();
        break;
      case 'resume':
        this.callbacks.onResume();
        break;
      case 'checkpoint':
        this.callbacks.onRestartCheckpoint();
        break;
      case 'restart':
        this.callbacks.onRestartRun();
        break;
      case 'quit':
        this.callbacks.onQuit();
        break;
      case 'controls':
        this.setControlsOpen(target.getAttribute('aria-expanded') !== 'true');
        break;
      case 'close-controls':
        this.setControlsOpen(false);
        break;
    }
  };

  private readonly onInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    const name = input.dataset.setting as SliderSetting | undefined;
    if (name) {
      this.settings = { ...this.settings, [name]: Number(input.value) };
      this.showValue(name, input);
    } else if (input.name === 'motion') {
      this.settings = { ...this.settings, reducedMotion: input.value === 'reduced' };
    } else return;
    this.callbacks.onSettings({ ...this.settings });
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      const panel = this.element.querySelector<HTMLElement>('.controls');
      if (panel && !panel.hidden) this.setControlsOpen(false);
      return;
    }
    if (!ACTIVATION_KEYS.has(event.key)) return;
    // Auto-repeat from a key that was already down must not press the focused button.
    const stale = performance.now() < this.guardUntil || (event.repeat && !this.armed.has(event.key));
    if (stale) event.preventDefault();
    else this.armed.add(event.key);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    // Space presses buttons on release.
    if (event.key === ' ' && !this.armed.has(event.key)) event.preventDefault();
  };
}
