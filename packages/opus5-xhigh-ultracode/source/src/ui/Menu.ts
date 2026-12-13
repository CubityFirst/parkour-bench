import { formatTime } from '../game/GameState';
import { DEFAULT_SETTINGS, type GameSettings } from '../game/Settings';
import { SECTIONS } from '../world/levelData';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onRestartCheckpoint: () => void;
  onMainMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

type ScreenName = 'main' | 'controls' | 'settings' | 'pause' | 'finish' | null;

const CONTROLS: Array<[string, string]> = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump  -  hold for height, tap for a short hop'],
  ['Ctrl / C', 'Slide  -  at speed, slides under low obstacles'],
  ['E', 'Vault over a red obstacle'],
  ['Space (on a wall)', 'Jump off during a wall run'],
  ['R', 'Restart from the last checkpoint'],
  ['Esc', 'Pause and release the mouse'],
];

/** Full-screen panels: main menu, controls, settings, pause and results. */
export class Menu {
  readonly root = document.createElement('div');
  private screens = new Map<Exclude<ScreenName, null>, HTMLElement>();
  private current: ScreenName = null;
  private settings: GameSettings;

  constructor(
    parent: HTMLElement,
    settings: GameSettings,
    private readonly cb: MenuCallbacks,
  ) {
    this.settings = settings;
    this.root.style.position = 'absolute';
    this.root.style.inset = '0';
    parent.appendChild(this.root);
    this.buildMain();
    this.buildControls();
    this.buildSettings();
    this.buildPause();
    this.buildFinish();
  }

  private screen(name: Exclude<ScreenName, null>, html: string): HTMLElement {
    const el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = `<div class="inner">${html}</div>`;
    this.root.appendChild(el);
    this.screens.set(name, el);
    return el;
  }

  private buildMain(): void {
    const el = this.screen(
      'main',
      `
      <div class="brand"><span class="mark"></span></div>
      <h1 class="title">Rooftop<br /><em>Flow</em></h1>
      <p class="tagline">First-person parkour across a white city</p>
      <div class="section-list">
        ${SECTIONS.map((s, i) => `<span><b>${String(i + 1).padStart(2, '0')}</b>${s}</span>`).join('')}
      </div>
      <button class="btn primary" data-act="start">Start run</button>
      <button class="btn" data-act="controls">Controls</button>
      <button class="btn" data-act="settings">Settings</button>
      <p class="footnote">
        Best time is stored in this browser.<br />
        Click the page to capture the mouse  -  press ESC to release it.
      </p>
    `,
    );
    el.querySelector('[data-act="start"]')!.addEventListener('click', () => this.cb.onStart());
    el.querySelector('[data-act="controls"]')!.addEventListener('click', () => this.show('controls'));
    el.querySelector('[data-act="settings"]')!.addEventListener('click', () => this.show('settings'));
  }

  private buildControls(): void {
    const el = this.screen(
      'controls',
      `
      <h2 class="panel-title">Controls</h2>
      <p class="panel-sub">Chain moves to keep your speed</p>
      <dl class="keys">
        ${CONTROLS.map(([k, v]) => `<dt><span class="kbd">${k}</span></dt><dd>${v}</dd>`).join('')}
      </dl>
      <p class="footnote">
        Sprinting makes jumps longer  -  speed is distance.<br />
        Sliding keeps the speed you entered with, so slide before a long gap.<br />
        Jump towards a red wall while moving fast to start a wall run.<br />
        Falling short of a ledge? Hold forward  -  you will grab and pull up.
      </p>
      <button class="btn" data-act="back">Back</button>
    `,
    );
    el.querySelector('[data-act="back"]')!.addEventListener('click', () => this.show('main'));
  }

  private sliderRow(
    key: string,
    label: string,
    min: number,
    max: number,
    stepSize: number,
    format: (v: number) => string,
  ): string {
    const value = (this.settings as unknown as Record<string, number>)[key];
    return `
      <div class="row">
        <span class="key">${label}</span>
        <span class="ctl">
          <input type="range" min="${min}" max="${max}" step="${stepSize}" value="${value}" data-set="${key}" />
          <span class="num" data-num="${key}">${format(value)}</span>
        </span>
      </div>`;
  }

  private toggleRow(key: string, label: string): string {
    const value = (this.settings as unknown as Record<string, boolean>)[key];
    return `
      <div class="row">
        <span class="key">${label}</span>
        <span class="ctl">
          <button class="toggle" data-toggle="${key}" aria-pressed="${value}"><i></i></button>
        </span>
      </div>`;
  }

