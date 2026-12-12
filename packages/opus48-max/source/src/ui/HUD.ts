export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const ss = s.toFixed(2).padStart(5, '0');
  return m > 0 ? `${m}:${ss}` : ss;
}

/**
 * The in-game heads-up display: crosshair, run timer, speed, checkpoint
 * progress, a transient checkpoint toast and contextual control hints.
 */
export class HUD {
  readonly root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private progressEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private hintEl: HTMLDivElement;

  private toastTime = 0;
  private hintTime = 0;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="crosshair"></div>
      <div class="hud-top">
        <div class="timer">0.00</div>
        <div class="progress">CP 0 / 5</div>
      </div>
      <div class="hud-speed"><span class="spd-val">0</span><span class="spd-unit">km/h</span></div>
      <div class="toast"></div>
      <div class="hint"></div>
    `;
    parent.appendChild(this.root);
    this.timerEl = this.root.querySelector('.timer')!;
    this.speedEl = this.root.querySelector('.spd-val')!;
    this.progressEl = this.root.querySelector('.progress')!;
    this.toastEl = this.root.querySelector('.toast')!;
    this.hintEl = this.root.querySelector('.hint')!;
  }

  setVisible(v: boolean): void {
    this.root.style.display = v ? 'block' : 'none';
  }

  setTime(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  setSpeed(mps: number): void {
    // Show km/h for a more "game-y" readout.
    this.speedEl.textContent = Math.round(mps * 3.6).toString();
  }

  setProgress(reached: number, total: number): void {
    this.progressEl.textContent = `CP ${reached} / ${total}`;
  }

  showCheckpoint(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTime = 2.6;
  }

  showHint(text: string): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.add('show');
    this.hintTime = 4.0;
  }

  clearHint(): void {
    this.hintEl.classList.remove('show');
    this.hintTime = 0;
  }

  update(dt: number): void {
    if (this.toastTime > 0) {
      this.toastTime -= dt;
      if (this.toastTime <= 0) this.toastEl.classList.remove('show');
    }
    if (this.hintTime > 0) {
      this.hintTime -= dt;
      if (this.hintTime <= 0) this.hintEl.classList.remove('show');
    }
  }
}
