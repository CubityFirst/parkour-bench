import { GameState } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onReturnToMenu: () => void;
  onSettingsChange: () => void;
}

/**
 * All full-screen overlays: main menu, controls, pause and finish screen,
 * plus the shared settings controls (sensitivity, camera motion, volume).
 */
export class Menu {
  private root: HTMLDivElement;
  private panels: Record<string, HTMLDivElement> = {};

  constructor(
    parent: HTMLElement,
    private readonly state: GameState,
    private readonly cb: MenuCallbacks,
  ) {
    this.root = document.createElement('div');
    this.root.id = 'overlay';
    parent.appendChild(this.root);

    this.buildMainMenu();
    this.buildControls();
    this.buildPause();
    this.buildFinish();
    this.showMenu();
  }

  // ------------------------------------------------------------- shared pieces

  private settingsMarkup(prefix: string): string {
    const s = this.state.settings;
    return `
      <div class="settings">
        <label class="setting">
          <span>Mouse sensitivity</span>
          <input type="range" id="${prefix}-sens" min="0.2" max="3" step="0.05" value="${s.mouseSensitivity}">
          <output id="${prefix}-sens-val">${s.mouseSensitivity.toFixed(2)}</output>
        </label>
        <label class="setting">
          <span>Master volume</span>
          <input type="range" id="${prefix}-vol" min="0" max="1" step="0.05" value="${s.masterVolume}">
          <output id="${prefix}-vol-val">${Math.round(s.masterVolume * 100)}%</output>
        </label>
        <label class="setting checkbox">
          <span>Reduce camera motion</span>
          <input type="checkbox" id="${prefix}-motion" ${s.reduceMotion ? 'checked' : ''}>
        </label>
      </div>
    `;
  }

  private wireSettings(prefix: string): void {
    const sens = this.root.querySelector<HTMLInputElement>(`#${prefix}-sens`);
    const sensVal = this.root.querySelector<HTMLOutputElement>(`#${prefix}-sens-val`);
    const vol = this.root.querySelector<HTMLInputElement>(`#${prefix}-vol`);
    const volVal = this.root.querySelector<HTMLOutputElement>(`#${prefix}-vol-val`);
    const motion = this.root.querySelector<HTMLInputElement>(`#${prefix}-motion`);

    sens?.addEventListener('input', () => {
      this.state.settings.mouseSensitivity = parseFloat(sens.value);
      if (sensVal) sensVal.textContent = parseFloat(sens.value).toFixed(2);
      this.state.saveSettings();
      this.cb.onSettingsChange();
    });
    vol?.addEventListener('input', () => {
      this.state.settings.masterVolume = parseFloat(vol.value);
      if (volVal) volVal.textContent = `${Math.round(parseFloat(vol.value) * 100)}%`;
      this.state.saveSettings();
      this.cb.onSettingsChange();
    });
    motion?.addEventListener('change', () => {
      this.state.settings.reduceMotion = motion.checked;
      this.state.saveSettings();
      this.cb.onSettingsChange();
    });
  }

  // ----------------------------------------------------------------- panels

  private buildMainMenu(): void {
    const p = document.createElement('div');
    p.className = 'panel menu-panel';
    p.innerHTML = `
      <div class="brand">
        <h1>ROOFTOP<span>FLOW</span></h1>
        <p class="tagline">Keep your momentum. Never stop running.</p>
      </div>
      <div class="menu-actions">
        <button class="btn primary" id="btn-start">START GAME</button>
        <button class="btn" id="btn-controls">CONTROLS</button>
      </div>
      ${this.settingsMarkup('m')}
      <p class="hint-line">Click START, then move your mouse to look. Press <kbd>Esc</kbd> to pause.</p>
    `;
    this.root.appendChild(p);
    this.panels.menu = p;

    p.querySelector('#btn-start')!.addEventListener('click', () => this.cb.onStart());
    p.querySelector('#btn-controls')!.addEventListener('click', () => this.showPanel('controls'));
    this.wireSettings('m');
  }

