import { GameState } from '../game/GameState';

export class Menu {
  private container: HTMLElement;
  private mainScreen: HTMLElement;
  private controlsScreen: HTMLElement;
  private pauseScreen: HTMLElement;
  private finishScreen: HTMLElement;

  onStartGame: (() => void) | null = null;
  onResumeGame: (() => void) | null = null;
  onRestartGame: (() => void) | null = null;

  constructor(container: HTMLElement, private state: GameState) {
    this.container = container;
    this.mainScreen = this.buildMainMenu();
    this.controlsScreen = this.buildControls();
    this.pauseScreen = this.buildPause();
    this.finishScreen = this.buildFinish();
    container.appendChild(this.mainScreen);
    container.appendChild(this.controlsScreen);
    container.appendChild(this.pauseScreen);
    container.appendChild(this.finishScreen);
  }

  private buildMainMenu(): HTMLElement {
    const el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = `
      <div class="game-title">ROOFTOP<span> FLOW</span></div>
      <div class="subtitle">Urban Parkour · First Person</div>
    `;

    const startBtn = this.btn('START GAME', () => { this.onStartGame?.(); });
    const ctrlBtn = this.btn('CONTROLS', () => { this.showControls(); }, true);

    const sensRow = this.sliderRow('MOUSE SENSITIVITY', 1, 10, 4, (v) => {
      this.state.sensitivity = v / 500;
    });
    const motionRow = this.checkRow('REDUCED MOTION', (v) => {
      this.state.reducedMotion = v;
    });

    el.appendChild(startBtn);
    el.appendChild(ctrlBtn);
    el.appendChild(sensRow);
    el.appendChild(motionRow);
    return el;
  }

  private buildControls(): HTMLElement {
    const el = document.createElement('div');
    el.className = 'screen hidden';
    el.innerHTML = `
      <div class="game-title" style="font-size:2rem">CONTROLS</div>
      <div class="controls-grid">
        <div class="key">WASD</div><div>Move</div>
        <div class="key">SPACE</div><div>Jump</div>
        <div class="key">SHIFT</div><div>Sprint</div>
        <div class="key">CTRL / C</div><div>Slide</div>
        <div class="key">E</div><div>Vault / Mantle</div>
        <div class="key">R</div><div>Checkpoint restart</div>
        <div class="key">ESC</div><div>Pause</div>
      </div>
    `;
    el.appendChild(this.btn('BACK', () => { el.classList.add('hidden'); }, true));
    return el;
  }

  private buildPause(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'pause-screen';
    el.innerHTML = `<h2>PAUSED</h2>`;
    el.appendChild(this.btn('RESUME', () => { this.onResumeGame?.(); }));
    el.appendChild(this.btn('MAIN MENU', () => { this.showMain(); }, true));
    return el;
  }

  private buildFinish(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'finish-screen';
    el.innerHTML = `
      <h1>LEVEL <span>COMPLETE</span></h1>
      <div class="time-display" id="finish-times"></div>
    `;
    el.appendChild(this.btn('PLAY AGAIN', () => { this.onRestartGame?.(); }));
    el.appendChild(this.btn('MAIN MENU', () => { this.showMain(); }, true));
    return el;
  }

  private btn(label: string, cb: () => void, secondary = false): HTMLElement {
    const b = document.createElement('button');
    b.className = 'menu-btn' + (secondary ? ' secondary' : '');
    b.textContent = label;
    b.addEventListener('click', cb);
    return b;
  }

  private sliderRow(label: string, min: number, max: number, def: number, cb: (v: number) => void): HTMLElement {
    const row = document.createElement('div');
    row.className = 'settings-row';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = String(min);
    slider.max = String(max);
    slider.value = String(def);
    const val = document.createElement('span');
    val.className = 'val-display';
    val.textContent = String(def);
    slider.addEventListener('input', () => {
      val.textContent = slider.value;
      cb(Number(slider.value));
    });
    cb(def);
    row.appendChild(lbl);
    row.appendChild(slider);
    row.appendChild(val);
    return row;
  }

  private checkRow(label: string, cb: (v: boolean) => void): HTMLElement {
    const row = document.createElement('div');
    row.className = 'settings-row';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.style.width = '20px';
    chk.style.height = '20px';
    chk.style.accentColor = '#e02020';
    chk.addEventListener('change', () => cb(chk.checked));
    row.appendChild(lbl);
    row.appendChild(chk);
    return row;
  }

  showMain() {
    this.mainScreen.classList.remove('hidden');
    this.controlsScreen.classList.add('hidden');
    this.pauseScreen.classList.remove('active');
    this.finishScreen.classList.remove('active');
  }

  showControls() {
    this.controlsScreen.classList.remove('hidden');
    this.mainScreen.classList.add('hidden');
  }

  showPause() {
    this.pauseScreen.classList.add('active');
  }

  hidePause() {
    this.pauseScreen.classList.remove('active');
  }

  hideMain() {
    this.mainScreen.classList.add('hidden');
  }

  showFinish(time: number, best: number) {
    this.finishScreen.classList.add('active');
    const timesEl = document.getElementById('finish-times')!;
    timesEl.innerHTML = `
      Run time: <strong>${this.state.formatTime(time)}</strong><br/>
      Best time: <strong>${this.state.formatTime(best)}</strong>
    `;
  }
}
