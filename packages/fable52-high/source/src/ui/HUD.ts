import { formatTime } from '../game/GameState';

/** Minimal in-run overlay: timer, progress pips, speed, crosshair, hints and toasts. */
export class HUD {
  private readonly root: HTMLDivElement;
  private readonly timer: HTMLElement;
  private readonly pips: HTMLElement;
  private readonly section: HTMLElement;
  private readonly speedValue: HTMLElement;
  private readonly speedBar: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastTitle: HTMLElement;
  private readonly toastDetail: HTMLElement;
  private readonly flash: HTMLElement;
  private readonly lockNote: HTMLElement;
  private hintText = '';
  private toastTimer = 0;
  private lastTimer = '';
  private lastSpeed = -1;

  constructor(parent: HTMLElement, checkpointCount: number) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-timer" aria-label="Run time"><span class="hud-label">TIME</span><span class="hud-time">0:00.00</span></div>
        <div class="hud-progress">
          <span class="hud-section"></span>
          <span class="hud-pips">${'<i></i>'.repeat(checkpointCount)}</span>
        </div>
      </div>
      <div class="crosshair" aria-hidden="true"></div>
      <div class="hud-speed" aria-hidden="true">
        <span class="hud-speed-value">0.0</span><span class="hud-speed-unit">m/s</span>
        <span class="hud-speed-track"><i></i></span>
      </div>
      <div class="hud-hint" role="status"></div>
      <div class="hud-toast" role="status"><b></b><span></span></div>
      <div class="hud-lock">Click the view to capture the mouse</div>
      <div class="hud-flash" aria-hidden="true"></div>
    `;
    parent.appendChild(this.root);
    const q = <T extends HTMLElement>(sel: string): T => this.root.querySelector(sel) as T;
    this.timer = q('.hud-time');
    this.pips = q('.hud-pips');
    this.section = q('.hud-section');
    this.speedValue = q('.hud-speed-value');
    this.speedBar = q('.hud-speed-track i');
    this.hint = q('.hud-hint');
    this.toast = q('.hud-toast');
    this.toastTitle = q('.hud-toast b');
    this.toastDetail = q('.hud-toast span');
    this.flash = q('.hud-flash');
    this.lockNote = q('.hud-lock');
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimer) {
      this.lastTimer = text;
      this.timer.textContent = text;
    }
  }

  setSpeed(speed: number): void {
    const rounded = Math.round(speed * 10) / 10;
    if (rounded === this.lastSpeed) return;
    this.lastSpeed = rounded;
    this.speedValue.textContent = rounded.toFixed(1);
    const fill = Math.max(0, Math.min(1, speed / 12.6));
    this.speedBar.style.transform = `scaleX(${fill.toFixed(3)})`;
    this.speedBar.classList.toggle('hot', speed > 10.6);
  }

  setProgress(activeIndex: number, sectionName: string): void {
    const pips = this.pips.children;
    for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i <= activeIndex);
    this.section.textContent = sectionName;
  }

  /** Contextual control hint; pass an empty string to clear it. */
  setHint(text: string): void {
    if (text === this.hintText) return;
    this.hintText = text;
    if (text) {
      this.hint.innerHTML = text
        .split(' · ')
        .map((part) => `<span>${part.replace(/\b(WASD|MOUSE|SHIFT|SPACE|CTRL|[CEWR])\b/g, '<kbd>$1</kbd>')}</span>`)
        .join('');
    }
    this.hint.classList.toggle('show', text.length > 0);
  }

  showToast(title: string, detail: string, seconds = 2.4): void {
    this.toastTitle.textContent = title;
    this.toastDetail.textContent = detail;
    this.toast.classList.remove('show');
    void this.toast.offsetWidth; // restart the transition
    this.toast.classList.add('show');
    this.toastTimer = seconds;
  }

  /** Brief white wash used when respawning. */
  flashScreen(): void {
    this.flash.classList.remove('go');
    void this.flash.offsetWidth;
    this.flash.classList.add('go');
  }

  setLockNote(visible: boolean): void {
    this.lockNote.classList.toggle('show', visible);
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('show');
    }
  }
}
