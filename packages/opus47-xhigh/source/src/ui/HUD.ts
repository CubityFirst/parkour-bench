export class HUD {
  root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private bestEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private toastTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'hud-root');
    this.root.id = 'hud';

    const cross = el('div');
    cross.id = 'crosshair';
    this.root.appendChild(cross);

    this.timerEl = el('div');
    this.timerEl.id = 'timer';
    this.timerEl.textContent = '00:00.000';
    this.root.appendChild(this.timerEl);

    this.bestEl = el('div');
    this.bestEl.id = 'best-time';
    this.bestEl.textContent = '';
    this.root.appendChild(this.bestEl);

    this.speedEl = el('div');
    this.speedEl.id = 'speed-meter';
    this.speedEl.textContent = '0 m/s';
    this.root.appendChild(this.speedEl);

    this.hintEl = el('div');
    this.hintEl.id = 'hints';
    this.root.appendChild(this.hintEl);

    this.toastEl = el('div');
    this.toastEl.id = 'checkpoint-toast';
    this.toastEl.textContent = 'CHECKPOINT';
    this.root.appendChild(this.toastEl);

    parent.appendChild(this.root);
  }

  setTime(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  setBestTime(seconds: number | null): void {
    this.bestEl.textContent = seconds == null ? '' : `BEST  ${formatTime(seconds)}`;
  }

  setSpeed(speed: number): void {
    this.speedEl.textContent = `${speed.toFixed(1).padStart(4, ' ')} m/s`;
  }

  showHint(text: string, durationMs = 4000): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.add('visible');
    window.clearTimeout((this as any)._hintT);
    (this as any)._hintT = window.setTimeout(() => {
      this.hintEl.classList.remove('visible');
    }, durationMs);
  }

  showCheckpointToast(): void {
    this.toastEl.classList.add('show');
    this.toastTimer = 1.4;
  }

  tick(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
  }

  setVisible(v: boolean): void {
    this.root.style.display = v ? 'block' : 'none';
  }
}

function el(tag: string, cls = ''): HTMLDivElement {
  const e = document.createElement(tag) as HTMLDivElement;
  if (cls) e.className = cls;
  return e;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  const secInt = Math.floor(sec);
  const ms = Math.floor((sec - secInt) * 1000);
  return `${String(m).padStart(2, '0')}:${String(secInt).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}
