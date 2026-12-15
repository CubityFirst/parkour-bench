import {
  formatTime,
  type BestRun,
  type GameSettings,
  type RunStats,
} from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onRestartCheckpoint: () => void;
  onQuitToMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

function settingsMarkup(prefix: string): string {
  return `
    <div class="settings-grid">
      <div class="setting">
        <div class="setting-head">
          <label for="${prefix}-sens">MOUSE SENSITIVITY</label>
          <output for="${prefix}-sens" data-sens-val>1.00</output>
        </div>
        <input class="slider" id="${prefix}-sens" data-sens type="range" min="0.3" max="2.5" step="0.05" value="1" />
      </div>
      <div class="setting">
        <div class="setting-head">
          <span>CAMERA MOTION</span>
          <span class="setting-value" data-motion-label>FULL</span>
        </div>
        <div class="segmented" role="group" aria-label="Camera motion">
          <button type="button" class="seg-btn" data-motion="full">Full</button>
          <button type="button" class="seg-btn" data-motion="reduced">Reduced</button>
        </div>
      </div>
    </div>
  `;
}

const ARROW_SVG = `
  <svg class="btn-arrow" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h13M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/>
  </svg>
`;

const CONTROLS_ROWS: Array<[string[], string, string]> = [
  [['W', 'A', 'S', 'D'], 'Move', 'Directional running relative to your view'],
  [['MOUSE'], 'Look around', 'Unlocked when paused with Esc'],
  [['SHIFT'], 'Sprint', 'Reach top speed and carry momentum over gaps'],
  [['SPACE'], 'Jump / wall-jump', 'Hold for a higher jump; press while on a red wall to leap off'],
  [['C', 'CTRL'], 'Slide', 'C is easiest while holding W; duck under red ducts, Space jumps out'],
  [['E'], 'Vault', 'Clear low red barriers and air-conditioning units'],
  [['R'], 'Restart checkpoint', 'Instant respawn at your last saved checkpoint'],
  [['ESC'], 'Pause / unlock mouse', 'Stops the timer and releases the cursor'],
];

/**
 * Owns every DOM overlay outside the in-game HUD: main menu, pause, controls
 * reference and the level-complete screen.
 */
export class MenuUI {
  private readonly root: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private settings: GameSettings;

  private readonly screenMain: HTMLElement;
  private readonly screenPause: HTMLElement;
  private readonly screenFinish: HTMLElement;
  private readonly controlsModal: HTMLElement;
  private readonly bestValue: HTMLElement;
  private readonly pauseInfo: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly finishBest: HTMLElement;
  private readonly finishNewBest: HTMLElement;
  private readonly finishCps: HTMLElement;
  private readonly finishSpeed: HTMLElement;
  private readonly finishFalls: HTMLElement;

  private controlsOpen = false;

