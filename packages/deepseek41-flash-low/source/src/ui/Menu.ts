import { formatTime, saveSettings, type GameSettings } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

/** Main menu, pause screen and finish screen wiring. */
export class Menu {
  private menu = el('menu');
  private pause = el('pause');
  private finish = el('finish');
  private clickToPlay = el('click-to-play');
  private settingsPanel = el('settings-panel');
  private controlsPanel = el('controls-panel');

  private finishTime = el('finish-time');
  private finishBest = el('finish-best');
  private finishFalls = el('finish-falls');
  private menuBest = el('menu-best');

  private sens = el<HTMLInputElement>('sens');
  private sens2 = el<HTMLInputElement>('sens2');
  private motion = el<HTMLSelectElement>('motion');
  private motion2 = el<HTMLSelectElement>('motion2');
  private volume = el<HTMLInputElement>('volume');

  private settings: GameSettings;

  constructor(
    settings: GameSettings,
    private cb: MenuCallbacks,
  ) {
    this.settings = settings;
    this.bind();
    this.applySettingsToInputs();
  }

  private bind(): void {
    el('btn-start').addEventListener('click', () => this.cb.onStart());
    el('btn-controls').addEventListener('click', () => {
      this.controlsPanel.classList.toggle('hidden');
      this.settingsPanel.classList.add('hidden');
    });
    el('btn-settings').addEventListener('click', () => {
      this.settingsPanel.classList.toggle('hidden');
      this.controlsPanel.classList.add('hidden');
    });

    el('btn-resume').addEventListener('click', () => this.cb.onResume());
    el('btn-restart').addEventListener('click', () => this.cb.onRestart());
    el('btn-menu').addEventListener('click', () => this.cb.onMenu());

    el('btn-again').addEventListener('click', () => this.cb.onStart());
    el('btn-finish-menu').addEventListener('click', () => this.cb.onMenu());

    this.sens.addEventListener('input', () => {
      this.settings.sensitivity = Number(this.sens.value);
      this.syncSensitivity(this.sens.value);
      this.emit();
    });
    this.sens2.addEventListener('input', () => {
      this.settings.sensitivity = Number(this.sens2.value);
      this.syncSensitivity(this.sens2.value);
      this.emit();
    });
    this.motion.addEventListener('change', () => {
      this.settings.motion = this.motion.value as GameSettings['motion'];
      this.motion2.value = this.motion.value;
      this.emit();
    });
    this.motion2.addEventListener('change', () => {
      this.settings.motion = this.motion2.value as GameSettings['motion'];
      this.motion.value = this.motion2.value;
      this.emit();
    });
    this.volume.addEventListener('input', () => {
      this.settings.volume = Number(this.volume.value);
      el('volume-val').textContent = `${Math.round(this.settings.volume * 100)}%`;
      this.emit();
    });

    this.clickToPlay.addEventListener('click', () => this.cb.onResume());
  }

  private emit(): void {
    saveSettings(this.settings);
    this.cb.onSettingsChange({ ...this.settings });
  }

  private applySettingsToInputs(): void {
    this.sens.value = String(this.settings.sensitivity);
    this.sens2.value = String(this.settings.sensitivity);
    this.motion.value = this.settings.motion;
    this.motion2.value = this.settings.motion;
    this.volume.value = String(this.settings.volume);
    this.syncSensitivity(String(this.settings.sensitivity));
    el('volume-val').textContent = `${Math.round(this.settings.volume * 100)}%`;
  }

  private syncSensitivity(v: string): void {
    el('sens-val').textContent = Number(v).toFixed(2);
    el('sens2-val').textContent = Number(v).toFixed(2);
  }

  showMenu(best: number | null): void {
    this.menu.classList.remove('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
    this.clickToPlay.classList.add('hidden');
    this.menuBest.textContent = best ? `BEST RUN ${formatTime(best)}` : 'NO RUNS RECORDED YET';
    this.applySettingsToInputs();
  }

  hideMenu(): void {
    this.menu.classList.add('hidden');
  }

  showPause(): void {
    this.pause.classList.remove('hidden');
    this.clickToPlay.classList.add('hidden');
  }

  hidePause(): void {
    this.pause.classList.add('hidden');
  }

  showClickToPlay(): void {
    if (!this.menu.classList.contains('hidden')) return;
    if (!this.finish.classList.contains('hidden')) return;
    this.clickToPlay.classList.remove('hidden');
  }

  hideClickToPlay(): void {
    this.clickToPlay.classList.add('hidden');
  }

  showFinish(time: number, best: number, falls: number): void {
    this.finish.classList.remove('hidden');
    this.pause.classList.add('hidden');
    this.clickToPlay.classList.add('hidden');
    this.finishTime.textContent = formatTime(time);
    this.finishBest.textContent = formatTime(best);
    this.finishFalls.textContent = String(falls);
  }

  hideFinish(): void {
    this.finish.classList.add('hidden');
  }

  get currentSettings(): GameSettings {
    return { ...this.settings };
  }
}

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing UI element #${id}`);
  return node as T;
}
