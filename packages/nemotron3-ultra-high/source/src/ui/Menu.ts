import { Game } from '../game/Game';
import { GameStateType } from '../game/GameState';

export class Menu {
  private game: Game;
  private container: HTMLElement;
  private mainMenu: HTMLElement;
  private pauseMenu: HTMLElement;
  private finishScreen: HTMLElement;
  private controlsPanel: HTMLElement;
  private settingsPanel: HTMLElement;

  private sensitivityInput!: HTMLInputElement;
  private reducedMotionCheckbox!: HTMLInputElement;

  constructor(game: Game) {
    this.game = game;
    this.container = this.createContainer();
    this.mainMenu = this.createMainMenu();
    this.pauseMenu = this.createPauseMenu();
    this.finishScreen = this.createFinishScreen();
    this.controlsPanel = this.createControlsPanel();
    this.settingsPanel = this.createSettingsPanel();
    
    this.container.appendChild(this.mainMenu);
    this.container.appendChild(this.pauseMenu);
    this.container.appendChild(this.finishScreen);
    this.container.appendChild(this.controlsPanel);
    this.container.appendChild(this.settingsPanel);
    
    document.body.appendChild(this.container);
    this.setupEventListeners();
    this.loadSettings();
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'menu-container';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 200;
      font-family: 'Inter', sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    return container;
  }

  private createMainMenu(): HTMLElement {
    const menu = document.createElement('div');
    menu.id = 'main-menu';
    menu.style.cssText = `
      background: rgba(10, 15, 25, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 48px 64px;
      min-width: 400px;
      max-width: 90vw;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(10px);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
    `;
    
    menu.innerHTML = `
      <div style="text-align: center;">
        <h1 style="
          margin: 0 0 8px 0;
          font-size: 48px;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          background: linear-gradient(135deg, #FFFFFF 0%, #E83E3E 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        ">ROOFTOP FLOW</h1>
        <p style="margin: 0; color: rgba(255,255,255,0.5); font-size: 14px; letter-spacing: 0.1em; text-transform: uppercase;">
          A Momentum-Based Parkour Game
        </p>
      </div>
      
      <div style="display: flex; flex-direction: column; gap: 12px; width: 100%;">
        <button id="btn-start" class="menu-btn primary" style="padding: 16px 32px; font-size: 18px;">Start Game</button>
        <button id="btn-controls" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px;">Controls</button>
        <button id="btn-settings" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px;">Settings</button>
      </div>
      
      <div style="margin-top: 24px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.1); color: rgba(255,255,255,0.4); font-size: 12px; text-align: center;">
        <p>Click to play • ESC to pause • R to respawn</p>
      </div>
    `;
    
    return menu;
  }

  private createPauseMenu(): HTMLElement {
    const menu = document.createElement('div');
    menu.id = 'pause-menu';
    menu.style.cssText = `
      background: rgba(10, 15, 25, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 48px 64px;
      min-width: 350px;
      max-width: 90vw;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 20px;
    `;
    
    menu.innerHTML = `
      <h2 style="margin: 0 0 8px 0; font-size: 28px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em;">Paused</h2>
      <p style="margin: 0; color: rgba(255,255,255,0.5); font-size: 14px;">Press ESC to resume</p>
      
      <div style="display: flex; flex-direction: column; gap: 12px; width: 100%; margin-top: 16px;">
        <button id="btn-resume" class="menu-btn primary" style="padding: 14px 32px; font-size: 16px;">Resume</button>
        <button id="btn-restart" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px;">Restart Level</button>
        <button id="btn-settings-pause" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px;">Settings</button>
        <button id="btn-quit" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px;">Main Menu</button>
      </div>
    `;
    
    return menu;
  }