  constructor(root: HTMLElement, settings: GameSettings, callbacks: MenuCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.settings = { ...settings };

    const controlRows = CONTROLS_ROWS.map(
      ([keys, action, detail]) => `
        <div class="controls-row">
          <div class="controls-keys">${keys.map((k) => `<kbd>${k}</kbd>`).join('')}</div>
          <div class="controls-action">
            <strong>${action}</strong>
            <span>${detail}</span>
          </div>
        </div>
      `,
    ).join('');

    root.innerHTML = `
      <section class="screen screen-main" data-screen="main" aria-label="Main menu">
        <div class="menu-shade"></div>
        <div class="menu-content">
          <header class="menu-topline">
            <span class="brand-chip"><span class="brand-dot"></span>ROOFTOP FLOW</span>
            <span class="topline-place">DISTRICT 07&nbsp;&nbsp;//&nbsp;&nbsp;SUNLIT LINE</span>
          </header>

          <div class="menu-hero">
            <div class="eyebrow"><span class="eyebrow-line"></span>FIRST-PERSON PARKOUR</div>
            <h1 class="hero-title">
              <span class="hero-line">ROOFTOP</span>
              <span class="hero-line hero-line--accent">FLOW<span class="hero-tag">RUN THE<br/>SKYLINE</span></span>
            </h1>
            <p class="hero-lead">
              The city is your track. Sprint the skyline, slide under the steel, and keep your momentum alive all the way to the red arch.
            </p>
          </div>

          <div class="menu-actions">
            <button type="button" class="btn btn-primary btn-large" id="btn-start">
              <span>Start Game</span>${ARROW_SVG}
            </button>
            <button type="button" class="btn btn-ghost btn-large" id="btn-controls-main">Controls</button>
          </div>

          <div class="settings-card">
            <div class="settings-card-title"><span>RUN SETUP</span><span class="settings-rule"></span></div>
            ${settingsMarkup('main')}
          </div>

          <footer class="menu-footer">
            <div class="best-chip">
              <span class="best-label">BEST RUN</span>
              <span class="best-value" data-el="best">--:--.---</span>
            </div>
            <span class="footer-note">CLICK TO CAPTURE MOUSE&nbsp;&nbsp;·&nbsp;&nbsp;ESC TO PAUSE&nbsp;&nbsp;·&nbsp;&nbsp;HEADPHONES RECOMMENDED</span>
          </footer>
        </div>
        <div class="menu-side-meta">
          <span class="side-meta-line"></span>
          <span>ELEVATION 60 M</span>
          <span class="side-meta-divider"></span>
          <span>SIX SECTIONS</span>
          <span class="side-meta-divider"></span>
          <span>ONE LINE</span>
        </div>
      </section>

      <section class="screen screen-dim screen-pause" data-screen="pause" aria-label="Paused">
        <div class="pause-panel">
          <div class="panel-kicker"><span class="kicker-bar"></span>RUN PAUSED</div>
          <h2 class="panel-title">PAUSED</h2>
          <p class="panel-sub">Catch your breath. The clock is stopped.</p>
          <div class="pause-info" data-el="pause-info">00:00.000&nbsp;&nbsp;·&nbsp;&nbsp;CHECKPOINT 0 / 4</div>

          <div class="pause-actions">
            <button type="button" class="btn btn-primary" id="btn-resume"><span>Resume Run</span>${ARROW_SVG}</button>
            <button type="button" class="btn btn-ghost" id="btn-restart-checkpoint">Restart Checkpoint</button>
            <button type="button" class="btn btn-ghost" id="btn-restart-pause">Restart Run</button>
            <button type="button" class="btn btn-ghost" id="btn-controls-pause">Controls</button>
          </div>

          <div class="pause-settings-card">
            ${settingsMarkup('pause')}
          </div>

          <button type="button" class="btn-text" id="btn-quit-pause">Quit to Main Menu</button>
        </div>
      </section>

      <section class="screen screen-finish" data-screen="finish" aria-label="Level complete">
        <div class="finish-shade"></div>
        <div class="finish-content">
          <div class="panel-kicker"><span class="kicker-bar"></span>RUN COMPLETE&nbsp;&nbsp;//&nbsp;&nbsp;ROOFTOP FLOW</div>
          <h2 class="finish-title">LEVEL <span>COMPLETE</span></h2>
          <p class="finish-lead">Clean line. The skyline is yours.</p>

          <div class="finish-times">
            <div class="finish-time-main">
              <span class="time-label">YOUR TIME</span>
              <strong class="finish-time" data-el="finish-time">00:00.000</strong>
            </div>
            <div class="finish-time-best">
              <span class="time-label">BEST TIME</span>
              <strong class="finish-best" data-el="finish-best">00:00.000</strong>
              <span class="newbest" data-el="newbest">NEW BEST</span>
            </div>
          </div>

          <div class="finish-stats">
            <div class="finish-stat"><span>CHECKPOINTS</span><strong data-el="finish-cps">4 / 4</strong></div>
            <div class="finish-stat"><span>TOP SPEED</span><strong data-el="finish-speed">0.0 M/S</strong></div>
            <div class="finish-stat"><span>RESPAWNS</span><strong data-el="finish-falls">0</strong></div>
          </div>

          <div class="finish-actions">
            <button type="button" class="btn btn-primary btn-large" id="btn-finish-restart"><span>Restart Run</span>${ARROW_SVG}</button>
            <button type="button" class="btn btn-ghost btn-large" id="btn-finish-menu">Main Menu</button>
          </div>
          <p class="finish-quote">“Don’t look down. Again.”</p>
        </div>
      </section>

      <div class="modal" data-el="controls-modal" role="dialog" aria-modal="true" aria-label="Controls">
        <div class="modal-backdrop" data-el="controls-backdrop"></div>
        <div class="modal-panel">
          <button type="button" class="modal-close" id="btn-controls-close" aria-label="Close controls">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>
          </button>
          <div class="panel-kicker"><span class="kicker-bar"></span>FIELD MANUAL</div>
          <h2 class="modal-title">CONTROLS</h2>
          <div class="controls-list">${controlRows}</div>
          <div class="controls-tip">
            <span class="controls-tip-mark">RUNNER VISION</span>
            <p>Red marks the line. Slide under red ducts, vault red barriers and jump along the red walls. Momentum is everything — land in a slide, leap out of slides and wall-runs, and always keep moving.</p>
          </div>
        </div>
      </div>
    `;

    const q = <T extends HTMLElement>(selector: string): T => {
      const node = root.querySelector<T>(selector);
      if (!node) throw new Error(`Menu element not found: ${selector}`);
      return node;
    };

    this.screenMain = q('[data-screen="main"]');
    this.screenPause = q('[data-screen="pause"]');
    this.screenFinish = q('[data-screen="finish"]');
    this.controlsModal = q('[data-el="controls-modal"]');
    this.bestValue = q('[data-el="best"]');
    this.pauseInfo = q('[data-el="pause-info"]');
    this.finishTime = q('[data-el="finish-time"]');
    this.finishBest = q('[data-el="finish-best"]');
    this.finishNewBest = q('[data-el="newbest"]');
    this.finishCps = q('[data-el="finish-cps"]');
    this.finishSpeed = q('[data-el="finish-speed"]');
    this.finishFalls = q('[data-el="finish-falls"]');

    this.bindEvents();
    this.syncSettingsUI();
  }

