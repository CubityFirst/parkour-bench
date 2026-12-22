export class HUD {
  private container: HTMLElement;
  private timerEl: HTMLElement;
  private checkpointNotify: HTMLElement;
  private hintEl: HTMLElement;
  private speedFill: HTMLElement;
  private checkpointTimeout: number | null = null;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'hud hidden';
    this.container.innerHTML = `
      <div class="crosshair"></div>
      <div class="timer">00:00.00</div>
      <div class="checkpoint-notify">CHECKPOINT</div>
      <div class="hint"></div>
      <div class="speed-indicator">
        <div class="speed-bar">
          <div class="speed-fill"></div>
        </div>
        <span class="speed-text">SPEED</span>
      </div>
    `;
    parent.appendChild(this.container);

    this.timerEl = this.container.querySelector('.timer')!;
    this.checkpointNotify = this.container.querySelector('.checkpoint-notify')!;
    this.hintEl = this.container.querySelector('.hint')!;
    this.speedFill = this.container.querySelector('.speed-fill')!;
  }

  show(): void {
    this.container.classList.remove('hidden');
  }

  hide(): void {
    this.container.classList.add('hidden');
  }

  updateTimer(time: number): void {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 100);
    this.timerEl.textContent =
      `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }

  showCheckpoint(): void {
    if (this.checkpointTimeout) {
      clearTimeout(this.checkpointTimeout);
    }
    this.checkpointNotify.classList.add('visible');
    this.checkpointTimeout = window.setTimeout(() => {
      this.checkpointNotify.classList.remove('visible');
    }, 1500);
  }

  setHint(text: string): void {
    this.hintEl.textContent = text;
  }

  clearHint(): void {
    this.hintEl.textContent = '';
  }

  updateSpeed(speed: number, maxSpeed: number): void {
    const percent = Math.min(100, (speed / maxSpeed) * 100);
    this.speedFill.style.width = `${percent}%`;
  }
}
