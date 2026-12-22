import { GameState } from '../game/GameState';

export class Menu {
  private container: HTMLElement;
  private mainMenu: HTMLElement;
  private pauseMenu: HTMLElement;
  private finishScreen: HTMLElement;
  private settingsPanel: HTMLElement;
  private clickToStart: HTMLElement;

  private onStartGame: () => void = () => {};
  private onResumeGame: () => void = () => {};
  private onRestartGame: () => void = () => {};
  private onSettingsChange: () => void = () => {};

  constructor(parent: HTMLElement, private state: GameState) {
    this.container = document.createElement('div');

    this.mainMenu = document.createElement('div');
    this.mainMenu.className = 'menu';
    this.mainMenu.innerHTML = `
      <h1 class="menu-title">Skyline</h1>
      <p class="menu-subtitle">Runner</p>
      <div class="menu-buttons">
        <button class="menu-btn primary" id="startBtn">Start Run</button>
        <button class="menu-btn" id="controlsBtn">Controls</button>
        <button class="menu-btn" id="settingsBtn">Settings</button>
      </div>
      <div class="settings-panel" id="settingsPanel">
        <h2 class="settings-title">Settings</h2>
        <div class="setting-row">
          <span class="setting-label">Mouse Sensitivity</span>
          <input type="range" class="setting-slider" id="sensitivitySlider" min="0" max="100" value="50">
        </div>
        <div class="setting-row">
          <span class="setting-label">Camera Motion</span>
          <button class="setting-toggle active" id="motionToggle"></button>
        </div>
        <div class="controls-panel" id="controlsPanel" style="display: none;">
          <div class="controls-grid">
            <div class="control-item"><span>Move</span><span class="control-key">WASD</span></div>
            <div class="control-item"><span>Look</span><span class="control-key">Mouse</span></div>
            <div class="control-item"><span>Sprint</span><span class="control-key">Shift</span></div>
            <div class="control-item"><span>Jump</span><span class="control-key">Space</span></div>
            <div class="control-item"><span>Slide</span><span class="control-key">Ctrl / C</span></div>
            <div class="control-item"><span>Vault</span><span class="control-key">E</span></div>
            <div class="control-item"><span>Restart</span><span class="control-key">R</span></div>
            <div class="control-item"><span>Pause</span><span class="control-key">Esc</span></div>
          </div>
        </div>
        <button class="menu-btn" id="closeSettings" style="margin-top: 20px;">Close</button>
      </div>
    `;
    this.container.appendChild(this.mainMenu);

    this.pauseMenu = document.createElement('div');
    this.pauseMenu.className = 'pause-menu hidden';
    this.pauseMenu.innerHTML = `
      <h2 class="pause-title">Paused</h2>
      <div class="menu-buttons">
        <button class="menu-btn primary" id="resumeBtn">Resume</button>
        <button class="menu-btn" id="restartBtn">Restart</button>
        <button class="menu-btn" id="quitBtn">Quit to Menu</button>
      </div>
    `;
    this.container.appendChild(this.pauseMenu);

    this.finishScreen = document.createElement('div');
    this.finishScreen.className = 'finish-screen hidden';
    this.finishScreen.innerHTML = `
      <h1 class="finish-title">Level Complete</h1>
      <div class="finish-time" id="finishTime">00:00.00</div>
      <div class="finish-best" id="finishBest">Best: --:--</div>
      <div class="menu-buttons">
        <button class="menu-btn primary" id="finishRestartBtn">Run Again</button>
        <button class="menu-btn" id="finishMenuBtn">Main Menu</button>
      </div>
    `;
    this.container.appendChild(this.finishScreen);

    this.clickToStart = document.createElement('div');
    this.clickToStart.className = 'click-to-start hidden';
    this.clickToStart.textContent = 'Click to Start';
    this.container.appendChild(this.clickToStart);

    this.settingsPanel = this.mainMenu.querySelector('#settingsPanel')!;

    parent.appendChild(this.container);
    this.setupEvents();
    this.loadSettings();
  }

