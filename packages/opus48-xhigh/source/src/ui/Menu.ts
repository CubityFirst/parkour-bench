import { formatTime } from '../game/GameState';

export interface Settings {
  sensitivity: number;
  reduceMotion: boolean;
  volume: number;
}

const SETTINGS_KEY = 'rooftop-flow.settings';

const CONTROLS_HTML = `
  <div class="controls-list">
    <div class="key">W A S D</div><div class="act">Move</div>
    <div class="key">Mouse</div><div class="act">Look around</div>
    <div class="key">Shift</div><div class="act">Sprint</div>
    <div class="key">Space</div><div class="act">Jump (hold = higher) / wall-jump</div>
    <div class="key">Ctrl / C</div><div class="act">Slide</div>
    <div class="key">E</div><div class="act">Vault / interact</div>
    <div class="key">R</div><div class="act">Restart from checkpoint</div>
    <div class="key">Esc</div><div class="act">Pause / release mouse</div>
  </div>
`;

/**
 * Menu - main menu, pause menu, finish screen, controls and settings.
 * Owns the persisted Settings and notifies the Game via callbacks.
 */
export class Menu {
  settings: Settings;

  onStart: () => void = () => {};
  onResume: () => void = () => {};
  onRestart: () => void = () => {};
  onToMenu: () => void = () => {};
  onSettingsChange: (s: Settings) => void = () => {};

  private main: HTMLDivElement;
  private pause: HTMLDivElement;
  private finish: HTMLDivElement;

  constructor(private parent: HTMLElement) {
    this.settings = this.load();

    this.main = this.buildMain();
    this.pause = this.buildPause();
    this.finish = this.buildFinish();
    parent.appendChild(this.main);
    parent.appendChild(this.pause);
    parent.appendChild(this.finish);
  }