  private createFinishScreen(): HTMLElement {
    const menu = document.createElement('div');
    menu.id = 'finish-screen';
    menu.style.cssText = `
      background: rgba(10, 15, 25, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 48px 64px;
      min-width: 400px;
      max-width: 90vw;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      text-align: center;
    `;
    
    menu.innerHTML = `
      <h2 style="margin: 0; font-size: 36px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #00FF88;">LEVEL COMPLETE</h2>
      
      <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 16px;">
        <div style="display: flex; justify-content: center; gap: 40px; color: rgba(255,255,255,0.7);">
          <div>
            <div style="font-size: 32px; font-weight: 600; font-family: monospace;" id="final-time">0:00.00</div>
            <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em;">Your Time</div>
          </div>
          <div>
            <div style="font-size: 32px; font-weight: 600; font-family: monospace; color: #FFD700;" id="best-time">--:--.--</div>
            <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em;">Best Time</div>
          </div>
        </div>
      </div>
      
      <div id="new-best" style="display: none; color: #FFD700; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; animation: pulse 1s ease-in-out infinite;">
        NEW BEST TIME!
      </div>
      
      <button id="btn-restart-finish" class="menu-btn primary" style="padding: 16px 40px; font-size: 18px; margin-top: 16px;">Play Again</button>
      <button id="btn-menu-finish" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px;">Main Menu</button>
      
      <style>
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      </style>
    `;
    
    return menu;
  }

  private createControlsPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.id = 'controls-panel';
    panel.style.cssText = `
      background: rgba(10, 15, 25, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 48px 64px;
      min-width: 450px;
      max-width: 90vw;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      gap: 24px;
    `;
    
    panel.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 16px;">
        <h2 style="margin: 0; font-size: 24px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em;">Controls</h2>
        <button id="btn-close-controls" class="icon-btn" style="background: none; border: none; color: rgba(255,255,255,0.5); font-size: 24px; cursor: pointer; padding: 4px;">×</button>
      </div>
      
      <div style="display: grid; grid-template-columns: 120px 1fr; gap: 12px 24px; font-size: 14px;">
        <span style="color: rgba(255,255,255,0.4);">W / A / S / D</span>
        <span style="color: white;">Move</span>
        
        <span style="color: rgba(255,255,255,0.4);">Mouse</span>
        <span style="color: white;">Look around</span>
        
        <span style="color: rgba(255,255,255,0.4);">Shift</span>
        <span style="color: white;">Sprint</span>
        
        <span style="color: rgba(255,255,255,0.4);">Space</span>
        <span style="color: white;">Jump (hold for height)</span>
        
        <span style="color: rgba(255,255,255,0.4);">Ctrl / C</span>
        <span style="color: white;">Slide</span>
        
        <span style="color: rgba(255,255,255,0.4);">E</span>
        <span style="color: white;">Vault / Interact</span>
        
        <span style="color: rgba(255,255,255,0.4);">Space (mid-air)</span>
        <span style="color: white;">Wall-run jump (near wall)</span>
        
        <span style="color: rgba(255,255,255,0.4);">R</span>
        <span style="color: white;">Restart from checkpoint</span>
        
        <span style="color: rgba(255,255,255,0.4);">ESC</span>
        <span style="color: white;">Pause / Unlock mouse</span>
      </div>
      
