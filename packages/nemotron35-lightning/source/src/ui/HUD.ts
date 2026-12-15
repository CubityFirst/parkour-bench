import * as THREE from 'three';

export class HUD {
  private scene: THREE.Scene;
  private container: HTMLDivElement;
  private crosshair: HTMLDivElement;
  private timerElement: HTMLDivElement;
  private checkpointNotification: HTMLDivElement;
  private game: any;
  private startTime: number;
  private timerInterval: number | null = null;
  private lastCheckpointTime: number = 0;
  private timerText: string = '0:00';
  
  constructor(game: any) {
    this.game = game;
    this.startTime = Date.now();
  }
  
  init(): void {
    this.createContainer();
    this.createCrosshair();
    this.createTimer();
    this.createCheckpointNotification();
    this.createPauseButton();
  }
  
  private createContainer(): void {
    this.container = document.createElement('div');
    this.container.style.position = 'fixed';
    this.container.style.top = '0';
    this.container.style.left = '0';
    this.container.style.width = '100%';
    this.container.style.height = '100%';
    this.container.style.pointerEvents = 'none';
    this.container.style.zIndex = '10';
    document.body.appendChild(this.container);
  }
  
  private createCrosshair(): void {
    this.crosshair = document.createElement('div');
    this.crosshair.style.width = '40px';
    this.crosshair.style.height = '40px';
    this.crosshair.style.position = 'fixed';
    this.crosshair.style.top = '50%';
    this.crosshair.style.left = '50%';
    this.crosshair.style.marginLeft = '-20px';
    this.crosshair.style.marginTop = '-20px';
    this.crosshair.style.pointerEvents = 'none';
    this.crosshair.style.zIndex = '20';
    
    // Crosshair design
    this.crosshair.innerHTML = `
      <div style="position: absolute; top: 0; left: 50%; width: 20px; height: 2px; background: white; transform: translateX(-50%);"></div>
      <div style="position: absolute; bottom: 0; left: 50%; width: 20px; height: 2px; background: white; transform: translateX(-50%);"></div>
      <div style="position: absolute; top: 50%; left: 0; width: 2px; height: 20px; background: white; transform: translateY(-50%);"></div>
      <div style="position: absolute; top: 50%; right: 0; width: 2px; height: 20px; background: white; transform: translateY(-50%);"></div>
      <div style="position: absolute; top: 50%; left: 50%; width: 4px; height: 4px; background: white; border-radius: 50%; transform: translate(-50%, -50%);"></div>
    `;
    
    this.container.appendChild(this.crosshair);
  }
  
  private createTimer(): void {
    this.timerElement = document.createElement('div');
    this.timerElement.style.position = 'fixed';
    this.timerElement.style.top = '20px';
    this.timerElement.style.left = '50%';
    this.timerElement.style.transform = 'translateX(-50%)';
    this.timerElement.style.color = 'white';
    this.timerElement.style.fontFamily = 'Arial, sans-serif';
    this.timerElement.style.fontSize = '18px';
    this.timerElement.style.fontWeight = 'bold';
    this.timerElement.style.pointerEvents = 'none';
    this.timerElement.style.zIndex = '20';
    this.updateTimer(0);
    this.container.appendChild(this.timerElement);
    
    // Start timer interval
    this.timerInterval = window.setInterval(() => {
      const elapsed = Date.now() - this.startTime;
      this.updateTimer(elapsed);
    }, 100);
  }
  
