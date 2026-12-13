import { formatRunTime, GamePhase, GameSettings, RunStats } from '../game/GameState';

export interface MenuCallbacks {
  onStartGame: () => void;
  onResumeGame: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnToMenu: () => void;
  onSettingsChanged: (settings: GameSettings) => void;
}

/**
 * Manages Main Menu, Controls reference overlay, Pause Menu, and Finish Screen
 * with crisp Mirror's Edge white/charcoal/crimson minimalism.
 */
export class MenuUI {
  private readonly root: HTMLDivElement;
  private readonly callbacks: MenuCallbacks;
  private settings: GameSettings;

  private activeScreen: GamePhase | 'controls' = 'menu';
  private returnFromControls: 'menu' | 'paused' = 'menu';

  private readonly mainMenuEl: HTMLDivElement;
  private readonly controlsEl: HTMLDivElement;
  private readonly pauseEl: HTMLDivElement;
  private readonly finishEl: HTMLDivElement;

  private readonly menuBestBadge: HTMLDivElement;
  private readonly menuBestVal: HTMLElement;

  private readonly finishTimeVal: HTMLElement;
  private readonly finishBestBadge: HTMLElement;
  private readonly finishBestVal: HTMLElement;
  private readonly finishSpeedVal: HTMLElement;
  private readonly finishRespawnsVal: HTMLElement;

