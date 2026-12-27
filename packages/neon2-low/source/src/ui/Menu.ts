import { GameState } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnToMenu: () => void;
  onSettingsChanged: () => void;
}

export class MenuUI {
  private readonly mainMenu = document.getElementById('main-menu')!;
  private readonly controlsModal = document.getElementById('controls-modal')!;
  private readonly pauseMenu = document.getElementById('pause-menu')!;
  private readonly finishScreen = document.getElementById('finish-screen')!;

  private readonly bestTimeMenu = document.getElementById('best-time-menu')!;
  private readonly bestTimeMenuVal = document.getElementById('best-time-menu-val')!;
  private readonly finishTimeEl = document.getElementById('finish-time')!;
  private readonly finishBestEl = document.getElementById('finish-best-time')!;
  private readonly newRecordBadge = document.getElementById('new-record-badge')!;

  private readonly sensSlider = document.getElementById('sensitivity-slider') as HTMLInputElement;
  private readonly sensVal = document.getElementById('sensitivity-value')!;
  private readonly motionToggle = document.getElementById('reduced-motion-toggle') as HTMLInputElement;

  private readonly pauseSensSlider = document.getElementById('pause-sensitivity-slider') as HTMLInputElement;
  private readonly pauseSensVal = document.getElementById('pause-sensitivity-value')!;
  private readonly pauseMotionToggle = document.getElementById('pause-reduced-motion-toggle') as HTMLInputElement;

  private controlsReturnTarget: 'main' | 'pause' = 'main';

  constructor(private readonly state: GameState, private readonly callbacks: MenuCallbacks) {
    this.syncSettingsUI();
    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => this.callbacks.onStart());
    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.controlsReturnTarget = 'main';
      this.mainMenu.classList.add('hidden');
      this.controlsModal.classList.remove('hidden');
    });
    document.getElementById('btn-pause-controls')!.addEventListener('click', () => {
      this.controlsReturnTarget = 'pause';
      this.pauseMenu.classList.add('hidden');
      this.controlsModal.classList.remove('hidden');
    });
    document.getElementById('btn-controls-back')!.addEventListener('click', () => {
      this.controlsModal.classList.add('hidden');
      if (this.controlsReturnTarget === 'pause') {
        this.pauseMenu.classList.remove('hidden');
      } else {
        this.mainMenu.classList.remove('hidden');
      }
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => this.callbacks.onResume());
    document
      .getElementById('btn-restart-checkpoint')!
      .addEventListener('click', () => this.callbacks.onRestartCheckpoint());
    document
      .getElementById('btn-restart-level')!
      .addEventListener('click', () => this.callbacks.onRestartLevel());
    document
      .getElementById('btn-finish-restart')!
      .addEventListener('click', () => this.callbacks.onRestartLevel());
    document
      .getElementById('btn-finish-menu')!
      .addEventListener('click', () => this.callbacks.onReturnToMenu());

    const onSensInput = (val: string): void => {
      this.state.settings.sensitivity = Number(val);
      this.state.saveSettings();
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged();
    };
    this.sensSlider.addEventListener('input', () => onSensInput(this.sensSlider.value));
    this.pauseSensSlider.addEventListener('input', () => onSensInput(this.pauseSensSlider.value));

    const onMotionChange = (checked: boolean): void => {
      this.state.settings.reducedMotion = checked;
      this.state.saveSettings();
      this.syncSettingsUI();
      this.callbacks.onSettingsChanged();
    };
    this.motionToggle.addEventListener('change', () => onMotionChange(this.motionToggle.checked));
    this.pauseMotionToggle.addEventListener('change', () =>
      onMotionChange(this.pauseMotionToggle.checked)
    );
  }

  private syncSettingsUI(): void {
    const s = this.state.settings.sensitivity.toFixed(2);
    this.sensSlider.value = s;
    this.sensVal.textContent = s;
    this.pauseSensSlider.value = s;
    this.pauseSensVal.textContent = s;

    this.motionToggle.checked = this.state.settings.reducedMotion;
    this.pauseMotionToggle.checked = this.state.settings.reducedMotion;

    if (this.state.bestTimeMs !== null) {
      this.bestTimeMenu.classList.remove('hidden');
      this.bestTimeMenuVal.textContent = GameState.formatTime(this.state.bestTimeMs);
    }
  }

  public showMainMenu(): void {
    this.hideAll();
    this.syncSettingsUI();
    this.mainMenu.classList.remove('hidden');
  }

  public showPauseMenu(): void {
    this.hideAll();
    this.syncSettingsUI();
    this.pauseMenu.classList.remove('hidden');
  }

  public showFinishScreen(timeMs: number, bestMs: number, isNewRecord: boolean): void {
    this.hideAll();
    this.finishTimeEl.textContent = GameState.formatTime(timeMs);
    this.finishBestEl.textContent = GameState.formatTime(bestMs);
    this.newRecordBadge.classList.toggle('hidden', !isNewRecord);
    this.finishScreen.classList.remove('hidden');
  }

  public hideAll(): void {
    this.mainMenu.classList.add('hidden');
    this.controlsModal.classList.add('hidden');
    this.pauseMenu.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }
}
