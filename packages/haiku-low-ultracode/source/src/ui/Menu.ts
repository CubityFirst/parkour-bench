export interface MenuCallbacks {
  start: () => void;
  resume: () => void;
  restartFromCheckpoint: () => void;
  mainMenu: () => void;
  finishRestart: () => void;
  sensitivityChanged: (value: number) => void;
  reduceMotionChanged: (on: boolean) => void;
}

export type Screen = 'menu' | 'pause' | 'finish' | 'none';

const SETTINGS_KEY = 'rooftop-flow-settings';

export interface Settings { sensitivity: number; reduceMotion: boolean; }

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Settings>;
      return { sensitivity: clampNum(s.sensitivity, 0.3, 3, 1), reduceMotion: !!s.reduceMotion };
    }
  } catch { /* ignore corrupt settings */ }
  return { sensitivity: 1, reduceMotion: false };
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

/** Start menu, controls, settings, pause and finish overlays. */
export class Menu {
  private overlays = {
    menu: el('menu'),
    pause: el('pause'),
    finish: el('finish'),
    clickHint: el('click-hint'),
  };
  private sections = {
    main: el('menu-main'),
    controls: el('menu-controls'),
    settings: el('menu-settings'),
  };

  constructor(cb: MenuCallbacks, settings: Settings) {
    const sens = el('sens') as HTMLInputElement;
    const sensOut = el('sens-out');
    const reduce = el('reduce-motion') as HTMLInputElement;
    sens.value = String(settings.sensitivity);
    sensOut.textContent = settings.sensitivity.toFixed(2);
    reduce.checked = settings.reduceMotion;
    sens.addEventListener('input', () => {
      const v = parseFloat(sens.value);
      sensOut.textContent = v.toFixed(2);
      cb.sensitivityChanged(v);
    });
    reduce.addEventListener('change', () => cb.reduceMotionChanged(reduce.checked));

    el('btn-start').addEventListener('click', () => cb.start());
    el('btn-controls').addEventListener('click', () => this.section('controls'));
    el('btn-settings').addEventListener('click', () => this.section('settings'));
    el('btn-controls-back').addEventListener('click', () => this.section('main'));
    el('btn-settings-back').addEventListener('click', () => this.section('main'));

    el('btn-resume').addEventListener('click', () => cb.resume());
    el('btn-pause-restart').addEventListener('click', () => cb.restartFromCheckpoint());
    el('btn-pause-menu').addEventListener('click', () => cb.mainMenu());
    el('btn-finish-restart').addEventListener('click', () => cb.finishRestart());
    el('btn-finish-menu').addEventListener('click', () => cb.mainMenu());
  }

  /** Show exactly one overlay (or none, for active play). */
  show(screen: Screen): void {
    this.overlays.menu.classList.toggle('hidden', screen !== 'menu');
    this.overlays.pause.classList.toggle('hidden', screen !== 'pause');
    this.overlays.finish.classList.toggle('hidden', screen !== 'finish');
    if (screen === 'menu') this.section('main');
  }

  showClickHint(on: boolean): void { this.overlays.clickHint.classList.toggle('hidden', !on); }

  setMenuBest(text: string): void { el('menu-best').textContent = text; }

  setFinish(time: string, best: string): void {
    el('finish-time').textContent = time;
    el('finish-best').textContent = best;
  }

  private section(name: 'main' | 'controls' | 'settings'): void {
    for (const key of Object.keys(this.sections) as (keyof typeof this.sections)[]) {
      this.sections[key].classList.toggle('hidden', key !== name);
    }
  }
}

function el(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node;
}
