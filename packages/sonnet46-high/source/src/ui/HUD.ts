import { GameState } from '../game/GameState';

export class HUD {
  private container: HTMLElement;
  private hud: HTMLElement;
  private timer: HTMLElement;
  private checkpointMsg: HTMLElement;
  private hint: HTMLElement;
  private speedBar: HTMLElement;
  private fallVignette: HTMLElement;
  private speedVignette: HTMLElement;
  private checkpointTimer = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.container.innerHTML = `
      <div id="hud">
        <div id="crosshair"></div>
        <div id="timer">0:00.00</div>
        <div id="checkpoint-msg">CHECKPOINT</div>
        <div id="hint">WASD Move · Shift Sprint · Space Jump · Ctrl Slide · E Vault</div>
        <div id="speed-indicator">
          <div class="speed-bar-bg"><div class="speed-bar-fill" style="width:0%"></div></div>
        </div>
      </div>
      <div id="fall-vignette"></div>
      <div id="speed-vignette"></div>
    `;
    this.hud = this.container.querySelector('#hud')!;
    this.timer = this.container.querySelector('#timer')!;
    this.checkpointMsg = this.container.querySelector('#checkpoint-msg')!;
    this.hint = this.container.querySelector('#hint')!;
    this.speedBar = this.container.querySelector('.speed-bar-fill')!;
    this.fallVignette = this.container.querySelector('#fall-vignette')!;
    this.speedVignette = this.container.querySelector('#speed-vignette')!;
  }

  showHUD(visible: boolean) {
    this.hud.className = visible ? 'visible' : '';
  }

  flashCheckpoint(msg = 'CHECKPOINT') {
    this.checkpointMsg.textContent = msg;
    this.checkpointMsg.classList.add('show');
    this.checkpointTimer = 2;
  }

  update(dt: number, gameState: GameState, speed: number, maxSpeed: number, isFalling: boolean) {
    if (gameState.phase !== 'playing') return;

    this.timer.textContent = gameState.formatTime(gameState.getElapsed());

    this.checkpointTimer -= dt;
    if (this.checkpointTimer <= 0) {
      this.checkpointMsg.classList.remove('show');
    }

    const speedRatio = Math.min(speed / maxSpeed, 1);
    this.speedBar.style.width = `${speedRatio * 100}%`;

    this.fallVignette.className = isFalling ? 'show' : '';

    // Speed vignette
    if (speedRatio > 0.75) {
      this.speedVignette.style.opacity = String((speedRatio - 0.75) / 0.25 * 0.6);
    } else {
      this.speedVignette.style.opacity = '0';
    }
  }

  setHint(text: string) {
    this.hint.textContent = text;
  }
}
