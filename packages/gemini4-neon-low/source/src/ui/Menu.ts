import { GameSettings, GameState } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onMainMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

export class Menu {
  private mainEl: HTMLElement;
  private controlsEl: HTMLElement;
  private pauseEl: HTMLElement;
  private finishEl: HTMLElement;

  private finishTimeEl: HTMLElement;
  private bestTimeEl: HTMLElement;
  private newBestBadgeEl: HTMLElement;

  constructor(
    container: HTMLElement,
    private settings: GameSettings,
    private callbacks: MenuCallbacks
  ) {
    // --- Main Menu ---
    this.mainEl = document.createElement('div');
    this.mainEl.className = 'overlay';
    this.mainEl.innerHTML = `
      <div class="panel">
        <div class="brand-tag">RUNNER TIME TRIAL</div>
        <h1 class="title">ROOFTOP <span class="accent">FLOW</span></h1>
        <p class="subtitle">Sprint, vault, slide, and wall-run across the skyline. Follow the red Runner Vision markers to the finish arch.</p>

        <div class="btn-group">
          <button class="btn btn-primary" id="btn-start">START RUN</button>
          <button class="btn btn-secondary" id="btn-controls">CONTROLS</button>
        </div>

        <div class="settings-box">
          <div class="setting-row">
            <label for="sens-slider">Mouse Sensitivity <span id="sens-val">${settings.sensitivity.toFixed(1)}x</span></label>
            <input type="range" id="sens-slider" min="0.4" max="2.5" step="0.1" value="${settings.sensitivity}" />
          </div>
          <div class="setting-row toggle-row">
            <label for="motion-toggle">Reduce Camera Motion</label>
            <input type="checkbox" id="motion-toggle" ${settings.reducedMotion ? 'checked' : ''} />
          </div>
        </div>
      </div>
    `;

    // --- Controls Overlay ---
    this.controlsEl = document.createElement('div');
    this.controlsEl.className = 'overlay hidden';
    this.controlsEl.innerHTML = `
      <div class="panel">
        <div class="brand-tag">MOVEMENT GUIDE</div>
        <h2 class="title-sm">CONTROLS</h2>
        <div class="controls-grid">
          <div class="ctrl-key">WASD</div><div class="ctrl-desc">Move</div>
          <div class="ctrl-key">MOUSE</div><div class="ctrl-desc">Look Around</div>
          <div class="ctrl-key">SHIFT</div><div class="ctrl-desc">Sprint</div>
          <div class="ctrl-key">SPACE</div><div class="ctrl-desc">Jump / Wall Jump</div>
          <div class="ctrl-key">CTRL / C</div><div class="ctrl-desc">Slide (while running)</div>
          <div class="ctrl-key">E</div><div class="ctrl-desc">Vault over red obstacles</div>
          <div class="ctrl-key">R</div><div class="ctrl-desc">Restart from Checkpoint</div>
          <div class="ctrl-key">ESC</div><div class="ctrl-desc">Pause / Unlock Mouse</div>
        </div>
        <div class="btn-group">
          <button class="btn btn-primary" id="btn-controls-back">BACK</button>
        </div>
      </div>
    `;

    // --- Pause Menu ---
    this.pauseEl = document.createElement('div');
    this.pauseEl.className = 'overlay hidden';
    this.pauseEl.innerHTML = `
      <div class="panel">
        <div class="brand-tag">PAUSED</div>
        <h2 class="title-sm">ROOFTOP <span class="accent">FLOW</span></h2>
        <div class="btn-group">
          <button class="btn btn-primary" id="btn-resume">RESUME</button>
          <button class="btn btn-secondary" id="btn-restart-cp">RESTART CHECKPOINT (R)</button>
          <button class="btn btn-secondary" id="btn-restart-all">RESTART LEVEL</button>
          <button class="btn btn-ghost" id="btn-main-menu">MAIN MENU</button>
        </div>
      </div>
    `;

    // --- Finish Screen ---
    this.finishEl = document.createElement('div');
    this.finishEl.className = 'overlay hidden';
    this.finishEl.innerHTML = `
      <div class="panel">
        <div class="brand-tag">RUN FINISHED</div>
        <h1 class="title">LEVEL <span class="accent">COMPLETE</span></h1>
        <div class="finish-stats">
          <div class="stat-block">
            <div class="stat-label">COMPLETION TIME</div>
            <div class="stat-value" id="finish-time">00:00.00</div>
          </div>
          <div class="stat-block">
            <div class="stat-label">BEST TIME</div>
            <div class="stat-value" id="best-time">00:00.00</div>
          </div>
        </div>
        <div class="new-best hidden" id="new-best-badge">NEW PERSONAL BEST</div>
        <div class="btn-group">
          <button class="btn btn-primary" id="btn-finish-restart">PLAY AGAIN</button>
          <button class="btn btn-secondary" id="btn-finish-menu">MAIN MENU</button>
        </div>
      </div>
    `;

    container.append(this.mainEl, this.controlsEl, this.pauseEl, this.finishEl);

    this.finishTimeEl = this.finishEl.querySelector('#finish-time')!;
    this.bestTimeEl = this.finishEl.querySelector('#best-time')!;
    this.newBestBadgeEl = this.finishEl.querySelector('#new-best-badge')!;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.mainEl.querySelector('#btn-start')!.addEventListener('click', () => this.callbacks.onStart());
    this.mainEl.querySelector('#btn-controls')!.addEventListener('click', () => {
      this.mainEl.classList.add('hidden');
      this.controlsEl.classList.remove('hidden');
    });
    this.controlsEl.querySelector('#btn-controls-back')!.addEventListener('click', () => {
      this.controlsEl.classList.add('hidden');
      this.mainEl.classList.remove('hidden');
    });

    const sensSlider = this.mainEl.querySelector('#sens-slider') as HTMLInputElement;
    const sensVal = this.mainEl.querySelector('#sens-val')!;
    sensSlider.addEventListener('input', () => {
      this.settings.sensitivity = parseFloat(sensSlider.value);
      sensVal.textContent = `${this.settings.sensitivity.toFixed(1)}x`;
      this.callbacks.onSettingsChange(this.settings);
    });

    const motionToggle = this.mainEl.querySelector('#motion-toggle') as HTMLInputElement;
    motionToggle.addEventListener('change', () => {
      this.settings.reducedMotion = motionToggle.checked;
      this.callbacks.onSettingsChange(this.settings);
    });

    this.pauseEl.querySelector('#btn-resume')!.addEventListener('click', () => this.callbacks.onResume());
    this.pauseEl.querySelector('#btn-restart-cp')!.addEventListener('click', () => this.callbacks.onRestartCheckpoint());
    this.pauseEl.querySelector('#btn-restart-all')!.addEventListener('click', () => this.callbacks.onRestartLevel());
    this.pauseEl.querySelector('#btn-main-menu')!.addEventListener('click', () => this.callbacks.onMainMenu());

    this.finishEl.querySelector('#btn-finish-restart')!.addEventListener('click', () => this.callbacks.onRestartLevel());
    this.finishEl.querySelector('#btn-finish-menu')!.addEventListener('click', () => this.callbacks.onMainMenu());
  }

  public showMain(): void {
    this.hideAll();
    this.mainEl.classList.remove('hidden');
  }

  public showPause(): void {
    this.hideAll();
    this.pauseEl.classList.remove('hidden');
  }

  public showFinish(completionTime: number, bestTime: number | null, isNewBest: boolean): void {
    this.hideAll();
    this.finishTimeEl.textContent = GameState.formatTime(completionTime);
    this.bestTimeEl.textContent = bestTime !== null ? GameState.formatTime(bestTime) : '--:--.--';
    this.newBestBadgeEl.classList.toggle('hidden', !isNewBest);
    this.finishEl.classList.remove('hidden');
  }

  public hideAll(): void {
    this.mainEl.classList.add('hidden');
    this.controlsEl.classList.add('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.add('hidden');
  }
}
