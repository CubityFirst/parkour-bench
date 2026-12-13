import { formatTime } from '../game/GameState';

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Missing element #${id}`);
  return e as T;
}

/** Minimal in-game overlay: timer, checkpoint label, toasts and contextual hints. */
export class HUD {
  private readonly root = el<HTMLDivElement>('hud');
  private readonly timer = el<HTMLDivElement>('timer');
  private readonly cpLabel = el<HTMLSpanElement>('cp-label');
  private readonly speed = el<HTMLSpanElement>('speed');
  private readonly toastEl = el<HTMLDivElement>('toast');
  private readonly hintEl = el<HTMLDivElement>('hint');
  private readonly ctxEl = el<HTMLDivElement>('context-hint');
  private readonly flashEl = el<HTMLDivElement>('flash');
  private readonly vignette = el<HTMLDivElement>('vignette');

  private toastTimer = 0;
  private hintTimer = 0;
  private lastTime = '';
  private lastSpeed = -1;
  private lastCtx = '';

  show(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  setTime(t: number): void {
    const s = formatTime(t);
    if (s !== this.lastTime) {
      this.lastTime = s;
      this.timer.textContent = s;
    }
  }

  setCheckpoint(index: number, total: number): void {
    this.cpLabel.textContent = index < 0 ? 'START' : `CHECKPOINT ${index + 1} / ${total}`;
  }

  setSpeed(speed: number, motion: number): void {
    const v = Math.round(speed);
    if (v !== this.lastSpeed) {
      this.lastSpeed = v;
      this.speed.textContent = `${v} m/s`;
    }
    const k = Math.max(0, Math.min(1, (speed - 8) / 5)) * (0.25 + 0.75 * motion);
    this.vignette.style.setProperty('--speed', k.toFixed(2));
  }

  toast(text: string, seconds = 2.2): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTimer = seconds;
  }

  hint(text: string, seconds = 4.5): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.add('show');
    this.hintTimer = seconds;
  }

  clearHint(): void {
    this.hintTimer = 0;
    this.hintEl.classList.remove('show');
  }

  contextHint(text: string | null): void {
    const t = text ?? '';
    if (t === this.lastCtx) return;
    this.lastCtx = t;
    this.ctxEl.textContent = t;
    this.ctxEl.classList.toggle('show', t.length > 0);
  }

  /** White screen flash used when falling / respawning. */
  flash(opacity: number): void {
    this.flashEl.style.opacity = String(opacity);
  }

  /** Advance timers for toast / hint fading. */
  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintEl.classList.remove('show');
    }
  }

  reset(): void {
    this.toastEl.classList.remove('show');
    this.clearHint();
    this.contextHint(null);
    this.flash(0);
    this.setTime(0);
    this.toastTimer = 0;
  }
}
