import { formatTime } from '../game/GameState.js';

export class HUD {
  private root: HTMLElement;
  private timerEl: HTMLElement;
  private checkpointEl: HTMLElement;
  private hintEl: HTMLElement;
  private checkpointTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(uiRoot: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.style.display = 'none';
    uiRoot.appendChild(this.root);

    // Crosshair
    const crosshair = document.createElement('div');
    crosshair.id = 'crosshair';
    this.root.appendChild(crosshair);

    // Timer
    this.timerEl = document.createElement('div');
    this.timerEl.id = 'timer';
    this.timerEl.textContent = '0:00.00';
    this.root.appendChild(this.timerEl);

    // Checkpoint msg
    this.checkpointEl = document.createElement('div');
    this.checkpointEl.id = 'checkpoint-msg';
    this.root.appendChild(this.checkpointEl);

    // Hint text
    this.hintEl = document.createElement('div');
    this.hintEl.id = 'hint-msg';
    this.root.appendChild(this.hintEl);
  }

  show() { this.root.style.display = 'block'; }
  hide() { this.root.style.display = 'none'; }

  updateTimer(elapsed: number) {
    this.timerEl.textContent = formatTime(elapsed);
  }

  showCheckpoint(name: string) {
    this.checkpointEl.textContent = name;
    this.checkpointEl.classList.add('visible');
    if (this.checkpointTimeout) clearTimeout(this.checkpointTimeout);
    this.checkpointTimeout = setTimeout(() => {
      this.checkpointEl.classList.remove('visible');
    }, 2200);
  }

  setHint(text: string) {
    this.hintEl.textContent = text;
  }

  clearHint() {
    this.hintEl.textContent = '';
  }
}
