/**
 * ROOFTOP FLOW - in-game HUD.
 *
 * A handful of small, edge-hugging elements (timer, checkpoint toast, hint, message, crosshair) plus two
 * full-screen effect layers (speed lines, respawn fade). Everything is built once in the constructor; the per
 * frame setters (setTime / setSpeed / setFade / setReady) only touch the DOM when the visible value changes.
 * All styling lives in src/styles/main.css (classes prefixed "hud-").
 */
import { clamp, clamp01, formatTime } from '../utils/math';
import { el, renderHintInto } from './dom';

type Timer = ReturnType<typeof setTimeout>;

/** Seconds the checkpoint toast stays on screen. */
const TOAST_SECONDS = 2.1;
const HINT_DEFAULT_SECONDS = 4;
/** A hint stays up at least this long before another one may replace it (fast runners must still be able to read it). */
const HINT_MIN_SECONDS = 1.6;
const MESSAGE_DEFAULT_SECONDS = 1.8;
/** More pips than this would not fit the toast. */
const MAX_PIPS = 24;
/** setSpeed is quantised to this many steps per 1.0, so tiny jitter never touches the DOM. */
const SPEED_STEPS = 50;
/** setFade is quantised to this many steps per 1.0 (256 levels is all an 8 bit display can show anyway). */
const FADE_STEPS = 200;

export class HUD {
  private readonly container: HTMLElement;
  private readonly timeText: Text;
  private readonly readyEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly toastTitle: HTMLElement;
  private readonly toastLabel: HTMLElement;
  private readonly toastPips: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly messageEl: HTMLElement;
  private readonly crossEl: HTMLElement;
  private readonly speedEl: HTMLElement;
  private readonly fadeEl: HTMLElement;

  private timeString = '';
  private waiting = false;
  private crosshairOn = true;
  private lastSpeed = -1;
  private lastFade = -1;
  private pipCount = -1;

  private toastTimer: Timer | null = null;
  private hintTimer: Timer | null = null;
  /** performance.now() at which the current hint appeared. */
  private hintShownAt = 0;
  private messageTimer: Timer | null = null;
  private disposed = false;

  /** The HUD starts visible; call hide() while a menu is open. */
  constructor(root: HTMLElement) {
    const c = el('div', 'hud');
    this.container = c;

    // Speed lines and fade first so that they sit behind / above via z-index in CSS (no DOM order reliance).
    this.speedEl = el('div', 'hud-speed');
    this.speedEl.setAttribute('aria-hidden', 'true');
    this.speedEl.style.setProperty('--sp', '0');

    // Top centre: run timer + "move to start" prompt.
    const top = el('div', 'hud-top');
    const timer = el('div', 'hud-timer');
    this.timeString = formatTime(0);
    this.timeText = document.createTextNode(this.timeString);
    timer.appendChild(this.timeText);
    this.readyEl = el('div', 'hud-ready', 'MOVE TO START THE CLOCK');
    this.readyEl.setAttribute('aria-hidden', 'true');
    top.append(timer, this.readyEl);

    // Checkpoint toast (slides in from the left edge).
    this.toastEl = el('div', 'hud-toast');
    this.toastEl.setAttribute('role', 'status');
    const toastBody = el('div', 'hud-toast-body');
    this.toastTitle = el('div', 'hud-toast-title');
    this.toastLabel = el('div', 'hud-toast-label');
    this.toastPips = el('div', 'hud-pips');
    toastBody.append(this.toastTitle, this.toastLabel, this.toastPips);
    this.toastEl.appendChild(toastBody);

    this.hintEl = el('div', 'hud-hint');
    this.hintEl.setAttribute('role', 'status');

    this.messageEl = el('div', 'hud-message');
    this.messageEl.setAttribute('role', 'status');

    this.crossEl = el('div', 'hud-cross');
    this.crossEl.setAttribute('aria-hidden', 'true');

    this.fadeEl = el('div', 'hud-fade');
    this.fadeEl.setAttribute('aria-hidden', 'true');

    c.append(this.speedEl, top, this.toastEl, this.hintEl, this.messageEl, this.crossEl, this.fadeEl);
    root.appendChild(c);
  }

  show(): void {
    this.container.classList.remove('is-hidden');
  }

  hide(): void {
    this.container.classList.add('is-hidden');
  }

  /** Run timer, "M:SS.mmm". Safe to call every frame: the text node is only written when the string changes. */
  setTime(seconds: number): void {
    const s = formatTime(seconds);
    if (s === this.timeString) return;
    this.timeString = s;
    this.timeText.data = s;
  }

