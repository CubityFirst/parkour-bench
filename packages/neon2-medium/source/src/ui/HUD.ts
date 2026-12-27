import { formatTime, type HudSnapshot, type MovementAction } from '../game/GameState';

const ACTION_LABELS: Record<MovementAction, string> = {
  idle: 'READY',
  walk: 'RUN',
  sprint: 'SPRINT',
  air: 'AIRBORNE',
  slide: 'SLIDE',
  'wallrun-left': 'WALL RUN',
  'wallrun-right': 'WALL RUN',
  vault: 'VAULT',
  mantle: 'MANTLE',
  zipline: 'CABLE',
};

export class HUD {
  private readonly root: HTMLElement;
  private readonly sectionEl: HTMLElement;
  private readonly cpEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly bestEl: HTMLElement;
  private readonly crosshairEl: HTMLElement;
  private readonly promptEl: HTMLElement;
  private readonly actionEl: HTMLElement;
  private readonly speedNumEl: HTMLElement;
  private readonly speedFillEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly toastEl: HTMLElement;

  private toastTimeout: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-section" id="hud-section">01 // ROOFTOP WARMUP</div>
        <div class="hud-cp" id="hud-cp">CHECKPOINT 0 / 5</div>
      </div>
      <div class="hud-top-right">
        <div class="hud-timer" id="hud-timer">00:00.00</div>
        <div class="hud-best" id="hud-best" style="display:none;"></div>
      </div>
      <div class="hud-crosshair" id="hud-crosshair"></div>
      <div class="hud-action-prompt" id="hud-prompt"></div>
      <div class="hud-toast" id="hud-toast"></div>
      <div class="hud-bottom-left">
        <div class="hud-speed-row">
          <span id="hud-action">READY</span>
          <span id="hud-speed">0.0 m/s</span>
        </div>
        <div class="hud-speed-bar-bg">
          <div class="hud-speed-bar-fill" id="hud-speed-fill"></div>
        </div>
      </div>
      <div class="hud-hint" id="hud-hint"></div>
    `;

    this.sectionEl = this.root.querySelector('#hud-section')!;
    this.cpEl = this.root.querySelector('#hud-cp')!;
    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.bestEl = this.root.querySelector('#hud-best')!;
    this.crosshairEl = this.root.querySelector('#hud-crosshair')!;
    this.promptEl = this.root.querySelector('#hud-prompt')!;
    this.actionEl = this.root.querySelector('#hud-action')!;
    this.speedNumEl = this.root.querySelector('#hud-speed')!;
    this.speedFillEl = this.root.querySelector('#hud-speed-fill')!;
    this.hintEl = this.root.querySelector('#hud-hint')!;
    this.toastEl = this.root.querySelector('#hud-toast')!;
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('visible', visible);
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimeout = null;
    }, 2400);
  }

  public update(snap: HudSnapshot): void {
    this.sectionEl.textContent = snap.sectionName;
    this.cpEl.textContent = `CHECKPOINT ${snap.checkpointIndex} / ${snap.totalCheckpoints}`;
    this.timerEl.textContent = formatTime(snap.elapsedTime);

    if (snap.bestTime !== null) {
      this.bestEl.style.display = 'block';
      this.bestEl.textContent = `BEST ${formatTime(snap.bestTime)}`;
    } else {
      this.bestEl.style.display = 'none';
    }

    this.actionEl.textContent = ACTION_LABELS[snap.action];
    this.speedNumEl.textContent = `${snap.speed.toFixed(1)} m/s`;
    const pct = Math.min(100, (snap.speed / Math.max(1, snap.maxSpeed)) * 100);
    this.speedFillEl.style.width = `${pct.toFixed(1)}%`;

    const highlight =
      snap.actionPrompt !== null ||
      snap.action === 'wallrun-left' ||
      snap.action === 'wallrun-right' ||
      snap.action === 'zipline';
    this.crosshairEl.classList.toggle('active', highlight);

    if (snap.actionPrompt) {
      this.promptEl.textContent = snap.actionPrompt;
      this.promptEl.classList.add('visible');
    } else {
      this.promptEl.classList.remove('visible');
    }

    if (snap.contextHint) {
      this.hintEl.textContent = snap.contextHint;
      this.hintEl.classList.add('visible');
    } else {
      this.hintEl.classList.remove('visible');
    }
  }
}
