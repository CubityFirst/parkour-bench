/* ============================================================================
   Menu — main menu, controls panel, pause menu, finish screen, loading splash
   and the persisted settings (mouse sensitivity, camera motion, sound).
   ========================================================================== */

export interface Settings {
  sensitivity: number;  // mouse sensitivity multiplier (0.2 .. 2.5)
  cameraMotion: boolean; // true = full camera motion, false = reduced
  sound: boolean;
}

const SETTINGS_KEY = 'rooftopflow.settings';
const BEST_KEY = 'rooftopflow.best';

export function loadSettings(): Settings {
  const def: Settings = { sensitivity: 1.0, cameraMotion: true, sound: true };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...def, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return def;
}
function saveSettings(s: Settings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
export function loadBest(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? parseFloat(raw) : null;
  } catch { return null; }
}
export function saveBest(t: number): void {
  try { localStorage.setItem(BEST_KEY, String(t)); } catch { /* ignore */ }
}

function fmt(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return `${m}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
}

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestart(): void;
  onQuit(): void;
  onSettings(s: Settings): void;
}

export class Menu {
  private settings: Settings;
  private overlays: HTMLElement[] = [];
  // Assigned in the constructor AFTER `parent` is available (class-field
  // initializers run before parameter properties are assigned).
  private menu!: HTMLElement;
  private controls!: HTMLElement;
  private pause!: HTMLElement;
  private finish!: HTMLElement;
  private loading = document.createElement('div');

  constructor(private parent: HTMLElement, private cb: MenuCallbacks) {
    this.settings = loadSettings();
    this.menu = this.overlay('menu');
    this.controls = this.overlay('controls-panel');
    this.pause = this.overlay('pause');
    this.finish = this.overlay('finish');
    this.buildLoading();
    this.buildMenu();
    this.buildControls();
    this.buildPause();
    this.buildFinish();
  }

  getSettings(): Settings { return this.settings; }

  /* --------------------------- infrastructure --------------------------- */
  private overlay(id: string): HTMLElement {
    const o = document.createElement('div');
    o.className = 'overlay hidden';
    o.id = id;
    this.parent.appendChild(o);
    this.overlays.push(o);
    return o;
  }

  private hideAll(): void {
    for (const o of this.overlays) o.classList.add('hidden');
  }

  private card(): HTMLElement {
    const c = document.createElement('div');
    c.className = 'menu-card';
    return c;
  }

  private button(label: string, cls: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `btn ${cls}`;
    b.textContent = label;
    b.addEventListener('click', (e) => { e.preventDefault(); onClick(); });
    return b;
  }

  private settingsBlock(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.className = 'settings';

    // sensitivity
    const row1 = document.createElement('div');
    row1.className = 'setting';
    const l1 = document.createElement('label');
    l1.textContent = 'Mouse Sensitivity';
    const ctrl1 = document.createElement('div');
    ctrl1.className = 'control';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '20'; slider.max = '250'; slider.step = '5';
    slider.value = String(Math.round(this.settings.sensitivity * 100));
    const val = document.createElement('span');
    val.className = 'value';
    val.textContent = this.settings.sensitivity.toFixed(2);
    slider.addEventListener('input', () => {
      this.settings.sensitivity = parseInt(slider.value, 10) / 100;
      val.textContent = this.settings.sensitivity.toFixed(2);
      this.apply();
    });
    ctrl1.appendChild(slider); ctrl1.appendChild(val);
    row1.appendChild(l1); row1.appendChild(ctrl1);

    // camera motion toggle
    const row2 = this.toggleRow('Camera Motion', () => this.settings.cameraMotion,
      (v) => { this.settings.cameraMotion = v; this.apply(); });
    // sound toggle
    const row3 = this.toggleRow('Sound', () => this.settings.sound,
      (v) => { this.settings.sound = v; this.apply(); });

    wrap.appendChild(row1); wrap.appendChild(row2); wrap.appendChild(row3);
    return wrap;
  }

  private toggleRow(label: string, get: () => boolean, set: (v: boolean) => void): HTMLElement {
    const row = document.createElement('div');
    row.className = 'setting';
    const l = document.createElement('label');
    l.textContent = label;
    const ctrl = document.createElement('div');
    ctrl.className = 'control';
    const tog = document.createElement('div');
    tog.className = 'toggle' + (get() ? ' on' : '');
    tog.addEventListener('click', () => {
      const v = !get();
      set(v);
      tog.classList.toggle('on', v);
    });
    ctrl.appendChild(tog);
    row.appendChild(l); row.appendChild(ctrl);
    return row;
  }

  private apply(): void {
    saveSettings(this.settings);
    this.cb.onSettings(this.settings);
  }

  /* ------------------------------ screens ------------------------------- */

  private buildLoading(): void {
    this.loading.id = 'loading';
    this.loading.innerHTML = '<div class="mark"></div><div class="ld-text">Building the city…</div>';
    this.parent.appendChild(this.loading);
  }

  setLoading(visible: boolean): void {
    this.loading.classList.toggle('hidden', !visible);
  }

  private buildMenu(): void {
    const card = this.card();
    const brand = document.createElement('div');
    brand.className = 'brand';
    brand.innerHTML = '<div class="mark"></div>';
    const title = document.createElement('h1');
    title.className = 'title';
    title.innerHTML = 'ROOFTOP <span class="flow">FLOW</span>';
    brand.appendChild(title);
    const tag = document.createElement('div');
    tag.className = 'tagline';
    tag.textContent = 'First-person rooftop parkour';

    card.appendChild(brand);
    card.appendChild(tag);
    card.appendChild(this.button('Start Run', 'primary', () => this.cb.onStart()));
    card.appendChild(this.button('Controls', 'ghost', () => this.showControls()));
    card.appendChild(this.settingsBlock());
    this.menu.appendChild(card);
  }

  private controlsList(): HTMLElement {
    const grid = document.createElement('div');
    grid.className = 'controls-grid';
    const rows: Array<[string, string]> = [
      ['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', 'Move'],
      ['<kbd>Mouse</kbd>', 'Look'],
      ['<kbd>Shift</kbd>', 'Sprint'],
      ['<kbd>Space</kbd>', 'Jump / wall-jump'],
      ['<kbd>Ctrl</kbd> / <kbd>C</kbd>', 'Slide'],
      ['<kbd>E</kbd>', 'Vault / mantle'],
      ['<kbd>R</kbd>', 'Restart at checkpoint'],
      ['<kbd>Esc</kbd>', 'Pause'],
    ];
    for (const [k, a] of rows) {
      const key = document.createElement('div');
      key.className = 'key'; key.innerHTML = k;
      const act = document.createElement('div');
      act.className = 'act'; act.textContent = a;
      grid.appendChild(key); grid.appendChild(act);
    }
    return grid;
  }

  private buildControls(): void {
    const card = this.card();
    const h = document.createElement('h2');
    h.className = 'panel-title';
    h.textContent = 'Controls';
    card.appendChild(h);
    card.appendChild(this.controlsList());
    const tip = document.createElement('div');
    tip.className = 'subtle';
    tip.textContent = 'Keep your speed. Run along red walls, slide under red bars, and follow the red markers to the finish.';
    card.appendChild(tip);
    card.appendChild(this.button('Back', 'ghost', () => this.showMenu()));
    this.controls.appendChild(card);
  }

  private buildPause(): void {
    const card = this.card();
    const label = document.createElement('div');
    label.className = 'big-label';
    label.innerHTML = 'PAUSED';
    card.appendChild(label);
    card.appendChild(this.button('Resume', 'primary', () => this.cb.onResume()));
    card.appendChild(this.button('Restart Run', 'ghost', () => this.cb.onRestart()));
    card.appendChild(this.button('Main Menu', 'ghost', () => this.cb.onQuit()));
    card.appendChild(this.settingsBlock());
    this.pause.appendChild(card);
  }

  private finishTimeEl = document.createElement('span');
  private finishBestEl = document.createElement('span');
  private finishBestRow = document.createElement('div');
  private recordBadge = document.createElement('div');

  private buildFinish(): void {
    const card = this.card();
    const label = document.createElement('div');
    label.className = 'big-label';
    label.innerHTML = 'LEVEL <span class="accent">COMPLETE</span>';
    card.appendChild(label);

    this.recordBadge.className = 'record-badge';
    this.recordBadge.textContent = 'New Best Time';
    card.appendChild(this.recordBadge);

    const timeRow = document.createElement('div');
    timeRow.className = 'result-row';
    timeRow.innerHTML = '<span class="k">Your Time</span>';
    this.finishTimeEl.className = 'v';
    timeRow.appendChild(this.finishTimeEl);
    card.appendChild(timeRow);

    this.finishBestRow.className = 'result-row';
    this.finishBestRow.innerHTML = '<span class="k">Best Time</span>';
    this.finishBestEl.className = 'v best';
    this.finishBestRow.appendChild(this.finishBestEl);
    card.appendChild(this.finishBestRow);

    const actions = document.createElement('div');
    actions.className = 'finish-actions';
    actions.appendChild(this.button('Run Again', 'primary', () => this.cb.onRestart()));
    actions.appendChild(this.button('Main Menu', 'ghost', () => this.cb.onQuit()));
    card.appendChild(actions);

    this.finish.appendChild(card);
  }

  /* ---------------------------- transitions ----------------------------- */

  showMenu(): void { this.hideAll(); this.menu.classList.remove('hidden'); }
  showControls(): void { this.hideAll(); this.controls.classList.remove('hidden'); }
  showPause(): void { this.hideAll(); this.pause.classList.remove('hidden'); }
  hideOverlays(): void { this.hideAll(); }

  showFinish(time: number, best: number | null, isRecord: boolean): void {
    this.hideAll();
    this.finishTimeEl.textContent = fmt(time);
    if (best !== null) {
      this.finishBestEl.textContent = fmt(best);
      this.finishBestRow.style.display = '';
    } else {
      this.finishBestRow.style.display = 'none';
    }
    this.recordBadge.classList.toggle('show', isRecord);
    this.finish.classList.remove('hidden');
  }
}