  private buildSettings(): void {
    const el = this.screen(
      'settings',
      `
      <h2 class="panel-title">Settings</h2>
      <p class="panel-sub">Saved in this browser</p>
      <div class="rows">
        ${this.sliderRow('sensitivity', 'Mouse sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2))}
        ${this.sliderRow('cameraMotion', 'Camera motion', 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`)}
        ${this.sliderRow('fov', 'Field of view', 65, 100, 1, (v) => `${Math.round(v)}`)}
        ${this.sliderRow('volume', 'Volume', 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`)}
        ${this.toggleRow('invertY', 'Invert look')}
        ${this.toggleRow('autoSprint', 'Always sprint')}
        ${this.toggleRow('bloom', 'Bloom')}
        ${this.toggleRow('showSpeed', 'Speed readout')}
      </div>
      <button class="btn" data-act="back">Back</button>
      <button class="btn ghost" data-act="reset">Reset to defaults</button>
    `,
    );

    el.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement;
      const key = target.dataset.set;
      if (!key) return;
      (this.settings as unknown as Record<string, number>)[key] = Number(target.value);
      this.refreshNumbers(el);
      this.cb.onSettingsChange(this.settings);
    });
    el.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest('[data-toggle]') as HTMLElement | null;
      if (!target) return;
      const key = target.dataset.toggle!;
      const record = this.settings as unknown as Record<string, boolean>;
      record[key] = !record[key];
      target.setAttribute('aria-pressed', String(record[key]));
      this.cb.onSettingsChange(this.settings);
    });
    el.querySelector('[data-act="back"]')!.addEventListener('click', () => {
      this.show(this.returnTo);
    });
    el.querySelector('[data-act="reset"]')!.addEventListener('click', () => {
      Object.assign(this.settings, DEFAULT_SETTINGS);
      this.syncSettingsUI(el);
      this.cb.onSettingsChange(this.settings);
    });
  }

  private returnTo: Exclude<ScreenName, null> = 'main';

  private refreshNumbers(el: HTMLElement): void {
    const fmt: Record<string, (v: number) => string> = {
      sensitivity: (v) => v.toFixed(2),
      cameraMotion: (v) => `${Math.round(v * 100)}%`,
      fov: (v) => `${Math.round(v)}`,
      volume: (v) => `${Math.round(v * 100)}%`,
    };
    el.querySelectorAll<HTMLElement>('[data-num]').forEach((span) => {
      const key = span.dataset.num!;
      const value = (this.settings as unknown as Record<string, number>)[key];
      span.textContent = (fmt[key] ?? String)(value);
    });
  }

  private syncSettingsUI(el: HTMLElement): void {
    el.querySelectorAll<HTMLInputElement>('[data-set]').forEach((input) => {
      input.value = String((this.settings as unknown as Record<string, number>)[input.dataset.set!]);
    });
    el.querySelectorAll<HTMLElement>('[data-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String((this.settings as unknown as Record<string, boolean>)[btn.dataset.toggle!]));
    });
    this.refreshNumbers(el);
  }

  private buildPause(): void {
    const el = this.screen(
      'pause',
      `
      <h2 class="panel-title">Paused</h2>
      <p class="panel-sub">The run clock is stopped</p>
      <button class="btn primary" data-act="resume">Resume</button>
      <button class="btn" data-act="checkpoint">Restart from checkpoint</button>
      <button class="btn" data-act="restart">Restart run</button>
      <button class="btn" data-act="settings">Settings</button>
      <button class="btn ghost" data-act="menu">Main menu</button>
    `,
    );
    el.querySelector('[data-act="resume"]')!.addEventListener('click', () => this.cb.onResume());
    el.querySelector('[data-act="checkpoint"]')!.addEventListener('click', () => this.cb.onRestartCheckpoint());
    el.querySelector('[data-act="restart"]')!.addEventListener('click', () => this.cb.onRestartRun());
    el.querySelector('[data-act="settings"]')!.addEventListener('click', () => {
      this.returnTo = 'pause';
      this.show('settings');
    });
    el.querySelector('[data-act="menu"]')!.addEventListener('click', () => this.cb.onMainMenu());
  }

  private buildFinish(): void {
    const el = this.screen(
      'finish',
      `
      <div class="badge" data-badge style="display:none">New best time</div>
      <h2 class="title">Level<br /><em>Complete</em></h2>
      <div class="result">
        <div class="block"><div class="k">Your time</div><div class="v" data-time>00:00.000</div></div>
        <div class="block"><div class="k">Best time</div><div class="v best" data-best>--:--.---</div></div>
      </div>
      <button class="btn primary" data-act="restart">Run it again</button>
      <button class="btn ghost" data-act="menu">Main menu</button>
      <p class="footnote" data-stats></p>
    `,
    );
    el.querySelector('[data-act="restart"]')!.addEventListener('click', () => this.cb.onRestartRun());
    el.querySelector('[data-act="menu"]')!.addEventListener('click', () => this.cb.onMainMenu());
  }

  showFinish(time: number, best: number | null, isBest: boolean, respawns: number): void {
    const el = this.screens.get('finish')!;
    (el.querySelector('[data-time]') as HTMLElement).textContent = formatTime(time);
    (el.querySelector('[data-best]') as HTMLElement).textContent = best !== null ? formatTime(best) : '--:--.---';
    (el.querySelector('[data-badge]') as HTMLElement).style.display = isBest ? 'inline-block' : 'none';
    (el.querySelector('[data-stats]') as HTMLElement).textContent = `${respawns} respawn${respawns === 1 ? '' : 's'} on this run`;
    this.show('finish');
  }

  show(name: ScreenName): void {
    this.current = name;
    for (const [key, el] of this.screens) el.classList.toggle('open', key === name);
    if (name === 'main') this.returnTo = 'main';
    if (name === 'settings') this.syncSettingsUI(this.screens.get('settings')!);
  }

  hide(): void {
    this.show(null);
  }

  get isOpen(): boolean {
    return this.current !== null;
  }

  showPause(): void {
    this.returnTo = 'pause';
    this.show('pause');
  }
}
