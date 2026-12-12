function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m.toString().padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}

export class HUD {
  root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private vignetteEl: HTMLDivElement;
  private toastTimeout: number | null = null;
  private hintTimeout: number | null = null;

  pauseMenu: HTMLDivElement;
  finishMenu: HTMLDivElement;
  private finishTimeEl: HTMLDivElement;
  private finishBestEl: HTMLDivElement;
  private finishNewBestEl: HTMLDivElement;

  onRestart: (() => void) | null = null;
  onResume: (() => void) | null = null;
  onQuitToMenu: (() => void) | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.className = 'hidden';
    this.root.innerHTML = `
      <div id="vignette"></div>
      <div id="crosshair"></div>
      <div id="timer">00:00.00</div>
      <div id="speed-readout"></div>
      <div id="checkpoint-toast"></div>
      <div id="hint-bar">WASD Move &nbsp;·&nbsp; SHIFT Sprint &nbsp;·&nbsp; SPACE Jump &nbsp;·&nbsp; CTRL Slide &nbsp;·&nbsp; E Vault</div>
    `;
    parent.appendChild(this.root);

    this.timerEl = this.root.querySelector('#timer')!;
    this.speedEl = this.root.querySelector('#speed-readout')!;
    this.toastEl = this.root.querySelector('#checkpoint-toast')!;
    this.hintEl = this.root.querySelector('#hint-bar')!;
    this.vignetteEl = this.root.querySelector('#vignette')!;

    this.pauseMenu = document.createElement('div');
    this.pauseMenu.id = 'pause-menu';
    this.pauseMenu.className = 'overlay hidden';
    this.pauseMenu.innerHTML = `
      <div class="panel-box" style="text-align:center;">
        <h2>Paused</h2>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <button class="menu-btn primary" data-action="resume">Resume</button>
          <button class="menu-btn" data-action="restart">Restart Run</button>
          <button class="menu-btn" data-action="quit">Quit To Menu</button>
        </div>
      </div>
    `;
    parent.appendChild(this.pauseMenu);
    this.pauseMenu.querySelector('[data-action="resume"]')!.addEventListener('click', () => this.onResume?.());
    this.pauseMenu.querySelector('[data-action="restart"]')!.addEventListener('click', () => this.onRestart?.());
    this.pauseMenu.querySelector('[data-action="quit"]')!.addEventListener('click', () => this.onQuitToMenu?.());

    this.finishMenu = document.createElement('div');
    this.finishMenu.id = 'finish-menu';
    this.finishMenu.className = 'overlay hidden';
    this.finishMenu.innerHTML = `
      <div style="text-align:center;">
        <div class="result-title complete">Level Complete</div>
        <div class="result-stats">
          <div class="result-stat">
            <div class="value" id="finish-time">00:00.00</div>
            <div class="label">Time</div>
          </div>
          <div class="result-stat">
            <div class="value" id="finish-best">--:--</div>
            <div class="label">Best Time</div>
          </div>
        </div>
        <div id="finish-newbest" style="color:#e2231a;letter-spacing:3px;margin-bottom:18px;height:18px;text-transform:uppercase;font-size:13px;"></div>
        <div style="display:flex;gap:16px;justify-content:center;">
          <button class="menu-btn primary" data-action="restart">Restart</button>
          <button class="menu-btn" data-action="quit">Main Menu</button>
        </div>
      </div>
    `;
    parent.appendChild(this.finishMenu);
    this.finishTimeEl = this.finishMenu.querySelector('#finish-time')!;
    this.finishBestEl = this.finishMenu.querySelector('#finish-best')!;
    this.finishNewBestEl = this.finishMenu.querySelector('#finish-newbest')!;
    this.finishMenu.querySelector('[data-action="restart"]')!.addEventListener('click', () => this.onRestart?.());
    this.finishMenu.querySelector('[data-action="quit"]')!.addEventListener('click', () => this.onQuitToMenu?.());
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  setTimer(seconds: number) {
    this.timerEl.textContent = formatTime(seconds);
  }

  setSpeedReadout(speed: number) {
    this.speedEl.textContent = `${Math.round(speed * 3.2)} KPH`;
  }

  setVignette(active: boolean) {
    this.vignetteEl.classList.toggle('show', active);
  }

  showCheckpointToast(label: string) {
    this.toastEl.textContent = `CHECKPOINT — ${label}`;
    this.toastEl.classList.add('show');
    if (this.toastTimeout) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => this.toastEl.classList.remove('show'), 1800);
  }

  flashHint(text: string) {
    this.hintEl.textContent = text;
    this.hintEl.style.opacity = '1';
    if (this.hintTimeout) window.clearTimeout(this.hintTimeout);
    this.hintTimeout = window.setTimeout(() => {
      this.hintEl.textContent =
        'WASD Move · SHIFT Sprint · SPACE Jump · CTRL Slide · E Vault';
    }, 3200);
  }

  showPause() {
    this.pauseMenu.classList.remove('hidden');
  }

  hidePause() {
    this.pauseMenu.classList.add('hidden');
  }

  showFinish(time: number, best: number | null, isNewBest: boolean) {
    this.finishTimeEl.textContent = formatTime(time);
    this.finishBestEl.textContent = best !== null ? formatTime(best) : '--:--';
    this.finishNewBestEl.textContent = isNewBest ? 'New Best Time' : '';
    this.finishMenu.classList.remove('hidden');
  }

  hideFinish() {
    this.finishMenu.classList.add('hidden');
  }
}
