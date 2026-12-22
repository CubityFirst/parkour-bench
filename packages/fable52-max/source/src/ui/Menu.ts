/**
 * Menus: the title screen (start, controls, settings), the pause screen and the finish
 * screen. Plain DOM; all markup here is static text, values are filled in with
 * `textContent`.
 */
import { formatTime } from '../core/math.ts';
import { FOV_MAX, FOV_MIN, SENSITIVITY_MAX, SENSITIVITY_MIN } from '../core/Settings.ts';
import type { QualitySetting, Settings } from '../core/Settings.ts';

export interface SectionResult {
  index: number;
  name: string;
  time: number;
  /** Difference to the same section of the previous best run, if any. */
  delta: number | null;
}

export interface FinishResult {
  time: number;
  previousBest: number | null;
  newBest: boolean;
  sections: SectionResult[];
  falls: number;
  resets: number;
  /** m/s */
  topSpeed: number;
}

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuit(): void;
  onSettingsChanged(): void;
  onClick(): void;
}

const CONTROLS: Array<[string[], string]> = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['MOUSE'], 'Look'],
  [['SHIFT'], 'Sprint'],
  [['SPACE'], 'Jump - hold for height'],
  [['CTRL', 'C'], 'Slide'],
  [['E'], 'Vault, climb, grab the line'],
  [['R'], 'Restart from checkpoint'],
  [['ESC'], 'Pause'],
];

function controlsMarkup(): string {
  return CONTROLS.map(
    ([keys, label]) =>
      `<div class="control"><span class="control-keys">${keys.map((k) => `<kbd class="key">${k}</kbd>`).join('')}</span><span>${label}</span></div>`,
  ).join('');
}

/** One block of settings controls. Two instances exist (title screen and pause screen). */
class SettingsForm {
  readonly root: HTMLElement;
  private readonly onChange: () => void;
  private readonly refreshers: Array<() => void> = [];

  constructor(parent: HTMLElement, settings: Settings, onChange: () => void, compact: boolean) {
    this.onChange = onChange;
    this.root = document.createElement('div');
    this.root.className = 'settings';
    parent.appendChild(this.root);

    this.slider('Mouse sensitivity', SENSITIVITY_MIN, SENSITIVITY_MAX, 0.05, () => settings.sensitivity, (v) => (settings.sensitivity = v), (v) => `${v.toFixed(2)}×`);
    this.toggle('Reduce camera motion', () => settings.reduceMotion, (v) => (settings.reduceMotion = v));
    this.slider('Field of view', FOV_MIN, FOV_MAX, 1, () => settings.fov, (v) => (settings.fov = v), (v) => `${Math.round(v)}°`);
    this.slider('Volume', 0, 1, 0.01, () => settings.volume, (v) => (settings.volume = v), (v) => `${Math.round(v * 100)}%`);
    this.toggle('Invert mouse Y', () => settings.invertY, (v) => (settings.invertY = v));
    if (!compact) {
      this.select(
        'Graphics',
        [
          ['auto', 'Auto'],
          ['high', 'High'],
          ['medium', 'Medium'],
          ['low', 'Low'],
        ],
        () => settings.quality,
        (v) => (settings.quality = v as QualitySetting),
      );
      this.toggle('Fullscreen while running', () => settings.fullscreen, (v) => (settings.fullscreen = v));
    }
  }

  refresh(): void {
    for (const r of this.refreshers) r();
  }

  private row(label: string): { row: HTMLLabelElement; value: HTMLSpanElement } {
    const row = document.createElement('label');
    row.className = 'setting';
    const name = document.createElement('span');
    name.className = 'setting-name';
    name.textContent = label;
    row.appendChild(name);
    const value = document.createElement('span');
    value.className = 'setting-value';
    this.root.appendChild(row);
    return { row, value };
  }

  private slider(label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void, format: (v: number) => string): void {
    const { row, value } = this.row(label);
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    row.appendChild(input);
    row.appendChild(value);
    const paint = (): void => {
      const v = get();
      input.value = String(v);
      value.textContent = format(v);
      input.style.setProperty('--fill', `${(((v - min) / (max - min)) * 100).toFixed(1)}%`);
    };
    input.addEventListener('input', () => {
      set(Number(input.value));
      paint();
      this.onChange();
    });
    this.refreshers.push(paint);
    paint();
  }

  private toggle(label: string, get: () => boolean, set: (v: boolean) => void): void {
    const { row } = this.row(label);
    row.classList.add('setting-toggle');
    const input = document.createElement('input');
    input.type = 'checkbox';
    const knob = document.createElement('span');
    knob.className = 'switch';
    row.appendChild(input);
    row.appendChild(knob);
    const paint = (): void => {
      input.checked = get();
    };
    input.addEventListener('change', () => {
      set(input.checked);
      this.onChange();
    });
    this.refreshers.push(paint);
    paint();
  }

