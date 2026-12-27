import { formatTime, GameSettings, RunStats } from '../game/GameState';

export interface MenuCallbacks {
  onStartRun: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartFull: () => void;
  onReturnMainMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

export class MenuManager {
  private mainMenu = document.getElementById('main-menu')!;
  private controlsModal = document.getElementById('controls-modal')!;
  private pauseMenu = document.getElementById('pause-menu')!;
  private finishScreen = document.getElementById('finish-screen')!;

  private menuBestValue = document.getElementById('menu-best-value')!;
  private finishBadge = document.getElementById('finish-badge')!;
  private finishTime = document.getElementById('finish-time')!;
  private finishBest = document.getElementById('finish-best')!;
  private finishMeta = document.getElementById('finish-meta')!;

  private sensSlider = document.getElementById('sens-slider') as HTMLInputElement;
  private sensValue = document.getElementById('sens-value')!;
  private motionToggle = document.getElementById('motion-toggle') as HTMLInputElement;
  private muteToggle = document.getElementById('mute-toggle') as HTMLInputElement;

  private pauseSensSlider = document.getElementById('pause-sens-slider') as HTMLInputElement;
  private pauseSensValue = document.getElementById('pause-sens-value')!;
  private pauseMotionToggle = document.getElementById('pause-motion-toggle') as HTMLInputElement;
  private pauseMuteToggle = document.getElementById('pause-mute-toggle') as HTMLInputElement;

  private controlsReturnTarget: 'menu' | 'pause' = 'menu';
  private settings: GameSettings;
  private callbacks: MenuCallbacks;

  constructor(initialSettings: GameSettings, callbacks: MenuCallbacks) {
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.syncSettingsUI();
    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.callbacks.onStartRun();
    });

    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.controlsReturnTarget = 'menu';
      this.mainMenu.classList.add('hidden');
      this.controlsModal.classList.remove('hidden');
    });

    document.getElementById('btn-pause-controls')!.addEventListener('click', () => {
      this.controlsReturnTarget = 'pause';
      this.pauseMenu.classList.add('hidden');
      this.controlsModal.classList.remove('hidden');
    });

    document.getElementById('btn-controls-close')!.addEventListener('click', () => {
      this.controlsModal.classList.add('hidden');
      if (this.controlsReturnTarget === 'pause') {
        this.pauseMenu.classList.remove('hidden');
      } else {
        this.mainMenu.classList.remove('hidden');
      }
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => {
      this.callbacks.onResume();
    });

    document.getElementById('btn-restart-cp')!.addEventListener('click', () => {
      this.callbacks.onRestartCheckpoint();
    });

    document.getElementById('btn-restart-full')!.addEventListener('click', () => {
      this.callbacks.onRestartFull();
    });

    document.getElementById('btn-main-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnMainMenu();
    });

    document.getElementById('btn-finish-restart')!.addEventListener('click', () => {
      this.callbacks.onRestartFull();
    });

    document.getElementById('btn-finish-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnMainMenu();
    });

    const onSensChange = (val: string) => {
      this.settings.mouseSensitivity = Number(val);
      this.syncSettingsUI();
      this.callbacks.onSettingsChange({ ...this.settings });
    };

    this.sensSlider.addEventListener('input', () => onSensChange(this.sensSlider.value));
    this.pauseSensSlider.addEventListener('input', () => onSensChange(this.pauseSensSlider.value));

    const onMotionChange = (checked: boolean) => {
      this.settings.reduceMotion = checked;
      this.syncSettingsUI();
      this.callbacks.onSettingsChange({ ...this.settings });
    };

    this.motionToggle.addEventListener('change', () => onMotionChange(this.motionToggle.checked));
    this.pauseMotionToggle.addEventListener('change', () =>
      onMotionChange(this.pauseMotionToggle.checked),
    );

    const onAudioChange = (checked: boolean) => {
      this.settings.audioEnabled = checked;
      this.syncSettingsUI();
      this.callbacks.onSettingsChange({ ...this.settings });
    };

    this.muteToggle.addEventListener('change', () => onAudioChange(this.muteToggle.checked));
    this.pauseMuteToggle.addEventListener('change', () => onAudioChange(this.pauseMuteToggle.checked));
  }

  private syncSettingsUI(): void {
    const sensText = `${this.settings.mouseSensitivity.toFixed(2)}×`;
    this.sensSlider.value = String(this.settings.mouseSensitivity);
    this.pauseSensSlider.value = String(this.settings.mouseSensitivity);
    this.sensValue.textContent = sensText;
    this.pauseSensValue.textContent = sensText;

    this.motionToggle.checked = this.settings.reduceMotion;
    this.pauseMotionToggle.checked = this.settings.reduceMotion;

    this.muteToggle.checked = this.settings.audioEnabled;
    this.pauseMuteToggle.checked = this.settings.audioEnabled;
  }

  public setBestTime(best: number | null): void {
    this.menuBestValue.textContent = best !== null ? formatTime(best) : '--:--.--';
  }

  public showMainMenu(): void {
    this.hideAll();
    this.mainMenu.classList.remove('hidden');
  }

  public showPauseMenu(): void {
    this.hideAll();
    this.pauseMenu.classList.remove('hidden');
  }

  public showFinishScreen(stats: RunStats): void {
    this.hideAll();
    this.finishBadge.textContent = stats.isNewBest ? 'NEW PERSONAL RECORD' : 'COURSE CLEARED';
    this.finishBadge.classList.toggle('is-record', stats.isNewBest);
    this.finishTime.textContent = formatTime(stats.elapsedTime);
    this.finishBest.textContent =
      stats.bestTime !== null ? formatTime(stats.bestTime) : formatTime(stats.elapsedTime);
    this.finishMeta.textContent = `Peak Speed ${stats.peakSpeed.toFixed(1)} m/s  ·  Respawns ${stats.respawns}`;
    this.finishScreen.classList.remove('hidden');
  }

  public hideAll(): void {
    this.mainMenu.classList.add('hidden');
    this.controlsModal.classList.add('hidden');
    this.pauseMenu.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }
}
