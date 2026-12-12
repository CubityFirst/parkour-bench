export class HUD {
  private timerEl: HTMLElement;
  private checkpointEl: HTMLElement;
  private hintEl: HTMLElement;
  private speedEl: HTMLElement;
  private hudEl: HTMLElement;
  private hintTimeout: number | null = null;

  constructor() {
    this.hudEl = document.getElementById('hud')!;
    this.timerEl = document.getElementById('timer')!;
    this.checkpointEl = document.getElementById('checkpoint-flash')!;
    this.hintEl = document.getElementById('hint')!;
    this.speedEl = document.getElementById('speed-indicator')!;
  }

  show(): void {
    this.hudEl.classList.remove('hidden');
  }

  hide(): void {
    this.hudEl.classList.add('hidden');
  }

  updateTimer(seconds: number): void {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    this.timerEl.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(2)}`;
  }

  showCheckpoint(): void {
    this.checkpointEl.classList.remove('hidden');
    const el = this.checkpointEl;
    el.style.animation = 'none';
    void el.offsetHeight;
    el.style.animation = '';

    setTimeout(() => {
      el.classList.add('hidden');
    }, 1500);
  }

  showHint(text: string, duration = 3000): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.remove('hidden');
    if (this.hintTimeout !== null) clearTimeout(this.hintTimeout);
    this.hintTimeout = window.setTimeout(() => {
      this.hintEl.classList.add('hidden');
      this.hintTimeout = null;
    }, duration);
  }

  setSpeed(ratio: number): void {
    this.speedEl.style.setProperty('--speed', `${Math.min(ratio * 100, 100)}%`);
  }
}
