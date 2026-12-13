import type { IMenu, MenuCallbacks, Settings } from '../types';
import { formatTime, loadBestTime, saveSettings } from '../game/GameState';

type Screen = 'main' | 'pause' | 'finish' | null;

const CONTROLS: ReadonlyArray<readonly [string, string]> = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump (hold for a higher jump, press on a wall to jump off)'],
  ['Ctrl / C', 'Slide'],
  ['E', 'Vault / interact'],
  ['R', 'Restart from checkpoint'],
  ['Esc', 'Pause / unlock mouse'],
];

const TIPS: ReadonlyArray<string> = [
  'Sprint and jump at a red wall panel to wall-run along it.',
  'Slide under low red ducts. You keep your momentum.',
  'Jump toward a ledge just above you to pull yourself up.',
];

let uid = 0;

function settingsMarkup(): string {
  const id = ++uid;
  return `
    <div class="settings" role="group" aria-label="Settings">
      <div class="setting">
        <label for="sens-${id}">Mouse sensitivity</label>
        <input id="sens-${id}" data-setting="sensitivity" type="range" min="0.2" max="3" step="0.05" />
        <output data-out="sensitivity"></output>
      </div>
      <div class="setting">
        <span id="motion-label-${id}">Camera motion</span>
        <div class="segmented" role="group" aria-labelledby="motion-label-${id}">
          <button type="button" data-motion="full" aria-pressed="false">Full</button>
          <button type="button" data-motion="reduced" aria-pressed="false">Reduced</button>
        </div>
        <span class="setting-spacer"></span>
      </div>
      <div class="setting">
        <label for="vol-${id}">Volume</label>
        <input id="vol-${id}" data-setting="volume" type="range" min="0" max="1" step="0.01" />
        <output data-out="volume"></output>
      </div>
    </div>`;
}

/** Main menu, pause menu, finish screen and the controls panel. */
export class Menu implements IMenu {
  private readonly root: HTMLElement;
  private readonly settings: Settings;
  private readonly callbacks: MenuCallbacks;

  private readonly mainEl: HTMLElement;
  private readonly pauseEl: HTMLElement;
  private readonly finishEl: HTMLElement;
  private readonly controlsEl: HTMLElement;
  private readonly bestMain: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly finishBest: HTMLElement;
  private readonly finishTag: HTMLElement;

  private screen: Screen = null;
  private controlsReturnFocus: HTMLElement | null = null;

  constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks) {
    this.settings = settings;
    this.callbacks = callbacks;

    this.root = document.createElement('div');
    this.root.className = 'menu-root';
    this.root.innerHTML = `
      <section class="screen screen-main" data-screen="main" aria-label="Main menu" hidden>
        <div class="panel">
          <div class="title-block">
            <div class="accent-bar"></div>
            <h1 class="title"><span>ROOFTOP</span><span class="title-thin">FLOW</span></h1>
            <p class="tagline">Run the skyline. Keep your momentum.</p>
          </div>
          <div class="button-col">
            <button type="button" class="btn btn-primary" data-action="start">Start Game</button>
            <button type="button" class="btn" data-action="controls">Controls</button>
          </div>
          ${settingsMarkup()}
          <div class="best-line">
            <span class="best-label">Best time</span>
            <span class="best-value" data-best-main>--</span>
          </div>
          <p class="footnote">The timer starts the moment the run begins. Click Start to capture the mouse.</p>
        </div>
      </section>

      <section class="screen screen-pause" data-screen="pause" aria-label="Pause menu" hidden>
        <div class="panel panel-center">
          <div class="accent-bar"></div>
          <h2 class="heading">Paused</h2>
          <div class="button-col">
            <button type="button" class="btn btn-primary" data-action="resume">Resume</button>
            <button type="button" class="btn" data-action="restart">Restart Run</button>
            <button type="button" class="btn" data-action="controls">Controls</button>
            <button type="button" class="btn" data-action="quit">Quit to Menu</button>
          </div>
          ${settingsMarkup()}
        </div>
      </section>

      <section class="screen screen-finish" data-screen="finish" aria-label="Level complete" hidden>
        <div class="panel panel-center">
          <div class="accent-bar"></div>
          <h2 class="heading heading-big">Level Complete</h2>
          <div class="result">
            <div class="result-row">
              <span class="result-label">Time</span>
              <span class="result-value" data-finish-time></span>
              <span class="new-best" data-finish-tag hidden>New Best</span>
            </div>
            <div class="result-row result-row-small">
              <span class="result-label">Best</span>
              <span class="result-value" data-finish-best></span>
            </div>
          </div>
          <div class="button-row">
            <button type="button" class="btn btn-primary" data-action="restart">Restart</button>
            <button type="button" class="btn" data-action="quit">Menu</button>
          </div>
        </div>
      </section>

      <div class="controls-overlay" data-controls role="dialog" aria-modal="true" aria-label="Controls" hidden>
        <div class="panel panel-center controls-panel">
          <div class="accent-bar"></div>
          <h2 class="heading">Controls</h2>
          <table class="controls-table">
            <thead><tr><th scope="col">Key</th><th scope="col">Action</th></tr></thead>
            <tbody>
              ${CONTROLS.map(([key, action]) => `<tr><td><kbd>${key}</kbd></td><td>${action}</td></tr>`).join('')}
            </tbody>
          </table>
          <ul class="tips">${TIPS.map((tip) => `<li>${tip}</li>`).join('')}</ul>
          <button type="button" class="btn btn-primary" data-action="close-controls">Back</button>
        </div>
      </div>`;
    root.appendChild(this.root);

    const q = (selector: string): HTMLElement => {
      const node = this.root.querySelector<HTMLElement>(selector);
      if (!node) throw new Error(`Menu: missing ${selector}`);
      return node;
    };
    this.mainEl = q('[data-screen="main"]');
    this.pauseEl = q('[data-screen="pause"]');
    this.finishEl = q('[data-screen="finish"]');
    this.controlsEl = q('[data-controls]');
    this.bestMain = q('[data-best-main]');
    this.finishTime = q('[data-finish-time]');
    this.finishBest = q('[data-finish-best]');
    this.finishTag = q('[data-finish-tag]');

    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('input', this.onInput);
    this.root.addEventListener('keydown', this.onKeyDown);
    this.syncSettings();
  }

  showMain(): void {
    const best = loadBestTime();
    this.bestMain.textContent = best === null ? '--' : formatTime(best);
    this.show('main');
  }

  showPause(): void {
    this.show('pause');
  }

  showFinish(timeSeconds: number, bestSeconds: number, isNewBest: boolean): void {
    this.finishTime.textContent = formatTime(timeSeconds);
    this.finishBest.textContent = formatTime(bestSeconds);
    this.finishTag.hidden = !isNewBest;
    this.show('finish');
  }

  hide(): void {
    this.show(null);
  }

  dispose(): void {
    this.root.removeEventListener('click', this.onClick);
    this.root.removeEventListener('input', this.onInput);
    this.root.removeEventListener('keydown', this.onKeyDown);
    this.root.remove();
  }

  // ------------------------------------------------------------------ internals

  private show(screen: Screen): void {
    this.screen = screen;
    this.controlsEl.hidden = true;
    this.mainEl.hidden = screen !== 'main';
    this.pauseEl.hidden = screen !== 'pause';
    this.finishEl.hidden = screen !== 'finish';
    this.root.classList.toggle('is-active', screen !== null);
    if (screen === null) {
      const active = document.activeElement;
      if (active instanceof HTMLElement && this.root.contains(active)) active.blur();
      return;
    }
    this.syncSettings();
    const el = screen === 'main' ? this.mainEl : screen === 'pause' ? this.pauseEl : this.finishEl;
    el.querySelector<HTMLElement>('.btn-primary')?.focus({ preventScroll: true });
  }

  private openControls(from: HTMLElement | null): void {
    this.controlsReturnFocus = from;
    this.controlsEl.hidden = false;
    this.controlsEl.querySelector<HTMLElement>('.btn-primary')?.focus({ preventScroll: true });
  }

  private closeControls(): void {
    this.controlsEl.hidden = true;
    this.controlsReturnFocus?.focus({ preventScroll: true });
    this.controlsReturnFocus = null;
  }

  /** Push the current settings into every copy of the settings controls. */
  private syncSettings(): void {
    const s = this.settings;
    this.root.querySelectorAll<HTMLInputElement>('input[data-setting]').forEach((input) => {
      const key = input.dataset.setting;
      if (key === 'sensitivity') input.value = String(s.sensitivity);
      else if (key === 'volume') input.value = String(s.volume);
    });
    this.root.querySelectorAll<HTMLElement>('[data-out="sensitivity"]').forEach((out) => {
      out.textContent = `${s.sensitivity.toFixed(2)}x`;
    });
    this.root.querySelectorAll<HTMLElement>('[data-out="volume"]').forEach((out) => {
      out.textContent = `${Math.round(s.volume * 100)}%`;
    });
    this.root.querySelectorAll<HTMLElement>('[data-motion]').forEach((button) => {
      const pressed = (button.dataset.motion === 'reduced') === s.reducedMotion;
      button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    });
  }

  private commitSettings(): void {
    saveSettings(this.settings);
    this.syncSettings();
    this.callbacks.onSettingsChanged(this.settings);
  }

  private readonly onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('button') : null;
    if (!target) return;

    const motion = target.dataset.motion;
    if (motion) {
      this.settings.reducedMotion = motion === 'reduced';
      this.commitSettings();
      return;
    }

    switch (target.dataset.action) {
      case 'start':
        this.callbacks.onStart();
        break;
      case 'resume':
        this.callbacks.onResume();
        break;
      case 'restart':
        this.callbacks.onRestartRun();
        break;
      case 'quit':
        this.callbacks.onQuitToMenu();
        break;
      case 'controls':
        this.openControls(target);
        break;
      case 'close-controls':
        this.closeControls();
        break;
    }
  };

  private readonly onInput = (event: Event): void => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    if (input.dataset.setting === 'sensitivity') {
      this.settings.sensitivity = Math.min(3, Math.max(0.2, value));
    } else if (input.dataset.setting === 'volume') {
      this.settings.volume = Math.min(1, Math.max(0, value));
    } else {
      return;
    }
    this.commitSettings();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.screen === null) return;
    if (!this.controlsEl.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.closeControls();
      } else if (event.key === 'Tab') {
        // Single focusable element in the dialog: keep focus on it.
        event.preventDefault();
        this.controlsEl.querySelector<HTMLElement>('.btn-primary')?.focus();
      }
    }
  };
}
