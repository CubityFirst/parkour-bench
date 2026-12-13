import {
  MAX_SENSITIVITY,
  MIN_SENSITIVITY,
  formatTime,
  type GameSettings,
  type RunResult,
} from '../game/GameState.js';

export type MenuScreen = 'main' | 'controls' | 'settings' | 'pause' | 'finish' | 'hidden';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onMainMenu(): void;
  onSettingsChanged(settings: GameSettings): void;
}

const CONTROLS: ReadonlyArray<readonly [string, string]> = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump (hold for a higher jump)'],
  ['Ctrl or C', 'Slide while running'],
  ['E', 'Vault or mantle a ledge'],
  ['Space near a wall', 'Wall-run beside a wall, then Space to jump off'],
  ['R', 'Restart from the last checkpoint'],
  ['Esc', 'Pause and release the mouse'],
];

function button(action: string, label: string, primary = false): string {
  return `<button class="btn${primary ? ' primary' : ''}" data-action="${action}">${label}</button>`;
}

/** Full-screen menus: title, controls, settings, pause and the finish screen. */
export class Menu {
  private readonly root: HTMLDivElement;
  private screen: MenuScreen = 'hidden';
  private backTarget: MenuScreen = 'main';
  private settings: GameSettings;
  private bestMs: number | null;
  private result: RunResult | null = null;

  constructor(
    parent: HTMLElement,
    private readonly callbacks: MenuCallbacks,
    settings: GameSettings,
    bestMs: number | null,
  ) {
    this.settings = settings;
    this.bestMs = bestMs;
    this.root = document.createElement('div');
    this.root.className = 'menu hidden';
    parent.appendChild(this.root);
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('input', this.onInput);
  }

  get visible(): boolean {
    return this.screen !== 'hidden';
  }

  show(screen: MenuScreen, result?: RunResult): void {
    if (screen === 'controls' || screen === 'settings') {
      const from = this.screen === 'hidden' || this.screen === 'controls' || this.screen === 'settings' ? 'main' : this.screen;
      this.backTarget = from;
    }
    this.screen = screen;
    if (result) {
      this.result = result;
      this.bestMs = result.bestMs;
    }
    this.render();
  }

  setBestTime(ms: number | null): void {
    this.bestMs = ms;
  }

  private render(): void {
    this.root.classList.toggle('hidden', this.screen === 'hidden');
    this.root.innerHTML = this.template();
  }

  private template(): string {
    switch (this.screen) {
      case 'main':
        return `
          <div class="panel">
            <h1 class="title">ROOFTOP FLOW</h1>
            <p class="tagline">Sprint. Jump. Slide. Keep your momentum.</p>
            <div class="buttons">
              ${button('start', 'Start Game', true)}
              ${button('controls', 'Controls')}
              ${button('settings', 'Settings')}
            </div>
            <p class="meta">Best time: <span class="value">${this.bestMs === null ? '--:--.--' : formatTime(this.bestMs)}</span></p>
          </div>`;
      case 'controls':
        return `
          <div class="panel wide">
            <h2 class="heading">Controls</h2>
            <table class="keys">
              ${CONTROLS.map(([key, action]) => `<tr><th>${key}</th><td>${action}</td></tr>`).join('')}
            </table>
            <div class="buttons">${button('back', 'Back')}</div>
          </div>`;
      case 'settings':
        return `
          <div class="panel">
            <h2 class="heading">Settings</h2>
            <label class="setting">
              <span class="name">Mouse sensitivity</span>
              <span class="control">
                <input type="range" min="${MIN_SENSITIVITY}" max="${MAX_SENSITIVITY}" step="0.05"
                  value="${this.settings.sensitivity}" data-setting="sensitivity" />
                <span class="sens-value value">${this.settings.sensitivity.toFixed(2)}×</span>
              </span>
            </label>
            <div class="setting">
              <span class="name">Camera motion</span>
              <button class="btn small" data-action="toggle-motion">${this.settings.reducedMotion ? 'Reduced' : 'Full'}</button>
            </div>
            <p class="note">Reduced camera motion softens head bob, roll and landing impacts.</p>
            <div class="buttons">${button('back', 'Back')}</div>
          </div>`;
      case 'pause':
        return `
          <div class="panel">
            <h2 class="heading">Paused</h2>
            <div class="buttons">
              ${button('resume', 'Resume', true)}
              ${button('restart-checkpoint', 'Restart from checkpoint')}
              ${button('controls', 'Controls')}
              ${button('settings', 'Settings')}
              ${button('main-menu', 'Main menu')}
            </div>
          </div>`;
      case 'finish': {
        const result = this.result;
        const time = result ? formatTime(result.timeMs) : '--:--.--';
        const best = this.bestMs === null ? '--:--.--' : formatTime(this.bestMs);
        return `
          <div class="panel finish">
            <h1 class="title">LEVEL COMPLETE</h1>
            <div class="stats">
              <div class="stat"><span class="label">Time</span><span class="value big">${time}</span></div>
              <div class="stat"><span class="label">Best</span><span class="value">${best}</span></div>
            </div>
            ${result?.newBest ? '<p class="badge">NEW BEST</p>' : ''}
            <div class="buttons">
              ${button('restart-run', 'Restart', true)}
              ${button('main-menu', 'Main menu')}
            </div>
          </div>`;
      }
      default:
        return '';
    }
  }

  private applySettings(settings: GameSettings): void {
    this.settings = settings;
    this.callbacks.onSettingsChanged(settings);
  }

  private onClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest<HTMLElement>('[data-action]');
    if (!control) return;
    switch (control.dataset.action) {
      case 'start':
        this.callbacks.onStart();
        break;
      case 'resume':
        this.callbacks.onResume();
        break;
      case 'restart-checkpoint':
        this.callbacks.onRestartCheckpoint();
        break;
      case 'restart-run':
        this.callbacks.onRestartRun();
        break;
      case 'main-menu':
        this.callbacks.onMainMenu();
        break;
      case 'controls':
        this.show('controls');
        break;
      case 'settings':
        this.show('settings');
        break;
      case 'back':
        this.show(this.backTarget);
        break;
      case 'toggle-motion':
        this.applySettings({ ...this.settings, reducedMotion: !this.settings.reducedMotion });
        this.render();
        break;
      default:
        break;
    }
  };

  /** Slider changes update the label in place, so the slider keeps focus while it is dragged. */
  private onInput = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.dataset.setting !== 'sensitivity') return;
    const value = Number(target.value);
    this.applySettings({ ...this.settings, sensitivity: value });
    const label = this.root.querySelector<HTMLElement>('.sens-value');
    if (label) label.textContent = `${value.toFixed(2)}×`;
  };
}
