import { formatRunTime, GamePhase, GameSettings } from '../game/GameState';

export interface MenuCallbacks {
  onStartRun: () => void;
  onResumeRun: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnToMenu: () => void;
  onSettingsChanged: (settings: GameSettings) => void;
}

export class Menu {
  private readonly mainMenuEl: HTMLElement;
  private readonly controlsModalEl: HTMLElement;
  private readonly pauseMenuEl: HTMLElement;
  private readonly finishScreenEl: HTMLElement;

  private readonly mainSensInput: HTMLInputElement;
  private readonly mainSensVal: HTMLElement;
  private readonly mainReducedInput: HTMLInputElement;
  private readonly mainAudioInput: HTMLInputElement;
  private readonly menuBestStrip: HTMLElement;
  private readonly menuBestVal: HTMLElement;

  private readonly pauseSensInput: HTMLInputElement;
  private readonly pauseSensVal: HTMLElement;
  private readonly pauseReducedInput: HTMLInputElement;

  private readonly finishTimeEl: HTMLElement;
  private readonly finishBestEl: HTMLElement;
  private readonly finishNewRecordEl: HTMLElement;

  private controlsReturnPhase: GamePhase = 'menu';
  private settings: GameSettings;

  constructor(initialSettings: GameSettings, callbacks: MenuCallbacks) {
    this.settings = { ...initialSettings };

    this.mainMenuEl = document.getElementById('main-menu')!;
    this.controlsModalEl = document.getElementById('controls-modal')!;
    this.pauseMenuEl = document.getElementById('pause-menu')!;
    this.finishScreenEl = document.getElementById('finish-screen')!;

    this.mainSensInput = document.getElementById('setting-sensitivity') as HTMLInputElement;
    this.mainSensVal = document.getElementById('setting-sensitivity-val')!;
    this.mainReducedInput = document.getElementById('setting-reduced-motion') as HTMLInputElement;
    this.mainAudioInput = document.getElementById('setting-mute') as HTMLInputElement;
    this.menuBestStrip = document.getElementById('menu-best-time')!;
    this.menuBestVal = document.getElementById('menu-best-time-val')!;

    this.pauseSensInput = document.getElementById('pause-sensitivity') as HTMLInputElement;
    this.pauseSensVal = document.getElementById('pause-sensitivity-val')!;
    this.pauseReducedInput = document.getElementById('pause-reduced-motion') as HTMLInputElement;

    this.finishTimeEl = document.getElementById('finish-time')!;
    this.finishBestEl = document.getElementById('finish-best')!;
    this.finishNewRecordEl = document.getElementById('finish-new-record')!;

    this.syncSettingsUI();

    // Button listeners
    document.getElementById('btn-start')!.addEventListener('click', () => callbacks.onStartRun());
    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.controlsReturnPhase = 'menu';
      this.showControls();
    });
    document.getElementById('btn-pause-controls')!.addEventListener('click', () => {
      this.controlsReturnPhase = 'paused';
      this.showControls();
    });
    const closeControls = (): void => {
      this.controlsModalEl.classList.add('hidden');
      this.showPhase(this.controlsReturnPhase);
    };
    document.getElementById('btn-close-controls')!.addEventListener('click', closeControls);
    document.getElementById('btn-controls-back')!.addEventListener('click', closeControls);

    document.getElementById('btn-resume')!.addEventListener('click', () => callbacks.onResumeRun());
    document.getElementById('btn-respawn-cp')!.addEventListener('click', () => callbacks.onRestartCheckpoint());
    document.getElementById('btn-restart-full')!.addEventListener('click', () => callbacks.onRestartLevel());
    document.getElementById('btn-quit-menu')!.addEventListener('click', () => callbacks.onReturnToMenu());

    document.getElementById('btn-finish-restart')!.addEventListener('click', () => callbacks.onRestartLevel());
    document.getElementById('btn-finish-menu')!.addEventListener('click', () => callbacks.onReturnToMenu());

    // Settings listeners (kept synced between Main Menu and Pause Menu)
    const updateSens = (val: string): void => {
      this.settings.sensitivity = Number(val);
      this.syncSettingsUI();
      callbacks.onSettingsChanged({ ...this.settings });
    };
    this.mainSensInput.addEventListener('input', () => updateSens(this.mainSensInput.value));
    this.pauseSensInput.addEventListener('input', () => updateSens(this.pauseSensInput.value));

    const updateReduced = (checked: boolean): void => {
      this.settings.reducedMotion = checked;
      this.syncSettingsUI();
      callbacks.onSettingsChanged({ ...this.settings });
    };
    this.mainReducedInput.addEventListener('change', () => updateReduced(this.mainReducedInput.checked));
    this.pauseReducedInput.addEventListener('change', () => updateReduced(this.pauseReducedInput.checked));

    this.mainAudioInput.addEventListener('change', () => {
      this.settings.audioEnabled = this.mainAudioInput.checked;
      callbacks.onSettingsChanged({ ...this.settings });
    });
  }

  private syncSettingsUI(): void {
    const sensStr = String(this.settings.sensitivity);
    const label = `${this.settings.sensitivity.toFixed(2).replace(/\.00$/, '.0')}x`;
    this.mainSensInput.value = sensStr;
    this.pauseSensInput.value = sensStr;
    this.mainSensVal.textContent = label;
    this.pauseSensVal.textContent = label;
    this.mainReducedInput.checked = this.settings.reducedMotion;
    this.pauseReducedInput.checked = this.settings.reducedMotion;
    this.mainAudioInput.checked = this.settings.audioEnabled;
  }

  public updateBestTime(bestSeconds: number | null): void {
    if (bestSeconds !== null) {
      this.menuBestVal.textContent = formatRunTime(bestSeconds);
      this.menuBestStrip.classList.remove('hidden');
    } else {
      this.menuBestStrip.classList.add('hidden');
    }
  }

  public showPhase(phase: GamePhase): void {
    this.controlsModalEl.classList.add('hidden');
    this.mainMenuEl.classList.toggle('hidden', phase !== 'menu');
    this.pauseMenuEl.classList.toggle('hidden', phase !== 'paused');
    this.finishScreenEl.classList.toggle('hidden', phase !== 'finished');
  }

  public showControls(): void {
    this.mainMenuEl.classList.add('hidden');
    this.pauseMenuEl.classList.add('hidden');
    this.finishScreenEl.classList.add('hidden');
    this.controlsModalEl.classList.remove('hidden');
  }

  public showFinish(completionSeconds: number, bestSeconds: number, isNewRecord: boolean): void {
    this.finishTimeEl.textContent = formatRunTime(completionSeconds);
    this.finishBestEl.textContent = formatRunTime(bestSeconds);
    this.finishNewRecordEl.classList.toggle('hidden', !isNewRecord);
    this.showPhase('finished');
  }
}
