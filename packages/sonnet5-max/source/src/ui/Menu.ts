import { formatTime } from '../core/format';
import { GameState } from '../game/GameState';

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

/** Pre-game main menu, the controls reference panel, and the post-run finish screen. */
export class Menu {
  onStart: (() => void) | null = null;
  onRestart: (() => void) | null = null;
  onSensitivityChange: ((value: number) => void) | null = null;
  onReducedMotionChange: ((value: boolean) => void) | null = null;

  private readonly mainMenu = el<HTMLDivElement>('main-menu');
  private readonly controlsOverlay = el<HTMLDivElement>('controls-overlay');
  private readonly finishOverlay = el<HTMLDivElement>('finish-overlay');
  private readonly menuSensitivity = el<HTMLInputElement>('menu-sensitivity');
  private readonly menuReducedMotion = el<HTMLInputElement>('menu-reduced-motion');
  private readonly bestTimeDisplay = el<HTMLDivElement>('best-time-display');
  private readonly finishTimeEl = el<HTMLDivElement>('finish-time');
  private readonly finishBestEl = el<HTMLDivElement>('finish-best');

  constructor() {
    el<HTMLButtonElement>('start-btn').addEventListener('click', () => this.onStart?.());
    el<HTMLButtonElement>('controls-btn').addEventListener('click', () => this.controlsOverlay.classList.remove('hidden'));
    el<HTMLButtonElement>('controls-close-btn').addEventListener('click', () => this.controlsOverlay.classList.add('hidden'));
    el<HTMLButtonElement>('finish-restart-btn').addEventListener('click', () => this.onRestart?.());

    this.menuSensitivity.addEventListener('input', () => {
      this.onSensitivityChange?.(parseFloat(this.menuSensitivity.value));
    });
    this.menuReducedMotion.addEventListener('change', () => {
      this.onReducedMotionChange?.(this.menuReducedMotion.checked);
    });

    this.refreshBestTime();
  }

  setSettingsDisplay(sensitivity: number, reducedMotion: boolean): void {
    this.menuSensitivity.value = String(sensitivity);
    this.menuReducedMotion.checked = reducedMotion;
  }

  refreshBestTime(): void {
    const best = GameState.getBestTime();
    this.bestTimeDisplay.textContent = best !== null ? `Best time: ${formatTime(best)}` : '';
  }

  showMain(): void {
    this.mainMenu.classList.remove('hidden');
    this.refreshBestTime();
  }

  hideMain(): void {
    this.mainMenu.classList.add('hidden');
    this.controlsOverlay.classList.add('hidden');
  }

  showFinish(time: number, isNewBest: boolean): void {
    this.finishTimeEl.textContent = `Time: ${formatTime(time)}`;
    const best = GameState.getBestTime();
    this.finishBestEl.textContent = isNewBest
      ? 'New best time!'
      : best !== null
        ? `Best time: ${formatTime(best)}`
        : '';
    this.finishOverlay.classList.remove('hidden');
  }

  hideFinish(): void {
    this.finishOverlay.classList.add('hidden');
  }
}