      <div style="margin-top: 16px; padding: 16px; background: rgba(255,255,255,0.05); border-radius: 4px; border-left: 3px solid #E83E3E;">
        <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: #E83E3E;">Tips</h3>
        <ul style="margin: 0; padding-left: 20px; color: rgba(255,255,255,0.7); line-height: 1.8; font-size: 13px;">
          <li>Red objects highlight the intended path</li>
          <li>Sprint before jumping for maximum distance</li>
          <li>Slide under low obstacles to maintain speed</li>
          <li>Wall-run on red vertical surfaces to cross large gaps</li>
          <li>Vault over chest-high obstacles with E</li>
          <li>Look slightly down when landing to spot the surface</li>
        </ul>
      </div>
    `;
    
    return panel;
  }

  private createSettingsPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.id = 'settings-panel';
    panel.style.cssText = `
      background: rgba(10, 15, 25, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 48px 64px;
      min-width: 400px;
      max-width: 90vw;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      gap: 24px;
    `;
    
    panel.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 16px;">
        <h2 style="margin: 0; font-size: 24px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em;">Settings</h2>
        <button id="btn-close-settings" class="icon-btn" style="background: none; border: none; color: rgba(255,255,255,0.5); font-size: 24px; cursor: pointer; padding: 4px;">×</button>
      </div>
      
      <div style="display: flex; flex-direction: column; gap: 24px;">
        <div>
          <label style="display: block; margin-bottom: 8px; font-size: 14px; font-weight: 500; color: rgba(255,255,255,0.8);">Mouse Sensitivity</label>
          <div style="display: flex; align-items: center; gap: 16px;">
            <input type="range" id="sensitivity-slider" min="0.5" max="3" step="0.1" value="1.5" style="flex: 1; accent-color: #E83E3E;">
            <span id="sensitivity-value" style="font-family: monospace; font-size: 14px; color: rgba(255,255,255,0.7); min-width: 40px;">1.5</span>
          </div>
        </div>
        
        <div>
          <label style="display: flex; align-items: center; gap: 12px; cursor: pointer;">
            <input type="checkbox" id="reduced-motion" style="width: 20px; height: 20px; accent-color: #E83E3E;">
            <span style="font-size: 14px; font-weight: 500; color: rgba(255,255,255,0.8);">Reduced Camera Motion</span>
          </label>
          <p style="margin: 8px 0 0 0; font-size: 12px; color: rgba(255,255,255,0.4);">Disables head bob, FOV shifts, camera roll, and tilt effects</p>
        </div>
        
        <div style="margin-top: 16px; padding: 16px; background: rgba(255,255,255,0.05); border-radius: 4px; border-left: 3px solid #00FF88;">
          <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: #00FF88;">Performance</h3>
          <p style="margin: 0; font-size: 13px; color: rgba(255,255,255,0.7); line-height: 1.6;">Target: 60 FPS. If experiencing low performance, try reducing browser zoom or closing other tabs.</p>
        </div>
      </div>
      
      <button id="btn-back-settings" class="menu-btn secondary" style="padding: 14px 32px; font-size: 16px; margin-top: 8px;">Back</button>
    `;
    
    return panel;
  }

