import { Settings } from '../game/GameState';

export class Menu {
  root: HTMLDivElement;
  controlsPanel: HTMLDivElement;

  onStart: (() => void) | null = null;
  onSettingsChange: ((s: Partial<Settings>) => void) | null = null;

  constructor(parent: HTMLElement, settings: Settings) {
    this.root = document.createElement('div');
    this.root.id = 'menu';
    this.root.className = 'overlay';
    this.root.innerHTML = `
      <div class="menu-panel">
        <div class="game-subtitle">A Browser Parkour Experience</div>
        <div class="game-title">ROOFTOP <span>FLOW</span></div>
        <button class="menu-btn primary" data-action="start">Start Game</button>
        <button class="menu-btn" data-action="controls">Controls</button>
        <div class="menu-settings">
          <label>
            Mouse Sensitivity
            <input type="range" id="sens-slider" min="0.2" max="3" step="0.1" value="${settings.mouseSensitivity}" />
          </label>
          <label>
            Reduce Camera Motion
            <input type="checkbox" id="motion-checkbox" ${settings.reduceCameraMotion ? 'checked' : ''} />
          </label>
        </div>
      </div>
    `;
    parent.appendChild(this.root);

    this.controlsPanel = document.createElement('div');
    this.controlsPanel.className = 'overlay hidden';
    this.controlsPanel.innerHTML = `
      <div class="panel-box">
        <h2>Controls</h2>
        <ul class="controls-list">
          <li><b>WASD</b> Move</li>
          <li><b>Mouse</b> Look around</li>
          <li><b>Shift</b> Sprint</li>
          <li><b>Space</b> Jump (hold airborne near a wall to wall-run / wall-jump)</li>
          <li><b>Ctrl / C</b> Slide</li>
          <li><b>E / Space</b> Vault over low obstacles while sprinting</li>
          <li><b>R</b> Restart from checkpoint</li>
          <li><b>Esc</b> Pause / unlock mouse</li>
        </ul>
        <button class="menu-btn primary" data-action="close-controls">Close</button>
      </div>
    `;
    parent.appendChild(this.controlsPanel);

    this.root.querySelector('[data-action="start"]')!.addEventListener('click', () => this.onStart?.());
    this.root.querySelector('[data-action="controls"]')!.addEventListener('click', () => {
      this.controlsPanel.classList.remove('hidden');
    });
    this.controlsPanel.querySelector('[data-action="close-controls"]')!.addEventListener('click', () => {
      this.controlsPanel.classList.add('hidden');
    });

    const sensSlider = this.root.querySelector('#sens-slider') as HTMLInputElement;
    sensSlider.addEventListener('input', () => {
      this.onSettingsChange?.({ mouseSensitivity: parseFloat(sensSlider.value) });
    });
    const motionBox = this.root.querySelector('#motion-checkbox') as HTMLInputElement;
    motionBox.addEventListener('change', () => {
      this.onSettingsChange?.({ reduceCameraMotion: motionBox.checked });
    });
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
    this.controlsPanel.classList.add('hidden');
  }
}
