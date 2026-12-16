import { formatTime, loadBest, loadSettings, saveSettings, Settings } from '../game/GameState';

export interface MenuCallbacks {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  quit(): void;
  again(): void;
  settingsChanged(s: Settings): void;
}

/** All DOM overlays: main menu, controls, pause and finish screens. */
export class Menu {
  settings: Settings = loadSettings();

  private menu = document.getElementById('menu')!;
  private controls = document.getElementById('controls')!;
  private pause = document.getElementById('pause')!;
  private finish = document.getElementById('finish')!;
  private menuBest = document.getElementById('menu-best')!;
  private finishTime = document.getElementById('finish-time')!;
  private finishBest = document.getElementById('finish-best')!;

  constructor(cb: MenuCallbacks) {
    const on = (id: string, fn: () => void) => document.getElementById(id)!.addEventListener('click', fn);
    on('btn-start', () => cb.start());
    on('btn-controls', () => {
      this.menu.classList.add('hidden');
      this.controls.classList.remove('hidden');
    });
    on('btn-controls-back', () => {
      this.controls.classList.add('hidden');
      this.menu.classList.remove('hidden');
    });
    on('btn-resume', () => cb.resume());
    on('btn-restart-cp', () => cb.restartCheckpoint());
    on('btn-quit', () => cb.quit());
    on('btn-again', () => cb.again());
    on('btn-finish-menu', () => cb.quit());

    const sens = document.getElementById('set-sensitivity') as HTMLInputElement;
    const sensOut = document.getElementById('out-sensitivity')!;
    const motion = document.getElementById('set-motion') as HTMLSelectElement;
    const sound = document.getElementById('set-sound') as HTMLSelectElement;
    sens.value = String(this.settings.sensitivity);
    sensOut.textContent = this.settings.sensitivity.toFixed(2);
    motion.value = this.settings.motion;
    sound.value = this.settings.sound ? 'on' : 'off';

    const push = () => {
      this.settings = {
        sensitivity: Number(sens.value),
        motion: motion.value === 'reduced' ? 'reduced' : 'full',
        sound: sound.value === 'on',
      };
      sensOut.textContent = this.settings.sensitivity.toFixed(2);
      saveSettings(this.settings);
      cb.settingsChanged(this.settings);
    };
    sens.addEventListener('input', push);
    motion.addEventListener('change', push);
    sound.addEventListener('change', push);

    this.refreshBest();
  }

  refreshBest(): void {
    const best = loadBest();
    this.menuBest.textContent = best ? `BEST RUN  ${formatTime(best)}` : 'NO COMPLETED RUNS YET';
  }

  hideAll(): void {
    for (const el of [this.menu, this.controls, this.pause, this.finish]) el.classList.add('hidden');
  }

  showMenu(): void {
    this.hideAll();
    this.refreshBest();
    this.menu.classList.remove('hidden');
  }

  showPause(): void {
    this.hideAll();
    this.pause.classList.remove('hidden');
  }

  showFinish(time: number, best: number, record: boolean): void {
    this.hideAll();
    this.finishTime.textContent = formatTime(time);
    this.finishBest.textContent = record ? `NEW BEST TIME!  (previous ${formatTime(best)})` : `BEST  ${formatTime(best)}`;
    this.finish.classList.remove('hidden');
  }
}
