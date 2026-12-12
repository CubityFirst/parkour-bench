export interface Settings {
  sensitivity: number;
  cameraMotion: number;
}

const STORAGE = 'rooftopflow:settings';
const BEST = 'rooftopflow:best';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE);
    if (raw) {
      const s = JSON.parse(raw);
      return { sensitivity: s.sensitivity ?? 1, cameraMotion: s.cameraMotion ?? 1 };
    }
  } catch {}
  return { sensitivity: 1, cameraMotion: 1 };
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem(STORAGE, JSON.stringify(s)); } catch {}
}
export function loadBest(): number | null {
  try {
    const raw = localStorage.getItem(BEST);
    return raw ? parseFloat(raw) : null;
  } catch { return null; }
}
export function saveBest(t: number) {
  try {
    const cur = loadBest();
    if (cur === null || t < cur) localStorage.setItem(BEST, String(t));
  } catch {}
}

export class Menu {
  root: HTMLDivElement;
  pause: HTMLDivElement;
  finish: HTMLDivElement;
  settings: Settings;
  onStart?: () => void;
  onResume?: () => void;
  onRestart?: () => void;
  onQuit?: () => void;
  onSettingsChange?: (s: Settings) => void;

  constructor() {
    this.settings = loadSettings();
    this.root = document.createElement('div');
    this.root.id = 'menu';
    this.root.innerHTML = `
      <h1>ROOFTOP <span class="accent">FLOW</span></h1>
      <p class="tagline">a first-person parkour sprint</p>
      <div class="buttons">
        <button class="menu-btn primary" data-act="start">START GAME</button>
        <button class="menu-btn" data-act="controls">CONTROLS</button>
      </div>
      <div class="settings-panel">
        <h3>Settings</h3>
        <div class="setting-row">
          <span>Mouse sensitivity</span>
          <input type="range" id="sens" min="0.3" max="2.5" step="0.05" value="${this.settings.sensitivity}" />
          <span class="val" id="sens-val">${this.settings.sensitivity.toFixed(2)}</span>
        </div>
        <div class="setting-row">
          <span>Camera motion</span>
          <input type="range" id="motion" min="0" max="1.5" step="0.05" value="${this.settings.cameraMotion}" />
          <span class="val" id="motion-val">${this.settings.cameraMotion.toFixed(2)}</span>
        </div>
      </div>
      <div class="settings-panel" id="controls-panel" style="display:none">
        <h3>Controls</h3>
        <div class="controls-list">
          <kbd>WASD</kbd><span>Move</span>
          <kbd>Mouse</kbd><span>Look</span>
          <kbd>Shift</kbd><span>Sprint</span>
          <kbd>Space</kbd><span>Jump (hold for higher)</span>
          <kbd>Ctrl / C</kbd><span>Slide</span>
          <kbd>E</kbd><span>Vault</span>
          <kbd>R</kbd><span>Restart from checkpoint</span>
          <kbd>Esc</kbd><span>Pause</span>
        </div>
      </div>
    `;
    document.body.appendChild(this.root);

    this.root.querySelector('[data-act="start"]')!.addEventListener('click', () => {
      this.hide();
      this.onStart?.();
    });
    this.root.querySelector('[data-act="controls"]')!.addEventListener('click', () => {
      const p = this.root.querySelector('#controls-panel') as HTMLDivElement;
      p.style.display = p.style.display === 'none' ? 'block' : 'none';
    });

    const sens = this.root.querySelector('#sens') as HTMLInputElement;
    const sensVal = this.root.querySelector('#sens-val') as HTMLSpanElement;
    sens.addEventListener('input', () => {
      this.settings.sensitivity = parseFloat(sens.value);
      sensVal.textContent = this.settings.sensitivity.toFixed(2);
      saveSettings(this.settings);
      this.onSettingsChange?.(this.settings);
    });
    const motion = this.root.querySelector('#motion') as HTMLInputElement;
    const motionVal = this.root.querySelector('#motion-val') as HTMLSpanElement;
    motion.addEventListener('input', () => {
      this.settings.cameraMotion = parseFloat(motion.value);
      motionVal.textContent = this.settings.cameraMotion.toFixed(2);
      saveSettings(this.settings);
      this.onSettingsChange?.(this.settings);
    });

    // Pause overlay
    this.pause = document.createElement('div');
    this.pause.className = 'overlay';
    this.pause.innerHTML = `
      <h2>PAUSED</h2>
      <div class="buttons">
        <button class="menu-btn primary" data-act="resume">RESUME</button>
        <button class="menu-btn" data-act="restart-cp">RESTART CHECKPOINT</button>
        <button class="menu-btn" data-act="quit">MAIN MENU</button>
      </div>
    `;
    document.body.appendChild(this.pause);
    this.pause.querySelector('[data-act="resume"]')!.addEventListener('click', () => this.onResume?.());
    this.pause.querySelector('[data-act="restart-cp"]')!.addEventListener('click', () => this.onRestart?.());
    this.pause.querySelector('[data-act="quit"]')!.addEventListener('click', () => this.onQuit?.());

    // Finish overlay
    this.finish = document.createElement('div');
    this.finish.className = 'overlay';
    this.finish.innerHTML = `
      <h2>LEVEL <span class="accent">COMPLETE</span></h2>
      <div class="time-big" id="finish-time">00:00.00</div>
      <div class="best" id="finish-best">BEST — --:--</div>
      <div class="buttons">
        <button class="menu-btn primary" data-act="replay">REPLAY</button>
        <button class="menu-btn" data-act="menu">MAIN MENU</button>
      </div>
    `;
    document.body.appendChild(this.finish);
    this.finish.querySelector('[data-act="replay"]')!.addEventListener('click', () => this.onRestart?.());
    this.finish.querySelector('[data-act="menu"]')!.addEventListener('click', () => this.onQuit?.());
  }

  show() { this.root.style.display = 'flex'; }
  hide() { this.root.style.display = 'none'; }
  showPause(on: boolean) { this.pause.classList.toggle('active', on); }
  showFinish(time: number) {
    const best = loadBest();
    const bestEl = this.finish.querySelector('#finish-best') as HTMLDivElement;
    const timeEl = this.finish.querySelector('#finish-time') as HTMLDivElement;
    timeEl.textContent = this.fmt(time);
    const isNew = best === null || time < best;
    saveBest(time);
    const newBest = loadBest();
    bestEl.textContent = `BEST — ${newBest !== null ? this.fmt(newBest) : '--:--'}${isNew ? '  (NEW!)' : ''}`;
    this.finish.classList.add('active');
  }
  hideFinish() { this.finish.classList.remove('active'); }
  private fmt(t: number) {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
  }
}
