import { formatTime, Settings } from '../game/GameState';

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Missing element #${id}`);
  return e as T;
}

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartLevel(): void;
  onFinishRestart(): void;
  onMainMenu(): void;
  onSettingsChanged(): void;
  onClick(): void;
}

/** Menu - main menu, pause menu, controls panel, settings and the finish screen. */
export class Menu {
  private readonly menu = el('menu');
  private readonly finish = el('finish');
  private readonly main = el('menu-main');
  private readonly controls = el('menu-controls');
  private readonly note = el('menu-note');
  private readonly pausedLabel = el('menu-paused-label');
  private readonly startBtn = el<HTMLButtonElement>('btn-start');
  private readonly cpBtn = el<HTMLButtonElement>('btn-restart-cp');
  private readonly levelBtn = el<HTMLButtonElement>('btn-restart-level');
  private readonly bestLine = el('best-line');
  private readonly sens = el<HTMLInputElement>('set-sens');
  private readonly sensOut = el('out-sens');
  private readonly vol = el<HTMLInputElement>('set-vol');
  private readonly volOut = el('out-vol');
  private readonly reduce = el<HTMLInputElement>('set-reduce');
  private paused = false;

  constructor(private readonly settings: Settings, private readonly cb: MenuCallbacks) {
    this.sens.value = String(settings.sensitivity);
    this.vol.value = String(settings.volume);
    this.reduce.checked = settings.reduceMotion;
    this.syncOutputs();

    this.sens.addEventListener('input', () => { settings.sensitivity = parseFloat(this.sens.value); this.changed(); });
    this.vol.addEventListener('input', () => { settings.volume = parseFloat(this.vol.value); this.changed(); });
    this.reduce.addEventListener('change', () => { settings.reduceMotion = this.reduce.checked; this.changed(); });

    this.startBtn.addEventListener('click', () => { cb.onClick(); if (this.paused) cb.onResume(); else cb.onStart(); });
    this.cpBtn.addEventListener('click', () => { cb.onClick(); cb.onRestartCheckpoint(); });
    this.levelBtn.addEventListener('click', () => { cb.onClick(); cb.onRestartLevel(); });
    el('btn-controls').addEventListener('click', () => { cb.onClick(); this.showControls(true); });
    el('btn-back').addEventListener('click', () => { cb.onClick(); this.showControls(false); });
    el('btn-finish-restart').addEventListener('click', () => { cb.onClick(); cb.onFinishRestart(); });
    el('btn-finish-menu').addEventListener('click', () => { cb.onClick(); cb.onMainMenu(); });
  }

  private changed(): void {
    this.syncOutputs();
    this.settings.save();
    this.cb.onSettingsChanged();
  }

  private syncOutputs(): void {
    this.sensOut.textContent = this.settings.sensitivity.toFixed(2);
    this.volOut.textContent = `${Math.round(this.settings.volume * 100)}%`;
  }

  private showControls(on: boolean): void {
    this.controls.classList.toggle('hidden', !on);
    this.main.classList.toggle('hidden', on);
  }

  setBest(best: number | null): void {
    this.bestLine.innerHTML = best === null ? '' : `BEST TIME &nbsp;<b>${formatTime(best)}</b>`;
  }

  showMain(best: number | null): void {
    this.paused = false;
    this.startBtn.textContent = 'START GAME';
    this.pausedLabel.classList.add('hidden');
    this.cpBtn.classList.add('hidden');
    this.levelBtn.classList.add('hidden');
    this.setBest(best);
    this.showControls(false);
    this.setNote('');
    this.finish.classList.add('hidden');
    this.menu.classList.remove('hidden');
  }

  showPause(best: number | null, note = ''): void {
    this.paused = true;
    this.startBtn.textContent = 'RESUME';
    this.pausedLabel.classList.remove('hidden');
    this.cpBtn.classList.remove('hidden');
    this.levelBtn.classList.remove('hidden');
    this.setBest(best);
    this.showControls(false);
    this.setNote(note);
    this.finish.classList.add('hidden');
    this.menu.classList.remove('hidden');
  }

  setNote(text: string): void {
    this.note.textContent = text;
    this.note.classList.toggle('hidden', !text);
  }

  hide(): void {
    this.menu.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  showFinish(time: number, best: number, isNewBest: boolean): void {
    el('finish-time').textContent = formatTime(time);
    el('finish-best').textContent = formatTime(best);
    el('finish-new').classList.toggle('hidden', !isNewBest);
    this.menu.classList.add('hidden');
    this.finish.classList.remove('hidden');
    el<HTMLButtonElement>('btn-finish-restart').focus();
  }
}
