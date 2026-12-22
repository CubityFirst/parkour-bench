/** In-game overlay: crosshair, timer, checkpoint progress, hints and notifications. */
import { formatTime } from '../game/GameState.ts';

export class HUD {
  private root: HTMLElement;
  private timer: HTMLElement;
  private progress: HTMLElement;
  private speedBar: HTMLElement;
  private hint: HTMLElement;
  private note: HTMLElement;
  private flashEl: HTMLElement;
  private hintText = '';
  private noteTimer = 0;
  private lastTimer = '';
  private lastSpeed = -1;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-timer" data-hud="timer">0:00.00</div>
        <div class="hud-progress" data-hud="progress"></div>
      </div>
      <div class="hud-cross"></div>
      <div class="hud-note" data-hud="note"></div>
      <div class="hud-hint" data-hud="hint"></div>
      <div class="hud-speed"><i data-hud="speed"></i></div>
      <div class="hud-flash" data-hud="flash"></div>`;
    parent.appendChild(this.root);
    const q = (k: string) => this.root.querySelector<HTMLElement>(`[data-hud="${k}"]`)!;
    this.timer = q('timer');
    this.progress = q('progress');
    this.speedBar = q('speed');
    this.hint = q('hint');
    this.note = q('note');
    this.flashEl = q('flash');
  }

  setVisible(v: boolean): void {
    this.root.classList.toggle('on', v);
  }

  setTimer(seconds: number): void {
    const t = formatTime(seconds);
    if (t !== this.lastTimer) {
      this.lastTimer = t;
      this.timer.textContent = t;
    }
  }

  setProgress(done: number, total: number): void {
    let html = '';
    for (let i = 0; i < total; i++) html += `<b class="${i < done ? 'done' : ''}"></b>`;
    this.progress.innerHTML = html;
  }

  setSpeed(speed: number): void {
    const pct = Math.round(Math.min(speed / 13, 1) * 100);
    if (pct !== this.lastSpeed) {
      this.lastSpeed = pct;
      this.speedBar.style.width = `${pct}%`;
      this.speedBar.classList.toggle('fast', speed > 9.5);
    }
  }

  setHint(text: string): void {
    if (text === this.hintText) return;
    this.hintText = text;
    if (text) this.hint.textContent = text;
    this.hint.classList.toggle('on', text !== '');
  }

  notify(title: string, sub = ''): void {
    this.note.innerHTML = '';
    const t = document.createElement('strong');
    t.textContent = title;
    this.note.appendChild(t);
    if (sub) {
      const s = document.createElement('span');
      s.textContent = sub;
      this.note.appendChild(s);
    }
    this.note.classList.add('on');
    this.noteTimer = 2.2;
  }

  /** Brief white fade used when respawning. */
  flash(): void {
    this.flashEl.classList.remove('go');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('go');
  }

  update(dt: number): void {
    if (this.noteTimer > 0) {
      this.noteTimer -= dt;
      if (this.noteTimer <= 0) this.note.classList.remove('on');
    }
  }
}
