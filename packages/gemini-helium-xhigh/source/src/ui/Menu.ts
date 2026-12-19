import { formatTime, type GameSettings, type GameSnapshot } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartRun: () => void;
  onMainMenu: () => void;
  onSettingsChange: (next: GameSettings) => void;
}

export class Menu {
  private readonly mainOverlay: HTMLDivElement;
  private readonly pauseOverlay: HTMLDivElement;
  private readonly finishOverlay: HTMLDivElement;

  private readonly mainBestEl: HTMLDivElement;
  private readonly controlsBox: HTMLDivElement;
  private readonly finishTimeEl: HTMLDivElement;
  private readonly finishBestEl: HTMLDivElement;
  private readonly finishBadgeEl: HTMLDivElement;
  private readonly splitsListEl: HTMLDivElement;

  private settings: GameSettings;
  private readonly callbacks: MenuCallbacks;
  private showControls = false;
  private lastFinishRenderKey = '';

  private readonly syncFns: Array<() => void> = [];

  constructor(container: HTMLElement, initialSettings: GameSettings, callbacks: MenuCallbacks) {
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;

    // --- 1. MAIN MENU ---
    this.mainOverlay = document.createElement('div');
    this.mainOverlay.className = 'menu-overlay visible';

    const mainPanel = document.createElement('div');
    mainPanel.className = 'menu-panel';

    const kicker = document.createElement('div');
    kicker.className = 'menu-kicker';
    kicker.textContent = 'First-Person Rooftop Parkour';

    const title = document.createElement('h1');
    title.className = 'menu-title';
    title.innerHTML = 'ROOFTOP <span>FLOW</span>';

    const subtitle = document.createElement('p');
    subtitle.className = 'menu-subtitle';
    subtitle.textContent =
      'Sprint, vault, slide, wall-run, and zipline across sunlit rooftops. Follow the red path to the skyline finish arch.';

    this.mainBestEl = document.createElement('div');
    this.mainBestEl.className = 'menu-best-pill';
    this.mainBestEl.style.display = 'none';

    const actions = document.createElement('div');
    actions.className = 'menu-actions';

    const startBtn = document.createElement('button');
    startBtn.className = 'btn btn-primary';
    startBtn.id = 'btn-start';
    startBtn.textContent = 'Start Run';
    startBtn.addEventListener('click', () => this.callbacks.onStart());

    const controlsBtn = document.createElement('button');
    controlsBtn.className = 'btn';
    controlsBtn.textContent = 'Controls';
    controlsBtn.addEventListener('click', () => {
      this.showControls = !this.showControls;
      this.controlsBox.style.display = this.showControls ? 'grid' : 'none';
    });

    actions.append(startBtn, controlsBtn);

    this.controlsBox = this.createControlsGrid();
    this.controlsBox.style.display = 'none';

    const mainSettings = this.createSettingsBox(true);

    mainPanel.append(kicker, title, subtitle, this.mainBestEl, actions, this.controlsBox, mainSettings);
    this.mainOverlay.appendChild(mainPanel);

    // --- 2. PAUSE MENU ---
    this.pauseOverlay = document.createElement('div');
    this.pauseOverlay.className = 'menu-overlay centered';

    const pausePanel = document.createElement('div');
    pausePanel.className = 'menu-panel';

    const pauseKicker = document.createElement('div');
    pauseKicker.className = 'menu-kicker';
    pauseKicker.textContent = 'Run Paused';

    const pauseTitle = document.createElement('h2');
    pauseTitle.className = 'menu-title';
    pauseTitle.style.fontSize = '36px';
    pauseTitle.innerHTML = 'PAU<span>SED</span>';

    const pauseActions = document.createElement('div');
    pauseActions.className = 'menu-actions';

    const resumeBtn = document.createElement('button');
    resumeBtn.className = 'btn btn-primary';
    resumeBtn.textContent = 'Resume Run';
    resumeBtn.addEventListener('click', () => this.callbacks.onResume());

    const pauseRow = document.createElement('div');
    pauseRow.className = 'btn-row';

    const cpBtn = document.createElement('button');
    cpBtn.className = 'btn';
    cpBtn.textContent = 'Checkpoint';
    cpBtn.addEventListener('click', () => this.callbacks.onRestartCheckpoint());

    const restartBtn = document.createElement('button');
    restartBtn.className = 'btn';
    restartBtn.textContent = 'Restart';
    restartBtn.addEventListener('click', () => this.callbacks.onRestartRun());

    pauseRow.append(cpBtn, restartBtn);

    const menuBtn = document.createElement('button');
    menuBtn.className = 'btn';
    menuBtn.textContent = 'Main Menu';
    menuBtn.addEventListener('click', () => this.callbacks.onMainMenu());

    pauseActions.append(resumeBtn, pauseRow, menuBtn);

    const pauseSettings = this.createSettingsBox(false);
    pausePanel.append(pauseKicker, pauseTitle, pauseActions, pauseSettings);
    this.pauseOverlay.appendChild(pausePanel);

    // --- 3. FINISH SCREEN ---
    this.finishOverlay = document.createElement('div');
    this.finishOverlay.className = 'menu-overlay centered';

    const finishPanel = document.createElement('div');
    finishPanel.className = 'menu-panel';

    const finishKicker = document.createElement('div');
    finishKicker.className = 'menu-kicker';
    finishKicker.textContent = 'Run Complete';

    const finishTitle = document.createElement('h2');
    finishTitle.className = 'menu-title';
    finishTitle.style.fontSize = '36px';
    finishTitle.innerHTML = 'LEVEL <span>COMPLETE</span>';

    this.finishBadgeEl = document.createElement('div');
    this.finishBadgeEl.className = 'finish-badge';
    this.finishBadgeEl.textContent = 'New Personal Best';
    this.finishBadgeEl.style.display = 'none';

    this.finishTimeEl = document.createElement('div');
    this.finishTimeEl.className = 'finish-time-big';
    this.finishTimeEl.textContent = '00:00.00';

    this.finishBestEl = document.createElement('div');
    this.finishBestEl.className = 'menu-best-pill';

    this.splitsListEl = document.createElement('div');
    this.splitsListEl.className = 'splits-list';

    const finishRow = document.createElement('div');
    finishRow.className = 'btn-row';

    const replayBtn = document.createElement('button');
    replayBtn.className = 'btn btn-primary';
    replayBtn.textContent = 'Restart';
    replayBtn.addEventListener('click', () => this.callbacks.onRestartRun());

    const fMenuBtn = document.createElement('button');
    fMenuBtn.className = 'btn';
    fMenuBtn.textContent = 'Main Menu';
    fMenuBtn.addEventListener('click', () => this.callbacks.onMainMenu());

    finishRow.append(replayBtn, fMenuBtn);

    finishPanel.append(
      finishKicker,
      finishTitle,
      this.finishBadgeEl,
      this.finishTimeEl,
      this.finishBestEl,
      this.splitsListEl,
      finishRow
    );
    this.finishOverlay.appendChild(finishPanel);

    container.append(this.mainOverlay, this.pauseOverlay, this.finishOverlay);
  }

