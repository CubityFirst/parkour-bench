import { formatTime, GamePhase, GameSettings, RunStats } from '../game/GameState';

export interface MenuCallbacks {
  onStartRun: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartCourse: () => void;
  onReturnToMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

const CONTROLS_HTML = `
  <div class="controls-grid">
    <div class="ctrl-row"><kbd>W A S D</kbd><span>Move</span></div>
    <div class="ctrl-row"><kbd>MOUSE</kbd><span>Look Around</span></div>
    <div class="ctrl-row"><kbd>SHIFT</kbd><span>Sprint / Build Momentum</span></div>
    <div class="ctrl-row"><kbd>SPACE</kbd><span>Jump / Wall Kick / Dismount</span></div>
    <div class="ctrl-row"><kbd>CTRL / C</kbd><span>Slide Under Ducts</span></div>
    <div class="ctrl-row"><kbd>E</kbd><span>Vault / Grab Zipline</span></div>
    <div class="ctrl-row"><kbd>R</kbd><span>Respawn at Checkpoint</span></div>
    <div class="ctrl-row"><kbd>ESC</kbd><span>Pause / Unlock Mouse</span></div>
  </div>
`;

export class MenuUI {
  private readonly root: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private settings: GameSettings;

  private readonly overlay: HTMLElement;
  private readonly mainPanel: HTMLElement;
  private readonly pausePanel: HTMLElement;
  private readonly finishPanel: HTMLElement;
  private readonly controlsModal: HTMLElement;

  private showControls = false;

  constructor(root: HTMLElement, initialSettings: GameSettings, callbacks: MenuCallbacks) {
    this.root = root;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;

    this.overlay = document.createElement('div');
    this.overlay.className = 'menu-overlay';
    this.overlay.innerHTML = `
      <div class="menu-card" id="menu-main">
        <div class="brand-accent"></div>
        <h1 class="brand-title">CRESTLINE</h1>
        <p class="brand-subtitle">HIGH-ALTITUDE ROOFTOP PARKOUR</p>
        <div class="best-badge hidden" id="main-best-badge"></div>

        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-start">START RUN</button>
          <button class="btn btn-secondary" id="btn-controls">CONTROLS</button>
        </div>

        <div class="settings-block">
          <div class="setting-row">
            <label for="main-sens">Mouse Sensitivity</label>
            <div class="slider-wrap">
              <input type="range" id="main-sens" min="0.2" max="2.5" step="0.05" />
              <span class="setting-val" id="main-sens-val">1.00×</span>
            </div>
          </div>
          <label class="toggle-row">
            <span>Reduce Camera Motion</span>
            <input type="checkbox" id="main-motion" />
          </label>
          <label class="toggle-row">
            <span>Mute Audio</span>
            <input type="checkbox" id="main-mute" />
          </label>
        </div>
        <p class="menu-footnote">Follow Signal Red architectural accents across six rooftop zones.</p>
      </div>

      <div class="menu-card hidden" id="menu-pause">
        <div class="brand-accent"></div>
        <h2 class="panel-title">PAUSED</h2>
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-resume">RESUME</button>
          <button class="btn btn-secondary" id="btn-cp-restart">RESTART CHECKPOINT (R)</button>
          <button class="btn btn-secondary" id="btn-course-restart">RESTART COURSE</button>
          <button class="btn btn-ghost" id="btn-pause-controls">CONTROLS</button>
          <button class="btn btn-ghost" id="btn-to-menu">MAIN MENU</button>
        </div>

        <div class="settings-block">
          <div class="setting-row">
            <label for="pause-sens">Mouse Sensitivity</label>
            <div class="slider-wrap">
              <input type="range" id="pause-sens" min="0.2" max="2.5" step="0.05" />
              <span class="setting-val" id="pause-sens-val">1.00×</span>
            </div>
          </div>
          <label class="toggle-row">
            <span>Reduce Camera Motion</span>
            <input type="checkbox" id="pause-motion" />
          </label>
          <label class="toggle-row">
            <span>Mute Audio</span>
            <input type="checkbox" id="pause-mute" />
          </label>
        </div>
      </div>

      <div class="menu-card hidden" id="menu-finish">
        <div class="brand-accent"></div>
        <div class="finish-kicker">EXTRACTION HELIPAD REACHED</div>
        <h2 class="panel-title">LEVEL COMPLETE</h2>
        <div class="finish-new-best hidden" id="finish-new-best">NEW PERSONAL BEST</div>

        <div class="finish-stats">
          <div class="stat-box">
            <div class="stat-label">RUN TIME</div>
            <div class="stat-value" id="finish-time">00:00.00</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">BEST TIME</div>
            <div class="stat-value" id="finish-best">--:--.--</div>
          </div>
        </div>

        <div class="splits-list" id="finish-splits"></div>

        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-finish-restart">RUN AGAIN</button>
          <button class="btn btn-secondary" id="btn-finish-menu">MAIN MENU</button>
        </div>
      </div>

      <div class="menu-card controls-card hidden" id="menu-controls">
        <div class="brand-accent"></div>
        <h2 class="panel-title">CONTROLS</h2>
        ${CONTROLS_HTML}
        <p class="controls-tip">
          Tip: Jump into tall red-striped walls while sprinting forward to wall-run, then press
          <strong>Space</strong> to kick off. Near ledges, hold forward to mantle cleanly.
        </p>
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-close-controls">BACK</button>
        </div>
      </div>
    `;

    this.root.appendChild(this.overlay);

    this.mainPanel = this.overlay.querySelector('#menu-main')!;
    this.pausePanel = this.overlay.querySelector('#menu-pause')!;
    this.finishPanel = this.overlay.querySelector('#menu-finish')!;
    this.controlsModal = this.overlay.querySelector('#menu-controls')!;

    this.bindEvents();
    this.syncSettingsInputs();
  }

