import { formatTime, saveSettings, type Settings } from '../game/GameState';

export type Screen = 'main' | 'controls' | 'pause' | 'finish' | 'none';

export interface MenuActions {
  start(): void;
  resume(): void;
  checkpoint(): void;
  restart(): void;
  quit(): void;
  settingsChanged(): void;
}

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Menu screens and the shared settings controls. */
export class Menu {
  private current: Screen = 'main';
  private returnTo: Screen = 'main';

  constructor(private settings: Settings, private actions: MenuActions) {
    document.querySelectorAll<HTMLElement>('[data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.action!;
        button.blur();
        if (action === 'controls') { this.returnTo = this.current; this.show('controls'); }
        else if (action === 'back') this.show(this.returnTo);
        else this.actions[action as 'start' | 'resume' | 'checkpoint' | 'restart' | 'quit']();
      });
    });

    // The same settings block is cloned into the main and pause screens.
    const template = el<HTMLTemplateElement>('settings-template');
    document.querySelectorAll('.settings-slot').forEach((slot) => slot.append(template.content.cloneNode(true)));
    document.querySelectorAll<HTMLInputElement>('[data-setting]').forEach((input) => {
      input.addEventListener('input', () => {
        const key = input.dataset.setting as keyof Settings;
        if (key === 'reducedMotion') settings.reducedMotion = input.checked;
        else settings[key] = Number(input.value);
        saveSettings(settings);
        this.sync();
        actions.settingsChanged();
      });
    });
    this.sync();
  }

  private sync(): void {
    document.querySelectorAll<HTMLInputElement>('[data-setting]').forEach((input) => {
      const key = input.dataset.setting as keyof Settings;
      if (key === 'reducedMotion') input.checked = this.settings.reducedMotion;
      else input.value = String(this.settings[key]);
    });
    document.querySelectorAll('[data-readout="sensitivity"]').forEach((o) => {
      o.textContent = this.settings.sensitivity.toFixed(2);
    });
  }

  get screen(): Screen {
    return this.current;
  }

  show(screen: Screen): void {
    this.current = screen;
    document.querySelectorAll<HTMLElement>('.screen').forEach((s) => {
      s.classList.toggle('hidden', s.id !== `screen-${screen}`);
    });
  }

  setBest(best: number | null): void {
    el('menu-best').textContent = best === null ? 'No delivery on record' : `Best delivery  ${formatTime(best)}`;
  }

  showFinish(time: number, best: number, record: boolean, falls: number): void {
    el('finish-time').textContent = formatTime(time);
    el('finish-best').textContent = formatTime(best);
    el('finish-falls').textContent = String(falls);
    el('finish-record').classList.toggle('hidden', !record);
    this.show('finish');
  }
}
