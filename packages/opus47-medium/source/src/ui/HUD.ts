export class HUD {
  root: HTMLDivElement;
  timerEl: HTMLDivElement;
  hintEl: HTMLDivElement;
  checkpointEl: HTMLDivElement;
  speedEl: HTMLDivElement;
  private hintTimeout: number | null = null;
  private cpTimeout: number | null = null;

  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.innerHTML = `
      <div class="crosshair"></div>
      <div class="timer">00:00.00</div>
      <div class="hint"></div>
      <div class="checkpoint-toast">CHECKPOINT</div>
      <div class="speedometer">0 M/S</div>
    `;
    document.body.appendChild(this.root);
    this.timerEl = this.root.querySelector('.timer')!;
    this.hintEl = this.root.querySelector('.hint')!;
    this.checkpointEl = this.root.querySelector('.checkpoint-toast')!;
    this.speedEl = this.root.querySelector('.speedometer')!;
  }

  show(on: boolean) {
    this.root.classList.toggle('active', on);
  }

  setTimer(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    this.timerEl.textContent = `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
  }

  setSpeed(spd: number) {
    this.speedEl.textContent = `${spd.toFixed(1)} M/S`;
  }

  showHint(text: string, ms = 3500) {
    this.hintEl.textContent = text;
    this.hintEl.classList.add('show');
    if (this.hintTimeout) window.clearTimeout(this.hintTimeout);
    this.hintTimeout = window.setTimeout(() => this.hintEl.classList.remove('show'), ms);
  }

  showCheckpoint() {
    this.checkpointEl.classList.add('show');
    if (this.cpTimeout) window.clearTimeout(this.cpTimeout);
    this.cpTimeout = window.setTimeout(() => this.checkpointEl.classList.remove('show'), 1600);
  }
}
