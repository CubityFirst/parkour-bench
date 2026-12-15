/**
 * In-game HUD for ROOFTOP FLOW: crosshair, run timer, checkpoint progress and
 * toasts, section banners, contextual key hints, a subtle speed vignette and the
 * full-screen white flashes used for respawns and the finish.
 *
 * All DOM is built inside the #hud root (which is `pointer-events: none`); the
 * styling lives in src/styles/main.css and every class is prefixed `rf-`.
 *
 * The game calls setTime / setSpeed / hint / setCheckpointProgress / update every
 * frame, so those paths early-out when nothing changed and do not allocate: the
 * timer writes pre-built two-digit strings into persistent Text nodes and the
 * speed effect is one quantised CSS variable that only drives opacity/transform.
 */

// ---------------------------------------------------------------------------
// Tuning knobs
// ---------------------------------------------------------------------------

/** Seconds the checkpoint toast stays on screen. */
const TOAST_SECONDS = 2.5;
/** Seconds the section banner stays on screen. */
const BANNER_SECONDS = 2.8;
/** Response rate (1/s) of the speed effect as it eases toward the last setSpeed() value. */
const SPEED_RESPONSE = 6;
/**
 * Speed (0 – 1) above which the edge streaks animate. Their opacity ramp lives in
 * main.css (.rf-speed__streaks) and starts at roughly the same value.
 */
const STREAK_START = 0.45;
/**
 * Respawn flash (ms): front-loaded ramp to white, a hold that hides the teleport, fade out.
 * The core teleports ~90 ms after a fall flash starts (or right before an R-key flash),
 * so white is held until 150 ms to leave margin for a slow frame or two.
 */
const RESPAWN_RISE_MS = 80;
const RESPAWN_HOLD_MS = 70;
const RESPAWN_FALL_MS = 450;
/** Finish flash (ms): soft bloom in, long fade out, and its peak opacity. */
const FINISH_RISE_MS = 240;
const FINISH_FALL_MS = 1500;
const FINISH_PEAK = 0.85;

// ---------------------------------------------------------------------------
// Shared formatting helpers (also used by Menu.ts)
// ---------------------------------------------------------------------------

/** "00" … "99", so the per-frame timer update never builds strings. */
const PAD2: readonly string[] = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, '0'));

/** The speed effect is quantised to 1/100 steps; these are the matching CSS values. */
const SPEED_LEVELS = 100;
const SPEED_CSS: readonly string[] = Array.from({ length: SPEED_LEVELS + 1 }, (_, i) => String(i / SPEED_LEVELS));
const STREAK_LEVEL = Math.round(STREAK_START * SPEED_LEVELS);

/** Largest displayable run time, 99:59.99, in centiseconds. */
const MAX_CENTISECONDS = 99 * 6000 + 5999;

/** Seconds → whole centiseconds, truncated like a stopwatch and clamped to 0 … 99:59.99. */
function toCentiseconds(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  // The epsilon stops float noise (72.48 * 100 = 7247.999…) from dropping a hundredth.
  return Math.min(MAX_CENTISECONDS, Math.floor(seconds * 100 + 1e-6));
}

/** Formats a run time as mm:ss.cc, e.g. 72.48 → "01:12.48". */
export function formatRunTime(seconds: number): string {
  const cs = toCentiseconds(seconds);
  return `${PAD2[Math.floor(cs / 6000)]}:${PAD2[Math.floor(cs / 100) % 60]}.${PAD2[cs % 100]}`;
}

/**
 * a − b in seconds, computed from the same truncated centiseconds formatRunTime()
 * shows, so a delta always agrees with the two times on screen
 * (01:11.64 vs 01:12.48 gives -0.84, never -0.83). Bounded like the times.
 */
export function displayedDelta(a: number, b: number): number {
  return (toCentiseconds(a) - toCentiseconds(b)) / 100;
}

/** Formats a time difference with an explicit sign: "+0.84", "-1.32", "+1:02.50". */
export function formatDelta(delta: number): string {
  if (!Number.isFinite(delta)) return '';
  const cs = Math.min(MAX_CENTISECONDS, Math.round(Math.abs(delta) * 100));
  const sign = delta < 0 && cs > 0 ? '-' : '+';
  if (cs < 6000) return `${sign}${Math.floor(cs / 100)}.${PAD2[cs % 100]}`;
  return `${sign}${Math.floor(cs / 6000)}:${PAD2[Math.floor(cs / 100) % 60]}.${PAD2[cs % 100]}`;
}

