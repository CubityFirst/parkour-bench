import { GameState, Settings } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onSettingsChange: () => void;
}

export class Menu {
  private readonly menuScreen = document.getElementById('menu-screen') as HTMLElement;
  private readonly controlsScreen = document.getElementById('controls-screen') as HTMLElement;
  private readonly pauseScreen = document.getElementById('pause-screen') as HTMLElement;
  private readonly finishScreen = document.getElementById('finish-screen') as HTMLElement;
  private readonly loadingScreen = document.getElementById('loading-screen') as HTMLElement;

  private readonly sensitivitySlider = document.getElementById('sensitivity-slider') as HTMLInputElement;
  private readonly sensitivitySliderPause = document.getElementById('sensitivity-slider-pause') as HTMLInputElement;
  private readonly reducedMotionToggle = document.getElementById('reduced-motion-toggle') as HTMLInputElement;
  private readonly reducedMotionTogglePause = document.getElementById('reduced-motion-toggle-pause') as HTMLInputElement;

  private readonly finishTimeValue = document.getElementById('finish-time-value') as HTMLElement;
  private readonly finishBestValue = document.getElementById('finish-best-value') as HTMLElement;

  constructor(private settings: Settings, private callbacks: MenuCallbacks) {
    this.sensitivitySlider.value = String(settings.mouseSensitivity);
    this.sensitivitySliderPause.value = String(settings.mouseSensitivity);
    this.reducedMotionToggle.checked = settings.reducedCameraMotion;
    this.reducedMotionTogglePause.checked = settings.reducedCameraMotion;

    document.getElementById('btn-start')!.addEventListener('click', () => callbacks.onStart());
    document.getElementById('btn-controls')!.addEventListener('click', () => this.showControls());
    document.getElementById('btn-controls-back')!.addEventListener('click', () => this.hideControls());
    document.getElementById('btn-resume')!.addEventListener('click', () => callbacks.onResume());
    document.getElementById('btn-restart-pause')!.addEventListener('click', () => callbacks.onRestart());
    document.getElementById('btn-quit')!.addEventListener('click', () => callbacks.onQuit());
    document.getElementById('btn-restart-finish')!.addEventListener('click', () => callbacks.onRestart());

    this.sensitivitySlider.addEventListener('input', () => this.applySensitivity(parseFloat(this.sensitivitySlider.value)));
    this.sensitivitySliderPause.addEventListener('input', () => this.applySensitivity(parseFloat(this.sensitivitySliderPause.value)));
    this.reducedMotionToggle.addEventListener('change', () => this.applyReducedMotion(this.reducedMotionToggle.checked));
    this.reducedMotionTogglePause.addEventListener('change', () => this.applyReducedMotion(this.reducedMotionTogglePause.checked));
  }

  private applySensitivity(value: number): void {
    this.settings.mouseSensitivity = value;
    this.sensitivitySlider.value = String(value);
    this.sensitivitySliderPause.value = String(value);
    this.callbacks.onSettingsChange();
  }

  private applyReducedMotion(value: boolean): void {
    this.settings.reducedCameraMotion = value;
    this.reducedMotionToggle.checked = value;
    this.reducedMotionTogglePause.checked = value;
    this.callbacks.onSettingsChange();
  }

  hideLoading(): void {
    this.loadingScreen.classList.add('hidden');
  }

  showMenu(): void {
    this.menuScreen.classList.remove('hidden');
    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }

  hideMenu(): void {
    this.menuScreen.classList.add('hidden');
  }

  private showControls(): void {
    this.menuScreen.classList.add('hidden');
    this.controlsScreen.classList.remove('hidden');
  }

  private hideControls(): void {
    this.controlsScreen.classList.add('hidden');
    this.menuScreen.classList.remove('hidden');
  }

  showPause(): void {
    this.pauseScreen.classList.remove('hidden');
  }

  hidePause(): void {
    this.pauseScreen.classList.add('hidden');
  }

  showFinish(time: number, best: number | null): void {
    this.finishTimeValue.textContent = GameState.formatTime(time);
    this.finishBestValue.textContent = best !== null ? GameState.formatTime(best) : '--:--.-';
    this.finishScreen.classList.remove('hidden');
  }

  hideFinish(): void {
    this.finishScreen.classList.add('hidden');
  }
}
