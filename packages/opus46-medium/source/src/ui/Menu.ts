export class Menu {
  private menuScreen = document.getElementById('menu-screen')!;
  private controlsScreen = document.getElementById('controls-screen')!;
  private pauseScreen = document.getElementById('pause-screen')!;
  private finishScreen = document.getElementById('finish-screen')!;
  private finishTime = document.getElementById('finish-time')!;
  private bestTimeEl = document.getElementById('best-time')!;
  private sensitivitySlider = document.getElementById('sensitivity-slider') as HTMLInputElement;
  private motionSlider = document.getElementById('motion-slider') as HTMLInputElement;

  onStart: (() => void) | null = null;
  onResume: (() => void) | null = null;
  onRestart: (() => void) | null = null;
  onQuit: (() => void) | null = null;
  onSensitivityChange: ((val: number) => void) | null = null;
  onMotionChange: ((val: number) => void) | null = null;

  constructor() {
    document.getElementById('btn-start')!.addEventListener('click', () => this.onStart?.());
    document.getElementById('btn-controls')!.addEventListener('click', () => this.showControls());
    document.getElementById('btn-back')!.addEventListener('click', () => this.showMenu());
    document.getElementById('btn-resume')!.addEventListener('click', () => this.onResume?.());
    document.getElementById('btn-restart')!.addEventListener('click', () => this.onRestart?.());
    document.getElementById('btn-quit')!.addEventListener('click', () => this.onQuit?.());
    document.getElementById('btn-finish-restart')!.addEventListener('click', () => this.onRestart?.());
    document.getElementById('btn-finish-menu')!.addEventListener('click', () => this.onQuit?.());

    this.sensitivitySlider.addEventListener('input', () => {
      this.onSensitivityChange?.(parseFloat(this.sensitivitySlider.value) / 4000);
    });
    this.motionSlider.addEventListener('input', () => {
      this.onMotionChange?.(parseFloat(this.motionSlider.value) / 10);
    });
  }

  showMenu() {
    this.hideAll();
    this.menuScreen.style.display = 'flex';
  }

  showControls() {
    this.hideAll();
    this.controlsScreen.style.display = 'flex';
  }

  showPause() {
    this.pauseScreen.style.display = 'flex';
  }

  hidePause() {
    this.pauseScreen.style.display = 'none';
  }

  showFinish(time: number, bestTime: number | null) {
    this.hideAll();
    const fmt = (t: number) => {
      const m = Math.floor(t / 60);
      const s = t % 60;
      return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
    };
    this.finishTime.textContent = `TIME: ${fmt(time)}`;
    this.bestTimeEl.textContent = bestTime !== null ? `BEST: ${fmt(bestTime)}` : '';
    this.finishScreen.style.display = 'flex';
  }

  hideAll() {
    this.menuScreen.style.display = 'none';
    this.controlsScreen.style.display = 'none';
    this.pauseScreen.style.display = 'none';
    this.finishScreen.style.display = 'none';
  }
}
