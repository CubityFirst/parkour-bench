import { formatTime, saveSettings } from '../game/GameState.ts';
import type { Settings } from '../game/GameState.ts';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export interface MenuActions {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  restartRun(): void;
  quitToMenu(): void;
}

/** Main menu, pause menu and finish screen (plain HTML overlays). */
export class Menu {
  private menu = byId('menu');
  private pause = byId('pause');
  private finish = byId('finish');
  private settings: Settings;
  private syncers: (() => void)[] = [];

  constructor(settings: Settings, actions: MenuActions) {
    this.settings = settings;
    byId('btn-start').addEventListener('click', actions.start);
    byId('btn-resume').addEventListener('click', actions.resume);
    byId('btn-checkpoint').addEventListener('click', actions.restartCheckpoint);
    byId('btn-restart-run').addEventListener('click', actions.restartRun);
    byId('btn-quit').addEventListener('click', actions.quitToMenu);
    byId('btn-again').addEventListener('click', actions.restartRun);
    byId('btn-finish-menu').addEventListener('click', actions.quitToMenu);
    byId('btn-controls').addEventListener('click', () => byId('controls-panel').classList.toggle('hidden'));
    document.querySelectorAll<HTMLElement>('.settings-slot').forEach((slot) => this.buildSettings(slot));
  }

  showMenu(best: number | null): void {
    this.hideAll();
    byId('menu-best').textContent = best === null ? '' : `Best time ${formatTime(best)}`;
    this.menu.classList.remove('hidden');
  }

  showPause(note = ''): void {
    this.hideAll();
    byId('pause-note').textContent = note;
    this.pause.classList.remove('hidden');
  }

  setPauseNote(note: string): void {
    byId('pause-note').textContent = note;
  }

  showFinish(time: number, best: number, isRecord: boolean): void {
    this.hideAll();
    byId('finish-time').textContent = formatTime(time);
    byId('finish-best').textContent = formatTime(best);
    byId('finish-note').textContent = isRecord ? 'New best time' : '';
    this.finish.classList.remove('hidden');
  }

  hideAll(): void {
    this.menu.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
    this.syncers.forEach((sync) => sync());
  }

  /** Sensitivity slider and camera-motion toggle; built once per menu that shows them. */
  private buildSettings(slot: HTMLElement): void {
    const sens = document.createElement('label');
    sens.className = 'setting';
    const sensText = document.createElement('span');
    sensText.textContent = 'Mouse sensitivity';
    const range = document.createElement('input');
    range.type = 'range';
    range.min = '0.2';
    range.max = '3';
    range.step = '0.05';
    const out = document.createElement('output');
    sens.append(sensText, range, out);

    const motion = document.createElement('div');
    motion.className = 'setting';
    const motionText = document.createElement('span');
    motionText.textContent = 'Camera motion';
    const toggle = document.createElement('div');
    toggle.className = 'toggle';
    const full = document.createElement('button');
    full.type = 'button';
    full.textContent = 'Full';
    const reduced = document.createElement('button');
    reduced.type = 'button';
    reduced.textContent = 'Reduced';
    toggle.append(full, reduced);
    motion.append(motionText, toggle);
    slot.append(sens, motion);

    const sync = (): void => {
      range.value = String(this.settings.sensitivity);
      out.textContent = this.settings.sensitivity.toFixed(2);
      full.classList.toggle('active', !this.settings.reducedMotion);
      reduced.classList.toggle('active', this.settings.reducedMotion);
    };
    this.syncers.push(sync);
    sync();

    range.addEventListener('input', () => {
      this.settings.sensitivity = Number(range.value);
      saveSettings(this.settings);
      this.syncers.forEach((s) => s());
    });
    const setMotion = (value: boolean): void => {
      this.settings.reducedMotion = value;
      saveSettings(this.settings);
      this.syncers.forEach((s) => s());
    };
    full.addEventListener('click', () => setMotion(false));
    reduced.addEventListener('click', () => setMotion(true));
  }
}
