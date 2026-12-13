import { formatTime } from '../game/GameState.js';

function must<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`HUD is missing ${selector}`);
  return element;
}

/** In-game overlay: crosshair, run timer, speed, checkpoint notice, control hints and fade. */
export class HUD {
  private readonly root: HTMLDivElement;
  private readonly timer: HTMLDivElement;
  private readonly speed: HTMLDivElement;
  private readonly notice: HTMLDivElement;
  private readonly noticeTitle: HTMLSpanElement;
  private readonly hint: HTMLDivElement;
  private readonly fade: HTMLDivElement;
  private noticeLife = 0;
  private shownTime = '';
  private shownSpeed = '';
  private shownHint: string | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud hidden';
    this.root.innerHTML = `
      <div class="crosshair"><span class="bar h"></span><span class="bar v"></span></div>
      <div class="timer">00:00.00</div>
      <div class="speed">0.0 m/s</div>
      <div class="notice"><span class="label">CHECKPOINT</span><span class="title"></span></div>
      <div class="hint"></div>
      <div class="fade"></div>`;
    parent.appendChild(this.root);
    this.timer = must<HTMLDivElement>(this.root, '.timer');
    this.speed = must<HTMLDivElement>(this.root, '.speed');
    this.notice = must<HTMLDivElement>(this.root, '.notice');
    this.noticeTitle = must<HTMLSpanElement>(this.root, '.notice .title');
    this.hint = must<HTMLDivElement>(this.root, '.hint');
    this.fade = must<HTMLDivElement>(this.root, '.fade');
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  setTime(ms: number): void {
    const text = formatTime(ms);
    if (text === this.shownTime) return;
    this.shownTime = text;
    this.timer.textContent = text;
  }

  setSpeed(metresPerSecond: number): void {
    const text = `${metresPerSecond.toFixed(1)} m/s`;
    if (text === this.shownSpeed) return;
    this.shownSpeed = text;
    this.speed.textContent = text;
  }

  setHint(text: string | null): void {
    if (text === this.shownHint) return;
    this.shownHint = text;
    this.hint.textContent = text ?? '';
    this.hint.classList.toggle('visible', text !== null);
  }

  announceCheckpoint(title: string): void {
    this.noticeTitle.textContent = title;
    this.noticeLife = 2.8;
    this.notice.classList.add('visible');
  }

  /** Dims the screen while the player is respawning. 0 is clear, 1 is black. */
  setFade(opacity: number): void {
    this.fade.style.opacity = opacity.toFixed(3);
  }

  update(dt: number): void {
    if (this.noticeLife <= 0) return;
    this.noticeLife -= dt;
    if (this.noticeLife <= 0) this.notice.classList.remove('visible');
  }
}
