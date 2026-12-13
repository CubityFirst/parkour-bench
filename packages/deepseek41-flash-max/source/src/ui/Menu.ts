import { formatTime } from '../utils/math';
import type { Settings } from '../game/GameState';

const $ = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing UI element: #${id}`);
  return element as T;
};

export interface FinishSummary {
  time: number;
  best: number;
  newBest: boolean;
  falls: number;
  checkpoints: number;
}

export class Menu {
  onStart: (() => void) | null = null;
  onResume: (() => void) | null = null;
  onRestartCheckpoint: (() => void) | null = null;
  onRestartLevel: (() => void) | null = null;
  onQuitToMenu: (() => void) | null = null;
  onAgain: (() => void) | null = null;
  onFinishMenu: (() => void) | null = null;
  onSettingsChange: ((settings: Settings) => void) | null = null;

  private readonly menuScreen = $('menu');
  private readonly controlsScreen = $('controls');
  private readonly pauseScreen = $('pause');
  private readonly finishScreen = $('finish');

  private readonly startButton = $<HTMLButtonElement>('btn-start');
  private readonly controlsButton = $<HTMLButtonElement>('btn-controls');
  private readonly controlsClose = $<HTMLButtonElement>('btn-controls-close');
  private readonly controlsBack = $<HTMLButtonElement>('btn-controls-back');
  private readonly resumeButton = $<HTMLButtonElement>('btn-resume');
  private readonly pauseControls = $<HTMLButtonElement>('btn-pause-controls');
  private readonly checkpointButton = $<HTMLButtonElement>('btn-checkpoint');
  private readonly restartButton = $<HTMLButtonElement>('btn-restart');
  private readonly quitButton = $<HTMLButtonElement>('btn-quit');
  private readonly againButton = $<HTMLButtonElement>('btn-again');
  private readonly finishMenuButton = $<HTMLButtonElement>('btn-finish-menu');

  private readonly sensitivity = $<HTMLInputElement>('sensitivity');
  private readonly sensitivityValue = $('sensitivity-value');
  private readonly motionFull = $<HTMLButtonElement>('motion-full');
  private readonly motionReduced = $<HTMLButtonElement>('motion-reduced');
  private readonly soundOn = $<HTMLButtonElement>('sound-on');
  private readonly soundOff = $<HTMLButtonElement>('sound-off');
  private readonly bestLabel = $('menu-best');

  private readonly pauseSensitivity = $<HTMLInputElement>('pause-sensitivity');
  private readonly pauseSensitivityValue = $('pause-sensitivity-value');
  private readonly pauseMotionFull = $<HTMLButtonElement>('pause-motion-full');
  private readonly pauseMotionReduced = $<HTMLButtonElement>('pause-motion-reduced');
  private readonly pauseTime = $('pause-time');

  private readonly finishTime = $('finish-time');
  private readonly finishBest = $('finish-best');
  private readonly finishNewBest = $('finish-new-best');
  private readonly finishFalls = $('finish-falls');
  private readonly finishCp = $('finish-cp');

  private settings: Settings;
  private controlsOpenedFrom: 'menu' | 'pause' = 'menu';

  constructor(settings: Settings, bestTime: number | null) {
    this.settings = { ...settings };
    this.applySettings(this.settings);
    this.setBest(bestTime);

    this.startButton.addEventListener('click', () => {
      this.onStart?.();
    });
    this.controlsButton.addEventListener('click', () => this.openControls('menu'));
    this.pauseControls.addEventListener('click', () => this.openControls('pause'));
    this.controlsClose.addEventListener('click', () => this.closeControls());
    this.controlsBack.addEventListener('click', () => this.closeControls());
    this.resumeButton.addEventListener('click', () => this.onResume?.());
    this.checkpointButton.addEventListener('click', () => this.onRestartCheckpoint?.());
    this.restartButton.addEventListener('click', () => this.onRestartLevel?.());
    this.quitButton.addEventListener('click', () => this.onQuitToMenu?.());
    this.againButton.addEventListener('click', () => this.onAgain?.());
    this.finishMenuButton.addEventListener('click', () => this.onFinishMenu?.());

    this.sensitivity.addEventListener('input', () => {
      this.updateSensitivity(Number(this.sensitivity.value));
    });
    this.pauseSensitivity.addEventListener('input', () => {
      this.updateSensitivity(Number(this.pauseSensitivity.value));
    });
    this.motionFull.addEventListener('click', () => this.updateMotion(false));
    this.motionReduced.addEventListener('click', () => this.updateMotion(true));
    this.pauseMotionFull.addEventListener('click', () => this.updateMotion(false));
    this.pauseMotionReduced.addEventListener('click', () => this.updateMotion(true));
    this.soundOn.addEventListener('click', () => this.updateSound(true));
    this.soundOff.addEventListener('click', () => this.updateSound(false));

    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }

