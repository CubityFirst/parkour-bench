import { formatTime } from '../game/GameState';

/**
 * Minimal in-game HUD: crosshair, run timer, checkpoint toast and a
 * couple of contextual control hints. Pure DOM/CSS, no canvas drawing.
 */
export class HUD {
  root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private toastTimeout: number | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.innerHTML = `
      <div id="crosshair"></div>
      <div id="timer">0:00.00</div>
      <div id="checkpoint-toast">Checkpoint</div>
      <div id="hints">
        <div><b>WASD</b> Move &nbsp; <b>Shift</b> Sprint &nbsp; <b>Space</b> Jump</div>
        <div><b>Ctrl/C</b> Slide &nbsp; <b>E</b> Vault &nbsp; <b>R</b> Respawn &nbsp; <b>Esc</b> Pause</div>
      </div>
      <div id="speed-indicator"></div>
    `;
    parent.appendChild(this.root);
    this.timerEl = this.root.querySelector('#timer')!;
    this.toastEl = this.root.querySelector('#checkpoint-toast')!;
  }

  setVisible(visible: boolean) {
    this.root.classList.toggle('hidden', !visible);
  }

  updateTimer(seconds: number) {
    this.timerEl.textContent = formatTime(seconds);
  }

  showCheckpointToast(label = 'Checkpoint reached') {
    this.toastEl.textContent = label;
    this.toastEl.classList.add('show');
    if (this.toastTimeout) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => this.toastEl.classList.remove('show'), 1600);
  }
}