  private bindEvents(): void {
    this.overlay.querySelector('#btn-start')!.addEventListener('click', () => {
      this.showControls = false;
      this.callbacks.onStartRun();
    });

    this.overlay.querySelector('#btn-controls')!.addEventListener('click', () => {
      this.showControls = true;
      this.controlsModal.classList.remove('hidden');
      this.mainPanel.classList.add('hidden');
    });

    this.overlay.querySelector('#btn-pause-controls')!.addEventListener('click', () => {
      this.showControls = true;
      this.controlsModal.classList.remove('hidden');
      this.pausePanel.classList.add('hidden');
    });

    this.overlay.querySelector('#btn-close-controls')!.addEventListener('click', () => {
      this.showControls = false;
      this.controlsModal.classList.add('hidden');
      if (this.lastPhase === 'paused') {
        this.pausePanel.classList.remove('hidden');
      } else {
        this.mainPanel.classList.remove('hidden');
      }
    });

    this.overlay.querySelector('#btn-resume')!.addEventListener('click', () => {
      this.callbacks.onResume();
    });

    this.overlay.querySelector('#btn-cp-restart')!.addEventListener('click', () => {
      this.callbacks.onRestartCheckpoint();
    });

    this.overlay.querySelector('#btn-course-restart')!.addEventListener('click', () => {
      this.callbacks.onRestartCourse();
    });

    this.overlay.querySelector('#btn-to-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });

    this.overlay.querySelector('#btn-finish-restart')!.addEventListener('click', () => {
      this.callbacks.onRestartCourse();
    });

    this.overlay.querySelector('#btn-finish-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });

    // Settings bindings (synced between Main Menu & Pause Menu)
    const sensInputs = [
      this.overlay.querySelector<HTMLInputElement>('#main-sens')!,
      this.overlay.querySelector<HTMLInputElement>('#pause-sens')!,
    ];
    sensInputs.forEach((input) => {
      input.addEventListener('input', () => {
        this.settings.mouseSensitivity = parseFloat(input.value);
        this.syncSettingsInputs();
        this.callbacks.onSettingsChange({ ...this.settings });
      });
    });

    const motionInputs = [
      this.overlay.querySelector<HTMLInputElement>('#main-motion')!,
      this.overlay.querySelector<HTMLInputElement>('#pause-motion')!,
    ];
    motionInputs.forEach((input) => {
      input.addEventListener('change', () => {
        this.settings.reducedMotion = input.checked;
        this.syncSettingsInputs();
        this.callbacks.onSettingsChange({ ...this.settings });
      });
    });

    const muteInputs = [
      this.overlay.querySelector<HTMLInputElement>('#main-mute')!,
      this.overlay.querySelector<HTMLInputElement>('#pause-mute')!,
    ];
    muteInputs.forEach((input) => {
      input.addEventListener('change', () => {
        this.settings.muted = input.checked;
        this.syncSettingsInputs();
        this.callbacks.onSettingsChange({ ...this.settings });
      });
    });
  }

  private lastPhase: GamePhase = 'menu';

  private syncSettingsInputs(): void {
    const sensVal = this.settings.mouseSensitivity.toFixed(2) + '×';
    this.overlay.querySelector<HTMLInputElement>('#main-sens')!.value = String(
      this.settings.mouseSensitivity
    );
    this.overlay.querySelector<HTMLInputElement>('#pause-sens')!.value = String(
      this.settings.mouseSensitivity
    );
    this.overlay.querySelector('#main-sens-val')!.textContent = sensVal;
    this.overlay.querySelector('#pause-sens-val')!.textContent = sensVal;

    this.overlay.querySelector<HTMLInputElement>('#main-motion')!.checked =
      this.settings.reducedMotion;
    this.overlay.querySelector<HTMLInputElement>('#pause-motion')!.checked =
      this.settings.reducedMotion;

    this.overlay.querySelector<HTMLInputElement>('#main-mute')!.checked = this.settings.muted;
    this.overlay.querySelector<HTMLInputElement>('#pause-mute')!.checked = this.settings.muted;
  }

  public setPhase(phase: GamePhase, stats: RunStats): void {
    this.lastPhase = phase;
    this.showControls = false;
    this.controlsModal.classList.add('hidden');

    if (phase === 'playing') {
      this.overlay.classList.add('hidden');
      return;
    }

    this.overlay.classList.remove('hidden');
    this.mainPanel.classList.toggle('hidden', phase !== 'menu');
    this.pausePanel.classList.toggle('hidden', phase !== 'paused');
    this.finishPanel.classList.toggle('hidden', phase !== 'finished');

    if (phase === 'menu') {
      const badge = this.overlay.querySelector('#main-best-badge')!;
      if (stats.bestTime !== null) {
        badge.textContent = `PERSONAL BEST  •  ${formatTime(stats.bestTime)}`;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }

    if (phase === 'finished') {
      this.overlay.querySelector('#finish-time')!.textContent = formatTime(stats.elapsedTime);
      this.overlay.querySelector('#finish-best')!.textContent =
        stats.bestTime !== null ? formatTime(stats.bestTime) : formatTime(stats.elapsedTime);
      this.overlay
        .querySelector('#finish-new-best')!
        .classList.toggle('hidden', !stats.isNewBest);

      const splitsEl = this.overlay.querySelector('#finish-splits')!;
      if (stats.splits.length > 0) {
        splitsEl.innerHTML = stats.splits
          .map(
            (sp) => `
          <div class="split-row">
            <span>${String(sp.index).padStart(2, '0')} ${sp.name}</span>
            <span class="split-time">${formatTime(sp.time)}</span>
          </div>`
          )
          .join('');
      } else {
        splitsEl.innerHTML = '';
      }
    }
  }

  public isControlsOpen(): boolean {
    return this.showControls;
  }

  public dispose(): void {
    this.overlay.remove();
  }
}
