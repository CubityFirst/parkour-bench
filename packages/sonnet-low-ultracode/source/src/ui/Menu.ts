/** Menu - main menu, pause menu (same panel) and the finish screen. Also owns the settings widgets. */
import { Settings, formatTime, saveSettings } from '../game/GameState';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onFinishRestart(): void;
  onSettingsChanged(s: Settings): void;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class Menu {
  private menu = $('menu');
  private finish = $('finish');
  private controls = $('controls-panel');
  private sens = $<HTMLInputElement>('sens');
  private sensValue = $('sens-value');
  private reduce = $<HTMLInputElement>('reduce-motion');
  private mute = $<HTMLInputElement>('mute');
  private bestLine = $('best-line');

  constructor(private settings: Settings, cb: MenuCallbacks) {
    this.sens.value = String(settings.sensitivity);
    this.sensValue.textContent = settings.sensitivity.toFixed(2);
    this.reduce.checked = settings.reduceMotion;
    this.mute.checked = settings.muted;

    const changed = () => {
      this.settings.sensitivity = parseFloat(this.sens.value);
      this.settings.reduceMotion = this.reduce.checked;
      this.settings.muted = this.mute.checked;
      this.sensValue.textContent = this.settings.sensitivity.toFixed(2);
      saveSettings(this.settings);
      cb.onSettingsChanged(this.settings);
    };
    this.sens.addEventListener('input', changed);
    this.reduce.addEventListener('change', changed);
    this.mute.addEventListener('change', changed);

    $('btn-start').addEventListener('click', () => cb.onStart());
    $('btn-resume').addEventListener('click', () => cb.onResume());
    $('btn-restart-cp').addEventListener('click', () => cb.onRestartCheckpoint());
    $('btn-restart-run').addEventListener('click', () => cb.onRestartRun());
    $('btn-finish-restart').addEventListener('click', () => cb.onFinishRestart());
    $('btn-controls').addEventListener('click', () => this.controls.classList.toggle('hidden'));
    // keep the sliders usable with the keyboard without leaking keys to the game
    this.menu.addEventListener('keydown', (e) => e.stopPropagation());
  }

  setBest(best: number | null): void {
    this.bestLine.textContent = best !== null ? `BEST TIME  ${formatTime(best)}` : 'NO BEST TIME YET';
  }

  showMain(): void {
    $('menu-title').innerHTML = 'ROOFTOP <span>FLOW</span>';
    $('menu-sub').textContent = 'Sprint. Slide. Wall-run. Don\'t stop.';
    $('btn-start').classList.remove('hidden');
    $('btn-resume').classList.add('hidden');
    $('btn-restart-cp').classList.add('hidden');
    $('btn-restart-run').classList.add('hidden');
    this.menu.classList.remove('hidden');
    this.finish.classList.add('hidden');
  }

  showPause(): void {
    $('menu-title').innerHTML = 'PAUSED';
    $('menu-sub').textContent = 'Take a breath.';
    $('btn-start').classList.add('hidden');
    $('btn-resume').classList.remove('hidden');
    $('btn-restart-cp').classList.remove('hidden');
    $('btn-restart-run').classList.remove('hidden');
    this.menu.classList.remove('hidden');
  }

  hideAll(): void {
    this.menu.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  showFinish(time: number, best: number, isNewBest: boolean): void {
    $('finish-time').textContent = formatTime(time);
    $('finish-best').textContent = isNewBest ? `NEW BEST TIME!` : `BEST  ${formatTime(best)}`;
    $('finish-best').classList.toggle('record', isNewBest);
    this.menu.classList.add('hidden');
    this.finish.classList.remove('hidden');
  }
}
