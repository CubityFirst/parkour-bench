import type { Settings } from '../types';
import { formatTime } from '../game/GameState';

export type ScreenName = 'main' | 'controls' | 'pause' | 'finish';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onMainMenu: () => void;
  onRestartFromFinish: () => void;
  onSettingsChange: (settings: Settings) => void;
}

/**
 * All menu screens: main menu, controls, pause and finish. Each screen is a DOM
 * overlay; only one is visible at a time. Settings are shared between the main
 * and pause screens and reported through onSettingsChange.
 */
export class Menu {
  private readonly root: HTMLElement;
  private readonly screens = new Map<ScreenName, HTMLElement>();
  private settings: Settings;
  private bestTime: number | null;
  private current: ScreenName | null = null;
  private returnScreen: ScreenName = 'main';

  constructor(
    overlayRoot: HTMLElement,
    settings: Settings,
    bestTime: number | null,
    private readonly callbacks: MenuCallbacks,
  ) {
    this.settings = { ...settings };
    this.bestTime = bestTime;
    this.root = document.createElement('div');
    this.root.className = 'menu-root';
    overlayRoot.appendChild(this.root);

    this.createScreen('main', 'screen', this.mainHtml());
    this.createScreen('controls', 'screen', this.controlsHtml());
    this.createScreen('pause', 'screen dark', this.pauseHtml());
    this.createScreen('finish', 'screen dark', '');

    this.root.addEventListener('click', (e) => this.onClick(e));
    this.root.addEventListener('input', (e) => this.onInput(e));
    this.show('main');
  }

  show(name: ScreenName): void {
    this.current = name;
    for (const [key, el] of this.screens) {
      el.classList.toggle('hidden', key !== name);
    }
    this.focusFirstButton(name);
  }

  hideAll(): void {
    this.current = null;
    for (const el of this.screens.values()) el.classList.add('hidden');
  }

  /** Updates the best-time line on the main menu after a completed run. */
  setBestTime(best: number | null): void {
    this.bestTime = best;
    const el = this.screens.get('main')?.querySelector('[data-best]');
    if (el) el.textContent = best === null ? 'No completed run yet' : `Best time  ${formatTime(best)}`;
  }

  /** Shows an informational note on the pause screen (for example, when the mouse could not be captured). */
  setPauseNote(text: string | null, warn = false): void {
    const note = this.screens.get('pause')?.querySelector('[data-pause-note]') as HTMLElement | null;
    if (!note) return;
    note.textContent = text ?? '';
    note.classList.toggle('warn', warn);
  }

  showFinish(time: number, best: number | null, isNewBest: boolean): void {
    const el = this.screens.get('finish');
    if (!el) return;
    el.innerHTML = `
      <div class="panel">
        <h1 class="finish-title">Level complete</h1>
        <div class="subtitle" style="margin-top:12px">Rooftop run finished</div>
        <div class="stat-grid">
          <div class="stat">
            <div class="k">Completion time</div>
            <div class="v">${formatTime(time)}</div>
          </div>
          <div class="stat">
            <div class="k">Best time</div>
            <div class="v ${isNewBest ? 'new' : ''}">${best === null ? '—' : formatTime(best)}</div>
            ${isNewBest ? '<div class="k" style="color:#e0242c;margin-top:6px">New personal best</div>' : ''}
          </div>
        </div>
        <div class="btn-stack">
          <button class="btn primary" data-action="restart-finish">Restart level <span class="arrow">↺</span></button>
          <button class="btn" data-action="main-menu">Main menu <span class="arrow">→</span></button>
        </div>
      </div>`;
    this.show('finish');
  }

  // ---------------------------------------------------------------------------

  private createScreen(name: ScreenName, className: string, html: string): void {
    const el = document.createElement('div');
    el.className = `${className} hidden`;
    el.dataset.screen = name;
    el.innerHTML = html;
    this.root.appendChild(el);
    this.screens.set(name, el);
  }

  private mainHtml(): string {
    return `
      <div class="panel">
        <h1 class="title">Rooftop <span class="accent">Flow</span></h1>
        <div class="subtitle">A parkour run across the city</div>
        <div class="btn-stack">
          <button class="btn primary" data-action="start">Start game <span class="arrow">→</span></button>
          <button class="btn" data-action="controls">Controls <span class="arrow">→</span></button>
        </div>
        ${this.settingsHtml('main')}
        <p class="note" data-best>${this.bestTime === null ? 'No completed run yet' : `Best time  ${formatTime(this.bestTime)}`}</p>
        <p class="note">The mouse is captured on start. Press Esc at any time to pause.</p>
      </div>`;
  }

