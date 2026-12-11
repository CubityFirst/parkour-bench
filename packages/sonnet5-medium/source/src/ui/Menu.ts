export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onQuitToMenu: () => void;
  onRestartRun: () => void;
  onSensitivityChange: (value: number) => void;
  onReduceMotionChange: (value: boolean) => void;
}

export class Menu {
  private menuScreen = document.getElementById('menu-screen')!;
  private controlsScreen = document.getElementById('controls-screen')!;
  private pauseScreen = document.getElementById('pause-screen')!;
  private finishScreen = document.getElementById('finish-screen')!;
  private finishTimeEl = document.getElementById('finish-time')!;
  private finishBestEl = document.getElementById('finish-best')!;

  constructor(callbacks: MenuCallbacks) {
    document.getElementById('btn-start')!.addEventListener('click', callbacks.onStart);
    document.getElementById('btn-controls')!.addEventListener('click', () => this.showControls());
    document.getElementById('btn-controls-back')!.addEventListener('click', () => this.showMenu());
    document.getElementById('btn-resume')!.addEventListener('click', callbacks.onResume);
    document.getElementById('btn-restart-checkpoint')!.addEventListener('click', callbacks.onRestartCheckpoint);
    document.getElementById('btn-quit')!.addEventListener('click', callbacks.onQuitToMenu);
    document.getElementById('btn-restart')!.addEventListener('click', callbacks.onRestartRun);
    document.getElementById('btn-finish-menu')!.addEventListener('click', callbacks.onQuitToMenu);

    const sensitivity = document.getElementById('sensitivity') as HTMLInputElement;
    sensitivity.addEventListener('input', () => callbacks.onSensitivityChange(parseFloat(sensitivity.value)));

    const reduceMotion = document.getElementById('reduce-motion') as HTMLInputElement;
    reduceMotion.addEventListener('change', () => callbacks.onReduceMotionChange(reduceMotion.checked));
  }

  private hideAll() {
    this.menuScreen.classList.add('hidden');
    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }

  showMenu() {
    this.hideAll();
    this.menuScreen.classList.remove('hidden');
  }

  showControls() {
    this.hideAll();
    this.controlsScreen.classList.remove('hidden');
  }

  showPause() {
    this.hideAll();
    this.pauseScreen.classList.remove('hidden');
  }

  showFinish(timeText: string, bestText: string) {
    this.hideAll();
    this.finishTimeEl.textContent = timeText;
    this.finishBestEl.textContent = bestText;
    this.finishScreen.classList.remove('hidden');
  }

  hideAllScreens() {
    this.hideAll();
  }
}
