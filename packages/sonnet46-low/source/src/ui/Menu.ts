import { GamePhase, Settings, formatTime } from '../game/GameState.js';

export class Menu {
  private overlay: HTMLElement;
  private phase: GamePhase = GamePhase.MENU;

  onStartGame: () => void = () => {};
  onResume: () => void = () => {};
  onRestart: () => void = () => {};
  onSettingsChange: (s: Partial<Settings>) => void = () => {};

  constructor(uiRoot: HTMLElement) {
    this.overlay = document.createElement('div');
    this.overlay.id = 'menu-overlay';
    uiRoot.appendChild(this.overlay);

    this.showMainMenu();
  }

  private clear() {
    this.overlay.innerHTML = '';
    this.overlay.classList.remove('hidden');
    this.overlay.style.pointerEvents = 'all';
  }

  hide() {
    this.overlay.classList.add('hidden');
    this.overlay.style.pointerEvents = 'none';
  }

  showMainMenu() {
    this.phase = GamePhase.MENU;
    this.clear();

    const title = document.createElement('div');
    title.className = 'menu-title';
    title.textContent = 'ROOFTOP FLOW';

    const sub = document.createElement('div');
    sub.className = 'menu-subtitle';
    sub.textContent = 'A Parkour Experience';

    const sep = document.createElement('div');
    sep.className = 'menu-sep';

    const btnPlay = this.makeBtn('START GAME', true, () => this.onStartGame());
    const btnControls = this.makeBtn('CONTROLS', false, () => this.showControls());

    const sep2 = document.createElement('div');
    sep2.className = 'menu-sep';

    const sensitivityRow = this.makeSensitivityRow();
    const motionRow = this.makeMotionRow();

    this.overlay.append(title, sub, sep, btnPlay, btnControls, sep2, sensitivityRow, motionRow);
  }

  showControls() {
    this.clear();

    const title = document.createElement('div');
    title.className = 'menu-title';
    title.style.fontSize = '36px';
    title.style.marginBottom = '32px';
    title.textContent = 'CONTROLS';

    const grid = document.createElement('div');
    grid.className = 'controls-grid';

    const controls = [
      ['WASD', 'Move'],
      ['Mouse', 'Look'],
      ['Shift', 'Sprint'],
      ['Space', 'Jump'],
      ['Ctrl / C', 'Slide'],
      ['E', 'Vault'],
      ['R', 'Respawn at checkpoint'],
      ['Esc', 'Pause'],
    ];
    for (const [k, v] of controls) {
      const key = document.createElement('div');
      key.className = 'key';
      key.textContent = k;
      const val = document.createElement('div');
      val.textContent = v;
      grid.append(key, val);
    }

    const btnBack = this.makeBtn('BACK', false, () => this.showMainMenu());

    this.overlay.append(title, grid, btnBack);
  }

  showPause() {
    this.phase = GamePhase.PAUSED;
    this.clear();

    const title = document.createElement('div');
    title.className = 'menu-title';
    title.style.fontSize = '48px';
    title.style.marginBottom = '40px';
    title.textContent = 'PAUSED';

    const btnResume = this.makeBtn('RESUME', true, () => this.onResume());
    const btnRestart = this.makeBtn('RESTART', false, () => this.onRestart());
    const sep = document.createElement('div');
    sep.className = 'menu-sep';
    const sensitivityRow = this.makeSensitivityRow();
    const motionRow = this.makeMotionRow();

    this.overlay.append(title, btnResume, btnRestart, sep, sensitivityRow, motionRow);
  }

  showFinish(elapsed: number, bestTime: number | null, isNewBest: boolean) {
    this.phase = GamePhase.FINISHED;
    this.clear();

    const complete = document.createElement('div');
    complete.className = 'menu-title';
    complete.style.fontSize = '40px';
    complete.textContent = 'LEVEL COMPLETE';

    const timeEl = document.createElement('div');
    timeEl.className = 'finish-time';
    timeEl.textContent = formatTime(elapsed);

    const bestEl = document.createElement('div');
    bestEl.className = `finish-best${isNewBest ? ' finish-new-best' : ''}`;
    if (isNewBest) {
      bestEl.textContent = 'NEW BEST TIME!';
    } else if (bestTime !== null) {
      bestEl.textContent = `BEST: ${formatTime(bestTime)}`;
    }

    const sep = document.createElement('div');
    sep.className = 'menu-sep';

    const btnRestart = this.makeBtn('PLAY AGAIN', true, () => this.onRestart());
    const btnMenu = this.makeBtn('MAIN MENU', false, () => this.showMainMenu());

    this.overlay.append(complete, timeEl, bestEl, sep, btnRestart, btnMenu);
  }

  private makeBtn(text: string, primary: boolean, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = `menu-btn${primary ? ' primary' : ''}`;
    btn.textContent = text;
    btn.addEventListener('click', onClick);
    return btn;
  }

  private sensitivityInput: HTMLInputElement | null = null;
  private motionInput: HTMLInputElement | null = null;

  private makeSensitivityRow(): HTMLElement {
    const row = document.createElement('div');
    row.className = 'menu-setting';
    const label = document.createElement('span');
    label.textContent = 'Sensitivity';
    this.sensitivityInput = document.createElement('input');
    this.sensitivityInput.type = 'range';
    this.sensitivityInput.min = '0.1';
    this.sensitivityInput.max = '2.0';
    this.sensitivityInput.step = '0.05';
    this.sensitivityInput.value = '0.8';
    this.sensitivityInput.addEventListener('input', () => {
      this.onSettingsChange({ mouseSensitivity: parseFloat(this.sensitivityInput!.value) });
    });
    row.append(label, this.sensitivityInput);
    return row;
  }

  private makeMotionRow(): HTMLElement {
    const row = document.createElement('div');
    row.className = 'menu-setting';
    const label = document.createElement('span');
    label.textContent = 'Reduced Motion';
    this.motionInput = document.createElement('input');
    this.motionInput.type = 'checkbox';
    this.motionInput.addEventListener('change', () => {
      this.onSettingsChange({ reducedCameraMotion: this.motionInput!.checked });
    });
    row.append(label, this.motionInput);
    return row;
  }

  updateSettings(s: Settings) {
    if (this.sensitivityInput) this.sensitivityInput.value = String(s.mouseSensitivity);
    if (this.motionInput) this.motionInput.checked = s.reducedCameraMotion;
  }
}
