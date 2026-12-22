import { formatTime, type Settings } from '../game/GameState';

export type Screen = 'none' | 'main' | 'pause' | 'finish' | 'controls';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuit(): void;
  onSettings(settings: Settings): void;
  onFullscreen(): void;
  onUiSound(): void;
}

export interface FinishSummary {
  time: number;
  best: number;
  previousBest: number | null;
  isNewBest: boolean;
  falls: number;
  topSpeed: number;
}

const CONTROLS: [string, string][] = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump · hold for height · leap off a wall'],
  ['C / Ctrl', 'Slide (crouch when slow)'],
  ['E', 'Vault low obstacles · climb ledges'],
  ['R', 'Restart from checkpoint'],
  ['Esc', 'Pause · release the mouse'],
];

const TIPS = [
  'Red marks the line: ducts to vault, slots to slide, walls to run.',
  'Wall-run: jump alongside a red wall and keep holding W. Space leaps off.',
  'Run at a ledge slightly too high and you pull yourself up.',
  'Hold slide as you land to carry your speed into the ground.',
];

/** Builds and switches the full-screen menus: main, controls, pause and finish. */
export class Menu {
  private readonly root: HTMLDivElement;
  private readonly screens = new Map<Screen, HTMLElement>();
  private current: Screen = 'none';
  private controlsReturn: Screen = 'main';
  private settings: Settings;

  constructor(parent: HTMLElement, settings: Settings, private readonly callbacks: MenuCallbacks) {
    this.settings = { ...settings };
    this.root = document.createElement('div');
    this.root.className = 'menus';
    this.root.innerHTML = `
      <section class="screen screen-main" data-screen="main" hidden>
        <div class="panel">
          <p class="eyebrow">ROOFTOP FREERUN</p>
          <h1 class="title"><span>FLEET</span><span class="accent">FOOT</span></h1>
          <p class="tagline">One unbroken line across the skyline. Find it, then run it faster.</p>
          <div class="actions">
            <button class="btn primary" data-action="start">Start Run</button>
            <button class="btn" data-action="controls">Controls</button>
          </div>
          <div class="settings" data-settings></div>
          <p class="best-line" data-best></p>
        </div>
        <button class="corner-btn" data-action="fullscreen">Fullscreen</button>
      </section>

      <section class="screen screen-controls" data-screen="controls" hidden>
        <div class="panel wide">
          <p class="eyebrow">HOW TO RUN</p>
          <h2 class="heading">Controls</h2>
          <dl class="keys">
            ${CONTROLS.map(([k, v]) => `<div><dt>${k.split(' / ').map((p) => `<kbd>${p}</kbd>`).join('<em>or</em>')}</dt><dd>${v}</dd></div>`).join('')}
          </dl>
          <ul class="tips">${TIPS.map((t) => `<li>${t}</li>`).join('')}</ul>
          <div class="actions"><button class="btn primary" data-action="back">Back</button></div>
        </div>
      </section>

      <section class="screen screen-pause" data-screen="pause" hidden>
        <div class="panel">
          <p class="eyebrow">RUN ON HOLD</p>
          <h2 class="heading">Paused</h2>
          <div class="actions column">
            <button class="btn primary" data-action="resume">Resume</button>
            <button class="btn" data-action="checkpoint">Restart from checkpoint</button>
            <button class="btn" data-action="restart">Restart run</button>
            <button class="btn" data-action="controls">Controls</button>
            <button class="btn ghost" data-action="quit">Main menu</button>
          </div>
          <div class="settings" data-settings></div>
          <p class="note" data-pause-note></p>
        </div>
      </section>

      <section class="screen screen-finish" data-screen="finish" hidden>
        <div class="panel">
          <p class="eyebrow" data-finish-tag>RUN FINISHED</p>
          <h2 class="heading big">LEVEL COMPLETE</h2>
          <div class="result">
            <div class="result-main"><span class="hud-label">TIME</span><strong data-finish-time>0:00.00</strong></div>
            <div class="result-side">
              <div><span class="hud-label">BEST</span><b data-finish-best>—</b></div>
              <div><span class="hud-label">FALLS</span><b data-finish-falls>0</b></div>
              <div><span class="hud-label">TOP SPEED</span><b data-finish-speed>0</b></div>
            </div>
          </div>
          <p class="note" data-finish-note></p>
          <div class="actions">
            <button class="btn primary" data-action="restart">Restart</button>
            <button class="btn" data-action="quit">Main menu</button>
          </div>
        </div>
      </section>
    `;
    parent.appendChild(this.root);
    this.root.querySelectorAll<HTMLElement>('[data-screen]').forEach((el) => {
      this.screens.set(el.dataset.screen as Screen, el);
    });
    this.root.querySelectorAll<HTMLElement>('[data-settings]').forEach((el) => this.buildSettings(el));
    this.root.addEventListener('click', this.onClick);
    this.syncSettings();
  }

