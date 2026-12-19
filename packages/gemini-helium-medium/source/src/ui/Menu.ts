import { formatTime, GameSettings } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnToMenu: () => void;
  onSettingsChange: (patch: Partial<GameSettings>) => void;
}

export class Menu {
  private readonly mainEl = document.getElementById('menu-main')!;
  private readonly controlsEl = document.getElementById('menu-controls')!;
  private readonly pauseEl = document.getElementById('menu-pause')!;
  private readonly finishEl = document.getElementById('menu-finish')!;

  private readonly bestTimeMain = document.getElementById('menu-best-time')!;
  private readonly finishTimeEl = document.getElementById('finish-time')!;
  private readonly finishBestEl = document.getElementById('finish-best')!;
  private readonly finishRecordEl = document.getElementById('finish-new-record')!;

  private readonly sensMain = document.getElementById('opt-sens-main') as HTMLInputElement;
  private readonly sensMainVal = document.getElementById('opt-sens-main-val')!;
  private readonly motionMain = document.getElementById('opt-motion-main') as HTMLInputElement;

  private readonly sensPause = document.getElementById('opt-sens-pause') as HTMLInputElement;
  private readonly sensPauseVal = document.getElementById('opt-sens-pause-val')!;
  private readonly motionPause = document.getElementById('opt-motion-pause') as HTMLInputElement;

  constructor(callbacks: MenuCallbacks, initialSettings: GameSettings) {
    this.syncSettings(initialSettings);

    document.getElementById('btn-start')!.addEventListener('click', () => callbacks.onStart());
    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.mainEl.classList.add('hidden');
      this.controlsEl.classList.remove('hidden');
    });
    document.getElementById('btn-controls-back')!.addEventListener('click', () => {
      this.controlsEl.classList.add('hidden');
      this.mainEl.classList.remove('hidden');
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => callbacks.onResume());
    document.getElementById('btn-restart-cp')!.addEventListener('click', () => callbacks.onRestartCheckpoint());
    document.getElementById('btn-restart-all')!.addEventListener('click', () => callbacks.onRestartLevel());
    document.getElementById('btn-quit-menu')!.addEventListener('click', () => callbacks.onReturnToMenu());

    document.getElementById('btn-finish-restart')!.addEventListener('click', () => callbacks.onStart());
    document.getElementById('btn-finish-menu')!.addEventListener('click', () => callbacks.onReturnToMenu());

    const bindSens = (input: HTMLInputElement) => {
      input.addEventListener('input', () => {
        const val = parseFloat(input.value);
        this.sensMain.value = String(val);
        this.sensPause.value = String(val);
        this.sensMainVal.textContent = val.toFixed(2);
        this.sensPauseVal.textContent = val.toFixed(2);
        callbacks.onSettingsChange({ mouseSensitivity: val });
      });
    };
    bindSens(this.sensMain);
    bindSens(this.sensPause);

    const bindMotion = (input: HTMLInputElement) => {
      input.addEventListener('change', () => {
        const val = input.checked;
        this.motionMain.checked = val;
        this.motionPause.checked = val;
        callbacks.onSettingsChange({ reduceMotion: val });
      });
    };
    bindMotion(this.motionMain);
    bindMotion(this.motionPause);
  }

  syncSettings(settings: GameSettings): void {
    this.sensMain.value = String(settings.mouseSensitivity);
    this.sensPause.value = String(settings.mouseSensitivity);
    this.sensMainVal.textContent = settings.mouseSensitivity.toFixed(2);
    this.sensPauseVal.textContent = settings.mouseSensitivity.toFixed(2);
    this.motionMain.checked = settings.reduceMotion;
    this.motionPause.checked = settings.reduceMotion;
  }

  showMain(bestTimeSec: number | null): void {
    this.hideAll();
    this.bestTimeMain.textContent =
      bestTimeSec !== null ? `PERSONAL BEST  //  ${formatTime(bestTimeSec)}` : 'NO RECORD YET — SET YOUR FIRST RUN';
    this.mainEl.classList.remove('hidden');
  }

  showPause(): void {
    this.hideAll();
    this.pauseEl.classList.remove('hidden');
  }

  showFinish(runTimeSec: number, bestTimeSec: number | null, isRecord: boolean): void {
    this.hideAll();
    this.finishTimeEl.textContent = formatTime(runTimeSec);
    this.finishBestEl.textContent = bestTimeSec !== null ? formatTime(bestTimeSec) : formatTime(runTimeSec);
    this.finishRecordEl.classList.toggle('hidden', !isRecord);
    this.finishEl.classList.remove('hidden');
  }

  hideAll(): void {
    this.mainEl.classList.add('hidden');
    this.controlsEl.classList.add('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.add('hidden');
  }
}
