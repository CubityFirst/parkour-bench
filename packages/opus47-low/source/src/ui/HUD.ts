export interface Settings {
  sensitivity: number;
  reducedMotion: boolean;
}

export class HUD {
  root: HTMLDivElement;
  menu: HTMLDivElement;
  finish: HTMLDivElement;
  pause: HTMLDivElement;
  hud: HTMLDivElement;
  timerEl!: HTMLDivElement;
  bestEl!: HTMLDivElement;
  hintEl!: HTMLDivElement;
  toastEl!: HTMLDivElement;
  speedEl!: HTMLDivElement;
  finishTimeEl!: HTMLDivElement;
  finishBestEl!: HTMLDivElement;
  settings: Settings = { sensitivity: 0.0022, reducedMotion: false };

  onStart: () => void = () => {};
  onRestart: () => void = () => {};
  onResume: () => void = () => {};

  constructor(root: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'ui-root';
    root.appendChild(this.root);

    this.menu = this.buildMenu();
    this.finish = this.buildFinish();
    this.pause = this.buildPause();
    this.hud = this.buildHud();
    this.root.appendChild(this.menu);
    this.root.appendChild(this.hud);
    this.root.appendChild(this.pause);
    this.root.appendChild(this.finish);

    this.setScreen('menu');
  }

  private buildMenu(): HTMLDivElement {
    const overlay = document.createElement('div');
    overlay.className = 'overlay active';
    overlay.innerHTML = `
      <div class="menu">
        <div class="sub">A parkour runner</div>
        <h1>ROOFTOP <span class="accent">FLOW</span></h1>
        <button class="primary" data-act="start">Start Run</button>
        <div class="row"><label>Mouse Sensitivity</label><input id="sens" type="range" min="1" max="60" value="22" /></div>
        <div class="row"><label>Reduce Camera Motion</label><input id="motion" type="checkbox" /></div>
        <div class="controls">
          <div><span>WASD</span> Move</div>
          <div><span>Shift</span> Sprint</div>
          <div><span>Space</span> Jump</div>
          <div><span>Ctrl / C</span> Slide</div>
          <div><span>E</span> Vault</div>
          <div><span>R</span> Restart checkpoint</div>
          <div><span>Esc</span> Pause</div>
        </div>
      </div>
    `;
    overlay.querySelector('[data-act=start]')!.addEventListener('click', () => this.onStart());
    overlay.querySelector<HTMLInputElement>('#sens')!.addEventListener('input', (e) => {
      const v = Number((e.target as HTMLInputElement).value);
      this.settings.sensitivity = 0.0001 * v;
    });
    overlay.querySelector<HTMLInputElement>('#motion')!.addEventListener('change', (e) => {
      this.settings.reducedMotion = (e.target as HTMLInputElement).checked;
    });
    return overlay;
  }

  private buildPause(): HTMLDivElement {
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.style.display = 'none';
    overlay.innerHTML = `
      <div class="menu">
        <div class="sub">Paused</div>
        <h1>ROOFTOP <span class="accent">FLOW</span></h1>
        <button class="primary" data-act="resume">Resume</button>
        <button data-act="restart">Restart Run</button>
      </div>
    `;
    overlay.querySelector('[data-act=resume]')!.addEventListener('click', () => this.onResume());
    overlay.querySelector('[data-act=restart]')!.addEventListener('click', () => this.onRestart());
    return overlay;
  }

  private buildFinish(): HTMLDivElement {
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.style.display = 'none';
    overlay.innerHTML = `
      <div class="menu finish">
        <div class="sub">Run complete</div>
        <h2>LEVEL <span style="color:#e01a1a">COMPLETE</span></h2>
        <div class="time" id="finish-time">00:00.00</div>
        <div class="best" id="finish-best">Best: --</div>
        <button class="primary" data-act="restart">Run Again</button>
      </div>
    `;
    this.finishTimeEl = overlay.querySelector('#finish-time') as HTMLDivElement;
    this.finishBestEl = overlay.querySelector('#finish-best') as HTMLDivElement;
    overlay.querySelector('[data-act=restart]')!.addEventListener('click', () => this.onRestart());
    return overlay;
  }

  private buildHud(): HTMLDivElement {
    const hud = document.createElement('div');
    hud.className = 'hud';
    hud.style.display = 'none';
    hud.innerHTML = `
      <div class="crosshair"></div>
      <div class="timer" id="timer">00:00.00</div>
      <div class="best" id="best">Best: --</div>
      <div class="hint" id="hint">Click to play. WASD + Mouse.</div>
      <div class="toast" id="toast">CHECKPOINT</div>
      <div class="speed" id="speed">0 m/s</div>
    `;
    this.timerEl = hud.querySelector('#timer') as HTMLDivElement;
    this.bestEl = hud.querySelector('#best') as HTMLDivElement;
    this.hintEl = hud.querySelector('#hint') as HTMLDivElement;
    this.toastEl = hud.querySelector('#toast') as HTMLDivElement;
    this.speedEl = hud.querySelector('#speed') as HTMLDivElement;
    return hud;
  }

  setScreen(screen: 'menu' | 'game' | 'pause' | 'finish') {
    this.menu.style.display = screen === 'menu' ? 'flex' : 'none';
    this.menu.classList.toggle('active', screen === 'menu');
    this.pause.style.display = screen === 'pause' ? 'flex' : 'none';
    this.pause.classList.toggle('active', screen === 'pause');
    this.finish.style.display = screen === 'finish' ? 'flex' : 'none';
    this.finish.classList.toggle('active', screen === 'finish');
    this.hud.style.display = screen === 'game' || screen === 'pause' ? 'block' : 'none';
  }

  setTimer(t: number) {
    this.timerEl.textContent = fmt(t);
  }

  setBest(t: number | null) {
    const txt = t == null ? 'Best: --' : `Best: ${fmt(t)}`;
    this.bestEl.textContent = txt;
    this.finishBestEl.textContent = txt;
  }

  setSpeed(mps: number) {
    this.speedEl.textContent = `${mps.toFixed(1)} m/s`;
  }

  setHint(msg: string) { this.hintEl.textContent = msg; }

  toast(msg: string) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout((this as any)._tto);
    (this as any)._tto = setTimeout(() => this.toastEl.classList.remove('show'), 1200);
  }

  showFinish(time: number) {
    this.finishTimeEl.textContent = fmt(time);
    this.setScreen('finish');
  }
}

function fmt(t: number): string {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m.toString().padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}
