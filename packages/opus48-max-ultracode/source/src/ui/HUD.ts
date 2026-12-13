import { GameState } from '../game/GameState';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  html?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

/** Minimal in-game HUD: crosshair, run timer, contextual hints, checkpoint toast. */
export class HUD {
  readonly root: HTMLDivElement;
  private readonly timerEl: HTMLDivElement;
  private readonly speedFill: HTMLDivElement;
  private readonly hintsEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly lockPrompt: HTMLDivElement;
  private toastTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'hud hidden');

    this.root.appendChild(el('div', 'vignette'));
    this.root.appendChild(el('div', 'crosshair'));

    const timerWrap = el('div', 'timer-wrap');
    this.timerEl = el('div', 'timer', '0.000');
    timerWrap.appendChild(el('div', 'timer-label', 'TIME'));
    timerWrap.appendChild(this.timerEl);
    this.root.appendChild(timerWrap);

    const speed = el('div', 'speed');
    this.speedFill = el('div', 'speed-fill');
    speed.appendChild(this.speedFill);
    speed.appendChild(el('div', 'speed-label', 'SPEED'));
    this.root.appendChild(speed);

    this.toastEl = el('div', 'toast');
    this.root.appendChild(this.toastEl);

    this.hintsEl = el('div', 'hints');
    this.root.appendChild(this.hintsEl);

    this.lockPrompt = el('div', 'lock-prompt', 'Click to resume');
    this.root.appendChild(this.lockPrompt);

    parent.appendChild(this.root);
  }

  show(): void {
    this.root.classList.remove('hidden');
  }
  hide(): void {
    this.root.classList.add('hidden');
  }

  setTime(seconds: number): void {
    this.timerEl.textContent = GameState.format(seconds);
  }

  /** speed01 in 0..1 (fraction of top sprint-ish speed). */
  setSpeed(speed01: number): void {
    this.speedFill.style.width = `${Math.min(100, speed01 * 100).toFixed(0)}%`;
  }

  setHints(html: string): void {
    this.hintsEl.innerHTML = html;
  }

  showToast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('show');
    // force reflow so the animation re-triggers
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');
    this.toastTimer = 2.2;
  }

  showLockPrompt(show: boolean): void {
    this.lockPrompt.classList.toggle('show', show);
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
  }

  dispose(): void {
    this.root.remove();
  }
}
