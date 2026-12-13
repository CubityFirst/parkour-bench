import { formatRunTime } from '../game/GameState';
import { ParkourActionState } from '../player/PlayerPhysics';

export class HUD {
  private readonly root: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly sectionEl: HTMLElement;
  private readonly speedEl: HTMLElement;
  private readonly cpCountEl: HTMLElement;
  private readonly crosshairEl: HTMLElement;
  private readonly actionPromptEl: HTMLElement;
  private readonly actionPromptKeyEl: HTMLElement;
  private readonly actionPromptLabelEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly toastNameEl: HTMLElement;
  private readonly hintBannerEl: HTMLElement;
  private readonly hintTextEl: HTMLElement;
  private readonly statePillEl: HTMLElement;
  private readonly speedOverlayEl: HTMLElement;

  private toastTimer = 0;

  constructor() {
    this.root = document.getElementById('hud')!;
    this.timerEl = document.getElementById('hud-timer')!;
    this.sectionEl = document.getElementById('hud-section')!;
    this.speedEl = document.getElementById('hud-speed')!;
    this.cpCountEl = document.getElementById('hud-cp-count')!;
    this.crosshairEl = document.getElementById('crosshair')!;
    this.actionPromptEl = document.getElementById('action-prompt')!;
    this.actionPromptKeyEl = document.getElementById('action-prompt-key')!;
    this.actionPromptLabelEl = document.getElementById('action-prompt-label')!;
    this.toastEl = document.getElementById('checkpoint-toast')!;
    this.toastNameEl = document.getElementById('checkpoint-toast-name')!;
    this.hintBannerEl = document.getElementById('hint-banner')!;
    this.hintTextEl = document.getElementById('hint-text')!;
    this.statePillEl = document.getElementById('state-pill')!;
    this.speedOverlayEl = document.getElementById('speed-overlay')!;
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
    if (!visible) {
      this.speedOverlayEl.style.opacity = '0';
    }
  }

  public showCheckpointToast(name: string): void {
    this.toastNameEl.textContent = name;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = 2.6;
  }

  public update(params: {
    dt: number;
    runTime: number;
    speed: number;
    sectionLabel: string;
    checkpointsReached: number;
    checkpointsTotal: number;
    canVault: boolean;
    actionState: ParkourActionState;
    activeHint: string | null;
    reducedMotion: boolean;
  }): void {
    this.timerEl.textContent = formatRunTime(params.runTime);
    this.speedEl.textContent = params.speed.toFixed(1);
    this.sectionEl.textContent = params.sectionLabel;
    this.cpCountEl.textContent = `${params.checkpointsReached} / ${params.checkpointsTotal}`;

    // Crosshair accent & contextual [E] VAULT prompt
    this.crosshairEl.classList.toggle('active', params.canVault || params.actionState === 'wallrun');
    if (params.canVault) {
      this.actionPromptKeyEl.textContent = 'E';
      this.actionPromptLabelEl.textContent = 'VAULT';
      this.actionPromptEl.classList.remove('hidden');
    } else {
      this.actionPromptEl.classList.add('hidden');
    }

    // Active parkour move badge
    if (params.actionState === 'wallrun') {
      this.statePillEl.textContent = 'WALL RUN';
      this.statePillEl.classList.remove('hidden');
    } else if (params.actionState === 'slide') {
      this.statePillEl.textContent = 'SLIDE';
      this.statePillEl.classList.remove('hidden');
    } else if (params.actionState === 'vault') {
      this.statePillEl.textContent = 'VAULT';
      this.statePillEl.classList.remove('hidden');
    } else if (params.actionState === 'mantle') {
      this.statePillEl.textContent = 'LEDGE RECOVERY';
      this.statePillEl.classList.remove('hidden');
    } else {
      this.statePillEl.classList.add('hidden');
    }

    // Contextual tutorial hint
    if (params.activeHint) {
      this.hintTextEl.textContent = params.activeHint;
      this.hintBannerEl.classList.remove('hidden');
    } else {
      this.hintBannerEl.classList.add('hidden');
    }

    // Checkpoint toast countdown
    if (this.toastTimer > 0) {
      this.toastTimer -= params.dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }

    // Subtle peripheral speed glow at sprint speeds
    const speedGlow = params.reducedMotion
      ? 0
      : Math.max(0, Math.min(1, (params.speed - 9.0) / 5.0)) * 0.75;
    this.speedOverlayEl.style.opacity = speedGlow.toFixed(3);
  }
}
