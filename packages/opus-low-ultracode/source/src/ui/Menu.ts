import { Settings, saveSettings, formatTime } from '../game/GameState';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export interface MenuHandlers {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  restartRun(): void;
  toMenu(): void;
  settingsChanged(): void;
}

/** Main menu, controls, pause and finish screens. */
export class Menu {
  private screens = ['menu', 'controls', 'pause', 'finish'];

  constructor(settings: Settings, h: MenuHandlers) {
    const sens = $<HTMLInputElement>('sens'), vol = $<HTMLInputElement>('vol'), red = $<HTMLInputElement>('reduced');
    sens.value = String(settings.sensitivity);
    vol.value = String(settings.volume);
    red.checked = settings.reducedMotion;
    const sync = () => {
      settings.sensitivity = Number(sens.value);
      settings.volume = Number(vol.value);
      settings.reducedMotion = red.checked;
      $('sens-val').textContent = settings.sensitivity.toFixed(2);
      $('vol-val').textContent = String(Math.round(settings.volume * 100));
      saveSettings(settings);
      h.settingsChanged();
    };
    sens.addEventListener('input', sync); vol.addEventListener('input', sync); red.addEventListener('change', sync);
    sync();

    $('btn-start').onclick = () => h.start();
    $('btn-controls').onclick = () => this.show('controls');
    $('btn-back').onclick = () => this.show('menu');
    $('btn-resume').onclick = () => h.resume();
    $('btn-cp').onclick = () => h.restartCheckpoint();
    $('btn-restart').onclick = () => h.restartRun();
    $('btn-menu').onclick = () => h.toMenu();
    $('btn-again').onclick = () => h.restartRun();
    $('btn-fin-menu').onclick = () => h.toMenu();
  }

  show(name: string | null): void {
    for (const s of this.screens) $(s).classList.toggle('hidden', s !== name);
  }

  setBest(best: number | null): void {
    $('best-menu').textContent = best ? formatTime(best) : '—';
  }

  showFinish(time: number, best: number, isNew: boolean): void {
    $('fin-time').textContent = formatTime(time);
    $('fin-best').textContent = formatTime(best);
    $('fin-new').classList.toggle('hidden', !isNew);
    this.show('finish');
  }
}
