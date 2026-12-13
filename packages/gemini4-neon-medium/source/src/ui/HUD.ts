import { MovementState, formatTime } from '../game/GameState';

const STATE_LABELS: Record<MovementState, string> = {
  idle: 'READY',
  walk: 'RUNNING',
  sprint: 'SPRINTING',
  air: 'AIRBORNE',
  slide: 'SLIDING',
  wallrun_left: 'WALL RUN',
  wallrun_right: 'WALL RUN',
  vault: 'VAULTING',
  mantle: 'MANTLING',
};

export class HUD {
  private readonly root: HTMLElement;
  private readonly crosshair: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly sectionEl: HTMLElement;
  private readonly speedEl: HTMLElement;
  private readonly speedFillEl: HTMLElement;
  private readonly stateEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly toastTextEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly hintTextEl: HTMLElement;

  private toastTimer = 0;

  constructor() {
    this.root = document.getElementById('hud')!;
    this.crosshair = document.getElementById('crosshair')!;
    this.timerEl = document.getElementById('hud-timer')!;
    this.sectionEl = document.getElementById('hud-section')!;
    this.speedEl = document.getElementById('hud-speed')!;
    this.speedFillEl = document.getElementById('speed-bar-fill')!;
    this.stateEl = document.getElementById('hud-state')!;
    this.toastEl = document.getElementById('checkpoint-toast')!;
    this.toastTextEl = document.getElementById('checkpoint-toast-text')!;
    this.hintEl = document.getElementById('hud-hint')!;
    this.hintTextEl = document.getElementById('hud-hint-text')!;
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  public setSection(label: string): void {
    this.sectionEl.textContent = label;
  }

  public showCheckpointToast(name: string): void {
    this.toastTextEl.textContent = `CHECKPOINT — ${name}`;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = 2.4;
  }

  public update(
    runTime: number,
    speed: number,
    state: MovementState,
    canVault: boolean,
    hint: string | null,
    dt: number
  ): void {
    this.timerEl.textContent = formatTime(runTime);
    this.speedEl.textContent = speed.toFixed(1);

    const speedPct = Math.min(100, (speed / 13.5) * 100);
    this.speedFillEl.style.width = `${speedPct.toFixed(1)}%`;

    this.stateEl.textContent = STATE_LABELS[state];
    const isParkour =
      state === 'sprint' ||
      state === 'slide' ||
      state === 'wallrun_left' ||
      state === 'wallrun_right' ||
      state === 'vault' ||
      state === 'mantle';
    this.stateEl.classList.toggle('active', isParkour);

    this.crosshair.classList.toggle('interactive', canVault);

    if (canVault) {
      this.hintTextEl.textContent = 'Press [E] to VAULT obstacle';
      this.hintEl.classList.remove('hidden');
    } else if (hint) {
      this.hintTextEl.textContent = hint;
      this.hintEl.classList.remove('hidden');
    } else {
      this.hintEl.classList.add('hidden');
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }
  }
}
