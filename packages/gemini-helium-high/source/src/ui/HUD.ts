import { formatTime, RunStats } from '../game/GameState';

export class HUD {
  private readonly root: HTMLElement;
  private readonly speedLines: HTMLElement;
  private readonly crosshair: HTMLElement;
  private readonly sectionEl: HTMLElement;
  private readonly progressEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly bestEl: HTMLElement;
  private readonly actionEl: HTMLElement;
  private readonly speedEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly toastSubEl: HTMLElement;
  private readonly hintEl: HTMLElement;

  private toastTimer = 0;

  constructor(container: HTMLElement, speedLines: HTMLElement) {
    this.root = container;
    this.speedLines = speedLines;

    this.root.innerHTML = `
      <div class="hud-crosshair"></div>
      <div class="hud-top-left">
        <div class="hud-section">01 // MOVEMENT TUTORIAL</div>
        <div class="hud-progress">CP 0 / 5</div>
      </div>
      <div class="hud-top-right">
        <div class="hud-timer">00:00.00</div>
        <div class="hud-best">BEST --:--.--</div>
      </div>
      <div class="hud-checkpoint-toast">
        <div class="hud-checkpoint-title">CHECKPOINT REACHED</div>
        <div class="hud-checkpoint-sub"></div>
      </div>
      <div class="hud-hint"></div>
      <div class="hud-bottom-left">[R] CHECKPOINT · [ESC] PAUSE</div>
      <div class="hud-bottom-right">
        <div class="hud-action-badge"></div>
        <div class="hud-speed">0.0 M/S</div>
      </div>
    `;

    this.crosshair = this.root.querySelector('.hud-crosshair')!;
    this.sectionEl = this.root.querySelector('.hud-section')!;
    this.progressEl = this.root.querySelector('.hud-progress')!;
    this.timerEl = this.root.querySelector('.hud-timer')!;
    this.bestEl = this.root.querySelector('.hud-best')!;
    this.actionEl = this.root.querySelector('.hud-action-badge')!;
    this.speedEl = this.root.querySelector('.hud-speed')!;
    this.toastEl = this.root.querySelector('.hud-checkpoint-toast')!;
    this.toastSubEl = this.root.querySelector('.hud-checkpoint-sub')!;
    this.hintEl = this.root.querySelector('.hud-hint')!;

    this.setVisible(false);
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hud-hidden', !visible);
    if (!visible) {
      this.speedLines.style.opacity = '0';
    }
  }

  public showCheckpointToast(sectionName: string): void {
    this.toastSubEl.textContent = sectionName;
    this.toastEl.classList.add('visible');
    this.toastTimer = 2.6;
  }

  public update(stats: RunStats, reduceMotion: boolean, dt: number): void {
    this.sectionEl.textContent = stats.sectionName;
    this.progressEl.textContent = `CP ${stats.checkpointIndex} / ${stats.totalCheckpoints}`;
    this.timerEl.textContent = formatTime(stats.elapsedTime);
    this.bestEl.textContent = stats.bestTime !== null ? `BEST ${formatTime(stats.bestTime)}` : 'BEST --:--.--';
    this.speedEl.textContent = `${stats.speed.toFixed(1)} M/S`;

    if (stats.activeAction) {
      this.actionEl.textContent = stats.activeAction;
      this.actionEl.classList.add('visible');
    } else {
      this.actionEl.classList.remove('visible');
    }

    if (stats.contextHint) {
      this.hintEl.textContent = stats.contextHint;
      this.hintEl.classList.add('visible');
      this.crosshair.classList.toggle(
        'is-interactive',
        stats.contextHint.includes('[E]'),
      );
    } else {
      this.hintEl.classList.remove('visible');
      this.crosshair.classList.remove('is-interactive');
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove('visible');
      }
    }

    // Subtle edge vignette speed cue at sprint/zipline speeds
    const speedIntensity = reduceMotion ? 0 : Math.max(0, Math.min(1, (stats.speed - 9.5) / 11.0));
    this.speedLines.style.opacity = speedIntensity.toFixed(2);
  }
}