  private createControlsGrid(): HTMLDivElement {
    const grid = document.createElement('div');
    grid.className = 'controls-grid';
    const items: Array<[string, string]> = [
      ['WASD', 'Move / Strafe'],
      ['MOUSE', 'Look Around'],
      ['SHIFT', 'Sprint'],
      ['SPACE', 'Jump / Wall Jump'],
      ['CTRL / C', 'Slide Under Ducts'],
      ['E', 'Vault Obstacle / Zipline'],
      ['R', 'Respawn at Checkpoint'],
      ['ESC', 'Pause / Unlock Mouse'],
    ];
    for (const [k, d] of items) {
      const cap = document.createElement('span');
      cap.className = 'key-cap';
      cap.textContent = k;
      const desc = document.createElement('span');
      desc.className = 'key-desc';
      desc.textContent = d;
      grid.append(cap, desc);
    }
    return grid;
  }

  private createSettingsBox(includeBloom: boolean): HTMLDivElement {
    const box = document.createElement('div');
    box.className = 'settings-box';

    const addRange = (
      label: string,
      min: number,
      max: number,
      step: number,
      get: () => number,
      set: (v: number) => void,
      fmt: (v: number) => string
    ) => {
      const row = document.createElement('label');
      row.className = 'setting-item';
      const txt = document.createElement('span');
      txt.textContent = label;
      const ctrl = document.createElement('div');
      ctrl.className = 'setting-control';
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(get());
      const val = document.createElement('span');
      val.className = 'setting-val';
      val.textContent = fmt(get());
      input.addEventListener('input', () => {
        const num = Number(input.value);
        set(num);
        val.textContent = fmt(num);
        this.emitSettings();
      });
      this.syncFns.push(() => {
        input.value = String(get());
        val.textContent = fmt(get());
      });
      ctrl.append(input, val);
      row.append(txt, ctrl);
      box.appendChild(row);
    };

    const addToggle = (label: string, get: () => boolean, set: (v: boolean) => void) => {
      const row = document.createElement('label');
      row.className = 'setting-item';
      const txt = document.createElement('span');
      txt.textContent = label;
      const ctrl = document.createElement('div');
      ctrl.className = 'setting-control';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = get();
      input.addEventListener('change', () => {
        set(input.checked);
        this.emitSettings();
      });
      this.syncFns.push(() => {
        input.checked = get();
      });
      ctrl.append(input);
      row.append(txt, ctrl);
      box.appendChild(row);
    };

    addRange(
      'Mouse Sensitivity',
      0.3,
      2.5,
      0.1,
      () => this.settings.mouseSensitivity,
      (v) => (this.settings.mouseSensitivity = v),
      (v) => `${v.toFixed(1)}`
    );
    addRange(
      'Field of View',
      70,
      100,
      1,
      () => this.settings.fov,
      (v) => (this.settings.fov = v),
      (v) => `${Math.round(v)}°`
    );
    addToggle(
      'Reduce Camera Motion',
      () => this.settings.reduceMotion,
      (v) => (this.settings.reduceMotion = v)
    );
    if (includeBloom) {
      addToggle(
        'Sunlit Bloom',
        () => this.settings.bloom,
        (v) => (this.settings.bloom = v)
      );
    }
    addToggle(
      'Mute Audio',
      () => this.settings.muted,
      (v) => (this.settings.muted = v)
    );

    return box;
  }

