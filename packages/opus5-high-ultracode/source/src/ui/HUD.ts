import { clamp, formatTime } from '../core/MathUtils.ts';
import { SLIDE_MAX_SPEED, SPRINT_SPEED } from '../core/Constants.ts';
import type { MoveMode, PlayerState } from '../player/PlayerState.ts';

/** How long the checkpoint toast stays on screen. */
const TOAST_TIME = 2.2;
/** Default lifetime for a contextual hint. */
const HINT_TIME = 3.2;
/** Duration of the white respawn flash. */
const FLASH_TIME = 0.42;
/** Speed that maps to a full speed bar / full-strength effects. */
const SPEED_MAX = SLIDE_MAX_SPEED;

/** Small DOM builder - keeps the constructor readable. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * The in-game heads-up display.
 *
 * Pure DOM + CSS - there is no second canvas and nothing here reads back any
 * layout. Everything that changes every frame (speed, crosshair splay) is
 * funnelled through a handful of quantised CSS custom properties / class
 * toggles, and each write is skipped when the value has not actually changed,
 * so a 120 Hz game loop costs essentially nothing in style recalculation.
 */
export class HUD {
  private readonly el: HTMLDivElement;
  private readonly timerEl: HTMLDivElement;
  private readonly speedValEl: HTMLSpanElement;
  private readonly speedFillEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly toastLabelEl: HTMLDivElement;
  private readonly toastNameEl: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;

  /** Countdowns, in seconds, driven by update(dt). */
  private toastTimer = 0;
  private hintTimer = 0;
  private flashTimer = 0;

  /* Last written values, so we can skip redundant DOM writes. */
  private lastTimeText = '';
  private lastSpeedText = '';
  private lastSpeedQ = -1;
  private lastFast = false;
  private lastFlashQ = -1;
  private lastMode: MoveMode | '' = '';
  private lastWallSide: -1 | 0 | 1 = 0;
  private lastSliding = false;

  constructor(root: HTMLElement) {
    this.el = el('div', 'hud');
    this.el.setAttribute('aria-hidden', 'true');

    /* ---- full-screen effect layers (behind everything else) ---------- */
    const fx = el('div', 'hud-fx');
    fx.appendChild(el('div', 'hud-edge hud-edge-l'));
    fx.appendChild(el('div', 'hud-edge hud-edge-r'));
    fx.appendChild(el('div', 'hud-wall hud-wall-l'));
    fx.appendChild(el('div', 'hud-wall hud-wall-r'));
    fx.appendChild(el('div', 'hud-slide'));
    fx.appendChild(el('div', 'hud-vignette'));
    this.flashEl = el('div', 'hud-flash');
    fx.appendChild(this.flashEl);
    this.el.appendChild(fx);

    /* ---- crosshair: a dot plus four splaying ticks -------------------- */
    const cross = el('div', 'hud-crosshair');
    cross.appendChild(el('span', 'xh-dot'));
    cross.appendChild(el('span', 'xh-tick xh-up'));
    cross.appendChild(el('span', 'xh-tick xh-down'));
    cross.appendChild(el('span', 'xh-tick xh-left'));
    cross.appendChild(el('span', 'xh-tick xh-right'));
    this.el.appendChild(cross);

    /* ---- run timer ----------------------------------------------------
       The clock and the speed readout are deliberately built from the same
       parts - value, hairline, 9px tracked-out caption - so they read as one
       typographic system at opposite corners of the frame. */
    const clock = el('div', 'hud-clock');
    this.timerEl = el('div', 'hud-timer', '0:00.00');
    this.timerEl.setAttribute('data-testid', 'hud-timer');
    this.lastTimeText = '0:00.00';
    clock.appendChild(this.timerEl);
    clock.appendChild(el('div', 'hud-caption', 'RUN TIME'));
    this.el.appendChild(clock);

    /* ---- speed readout ------------------------------------------------ */
    const speed = el('div', 'hud-speed');
    speed.setAttribute('data-testid', 'hud-speed');
    const speedRow = el('div', 'hud-speed-row');
    this.speedValEl = el('span', 'hud-speed-val', '0.0');
    this.lastSpeedText = '0.0';
    speedRow.appendChild(this.speedValEl);
    speedRow.appendChild(el('span', 'hud-speed-unit', 'M/S'));
    speed.appendChild(speedRow);
    const bar = el('div', 'hud-speed-bar');
    this.speedFillEl = el('div', 'hud-speed-fill');
    bar.appendChild(this.speedFillEl);
    speed.appendChild(bar);
    speed.appendChild(el('div', 'hud-caption', 'VELOCITY'));
    this.el.appendChild(speed);

    /* ---- checkpoint toast --------------------------------------------- */
    this.toastEl = el('div', 'hud-toast');
    this.toastEl.setAttribute('data-testid', 'hud-checkpoint');
    this.toastLabelEl = el('div', 'toast-label', '');
    this.toastNameEl = el('div', 'toast-name', '');
    this.toastEl.appendChild(this.toastLabelEl);
    this.toastEl.appendChild(this.toastNameEl);
    this.el.appendChild(this.toastEl);

    /* ---- contextual hint ----------------------------------------------- */
    this.hintEl = el('div', 'hud-hint', '');
    this.hintEl.setAttribute('data-testid', 'hud-hint');
    this.el.appendChild(this.hintEl);

    root.appendChild(this.el);
  }

