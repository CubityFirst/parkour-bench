/**
 * Menus, settings persistence and the finish screen.
 *
 * The game itself never touches the DOM directly; it calls into here and
 * listens to the callbacks below.
 */

import { formatTime } from '../core/Util';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export interface Settings {
  sensitivity: number;
  motion: number;
  fov: number;
  bloom: boolean;
  shadows: boolean;
  audio: boolean;
  hands: boolean;
}

const DEFAULTS: Settings = {
  sensitivity: 1,
  motion: 1,
  fov: 72,
  bloom: true,
  shadows: true,
  audio: true,
  hands: true,
};

const SETTINGS_KEY = 'rooftopflow.settings.v1';
const BEST_KEY = 'rooftopflow.best.v1';

export class Menu {
  settings: Settings = { ...DEFAULTS };

  onStart: () => void = () => {};
  onResume: () => void = () => {};
  onRestartCheckpoint: () => void = () => {};
  onRestartRun: () => void = () => {};
  onQuit: () => void = () => {};
  onSettingsChanged: (s: Settings) => void = () => {};

  private menu = $('menu');
  private pause = $('pause');
  private finish = $('finish');
  private loading = $('loading');

  constructor() {
    this.load();
    this.bind();
    this.applyToInputs();
    this.refreshBest();
  }

  // ------------------------------------------------------------------ wiring

  private bind(): void {
    $('btn-start').onclick = () => this.onStart();
    $('btn-controls').onclick = () => this.page('menu-controls');
    $('btn-settings').onclick = () => this.page('menu-settings');
    for (const b of Array.from(document.querySelectorAll('.btn.back'))) {
      (b as HTMLElement).onclick = () => this.page('menu-main');
    }
    $('btn-resume').onclick = () => this.onResume();
    $('btn-restart-cp').onclick = () => this.onRestartCheckpoint();
    $('btn-restart-run').onclick = () => this.onRestartRun();
    $('btn-quit').onclick = () => this.onQuit();
    $('btn-again').onclick = () => this.onRestartRun();
    $('btn-finish-menu').onclick = () => this.onQuit();

    const sens = $<HTMLInputElement>('set-sens');
    const motion = $<HTMLInputElement>('set-motion');
    const fov = $<HTMLInputElement>('set-fov');
    const bloom = $<HTMLInputElement>('set-bloom');
    const shadows = $<HTMLInputElement>('set-shadows');
    const audio = $<HTMLInputElement>('set-audio');
    const hands = $<HTMLInputElement>('set-hands');

    const push = (): void => {
      this.settings.sensitivity = parseFloat(sens.value);
      this.settings.motion = parseFloat(motion.value);
      this.settings.fov = parseFloat(fov.value);
      this.settings.bloom = bloom.checked;
      this.settings.shadows = shadows.checked;
      this.settings.audio = audio.checked;
      this.settings.hands = hands.checked;
      $('val-sens').textContent = this.settings.sensitivity.toFixed(2);
      $('val-motion').textContent = `${Math.round(this.settings.motion * 100)}%`;
      $('val-fov').textContent = String(Math.round(this.settings.fov));
      this.save();
      this.onSettingsChanged(this.settings);
    };

    for (const el of [sens, motion, fov]) el.oninput = push;
    for (const el of [bloom, shadows, audio, hands]) el.onchange = push;
  }

  private applyToInputs(): void {
    $<HTMLInputElement>('set-sens').value = String(this.settings.sensitivity);
    $<HTMLInputElement>('set-motion').value = String(this.settings.motion);
    $<HTMLInputElement>('set-fov').value = String(this.settings.fov);
    $<HTMLInputElement>('set-bloom').checked = this.settings.bloom;
    $<HTMLInputElement>('set-shadows').checked = this.settings.shadows;
    $<HTMLInputElement>('set-audio').checked = this.settings.audio;
    $<HTMLInputElement>('set-hands').checked = this.settings.hands;
    $('val-sens').textContent = this.settings.sensitivity.toFixed(2);
    $('val-motion').textContent = `${Math.round(this.settings.motion * 100)}%`;
    $('val-fov').textContent = String(Math.round(this.settings.fov));
  }

  private page(id: string): void {
    for (const p of Array.from(document.querySelectorAll('.menu-page'))) {
      p.classList.toggle('hidden', p.id !== id);
    }
  }

  // ------------------------------------------------------------- persistence

  private load(): void {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) Object.assign(this.settings, JSON.parse(raw) as Partial<Settings>);
    } catch {
      /* ignore corrupt storage */
    }
  }

  private save(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* storage may be unavailable */
    }
  }

  get bestTime(): number | null {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (!raw) return null;
      const v = parseFloat(raw);
      return isFinite(v) ? v : null;
    } catch {
      return null;
    }
  }

  setBestTime(t: number): void {
    try {
      localStorage.setItem(BEST_KEY, String(t));
    } catch {
      /* ignore */
    }
    this.refreshBest();
  }

  private refreshBest(): void {
    const b = this.bestTime;
    $('menu-best').textContent = b === null ? '--:--.--' : formatTime(b);
  }

  // ------------------------------------------------------------------ screens

  showLoading(on: boolean): void {
    this.loading.classList.toggle('hidden', !on);
  }

  showMenu(on: boolean): void {
    this.menu.classList.toggle('hidden', !on);
    if (on) this.page('menu-main');
    this.refreshBest();
  }

  showPause(on: boolean, time: number): void {
    this.pause.classList.toggle('hidden', !on);
    if (on) $('pause-time').textContent = formatTime(time);
  }

  showFinish(time: number, falls: number): void {
    const prev = this.bestTime;
    const isBest = prev === null || time < prev;
    if (isBest) this.setBestTime(time);
    $('finish-time').textContent = formatTime(time);
    $('finish-best').textContent = formatTime(isBest ? time : (prev as number));
    $('finish-falls').textContent = String(falls);
    $('finish-new').classList.toggle('hidden', !isBest);
    this.finish.classList.remove('hidden');
  }

  hideFinish(): void {
    this.finish.classList.add('hidden');
  }

  get anyOverlayOpen(): boolean {
    return !this.menu.classList.contains('hidden')
      || !this.pause.classList.contains('hidden')
      || !this.finish.classList.contains('hidden');
  }
}
