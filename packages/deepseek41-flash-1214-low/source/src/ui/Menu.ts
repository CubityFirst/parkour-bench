import type { GameSettings } from '../game/GameState';
import { formatTime } from './HUD';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onRestartCheckpoint: () => void;
  onMainMenu: () => void;
  onSettingsChange: (partial: Partial<GameSettings>) => void;
  onUiSound: () => void;
}

export interface PauseSnapshot {
  time: number;
  checkpointIndex: number;
  checkpointTotal: number;
  checkpointName: string;
  best: number | null;
}

export interface FinishSplit {
  label: string;
  seconds: number | null;
}

export interface FinishSummary {
  time: number;
  best: number | null;
  isNewBest: boolean;
  splits: FinishSplit[];
  checkpointsReached: number;
  checkpointTotal: number;
}

type ActiveScreen = 'menu' | 'paused' | 'finish' | 'controls' | null;

function sensitivityRow(scope: string): string {
  return `
    <div class="setting">
      <div class="setting-row">
        <label for="sens-${scope}">Mouse sensitivity</label>
        <output data-sens-output>1.00</output>
      </div>
      <input class="range js-sensitivity" id="sens-${scope}" type="range" min="0.4" max="2" step="0.05" value="1" />
      <div class="range-scale"><span>PRECISE</span><span>FAST</span></div>
    </div>
  `;
}

function motionRow(): string {
  return `
    <div class="setting">
      <div class="setting-row"><span>Camera motion</span></div>
      <div class="segmented js-motion" role="group" aria-label="Camera motion">
        <button type="button" data-value="full">FULL</button>
        <button type="button" data-value="reduced">REDUCED</button>
      </div>
    </div>
  `;
}

function soundRow(): string {
  return `
    <div class="setting">
      <div class="setting-row"><span>Sound</span></div>
      <div class="segmented js-sound" role="group" aria-label="Sound">
        <button type="button" data-value="on">ON</button>
        <button type="button" data-value="off">OFF</button>
      </div>
    </div>
  `;
}

/**
 * All DOM menus and overlays: main menu, pause, controls manual and the finish
 * screen. Purely presentational; Game owns state transitions through callbacks.
 */
export class Menu {
  private readonly root: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private activeScreen: ActiveScreen = null;
  private controlsReturn: 'menu' | 'paused' = 'menu';
  private controlsOpen = false;
  private pausedAt = 0;
  private lastSettings: GameSettings;

  constructor(root: HTMLElement, callbacks: MenuCallbacks, settings: GameSettings) {
    this.root = root;
    this.callbacks = callbacks;
    this.lastSettings = { ...settings };
    this.root.innerHTML = this.template();
    this.bindEvents();
    this.setSettings(settings);
  }