  private buildControls(): void {
    const p = document.createElement('div');
    p.className = 'panel controls-panel';
    p.innerHTML = `
      <h2>CONTROLS</h2>
      <table class="controls-table">
        <tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>Move</td></tr>
        <tr><td>Mouse</td><td>Look around</td></tr>
        <tr><td><kbd>Shift</kbd></td><td>Sprint</td></tr>
        <tr><td><kbd>Space</kbd></td><td>Jump (hold for higher)</td></tr>
        <tr><td><kbd>Ctrl</kbd> / <kbd>C</kbd></td><td>Slide</td></tr>
        <tr><td><kbd>E</kbd></td><td>Vault / interact</td></tr>
        <tr><td><kbd>R</kbd></td><td>Restart from checkpoint</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>Pause / release mouse</td></tr>
      </table>
      <p class="tip">Wall-run: sprint toward a <b class="red">red wall</b> beside a gap, jump, and keep moving. Jump again to leap off.</p>
      <button class="btn" id="btn-controls-back">BACK</button>
    `;
    this.root.appendChild(p);
    this.panels.controls = p;
    p.querySelector('#btn-controls-back')!.addEventListener('click', () => this.showPanel('menu'));
  }

  private buildPause(): void {
    const p = document.createElement('div');
    p.className = 'panel pause-panel';
    p.innerHTML = `
      <h2>PAUSED</h2>
      <div class="menu-actions">
        <button class="btn primary" id="btn-resume">RESUME</button>
        <button class="btn" id="btn-restart">RESTART RUN</button>
        <button class="btn" id="btn-quit">MAIN MENU</button>
      </div>
      ${this.settingsMarkup('p')}
    `;
    this.root.appendChild(p);
    this.panels.pause = p;
    p.querySelector('#btn-resume')!.addEventListener('click', () => this.cb.onResume());
    p.querySelector('#btn-restart')!.addEventListener('click', () => this.cb.onRestartRun());
    p.querySelector('#btn-quit')!.addEventListener('click', () => this.cb.onReturnToMenu());
    this.wireSettings('p');
  }

  private buildFinish(): void {
    const p = document.createElement('div');
    p.className = 'panel finish-panel';
    p.innerHTML = `
      <h2 class="finish-title">LEVEL COMPLETE</h2>
      <div class="finish-times">
        <div class="time-row"><span>TIME</span><b id="finish-time">0:00.000</b></div>
        <div class="time-row best"><span>BEST</span><b id="finish-best">—</b></div>
        <div class="new-best" id="finish-newbest">NEW BEST!</div>
      </div>
      <div class="menu-actions">
        <button class="btn primary" id="btn-finish-restart">RUN AGAIN</button>
        <button class="btn" id="btn-finish-menu">MAIN MENU</button>
      </div>
    `;
    this.root.appendChild(p);
    this.panels.finish = p;
    p.querySelector('#btn-finish-restart')!.addEventListener('click', () => this.cb.onRestartRun());
    p.querySelector('#btn-finish-menu')!.addEventListener('click', () => this.cb.onReturnToMenu());
  }

  // ------------------------------------------------------------------ control

  private showPanel(name: string | null): void {
    this.root.style.display = name ? 'flex' : 'none';
    for (const [key, el] of Object.entries(this.panels)) {
      el.style.display = key === name ? 'flex' : 'none';
    }
  }

  showMenu(): void {
    this.refreshSettingsInputs('m');
    this.showPanel('menu');
  }

  showPause(): void {
    this.refreshSettingsInputs('p');
    this.showPanel('pause');
  }

  showFinish(isBest: boolean): void {
    const timeEl = this.root.querySelector('#finish-time')!;
    const bestEl = this.root.querySelector('#finish-best')!;
    const newBestEl = this.root.querySelector<HTMLDivElement>('#finish-newbest')!;
    timeEl.textContent = GameState.formatTime(this.state.runTime);
    bestEl.textContent = this.state.bestTime !== null ? GameState.formatTime(this.state.bestTime) : '—';
    newBestEl.style.display = isBest ? 'block' : 'none';
    this.showPanel('finish');
  }

  hide(): void {
    this.showPanel(null);
  }

  /** Re-sync slider/checkbox positions with current settings. */
  private refreshSettingsInputs(prefix: string): void {
    const s = this.state.settings;
    const sens = this.root.querySelector<HTMLInputElement>(`#${prefix}-sens`);
    const vol = this.root.querySelector<HTMLInputElement>(`#${prefix}-vol`);
    const motion = this.root.querySelector<HTMLInputElement>(`#${prefix}-motion`);
    if (sens) sens.value = String(s.mouseSensitivity);
    if (vol) vol.value = String(s.masterVolume);
    if (motion) motion.checked = s.reduceMotion;
  }

  dispose(): void {
    this.root.remove();
  }
}
