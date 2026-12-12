/**
 * Menus and full-screen overlays: loading, main menu, controls, settings,
 * pause and the finish screen.
 */

import { Settings } from '../core/Settings';
import { formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onRestartCheckpoint: () => void;
  onQuitToMenu: () => void;
  onSettingsChanged: () => void;
}

const CONTROLS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Mouse'], 'Look around'],
  [['Shift'], 'Sprint — and auto-vault low obstacles'],
  [['Space'], 'Jump · wall-jump · pull up onto a ledge'],
  [['Ctrl'], 'Slide (hold while landing from a height to roll)'],
  [['E'], 'Vault the obstacle in front of you'],
  [['R'], 'Restart from the last checkpoint'],
  [['Esc'], 'Pause / release the mouse'],
];

export class Menu {
  private readonly root: HTMLDivElement;
  private readonly loading: HTMLDivElement;
  private readonly loadingFill: HTMLDivElement;
  private readonly main: HTMLDivElement;
  private readonly controls: HTMLDivElement;
  private readonly pause: HTMLDivElement;
  private readonly finish: HTMLDivElement;

  constructor(parent: HTMLElement, private readonly settings: Settings, private readonly cb: MenuCallbacks) {
    const root = document.createElement('div');
    root.id = 'menus';
    root.style.position = 'absolute';
    root.style.inset = '0';
    root.style.pointerEvents = 'none';
    root.innerHTML = this.template();
    parent.appendChild(root);
    this.root = root;

    const q = <T extends HTMLElement>(sel: string): T => root.querySelector(sel) as T;
    this.loading = q('#screen-loading');
    this.loadingFill = q('#loading-fill');
    this.main = q('#screen-main');
    this.controls = q('#screen-controls');
    this.pause = q('#screen-pause');
    this.finish = q('#screen-finish');

    this.wire();
    this.syncSettings();
  }

  private template(): string {
    const keys = CONTROLS.map(([ks, desc]) =>
      `<dt>${ks.map((k) => `<kbd>${k}</kbd>`).join('')}</dt><dd>${desc}</dd>`).join('');

    const settingsBlock = (prefix: string) => `
      <div class="settings">
        <div class="setting">
          <label>Mouse sensitivity</label>
          <span class="value" id="${prefix}-sens-val">1.00</span>
          <div class="control"><input type="range" id="${prefix}-sens" min="0.2" max="3" step="0.05"></div>
        </div>
        <div class="setting">
          <label>Camera motion</label>
          <span class="value" id="${prefix}-motion-val">100%</span>
          <div class="control"><input type="range" id="${prefix}-motion" min="0" max="1" step="0.05"></div>
        </div>
        <div class="setting">
          <label>Volume</label>
          <span class="value" id="${prefix}-vol-val">70%</span>
          <div class="control"><input type="range" id="${prefix}-vol" min="0" max="1" step="0.05"></div>
        </div>
        <div class="btn-row">
          <button class="toggle" id="${prefix}-quality"><span class="dot"></span>Bloom &amp; high quality</button>
          <button class="toggle" id="${prefix}-fps"><span class="dot"></span>Show FPS</button>
        </div>
      </div>`;

    return `
      <div class="screen loading" id="screen-loading">
        <div class="lbl">Building the city</div>
        <div class="track"><div class="fill" id="loading-fill"></div></div>
      </div>

      <div class="screen" id="screen-main" hidden>
        <div class="menu-backdrop"></div>
        <div class="menu-panel">
          <div class="title-block">
            <h1 class="title">Rooftop<br><span class="accent">Flow</span></h1>
            <div class="title-rule"></div>
            <p class="tagline">First-person parkour · one route · one clock</p>
          </div>
          <div class="menu-rows">
            <button class="btn primary" id="btn-start">Start run</button>
            <button class="btn" id="btn-controls">Controls</button>
          </div>
          ${settingsBlock('m')}
        </div>
        <div class="footnote">Mouse look uses pointer lock · Esc releases the mouse</div>
      </div>

      <div class="screen" id="screen-controls" hidden>
        <div class="menu-backdrop light"></div>
        <div class="menu-panel">
          <div class="sheet">
            <h2>Controls</h2>
            <dl class="keylist">${keys}</dl>
          </div>
          <div class="sheet">
            <h2>How to run the route</h2>
            <dl class="keylist">
              <dt><kbd>Red</kbd></dt><dd>Anything red is part of the route: ramps, ducts, walls, the finish gate.</dd>
              <dt><kbd>Flow</kbd></dt><dd>Sliding and vaulting keep your speed. Stopping loses it.</dd>
              <dt><kbd>Walls</kbd></dt><dd>Sprint off an edge beside a red wall holding <kbd>W</kbd> to run along it.</dd>
            </dl>
          </div>
          <div class="btn-row"><button class="btn" id="btn-controls-back">Back</button></div>
        </div>
      </div>

      <div class="screen" id="screen-pause" hidden>
        <div class="menu-backdrop light"></div>
        <div class="menu-panel">
          <div class="title-block">
            <h1 class="title" style="font-size:clamp(38px,6vw,70px)">Paused</h1>
            <div class="title-rule"></div>
          </div>
          <div class="menu-rows">
            <button class="btn primary" id="btn-resume">Resume</button>
            <button class="btn" id="btn-restart-cp">Restart from checkpoint</button>
            <button class="btn" id="btn-restart-run">Restart run</button>
            <button class="btn ghost" id="btn-quit">Back to menu</button>
          </div>
          ${settingsBlock('p')}
        </div>
      </div>

      <div class="screen" id="screen-finish" hidden>
        <div class="menu-backdrop"></div>
        <div class="menu-panel">
          <div class="result">
            <div class="kicker">Route complete</div>
            <h2>Level<br>Complete</h2>
            <div class="times">
              <div class="time-cell">
                <div class="k">Your time</div>
                <div class="v" id="finish-time">0:00<small>.00</small></div>
              </div>
              <div class="time-cell">
                <div class="k">Best time</div>
                <div class="v best" id="finish-best">—</div>
              </div>
              <div class="time-cell">
                <div class="k">Falls</div>
                <div class="v" id="finish-deaths">0</div>
              </div>
            </div>
            <div class="record" id="finish-record" style="visibility:hidden">New personal best</div>
            <div class="menu-rows">
              <button class="btn primary" id="btn-again">Run it again</button>
              <button class="btn ghost" id="btn-finish-menu">Back to menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private wire(): void {
    const on = (id: string, fn: () => void) => {
      const el = this.root.querySelector<HTMLElement>(`#${id}`);
      el?.addEventListener('click', fn);
    };

