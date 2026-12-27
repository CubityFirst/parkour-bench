import { formatTime, type GamePhase, type GameSettings } from '../game/GameState';

export interface MenuCallbacks {
  onStartGame: () => void;
  onResumeGame: () => void;
  onRestartCheckpoint: () => void;
  onRestartCourse: () => void;
  onReturnToMenu: () => void;
  onSettingsChange: (next: GameSettings) => void;
}

export class MenuUI {
  private readonly root: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private settings: GameSettings;
  private showControls = false;

  constructor(root: HTMLElement, settings: GameSettings, callbacks: MenuCallbacks) {
    this.root = root;
    this.settings = { ...settings };
    this.callbacks = callbacks;
  }

  public render(
    phase: GamePhase,
    bestTime: number | null,
    finishTime?: number,
    isNewBest?: boolean
  ): void {
    if (phase === 'playing') {
      this.root.classList.remove('active');
      this.root.innerHTML = '';
      return;
    }

    this.root.classList.add('active');

    if (phase === 'menu') {
      this.renderMainMenu(bestTime);
    } else if (phase === 'paused') {
      this.renderPauseMenu();
    } else if (phase === 'finished') {
      this.renderFinishMenu(finishTime ?? 0, bestTime, Boolean(isNewBest));
    }
  }

  private renderMainMenu(bestTime: number | null): void {
    const bestHtml =
      bestTime !== null
        ? `<div class="stat-card"><span class="stat-label">PERSONAL BEST</span><span class="stat-value" style="font-size:26px">${formatTime(bestTime)}</span></div>`
        : '';

    this.root.innerHTML = `
      <div class="menu-panel">
        <div class="menu-eyebrow">ROOFTOP PARKOUR COURSE</div>
        <h1 class="menu-title">SKYLINE<br/>STRIDE</h1>
        <div class="menu-divider"></div>
        <p class="menu-subtitle">
          Sprint, leap, slide, vault, and wall-run across six sunlit rooftop districts. Follow the red route markers to the finish beacon.
        </p>
        ${bestHtml}
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-start">START RUN</button>
          <button class="btn btn-secondary" id="btn-controls">${this.showControls ? 'HIDE CONTROLS' : 'CONTROLS'}</button>
        </div>
        ${this.showControls ? this.controlsMarkup() : ''}
        ${this.settingsMarkup()}
      </div>
    `;

    this.root.querySelector('#btn-start')?.addEventListener('click', () => {
      this.callbacks.onStartGame();
    });
    this.root.querySelector('#btn-controls')?.addEventListener('click', () => {
      this.showControls = !this.showControls;
      this.renderMainMenu(bestTime);
    });
    this.bindSettingsInputs();
  }

