import { GameMode, GameSettings, formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStartGame: () => void;
  onResumeGame: () => void;
  onRespawnCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnMainMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

export class Menu {
  private readonly mainMenu: HTMLElement;
  private readonly controlsModal: HTMLElement;
  private readonly pauseMenu: HTMLElement;
  private readonly finishMenu: HTMLElement;

  private readonly optSensitivity: HTMLInputElement;
  private readonly optSensitivityVal: HTMLElement;
  private readonly optMotion: HTMLInputElement;
  private readonly optAudio: HTMLInputElement;

  private readonly pauseSensitivity: HTMLInputElement;
  private readonly pauseSensitivityVal: HTMLElement;
  private readonly pauseMotion: HTMLInputElement;

  private readonly menuBestPill: HTMLElement;
  private readonly menuBestVal: HTMLElement;
  private readonly finishTimeEl: HTMLElement;
  private readonly finishBestEl: HTMLElement;
  private readonly finishRecordBadge: HTMLElement;

  private settings: GameSettings;
  private readonly callbacks: MenuCallbacks;

  constructor(initialSettings: GameSettings, bestTime: number | null, callbacks: MenuCallbacks) {
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;

    this.mainMenu = document.getElementById('main-menu')!;
    this.controlsModal = document.getElementById('controls-modal')!;
    this.pauseMenu = document.getElementById('pause-menu')!;
    this.finishMenu = document.getElementById('finish-menu')!;

    this.optSensitivity = document.getElementById('opt-sensitivity') as HTMLInputElement;
    this.optSensitivityVal = document.getElementById('opt-sensitivity-val')!;
    this.optMotion = document.getElementById('opt-motion') as HTMLInputElement;
    this.optAudio = document.getElementById('opt-audio') as HTMLInputElement;

    this.pauseSensitivity = document.getElementById('pause-sensitivity') as HTMLInputElement;
    this.pauseSensitivityVal = document.getElementById('pause-sensitivity-val')!;
    this.pauseMotion = document.getElementById('pause-motion') as HTMLInputElement;

    this.menuBestPill = document.getElementById('menu-best-time')!;
    this.menuBestVal = document.getElementById('menu-best-time-val')!;
    this.finishTimeEl = document.getElementById('finish-time')!;
    this.finishBestEl = document.getElementById('finish-best')!;
    this.finishRecordBadge = document.getElementById('finish-new-record')!;

    this.syncSettingsUI();
    this.updateBestTime(bestTime);
    this.bindEvents();
  }

  public setMode(mode: GameMode): void {
    this.mainMenu.classList.toggle('hidden', mode !== 'menu');
    this.controlsModal.classList.add('hidden');
    this.pauseMenu.classList.toggle('hidden', mode !== 'paused');
    this.finishMenu.classList.toggle('hidden', mode !== 'finished');
  }

  public updateBestTime(bestTime: number | null): void {
    if (bestTime !== null) {
      this.menuBestVal.textContent = formatTime(bestTime);
      this.menuBestPill.classList.remove('hidden');
    } else {
      this.menuBestPill.classList.add('hidden');
    }
  }

  public showFinish(completionTime: number, bestTime: number, isNewRecord: boolean): void {
    this.finishTimeEl.textContent = formatTime(completionTime);
    this.finishBestEl.textContent = formatTime(bestTime);
    this.finishRecordBadge.classList.toggle('hidden', !isNewRecord);
    this.updateBestTime(bestTime);
    this.setMode('finished');
  }

  private syncSettingsUI(): void {
    const sensStr = this.settings.sensitivity.toFixed(2);
    this.optSensitivity.value = String(this.settings.sensitivity);
    this.optSensitivityVal.textContent = sensStr;
    this.pauseSensitivity.value = String(this.settings.sensitivity);
    this.pauseSensitivityVal.textContent = sensStr;

    this.optMotion.checked = this.settings.reducedMotion;
    this.pauseMotion.checked = this.settings.reducedMotion;
    this.optAudio.checked = this.settings.audioEnabled;
  }

  private emitSettings(): void {
    this.syncSettingsUI();
    this.callbacks.onSettingsChange({ ...this.settings });
  }

  private bindEvents(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.callbacks.onStartGame();
    });

    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.mainMenu.classList.add('hidden');
      this.controlsModal.classList.remove('hidden');
    });

    document.getElementById('btn-controls-close')!.addEventListener('click', () => {
      this.controlsModal.classList.add('hidden');
      this.mainMenu.classList.remove('hidden');
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => {
      this.callbacks.onResumeGame();
    });

    document.getElementById('btn-respawn')!.addEventListener('click', () => {
      this.callbacks.onRespawnCheckpoint();
    });

    document.getElementById('btn-restart-pause')!.addEventListener('click', () => {
      this.callbacks.onRestartLevel();
    });

    document.getElementById('btn-main-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnMainMenu();
    });

    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      this.callbacks.onRestartLevel();
    });

    document.getElementById('btn-finish-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnMainMenu();
    });

    const onSens = (val: string): void => {
      this.settings.sensitivity = Number(val);
      this.emitSettings();
    };
    this.optSensitivity.addEventListener('input', () => onSens(this.optSensitivity.value));
    this.pauseSensitivity.addEventListener('input', () => onSens(this.pauseSensitivity.value));

    const onMotion = (checked: boolean): void => {
      this.settings.reducedMotion = checked;
      this.emitSettings();
    };
    this.optMotion.addEventListener('change', () => onMotion(this.optMotion.checked));
    this.pauseMotion.addEventListener('change', () => onMotion(this.pauseMotion.checked));

    this.optAudio.addEventListener('change', () => {
      this.settings.audioEnabled = this.optAudio.checked;
      this.emitSettings();
    });
  }
}