  private setupEvents(): void {
    this.mainMenu.querySelector('#startBtn')!.addEventListener('click', () => {
      this.mainMenu.classList.add('hidden');
      this.onStartGame();
    });

    this.mainMenu.querySelector('#settingsBtn')!.addEventListener('click', () => {
      this.settingsPanel.classList.add('visible');
    });

    this.mainMenu.querySelector('#controlsBtn')!.addEventListener('click', () => {
      const panel = this.mainMenu.querySelector('#controlsPanel') as HTMLElement;
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });

    this.mainMenu.querySelector('#closeSettings')!.addEventListener('click', () => {
      this.settingsPanel.classList.remove('visible');
    });

    const sensitivitySlider = this.mainMenu.querySelector('#sensitivitySlider') as HTMLInputElement;
    sensitivitySlider.addEventListener('input', () => {
      this.state.settings.mouseSensitivity = parseInt(sensitivitySlider.value) / 100;
      this.state.saveSettings();
      this.onSettingsChange();
    });

    const motionToggle = this.mainMenu.querySelector('#motionToggle')!;
    motionToggle.addEventListener('click', () => {
      this.state.settings.cameraMotion = !this.state.settings.cameraMotion;
      motionToggle.classList.toggle('active', this.state.settings.cameraMotion);
      this.state.saveSettings();
      this.onSettingsChange();
    });

    this.pauseMenu.querySelector('#resumeBtn')!.addEventListener('click', () => {
      this.hidePause();
      this.onResumeGame();
    });

    this.pauseMenu.querySelector('#restartBtn')!.addEventListener('click', () => {
      this.hidePause();
      this.onRestartGame();
    });

    this.pauseMenu.querySelector('#quitBtn')!.addEventListener('click', () => {
      this.hidePause();
      this.showMain();
    });

    this.finishScreen.querySelector('#finishRestartBtn')!.addEventListener('click', () => {
      this.hideFinish();
      this.onRestartGame();
    });

    this.finishScreen.querySelector('#finishMenuBtn')!.addEventListener('click', () => {
      this.hideFinish();
      this.showMain();
    });
  }

  private loadSettings(): void {
    const sensitivitySlider = this.mainMenu.querySelector('#sensitivitySlider') as HTMLInputElement;
    sensitivitySlider.value = (this.state.settings.mouseSensitivity * 100).toString();

    const motionToggle = this.mainMenu.querySelector('#motionToggle')!;
    motionToggle.classList.toggle('active', this.state.settings.cameraMotion);
  }

  showMain(): void {
    this.mainMenu.classList.remove('hidden');
    this.state.phase = 'menu';
  }

  hideMain(): void {
    this.mainMenu.classList.add('hidden');
  }

  showPause(): void {
    this.pauseMenu.classList.remove('hidden');
  }

  hidePause(): void {
    this.pauseMenu.classList.add('hidden');
  }

  showFinish(time: number): void {
    const isNewRecord = this.state.saveBestTime(time);

    const timeEl = this.finishScreen.querySelector('#finishTime')!;
    const bestEl = this.finishScreen.querySelector('#finishBest')!;

    const formatTime = (t: number) => {
      const m = Math.floor(t / 60);
      const s = Math.floor(t % 60);
      const ms = Math.floor((t % 1) * 100);
      return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    };

    timeEl.textContent = formatTime(time);

    if (this.state.bestTime !== null) {
      bestEl.textContent = `Best: ${formatTime(this.state.bestTime)}`;
      bestEl.classList.toggle('new-record', isNewRecord);
      if (isNewRecord) {
        bestEl.textContent += ' - NEW RECORD!';
      }
    } else {
      bestEl.textContent = 'First Run!';
    }

    this.finishScreen.classList.remove('hidden');
    this.state.phase = 'finished';
  }

  hideFinish(): void {
    this.finishScreen.classList.add('hidden');
  }

  showClickToStart(): void {
    this.clickToStart.classList.remove('hidden');
  }

  hideClickToStart(): void {
    this.clickToStart.classList.add('hidden');
  }

  setOnStartGame(cb: () => void): void {
    this.onStartGame = cb;
  }

  setOnResumeGame(cb: () => void): void {
    this.onResumeGame = cb;
  }

  setOnRestartGame(cb: () => void): void {
    this.onRestartGame = cb;
  }

  setOnSettingsChange(cb: () => void): void {
    this.onSettingsChange = cb;
  }
}
