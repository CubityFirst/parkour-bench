import { formatTime } from '../core/format';

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

/** In-game overlay: crosshair, timer, checkpoint toast, contextual hints, and the pause menu. */
export class HUD {
  onResume: (() => void) | null = null;
  onRestart: (() => void) | null = null;
  onQuit: (() => void) | null = null;
  onSensitivityChange: ((value: number) => void) | null = null;
  onReducedMotionChange: ((value: boolean) => void) | null = null;

  private readonly hudRoot = el<HTMLDivElement>('hud');
  private readonly timerEl = el<HTMLDivElement>('timer');
  private readonly checkpointToast = el<HTMLDivElement>('checkpoint-toast');
  private readonly hintBar = el<HTMLDivElement>('hint-bar');
  private readonly pauseOverlay = el<HTMLDivElement>('pause-overlay');
  private readonly pauseSensitivity = el<HTMLInputElement>('pause-sensitivity');
  private readonly pauseReducedMotion = el<HTMLInputElement>('pause-reduced-motion');

  private checkpointHideAt = 0;
  private hintHideAt = 0;

  constructor() {
    el<HTMLButtonElement>('resume-btn').addEventListener('click', () => this.onResume?.());
    el<HTMLButtonElement>('pause-restart-btn').addEventListener('click', () => this.onRestart?.());
    el<HTMLButtonElement>('quit-btn').addEventListener('click', () => this.onQuit?.());
    this.pauseSensitivity.addEventListener('input', () => {
      this.onSensitivityChange?.(parseFloat(this.pauseSensitivity.value));
    });
    this.pauseReducedMotion.addEventListener('change', () => {
      this.onReducedMotionChange?.(this.pauseReducedMotion.checked);
    });
  }

  setSettingsDisplay(sensitivity: number, reducedMotion: boolean): void {
    this.pauseSensitivity.value = String(sensitivity);
    this.pauseReducedMotion.checked = reducedMotion;
  }

  setPlayingVisible(visible: boolean): void {
    this.hudRoot.classList.toggle('hidden', !visible);
  }

  setPauseVisible(visible: boolean): void {
    this.pauseOverlay.classList.toggle('hidden', !visible);
  }

  updateTimer(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  showCheckpointToast(): void {
    this.checkpointToast.classList.remove('hidden');
    this.checkpointToast.classList.add('toast-pop');
    this.checkpointHideAt = performance.now() + 1500;
  }

  showHint(text: string, durationSeconds = 4): void {
    this.hintBar.textContent = text;
    this.hintBar.classList.remove('hidden');
    this.hintHideAt = performance.now() + durationSeconds * 1000;
  }

  /** Call every render frame to expire timed toasts/hints. */
  tick(): void {
    const now = performance.now();
    if (this.checkpointHideAt && now > this.checkpointHideAt) {
      this.checkpointToast.classList.add('hidden');
      this.checkpointToast.classList.remove('toast-pop');
      this.checkpointHideAt = 0;
    }
    if (this.hintHideAt && now > this.hintHideAt) {
      this.hintBar.classList.add('hidden');
      this.hintHideAt = 0;
    }
  }
}