  private setupEventListeners(): void {
    // Main menu buttons
    this.container.querySelector('#btn-start')?.addEventListener('click', () => this.startGame());
    this.container.querySelector('#btn-controls')?.addEventListener('click', () => this.showControls());
    this.container.querySelector('#btn-settings')?.addEventListener('click', () => this.showSettings());
    
    // Pause menu buttons
    this.container.querySelector('#btn-resume')?.addEventListener('click', () => this.resumeGame());
    this.container.querySelector('#btn-restart')?.addEventListener('click', () => this.restartGame());
    this.container.querySelector('#btn-settings-pause')?.addEventListener('click', () => this.showSettings());
    this.container.querySelector('#btn-quit')?.addEventListener('click', () => this.quitToMenu());
    
    // Finish screen buttons
    this.container.querySelector('#btn-restart-finish')?.addEventListener('click', () => this.restartGame());
    this.container.querySelector('#btn-menu-finish')?.addEventListener('click', () => this.quitToMenu());
    
    // Panel close buttons
    this.container.querySelector('#btn-close-controls')?.addEventListener('click', () => this.hidePanels());
    this.container.querySelector('#btn-close-settings')?.addEventListener('click', () => this.hidePanels());
    this.container.querySelector('#btn-back-settings')?.addEventListener('click', () => this.hidePanels());
    
    // Settings inputs
    this.sensitivityInput = this.container.querySelector('#sensitivity-slider') as HTMLInputElement;
    this.reducedMotionCheckbox = this.container.querySelector('#reduced-motion') as HTMLInputElement;
    this.container.querySelector('#sensitivity-slider')?.addEventListener('input', (e) => this.onSensitivityChange(e));
    this.container.querySelector('#reduced-motion')?.addEventListener('change', (e) => this.onReducedMotionChange(e));
    
    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.togglePause();
      }
    });
  }

  private startGame(): void {
    this.hideAllMenus();
    this.game.restart();
  }

  private resumeGame(): void {
    this.hideAllMenus();
    const gameState = (window as any).gameState;
    if (gameState && gameState.resume) {
      gameState.resume();
    }
  }

  private restartGame(): void {
    this.hideAllMenus();
    this.game.restart();
  }

  private quitToMenu(): void {
    this.showMainMenu();
    const gameState = (window as any).gameState;
    if (gameState && gameState.setState) {
      gameState.setState(GameStateType.MENU);
    }
  }

  private togglePause(): void {
    const gameState = (window as any).gameState;
    if (!gameState) return;
    
    const state = gameState.getState();
    if (state === GameStateType.PLAYING) {
      gameState.pause();
      this.showPauseMenu();
    } else if (state === GameStateType.PAUSED) {
      gameState.resume();
      this.hideAllMenus();
    }
  }

  public showMainMenu(): void {
    this.hideAllMenus();
    this.mainMenu.style.display = 'flex';
  }

  public showPauseMenu(): void {
    this.hideAllMenus();
    this.pauseMenu.style.display = 'flex';
  }

  public showFinishScreen(time: number, bestTime: number | null, isNewBest: boolean): void {
    this.hideAllMenus();
    this.finishScreen.style.display = 'flex';
    
    const formatTime = (t: number) => {
      const mins = Math.floor(t / 60);
      const secs = (t % 60).toFixed(2).padStart(5, '0');
      return `${mins}:${secs}`;
    };
    
    this.container.querySelector('#final-time')!.textContent = formatTime(time);
    this.container.querySelector('#best-time')!.textContent = bestTime !== null ? formatTime(bestTime) : '--:--.--';
    (this.container.querySelector('#new-best') as HTMLElement).style.display = isNewBest ? 'block' : 'none';
  }

  private showControls(): void {
    this.mainMenu.style.display = 'none';
    this.controlsPanel.style.display = 'flex';
  }

  private showSettings(): void {
    this.hidePanels();
    this.settingsPanel.style.display = 'flex';
  }

  private hidePanels(): void {
    this.controlsPanel.style.display = 'none';
    this.settingsPanel.style.display = 'none';
    this.mainMenu.style.display = 'flex';
  }

  public hideAllMenus(): void {
    this.mainMenu.style.display = 'none';
    this.pauseMenu.style.display = 'none';
    this.finishScreen.style.display = 'none';
    this.controlsPanel.style.display = 'none';
    this.settingsPanel.style.display = 'none';
  }

  private onSensitivityChange(e: Event): void {
    const value = parseFloat((e.target as HTMLInputElement).value);
    this.container.querySelector('#sensitivity-value')!.textContent = value.toFixed(1);
    this.game.getPlayer().setMouseSensitivity(value * 0.002);
    localStorage.setItem('rooftop-flow-sensitivity', value.toString());
  }

  private onReducedMotionChange(e: Event): void {
    const enabled = (e.target as HTMLInputElement).checked;
    this.game.getPlayer().setReducedMotion(enabled);
    localStorage.setItem('rooftop-flow-reduced-motion', enabled.toString());
  }

  private loadSettings(): void {
    const sensitivity = localStorage.getItem('rooftop-flow-sensitivity');
    if (sensitivity) {
      this.sensitivityInput.value = sensitivity;
      this.container.querySelector('#sensitivity-value')!.textContent = sensitivity;
      this.game.getPlayer().setMouseSensitivity(parseFloat(sensitivity) * 0.002);
    }
    
    const reducedMotion = localStorage.getItem('rooftop-flow-reduced-motion');
    if (reducedMotion === 'true') {
      this.reducedMotionCheckbox.checked = true;
      this.game.getPlayer().setReducedMotion(true);
    }
  }

  public onResize(): void {
    // Menus are centered with flexbox
  }

  public showFinish(time: number, bestTime: number | null, isNewBest: boolean): void {
    this.showFinishScreen(time, bestTime, isNewBest);
  }
}