  private template(): string {
    return `
      <!-- ============================== MAIN MENU ============================== -->
      <section class="screen screen-menu" id="screen-menu" aria-label="Main menu">
        <div class="menu-shade" aria-hidden="true"></div>
        <header class="menu-header">
          <div class="brand-lockup">
            <span class="brand-glyph" aria-hidden="true"><i></i><i></i></span>
            <span class="brand-name">ROOFTOP FLOW</span>
            <span class="brand-divider"></span>
            <span class="brand-meta">SECTOR 07 / MERIDIAN HEIGHTS</span>
          </div>
          <div class="menu-best-chip">
            <span>LOCAL BEST</span>
            <strong id="menu-best">—</strong>
          </div>
        </header>

        <main class="menu-hero">
          <div class="eyebrow"><span class="eyebrow-line"></span>FIRST-PERSON ROOFTOP PARKOUR</div>
          <h1 class="menu-title">
            <span class="title-top">ROOFTOP</span>
            <span class="title-bottom"><em>FLOW</em><i class="title-slash" aria-hidden="true"></i></span>
          </h1>
          <p class="menu-tagline">One city. Six rooftops. No brakes.<br />Sprint, slide and run the walls all the way to the finish line.</p>
          <div class="menu-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btn-start">
              <span class="btn-play" aria-hidden="true"></span>
              <span>START RUN</span>
              <kbd>ENTER</kbd>
            </button>
            <button type="button" class="btn btn-outline" id="btn-controls">CONTROLS</button>
          </div>
          <div class="menu-route-preview" aria-label="Route sections">
            <div class="route-step"><b>01</b><span>TUTORIAL</span></div>
            <div class="route-step"><b>02</b><span>ROOFTOPS</span></div>
            <div class="route-step"><b>03</b><span>SLIDES</span></div>
            <div class="route-step"><b>04</b><span>WALL RUN</span></div>
            <div class="route-step"><b>05</b><span>COMBO</span></div>
            <div class="route-step"><b>06</b><span>FINISH</span></div>
          </div>
        </main>

        <aside class="menu-settings glass-dark" aria-label="Run settings">
          <div class="panel-heading"><span>RUN SETTINGS</span><i></i></div>
          ${sensitivityRow('menu')}
          ${motionRow()}
          <p class="setting-note">Reduced tones down head bob, camera roll, FOV stretch and landing shake.</p>
          ${soundRow()}
          <div class="panel-foot">WASD MOVE · SHIFT SPRINT · SPACE JUMP<br />CTRL SLIDE · E VAULT · ESC PAUSE</div>
        </aside>

        <footer class="menu-footer">
          <span>NO ENEMIES. NO GUNS. JUST MOMENTUM.</span>
          <span>v1.0 · BUILT FOR THE DESKTOP BROWSER</span>
        </footer>
      </section>

      <!-- ================================ PAUSE ================================ -->
      <section class="screen screen-pause" id="screen-pause" aria-label="Pause menu">
        <div class="pause-shade" aria-hidden="true"></div>
        <div class="pause-card glass-dark">
          <div class="eyebrow"><span class="eyebrow-line"></span>RUN PAUSED</div>
          <h2 class="pause-title">PAUSED</h2>
          <div class="pause-stats">
            <div><span>RUN TIME</span><strong id="pause-time">00:00.00</strong></div>
            <div><span>CHECKPOINT</span><strong id="pause-checkpoint">CP 0 / 5</strong><small id="pause-checkpoint-name">START</small></div>
            <div><span>LOCAL BEST</span><strong id="pause-best">—</strong></div>
          </div>
          <div class="pause-actions">
            <button type="button" class="btn btn-primary btn-block" id="btn-resume"><span>RESUME RUN</span><kbd>ESC</kbd></button>
            <div class="btn-row">
              <button type="button" class="btn btn-outline" id="btn-pause-checkpoint">RESTART CHECKPOINT</button>
              <button type="button" class="btn btn-outline" id="btn-pause-restart">RESTART RUN</button>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-ghost" id="btn-pause-controls">CONTROLS</button>
              <button type="button" class="btn btn-ghost" id="btn-pause-menu">MAIN MENU</button>
            </div>
          </div>
          <div class="pause-settings">
            ${sensitivityRow('pause')}
            ${motionRow()}
            ${soundRow()}
          </div>
        </div>
      </section>

      <!-- =============================== FINISH =============================== -->
      <section class="screen screen-finish" id="screen-finish" aria-label="Finish screen">
        <div class="finish-shade" aria-hidden="true"></div>
        <div class="finish-content">
          <div class="eyebrow"><span class="eyebrow-line"></span>RUN COMPLETE · SECTOR 07</div>
          <h2 class="finish-title">LEVEL <em>COMPLETE</em></h2>
          <div class="finish-stats glass-dark">
            <div class="finish-stat finish-stat-main">
              <span>YOUR TIME</span>
              <strong id="finish-time">00:00.00</strong>
              <div class="best-badge" id="finish-new-best"><i></i>NEW LOCAL BEST</div>
            </div>
            <div class="finish-stat">
              <span>LOCAL BEST</span>
              <strong id="finish-best">00:00.00</strong>
            </div>
            <div class="finish-stat">
              <span>CHECKPOINTS</span>
              <strong id="finish-checkpoints">5 / 5</strong>
            </div>
          </div>
          <div class="finish-splits" id="finish-splits"></div>
          <div class="finish-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btn-finish-restart"><span>RUN AGAIN</span><kbd>ENTER</kbd></button>
            <button type="button" class="btn btn-outline" id="btn-finish-menu">MAIN MENU</button>
          </div>
        </div>
      </section>

      <!-- ============================== CONTROLS ============================== -->
      <div class="screen screen-controls" id="modal-controls" role="dialog" aria-modal="true" aria-label="Controls and movement guide">
        <div class="controls-shade" aria-hidden="true"></div>
        <div class="controls-card glass-dark">
          <div class="controls-head">
            <div>
              <div class="eyebrow"><span class="eyebrow-line"></span>FIELD MANUAL</div>
              <h2 class="controls-title">CONTROLS &amp; MOVEMENT</h2>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-controls-close">CLOSE <kbd>ESC</kbd></button>
          </div>
          <div class="controls-grid">
            <div class="controls-col">
              <h3>BASIC CONTROLS</h3>
              <div class="control-row"><div class="keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div><span>Move</span></div>
              <div class="control-row"><div class="keys"><kbd>MOUSE</kbd></div><span>Look around</span></div>
              <div class="control-row"><div class="keys"><kbd>SHIFT</kbd></div><span>Sprint</span></div>
              <div class="control-row"><div class="keys"><kbd>SPACE</kbd></div><span>Jump — hold for a higher arc</span></div>
              <div class="control-row"><div class="keys"><kbd>CTRL</kbd><span class="key-or">/</span><kbd>C</kbd></div><span>Slide — lowers your body and keeps momentum</span></div>
              <div class="control-row"><div class="keys"><kbd>E</kbd></div><span>Vault red barriers and obstacles</span></div>
              <div class="control-row"><div class="keys"><kbd>R</kbd></div><span>Restart from the latest checkpoint</span></div>
              <div class="control-row"><div class="keys"><kbd>ESC</kbd></div><span>Pause and release the mouse</span></div>
            </div>
            <div class="controls-col">
              <h3>PARKOUR NOTES</h3>
              <ul class="tips">
                <li><b>Slides.</b> Press CTRL or C while running. Hold your line to slip under low red ducts, then jump out of the slide to keep the boost.</li>
                <li><b>Wall runs.</b> Jump alongside a red wall at speed and the run attaches automatically. Press SPACE to kick off; you cannot chain the same wall forever.</li>
                <li><b>Vaults.</b> Face a red barrier and press E to swing over it without losing speed. Ledge recovery is automatic when you fall just short of a roof.</li>
                <li><b>Runner Vision.</b> Red pads, walls, ducts and plates mark the fast line. Checkpoints span the whole rooftop, so sprint through their gates.</li>
              </ul>
              <div class="controls-flow"><span>SPRINT</span><i>→</i><span>JUMP</span><i>→</i><span>SLIDE</span><i>→</i><span>WALL RUN</span><i>→</i><span>FINISH</span></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    const q = <T extends HTMLElement>(selector: string): T => this.root.querySelector(selector) as T;

    q<HTMLButtonElement>('#btn-start').addEventListener('click', () => this.callbacks.onStart());
    q<HTMLButtonElement>('#btn-controls').addEventListener('click', () => this.showControls('menu'));
    q<HTMLButtonElement>('#btn-resume').addEventListener('click', () => this.callbacks.onResume());
    q<HTMLButtonElement>('#btn-pause-checkpoint').addEventListener('click', () => this.callbacks.onRestartCheckpoint());
    q<HTMLButtonElement>('#btn-pause-restart').addEventListener('click', () => this.callbacks.onRestartRun());
    q<HTMLButtonElement>('#btn-pause-controls').addEventListener('click', () => this.showControls('paused'));
    q<HTMLButtonElement>('#btn-pause-menu').addEventListener('click', () => this.callbacks.onMainMenu());
    q<HTMLButtonElement>('#btn-finish-restart').addEventListener('click', () => this.callbacks.onRestartRun());
    q<HTMLButtonElement>('#btn-finish-menu').addEventListener('click', () => this.callbacks.onMainMenu());
    q<HTMLButtonElement>('#btn-controls-close').addEventListener('click', () => this.closeControls());

    // Settings controls (delegated so all copies stay in sync).
    this.root.addEventListener('input', (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains('js-sensitivity')) {
        const value = parseFloat((target as HTMLInputElement).value);
        if (Number.isFinite(value)) this.callbacks.onSettingsChange({ sensitivity: value });
      }
    });
    this.root.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.closest('button')) this.callbacks.onUiSound();
      const option = target.closest<HTMLButtonElement>('.segmented button');
      if (!option) return;
      const group = option.parentElement;
      if (!group) return;
      if (group.classList.contains('js-motion')) {
        this.callbacks.onSettingsChange({ reducedMotion: option.dataset.value === 'reduced' });
      } else if (group.classList.contains('js-sound')) {
        this.callbacks.onSettingsChange({ soundOn: option.dataset.value === 'on' });
      }
    });

    window.addEventListener('keydown', this.handleKeyDown);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    if (this.controlsOpen) {
      if (event.code === 'Escape' || event.code === 'Enter') {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.closeControls();
      }
      return;
    }
    if (this.activeScreen === 'menu' && event.code === 'Enter') {
      event.preventDefault();
      this.callbacks.onStart();
    } else if (this.activeScreen === 'finish' && event.code === 'Enter') {
      event.preventDefault();
      this.callbacks.onRestartRun();
    } else if (this.activeScreen === 'paused' && event.code === 'Escape') {
      // Ignore the tail of the very Escape press that just paused the run.
      if (performance.now() - this.pausedAt < 260) return;
      event.preventDefault();
      this.callbacks.onResume();
    }
  };

  private setScreen(screen: 'menu' | 'paused' | 'finish' | null): void {
    const map: Record<string, string> = {
      menu: '#screen-menu',
      paused: '#screen-pause',
      finish: '#screen-finish',
    };
    for (const key of Object.keys(map)) {
      const el = this.root.querySelector(map[key]);
      el?.classList.toggle('is-active', key === screen);
      el?.setAttribute('aria-hidden', key === screen ? 'false' : 'true');
    }
    this.activeScreen = screen;
  }

  showMain(best: number | null): void {
    this.controlsOpen = false;
    this.root.querySelector('#modal-controls')?.classList.remove('is-active');
    this.setScreen('menu');
    this.setBest(best);
  }

  showPause(snapshot: PauseSnapshot): void {
    this.controlsOpen = false;
    this.pausedAt = performance.now();
    this.root.querySelector('#modal-controls')?.classList.remove('is-active');
    this.setScreen('paused');
    const time = this.root.querySelector('#pause-time');
    const cp = this.root.querySelector('#pause-checkpoint');
    const cpName = this.root.querySelector('#pause-checkpoint-name');
    const best = this.root.querySelector('#pause-best');
    if (time) time.textContent = formatTime(snapshot.time);
    if (cp) cp.textContent = `CP ${snapshot.checkpointIndex} / ${snapshot.checkpointTotal}`;
    if (cpName) cpName.textContent = snapshot.checkpointName.toUpperCase();
    if (best) best.textContent = snapshot.best === null ? '—' : formatTime(snapshot.best);
  }

  showFinish(summary: FinishSummary): void {
    this.controlsOpen = false;
    this.root.querySelector('#modal-controls')?.classList.remove('is-active');
    this.setScreen('finish');
    const time = this.root.querySelector('#finish-time');
    const best = this.root.querySelector('#finish-best');
    const badge = this.root.querySelector('#finish-new-best');
    const cps = this.root.querySelector('#finish-checkpoints');
    const splits = this.root.querySelector('#finish-splits');
    if (time) time.textContent = formatTime(summary.time);
    if (best) best.textContent = summary.best === null ? '—' : formatTime(summary.best);
    if (badge) badge.classList.toggle('is-shown', summary.isNewBest);
    if (cps) cps.textContent = `${summary.checkpointsReached} / ${summary.checkpointTotal}`;
    if (splits) {
      splits.innerHTML = summary.splits
        .map(
          (split, i) => `
            <div class="split-item">
              <span class="split-num">${String(i + 1).padStart(2, '0')}</span>
              <span class="split-label">${split.label}</span>
              <b>${split.seconds === null ? '—' : formatTime(split.seconds)}</b>
            </div>
          `,
        )
        .join('');
    }
  }

  hideAll(): void {
    this.controlsOpen = false;
    this.root.querySelector('#modal-controls')?.classList.remove('is-active');
    this.setScreen(null);
  }

  showControls(returnTo: 'menu' | 'paused'): void {
    this.controlsReturn = returnTo;
    this.controlsOpen = true;
    const modal = this.root.querySelector('#modal-controls');
    modal?.classList.add('is-active');
    modal?.setAttribute('aria-hidden', 'false');
    const closeBtn = this.root.querySelector('#btn-controls-close') as HTMLButtonElement | null;
    closeBtn?.focus({ preventScroll: true });
  }

  closeControls(): void {
    if (!this.controlsOpen) return;
    this.controlsOpen = false;
    const modal = this.root.querySelector('#modal-controls');
    modal?.classList.remove('is-active');
    modal?.setAttribute('aria-hidden', 'true');
    void this.controlsReturn;
  }

  isControlsOpen(): boolean {
    return this.controlsOpen;
  }

  getActiveScreen(): ActiveScreen {
    return this.activeScreen;
  }

  setBest(best: number | null): void {
    const menuBest = this.root.querySelector('#menu-best');
    const pauseBest = this.root.querySelector('#pause-best');
    const finishBest = this.root.querySelector('#finish-best');
    const text = best === null ? '—' : formatTime(best);
    if (menuBest) menuBest.textContent = text;
    if (pauseBest) pauseBest.textContent = text;
    if (finishBest) finishBest.textContent = text;
  }

  setSettings(settings: GameSettings): void {
    this.lastSettings = { ...settings };
    this.root.querySelectorAll<HTMLInputElement>('.js-sensitivity').forEach((input) => {
      input.value = String(settings.sensitivity);
    });
    this.root.querySelectorAll<HTMLElement>('[data-sens-output]').forEach((el) => {
      el.textContent = settings.sensitivity.toFixed(2);
    });
    this.root.querySelectorAll<HTMLElement>('.js-motion').forEach((group) => {
      group.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.classList.toggle('is-active', (btn.dataset.value === 'reduced') === settings.reducedMotion);
      });
    });
    this.root.querySelectorAll<HTMLElement>('.js-sound').forEach((group) => {
      group.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.classList.toggle('is-active', (btn.dataset.value === 'on') === settings.soundOn);
      });
    });
  }

  getSettings(): GameSettings {
    return { ...this.lastSettings };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
  }
}