  private controlsHtml(): string {
    return `
      <div class="panel">
        <h1 class="pause-title">Controls</h1>
        <table class="controls-table">
          <tr><td>Move</td><td><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></td></tr>
          <tr><td>Look</td><td>Mouse</td></tr>
          <tr><td>Sprint</td><td><kbd>Shift</kbd> (hold, moving forward)</td></tr>
          <tr><td>Jump</td><td><kbd>Space</kbd> (hold for a higher jump)</td></tr>
          <tr><td>Slide</td><td><kbd>Ctrl</kbd> or <kbd>C</kbd> while running</td></tr>
          <tr><td>Vault / mantle</td><td><kbd>E</kbd> at a ledge, or jump at it</td></tr>
          <tr><td>Wall run</td><td>Airborne beside a red wall. Jump again to wall-jump off</td></tr>
          <tr><td>Respawn</td><td><kbd>R</kbd> (checkpoint) · falling also respawns</td></tr>
          <tr><td>Pause</td><td><kbd>Esc</kbd></td></tr>
        </table>
        <div class="btn-stack">
          <button class="btn" data-action="back">Back <span class="arrow">←</span></button>
        </div>
      </div>`;
  }

  private pauseHtml(): string {
    return `
      <div class="panel">
        <h1 class="pause-title">Paused</h1>
        <div class="btn-stack">
          <button class="btn primary" data-action="resume">Resume <span class="arrow">→</span></button>
          <button class="btn" data-action="restart-run">Restart run <span class="arrow">↺</span></button>
          <button class="btn" data-action="main-menu">Main menu <span class="arrow">→</span></button>
        </div>
        ${this.settingsHtml('pause')}
        <p class="note" data-pause-note></p>
      </div>`;
  }

  private settingsHtml(prefix: string): string {
    const s = this.settings;
    return `
      <div class="setting">
        <label for="${prefix}-sensitivity"><span>Mouse sensitivity</span><span data-sens-value>${s.sensitivity.toFixed(1)}×</span></label>
        <input id="${prefix}-sensitivity" data-setting="sensitivity" type="range" min="0.2" max="3" step="0.1" value="${s.sensitivity}" />
      </div>
      <div class="setting">
        <span class="label"><span>Camera motion</span></span>
        <div class="toggle-row" data-setting="motion">
          <button type="button" data-motion="full" class="${s.reducedMotion ? '' : 'active'}">Full</button>
          <button type="button" data-motion="reduced" class="${s.reducedMotion ? 'active' : ''}">Reduced</button>
        </div>
      </div>`;
  }

  private onClick(e: Event): void {
    const target = e.target as HTMLElement;
    const motionBtn = target.closest('[data-motion]') as HTMLElement | null;
    if (motionBtn) {
      this.settings = { ...this.settings, reducedMotion: motionBtn.dataset.motion === 'reduced' };
      this.syncSettingsUi();
      this.callbacks.onSettingsChange(this.settings);
      return;
    }
    const action = (target.closest('[data-action]') as HTMLElement | null)?.dataset.action;
    switch (action) {
      case 'start': this.callbacks.onStart(); break;
      case 'controls':
        this.returnScreen = this.current ?? 'main';
        this.show('controls');
        break;
      case 'back': this.show(this.returnScreen); break;
      case 'resume': this.callbacks.onResume(); break;
      case 'restart-run': this.callbacks.onRestartRun(); break;
      case 'main-menu': this.callbacks.onMainMenu(); break;
      case 'restart-finish': this.callbacks.onRestartFromFinish(); break;
      default: break;
    }
  }

  private onInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.dataset.setting !== 'sensitivity') return;
    this.settings = { ...this.settings, sensitivity: Number(input.value) };
    this.syncSettingsUi();
    this.callbacks.onSettingsChange(this.settings);
  }

  /** Keeps the two settings blocks (main and pause) showing the same values. */
  private syncSettingsUi(): void {
    for (const el of this.root.querySelectorAll<HTMLInputElement>('input[data-setting="sensitivity"]')) {
      el.value = String(this.settings.sensitivity);
    }
    for (const el of this.root.querySelectorAll('[data-sens-value]')) {
      el.textContent = `${this.settings.sensitivity.toFixed(1)}×`;
    }
    for (const group of this.root.querySelectorAll<HTMLElement>('[data-setting="motion"]')) {
      group.querySelector('[data-motion="full"]')?.classList.toggle('active', !this.settings.reducedMotion);
      group.querySelector('[data-motion="reduced"]')?.classList.toggle('active', this.settings.reducedMotion);
    }
  }

  private focusFirstButton(name: ScreenName): void {
    const first = this.screens.get(name)?.querySelector<HTMLButtonElement>('button.primary, button');
    first?.focus({ preventScroll: true });
  }
}
