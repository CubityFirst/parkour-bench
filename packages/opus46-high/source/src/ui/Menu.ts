export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onSensitivityChange: (value: number) => void;
  onMotionChange: (level: string) => void;
}

export class Menu {
  private menuScreen: HTMLElement;
  private controlsScreen: HTMLElement;
  private pauseScreen: HTMLElement;
  private finishScreen: HTMLElement;
  private finishTime: HTMLElement;
  private bestTimeEl: HTMLElement;

  constructor() {
    this.menuScreen = document.getElementById('menu-screen')!;
    this.controlsScreen = document.getElementById('controls-screen')!;
    this.pauseScreen = document.getElementById('pause-screen')!;
    this.finishScreen = document.getElementById('finish-screen')!;
    this.finishTime = document.getElementById('finish-time')!;
    this.bestTimeEl = document.getElementById('best-time')!;
  }

  bind(cb: MenuCallbacks): void {
    document.getElementById('btn-start')!.addEventListener('click', cb.onStart);
    document.getElementById('btn-controls')!.addEventListener('click', () => {
      this.menuScreen.classList.add('hidden');
      this.controlsScreen.classList.remove('hidden');
    });
    document.getElementById('btn-back')!.addEventListener('click', () => {
      this.controlsScreen.classList.add('hidden');
      this.menuScreen.classList.remove('hidden');
    });
    document.getElementById('btn-resume')!.addEventListener('click', cb.onResume);
    document.getElementById('btn-restart')!.addEventListener('click', cb.onRestart);
    document.getElementById('btn-quit')!.addEventListener('click', cb.onQuit);
    document.getElementById('btn-finish-restart')!.addEventListener('click', cb.onRestart);
    document.getElementById('btn-finish-menu')!.addEventListener('click', cb.onQuit);

    const sensSlider = document.getElementById('sensitivity') as HTMLInputElement;
    sensSlider.addEventListener('input', () => cb.onSensitivityChange(parseFloat(sensSlider.value)));

    const motionSelect = document.getElementById('camera-motion') as HTMLSelectElement;
    motionSelect.addEventListener('change', () => cb.onMotionChange(motionSelect.value));
  }

  showMenu(): void {
    this.hideAll();
    this.menuScreen.classList.remove('hidden');
  }

  showPause(): void {
    this.hideAll();
    this.pauseScreen.classList.remove('hidden');
  }

  showFinish(time: number, bestTime: number | null): void {
    this.hideAll();
    this.finishScreen.classList.remove('hidden');
    this.finishTime.textContent = this.formatTime(time);
    if (bestTime !== null) {
      this.bestTimeEl.textContent = `BEST: ${this.formatTime(bestTime)}`;
    } else {
      this.bestTimeEl.textContent = 'NEW RECORD!';
    }
  }

  hideAll(): void {
    this.menuScreen.classList.add('hidden');
    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(2)}`;
  }
}
