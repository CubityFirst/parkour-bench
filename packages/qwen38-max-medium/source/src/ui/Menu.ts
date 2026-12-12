import { GameState, formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
}

/**
 * DOM overlays: main menu (with controls + settings), pause menu and the
 * finish screen. Settings edits are persisted through GameState.
 */
export class Menu {
  private readonly menuEl = document.getElementById('menu')!;
  private readonly menuMain = document.getElementById('menu-main')!;
  private readonly menuControls = document.getElementById('menu-controls')!;
  private readonly pauseEl = document.getElementById('pause')!;
  private readonly finishEl = document.getElementById('finish')!;
  private readonly menuBest = document.getElementById('menu-best')!;

  private readonly setSens = document.getElementById('set-sens') as HTMLInputElement;
  private readonly setMotion = document.getElementById('set-motion') as HTMLInputElement;
  private readonly pauseSens = document.getElementById('pause-sens') as HTMLInputElement;
  private readonly pauseMotion = document.getElementById('pause-motion') as HTMLInputElement;

  constructor(
    private readonly state: GameState,
    private readonly cb: MenuCallbacks
  ) {
    document.getElementById('btn-start')!.addEventListener('click', () => cb.onStart());
    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.menuMain.classList.add('hidden');
      this.menuControls.classList.remove('hidden');
    });
    document.getElementById('btn-controls-back')!.addEventListener('click', () => {
      this.menuControls.classList.add('hidden');
      this.menuMain.classList.remove('hidden');
    });
    document.getElementById('btn-resume')!.addEventListener('click', () => cb.onResume());
    document.getElementById('btn-restart')!.addEventListener('click', () => cb.onRestart());
    document.getElementById('btn-quit')!.addEventListener('click', () => cb.onQuitToMenu());
    document.getElementById('btn-again')!.addEventListener('click', () => cb.onRestart());
    document.getElementById('btn-finish-menu')!.addEventListener('click', () => cb.onQuitToMenu());

    const syncSettings = (): void => {
      this.state.settings.mouseSensitivity = parseFloat(this.setSens.value);
      this.state.settings.reducedCameraMotion = this.setMotion.checked;
      this.pauseSens.value = this.setSens.value;
      this.pauseMotion.checked = this.setMotion.checked;
      this.state.saveSettings();
    };
    const syncSettingsPause = (): void => {
      this.state.settings.mouseSensitivity = parseFloat(this.pauseSens.value);
      this.state.settings.reducedCameraMotion = this.pauseMotion.checked;
      this.setSens.value = this.pauseSens.value;
      this.setMotion.checked = this.pauseMotion.checked;
      this.state.saveSettings();
    };
    this.setSens.addEventListener('input', syncSettings);
    this.setMotion.addEventListener('change', syncSettings);
    this.pauseSens.addEventListener('input', syncSettingsPause);
    this.pauseMotion.addEventListener('change', syncSettingsPause);

    this.syncInputs();
    this.updateBestLabel();
  }

  private syncInputs(): void {
    this.setSens.value = String(this.state.settings.mouseSensitivity);
    this.setMotion.checked = this.state.settings.reducedCameraMotion;
    this.pauseSens.value = this.setSens.value;
    this.pauseMotion.checked = this.setMotion.checked;
  }

  private updateBestLabel(): void {
    this.menuBest.textContent =
      this.state.bestTime !== null ? `BEST RUN  ${formatTime(this.state.bestTime)}` : 'NO COMPLETED RUN YET';
  }

  showMenu(): void {
    this.syncInputs();
    this.updateBestLabel();
    this.menuControls.classList.add('hidden');
    this.menuMain.classList.remove('hidden');
    this.menuEl.classList.remove('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.add('hidden');
  }

  hideAll(): void {
    this.menuEl.classList.add('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.add('hidden');
  }

  showPause(): void {
    this.syncInputs();
    this.pauseEl.classList.remove('hidden');
  }

  hidePause(): void {
    this.pauseEl.classList.add('hidden');
  }

  showFinish(time: number, best: number | null, isNewBest: boolean): void {
    document.getElementById('finish-time')!.textContent = formatTime(time);
    document.getElementById('finish-best')!.textContent = best !== null ? formatTime(best) : '—';
    document.getElementById('finish-newbest')!.classList.toggle('hidden', !isNewBest);
    this.finishEl.classList.remove('hidden');
  }
}
