import { formatTime } from '../game/GameState';

/**
 * In-game HUD: crosshair, run timer, checkpoint progress, speed readout,
 * contextual control hints and the respawn fade. Pure DOM, pointer-events disabled.
 */
export class HUD {
  private readonly root: HTMLElement;
  private readonly timerValue: HTMLElement;
  private readonly speedValue: HTMLElement;
  private readonly progress: HTMLElement;
  private readonly checkpoint: HTMLElement;
  private readonly checkpointName: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly fade: HTMLElement;
  private checkpointTimer = 0;
  private lastHint: string | null = null;
  private lastTimerText = '';
  private lastSpeedText = '';

  constructor(overlayRoot: HTMLElement, checkpointCount: number) {
    this.root = document.createElement('div');
    this.root.className = 'hud hidden';
    this.root.innerHTML = `
      <div class="crosshair"><div class="dot"></div></div>
      <div class="hud-timer">
        <div class="label">Run time</div>
        <div class="value">0:00.00</div>
      </div>
      <div class="hud-progress"></div>
      <div class="hud-checkpoint" role="status">
        <div class="kicker">Checkpoint</div>
        <div class="name"></div>
      </div>
      <div class="hud-hint"></div>
      <div class="hud-speed">
        <div class="value">0.0</div>
        <div class="label">m / s</div>
      </div>
      <div class="hud-fade"></div>
    `;
    overlayRoot.appendChild(this.root);

    this.timerValue = this.root.querySelector('.hud-timer .value') as HTMLElement;
    this.speedValue = this.root.querySelector('.hud-speed .value') as HTMLElement;
    this.progress = this.root.querySelector('.hud-progress') as HTMLElement;
    this.checkpoint = this.root.querySelector('.hud-checkpoint') as HTMLElement;
    this.checkpointName = this.checkpoint.querySelector('.name') as HTMLElement;
    this.hint = this.root.querySelector('.hud-hint') as HTMLElement;
    this.fade = this.root.querySelector('.hud-fade') as HTMLElement;

    for (let i = 0; i < checkpointCount; i++) {
      const pip = document.createElement('span');
      this.progress.appendChild(pip);
    }
    this.setProgress(0);
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimerText) {
      this.timerValue.textContent = text;
      this.lastTimerText = text;
    }
  }

  setSpeed(metersPerSecond: number): void {
    const text = metersPerSecond.toFixed(1);
    if (text !== this.lastSpeedText) {
      this.speedValue.textContent = text;
      this.lastSpeedText = text;
    }
  }

  /** Marks checkpoints up to (and including) `index` as reached. */
  setProgress(index: number): void {
    const pips = this.progress.children;
    for (let i = 0; i < pips.length; i++) {
      const el = pips[i] as HTMLElement;
      el.classList.toggle('done', i < index);
      el.classList.toggle('current', i === index);
    }
  }

  showCheckpoint(name: string): void {
    this.checkpointName.textContent = name;
    this.checkpoint.classList.add('show');
    window.clearTimeout(this.checkpointTimer);
    this.checkpointTimer = window.setTimeout(() => this.checkpoint.classList.remove('show'), 2200);
  }

  /** Shows a contextual control hint, or hides it when `text` is null. */
  setHint(text: string | null): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    if (text) {
      this.hint.textContent = text;
      this.hint.classList.add('show');
    } else {
      this.hint.classList.remove('show');
    }
  }

  /** Quick dark flash used when the player respawns after a fall. */
  flashRespawn(): void {
    this.fade.classList.remove('flash');
    // Force a reflow so the animation restarts.
    void this.fade.offsetWidth;
    this.fade.classList.add('flash');
  }
}
