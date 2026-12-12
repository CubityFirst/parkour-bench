export class HUD {
  private container: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private checkpointEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private speedLines: HTMLDivElement;
  private checkpointTimeout: ReturnType<typeof setTimeout> | null = null;
  private currentHint = '';

  constructor(overlay: HTMLDivElement) {
    const hud = document.createElement('div');
    hud.id = 'hud';
    this.container = hud;

    const crosshair = document.createElement('div');
    crosshair.id = 'crosshair';
    hud.appendChild(crosshair);

    this.timerEl = document.createElement('div');
    this.timerEl.id = 'timer';
    this.timerEl.textContent = '0:00.00';
    hud.appendChild(this.timerEl);

    this.checkpointEl = document.createElement('div');
    this.checkpointEl.id = 'checkpoint-notification';
    this.checkpointEl.textContent = 'CHECKPOINT';
    hud.appendChild(this.checkpointEl);

    this.hintEl = document.createElement('div');
    this.hintEl.id = 'hint';
    hud.appendChild(this.hintEl);

    this.speedLines = document.createElement('div');
    this.speedLines.id = 'speed-lines';
    hud.appendChild(this.speedLines);

    overlay.appendChild(hud);
  }

  show() { this.container.classList.add('visible'); }
  hide() { this.container.classList.remove('visible'); }

  updateTimer(timeStr: string) {
    this.timerEl.textContent = timeStr;
  }

  showCheckpoint() {
    if (this.checkpointTimeout) clearTimeout(this.checkpointTimeout);
    this.checkpointEl.classList.add('show');
    this.checkpointTimeout = setTimeout(() => {
      this.checkpointEl.classList.remove('show');
    }, 1500);
  }

  showHint(text: string) {
    if (text === this.currentHint) return;
    this.currentHint = text;
    this.hintEl.textContent = text;
    this.hintEl.classList.add('show');
  }

  hideHint() {
    if (!this.currentHint) return;
    this.currentHint = '';
    this.hintEl.classList.remove('show');
  }

  updateSpeedEffect(speed: number) {
    const t = Math.max(0, (speed - 7) / 5);
    this.speedLines.style.opacity = String(Math.min(t, 0.6));
  }
}
