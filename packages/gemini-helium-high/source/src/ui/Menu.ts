import { formatTime, GameSettings, RunStats } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnToMenu: () => void;
  onSettingsChange: (next: GameSettings) => void;
}

export class Menu {
  private readonly root: HTMLElement;
  private readonly cb: MenuCallbacks;
  private settings: GameSettings;
  private showingControls = false;
  private previousView: 'main' | 'paused' = 'main';

  constructor(container: HTMLElement, settings: GameSettings, callbacks: MenuCallbacks) {
    this.root = container;
    this.settings = { ...settings };
    this.cb = callbacks;
  }

  public hide(): void {
    this.showingControls = false;
    this.root.innerHTML = '';
  }

  public showMainMenu(bestTime: number | null): void {
    this.showingControls = false;
    this.previousView = 'main';
    const bestMarkup =
      bestTime !== null
        ? `<div style="margin-top:12px;font-size:11px;font-weight:800;letter-spacing:0.14em;color:#526171;">BEST RUN: <span style="color:#eb1a1a;">${formatTime(bestTime)}</span></div>`
        : '';

    this.root.innerHTML = `
      <div class="menu-overlay">
        <div class="menu-card">
          <div class="menu-kicker">First-Person Rooftop Parkour</div>
          <h1 class="menu-title">ROOFTOP<br/><span>FLOW</span></h1>
          <p class="menu-subtitle">
            Sprint, vault, slide, wall-run, and zipline across the skyline. Follow the red runner accents to the finish portal.
          </p>
          ${bestMarkup}
          <div class="menu-actions">
            <button class="btn btn-primary" data-action="start">
              <span>Start Game</span>
              <span>&rarr;</span>
            </button>
            <button class="btn" data-action="controls">
              <span>Controls</span>
              <span>?</span>
            </button>
          </div>
          ${this.renderSettingsHTML()}
        </div>
      </div>
    `;
    this.bindCommonEvents();
  }