/** Tone of a delta vs best: 'good' = faster (ink chip), 'bad' = slower (red), 'even' = tied (grey). */
export type DeltaTone = 'good' | 'bad' | 'even';

/** Uses the same rounding as formatDelta(), so "+0.00" is always 'even' and "-0.01" always 'good'. */
export function deltaTone(delta: number): DeltaTone {
  if (!Number.isFinite(delta) || Math.round(Math.abs(delta) * 100) === 0) return 'even';
  return delta < 0 ? 'good' : 'bad';
}

const reducedMotionQuery: MediaQueryList | null =
  typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

/** True when the OS asks for reduced motion (CSS handles the same media query). */
export function prefersReducedMotion(): boolean {
  return reducedMotionQuery?.matches ?? false;
}

// ---------------------------------------------------------------------------
// Flash keyframes (built once)
// ---------------------------------------------------------------------------

const RESPAWN_TOTAL_MS = RESPAWN_RISE_MS + RESPAWN_HOLD_MS + RESPAWN_FALL_MS;
const RESPAWN_KEYFRAMES: Keyframe[] = [
  // Front-loaded rise (~50% white after one 60 Hz frame) so an R-key teleport, which
  // happens just before the flash starts, is masked almost immediately.
  { opacity: 0, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
  { opacity: 1, offset: RESPAWN_RISE_MS / RESPAWN_TOTAL_MS },
  // Ease-in-out reveal: the white lingers a moment past the hold, then the scene returns smoothly.
  { opacity: 1, offset: (RESPAWN_RISE_MS + RESPAWN_HOLD_MS) / RESPAWN_TOTAL_MS, easing: 'cubic-bezier(0.2, 0, 0.3, 1)' },
  { opacity: 0 },
];
const RESPAWN_TIMING: KeyframeAnimationOptions = { duration: RESPAWN_TOTAL_MS };

const FINISH_TOTAL_MS = FINISH_RISE_MS + FINISH_FALL_MS;
const FINISH_KEYFRAMES: Keyframe[] = [
  { opacity: 0, easing: 'cubic-bezier(0.25, 0, 0.4, 1)' },
  { opacity: FINISH_PEAK, offset: FINISH_RISE_MS / FINISH_TOTAL_MS, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
  { opacity: 0 },
];
const FINISH_TIMING: KeyframeAnimationOptions = { duration: FINISH_TOTAL_MS };

/** Small "pop" played when a toast that is already visible gets new content. */
const POP_KEYFRAMES: Keyframe[] = [{ transform: 'scale(1.045)' }, { transform: 'scale(1)' }];
const POP_TIMING: KeyframeAnimationOptions = { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: Node): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  parent?.appendChild(node);
  return node;
}

function textNode(parent: Node, value: string): Text {
  const node = document.createTextNode(value);
  parent.appendChild(node);
  return node;
}

/** Matches "[KEY]" tokens in hint text. */
const KEY_TOKEN = /\[([^[\]]{1,24})\]/g;

/** A keycap element, e.g. keycap('shift') → <kbd class="rf-key">SHIFT</kbd>. */
function keycap(label: string): HTMLElement {
  const name = label.trim().toUpperCase();
  const key = el('kbd', name === 'SPACE' ? 'rf-key rf-key--space' : 'rf-key');
  key.textContent = name;
  return key;
}

/** Replaces the element's content with hint text, rendering [KEY] tokens as keycaps. */
function renderHint(target: HTMLElement, text: string): void {
  target.replaceChildren();
  let last = 0;
  KEY_TOKEN.lastIndex = 0;
  for (let m = KEY_TOKEN.exec(text); m !== null; m = KEY_TOKEN.exec(text)) {
    if (m.index > last) target.append(text.slice(last, m.index));
    target.append(keycap(m[1] ?? ''));
    last = m.index + m[0].length;
  }
  if (last < text.length) target.append(text.slice(last));
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------

export class HUD {
  /** Everything setVisible() hides. The flash layer lives outside it on purpose. */
  private readonly hudEl: HTMLDivElement;
  private readonly speedEl: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;
  private readonly timerMin: Text;
  private readonly timerSec: Text;
  private readonly timerCs: Text;
  private readonly cpEl: HTMLDivElement;
  private readonly cpText: Text;
  private readonly cpPips: HTMLSpanElement;
  private readonly toastEl: HTMLDivElement;
  private readonly toastCount: Text;
  private readonly toastSplit: Text;
  private readonly toastDelta: HTMLSpanElement;
  private readonly bannerEl: HTMLDivElement;
  private readonly bannerNum: Text;
  private readonly bannerTitle: Text;
  private readonly hintSlots: readonly [HTMLDivElement, HTMLDivElement];

  private shown = true;
  private shownCs = -1;
  private cpReached = -1;
  private cpTotal = -1;
  private toastLeft = 0;
  private bannerLeft = 0;
  /** Last hint() argument (raw), used to early-out on per-frame calls. */
  private hintRaw: string | null = null;
  /** Index of the hint slot currently fading in / shown, or -1. */
  private hintActive = -1;
  private speedTarget = 0;
  private speedNow = 0;
  private speedLevel = -1;
  private streaksOn = false;
  /** The in-game 'Reduced' camera-motion setting (see setReducedMotion). */
  private calm = false;
  private flashAnim: Animation | null = null;

  constructor(root: HTMLElement) {
    const hud = el('div', 'rf-hud');

    // Speed vignette + edge streaks, driven by the --rf-speed variable.
    this.speedEl = el('div', 'rf-speed', hud);
    this.speedEl.setAttribute('aria-hidden', 'true');
    el('div', 'rf-speed__vignette', this.speedEl);
    el('div', 'rf-speed__streaks', this.speedEl);

    el('div', 'rf-crosshair', hud).setAttribute('aria-hidden', 'true');

    // Top-right status plate: run timer and checkpoint progress.
    const status = el('div', 'rf-status rf-glass', hud);
    const timer = el('div', 'rf-timer', status);
    timer.setAttribute('aria-label', 'Run time');
    this.timerMin = textNode(timer, '00');
    textNode(timer, ':');
    this.timerSec = textNode(timer, '00');
    const fraction = el('span', 'rf-timer__cs', timer);
    textNode(fraction, '.');
    this.timerCs = textNode(fraction, '00');
    this.cpEl = el('div', 'rf-cp', status);
    this.cpText = textNode(el('span', 'rf-cp__label', this.cpEl), '');
    this.cpPips = el('span', 'rf-cp__pips', this.cpEl);
    this.cpEl.hidden = true;

    // Checkpoint toast (top centre).
    this.toastEl = el('div', 'rf-toast rf-glass', hud);
    this.toastEl.setAttribute('role', 'status');
    const toastTitle = el('div', 'rf-toast__title', this.toastEl);
    el('span', 'rf-toast__mark', toastTitle);
    textNode(toastTitle, 'CHECKPOINT ');
    this.toastCount = textNode(toastTitle, '');
    const toastRow = el('div', 'rf-toast__row', this.toastEl);
    this.toastSplit = textNode(el('span', 'rf-toast__split', toastRow), '');
    this.toastDelta = el('span', 'rf-delta', toastRow);

    // Section banner (left).
    this.bannerEl = el('div', 'rf-banner', hud);
    this.bannerNum = textNode(el('div', 'rf-banner__num', this.bannerEl), '');
    el('div', 'rf-banner__bar', this.bannerEl);
    const bannerBody = el('div', 'rf-banner__body', this.bannerEl);
    el('div', 'rf-banner__eyebrow', bannerBody).textContent = 'SECTION';
    this.bannerTitle = textNode(el('div', 'rf-banner__title', bannerBody), '');

    // Two hint slots so a new hint can cross-fade with the old one.
    const hints = el('div', 'rf-hints', hud);
    this.hintSlots = [el('div', 'rf-hint rf-glass', hints), el('div', 'rf-hint rf-glass', hints)];

    this.flashEl = el('div', 'rf-flash');
    this.flashEl.setAttribute('aria-hidden', 'true');

    this.hudEl = hud;
    root.append(hud, this.flashEl);
  }

  setVisible(visible: boolean): void {
    if (visible === this.shown) return;
    this.shown = visible;
    this.hudEl.classList.toggle('rf-is-hidden', !visible);
    if (!visible) {
      // Transient notifications are meaningless once the HUD was hidden (menu,
      // pause, finish), and must not pop back up at the start of the next run.
      this.toastLeft = 0;
      this.bannerLeft = 0;
      this.toastEl.classList.remove('rf-is-on');
      this.bannerEl.classList.remove('rf-is-on');
      this.speedTarget = 0;
      this.speedNow = 0;
      this.applySpeed();
    }
  }

  /** Current run time in seconds (called every frame while playing). */
  setTime(seconds: number): void {
    const cs = toCentiseconds(seconds);
    if (cs === this.shownCs) return;
    const wholeSecondChanged = Math.floor(cs / 100) !== Math.floor(this.shownCs / 100) || this.shownCs < 0;
    this.shownCs = cs;
    this.timerCs.data = PAD2[cs % 100] as string;
    if (wholeSecondChanged) {
      this.timerSec.data = PAD2[Math.floor(cs / 100) % 60] as string;
      this.timerMin.data = PAD2[Math.floor(cs / 6000)] as string;
    }
  }

  /** Small persistent indicator: "CP 2/4" plus one pip per checkpoint. */
  setCheckpointProgress(reached: number, total: number): void {
    const t = Number.isFinite(total) ? clamp(Math.floor(total), 0, 32) : 0;
    const r = Number.isFinite(reached) ? clamp(Math.floor(reached), 0, t) : 0;
    if (r === this.cpReached && t === this.cpTotal) return;
    const grew = this.cpTotal === t && r > this.cpReached;
    if (t !== this.cpTotal) {
      const pips: HTMLElement[] = [];
      for (let i = 0; i < t; i++) pips.push(el('i', 'rf-cp__pip'));
      this.cpPips.replaceChildren(...pips);
    }
    this.cpReached = r;
    this.cpTotal = t;
    this.cpText.data = `CP ${r}/${t}`;
    const pips = this.cpPips.children;
    for (let i = 0; i < pips.length; i++) {
      const pip = pips[i] as HTMLElement;
      pip.classList.toggle('rf-is-on', i < r);
      pip.classList.toggle('rf-is-new', grew && i === r - 1);
    }
    this.cpEl.hidden = t === 0;
  }

  /** Checkpoint toast. index is 1-based. deltaToBest: seconds vs best split (negative = faster) or null. */
  checkpoint(index: number, total: number, split: number, deltaToBest: number | null): void {
    const i = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
    const t = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
    this.toastCount.data = `${i}/${t}`;
    this.toastSplit.data = formatRunTime(split);
    if (deltaToBest === null || !Number.isFinite(deltaToBest)) {
      this.toastDelta.hidden = true;
    } else {
      // Compare against the best split as it was displayed (split - delta), so the
      // toast agrees with the splits table on the finish screen to the hundredth.
      const delta = displayedDelta(split, split - deltaToBest);
      this.toastDelta.hidden = false;
      this.toastDelta.textContent = formatDelta(delta);
      this.toastDelta.className = `rf-delta rf-delta--${deltaTone(delta)}`;
    }
    // Keep the persistent indicator consistent even if the caller only sends toasts.
    if (t === this.cpTotal || this.cpTotal < 0) {
      this.setCheckpointProgress(Math.max(i, this.cpReached), t);
    }
    this.toastLeft = TOAST_SECONDS;
    this.showTransient(this.toastEl);
  }

  /** Section banner, e.g. section(2, 'ROOFTOP JUMPS') → "02 · ROOFTOP JUMPS". */
  section(index: number, title: string): void {
    this.bannerNum.data = PAD2[Number.isFinite(index) ? clamp(Math.floor(index), 0, 99) : 0] as string;
    this.bannerTitle.data = title.toUpperCase();
    this.bannerLeft = BANNER_SECONDS;
    this.showTransient(this.bannerEl);
  }

  /**
   * Contextual control hint, or null to hide. Text may contain key tokens in square
   * brackets, e.g. "Hold [SHIFT] to sprint" — each token renders as a keycap.
   * Safe to call every frame: repeated text is ignored.
   */
  hint(text: string | null): void {
    if (text === this.hintRaw) return;
    this.hintRaw = text;
    const previous = this.hintActive;
    if (previous >= 0) this.hintSlots[previous]?.classList.remove('rf-is-on');
    if (text === null || text.trim() === '') {
      this.hintActive = -1;
      return;
    }
    // Render into the other slot so the outgoing hint can fade while this one rises.
    const next = previous === 0 ? 1 : 0;
    const slot = this.hintSlots[next];
    renderHint(slot, text);
    slot.classList.add('rf-is-on');
    this.hintActive = next;
  }

  /** 0 – 1 normalised speed for the subtle vignette / edge streaks (eased in update()). */
  setSpeed(speed01: number): void {
    this.speedTarget = Number.isFinite(speed01) ? clamp(speed01, 0, 1) : 0;
  }

  /**
   * The in-game 'Reduced' camera-motion setting. When on, the HUD calms down exactly
   * as it does for the OS-level prefers-reduced-motion preference (main.css,
   * .rf-hud--calm): the speed streaks stop flickering, streaks and vignette drop to
   * 40 % strength, toasts, banners and hints fade in place without sliding, and
   * refreshed toasts skip their pop. Called by Game at start-up and on every
   * settings change.
   */
  setReducedMotion(on: boolean): void {
    if (on === this.calm) return;
    this.calm = on;
    this.hudEl.classList.toggle('rf-hud--calm', on);
  }

  /**
   * Full-screen white flash. 'respawn': ~80 ms to white, a short hold, ~450 ms fade
   * (hides the teleport). 'finish': soft white bloom that fades over ~1.5 s.
   * The flash is unaffected by setVisible() so it can play over the finish screen.
   */
  flash(kind: 'respawn' | 'finish'): void {
    this.flashAnim?.cancel();
    this.flashEl.classList.toggle('rf-flash--finish', kind === 'finish');
    this.flashAnim =
      kind === 'respawn'
        ? this.flashEl.animate(RESPAWN_KEYFRAMES, RESPAWN_TIMING)
        : this.flashEl.animate(FINISH_KEYFRAMES, FINISH_TIMING);
  }

  /** Per-frame tick: expires the toast/banner and eases the speed effect. */
  update(dt: number): void {
    if (!(dt > 0)) return;
    if (this.toastLeft > 0) {
      this.toastLeft -= dt;
      if (this.toastLeft <= 0) this.toastEl.classList.remove('rf-is-on');
    }
    if (this.bannerLeft > 0) {
      this.bannerLeft -= dt;
      if (this.bannerLeft <= 0) this.bannerEl.classList.remove('rf-is-on');
    }
    // Frame-rate independent exponential ease toward the target speed.
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * SPEED_RESPONSE);
    this.speedNow += (this.speedTarget - this.speedNow) * k;
    this.applySpeed();
  }

  /** Removes the HUD's DOM and stops any running flash. */
  dispose(): void {
    this.flashAnim?.cancel();
    this.flashAnim = null;
    this.hudEl.remove();
    this.flashEl.remove();
  }

  /** Writes the quantised speed into the CSS variable, only when the level changes. */
  private applySpeed(): void {
    const level = Math.round(this.speedNow * SPEED_LEVELS);
    if (level === this.speedLevel) return;
    this.speedLevel = level;
    this.speedEl.style.setProperty('--rf-speed', SPEED_CSS[level] as string);
    const streaks = level >= STREAK_LEVEL;
    if (streaks !== this.streaksOn) {
      this.streaksOn = streaks;
      // Only run the streak flicker animation while it can actually be seen.
      this.speedEl.classList.toggle('rf-is-fast', streaks);
    }
  }

  /** Shows a toast/banner; if it is already up, refreshes it with a small pop (none when calm). */
  private showTransient(node: HTMLElement): void {
    if (node.classList.contains('rf-is-on')) {
      if (!this.calm && !prefersReducedMotion()) node.animate(POP_KEYFRAMES, POP_TIMING);
    } else {
      node.classList.add('rf-is-on');
    }
  }
}