  constructor(container: HTMLElement, settings: GameSettings, callbacks: MenuCallbacks) {
    this.settings = { ...settings };
    this.callbacks = callbacks;

    this.root = document.createElement('div');
    container.appendChild(this.root);

    // 1. MAIN MENU
    this.mainMenuEl = document.createElement('div');
    this.mainMenuEl.className = 'overlay-backdrop left-aligned';
    this.mainMenuEl.innerHTML = `
      <div class="panel">
        <div class="brand-kicker">FIRST-PERSON ROOFTOP PARKOUR</div>
        <h1 class="brand-title">ROOFTOP FLOW</h1>
        <p class="brand-sub">
          Sprint, jump, slide, vault, and wall-run across sun-drenched glass towers.
          Follow the crimson Runner Vision cues from start to finish.
        </p>

        <div class="best-time-badge hidden" id="menu-best-badge">
          <span>BEST RUN</span>
          <strong id="menu-best-val">--:--.--</strong>
        </div>

        <div class="btn-stack">
          <button class="btn btn-primary" id="btn-start-game" type="button">START RUN</button>
          <button class="btn" id="btn-main-controls" type="button">CONTROLS</button>
        </div>

        <div class="settings-block" data-settings-slot="menu"></div>
      </div>
    `;
    this.root.appendChild(this.mainMenuEl);

    // 2. CONTROLS OVERLAY
    this.controlsEl = document.createElement('div');
    this.controlsEl.className = 'overlay-backdrop hidden';
    this.controlsEl.innerHTML = `
      <div class="panel wide">
        <div class="brand-kicker">RUNNER HANDBOOK</div>
        <h2 class="brand-title" style="font-size: 28px;">CONTROLS</h2>

        <div class="controls-grid">
          <div class="control-item"><span class="control-key">W A S D</span><span class="control-desc">Move</span></div>
          <div class="control-item"><span class="control-key">MOUSE</span><span class="control-desc">Look Around</span></div>
          <div class="control-item"><span class="control-key">SHIFT</span><span class="control-desc">Sprint</span></div>
          <div class="control-item"><span class="control-key">SPACE</span><span class="control-desc">Jump / Wall Jump</span></div>
          <div class="control-item"><span class="control-key">CTRL / C</span><span class="control-desc">Slide</span></div>
          <div class="control-item"><span class="control-key">E</span><span class="control-desc">Vault / Zipline</span></div>
          <div class="control-item"><span class="control-key">R</span><span class="control-desc">Restart Checkpoint</span></div>
          <div class="control-item"><span class="control-key">ESC</span><span class="control-desc">Pause / Unlock Mouse</span></div>
        </div>

        <div class="controls-tip">
          <strong>Runner Vision Tips:</strong> Jump alongside red-striped vertical walls to automatically
          wall-run, then press <strong>SPACE</strong> to kick off. Jump slightly short of a rooftop edge to
          auto-mantle up. Chain vaults, slides, and red springboard ramps to maintain maximum flow speed!
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" id="btn-controls-back" type="button">BACK</button>
        </div>
      </div>
    `;
    this.root.appendChild(this.controlsEl);

    // 3. PAUSE MENU
    this.pauseEl = document.createElement('div');
    this.pauseEl.className = 'overlay-backdrop hidden';
    this.pauseEl.innerHTML = `
      <div class="panel">
        <div class="brand-kicker">RUN PAUSED</div>
        <h2 class="brand-title" style="font-size: 32px;">ROOFTOP FLOW</h2>

        <div class="btn-stack">
          <button class="btn btn-primary" id="btn-resume" type="button">RESUME RUN</button>
          <button class="btn" id="btn-pause-checkpoint" type="button">RESTART CHECKPOINT (R)</button>
          <button class="btn" id="btn-pause-restart" type="button">RESTART LEVEL</button>
          <button class="btn" id="btn-pause-controls" type="button">CONTROLS</button>
          <button class="btn" id="btn-pause-menu" type="button">MAIN MENU</button>
        </div>

        <div class="settings-block" data-settings-slot="pause"></div>
      </div>
    `;
    this.root.appendChild(this.pauseEl);

    // 4. FINISH SCREEN
    this.finishEl = document.createElement('div');
    this.finishEl.className = 'overlay-backdrop hidden';
    this.finishEl.innerHTML = `
      <div class="panel wide">
        <div class="brand-kicker">COURSE CLEARED</div>
        <h2 class="brand-title" style="font-size: 36px;">LEVEL COMPLETE</h2>

        <div class="finish-time-hero">
          <div>
            <div class="finish-time-label">COMPLETION TIME</div>
            <span class="new-best-pill hidden" id="finish-new-best">NEW BEST</span>
          </div>
          <div class="finish-time-value" id="finish-time-val">00:00.00</div>
        </div>

        <div class="finish-stats-grid">
          <div class="stat-card">
            <div class="stat-label">BEST TIME</div>
            <div class="stat-value" id="finish-best-val">--:--.--</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">TOP SPEED</div>
            <div class="stat-value" id="finish-speed-val">0.0 m/s</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">RESPAWNS</div>
            <div class="stat-value" id="finish-respawns-val">0</div>
          </div>
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" id="btn-finish-restart" type="button">RESTART RUN</button>
          <button class="btn" id="btn-finish-menu" type="button">MAIN MENU</button>
        </div>
      </div>
    `;
    this.root.appendChild(this.finishEl);

    // Populate mirrored settings widgets into Main Menu and Pause Menu
    this.mountSettingsWidget(this.mainMenuEl.querySelector('[data-settings-slot="menu"]')!);
    this.mountSettingsWidget(this.pauseEl.querySelector('[data-settings-slot="pause"]')!);

    this.menuBestBadge = this.mainMenuEl.querySelector('#menu-best-badge')!;
    this.menuBestVal = this.mainMenuEl.querySelector('#menu-best-val')!;
    this.finishTimeVal = this.finishEl.querySelector('#finish-time-val')!;
    this.finishBestBadge = this.finishEl.querySelector('#finish-new-best')!;
    this.finishBestVal = this.finishEl.querySelector('#finish-best-val')!;
    this.finishSpeedVal = this.finishEl.querySelector('#finish-speed-val')!;
    this.finishRespawnsVal = this.finishEl.querySelector('#finish-respawns-val')!;

    // Wire button handlers
    this.mainMenuEl.querySelector('#btn-start-game')!.addEventListener('click', () => {
      this.callbacks.onStartGame();
    });
    this.mainMenuEl.querySelector('#btn-main-controls')!.addEventListener('click', () => {
      this.returnFromControls = 'menu';
      this.showScreen('controls');
    });
    this.controlsEl.querySelector('#btn-controls-back')!.addEventListener('click', () => {
      this.showScreen(this.returnFromControls);
    });
    this.pauseEl.querySelector('#btn-resume')!.addEventListener('click', () => {
      this.callbacks.onResumeGame();
    });
    this.pauseEl.querySelector('#btn-pause-checkpoint')!.addEventListener('click', () => {
      this.callbacks.onRestartCheckpoint();
    });
    this.pauseEl.querySelector('#btn-pause-restart')!.addEventListener('click', () => {
      this.callbacks.onRestartLevel();
    });
    this.pauseEl.querySelector('#btn-pause-controls')!.addEventListener('click', () => {
      this.returnFromControls = 'paused';
      this.showScreen('controls');
    });
    this.pauseEl.querySelector('#btn-pause-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });
    this.finishEl.querySelector('#btn-finish-restart')!.addEventListener('click', () => {
      this.callbacks.onRestartLevel();
    });
    this.finishEl.querySelector('#btn-finish-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });
  }

  private mountSettingsWidget(slot: HTMLElement): void {
    slot.innerHTML = `
      <div class="setting-row">
        <span>Mouse Sensitivity</span>
        <div class="setting-control">
          <input type="range" min="0.25" max="2.5" step="0.05" data-setting="sensitivity" />
          <span class="setting-value" data-setting-val="sensitivity"></span>
        </div>
      </div>
      <div class="setting-row">
        <span>Reduce Camera Motion</span>
        <button type="button" class="toggle-btn" data-setting="reducedMotion"></button>
      </div>
      <div class="setting-row">
        <span>Audio</span>
        <button type="button" class="toggle-btn" data-setting="audio"></button>
      </div>
    `;

    const range = slot.querySelector<HTMLInputElement>('input[data-setting="sensitivity"]')!;
    const motionBtn = slot.querySelector<HTMLButtonElement>('button[data-setting="reducedMotion"]')!;
    const audioBtn = slot.querySelector<HTMLButtonElement>('button[data-setting="audio"]')!;

    range.addEventListener('input', () => {
      this.settings = { ...this.settings, mouseSensitivity: Number(range.value) };
      this.syncSettingsControls();
      this.callbacks.onSettingsChanged({ ...this.settings });
    });

    motionBtn.addEventListener('click', () => {
      this.settings = { ...this.settings, reducedCameraMotion: !this.settings.reducedCameraMotion };
      this.syncSettingsControls();
      this.callbacks.onSettingsChanged({ ...this.settings });
    });

    audioBtn.addEventListener('click', () => {
      this.settings = { ...this.settings, muted: !this.settings.muted };
      this.syncSettingsControls();
      this.callbacks.onSettingsChanged({ ...this.settings });
    });

    this.syncSettingsControls();
  }

  private syncSettingsControls(): void {
    this.root.querySelectorAll<HTMLInputElement>('input[data-setting="sensitivity"]').forEach((el) => {
      el.value = String(this.settings.mouseSensitivity);
    });
    this.root.querySelectorAll<HTMLElement>('[data-setting-val="sensitivity"]').forEach((el) => {
      el.textContent = `${this.settings.mouseSensitivity.toFixed(2)}x`;
    });
    this.root.querySelectorAll<HTMLButtonElement>('button[data-setting="reducedMotion"]').forEach((btn) => {
      btn.textContent = this.settings.reducedCameraMotion ? 'ON' : 'OFF';
      btn.classList.toggle('active', this.settings.reducedCameraMotion);
    });
    this.root.querySelectorAll<HTMLButtonElement>('button[data-setting="audio"]').forEach((btn) => {
      btn.textContent = this.settings.muted ? 'MUTED' : 'ON';
      btn.classList.toggle('active', !this.settings.muted);
    });
  }

  public updateBestTime(bestTime: number | null): void {
    if (bestTime !== null) {
      this.menuBestVal.textContent = formatRunTime(bestTime);
      this.menuBestBadge.classList.remove('hidden');
    } else {
      this.menuBestBadge.classList.add('hidden');
    }
  }

  public showFinishStats(stats: RunStats): void {
    this.finishTimeVal.textContent = formatRunTime(stats.elapsedTime);
    this.finishBestBadge.classList.toggle('hidden', !stats.isNewBest);
    this.finishBestVal.textContent =
      stats.bestTime !== null ? formatRunTime(stats.bestTime) : formatRunTime(stats.elapsedTime);
    this.finishSpeedVal.textContent = `${stats.maxSpeed.toFixed(1)} m/s`;
    this.finishRespawnsVal.textContent = String(stats.respawns);
  }

  public showScreen(screen: GamePhase | 'controls'): void {
    this.activeScreen = screen;
    this.mainMenuEl.classList.toggle('hidden', screen !== 'menu');
    this.controlsEl.classList.toggle('hidden', screen !== 'controls');
    this.pauseEl.classList.toggle('hidden', screen !== 'paused');
    this.finishEl.classList.toggle('hidden', screen !== 'finished');
  }

  public getActiveScreen(): GamePhase | 'controls' {
    return this.activeScreen;
  }

  public dispose(): void {
    this.root.remove();
  }
}