  private renderPauseMenu(): void {
    this.root.innerHTML = `
      <div class="menu-panel">
        <div class="menu-eyebrow">COURSE PAUSED</div>
        <h1 class="menu-title" style="font-size:44px">PAUSED</h1>
        <div class="menu-divider"></div>
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-resume">RESUME RUN</button>
          <button class="btn btn-secondary" id="btn-respawn">RESTART CHECKPOINT (R)</button>
          <button class="btn btn-secondary" id="btn-restart-all">RESTART COURSE</button>
          <button class="btn btn-secondary" id="btn-main-menu">MAIN MENU</button>
        </div>
        ${this.settingsMarkup()}
      </div>
    `;

    this.root.querySelector('#btn-resume')?.addEventListener('click', () => {
      this.callbacks.onResumeGame();
    });
    this.root.querySelector('#btn-respawn')?.addEventListener('click', () => {
      this.callbacks.onRestartCheckpoint();
    });
    this.root.querySelector('#btn-restart-all')?.addEventListener('click', () => {
      this.callbacks.onRestartCourse();
    });
    this.root.querySelector('#btn-main-menu')?.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });
    this.bindSettingsInputs();
  }

  private renderFinishMenu(
    finishTime: number,
    bestTime: number | null,
    isNewBest: boolean
  ): void {
    this.root.innerHTML = `
      <div class="menu-panel">
        <div class="menu-eyebrow">COURSE CLEARED</div>
        <h1 class="menu-title" style="font-size:46px">LEVEL<br/>COMPLETE</h1>
        <div class="menu-divider"></div>
        <div class="stat-card">
          ${isNewBest ? '<span class="new-best-badge">NEW BEST TIME</span>' : ''}
          <span class="stat-label">COMPLETION TIME</span>
          <span class="stat-value">${formatTime(finishTime)}</span>
          ${
            bestTime !== null
              ? `<span class="stat-label" style="margin-top:4px">BEST TIME: ${formatTime(bestTime)}</span>`
              : ''
          }
        </div>
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-play-again">RESTART COURSE</button>
          <button class="btn btn-secondary" id="btn-main-menu">MAIN MENU</button>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-play-again')?.addEventListener('click', () => {
      this.callbacks.onRestartCourse();
    });
    this.root.querySelector('#btn-main-menu')?.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });
  }

  private controlsMarkup(): string {
    return `
      <div class="controls-grid">
        <span class="key-badge">WASD</span><span>Move</span>
        <span class="key-badge">MOUSE</span><span>Look around</span>
        <span class="key-badge">SHIFT</span><span>Sprint</span>
        <span class="key-badge">SPACE</span><span>Jump / Wall-Jump / Mantle</span>
        <span class="key-badge">CTRL / C</span><span>Slide under low ducts</span>
        <span class="key-badge">E</span><span>Vault barriers / Grab cable</span>
        <span class="key-badge">R</span><span>Respawn at checkpoint</span>
        <span class="key-badge">ESC</span><span>Pause / Unlock cursor</span>
      </div>
    `;
  }

  private settingsMarkup(): string {
    return `
      <div class="settings-card">
        <label class="setting-row">
          <span>Mouse Sensitivity (<strong id="val-sens">${this.settings.mouseSensitivity.toFixed(2)}</strong>)</span>
          <input id="input-sens" type="range" min="0.3" max="2.5" step="0.05" value="${this.settings.mouseSensitivity}" />
        </label>
        <label class="setting-row">
          <span>Reduced Camera Motion</span>
          <input id="input-motion" type="checkbox" ${this.settings.reducedMotion ? 'checked' : ''} />
        </label>
        <label class="setting-row">
          <span>Sound Volume (<strong id="val-vol">${Math.round(this.settings.masterVolume * 100)}%</strong>)</span>
          <input id="input-vol" type="range" min="0" max="1" step="0.05" value="${this.settings.masterVolume}" />
        </label>
      </div>
    `;
  }

  private bindSettingsInputs(): void {
    const sensInput = this.root.querySelector('#input-sens') as HTMLInputElement | null;
    const sensVal = this.root.querySelector('#val-sens');
    const motionInput = this.root.querySelector('#input-motion') as HTMLInputElement | null;
    const volInput = this.root.querySelector('#input-vol') as HTMLInputElement | null;
    const volVal = this.root.querySelector('#val-vol');

    const emit = (): void => {
      this.callbacks.onSettingsChange({ ...this.settings });
    };

    sensInput?.addEventListener('input', () => {
      this.settings.mouseSensitivity = Number(sensInput.value);
      if (sensVal) sensVal.textContent = this.settings.mouseSensitivity.toFixed(2);
      emit();
    });

    motionInput?.addEventListener('change', () => {
      this.settings.reducedMotion = motionInput.checked;
      emit();
    });

    volInput?.addEventListener('input', () => {
      this.settings.masterVolume = Number(volInput.value);
      if (volVal) volVal.textContent = `${Math.round(this.settings.masterVolume * 100)}%`;
      emit();
    });
  }
}