  /** Show the "MOVE TO START THE CLOCK" prompt (true before the first input). */
  setReady(waiting: boolean): void {
    if (waiting === this.waiting) return;
    this.waiting = waiting;
    this.readyEl.classList.toggle('is-on', waiting);
  }

  /** Slide-in toast, e.g. "CHECKPOINT 2 / 5" + label. Auto-hides after ~2 s; a new call restarts the timer. */
  showCheckpoint(index: number, total: number, label: string): void {
    if (this.disposed) return;
    this.toastTitle.textContent = `CHECKPOINT ${index} / ${total}`;
    this.toastLabel.textContent = label;
    this.toastLabel.hidden = label === '';

    // Progress pips: one per checkpoint, the reached ones red.
    const n = Math.max(0, Math.min(MAX_PIPS, Math.floor(total)));
    if (n !== this.pipCount) {
      this.pipCount = n;
      this.toastPips.textContent = '';
      for (let i = 0; i < n; i++) this.toastPips.appendChild(el('span', 'hud-pip'));
    }
    const pips = this.toastPips.children;
    for (let i = 0; i < pips.length; i++) pips[i]?.classList.toggle('is-done', i < index);

    this.toastEl.classList.add('is-on');
    if (this.toastTimer !== null) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastTimer = null;
      this.toastEl.classList.remove('is-on');
    }, TOAST_SECONDS * 1000);
  }

  /**
   * Bottom-centre contextual hint; [KEY] tokens become key caps. Replaces the current hint, but only once that one
   * has been readable for HINT_MIN_SECONDS: returns false (and changes nothing) when it is still too young, so the
   * caller can offer the new hint again a moment later. An empty text clears the hint.
   */
  showHint(text: string, durationSec: number = HINT_DEFAULT_SECONDS): boolean {
    if (this.disposed) return false;
    const now = performance.now();
    const clearing = text.trim() === '';
    if (!clearing && this.hintTimer !== null && now - this.hintShownAt < HINT_MIN_SECONDS * 1000) return false;
    if (this.hintTimer !== null) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    if (clearing) {
      this.hintEl.classList.remove('is-on');
      return true;
    }
    renderHintInto(this.hintEl, text);
    this.hintEl.classList.add('is-on');
    this.hintShownAt = now;
    this.hintTimer = setTimeout(() => {
      this.hintTimer = null;
      this.hintEl.classList.remove('is-on');
    }, Math.max(0.2, durationSec) * 1000);
    return true;
  }

  hideHint(): void {
    if (this.hintTimer !== null) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    this.hintEl.classList.remove('is-on');
  }

  /**
   * Normalised speed (0..1.2, 1 = top sprint speed) -> speed-lines vignette. Only the `--sp` custom property
   * changes (CSS maps it to opacity / scale, both compositor friendly) and only when the quantised value changes.
   */
  setSpeed(norm: number): void {
    const q = Math.round(clamp(Number.isFinite(norm) ? norm : 0, 0, 1.2) * SPEED_STEPS) / SPEED_STEPS;
    if (q === this.lastSpeed) return;
    this.lastSpeed = q;
    this.speedEl.style.setProperty('--sp', String(q));
  }

  /** Full-screen white fade, 0 (clear) .. 1 (white). Used for respawns. */
  setFade(alpha: number): void {
    const q = Math.round(clamp01(Number.isFinite(alpha) ? alpha : 0) * FADE_STEPS) / FADE_STEPS;
    if (q === this.lastFade) return;
    this.lastFade = q;
    this.fadeEl.style.opacity = String(q);
  }

  /** Short centred message such as "YOU FELL". */
  showMessage(text: string, durationSec: number = MESSAGE_DEFAULT_SECONDS): void {
    if (this.disposed) return;
    if (this.messageTimer !== null) {
      clearTimeout(this.messageTimer);
      this.messageTimer = null;
    }
    if (text.trim() === '') {
      this.messageEl.classList.remove('is-on');
      return;
    }
    this.messageEl.textContent = text;
    this.messageEl.classList.add('is-on');
    this.messageTimer = setTimeout(() => {
      this.messageTimer = null;
      this.messageEl.classList.remove('is-on');
    }, Math.max(0.2, durationSec) * 1000);
  }

  setCrosshairVisible(visible: boolean): void {
    if (visible === this.crosshairOn) return;
    this.crosshairOn = visible;
    this.crossEl.classList.toggle('is-off', !visible);
  }

  /** Remove all DOM and cancel timers. The instance is unusable afterwards (calls become harmless no-ops). */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const t of [this.toastTimer, this.hintTimer, this.messageTimer]) {
      if (t !== null) clearTimeout(t);
    }
    this.toastTimer = this.hintTimer = this.messageTimer = null;
    this.container.remove();
  }
}
