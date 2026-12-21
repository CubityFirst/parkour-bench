import { formatTime } from '../game/GameState.ts';
import type { SettingsData } from '../game/Settings.ts';

const el = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
type Screen = 'main' | 'pause' | 'finish' | 'controls' | null;

export interface MenuActions {
  start(): void;
  resume(): void;
  checkpoint(): void;
  restart(): void;
  quit(): void;
  settings(s: SettingsData): void;
}

/** Main, pause, controls and finish screens plus the shared settings panel. */
export class Menu {
  private readonly screens = {
    main: el('screen-main'), pause: el('screen-pause'), finish: el('screen-finish'), controls: el('screen-controls'),
  };
  private back: Screen = 'main';
  private readonly settings: SettingsData;

  constructor(settings: SettingsData, actions: MenuActions) {
    this.settings = settings;
    const click = (id: string, fn: () => void): void => el(id).addEventListener('click', fn);
    click('btn-start', actions.start);
    click('btn-resume', actions.resume);
    click('btn-checkpoint', actions.checkpoint);
    click('btn-restart', actions.restart);
    click('btn-again', actions.restart);
    click('btn-quit', actions.quit);
    click('btn-finish-menu', actions.quit);
    click('btn-controls', () => this.openControls('main'));
    click('btn-pause-controls', () => this.openControls('pause'));
    click('btn-back', () => this.show(this.back));
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !this.screens.controls.hidden) this.show(this.back);
    });
    this.bindSettings(actions);
  }

  show(screen: Screen): void {
    for (const [name, node] of Object.entries(this.screens)) node.hidden = name !== screen;
    // One settings panel, moved to whichever screen is open.
    if (screen === 'main' || screen === 'pause') {
      this.screens[screen].querySelector('.settings-slot')!.append(el('settings'));
    }
    this.message('');
    // Pause and finish can open while Space is held; focus there would press a button.
    if (screen === 'main' || screen === 'controls') this.screens[screen].querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }

  message(text: string): void {
    document.querySelectorAll('.menu-message').forEach((n) => { n.textContent = text; });
  }

  setBest(time: number | null): void {
    el('menu-best').textContent = time === null ? '' : `Best run  ${formatTime(time)}`;
  }

  finish(time: number, best: number, record: boolean, falls: number): void {
    el('finish-time').textContent = formatTime(time);
    el('finish-best').textContent = formatTime(best);
    el('finish-falls').textContent = String(falls);
    el('finish-record').hidden = !record;
    this.show('finish');
  }

  private openControls(from: Screen): void {
    this.back = from;
    this.show('controls');
  }

  private bindSettings(actions: MenuActions): void {
    const s = this.settings;
    const sens = el<HTMLInputElement>('set-sens');
    const vol = el<HTMLInputElement>('set-vol');
    const calm = el<HTMLInputElement>('set-motion');
    const effects = el<HTMLInputElement>('set-effects');
    const full = el<HTMLInputElement>('set-full');
    sens.value = String(s.sensitivity);
    vol.value = String(s.volume);
    calm.checked = s.reduceMotion;
    effects.checked = s.effects;
    full.checked = s.fullscreen;
    const apply = (): void => {
      s.sensitivity = Number(sens.value);
      s.volume = Number(vol.value);
      s.reduceMotion = calm.checked;
      s.effects = effects.checked;
      s.fullscreen = full.checked;
      el('out-sens').textContent = s.sensitivity.toFixed(2);
      el('out-vol').textContent = `${Math.round(s.volume * 100)}%`;
      actions.settings(s);
    };
    for (const input of [sens, vol, calm, effects, full]) input.addEventListener('input', apply);
    apply();
  }
}
