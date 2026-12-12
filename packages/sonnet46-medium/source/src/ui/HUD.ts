import { GameState } from '../game/GameState';

export class HUD {
  private root: HTMLElement;
  private timerEl: HTMLElement;
  private checkpointEl: HTMLElement;
  private hintEl: HTMLElement;
  private checkpointTimeout: number | null = null;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    container.appendChild(this.root);

    // Crosshair
    const ch = document.createElement('div');
    ch.className = 'crosshair';
    this.root.appendChild(ch);

    // Timer
    this.timerEl = document.createElement('div');
    this.timerEl.id = 'timer';
    this.timerEl.textContent = '0:00.000';
    this.root.appendChild(this.timerEl);

    // Checkpoint msg
    this.checkpointEl = document.createElement('div');
    this.checkpointEl.id = 'checkpoint-msg';
    this.root.appendChild(this.checkpointEl);

    // Hint bar
    this.hintEl = document.createElement('div');
    this.hintEl.id = 'hint-bar';
    this.hintEl.textContent = 'WASD move · SPACE jump · SHIFT sprint · CTRL slide · E vault · R restart · ESC pause';
    this.root.appendChild(this.hintEl);
  }

  show() { this.root.classList.add('active'); }
  hide() { this.root.classList.remove('active'); }

  update(state: GameState) {
    this.timerEl.textContent = state.formatTime(state.timer);
  }

  showCheckpoint(name: string) {
    this.checkpointEl.textContent = name;
    this.checkpointEl.classList.add('show');
    if (this.checkpointTimeout) clearTimeout(this.checkpointTimeout);
    this.checkpointTimeout = window.setTimeout(() => {
      this.checkpointEl.classList.remove('show');
    }, 2000);
  }

  setHint(text: string) {
    this.hintEl.textContent = text;
  }
}
