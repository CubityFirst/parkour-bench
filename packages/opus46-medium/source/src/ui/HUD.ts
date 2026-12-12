export class HUD {
  private timerEl: HTMLElement;
  private checkpointEl: HTMLElement;
  private hintEl: HTMLElement;
  private speedFill: HTMLElement;
  private hudEl: HTMLElement;
  private checkpointTimeout: number | null = null;
  private hintTimeout: number | null = null;

  constructor() {
    this.timerEl = document.getElementById('timer')!;
    this.checkpointEl = document.getElementById('checkpoint-msg')!;
    this.hintEl = document.getElementById('hint-msg')!;
    this.speedFill = document.getElementById('speed-fill')!;
    this.hudEl = document.getElementById('hud')!;
  }

  show() { this.hudEl.style.display = ''; }
  hide() { this.hudEl.style.display = 'none'; }

  updateTimer(time: number) {
    const mins = Math.floor(time / 60);
    const secs = time % 60;
    this.timerEl.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(3)}`;
  }

  updateSpeed(speed: number, maxSpeed: number) {
    const pct = Math.min((speed / maxSpeed) * 100, 100);
    this.speedFill.style.width = `${pct}%`;
  }

  showCheckpoint(index: number) {
    this.checkpointEl.textContent = `CHECKPOINT ${index}`;
    this.checkpointEl.style.opacity = '1';
    if (this.checkpointTimeout) clearTimeout(this.checkpointTimeout);
    this.checkpointTimeout = window.setTimeout(() => {
      this.checkpointEl.style.opacity = '0';
    }, 1500);
  }

  showHint(text: string, duration = 3000) {
    this.hintEl.textContent = text;
    this.hintEl.style.opacity = '1';
    if (this.hintTimeout) clearTimeout(this.hintTimeout);
    this.hintTimeout = window.setTimeout(() => {
      this.hintEl.style.opacity = '0';
    }, duration);
  }
}