  public showControls(): void {
    this.showingControls = true;
    this.root.innerHTML = `
      <div class="menu-overlay centered">
        <div class="menu-card">
          <div class="menu-kicker">Movement Reference</div>
          <h2 class="menu-title" style="font-size:30px;">CONTROLS</h2>
          <div class="controls-grid">
            <span>Move</span><span class="controls-key">W A S D</span>
            <span>Look Around</span><span class="controls-key">MOUSE</span>
            <span>Sprint</span><span class="controls-key">SHIFT</span>
            <span>Jump / Wall-Jump</span><span class="controls-key">SPACE</span>
            <span>Slide</span><span class="controls-key">CTRL / C</span>
            <span>Vault / Zipline</span><span class="controls-key">E</span>
            <span>Restart Checkpoint</span><span class="controls-key">R</span>
            <span>Pause / Unlock Mouse</span><span class="controls-key">ESC</span>
          </div>
          <div class="menu-actions">
            <button class="btn btn-primary" data-action="back">
              <span>Back</span>
              <span>&larr;</span>
            </button>
          </div>
        </div>
      </div>
    `;
    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      if (this.previousView === 'paused') {
        this.showPauseMenu();
      } else {
        this.cb.onReturnToMenu();
      }
    });
  }

  public showPauseMenu(): void {
    this.showingControls = false;
    this.previousView = 'paused';
    this.root.innerHTML = `
      <div class="menu-overlay centered">
        <div class="menu-card">
          <div class="menu-kicker">Paused</div>
          <h2 class="menu-title" style="font-size:34px;">FLOW <span>HELD</span></h2>
          <div class="menu-actions">
            <button class="btn btn-primary" data-action="resume">
              <span>Resume Run</span>
              <span>&rarr;</span>
            </button>
            <button class="btn" data-action="restart-cp">
              <span>Restart Checkpoint</span>
              <span>R</span>
            </button>
            <button class="btn" data-action="restart-level">
              <span>Restart Level</span>
              <span>&circlearrowleft;</span>
            </button>
            <button class="btn" data-action="controls">
              <span>Controls</span>
              <span>?</span>
            </button>
            <button class="btn" data-action="menu">
              <span>Main Menu</span>
              <span>&larr;</span>
            </button>
          </div>
          ${this.renderSettingsHTML()}
        </div>
      </div>
    `;
    this.bindCommonEvents();
  }

  public showFinishScreen(stats: RunStats): void {
    this.showingControls = false;
    this.root.innerHTML = `
      <div class="menu-overlay centered">
        <div class="menu-card">
          <div class="menu-kicker">Run Finished</div>
          <h2 class="menu-title" style="font-size:34px;">LEVEL <span>COMPLETE</span></h2>
          ${stats.isNewBest ? '<div class="new-best-pill">New Personal Best</div>' : ''}
          <div class="finish-stats">
            <div class="stat-box accent">
              <div class="stat-label">Completion Time</div>
              <div class="stat-value">${formatTime(stats.elapsedTime)}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Best Time</div>
              <div class="stat-value">${stats.bestTime !== null ? formatTime(stats.bestTime) : '--:--.--'}</div>
            </div>
          </div>
          <div class="menu-actions">
            <button class="btn btn-primary" data-action="restart-level">
              <span>Restart Run</span>
              <span>&circlearrowleft;</span>
            </button>
            <button class="btn" data-action="menu">
              <span>Main Menu</span>
              <span>&larr;</span>
            </button>
          </div>
        </div>
      </div>
    `;
    this.bindCommonEvents();
  }

  private renderSettingsHTML(): string {
    return `
      <div class="menu-settings">
        <label class="setting-row">
          <span>Mouse Sensitivity</span>
          <span style="display:flex;align-items:center;gap:8px;">
            <input type="range" min="0.3" max="2.5" step="0.05" value="${this.settings.mouseSensitivity.toFixed(2)}" data-setting="sens" />
            <span class="setting-val" data-val="sens">${this.settings.mouseSensitivity.toFixed(2)}</span>
          </span>
        </label>
        <label class="setting-row">
          <span>Volume</span>
          <span style="display:flex;align-items:center;gap:8px;">
            <input type="range" min="0" max="1" step="0.05" value="${this.settings.volume.toFixed(2)}" data-setting="vol" />
            <span class="setting-val" data-val="vol">${Math.round(this.settings.volume * 100)}%</span>
          </span>
        </label>
        <label class="setting-row">
          <span>Reduce Camera Motion</span>
          <input type="checkbox" ${this.settings.reduceMotion ? 'checked' : ''} data-setting="motion" />
        </label>
      </div>
    `;
  }

  private bindCommonEvents(): void {
    this.root.querySelector('[data-action="start"]')?.addEventListener('click', () => this.cb.onStart());
    this.root.querySelector('[data-action="resume"]')?.addEventListener('click', () => this.cb.onResume());
    this.root.querySelector('[data-action="controls"]')?.addEventListener('click', () => this.showControls());
    this.root.querySelector('[data-action="restart-cp"]')?.addEventListener('click', () => this.cb.onRestartCheckpoint());
    this.root.querySelector('[data-action="restart-level"]')?.addEventListener('click', () => this.cb.onRestartLevel());
    this.root.querySelector('[data-action="menu"]')?.addEventListener('click', () => this.cb.onReturnToMenu());

    const sensInput = this.root.querySelector<HTMLInputElement>('[data-setting="sens"]');
    const sensVal = this.root.querySelector<HTMLElement>('[data-val="sens"]');
    sensInput?.addEventListener('input', () => {
      this.settings.mouseSensitivity = Number(sensInput.value);
      if (sensVal) sensVal.textContent = this.settings.mouseSensitivity.toFixed(2);
      this.cb.onSettingsChange({ ...this.settings });
    });

    const volInput = this.root.querySelector<HTMLInputElement>('[data-setting="vol"]');
    const volVal = this.root.querySelector<HTMLElement>('[data-val="vol"]');
    volInput?.addEventListener('input', () => {
      this.settings.volume = Number(volInput.value);
      if (volVal) volVal.textContent = `${Math.round(this.settings.volume * 100)}%`;
      this.cb.onSettingsChange({ ...this.settings });
    });

    const motionInput = this.root.querySelector<HTMLInputElement>('[data-setting="motion"]');
    motionInput?.addEventListener('change', () => {
      this.settings.reduceMotion = motionInput.checked;
      this.cb.onSettingsChange({ ...this.settings });
    });
  }

  public isShowingControls(): boolean {
    return this.showingControls;
  }
}