  private emitSettings(): void {
    this.syncFns.forEach((fn) => fn());
    this.callbacks.onSettingsChange({ ...this.settings });
  }

  update(snap: GameSnapshot): void {
    this.mainOverlay.classList.toggle('visible', snap.phase === 'menu');
    this.pauseOverlay.classList.toggle('visible', snap.phase === 'paused');
    this.finishOverlay.classList.toggle('visible', snap.phase === 'finished');

    if (snap.bestTime !== null) {
      this.mainBestEl.style.display = 'inline-flex';
      this.mainBestEl.innerHTML = `Best Time <strong>${formatTime(snap.bestTime)}</strong>`;
    } else {
      this.mainBestEl.style.display = 'none';
    }

    if (snap.phase === 'finished') {
      const renderKey = `${snap.elapsedTime.toFixed(3)}|${snap.bestTime ?? ''}|${snap.isNewBest}|${snap.splits.length}`;
      if (renderKey === this.lastFinishRenderKey) return;
      this.lastFinishRenderKey = renderKey;

      this.finishTimeEl.textContent = formatTime(snap.elapsedTime);
      this.finishBadgeEl.style.display = snap.isNewBest ? 'inline-block' : 'none';
      const best = snap.bestTime ?? snap.elapsedTime;
      this.finishBestEl.innerHTML = `Best Time <strong>${formatTime(best)}</strong>`;

      this.splitsListEl.innerHTML = '';
      for (const s of snap.splits) {
        const row = document.createElement('div');
        row.className = 'split-row';
        const label = document.createElement('span');
        label.textContent = s.label;
        const t = document.createElement('span');
        t.textContent = formatTime(s.time);
        row.append(label, t);
        this.splitsListEl.appendChild(row);
      }
    } else {
      this.lastFinishRenderKey = '';
    }
  }

  dispose(): void {
    this.mainOverlay.remove();
    this.pauseOverlay.remove();
    this.finishOverlay.remove();
  }
}
