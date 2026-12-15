import { PlayerController } from '../player/PlayerController';
import { PlayerPhysics, PlayerState } from '../player/PlayerPhysics';
import { Level } from '../world/Level';

export class HUD {
  private container!: HTMLElement;
  private timerElement!: HTMLElement;
  private crosshairElement!: HTMLElement;
  private checkpointElement!: HTMLElement;
  private hintElement!: HTMLElement;
  private sectionElement!: HTMLElement;
  private speedElement!: HTMLElement;
  private stateElement!: HTMLElement;
  private player: PlayerController;
  private level: Level | null = null;

  private lastCheckpointTime: number = 0;
  private showCheckpoint: boolean = false;
  private hintTimeout: number = 0;

  constructor(player: PlayerController) {
    this.player = player;
    this.container = this.createContainer();
    this.setupElements();
    document.body.appendChild(this.container);
    this.setupEventListeners();
  }

  public setLevel(level: Level): void {
    this.level = level;
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'hud';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 100;
      font-family: 'Inter', sans-serif;
      color: white;
    `;
    return container;
  }

  private setupElements(): void {
    // Timer
    this.timerElement = document.createElement('div');
    this.timerElement.id = 'timer';
    this.timerElement.style.cssText = `
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 32px;
      font-weight: 600;
      text-shadow: 0 2px 8px rgba(0,0,0,0.5);
      letter-spacing: 0.05em;
    `;
    this.timerElement.textContent = '0.00';
    this.container.appendChild(this.timerElement);

    // Crosshair
    this.crosshairElement = document.createElement('div');
    this.crosshairElement.id = 'crosshair';
    this.crosshairElement.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 24px;
      height: 24px;
      pointer-events: none;
    `;
    this.crosshairElement.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" style="filter: drop-shadow(0 1px 3px rgba(0,0,0,0.5));">
        <circle cx="12" cy="12" r="6"/>
        <line x1="12" y1="12" x2="12" y2="9"/>
        <line x1="12" y1="12" x2="12" y2="15"/>
        <line x1="12" y1="12" x2="9" y2="12"/>
        <line x1="12" y1="12" x2="15" y2="12"/>
      </svg>
    `;
    this.container.appendChild(this.crosshairElement);

    // Checkpoint notification
    this.checkpointElement = document.createElement('div');
    this.checkpointElement.id = 'checkpoint-notification';
    this.checkpointElement.style.cssText = `
      position: absolute;
      top: 80px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 255, 136, 0.9);
      color: #001a0a;
      padding: 12px 24px;
      border-radius: 4px;
      font-size: 16px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      opacity: 0;
      transition: opacity 0.3s ease, transform 0.3s ease;
      transform: translateX(-50%) translateY(-20px);
      box-shadow: 0 4px 20px rgba(0, 255, 136, 0.4);
    `;
    this.container.appendChild(this.checkpointElement);

    // Section name
    this.sectionElement = document.createElement('div');
    this.sectionElement.id = 'section-name';
    this.sectionElement.style.cssText = `
      position: absolute;
      top: 120px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 14px;
      font-weight: 500;
      opacity: 0.7;
      text-transform: uppercase;
      letter-spacing: 0.15em;
      text-shadow: 0 1px 3px rgba(0,0,0,0.5);
    `;
    this.container.appendChild(this.sectionElement);

    // Contextual hint
    this.hintElement = document.createElement('div');
    this.hintElement.id = 'hint';
    this.hintElement.style.cssText = `
      position: absolute;
      bottom: 100px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.7);
      color: white;
      padding: 10px 20px;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 400;
      opacity: 0;
      transition: opacity 0.3s ease;
      max-width: 400px;
      text-align: center;
      border-left: 3px solid #E83E3E;
    `;
    this.container.appendChild(this.hintElement);

    // Speed indicator (debug)
    this.speedElement = document.createElement('div');
    this.speedElement.id = 'speed';
    this.speedElement.style.cssText = `
      position: absolute;
      top: 20px;
      right: 20px;
      font-size: 14px;
      font-weight: 400;
      opacity: 0.6;
      font-family: monospace;
      text-shadow: 0 1px 3px rgba(0,0,0,0.5);
    `;
    this.container.appendChild(this.speedElement);

    // State indicator (debug)
    this.stateElement = document.createElement('div');
    this.stateElement.id = 'state';
    this.stateElement.style.cssText = `
      position: absolute;
      top: 45px;
      right: 20px;
      font-size: 12px;
      font-weight: 400;
      opacity: 0.5;
      font-family: monospace;
      text-shadow: 0 1px 3px rgba(0,0,0,0.5);
    `;
    this.container.appendChild(this.stateElement);
  }

  private setupEventListeners(): void {
    window.addEventListener('checkpoint-activated', (e: Event) => {
      const ce = e as CustomEvent;
      this.showCheckpointNotification(ce.detail.index + 1);
    });

    window.addEventListener('respawn', () => {
      this.showHint('Respawned at checkpoint', 2000);
    });
  }

  public update(dt: number): void {
    this.updateTimer();
    this.updateSpeed();
    this.updateState();
    this.updateSection();
    this.updateCheckpointNotification(dt);
  }

  private updateTimer(): void {
    const gameState = (window as any).gameState;
    if (gameState && gameState.getState) {
      const stats = gameState.getStats();
      const time = stats.currentTime;
      const minutes = Math.floor(time / 60);
      const seconds = (time % 60).toFixed(2).padStart(5, '0');
      this.timerElement.textContent = `${minutes}:${seconds}`;
    }
  }

  private updateSpeed(): void {
    const speed = this.player.getVelocity();
    const horizontalSpeed = Math.hypot(speed.x, speed.z);
    this.speedElement.textContent = `Speed: ${horizontalSpeed.toFixed(1)}`;
  }

  private updateState(): void {
    const state = this.player.getState();
    this.stateElement.textContent = `State: ${state}`;
  }

  private updateSection(): void {
    if (this.level) {
      const section = this.level.getCurrentSection(this.player.getPosition());
      const name = this.level.getSectionName(section);
      this.sectionElement.textContent = name;
    }
  }

  private showCheckpointNotification(index: number): void {
    this.checkpointElement.textContent = `Checkpoint ${index} Reached`;
    this.checkpointElement.style.opacity = '1';
    this.checkpointElement.style.transform = 'translateX(-50%) translateY(0)';
    this.lastCheckpointTime = performance.now() / 1000;
    this.showCheckpoint = true;
  }

  private updateCheckpointNotification(dt: number): void {
    if (this.showCheckpoint) {
      const elapsed = performance.now() / 1000 - this.lastCheckpointTime;
      if (elapsed > 3) {
        this.checkpointElement.style.opacity = '0';
        this.checkpointElement.style.transform = 'translateX(-50%) translateY(-20px)';
        this.showCheckpoint = false;
      }
    }
  }

  public showHint(text: string, duration: number = 3000): void {
    this.hintElement.textContent = text;
    this.hintElement.style.opacity = '1';
    
    if (this.hintTimeout) {
      clearTimeout(this.hintTimeout);
    }
    
    this.hintTimeout = window.setTimeout(() => {
      this.hintElement.style.opacity = '0';
    }, duration);
  }

  public onResize(): void {
    // Crosshair stays centered automatically
  }

  public show(): void {
    this.container.style.display = 'block';
  }

  public hide(): void {
    this.container.style.display = 'none';
  }

  public dispose(): void {
    this.container.remove();
    if (this.hintTimeout) clearTimeout(this.hintTimeout);
  }
}