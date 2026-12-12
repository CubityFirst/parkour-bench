import { GameState } from '../game/GameState';

type MenuScreen = 'main' | 'controls' | 'none';

export class Menu {
  private container: HTMLElement;
  private current: MenuScreen = 'main';
  private onStartGame: () => void;

  constructor(container: HTMLElement, gameState: GameState, onStart: () => void) {
    this.container = container;
    this.onStartGame = onStart;
    this.renderMain(gameState);
  }

  private renderMain(gs: GameState) {
    this.current = 'main';
    this.container.innerHTML = `
      <div id="main-menu">
        <div class="menu-title">ROOFTOP FLOW</div>
        <div class="menu-subtitle">Parkour · Movement · Speed</div>
        <button class="menu-btn primary" id="btn-start">START RUN</button>
        <button class="menu-btn" id="btn-controls">CONTROLS</button>
        <div class="menu-settings">
          <div class="setting-row">
            <label>Mouse Sensitivity</label>
            <input type="range" id="sens-slider" min="0.5" max="4" step="0.1" value="${(gs.mouseSensitivity / 0.002).toFixed(1)}">
            <span class="setting-val" id="sens-val">${(gs.mouseSensitivity / 0.002).toFixed(1)}x</span>
          </div>
          <div class="setting-row">
            <label>Reduced Camera Motion</label>
            <input type="range" id="motion-slider" min="0" max="1" step="1" value="${gs.reducedMotion ? 1 : 0}">
            <span class="setting-val" id="motion-val">${gs.reducedMotion ? 'ON' : 'OFF'}</span>
          </div>
        </div>
      </div>
    `;

    this.container.querySelector('#btn-start')!.addEventListener('click', () => {
      this.hide();
      this.onStartGame();
    });

    this.container.querySelector('#btn-controls')!.addEventListener('click', () => {
      this.renderControls(gs);
    });

    const sensSlider = this.container.querySelector('#sens-slider') as HTMLInputElement;
    sensSlider.addEventListener('input', () => {
      gs.mouseSensitivity = parseFloat(sensSlider.value) * 0.002;
      (this.container.querySelector('#sens-val') as HTMLElement).textContent = `${parseFloat(sensSlider.value).toFixed(1)}x`;
    });

    const motionSlider = this.container.querySelector('#motion-slider') as HTMLInputElement;
    motionSlider.addEventListener('input', () => {
      gs.reducedMotion = motionSlider.value === '1';
      (this.container.querySelector('#motion-val') as HTMLElement).textContent = gs.reducedMotion ? 'ON' : 'OFF';
    });
  }

  private renderControls(gs: GameState) {
    this.current = 'controls';
    this.container.innerHTML = `
      <div id="controls-screen">
        <h2>CONTROLS</h2>
        <div class="ctrl-grid">
          <span class="ctrl-key">WASD</span><span class="ctrl-desc">Move</span>
          <span class="ctrl-key">Mouse</span><span class="ctrl-desc">Look</span>
          <span class="ctrl-key">Shift</span><span class="ctrl-desc">Sprint</span>
          <span class="ctrl-key">Space</span><span class="ctrl-desc">Jump</span>
          <span class="ctrl-key">Ctrl / C</span><span class="ctrl-desc">Slide</span>
          <span class="ctrl-key">E</span><span class="ctrl-desc">Vault</span>
          <span class="ctrl-key">R</span><span class="ctrl-desc">Respawn at checkpoint</span>
          <span class="ctrl-key">Esc</span><span class="ctrl-desc">Pause</span>
        </div>
        <button class="menu-btn" id="btn-back" style="margin-top:32px">BACK</button>
      </div>
    `;
    this.container.querySelector('#btn-back')!.addEventListener('click', () => this.renderMain(gs));
  }

  showPause(gs: GameState, onResume: () => void) {
    this.container.innerHTML = `
      <div id="pause-menu">
        <h2>PAUSED</h2>
        <button class="menu-btn primary" id="btn-resume">RESUME</button>
        <button class="menu-btn" id="btn-restart">RESTART</button>
        <button class="menu-btn" id="btn-mainmenu">MAIN MENU</button>
      </div>
    `;
    this.container.querySelector('#btn-resume')!.addEventListener('click', () => {
      this.hide();
      onResume();
    });
    this.container.querySelector('#btn-restart')!.addEventListener('click', () => {
      this.hide();
      onResume();
    });
    this.container.querySelector('#btn-mainmenu')!.addEventListener('click', () => {
      gs.phase = 'menu';
      this.renderMain(gs);
    });
  }

  showFinish(gs: GameState, onRestart: () => void) {
    const timeStr = gs.formatTime(gs.elapsedTime);
    const bestStr = gs.bestTime !== null ? gs.formatTime(gs.bestTime) : '—';
    const isNewBest = gs.bestTime !== null && Math.abs(gs.elapsedTime - gs.bestTime) < 0.01;
    this.container.innerHTML = `
      <div id="finish-screen">
        <h1>LEVEL COMPLETE</h1>
        <div class="finish-time">${timeStr}</div>
        <div class="finish-best">Best: <span>${bestStr}</span>${isNewBest ? ' ✦ NEW BEST' : ''}</div>
        <button class="menu-btn primary" id="btn-restart">RUN AGAIN</button>
        <button class="menu-btn" id="btn-mainmenu2">MAIN MENU</button>
      </div>
    `;
    this.container.querySelector('#btn-restart')!.addEventListener('click', () => {
      this.hide();
      onRestart();
    });
    this.container.querySelector('#btn-mainmenu2')!.addEventListener('click', () => {
      gs.phase = 'menu';
      this.renderMain(gs);
    });
  }

  hide() {
    this.container.innerHTML = '';
    this.current = 'none';
  }

  isVisible() { return this.current !== 'none'; }
}