  private load(): Settings {
    const def: Settings = { sensitivity: 1.0, reduceMotion: false, volume: 0.7 };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { ...def, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    return def;
  }

  private save() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* ignore */
    }
  }

  private settingsBlock(idPrefix: string): string {
    const s = this.settings;
    return `
      <div class="settings">
        <div class="setting">
          <div class="row"><label>Mouse Sensitivity</label><span class="val" id="${idPrefix}-sens-val">${s.sensitivity.toFixed(2)}</span></div>
          <input type="range" id="${idPrefix}-sens" min="0.2" max="2.5" step="0.05" value="${s.sensitivity}" />
        </div>
        <div class="setting">
          <div class="row"><label>Master Volume</label><span class="val" id="${idPrefix}-vol-val">${Math.round(s.volume * 100)}%</span></div>
          <input type="range" id="${idPrefix}-vol" min="0" max="1" step="0.05" value="${s.volume}" />
        </div>
        <div class="setting">
          <div class="row">
            <label>Reduce Camera Motion</label>
            <label class="toggle">
              <input type="checkbox" id="${idPrefix}-motion" ${s.reduceMotion ? 'checked' : ''} />
              <span class="track"></span>
            </label>
          </div>
        </div>
      </div>
    `;
  }

  private wireSettings(root: HTMLElement, idPrefix: string) {
    const sens = root.querySelector<HTMLInputElement>(`#${idPrefix}-sens`)!;
    const sensVal = root.querySelector<HTMLSpanElement>(`#${idPrefix}-sens-val`)!;
    const vol = root.querySelector<HTMLInputElement>(`#${idPrefix}-vol`)!;
    const volVal = root.querySelector<HTMLSpanElement>(`#${idPrefix}-vol-val`)!;
    const motion = root.querySelector<HTMLInputElement>(`#${idPrefix}-motion`)!;

    sens.addEventListener('input', () => {
      this.settings.sensitivity = parseFloat(sens.value);
      sensVal.textContent = this.settings.sensitivity.toFixed(2);
      this.commit();
    });
    vol.addEventListener('input', () => {
      this.settings.volume = parseFloat(vol.value);
      volVal.textContent = `${Math.round(this.settings.volume * 100)}%`;
      this.commit();
    });
    motion.addEventListener('change', () => {
      this.settings.reduceMotion = motion.checked;
      this.commit();
    });
  }

  /** Keep both settings panels in sync and persist. */
  private commit() {
    this.save();
    this.onSettingsChange(this.settings);
    this.syncInputs('main');
    this.syncInputs('pause');
  }

  private syncInputs(prefix: string) {
    const root = prefix === 'main' ? this.main : this.pause;
    const sens = root.querySelector<HTMLInputElement>(`#${prefix}-sens`);
    const sensVal = root.querySelector<HTMLSpanElement>(`#${prefix}-sens-val`);
    const vol = root.querySelector<HTMLInputElement>(`#${prefix}-vol`);
    const volVal = root.querySelector<HTMLSpanElement>(`#${prefix}-vol-val`);
    const motion = root.querySelector<HTMLInputElement>(`#${prefix}-motion`);
    if (sens && sensVal) {
      sens.value = String(this.settings.sensitivity);
      sensVal.textContent = this.settings.sensitivity.toFixed(2);
    }
    if (vol && volVal) {
      vol.value = String(this.settings.volume);
      volVal.textContent = `${Math.round(this.settings.volume * 100)}%`;
    }
    if (motion) motion.checked = this.settings.reduceMotion;
  }

  private buildMain(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay hidden';
    el.innerHTML = `
      <div class="panel">
        <h1 class="title">ROOFTOP <span class="flow">FLOW</span></h1>
        <p class="subtitle">First-person rooftop parkour</p>
        <div class="menu-buttons">
          <button class="btn primary" data-act="start">▶  Start Run</button>
          <button class="btn ghost" data-act="controls">Controls</button>
        </div>
        <div class="controls-wrap" style="display:none;margin-top:22px">${CONTROLS_HTML}</div>
        ${this.settingsBlock('main')}
        <p class="hint-line">Tip: sprint before every jump — momentum carries you across the gaps.</p>
      </div>
    `;
    el.querySelector('[data-act="start"]')!.addEventListener('click', () => this.onStart());
    const cw = el.querySelector<HTMLElement>('.controls-wrap')!;
    el.querySelector('[data-act="controls"]')!.addEventListener('click', () => {
      cw.style.display = cw.style.display === 'none' ? 'block' : 'none';
    });
    this.wireSettings(el, 'main');
    return el;
  }

  private buildPause(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay hidden';
    el.innerHTML = `
      <div class="panel">
        <h1 class="title">PAUSED</h1>
        <p class="subtitle">Take a breath</p>
        <div class="menu-buttons">
          <button class="btn primary" data-act="resume">Resume</button>
          <button class="btn" data-act="restart">Restart Level</button>
          <button class="btn ghost" data-act="menu">Main Menu</button>
        </div>
        <div style="margin-top:24px">${CONTROLS_HTML}</div>
        ${this.settingsBlock('pause')}
      </div>
    `;
    el.querySelector('[data-act="resume"]')!.addEventListener('click', () => this.onResume());
    el.querySelector('[data-act="restart"]')!.addEventListener('click', () => this.onRestart());
    el.querySelector('[data-act="menu"]')!.addEventListener('click', () => this.onToMenu());
    this.wireSettings(el, 'pause');
    return el;
  }

  private buildFinish(): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'overlay hidden';
    el.innerHTML = `
      <div class="panel">
        <p class="subtitle">You made it</p>
        <h1 class="title">LEVEL <span class="flow">COMPLETE</span></h1>
        <div class="finish-time">0:00.000</div>
        <div class="finish-best">Best — <b>--:--</b></div>
        <div class="finish-new-best" style="display:none">New Record!</div>
        <div class="menu-buttons" style="margin-top:26px">
          <button class="btn primary" data-act="restart">Run Again</button>
          <button class="btn ghost" data-act="menu">Main Menu</button>
        </div>
      </div>
    `;
    el.querySelector('[data-act="restart"]')!.addEventListener('click', () => this.onRestart());
    el.querySelector('[data-act="menu"]')!.addEventListener('click', () => this.onToMenu());
    return el;
  }

  // --- visibility ---
  showMain() {
    this.hideAll();
    this.syncInputs('main');
    this.main.classList.remove('hidden');
  }

  showPause() {
    this.hideAll();
    this.syncInputs('pause');
    this.pause.classList.remove('hidden');
  }

  showFinish(time: number, best: number | null, isNewBest: boolean) {
    this.hideAll();
    const t = formatTime(time);
    this.finish.querySelector('.finish-time')!.textContent = `${t.main}.${t.ms}`;
    const bestEl = this.finish.querySelector('.finish-best b')!;
    if (best !== null) {
      const b = formatTime(best);
      bestEl.textContent = `${b.main}.${b.ms}`;
    } else {
      bestEl.textContent = '--:--';
    }
    (this.finish.querySelector('.finish-new-best') as HTMLElement).style.display = isNewBest ? 'inline-block' : 'none';
    this.finish.classList.remove('hidden');
  }

  hideAll() {
    this.main.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  isAnyOpen(): boolean {
    return (
      !this.main.classList.contains('hidden') ||
      !this.pause.classList.contains('hidden') ||
      !this.finish.classList.contains('hidden')
    );
  }
}