  private select(label: string, options: Array<[string, string]>, get: () => string, set: (v: string) => void): void {
    const { row } = this.row(label);
    const input = document.createElement('select');
    for (const [v, text] of options) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = text;
      input.appendChild(o);
    }
    row.appendChild(input);
    const paint = (): void => {
      input.value = get();
    };
    input.addEventListener('change', () => {
      set(input.value);
      this.onChange();
    });
    this.refreshers.push(paint);
    paint();
  }
}

export class Menu {
  private readonly main: HTMLElement;
  private readonly pause: HTMLElement;
  private readonly finish: HTMLElement;
  private readonly startButton: HTMLButtonElement;
  private readonly bestValue: HTMLElement;
  private readonly bestRow: HTMLElement;
  private readonly status: HTMLElement;
  private readonly resumeButton: HTMLButtonElement;
  private readonly pauseNote: HTMLElement;
  private readonly againButton: HTMLButtonElement;
  private readonly mainSettings: SettingsForm;
  private readonly pauseSettings: SettingsForm;
  private readonly cb: MenuCallbacks;
  private current: 'main' | 'pause' | 'finish' | null = null;

  constructor(parent: HTMLElement, settings: Settings, cb: MenuCallbacks) {
    this.cb = cb;

    // ---------------------------------------------------------------- title screen
    this.main = document.createElement('section');
    this.main.className = 'screen menu hidden';
    this.main.innerHTML = `
      <div class="menu-veil"></div>
      <div class="menu-left">
        <header class="brand">
          <span class="brand-mark" aria-hidden="true"></span>
          <h1>PARAPET</h1>
          <p class="brand-sub">ROOFTOP TIME TRIAL</p>
        </header>
        <div class="menu-run">
          <p class="course"><span>COURSE 01</span>MERIDIAN HEIGHTS</p>
          <button type="button" class="btn primary" data-act="start" disabled>
            <span class="btn-label">LOADING</span><span class="btn-arrow" aria-hidden="true"></span>
          </button>
          <p class="best-row"><span>BEST</span><b data-ref="best">-:--.--</b></p>
          <p class="menu-status" data-ref="status"></p>
        </div>
        <p class="menu-foot">Six sections, one line across the roofs. Follow the red and keep your speed.</p>
      </div>
      <aside class="panel">
        <h2>CONTROLS</h2>
        <div class="controls">${controlsMarkup()}</div>
        <h2>SETTINGS</h2>
        <div data-ref="settings"></div>
      </aside>`;
    parent.appendChild(this.main);
    this.startButton = this.main.querySelector<HTMLButtonElement>('[data-act="start"]')!;
    this.bestValue = this.main.querySelector<HTMLElement>('[data-ref="best"]')!;
    this.bestRow = this.main.querySelector<HTMLElement>('.best-row')!;
    this.status = this.main.querySelector<HTMLElement>('[data-ref="status"]')!;
    this.mainSettings = new SettingsForm(this.main.querySelector<HTMLElement>('[data-ref="settings"]')!, settings, () => this.changed(), false);
    this.startButton.addEventListener('click', () => {
      cb.onClick();
      cb.onStart();
    });

    // ---------------------------------------------------------------- pause screen
    this.pause = document.createElement('section');
    this.pause.className = 'screen pause hidden';
    this.pause.innerHTML = `
      <div class="card">
        <p class="eyebrow">MERIDIAN HEIGHTS</p>
        <h2>PAUSED</h2>
        <div class="card-actions">
          <button type="button" class="btn primary" data-act="resume"><span class="btn-label">RESUME</span><span class="btn-arrow" aria-hidden="true"></span></button>
          <button type="button" class="btn" data-act="checkpoint">RESTART FROM CHECKPOINT</button>
          <button type="button" class="btn" data-act="restart">RESTART RUN</button>
          <button type="button" class="btn" data-act="quit">MAIN MENU</button>
        </div>
        <p class="card-note" data-ref="note"></p>
        <div data-ref="settings"></div>
      </div>`;
    parent.appendChild(this.pause);
    this.resumeButton = this.pause.querySelector<HTMLButtonElement>('[data-act="resume"]')!;
    this.pauseNote = this.pause.querySelector<HTMLElement>('[data-ref="note"]')!;
    this.pauseSettings = new SettingsForm(this.pause.querySelector<HTMLElement>('[data-ref="settings"]')!, settings, () => this.changed(), true);
    this.bind(this.pause, 'resume', cb.onResume);
    this.bind(this.pause, 'checkpoint', cb.onRestartCheckpoint);
    this.bind(this.pause, 'restart', cb.onRestartRun);
    this.bind(this.pause, 'quit', cb.onQuit);

    // --------------------------------------------------------------- finish screen
    this.finish = document.createElement('section');
    this.finish.className = 'screen finish hidden';
    this.finish.innerHTML = `
      <div class="card wide">
        <p class="eyebrow">COURSE 01 · MERIDIAN HEIGHTS</p>
        <h2>LEVEL COMPLETE</h2>
        <div class="result">
          <span class="result-time" data-ref="time">0:00.00</span>
          <span class="result-tag" data-ref="tag"></span>
        </div>
        <p class="result-best" data-ref="bestline"></p>
        <div class="splits" data-ref="splits"></div>
        <p class="result-stats" data-ref="stats"></p>
        <div class="card-actions row">
          <button type="button" class="btn primary" data-act="again"><span class="btn-label">RESTART</span><span class="btn-arrow" aria-hidden="true"></span></button>
          <button type="button" class="btn" data-act="quit">MAIN MENU</button>
        </div>
      </div>`;
    parent.appendChild(this.finish);
    this.againButton = this.finish.querySelector<HTMLButtonElement>('[data-act="again"]')!;
    this.bind(this.finish, 'again', cb.onRestartRun);
    this.bind(this.finish, 'quit', cb.onQuit);

    // Enter starts / restarts from the keyboard.
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.code !== 'Enter') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'SELECT')) return;
      if (this.current === 'main' && !this.startButton.disabled) this.startButton.click();
      else if (this.current === 'finish') this.againButton.click();
      else if (this.current === 'pause') this.resumeButton.click();
    });
  }

  private bind(root: HTMLElement, action: string, handler: () => void): void {
    root.querySelector<HTMLButtonElement>(`[data-act="${action}"]`)!.addEventListener('click', () => {
      this.cb.onClick();
      handler();
    });
  }

  private changed(): void {
    this.mainSettings.refresh();
    this.pauseSettings.refresh();
    this.cb.onSettingsChanged();
  }

  private show(which: 'main' | 'pause' | 'finish' | null): void {
    this.current = which;
    this.main.classList.toggle('hidden', which !== 'main');
    this.pause.classList.toggle('hidden', which !== 'pause');
    this.finish.classList.toggle('hidden', which !== 'finish');
    if (which === null) {
      const active = document.activeElement as HTMLElement | null;
      active?.blur?.();
    }
  }

  get visible(): 'main' | 'pause' | 'finish' | null {
    return this.current;
  }

  /** The world is built and the first frame has rendered. */
  setReady(): void {
    this.startButton.disabled = false;
    this.startButton.querySelector('.btn-label')!.textContent = 'RUN';
    if (this.current === 'main') this.startButton.focus({ preventScroll: true });
  }

  setStatus(text: string): void {
    this.status.textContent = text;
  }

  showMain(best: number | null): void {
    this.bestValue.textContent = best === null ? '-:--.--' : formatTime(best);
    this.bestRow.classList.toggle('empty', best === null);
    this.mainSettings.refresh();
    this.show('main');
    if (!this.startButton.disabled) this.startButton.focus({ preventScroll: true });
  }

  showPause(note = ''): void {
    this.pauseNote.textContent = note;
    this.pauseSettings.refresh();
    this.show('pause');
    this.resumeButton.focus({ preventScroll: true });
  }

  setPauseNote(note: string): void {
    this.pauseNote.textContent = note;
  }

  showFinish(result: FinishResult): void {
    const q = <T extends HTMLElement>(ref: string): T => this.finish.querySelector<T>(`[data-ref="${ref}"]`)!;
    q('time').textContent = formatTime(result.time);
    const tag = q('tag');
    tag.textContent = result.newBest ? (result.previousBest === null ? 'FIRST FINISH' : 'NEW BEST') : '';
    tag.classList.toggle('show', result.newBest);

    const bestLine = q('bestline');
    if (result.previousBest === null) {
      bestLine.textContent = 'Best time saved.';
    } else {
      const diff = result.time - result.previousBest;
      const sign = diff <= 0 ? '−' : '+';
      bestLine.textContent = `${result.newBest ? 'Previous best' : 'Best'}  ${formatTime(result.previousBest)}   (${sign}${Math.abs(diff).toFixed(2)})`;
    }

    const splits = q('splits');
    splits.textContent = '';
    for (const s of result.sections) {
      const row = document.createElement('div');
      row.className = 'split';
      const idx = document.createElement('span');
      idx.className = 'split-index';
      idx.textContent = s.index.toString().padStart(2, '0');
      const name = document.createElement('span');
      name.className = 'split-name';
      name.textContent = s.name;
      const time = document.createElement('span');
      time.className = 'split-time';
      time.textContent = formatTime(s.time);
      const delta = document.createElement('span');
      delta.className = 'split-delta';
      if (s.delta !== null) {
        const sign = s.delta <= 0 ? '−' : '+';
        delta.textContent = `${sign}${Math.abs(s.delta).toFixed(2)}`;
        delta.classList.add(s.delta <= 0 ? 'ahead' : 'behind');
      }
      row.append(idx, name, time, delta);
      splits.appendChild(row);
    }

    const parts = [`TOP SPEED  ${Math.round(result.topSpeed * 3.6)} km/h`, `FALLS  ${result.falls}`];
    if (result.resets > 0) parts.push(`RESTARTS  ${result.resets}`);
    q('stats').textContent = parts.join('     ');

    this.show('finish');
    this.againButton.focus({ preventScroll: true });
  }

  hide(): void {
    this.show(null);
  }
}
