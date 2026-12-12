export class Menu {
  private overlay: HTMLDivElement;
  private mainMenu!: HTMLDivElement;
  private controlsPanel!: HTMLDivElement;
  private settingsPanel!: HTMLDivElement;
  private pauseMenu!: HTMLDivElement;
  private finishScreen!: HTMLDivElement;
  private timeDisplay!: HTMLDivElement;
  private bestTimeDisplay!: HTMLDivElement;

  onStart: () => void = () => {};
  onResume: () => void = () => {};
  onRestart: () => void = () => {};
  onBackToMenu: () => void = () => {};
  onSensitivityChange: (val: number) => void = () => {};
  onMotionChange: (reduced: boolean) => void = () => {};

  constructor(overlay: HTMLDivElement) {
    this.overlay = overlay;
    this.createMainMenu();
    this.createControlsPanel();
    this.createSettingsPanel();
    this.createPauseMenu();
    this.createFinishScreen();
  }

  private createMainMenu() {
    const m = document.createElement('div');
    m.id = 'main-menu';

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = 'ROOFTOP FLOW';
    m.appendChild(title);

    const sub = document.createElement('div');
    sub.className = 'subtitle';
    sub.textContent = 'First-Person Parkour';
    m.appendChild(sub);

    const start = this.btn('START', true);
    start.addEventListener('click', () => this.onStart());
    m.appendChild(start);

    const controls = this.btn('CONTROLS');
    controls.addEventListener('click', () => {
      this.controlsPanel.classList.add('visible');
    });
    m.appendChild(controls);

    const settings = this.btn('SETTINGS');
    settings.addEventListener('click', () => {
      this.settingsPanel.classList.add('visible');
    });
    m.appendChild(settings);

    this.overlay.appendChild(m);
    this.mainMenu = m;
  }

  private createControlsPanel() {
    const p = document.createElement('div');
    p.id = 'controls-panel';

    const h = document.createElement('h2');
    h.textContent = 'CONTROLS';
    p.appendChild(h);

    const rows: [string, string][] = [
      ['WASD', 'Move'],
      ['MOUSE', 'Look around'],
      ['SHIFT', 'Sprint'],
      ['SPACE', 'Jump'],
      ['CTRL / C', 'Slide'],
      ['E', 'Vault'],
      ['R', 'Restart from checkpoint'],
      ['ESC', 'Pause'],
    ];

    for (const [key, action] of rows) {
      const row = document.createElement('div');
      row.className = 'control-row';
      const k = document.createElement('span');
      k.className = 'key';
      k.textContent = key;
      const a = document.createElement('span');
      a.className = 'action';
      a.textContent = action;
      row.appendChild(k);
      row.appendChild(a);
      p.appendChild(row);
    }

    const back = this.btn('BACK');
    back.style.marginTop = '20px';
    back.addEventListener('click', () => p.classList.remove('visible'));
    p.appendChild(back);

    this.overlay.appendChild(p);
    this.controlsPanel = p;
  }

  private createSettingsPanel() {
    const p = document.createElement('div');
    p.id = 'settings-panel';

    const h = document.createElement('h2');
    h.textContent = 'SETTINGS';
    p.appendChild(h);

    // Sensitivity
    const sensRow = this.settingRow('SENSITIVITY', 0.5, 5, 0.1, 2, (v) => {
      this.onSensitivityChange(v);
      return v.toFixed(1);
    });
    p.appendChild(sensRow);

    // Camera motion
    const motionRow = this.settingRow('CAMERA MOTION', 0, 1, 1, 1, (v) => {
      this.onMotionChange(v < 0.5);
      return v > 0.5 ? 'ON' : 'OFF';
    });
    p.appendChild(motionRow);

    const back = this.btn('BACK');
    back.style.marginTop = '20px';
    back.addEventListener('click', () => p.classList.remove('visible'));
    p.appendChild(back);

    this.overlay.appendChild(p);
    this.settingsPanel = p;
  }

  private createPauseMenu() {
    const m = document.createElement('div');
    m.id = 'pause-menu';

    const h = document.createElement('h2');
    h.textContent = 'PAUSED';
    m.appendChild(h);

    const resume = this.btn('RESUME', true);
    resume.addEventListener('click', () => this.onResume());
    m.appendChild(resume);

    const restart = this.btn('RESTART');
    restart.addEventListener('click', () => this.onRestart());
    m.appendChild(restart);

    const menu = this.btn('MAIN MENU');
    menu.addEventListener('click', () => this.onBackToMenu());
    m.appendChild(menu);

    this.overlay.appendChild(m);
    this.pauseMenu = m;
  }

  private createFinishScreen() {
    const m = document.createElement('div');
    m.id = 'finish-screen';

    const title = document.createElement('div');
    title.className = 'finish-title';
    title.textContent = 'LEVEL COMPLETE';
    m.appendChild(title);

    const sub = document.createElement('div');
    sub.className = 'finish-subtitle';
    sub.textContent = 'ROOFTOP FLOW';
    m.appendChild(sub);

    this.timeDisplay = document.createElement('div');
    this.timeDisplay.className = 'time-display';
    m.appendChild(this.timeDisplay);

    this.bestTimeDisplay = document.createElement('div');
    this.bestTimeDisplay.className = 'best-time-display';
    m.appendChild(this.bestTimeDisplay);

    const restart = this.btn('RESTART', true);
    restart.addEventListener('click', () => this.onRestart());
    m.appendChild(restart);

    const menu = this.btn('MAIN MENU');
    menu.addEventListener('click', () => this.onBackToMenu());
    m.appendChild(menu);

    this.overlay.appendChild(m);
    this.finishScreen = m;
  }

  showMain() { this.mainMenu.style.display = 'flex'; }
  hideMain() {
    this.mainMenu.style.display = 'none';
    this.controlsPanel.classList.remove('visible');
    this.settingsPanel.classList.remove('visible');
  }

  showPause() { this.pauseMenu.classList.add('visible'); }
  hidePause() { this.pauseMenu.classList.remove('visible'); }

  showFinish(time: string, bestTime: string | null, isNewRecord: boolean) {
    this.timeDisplay.textContent = time;
    if (bestTime) {
      this.bestTimeDisplay.textContent = `BEST: ${bestTime}`;
      this.bestTimeDisplay.className = 'best-time-display' + (isNewRecord ? ' new-record' : '');
    } else {
      this.bestTimeDisplay.textContent = '';
    }
    this.finishScreen.classList.add('visible');
  }

  hideFinish() { this.finishScreen.classList.remove('visible'); }

  hideAll() {
    this.hideMain();
    this.hidePause();
    this.hideFinish();
  }

  private btn(text: string, primary = false): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'menu-btn' + (primary ? ' primary' : '');
    b.textContent = text;
    return b;
  }

  private settingRow(
    label: string, min: number, max: number, step: number, initial: number,
    onChange: (v: number) => string,
  ): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const lbl = document.createElement('label');
    lbl.textContent = label;
    row.appendChild(lbl);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(initial);
    row.appendChild(input);

    const val = document.createElement('span');
    val.className = 'value';
    val.textContent = onChange(initial);
    row.appendChild(val);

    input.addEventListener('input', () => {
      val.textContent = onChange(parseFloat(input.value));
    });

    return row;
  }
}
