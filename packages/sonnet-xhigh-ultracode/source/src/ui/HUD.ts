/**
 * In-game heads-up display: crosshair, run timer, speed read-out, route progress hairline,
 * checkpoint toast, contextual hint line and the full-screen flash.
 *
 * Design rules:
 *  - The whole layer is `pointer-events: none` and keeps the centre of the screen empty
 *    apart from the crosshair dot.
 *  - The setters are called every rendered frame, so they bail out before touching the DOM
 *    unless the visible value actually changed, and the steady-state path allocates nothing.
 *  - One-shot effects (toast, flash) use the Web Animations API: they can be re-triggered
 *    instantly, need no timers and leave nothing behind to clean up besides cancel().
 */
import { PLAYER } from '../config';
import { el, formatTime, renderKeyText, toCentiseconds } from './format';

/** Speed (m/s) at which the speed bar is full. */
const SPEED_BAR_FULL = 14;
/** The bar turns red from sprint speed upwards. */
const SPEED_BAR_HOT = PLAYER.sprintSpeed;
/** Resolution of the speed bar / progress bar writes (avoids a style write per frame). */
const SPEED_STEPS = 64;
const PROGRESS_STEPS = 1000;
const TOAST_MS = 2200;

/** ".00" .. ".99", precomputed so the timer never builds a string per frame. */
const CENTI_TEXT: readonly string[] = Array.from({ length: 100 }, (_, i) => `.${i < 10 ? '0' : ''}${i}`);

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class HUD {
  private readonly rootEl: HTMLDivElement;

  private readonly progressFill: HTMLDivElement;
  private readonly timerWhole: Text;
  private readonly timerCenti: Text;
  private readonly speedValue: Text;
  private readonly speedFill: HTMLDivElement;
  private readonly speedBox: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly toastCount: Text;
  private readonly toastTime: Text;
  private readonly toastBar: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;

  // Last values written to the DOM (-1 = nothing written yet).
  private shownCenti = -1;
  private shownWhole = -1;
  private shownSpeed = -1;
  private shownSpeedStep = -1;
  private shownHot = false;
  private shownProgress = -1;
  private hintText: string | null = null;

  private toastAnims: Animation[] = [];
  private flashAnim: Animation | null = null;

  constructor(root: HTMLElement) {
    this.rootEl = el('div', 'rf-hud');

    // Route progress: a hairline along the very top edge.
    const progress = el('div', 'rf-progress');
    this.progressFill = el('div', 'rf-progress__fill');
    progress.appendChild(this.progressFill);

    const crosshair = el('div', 'rf-crosshair');

    // Timer: whole seconds big, hundredths smaller. Text nodes are updated in place.
    const timer = el('div', 'rf-timer');
    timer.setAttribute('role', 'timer');
    this.timerWhole = document.createTextNode('0:00');
    this.timerCenti = document.createTextNode(CENTI_TEXT[0]);
    const wholeSpan = el('span', 'rf-timer__whole');
    wholeSpan.appendChild(this.timerWhole);
    const centiSpan = el('span', 'rf-timer__centi');
    centiSpan.appendChild(this.timerCenti);
    timer.append(wholeSpan, centiSpan);

    // Checkpoint toast. Hidden (opacity 0) until showCheckpoint() animates it.
    this.toast = el('div', 'rf-toast');
    this.toast.setAttribute('role', 'status');
    this.toastCount = document.createTextNode('');
    this.toastTime = document.createTextNode('');
    const toastCount = el('span', 'rf-toast__count');
    toastCount.appendChild(this.toastCount);
    const toastTime = el('span', 'rf-toast__time');
    toastTime.appendChild(this.toastTime);
    this.toastBar = el('div', 'rf-toast__bar');
    this.toast.append(el('span', 'rf-toast__label', 'CHECKPOINT'), toastCount, toastTime, this.toastBar);

    // Speed read-out, bottom-left.
    this.speedBox = el('div', 'rf-speed');
    this.speedValue = document.createTextNode('0');
    const reading = el('span', 'rf-speed__reading');
    reading.appendChild(this.speedValue);
    reading.appendChild(el('span', 'rf-speed__unit', 'M/S'));
    const speedRow = el('div', 'rf-speed__row');
    speedRow.append(el('span', 'rf-speed__label', 'SPEED'), reading);
    const speedTrack = el('div', 'rf-speed__track');
    this.speedFill = el('div', 'rf-speed__fill');
    speedTrack.appendChild(this.speedFill);
    this.speedBox.append(speedRow, speedTrack);

    this.hintEl = el('div', 'rf-hint');
    this.hintEl.setAttribute('aria-live', 'polite');

    this.flashEl = el('div', 'rf-flash');

    this.rootEl.append(progress, crosshair, timer, this.toast, this.speedBox, this.hintEl, this.flashEl);
    root.appendChild(this.rootEl);
  }

  setVisible(v: boolean): void {
    this.rootEl.classList.toggle('is-hidden', !v);
  }

  /** Run timer in seconds, displayed as m:ss.cc. Safe to call every frame. */
  setTimer(seconds: number): void {
    const centis = toCentiseconds(seconds);
    if (centis === this.shownCenti) return;
    this.shownCenti = centis;

    const whole = Math.floor(centis / 100);
    if (whole !== this.shownWhole) {
      this.shownWhole = whole;
      const secs = whole % 60;
      this.timerWhole.nodeValue = `${(whole - secs) / 60}:${secs < 10 ? '0' : ''}${secs}`;
    }
    this.timerCenti.nodeValue = CENTI_TEXT[centis % 100];
  }

  /** Horizontal speed in m/s. The bar turns red from sprint speed upwards. */
  setSpeed(metersPerSecond: number): void {
    const speed = Number.isFinite(metersPerSecond) ? Math.max(0, metersPerSecond) : 0;

    const rounded = Math.round(speed);
    if (rounded !== this.shownSpeed) {
      this.shownSpeed = rounded;
      this.speedValue.nodeValue = String(rounded);
    }

    const step = Math.min(SPEED_STEPS, Math.round((speed / SPEED_BAR_FULL) * SPEED_STEPS));
    if (step !== this.shownSpeedStep) {
      this.shownSpeedStep = step;
      this.speedFill.style.transform = `scaleX(${step / SPEED_STEPS})`;
    }

    const hot = speed >= SPEED_BAR_HOT;
    if (hot !== this.shownHot) {
      this.shownHot = hot;
      this.speedBox.classList.toggle('is-hot', hot);
    }
  }

  /** Route progress 0..1 (hairline along the top edge). */
  setProgress(fraction: number): void {
    const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
    const step = Math.round(f * PROGRESS_STEPS);
    if (step === this.shownProgress) return;
    this.shownProgress = step;
    this.progressFill.style.transform = `scaleX(${step / PROGRESS_STEPS})`;
  }

  /** "CHECKPOINT 2 / 5" + split time. Auto-hides after ~2.2 s; calling again restarts it. */
  showCheckpoint(index: number, total: number, timeSeconds: number): void {
    this.toastCount.nodeValue = `${index} / ${total}`;
    this.toastTime.nodeValue = formatTime(timeSeconds);

    for (const anim of this.toastAnims) anim.cancel();
    const reduced = prefersReducedMotion();
    const slide = reduced ? '' : 'translateY(-10px)';
    const settle = reduced ? '' : 'translateY(0)';
    const lift = reduced ? '' : 'translateY(-4px)';
    // Easing is set per keyframe segment: the effect-level `easing` would warp the whole timeline
    // and shift the hold phase, so the effect itself stays linear.
    this.toastAnims = [
      this.toast.animate(
        [
          { opacity: 0, transform: `translateX(-50%) ${slide}`, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
          { opacity: 1, transform: `translateX(-50%) ${settle}`, offset: 0.09 },
          { opacity: 1, transform: `translateX(-50%) ${settle}`, offset: 0.84, easing: 'ease-in' },
          { opacity: 0, transform: `translateX(-50%) ${lift}` },
        ],
        { duration: TOAST_MS, easing: 'linear' },
      ),
      // The red accent bar drains over the toast's lifetime.
      this.toastBar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
        duration: TOAST_MS,
        easing: 'linear',
      }),
    ];
  }

  /**
   * Contextual control hint (bottom-centre). `{KEY}` tokens become key caps.
   * Passing the text that is already shown is a cheap no-op; null / '' fades the hint out.
   */
  setHint(text: string | null): void {
    const next = text === '' ? null : text;
    if (next === this.hintText) return;
    this.hintText = next;

    if (next === null) {
      // Keep the old content in place so it can fade out.
      this.hintEl.classList.remove('is-on');
      return;
    }
    renderKeyText(this.hintEl, next);
    this.hintEl.classList.add('is-on');
  }

  /** Quick full-screen white: 'respawn' is a short blink, 'finish' a slower wash-out. */
  flash(kind: 'respawn' | 'finish'): void {
    this.flashAnim?.cancel();
    // A full-screen white pulse is a photosensitivity risk: with reduced motion use a soft, slower dip.
    const reduced = prefersReducedMotion();
    const peak = reduced ? 0.4 : kind === 'respawn' ? 0.92 : 1;
    const duration = (kind === 'respawn' ? 420 : 1500) * (reduced ? 1.6 : 1);
    this.flashAnim = this.flashEl.animate(
      [
        { opacity: 0, easing: 'ease-out' },
        { opacity: peak, offset: kind === 'respawn' ? 0.16 : 0.12, easing: 'ease-out' },
        { opacity: 0 },
      ],
      { duration, easing: 'linear' },
    );
  }

  dispose(): void {
    for (const anim of this.toastAnims) anim.cancel();
    this.toastAnims = [];
    this.flashAnim?.cancel();
    this.flashAnim = null;
    this.rootEl.remove();
  }
}
