import { GameState, formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
}

/** Owns all full-screen overlays: main menu, controls, pause, finish, loading. */
export class Menu {
  private root: HTMLElement;
  private mainEl!: HTMLElement;
  private controlsEl!: HTMLElement;
  private pauseEl!: HTMLElement;
  private finishEl!: HTMLElement;
  private loadingEl!: HTMLElement;

  constructor(
    parent: HTMLElement,
    private state: GameState,
    private cb: MenuCallbacks
  ) {
    this.root = document.createElement('div');
    parent.appendChild(this.root);
    this.build();
  }

  private build() {
    this.root.innerHTML = `
      <div class="loading" id="scr-loading">LOADING…</div>

      <div class="overlay" id="scr-main">
        <div class="panel">
          <div class="title">ROOFTOP <span class="flow">FLOW</span></div>
          <div class="subtitle">A first-person parkour sprint</div>
          <button class="btn primary" id="btn-start">Start Game</button>
          <button class="btn" id="btn-controls">Controls</button>
          <div class="settings" id="settings-main"></div>
          <div class="hint">Click Start, then move your mouse to look · Esc to pause</div>
        </div>
      </div>

      <div class="overlay hidden" id="scr-controls">
        <div class="panel">
          <div class="title" style="font-size:34px;letter-spacing:3px">CONTROLS</div>
          <div class="controls-list">
            <div><b>WASD</b> Move</div>
            <div><b>Mouse</b> Look</div>
            <div><b>Shift</b> Sprint</div>
            <div><b>Space</b> Jump / Wall-jump</div>
            <div><b>Ctrl / C</b> Slide</div>
            <div><b>E</b> Vault / Interact</div>
            <div><b>R</b> Restart from checkpoint</div>
            <div><b>Esc</b> Pause</div>
          </div>
          <button class="btn primary" id="btn-controls-back">Back</button>
        </div>
      </div>

      <div class="overlay hidden" id="scr-pause">
        <div class="panel">
          <div class="title" style="font-size:38px;letter-spacing:3px">PAUSED</div>
          <div class="subtitle">Take a breath</div>
          <button class="btn primary" id="btn-resume">Resume</button>
          <button class="btn" id="btn-restart-run">Restart Checkpoint</button>
          <button class="btn" id="btn-quit">Quit to Menu</button>
          <div class="settings" id="settings-pause"></div>
        </div>
      </div>

      <div class="overlay hidden" id="scr-finish">
        <div class="panel">
          <div class="title" style="font-size:40px;letter-spacing:3px">LEVEL <span class="flow">COMPLETE</span></div>
          <div class="result-time" id="finish-time">0:00.00</div>
          <div class="result-best" id="finish-best"></div>
          <button class="btn primary" id="btn-finish-restart">Run Again</button>
          <button class="btn" id="btn-finish-menu">Main Menu</button>
        </div>
      </div>
    `;

    this.mainEl = this.q('#scr-main');
    this.controlsEl = this.q('#scr-controls');
    this.pauseEl = this.q('#scr-pause');
    this.finishEl = this.q('#scr-finish');
    this.loadingEl = this.q('#scr-loading');

    this.q('#btn-start').addEventListener('click', () => this.cb.onStart());
    this.q('#btn-controls').addEventListener('click', () => this.show('controls'));
    this.q('#btn-controls-back').addEventListener('click', () => this.show('main'));
    this.q('#btn-resume').addEventListener('click', () => this.cb.onResume());
    this.q('#btn-restart-run').addEventListener('click', () => this.cb.onRestart());
    this.q('#btn-quit').addEventListener('click', () => this.cb.onQuitToMenu());
    this.q('#btn-finish-restart').addEventListener('click', () => this.cb.onStart());
    this.q('#btn-finish-menu').addEventListener('click', () => this.cb.onQuitToMenu());

    this.buildSettings(this.q('#settings-main'));
    this.buildSettings(this.q('#settings-pause'));
  }

  private buildSettings(host: HTMLElement) {
    const s = this.state.settings;
    host.innerHTML = `
      <div class="row">
        <label>Mouse Sensitivity</label>
        <input type="range" min="0.4" max="3" step="0.1" value="${s.sensitivity}" class="sens">
        <span class="val">${s.sensitivity.toFixed(1)}</span>
      </div>
      <div class="row">
        <label>Reduce Camera Motion</label>
        <div class="toggle ${s.reducedMotion ? 'on' : ''}">${s.reducedMotion ? 'ON' : 'OFF'}</div>
      </div>
    `;
    const sens = host.querySelector('.sens') as HTMLInputElement;
    const val = host.querySelector('.val') as HTMLElement;
    sens.addEventListener('input', () => {
      s.sensitivity = parseFloat(sens.value);
      val.textContent = s.sensitivity.toFixed(1);
      this.state.saveSettings();
      this.syncSettings();
    });
    const toggle = host.querySelector('.toggle') as HTMLElement;
    toggle.addEventListener('click', () => {
      s.reducedMotion = !s.reducedMotion;
      this.state.saveSettings();
      this.syncSettings();
    });
  }

  /** Re-render both settings blocks to keep them in sync. */
  private syncSettings() {
    this.buildSettings(this.q('#settings-main'));
    this.buildSettings(this.q('#settings-pause'));
  }

  private q<T extends HTMLElement = HTMLElement>(sel: string): T {
    return this.root.querySelector(sel) as T;
  }

  show(screen: 'main' | 'controls' | 'pause' | 'finish' | 'none') {
    this.mainEl.classList.toggle('hidden', screen !== 'main');
    this.controlsEl.classList.toggle('hidden', screen !== 'controls');
    this.pauseEl.classList.toggle('hidden', screen !== 'pause');
    this.finishEl.classList.toggle('hidden', screen !== 'finish');
  }

  hideLoading() {
    this.loadingEl.classList.add('hidden');
  }

  showFinish(time: number, isBest: boolean) {
    this.q('#finish-time').textContent = formatTime(time);
    const best = this.state.bestTime;
    const bestEl = this.q('#finish-best');
    if (isBest) {
      bestEl.textContent = 'NEW BEST TIME!';
      bestEl.classList.add('new');
    } else {
      bestEl.textContent = best !== null ? `BEST ${formatTime(best)}` : '';
      bestEl.classList.remove('new');
    }
    this.show('finish');
  }
}