  get currentSettings(): Settings {
    return this.settings;
  }

  showMenu(bestTime: number | null): void {
    this.menuScreen.classList.remove('hidden');
    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.setBest(bestTime);
  }

  hideMenu(): void {
    this.menuScreen.classList.add('hidden');
    this.controlsScreen.classList.add('hidden');
  }

  isMenuVisible(): boolean {
    return !this.menuScreen.classList.contains('hidden');
  }

  showPause(time: number): void {
    this.pauseTime.textContent = formatTime(time);
    this.pauseScreen.classList.remove('hidden');
    this.controlsScreen.classList.add('hidden');
  }

  hidePause(): void {
    this.pauseScreen.classList.add('hidden');
    this.controlsScreen.classList.add('hidden');
  }

  showFinish(summary: FinishSummary): void {
    this.pauseScreen.classList.add('hidden');
    this.menuScreen.classList.add('hidden');
    this.controlsScreen.classList.add('hidden');
    this.finishScreen.classList.remove('hidden');
    this.finishTime.textContent = formatTime(summary.time);
    this.finishBest.textContent = formatTime(summary.best);
    this.finishNewBest.classList.toggle('hidden', !summary.newBest);
    this.finishFalls.textContent = `${summary.falls} FALL${summary.falls === 1 ? '' : 'S'}`;
    this.finishCp.textContent = `${summary.checkpoints} CHECKPOINT${summary.checkpoints === 1 ? '' : 'S'}`;
  }

  hideFinish(): void {
    this.finishScreen.classList.add('hidden');
  }

  hideAllScreens(): void {
    this.menuScreen.classList.add('hidden');
    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
  }

  setBest(bestTime: number | null): void {
    this.bestLabel.textContent = bestTime ? `BEST ${formatTime(bestTime)}` : 'BEST —';
  }

  applySettings(settings: Settings): void {
    this.settings = { ...settings };
    this.sensitivity.value = settings.sensitivity.toFixed(2);
    this.pauseSensitivity.value = settings.sensitivity.toFixed(2);
    this.sensitivityValue.textContent = settings.sensitivity.toFixed(1);
    this.pauseSensitivityValue.textContent = settings.sensitivity.toFixed(1);
    this.motionFull.classList.toggle('active', !settings.reducedMotion);
    this.motionReduced.classList.toggle('active', settings.reducedMotion);
    this.pauseMotionFull.classList.toggle('active', !settings.reducedMotion);
    this.pauseMotionReduced.classList.toggle('active', settings.reducedMotion);
    this.soundOn.classList.toggle('active', settings.sound);
    this.soundOff.classList.toggle('active', !settings.sound);
  }

  private updateSensitivity(value: number): void {
    const clamped = Math.min(2.5, Math.max(0.3, value));
    this.settings = { ...this.settings, sensitivity: clamped };
    this.sensitivity.value = clamped.toFixed(2);
    this.pauseSensitivity.value = clamped.toFixed(2);
    this.sensitivityValue.textContent = clamped.toFixed(1);
    this.pauseSensitivityValue.textContent = clamped.toFixed(1);
    this.onSettingsChange?.(this.settings);
  }

  private updateMotion(reduced: boolean): void {
    this.settings = { ...this.settings, reducedMotion: reduced };
    this.applySettings(this.settings);
    this.onSettingsChange?.(this.settings);
  }

  private updateSound(sound: boolean): void {
    this.settings = { ...this.settings, sound };
    this.applySettings(this.settings);
    this.onSettingsChange?.(this.settings);
  }

  private openControls(from: 'menu' | 'pause'): void {
    this.controlsOpenedFrom = from;
    this.controlsScreen.classList.remove('hidden');
  }

  private closeControls(): void {
    this.controlsScreen.classList.add('hidden');
    if (this.controlsOpenedFrom === 'menu') {
      this.menuScreen.classList.remove('hidden');
    }
  }
}