    on('btn-start', () => this.cb.onStart());
    on('btn-controls', () => { this.show('controls'); });
    on('btn-controls-back', () => { this.show('main'); });
    on('btn-resume', () => this.cb.onResume());
    on('btn-restart-cp', () => this.cb.onRestartCheckpoint());
    on('btn-restart-run', () => this.cb.onRestartRun());
    on('btn-quit', () => this.cb.onQuitToMenu());
    on('btn-again', () => this.cb.onRestartRun());
    on('btn-finish-menu', () => this.cb.onQuitToMenu());

    for (const prefix of ['m', 'p']) {
      const sens = this.root.querySelector<HTMLInputElement>(`#${prefix}-sens`)!;
      const motion = this.root.querySelector<HTMLInputElement>(`#${prefix}-motion`)!;
      const vol = this.root.querySelector<HTMLInputElement>(`#${prefix}-vol`)!;
      sens.addEventListener('input', () => { this.settings.sensitivity = Number(sens.value); this.syncSettings(); });
      motion.addEventListener('input', () => { this.settings.cameraMotion = Number(motion.value); this.syncSettings(); });
      vol.addEventListener('input', () => { this.settings.volume = Number(vol.value); this.syncSettings(); });

      const quality = this.root.querySelector<HTMLElement>(`#${prefix}-quality`)!;
      quality.addEventListener('click', () => { this.settings.highQuality = !this.settings.highQuality; this.syncSettings(); });
      const fps = this.root.querySelector<HTMLElement>(`#${prefix}-fps`)!;
      fps.addEventListener('click', () => { this.settings.showFps = !this.settings.showFps; this.syncSettings(); });
    }
  }

  private syncSettings(): void {
    for (const prefix of ['m', 'p']) {
      const set = <T extends HTMLElement>(id: string): T | null => this.root.querySelector<T>(`#${prefix}-${id}`);
      const sens = set<HTMLInputElement>('sens');
      const motion = set<HTMLInputElement>('motion');
      const vol = set<HTMLInputElement>('vol');
      if (sens) sens.value = String(this.settings.sensitivity);
      if (motion) motion.value = String(this.settings.cameraMotion);
      if (vol) vol.value = String(this.settings.volume);
      const sv = set('sens-val'); if (sv) sv.textContent = this.settings.sensitivity.toFixed(2);
      const mv = set('motion-val'); if (mv) mv.textContent = `${Math.round(this.settings.cameraMotion * 100)}%`;
      const vv = set('vol-val'); if (vv) vv.textContent = `${Math.round(this.settings.volume * 100)}%`;
      const quality = set('quality'); if (quality) quality.dataset.on = String(this.settings.highQuality);
      const fps = set('fps'); if (fps) fps.dataset.on = String(this.settings.showFps);
    }
    this.cb.onSettingsChanged();
  }

  setLoadingProgress(t: number): void {
    this.loadingFill.style.width = `${Math.round(t * 100)}%`;
  }

  show(screen: 'loading' | 'main' | 'controls' | 'pause' | 'finish' | 'none'): void {
    const map: Record<string, HTMLDivElement> = {
      loading: this.loading, main: this.main, controls: this.controls,
      pause: this.pause, finish: this.finish,
    };
    for (const [key, el] of Object.entries(map)) {
      const active = key === screen;
      el.hidden = !active;
      el.classList.toggle('hidden', !active);
    }
    this.root.style.pointerEvents = screen === 'none' ? 'none' : 'auto';
  }

  showFinish(time: number, best: number | null, deaths: number, record: boolean): void {
    const t = formatTime(time);
    const timeEl = this.root.querySelector('#finish-time')!;
    timeEl.innerHTML = `${t.main}<small>${t.ms}</small>`;
    const bestEl = this.root.querySelector('#finish-best')!;
    if (best !== null) {
      const bt = formatTime(best);
      bestEl.innerHTML = `${bt.main}<small>${bt.ms}</small>`;
    } else {
      bestEl.textContent = '—';
    }
    this.root.querySelector('#finish-deaths')!.textContent = String(deaths);
    (this.root.querySelector('#finish-record') as HTMLElement).style.visibility = record ? 'visible' : 'hidden';
    this.show('finish');
  }

  dispose(): void {
    this.root.remove();
  }
}