  private bindEvents(): void {
    const q = <T extends HTMLElement>(selector: string): T => {
      const node = this.root.querySelector<T>(selector);
      if (!node) throw new Error(`Menu element not found: ${selector}`);
      return node;
    };

    q('#btn-start').addEventListener('click', () => this.callbacks.onStart());
    q('#btn-controls-main').addEventListener('click', () => this.openControls());
    q('#btn-resume').addEventListener('click', () => this.callbacks.onResume());
    q('#btn-restart-checkpoint').addEventListener('click', () => this.callbacks.onRestartCheckpoint());
    q('#btn-restart-pause').addEventListener('click', () => this.callbacks.onRestartRun());
    q('#btn-controls-pause').addEventListener('click', () => this.openControls());
    q('#btn-quit-pause').addEventListener('click', () => this.callbacks.onQuitToMenu());
    q('#btn-finish-restart').addEventListener('click', () => this.callbacks.onRestartRun());
    q('#btn-finish-menu').addEventListener('click', () => this.callbacks.onQuitToMenu());
    q('#btn-controls-close').addEventListener('click', () => this.closeControls());
    q('[data-el="controls-backdrop"]').addEventListener('click', () => this.closeControls());

    // Sensitivity sliders (main + pause share state)
    this.root.querySelectorAll<HTMLInputElement>('input[data-sens]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const value = Math.min(2.5, Math.max(0.3, parseFloat(slider.value)));
        this.applySettings({ ...this.settings, mouseSensitivity: value });
      });
    });

    // Camera motion segmented buttons
    this.root.querySelectorAll<HTMLButtonElement>('.seg-btn[data-motion]').forEach((button) => {
      button.addEventListener('click', () => {
        const mode = button.dataset.motion;
        this.applySettings({ ...this.settings, cameraMotion: mode === 'full' });
      });
    });
  }

  private applySettings(next: GameSettings): void {
    this.settings = {
      mouseSensitivity: Math.min(2.5, Math.max(0.3, next.mouseSensitivity)),
      cameraMotion: next.cameraMotion,
    };
    this.syncSettingsUI();
    this.callbacks.onSettingsChange({ ...this.settings });
  }

  private syncSettingsUI(): void {
    this.root.querySelectorAll<HTMLInputElement>('input[data-sens]').forEach((slider) => {
      slider.value = this.settings.mouseSensitivity.toFixed(2);
    });
    this.root.querySelectorAll<HTMLElement>('[data-sens-val]').forEach((out) => {
      out.textContent = this.settings.mouseSensitivity.toFixed(2);
    });
    this.root.querySelectorAll<HTMLElement>('[data-motion-label]').forEach((label) => {
      label.textContent = this.settings.cameraMotion ? 'FULL' : 'REDUCED';
    });
    this.root.querySelectorAll<HTMLButtonElement>('.seg-btn[data-motion]').forEach((btn) => {
      const isFull = btn.dataset.motion === 'full';
      const active = isFull === this.settings.cameraMotion;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  setSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.syncSettingsUI();
  }

  private hideAllScreens(): void {
    this.screenMain.classList.remove('is-active');
    this.screenPause.classList.remove('is-active');
    this.screenFinish.classList.remove('is-active');
    this.closeControls();
  }

  showMain(best: BestRun | null): void {
    this.hideAllScreens();
    this.bestValue.textContent = best ? formatTime(best.time) : '--:--.---';
    this.screenMain.classList.add('is-active');
  }

  showPause(time: number, passed: number, total: number): void {
    this.hideAllScreens();
    this.pauseInfo.innerHTML = `${formatTime(time)}&nbsp;&nbsp;·&nbsp;&nbsp;CHECKPOINT ${passed} / ${total}`;
    this.screenPause.classList.add('is-active');
  }

  showFinish(stats: RunStats, best: BestRun, isNewBest: boolean): void {
    this.hideAllScreens();
    this.finishTime.textContent = formatTime(stats.time);
    this.finishBest.textContent = formatTime(best.time);
    this.finishNewBest.classList.toggle('is-visible', isNewBest);
    this.finishCps.textContent = `${stats.checkpoints} / 4`;
    this.finishSpeed.textContent = `${stats.topSpeed.toFixed(1)} M/S`;
    this.finishFalls.textContent = String(stats.falls);
    this.screenFinish.classList.add('is-active');
  }

  hideAll(): void {
    this.hideAllScreens();
  }

  openControls(): void {
    this.controlsOpen = true;
    this.controlsModal.classList.add('is-open');
  }

  closeControls(): void {
    this.controlsOpen = false;
    this.controlsModal.classList.remove('is-open');
  }

  isControlsOpen(): boolean {
    return this.controlsOpen;
  }
}
