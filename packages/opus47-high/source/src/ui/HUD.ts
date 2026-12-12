export class HUD {
  private root: HTMLElement;
  private timerEl: HTMLElement;
  private speedEl: HTMLElement;
  private toastEl: HTMLElement;
  private contextEl: HTMLElement;
  private actionEl: HTMLElement;
  private toastTimer = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.timerEl = root.querySelector('#timer') as HTMLElement;
    this.speedEl = root.querySelector('#speed') as HTMLElement;
    this.toastEl = root.querySelector('#checkpoint-toast') as HTMLElement;
    this.contextEl = root.querySelector('#context-hint') as HTMLElement;
    this.actionEl = root.querySelector('#action-hint') as HTMLElement;
  }

  show() { this.root.classList.remove('hidden'); }
  hide() { this.root.classList.add('hidden'); }

  setTimer(seconds: number) {
    this.timerEl.textContent = formatTime(seconds);
  }

  setSpeed(speed: number) {
    this.speedEl.textContent = `${Math.round(speed * 3.6)} km/h`;
  }

  toast(message: string, ms = 2200) {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    // Restart CSS animation.
    this.toastEl.style.animation = 'none';
    // Force reflow before re-adding animation.
    void (this.toastEl as HTMLElement).offsetWidth;
    this.toastEl.style.animation = '';
    this.toastTimer = ms / 1000;
  }

  setContextHint(text: string | null) {
    if (!text) {
      this.contextEl.classList.add('hidden');
      return;
    }
    this.contextEl.textContent = text;
    this.contextEl.classList.remove('hidden');
  }

  setActionHint(text: string | null) {
    if (!text) {
      this.actionEl.classList.add('hidden');
      return;
    }
    this.actionEl.textContent = text;
    this.actionEl.classList.remove('hidden');
  }

  tick(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.add('hidden');
    }
  }
}

export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const secStr = s.toFixed(2).padStart(5, '0');
  return `${m}:${secStr}`;
}
