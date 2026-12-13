/**
 * Menu overlay: main menu, pause, finish, settings and controls panels.
 * All DOM is built programmatically inside the given root element.
 */
import { formatTime, type Settings } from '../game/GameState';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartLevel(): void;
  onQuitToMenu(): void;
  onSettingsChanged(s: Settings): void;
  onUiClick?(): void;
}

type PanelName = 'main' | 'pause' | 'finish' | 'settings' | 'controls';

/** Small DOM helper: create an element with a class and optional text. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class Menu {
  private readonly layer: HTMLDivElement;
  private readonly panels: Record<PanelName, HTMLDivElement>;
  private current: PanelName | null = null;
  /** Panel to return to from settings/controls (main or pause). */
  private backTarget: PanelName = 'main';
  private settings: Settings;

  // Dynamic text nodes
  private readonly mainBest: HTMLDivElement;
  private readonly finishTime: HTMLDivElement;
  private readonly finishBest: HTMLDivElement;
  private readonly finishBadge: HTMLSpanElement;
  private readonly firstButton = new Map<PanelName, HTMLButtonElement>();
  private syncSettingsControls: () => void = () => {};

  constructor(root: HTMLElement, settings: Settings, private readonly cb: MenuCallbacks) {
    this.settings = { ...settings };
    this.layer = el('div', 'menu-layer');
    root.appendChild(this.layer);

    // ----- Main -----
    const main = this.makePanel('main');
    const title = el('h1', 'menu-title', 'SKYLINE FLOW');
    const tagline = el('div', 'menu-tagline', 'ROOFTOP PARKOUR');
    main.append(title, tagline, el('div', 'menu-rule'));
    this.addButtons(main, 'main', [
      ['Start Game', () => cb.onStart(), true],
      ['Controls', () => this.openSub('controls', 'main')],
      ['Settings', () => this.openSub('settings', 'main')],
    ]);
    this.buildQuickSettings(main);
    this.mainBest = el('div', 'menu-best');
    main.appendChild(this.mainBest);
    main.appendChild(el('div', 'menu-foot', 'Press Enter to start'));

    // ----- Pause -----
    const pause = this.makePanel('pause');
    pause.append(el('h2', 'menu-heading', 'PAUSED'), el('div', 'menu-rule'));
    this.addButtons(pause, 'pause', [
      ['Resume', () => cb.onResume(), true],
      ['Restart from checkpoint', () => cb.onRestartCheckpoint()],
      ['Restart level', () => cb.onRestartLevel()],
      ['Settings', () => this.openSub('settings', 'pause')],
      ['Controls', () => this.openSub('controls', 'pause')],
      ['Main menu', () => cb.onQuitToMenu()],
    ]);

    // ----- Finish -----
    const finish = this.makePanel('finish');
    finish.append(el('h2', 'menu-heading', 'LEVEL COMPLETE'), el('div', 'menu-rule'));
    this.finishTime = el('div', 'finish-time');
    const bestRow = el('div', 'finish-best-row');
    this.finishBest = el('div', 'finish-best');
    this.finishBadge = el('span', 'badge-record', 'NEW RECORD');
    bestRow.append(this.finishBest, this.finishBadge);
    finish.append(this.finishTime, bestRow);
    this.addButtons(finish, 'finish', [
      ['Restart', () => cb.onRestartLevel(), true],
      ['Main menu', () => cb.onQuitToMenu()],
    ]);

    this.buildSettings();
    this.buildControls();

    this.panels = {
      main,
      pause,
      finish,
      settings: this.panelsTmp.settings!,
      controls: this.panelsTmp.controls!,
    };

    // Enter on the main menu starts the game. If a button has focus, its own
    // native activation handles Enter, so skip to avoid double-firing.
    window.addEventListener('keydown', (e) => {
      if (this.current !== 'main' || e.key !== 'Enter' || e.repeat) return;
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      this.click();
      cb.onStart();
    });
  }

  // Temporary registry used during construction before `panels` is assigned.
  private panelsTmp: Partial<Record<PanelName, HTMLDivElement>> = {};

  private makePanel(name: PanelName): HTMLDivElement {
    const p = el('div', `menu-panel menu-${name}`);
    p.setAttribute('role', 'dialog');
    this.layer.appendChild(p);
    this.panelsTmp[name] = p;
    return p;
  }

  private click(): void {
    this.cb.onUiClick?.();
  }

  private addButtons(
    parent: HTMLElement,
    panel: PanelName,
    defs: Array<[string, () => void, boolean?]>,
  ): void {
    const list = el('div', 'menu-buttons');
    for (const [label, fn, primary] of defs) {
      const b = el('button', primary ? 'menu-btn primary' : 'menu-btn', label);
      b.type = 'button';
      b.addEventListener('click', () => {
        this.click();
        fn();
      });
      if (!this.firstButton.has(panel)) this.firstButton.set(panel, b);
      list.appendChild(b);
    }
    parent.appendChild(list);
  }

  private openSub(name: 'settings' | 'controls', from: PanelName): void {
    this.backTarget = from;
    if (name === 'settings') this.syncSettingsControls();
    this.syncQuick();
    this.show(name);
  }

  private emitSettings(): void {
    this.cb.onSettingsChanged({ ...this.settings });
  }

  private buildSettings(): void {
    const p = this.makePanel('settings');
    p.append(el('h2', 'menu-heading', 'SETTINGS'), el('div', 'menu-rule'));
    const form = el('div', 'settings-list');
    p.appendChild(form);

    const syncers: Array<() => void> = [];

    // Slider row factory; `fmt` formats the displayed value.
    const slider = (
      label: string,
      min: number,
      max: number,
      step: number,
      get: () => number,
      set: (v: number) => void,
      fmt: (v: number) => string,
    ): void => {
      const row = el('label', 'set-row');
      const name = el('span', 'set-label', label);
      const input = el('input', 'set-range');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      const val = el('span', 'set-value');
      const sync = (): void => {
        input.value = String(get());
        val.textContent = fmt(get());
      };
      input.addEventListener('input', () => {
        set(Number(input.value));
        val.textContent = fmt(get());
        this.emitSettings();
      });
      syncers.push(sync);
      row.append(name, input, val);
      form.appendChild(row);
    };

    const checkbox = (
      label: string,
      get: () => boolean,
      set: (v: boolean) => void,
      hint?: string,
    ): void => {
      const row = el('label', 'set-row set-check');
      const name = el('span', 'set-label', label);
      const input = el('input', 'set-checkbox');
      input.type = 'checkbox';
      input.addEventListener('change', () => {
        set(input.checked);
        this.click();
        this.emitSettings();
      });
      syncers.push(() => {
        input.checked = get();
      });
      row.append(name, input);
      form.appendChild(row);
      if (hint) form.appendChild(el('div', 'set-hint', hint));
    };

    slider(
      'Mouse sensitivity',
      0.1,
      3,
      0.05,
      () => this.settings.sensitivity,
      (v) => (this.settings.sensitivity = v),
      (v) => v.toFixed(2),
    );

    // Camera motion: two-option segmented toggle made of real buttons.
    {
      const row = el('div', 'set-row');
      const name = el('span', 'set-label', 'Camera motion');
      const seg = el('div', 'set-seg');
      const mk = (label: string, value: Settings['cameraMotion']): HTMLButtonElement => {
        const b = el('button', 'seg-btn', label);
        b.type = 'button';
        b.addEventListener('click', () => {
          this.click();
          this.settings.cameraMotion = value;
          syncSeg();
          this.emitSettings();
        });
        return b;
      };
      const full = mk('Full', 'full');
      const reduced = mk('Reduced', 'reduced');
      const syncSeg = (): void => {
        full.classList.toggle('active', this.settings.cameraMotion === 'full');
        reduced.classList.toggle('active', this.settings.cameraMotion === 'reduced');
      };
      syncers.push(syncSeg);
      seg.append(full, reduced);
      row.append(name, seg);
      form.appendChild(row);
    }

    slider(
      'Field of view',
      60,
      100,
      1,
      () => this.settings.fov,
      (v) => (this.settings.fov = v),
      (v) => `${Math.round(v)}°`,
    );
    slider(
      'Volume',
      0,
      1,
      0.01,
      () => this.settings.volume,
      (v) => (this.settings.volume = v),
      (v) => `${Math.round(v * 100)}%`,
    );
    checkbox(
      'Invert Y',
      () => this.settings.invertY,
      (v) => (this.settings.invertY = v),
    );
    checkbox(
      'Fullscreen + key lock on start',
      () => this.settings.fullscreen,
      (v) => (this.settings.fullscreen = v),
      'Prevents Ctrl+W from closing the tab while sliding.',
    );

    this.syncSettingsControls = () => syncers.forEach((s) => s());
    this.syncSettingsControls();
    this.addBack(p, 'settings');
  }

  /** Compact sensitivity + camera-motion controls shown directly on the main menu. */
  private buildQuickSettings(parent: HTMLElement): void {
    const box = el('div', 'quick-settings');
    const row = el('label', 'set-row');
    const input = el('input', 'set-range');
    input.type = 'range';
    input.min = '0.1';
    input.max = '3';
    input.step = '0.05';
    const val = el('span', 'set-value');
    input.addEventListener('input', () => {
      this.settings.sensitivity = Number(input.value);
      val.textContent = this.settings.sensitivity.toFixed(2);
      this.emitSettings();
    });
    row.append(el('span', 'set-label', 'Mouse sensitivity'), input, val);
    const motion = el('div', 'set-row');
    const seg = el('div', 'set-seg');
    const mk = (label: string, value: Settings['cameraMotion']): HTMLButtonElement => {
      const b = el('button', 'seg-btn', label);
      b.type = 'button';
      b.addEventListener('click', () => {
        this.click();
        this.settings.cameraMotion = value;
        sync();
        this.emitSettings();
      });
      return b;
    };
    const full = mk('Full', 'full');
    const reduced = mk('Reduced', 'reduced');
    seg.append(full, reduced);
    motion.append(el('span', 'set-label', 'Camera motion'), seg);
    const sync = (): void => {
      input.value = String(this.settings.sensitivity);
      val.textContent = this.settings.sensitivity.toFixed(2);
      full.classList.toggle('active', this.settings.cameraMotion === 'full');
      reduced.classList.toggle('active', this.settings.cameraMotion === 'reduced');
    };
    sync();
    this.syncQuick = sync;
    box.append(row, motion);
    parent.appendChild(box);
  }

  private syncQuick: () => void = () => {};

  private buildControls(): void {
    const p = this.makePanel('controls');
    p.append(el('h2', 'menu-heading', 'CONTROLS'), el('div', 'menu-rule'));
    const table = el('table', 'controls-table');
    const rows: Array<[string, string]> = [
      ['WASD', 'Move'],
      ['Mouse', 'Look'],
      ['Shift', 'Sprint'],
      ['Space', 'Jump (hold for higher)'],
      ['Ctrl / C', 'Slide'],
      ['E', 'Vault / climb'],
      ['R', 'Restart from checkpoint'],
      ['Esc', 'Pause'],
    ];
    for (const [key, action] of rows) {
      const tr = el('tr');
      const k = el('td', 'ctl-key');
      k.appendChild(el('kbd', undefined, key));
      tr.append(k, el('td', 'ctl-action', action));
      table.appendChild(tr);
    }
    p.appendChild(table);
    const tips = el('ul', 'controls-tips');
    for (const t of [
      'Sprint + jump at a wall running parallel to it to wall-run.',
      'Jump toward a ledge to grab and climb it automatically.',
      'Red marks the way.',
    ]) {
      tips.appendChild(el('li', undefined, t));
    }
    p.appendChild(tips);
    this.addBack(p, 'controls');
  }

  private addBack(p: HTMLElement, panel: PanelName): void {
    this.addButtons(p, panel, [['Back', () => { this.syncQuick(); this.show(this.backTarget); }, true]]);
  }

  private show(name: PanelName): void {
    this.current = name;
    this.layer.classList.add('open');
    this.layer.classList.toggle('dim', name !== 'main');
    for (const key of Object.keys(this.panels) as PanelName[]) {
      this.panels[key].classList.toggle('visible', key === name);
    }
    // Only sub-panels take focus. Pause/finish panels appear mid-action, and a held
    // Space or Enter must not activate their buttons by accident.
    if (name === 'settings' || name === 'controls') this.firstButton.get(name)?.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
  }

  showMain(bestMs: number | null): void {
    this.mainBest.textContent = bestMs !== null ? `BEST  ${formatTime(bestMs)}` : '';
    this.mainBest.style.display = bestMs !== null ? '' : 'none';
    this.backTarget = 'main';
    this.syncQuick();
    this.show('main');
    // Do not keep focus on Start: Enter is handled by the window listener.
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  showPause(): void {
    this.backTarget = 'pause';
    this.show('pause');
  }

  showFinish(timeMs: number, bestMs: number | null, isNewBest: boolean): void {
    this.finishTime.textContent = formatTime(timeMs);
    this.finishBest.textContent = bestMs !== null ? `BEST ${formatTime(bestMs)}` : '';
    this.finishBadge.style.display = isNewBest ? '' : 'none';
    this.show('finish');
  }

  hideAll(): void {
    this.current = null;
    this.layer.classList.remove('open', 'dim');
    for (const key of Object.keys(this.panels) as PanelName[]) {
      this.panels[key].classList.remove('visible');
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  isOpen(): boolean {
    return this.current !== null;
  }
}