  /** Run timer, formatted `m:ss.hh`. */
  setTime(seconds: number): void {
    const text = formatTime(Number.isFinite(seconds) ? seconds : 0);
    if (text !== this.lastTimeText) {
      this.lastTimeText = text;
      this.timerEl.textContent = text;
    }
  }

  /**
   * Horizontal speed in m/s. Also drives the crosshair splay, the vignette and
   * the peripheral tint through the `--spd` / `--splay` custom properties.
   */
  setSpeed(mps: number): void {
    const v = Number.isFinite(mps) ? Math.max(0, mps) : 0;

    const text = v.toFixed(1);
    if (text !== this.lastSpeedText) {
      this.lastSpeedText = text;
      this.speedValEl.textContent = text;
    }

    // Quantise to 2% steps: the CSS transitions smooth the rest, and we avoid
    // touching the style object on most frames.
    const norm = clamp(v / SPEED_MAX, 0, 1);
    const q = Math.round(norm * 50) / 50;
    if (q !== this.lastSpeedQ) {
      this.lastSpeedQ = q;
      this.el.style.setProperty('--spd', q.toFixed(2));
      // Ticks sit 5 px out at rest and splay a further 9 px at full speed.
      this.el.style.setProperty('--splay', `${(q * 9).toFixed(1)}px`);
      this.speedFillEl.style.width = `${(q * 100).toFixed(0)}%`;
    }

    const fast = v >= SPRINT_SPEED - 0.05;
    if (fast !== this.lastFast) {
      this.lastFast = fast;
      this.el.classList.toggle('is-fast', fast);
    }
  }

  /** Checkpoint toast: `CHECKPOINT 3/6` plus the section name. */
  showCheckpoint(name: string, index: number, total: number): void {
    this.toastLabelEl.textContent = `CHECKPOINT ${index}/${total}`;
    this.toastNameEl.textContent = name;
    this.toastTimer = TOAST_TIME;
    this.toastEl.classList.add('is-on');
  }

  /** Low-centre contextual hint. */
  showHint(text: string, seconds = HINT_TIME): void {
    this.hintEl.textContent = text;
    this.hintTimer = Math.max(0.1, seconds);
    this.hintEl.classList.add('is-on');
  }

  /** Reacts to the movement mode: wall-run tint, slide band, crosshair colour. */
  setState(state: PlayerState): void {
    if (state.mode !== this.lastMode) {
      const wasWallrun = this.lastMode === 'wallrun';
      const isWallrun = state.mode === 'wallrun';
      this.lastMode = state.mode;
      if (wasWallrun !== isWallrun) this.el.classList.toggle('is-wallrun', isWallrun);
    }

    // Side of the wall, so the red wash appears on the correct edge.
    const side: -1 | 0 | 1 = state.mode === 'wallrun' ? state.wallSide : 0;
    if (side !== this.lastWallSide) {
      this.lastWallSide = side;
      this.el.classList.toggle('wall-left', side === -1);
      this.el.classList.toggle('wall-right', side === 1);
    }

    const sliding = state.stance === 'slide';
    if (sliding !== this.lastSliding) {
      this.lastSliding = sliding;
      this.el.classList.toggle('is-sliding', sliding);
    }
  }

  setVisible(v: boolean): void {
    this.el.classList.toggle('is-hidden', !v);
  }

  /** Quick white flash over the whole screen (respawn). */
  flashRespawn(): void {
    this.flashTimer = FLASH_TIME;
    this.lastFlashQ = -1; // force the next update to write the opacity
  }

  /** Drives the toast / hint / flash timers. `dt` is real render-frame time. */
  update(dt: number): void {
    const step = Number.isFinite(dt) ? Math.max(0, dt) : 0;

    if (this.toastTimer > 0) {
      this.toastTimer -= step;
      if (this.toastTimer <= 0) {
        this.toastTimer = 0;
        this.toastEl.classList.remove('is-on');
      }
    }

    if (this.hintTimer > 0) {
      this.hintTimer -= step;
      if (this.hintTimer <= 0) {
        this.hintTimer = 0;
        this.hintEl.classList.remove('is-on');
      }
    }

    if (this.flashTimer > 0 || this.lastFlashQ > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - step);
      // Fade out on a slightly eased curve so the flash reads as a snap, not a dip.
      const t = this.flashTimer / FLASH_TIME;
      const q = Math.round(t * t * 20) / 20;
      if (q !== this.lastFlashQ) {
        this.lastFlashQ = q;
        this.flashEl.style.opacity = q.toFixed(2);
      }
    }
  }

  dispose(): void {
    this.el.remove();
  }
}
