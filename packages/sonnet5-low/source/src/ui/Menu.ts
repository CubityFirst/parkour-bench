import { Settings, formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
  onSettingsChanged: (settings: Settings) => void;
}

/**
 * Owns every full-screen overlay: main menu, controls panel, pause menu
 * and the finish screen. Plain DOM/CSS, built once and toggled via
 * hidden classes so there is no per-frame UI cost.
 */
export class Menu {
  private mainEl: HTMLDivElement;
  private controlsEl: HTMLDivElement;
  private pauseEl: HTMLDivElement;
  private finishEl: HTMLDivElement;

  constructor(parent: HTMLElement, private settings: Settings, private callbacks: MenuCallbacks) {
    this.mainEl = this.buildMain();
    this.controlsEl = this.buildControls();
    this.pauseEl = this.buildPause();
    this.finishEl = this.buildFinish();
    parent.appendChild(this.mainEl);
    parent.appendChild(this.controlsEl);
    parent.appendChild(this.pauseEl);
    parent.appendChild(this.finishEl);
  }

  private buildSettingsRows(container: HTMLElement) {
    const sensRow = document.createElement('div');
    sensRow.className = 'row';
    sensRow.innerHTML = `<span>Mouse Sensitivity</span>`;
    const sensInput = document.createElement('input');
    sensInput.type = 'range';
    sensInput.min = '0.3';
    sensInput.max = '3';
    sensInput.step = '0.05';
    sensInput.value = String(this.settings.mouseSensitivity);
    sensInput.addEventListener('input', () => {
      this.settings.mouseSensitivity = parseFloat(sensInput.value);
      this.callbacks.onSettingsChanged(this.settings);
    });
    sensRow.appendChild(sensInput);
    container.appendChild(sensRow);

    const motionRow = document.createElement('div');
    motionRow.className = 'row';
    motionRow.innerHTML = `<span>Reduce Camera Motion</span>`;
    const motionInput = document.createElement('input');
    motionInput.type = 'checkbox';
    motionInput.checked = this.settings.reduceCameraMotion;
    motionInput.addEventListener('change', () => {
      this.settings.reduceCameraMotion = motionInput.checked;
      this.callbacks.onSettingsChanged(this.settings);
    });
    motionRow.appendChild(motionInput);
    container.appendChild(motionRow);
  }

  private buildMain(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay';
    el.id = 'menu-main';
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.innerHTML = `
      <div class="title">ROOFTOP<span>FLOW</span></div>
      <div class="subtitle">A first-person parkour sprint</div>
    `;
    const startBtn = this.button('Start Game', () => this.callbacks.onStart());
    const controlsBtn = this.button('Controls', () => this.show(this.controlsEl), true);
    panel.appendChild(startBtn);
    panel.appendChild(controlsBtn);
    this.buildSettingsRows(panel);
    el.appendChild(panel);
    return el;
  }

  private buildControls(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay hidden';
    el.id = 'menu-controls';
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.innerHTML = `
      <div class="title" style="font-size:26px;">CONTROLS</div>
      <div class="controls-list">
        <div><b>WASD</b> Move</div>
        <div><b>Mouse</b> Look</div>
        <div><b>Shift</b> Sprint</div>
        <div><b>Space</b> Jump (hold for higher)</div>
        <div><b>Ctrl / C</b> Slide</div>
        <div><b>E</b> Vault obstacle</div>
        <div><b>R</b> Respawn at checkpoint</div>
        <div><b>Esc</b> Pause / unlock mouse</div>
      </div>
    `;
    const backBtn = this.button('Back', () => this.hide(this.controlsEl));
    panel.appendChild(backBtn);
    el.appendChild(panel);
    return el;
  }

  private buildPause(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay hidden';
    el.id = 'menu-pause';
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.innerHTML = `<div class="title" style="font-size:28px;">PAUSED</div>`;
    panel.appendChild(this.button('Resume', () => this.callbacks.onResume()));
    panel.appendChild(this.button('Restart Level', () => this.callbacks.onRestart()));
    this.buildSettingsRows(panel);
    panel.appendChild(this.button('Quit to Menu', () => this.callbacks.onQuitToMenu(), true));
    el.appendChild(panel);
    return el;
  }

  private buildFinish(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay hidden';
    el.id = 'menu-finish';
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.innerHTML = `
      <div class="finish-title">LEVEL COMPLETE</div>
      <div class="finish-stat"><span>Time</span><b id="finish-time">0:00.00</b></div>
      <div class="finish-stat"><span>Best Time</span><b id="finish-best">0:00.00</b></div>
    `;
    panel.appendChild(this.button('Restart', () => this.callbacks.onRestart()));
    panel.appendChild(this.button('Main Menu', () => this.callbacks.onQuitToMenu(), true));
    el.appendChild(panel);
    return el;
  }

  private button(label: string, onClick: () => void, secondary = false): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = secondary ? 'btn secondary' : 'btn';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  private show(el: HTMLElement) {
    el.classList.remove('hidden');
  }
  private hide(el: HTMLElement) {
    el.classList.add('hidden');
  }

  showMain() {
    this.show(this.mainEl);
    this.hide(this.pauseEl);
    this.hide(this.finishEl);
    this.hide(this.controlsEl);
  }

  showPause() {
    this.hide(this.mainEl);
    this.show(this.pauseEl);
    this.hide(this.finishEl);
  }

  showFinish(time: number, best: number) {
    this.hide(this.mainEl);
    this.hide(this.pauseEl);
    this.show(this.finishEl);
    (this.finishEl.querySelector('#finish-time') as HTMLElement).textContent = formatTime(time);
    (this.finishEl.querySelector('#finish-best') as HTMLElement).textContent = formatTime(best);
  }

  hideAll() {
    this.hide(this.mainEl);
    this.hide(this.pauseEl);
    this.hide(this.finishEl);
    this.hide(this.controlsEl);
  }
}
