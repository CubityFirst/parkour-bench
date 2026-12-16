/**
 * Menu - main menu, pause menu, finish screen and the settings controls.
 *
 * The class only handles DOM and callbacks; the game decides what the buttons
 * mean. The settings block is rendered into whichever screen is open.
 */

import { formatTime } from '../game/Settings.ts';
import type { Settings } from '../game/Settings.ts';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartRun: () => void;
  onQuit: () => void;
  onFinishRestart: () => void;
  onFinishMenu: () => void;
  onSettingsChange: (settings: Settings) => void;
}

export class Menu {
  private readonly menu: HTMLElement;
  private readonly pause: HTMLElement;
  private readonly finish: HTMLElement;
  private readonly loading: HTMLElement;
  private readonly controlsPanel: HTMLElement;
  private readonly menuMain: HTMLElement;
  private readonly menuBest: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly finishBest: HTMLElement;
  private readonly finishNew: HTMLElement;
  private readonly lockHint: HTMLElement;
  private readonly settingsRoot: HTMLElement;
  private readonly pauseSettingsRoot: HTMLElement;
  private readonly settings: Settings;
  private readonly callbacks: MenuCallbacks;

  constructor(document: Document, settings: Settings, callbacks: MenuCallbacks) {
    const get = (id: string): HTMLElement => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`missing #${id}`);
      return el;
    };
    this.menu = get('menu');
    this.pause = get('pause');
    this.finish = get('finish');
    this.loading = get('loading');
    this.controlsPanel = get('controls-panel');
    this.menuMain = document.querySelector('.menu-main') as HTMLElement;
    this.menuBest = get('menu-best');
    this.finishTime = get('finish-time');
    this.finishBest = get('finish-best');
    this.finishNew = get('finish-new');
    this.lockHint = get('lock-hint');
    this.settingsRoot = get('settings-root');
    this.pauseSettingsRoot = get('pause-settings-root');
    this.settings = settings;
    this.callbacks = callbacks;

    get('btn-start').addEventListener('click', () => this.callbacks.onStart());
    get('btn-resume').addEventListener('click', () => this.callbacks.onResume());
    get('btn-restart-checkpoint').addEventListener('click', () => this.callbacks.onRestartCheckpoint());
    get('btn-restart-run').addEventListener('click', () => this.callbacks.onRestartRun());
    get('btn-quit').addEventListener('click', () => this.callbacks.onQuit());
    get('btn-finish-restart').addEventListener('click', () => this.callbacks.onFinishRestart());
    get('btn-finish-menu').addEventListener('click', () => this.callbacks.onFinishMenu());
    get('btn-controls').addEventListener('click', () => this.showControls(true));
    get('btn-pause-controls').addEventListener('click', () => this.showControls(true));
    get('btn-controls-back').addEventListener('click', () => this.showControls(false));

    this.renderSettings(this.settingsRoot);
  }

  private showControls(show: boolean): void {
    this.controlsPanel.classList.toggle('hidden', !show);
    this.menuMain.classList.toggle('hidden', show);
    // The controls panel is part of the menu screen; when paused, show the menu panel over the pause panel.
    if (this.pause.classList.contains('hidden') === false) {
      this.menu.classList.toggle('hidden', !show);
    }
  }

  private renderSettings(root: HTMLElement): void {
    root.replaceChildren();
    const s = this.settings;
    const commit = (): void => this.callbacks.onSettingsChange({ ...s });

    const addRow = (label: string, control: HTMLElement): void => {
      const l = document.createElement('label');
      l.textContent = label;
      root.append(l, control);
    };

    const slider = (value: number, min: number, max: number, step: number, onInput: (v: number) => void): HTMLElement => {
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.addEventListener('input', () => {
        onInput(Number(input.value));
        commit();
      });
      return input;
    };

    addRow('Mouse sensitivity', slider(s.sensitivity, 0.2, 3, 0.05, (v) => (s.sensitivity = v)));
    addRow('Volume', slider(s.volume, 0, 1, 0.05, (v) => (s.volume = v)));

    const seg = document.createElement('div');
    seg.className = 'seg';
    const full = document.createElement('button');
    full.type = 'button';
    full.textContent = 'FULL';
    const reduced = document.createElement('button');
    reduced.type = 'button';
    reduced.textContent = 'REDUCED';
    const sync = (): void => {
      full.classList.toggle('on', s.cameraMotion === 'full');
      reduced.classList.toggle('on', s.cameraMotion === 'reduced');
    };
    full.addEventListener('click', () => {
      s.cameraMotion = 'full';
      sync();
      commit();
    });
    reduced.addEventListener('click', () => {
      s.cameraMotion = 'reduced';
      sync();
      commit();
    });
    sync();
    seg.append(full, reduced);
    addRow('Camera motion', seg);

    const bloomSeg = document.createElement('div');
    bloomSeg.className = 'seg';
    const on = document.createElement('button');
    on.type = 'button';
    on.textContent = 'ON';
    const off = document.createElement('button');
    off.type = 'button';
    off.textContent = 'OFF';
    const syncBloom = (): void => {
      on.classList.toggle('on', s.bloom);
      off.classList.toggle('on', !s.bloom);
    };
    on.addEventListener('click', () => {
      s.bloom = true;
      syncBloom();
      commit();
    });
    off.addEventListener('click', () => {
      s.bloom = false;
      syncBloom();
      commit();
    });
    syncBloom();
    bloomSeg.append(on, off);
    addRow('Bloom', bloomSeg);
  }

  hideLoading(): void {
    this.loading.classList.add('hidden');
  }

  showMenu(best: number | null): void {
    this.hideAll();
    this.menuBest.textContent = best === null ? '--:--.---' : formatTime(best);
    this.showControls(false);
    if (this.settingsRoot.childElementCount === 0) this.renderSettings(this.settingsRoot);
    this.menu.classList.remove('hidden');
  }

  showPause(lockLost: boolean): void {
    this.pause.classList.remove('hidden');
    this.lockHint.classList.toggle('hidden', !lockLost);
    this.renderSettings(this.pauseSettingsRoot);
  }

  hidePause(): void {
    this.pause.classList.add('hidden');
    this.menu.classList.add('hidden');
  }

  showFinish(time: number, best: number, isNewBest: boolean): void {
    this.hideAll();
    this.finishTime.textContent = formatTime(time);
    this.finishBest.textContent = `BEST ${formatTime(best)}`;
    this.finishNew.classList.toggle('hidden', !isNewBest);
    this.finish.classList.remove('hidden');
  }

  hideFinish(): void {
    this.finish.classList.add('hidden');
  }

  hideAll(): void {
    this.menu.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  isPauseOpen(): boolean {
    return !this.pause.classList.contains('hidden');
  }

  isFinishOpen(): boolean {
    return !this.finish.classList.contains('hidden');
  }
}
