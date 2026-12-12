import { GameState } from '../game/GameState';

export class Menu {
  private el: HTMLElement;

  constructor(container: HTMLElement, private state: GameState) {
    this.el = document.createElement('div');
    this.el.id = 'menu';
    container.appendChild(this.el);
    this.render();
  }

  private render() {
    this.el.innerHTML = `
      <h1>ROOFTOP FLOW</h1>
      <div class="subtitle">Urban Parkour</div>
      <button class="menu-btn red" id="btn-start">START GAME</button>
      <button class="menu-btn" id="btn-controls">CONTROLS</button>
      <div style="margin-top: 1.5rem; display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
        <div class="settings-row">
          <label>MOUSE SENSITIVITY</label>
          <input type="range" id="sens-slider" min="0.0005" max="0.006" step="0.0001"
            value="${this.state.settings.mouseSensitivity}" />
          <span id="sens-val">${(this.state.settings.mouseSensitivity * 1000).toFixed(1)}</span>
        </div>
        <div class="settings-row">
          <label>REDUCED CAMERA MOTION</label>
          <input type="checkbox" id="reduce-motion" ${this.state.settings.reducedMotion ? 'checked' : ''}
            style="width:20px;height:20px;accent-color:#e63e3e;" />
        </div>
      </div>
      <div id="controls-panel" style="display:none; margin-top: 1.5rem;">
        <div class="controls-list">
          <span class="key">W A S D</span><span>Move</span>
          <span class="key">MOUSE</span><span>Look</span>
          <span class="key">SHIFT</span><span>Sprint</span>
          <span class="key">SPACE</span><span>Jump</span>
          <span class="key">CTRL / C</span><span>Slide</span>
          <span class="key">E</span><span>Vault</span>
          <span class="key">R</span><span>Checkpoint respawn</span>
          <span class="key">ESC</span><span>Pause</span>
        </div>
        <button class="menu-btn" id="btn-close-controls">CLOSE</button>
      </div>
    `;
  }

  show(onStart: () => void) {
    this.el.style.display = 'flex';
    this.render();

    this.el.querySelector('#btn-start')!.addEventListener('click', () => {
      this.hide();
      onStart();
    });

    this.el.querySelector('#btn-controls')!.addEventListener('click', () => {
      const p = this.el.querySelector('#controls-panel') as HTMLElement;
      p.style.display = p.style.display === 'none' ? 'block' : 'none';
    });

    this.el.querySelector('#btn-close-controls')?.addEventListener('click', () => {
      (this.el.querySelector('#controls-panel') as HTMLElement).style.display = 'none';
    });

    const sensSlider = this.el.querySelector('#sens-slider') as HTMLInputElement;
    const sensVal = this.el.querySelector('#sens-val') as HTMLElement;
    sensSlider.addEventListener('input', () => {
      this.state.settings.mouseSensitivity = parseFloat(sensSlider.value);
      sensVal.textContent = (this.state.settings.mouseSensitivity * 1000).toFixed(1);
      this.state.saveSens();
    });

    (this.el.querySelector('#reduce-motion') as HTMLInputElement).addEventListener('change', (e) => {
      this.state.settings.reducedMotion = (e.target as HTMLInputElement).checked;
    });
  }

  hide() {
    this.el.style.display = 'none';
  }
}