  private readonly onClick = (e: MouseEvent): void => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!target) return;
    this.callbacks.onUiSound();
    switch (target.dataset.action) {
      case 'start':
        this.callbacks.onStart();
        break;
      case 'controls':
        this.controlsReturn = this.current === 'pause' ? 'pause' : 'main';
        this.show('controls');
        break;
      case 'back':
        this.show(this.controlsReturn);
        break;
      case 'resume':
        this.callbacks.onResume();
        break;
      case 'checkpoint':
        this.callbacks.onRestartCheckpoint();
        break;
      case 'restart':
        this.callbacks.onRestartRun();
        break;
      case 'quit':
        this.callbacks.onQuit();
        break;
      case 'fullscreen':
        this.callbacks.onFullscreen();
        break;
    }
  };

  private buildSettings(host: HTMLElement): void {
    host.innerHTML = `
      <label class="setting">
        <span class="setting-name">Mouse sensitivity</span>
        <input type="range" min="0.2" max="2.5" step="0.05" data-setting="sensitivity" />
        <output data-out="sensitivity"></output>
      </label>
      <label class="setting">
        <span class="setting-name">Volume</span>
        <input type="range" min="0" max="1" step="0.05" data-setting="volume" />
        <output data-out="volume"></output>
      </label>
      <div class="setting">
        <span class="setting-name">Camera motion</span>
        <div class="segmented" role="group" aria-label="Camera motion">
          <button type="button" data-motion="full">Full</button>
          <button type="button" data-motion="reduced">Reduced</button>
        </div>
      </div>
      <div class="setting">
        <span class="setting-name">Sprint</span>
        <div class="segmented" role="group" aria-label="Sprint mode">
          <button type="button" data-sprint="hold">Hold Shift</button>
          <button type="button" data-sprint="auto">Always</button>
        </div>
      </div>
    `;
    host.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const key = input.dataset.setting;
      if (key === 'sensitivity') this.settings.sensitivity = Number(input.value);
      else if (key === 'volume') this.settings.volume = Number(input.value);
      else return;
      this.commit();
    });
    host.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!btn) return;
      if (btn.dataset.motion) this.settings.reducedMotion = btn.dataset.motion === 'reduced';
      else if (btn.dataset.sprint) this.settings.autoSprint = btn.dataset.sprint === 'auto';
      else return;
      this.callbacks.onUiSound();
      this.commit();
    });
  }

  private commit(): void {
    this.syncSettings();
    this.callbacks.onSettings({ ...this.settings });
  }

  /** Mirrors the current settings into every settings block. */
  private syncSettings(): void {
    const s = this.settings;
    this.root.querySelectorAll<HTMLInputElement>('[data-setting="sensitivity"]').forEach((el) => (el.value = String(s.sensitivity)));
    this.root.querySelectorAll<HTMLInputElement>('[data-setting="volume"]').forEach((el) => (el.value = String(s.volume)));
    this.root.querySelectorAll<HTMLElement>('[data-out="sensitivity"]').forEach((el) => (el.textContent = `${s.sensitivity.toFixed(2)}×`));
    this.root.querySelectorAll<HTMLElement>('[data-out="volume"]').forEach((el) => (el.textContent = `${Math.round(s.volume * 100)}%`));
    this.root.querySelectorAll<HTMLElement>('[data-motion]').forEach((el) => {
      const on = (el.dataset.motion === 'reduced') === s.reducedMotion;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    });
    this.root.querySelectorAll<HTMLElement>('[data-sprint]').forEach((el) => {
      const on = (el.dataset.sprint === 'auto') === s.autoSprint;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    });
  }

  get screen(): Screen {
    return this.current;
  }

  show(screen: Screen): void {
    this.current = screen;
    for (const [name, el] of this.screens) el.hidden = name !== screen;
    this.root.classList.toggle('active', screen !== 'none');
    if (screen !== 'none') {
      const first = this.screens.get(screen)?.querySelector<HTMLElement>('.btn.primary');
      first?.focus({ preventScroll: true });
    }
  }

  setBest(best: number | null): void {
    const el = this.root.querySelector<HTMLElement>('[data-best]');
    if (el) el.textContent = best === null ? 'No time set yet' : `Best time  ${formatTime(best)}`;
  }

  setPauseNote(text: string): void {
    const el = this.root.querySelector<HTMLElement>('[data-pause-note]');
    if (el) el.textContent = text;
  }

  setFinish(summary: FinishSummary): void {
    const set = (sel: string, text: string): void => {
      const el = this.root.querySelector<HTMLElement>(sel);
      if (el) el.textContent = text;
    };
    set('[data-finish-time]', formatTime(summary.time));
    set('[data-finish-best]', formatTime(summary.best));
    set('[data-finish-falls]', String(summary.falls));
    set('[data-finish-speed]', `${summary.topSpeed.toFixed(1)} m/s`);
    set('[data-finish-tag]', summary.isNewBest ? 'NEW BEST TIME' : 'RUN FINISHED');
    let note = 'First time on the board. Now go faster.';
    if (summary.previousBest !== null) {
      const delta = summary.time - summary.previousBest;
      note = summary.isNewBest
        ? `${formatTime(Math.abs(delta))} faster than your previous best.`
        : `${formatTime(delta)} off your best.`;
    }
    set('[data-finish-note]', note);
    this.screens.get('finish')?.classList.toggle('new-best', summary.isNewBest);
  }
}
