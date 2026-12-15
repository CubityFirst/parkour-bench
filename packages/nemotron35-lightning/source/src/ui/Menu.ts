import * as THREE from 'three';

export class Menu {
  private scene: THREE.Scene;
  private container: HTMLDivElement;
  private game: any;
  
  constructor(game: any) {
    this.game = game;
    this.scene = game?.scene;
  }
  
  init(): void {
    this.createContainer();
    this.createTitle();
    this.createStartButton();
    this.createControlsButton();
    this.createSensitivitySlider();
    this.createCameraMotionToggle();
  }
  
  private createContainer(): void {
    this.container = document.createElement('div');
    this.container.style.position = 'fixed';
    this.container.style.top = '0';
    this.container.style.left = '0';
    this.container.style.width = '100%';
    this.container.style.height = '100%';
    this.container.style.background = '#87CEEB';
    this.container.style.color = 'white';
    this.container.style.display = 'flex';
    this.container.style.flexDirection = 'column';
    this.container.style.alignItems = 'center';
    this.container.style.justifyContent = 'center';
    this.container.style.pointerEvents = 'auto';
    this.container.style.zIndex = '100';
    this.container.style.transition = 'opacity 0.3s ease';
    document.body.appendChild(this.container);
  }
  
  private createTitle(): void {
    const title = document.createElement('h1');
    title.style.fontFamily = 'Arial, sans-serif';
    title.style.fontSize = '48px';
    title.style.margin = '0 0 30px 0';
    title.style.color = '#ff0000';
    title.textContent = 'ROOFTOP FLOW';
    this.container.appendChild(title);
    
    const subtitle = document.createElement('p');
    subtitle.style.fontSize = '18px';
    subtitle.style.margin = '10px 0 0 0';
    subtitle.style.color = '#ffffff';
    subtitle.textContent = 'A Mirror\'s Edge-inspired parkour adventure';
    this.container.appendChild(subtitle);
  }
  
  private createStartButton(): void {
    const startBtn = document.createElement('button');
    startBtn.style.padding = '16px 32px';
    startBtn.style.fontSize = '24px';
    startBtn.style.background = 'rgba(255, 0, 0, 0.2)';
    startBtn.style.color = 'white';
    startBtn.style.border = '2px solid #ff0000';
    startBtn.style.borderRadius = '8px';
    startBtn.style.cursor = 'pointer';
    startBtn.style.fontFamily = 'Arial, sans-serif';
    startBtn.style.transition = 'background 0.2s';
    startBtn.textContent = 'Start Game';
    startBtn.addEventListener('mouseenter', () => {
      startBtn.style.background = 'rgba(255, 0, 0, 0.4)';
    });
    startBtn.addEventListener('mouseleave', () => {
      startBtn.style.background = 'rgba(255, 0, 0, 0.2)';
    });
    startBtn.addEventListener('click', () => {
      this.hide();
      this.game.startGame();
    });
    this.container.appendChild(startBtn);
  }
  
  private createControlsButton(): void {
    const controlsBtn = document.createElement('button');
    controlsBtn.style.padding = '16px 32px';
    controlsBtn.style.fontSize = '18px';
    controlsBtn.style.background = 'rgba(255, 255, 255, 0.1)';
    controlsBtn.style.color = 'white';
    controlsBtn.style.border = '1px solid white';
    controlsBtn.style.borderRadius = '8px';
    controlsBtn.style.cursor = 'pointer';
    controlsBtn.style.fontFamily = 'Arial, sans-serif';
    controlsBtn.style.marginTop = '20px';
    controlsBtn.style.transition = 'background 0.2s';
    controlsBtn.textContent = 'Controls';
    controlsBtn.addEventListener('mouseenter', () => {
      controlsBtn.style.background = 'rgba(255, 255, 255, 0.2)';
    });
    controlsBtn.addEventListener('mouseleave', () => {
      controlsBtn.style.background = 'rgba(255, 255, 255, 0.1)';
    });
    controlsBtn.addEventListener('click', () => {
      this.showControls();
    });
    this.container.appendChild(controlsBtn);
  }
  
  private showControls(): void {
    const controlsDiv = document.createElement('div');
    controlsDiv.style.position = 'fixed';
    controlsDiv.style.top = '0';
    controlsDiv.style.left = '0';
    controlsDiv.style.width = '100%';
    controlsDiv.style.height = '100%';
    controlsDiv.style.background = 'rgba(0, 0, 0, 0.9)';
    controlsDiv.style.color = 'white';
    controlsDiv.style.fontFamily = 'Arial, sans-serif';
    controlsDiv.style.padding = '40px';
    controlsDiv.style.boxSizing = 'border-box';
    controlsDiv.style.zIndex = '101';
    controlsDiv.style.pointerEvents = 'auto';
    
    controlsDiv.innerHTML = `
      <h2 style="color: #ff0000; margin-top: 0;">Controls</h2>
      <ul style="margin: 20px 0 0 0; padding-left: 20px;">
        <li><strong>WASD</strong> - Move</li>
        <li><strong>Shift</strong> - Sprint</li>
        <li><strong>Space</strong> - Jump</li>
        <li><strong>Ctrl</strong> - Slide</li>
        <li><strong>E</strong> - Vault</li>
        <li><strong>Mouse</strong> - Look around</li>
        <li><strong>Esc</strong> - Pause / unlock mouse</li>
        <li><strong>R</strong> - Restart from checkpoint</li>
      </ul>
      <button style="margin-top: 30px; padding: 10px 20px; background: #ff0000; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
    `;
    
    document.body.appendChild(controlsDiv);
    
    // Close button
    const closeBtn = controlsDiv.querySelector('button')!;
    closeBtn.addEventListener('click', () => {
      document.body.removeChild(controlsDiv);
    });
  }
  
  private createSensitivitySlider(): void {
    const sensitivityDiv = document.createElement('div');
    sensitivityDiv.style.width = '200px';
    sensitivityDiv.style.margin = '20px 0';
    sensitivityDiv.style.display = 'flex';
    sensitivityDiv.style.flexDirection = 'column';
    sensitivityDiv.style.alignItems = 'center';
    
    const label = document.createElement('span');
    label.style.fontSize = '14px';
    label.style.marginBottom = '5px';
    label.textContent = 'Mouse Sensitivity';
    sensitivityDiv.appendChild(label);
    
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0.001';
    slider.max = '0.02';
    slider.step = '0.0001';
    slider.value = '0.005';
    slider.style.width = '100%';
    slider.addEventListener('input', (e: any) => {
      this.game?.setSensitivity(parseFloat(e.target.value));
    });
    sensitivityDiv.appendChild(slider);
    
    this.container.appendChild(sensitivityDiv);
  }
  
  private createCameraMotionToggle(): void {
    const toggleDiv = document.createElement('div');
    toggleDiv.style.margin = '10px 0';
    toggleDiv.style.display = 'flex';
    toggleDiv.style.alignItems = 'center';
    toggleDiv.style.gap = '10px';
    
    const label = document.createElement('span');
    label.style.fontSize = '14px';
    label.textContent = 'Reduce Camera Motion';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = false;
    checkbox.addEventListener('change', () => {
      this.game?.setCameraMotionReduction(checkbox.checked);
    });
    
    toggleDiv.appendChild(label);
    toggleDiv.appendChild(checkbox);
    this.container.appendChild(toggleDiv);
  }
  
  hide(): void {
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
  
  dispose(): void {
    this.hide();
  }
}