  private updateTimer(elapsedMs: number): void {
    const seconds = Math.floor(elapsedMs / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    this.timerText = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    this.timerElement.textContent = this.timerText;
  }
  
  private createCheckpointNotification(): void {
    this.checkpointNotification = document.createElement('div');
    this.checkpointNotification.style.position = 'fixed';
    this.checkpointNotification.style.top = '80px';
    this.checkpointNotification.style.left = '50%';
    this.checkpointNotification.style.transform = 'translateX(-50%)';
    this.checkpointNotification.style.color = '#ff0000';
    this.checkpointNotification.style.fontFamily = 'Arial, sans-serif';
    this.checkpointNotification.style.fontSize = '20px';
    this.checkpointNotification.style.fontWeight = 'bold';
    this.checkpointNotification.style.pointerEvents = 'none';
    this.checkpointNotification.style.zIndex = '20';
    this.checkpointNotification.style.display = 'none';
    this.checkpointNotification.textContent = 'Checkpoint reached!';
    this.container.appendChild(this.checkpointNotification);
  }
  
  showCheckpointNotification(): void {
    this.checkpointNotification.style.display = 'block';
    setTimeout(() => {
      this.checkpointNotification.style.display = 'none';
    }, 1500);
  }
  
  private createPauseButton(): void {
    // Pause is handled via Esc key, but we can add a UI button for accessibility
    const pauseBtn = document.createElement('button');
    pauseBtn.style.position = 'fixed';
    pauseBtn.style.top = '20px';
    pauseBtn.style.right = '20px';
    pauseBtn.style.padding = '8px 16px';
    pauseBtn.style.background = 'rgba(0, 0, 0, 0.5)';
    pauseBtn.style.color = 'white';
    pauseBtn.style.border = '2px solid white';
    pauseBtn.style.borderRadius = '4px';
    pauseBtn.style.fontFamily = 'Arial, sans-serif';
    pauseBtn.style.fontSize = '14px';
    pauseBtn.style.cursor = 'pointer';
    pauseBtn.style.zIndex = '20';
    pauseBtn.textContent = 'Pause';
    pauseBtn.addEventListener('click', () => {
      this.game?.pause();
    });
    this.container.appendChild(pauseBtn);
  }
  
  /** Update timer display */
  public updateDisplay(): void {
    this.updateTimer(Date.now() - this.startTime);
  }
  
  /** Show level complete message */
  public showLevelComplete(bestTime: number | null, currentTime: number): void {
    const completeDiv = document.createElement('div');
    completeDiv.style.position = 'fixed';
    completeDiv.style.top = '0';
    completeDiv.style.left = '0';
    completeDiv.style.width = '100%';
    completeDiv.style.height = '100%';
    completeDiv.style.background = 'rgba(0, 0, 0, 0.8)';
    completeDiv.style.color = 'white';
    completeDiv.style.fontFamily = 'Arial, sans-serif';
    completeDiv.style.fontSize = '48px';
    completeDiv.style.display = 'flex';
    completeDiv.style.flexDirection = 'column';
    completeDiv.style.alignItems = 'center';
    completeDiv.style.justifyContent = 'center';
    completeDiv.style.pointerEvents = 'auto';
    completeDiv.style.zIndex = '100';
    
    const mins = Math.floor(currentTime / 60);
    const secs = currentTime % 60;
    
    completeDiv.innerHTML = `
      <div style="font-size: 72px; margin-bottom: 20px;">LEVEL COMPLETE</div>
      <div style="font-size: 36px; margin-bottom: 40px;">Time: ${mins}:${secs < 10 ? '0' : ''}${secs}</div>
      ${bestTime !== null 
        ? `<div style="font-size: 24px; margin-bottom: 20px;">Best time: ${this.formatTime(bestTime)}</div>`
        : ''}
      <button style="margin-top: 30px; padding: 12px 24px; background: #ff0000; color: white; border: none; border-radius: 4px; font-size: 18px; cursor: pointer;">Restart</button>
    `;
    
    // Add restart button listener
    const restartBtn = completeDiv.querySelector('button') as HTMLButtonElement;
    restartBtn.addEventListener('click', () => {
      this.game?.restart();
      document.body.removeChild(completeDiv);
    });
    
    this.container.appendChild(completeDiv);
  }
  
  private formatTime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  
  dispose(): void {
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
    if (this.timerInterval !== null) {
      clearInterval(this.timerInterval);
    }
    if (this.crosshair.parentNode) {
      this.crosshair.parentNode.removeChild(this.crosshair);
    }
    if (this.timerElement.parentNode) {
      this.timerElement.parentNode.removeChild(this.timerElement);
    }
    if (this.checkpointNotification.parentNode) {
      this.checkpointNotification.parentNode.removeChild(this.checkpointNotification);
    }
  }
}