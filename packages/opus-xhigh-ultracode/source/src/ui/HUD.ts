/**
 * REDLINE in-game heads-up display.
 *
 * Plain DOM styled by src/styles/main.css (`.rl-hud*`, `.rl-flash`, `.rl-key` selectors):
 * crosshair, run timer + best time, section indicator, speed readout, checkpoint toast,
 * contextual hint, action prompt, full-screen flashes, big centered messages and the
 * pointer-lock "click to continue" plate.
 *
 * Performance: the per-frame setters (setTime, setSpeed, setActionPrompt, showHint) only
 * touch the DOM when the displayed value actually changes, write to pre-created Text nodes
 * (no element churn) and drive bars with `transform`, so gameplay never forces a layout of
 * the rest of the page. The whole HUD keeps `pointer-events: none`.
 *
 * This module also exports a few small formatting / keycap helpers that Menu.ts reuses.
 */

/* -------------------------------------------------------------------------- */
/* Shared UI helpers                                                          */
/* -------------------------------------------------------------------------- */

const TWO_DIGITS: readonly string[] = Array.from({ length: 100 }, (_, i) => (i < 10 ? `0${i}` : `${i}`));

/** Zero-pads a non-negative integer to at least two digits ("7" -> "07"). */
export function pad2(value: number): string {
  return Number.isInteger(value) && value >= 0 && value < 100 ? TWO_DIGITS[value] : String(value);
}

/**
 * Converts seconds to whole centiseconds (floored, like a stopwatch).
 * The tiny epsilon stops values such as 0.29 (stored as 0.28999...) from losing a centisecond.
 */
export function toCentiseconds(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.floor(seconds * 100 + 1e-6);
}

/** "m:ss" part of a centisecond count. */
export function formatClock(centiseconds: number): string {
  const totalSeconds = Math.floor(centiseconds / 100);
  return `${Math.floor(totalSeconds / 60)}:${pad2(totalSeconds % 60)}`;
}

/** Formats centiseconds as "m:ss.cc". */
export function formatCentiseconds(centiseconds: number): string {
  return `${formatClock(centiseconds)}.${pad2(centiseconds % 100)}`;
}

/** Formats seconds as "m:ss.cc" (e.g. 62.345 -> "1:02.34"). */
export function formatTime(seconds: number): string {
  return formatCentiseconds(toCentiseconds(seconds));
}

const KEY_ALIASES: Readonly<Partial<Record<string, string>>> = {
  space: 'Space',
  spacebar: 'Space',
  control: 'Ctrl',
  controlleft: 'Ctrl',
  controlright: 'Ctrl',
  ctrl: 'Ctrl',
  shift: 'Shift',
  shiftleft: 'Shift',
  shiftright: 'Shift',
  escape: 'Esc',
  esc: 'Esc',
  enter: 'Enter',
  return: 'Enter',
  tab: 'Tab',
  alt: 'Alt',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  mouse: 'Mouse',
  lmb: 'LMB',
  rmb: 'RMB',
  click: 'Click',
};

/** Entries of a key list rendered as small separators instead of keycaps. */
const KEY_SEPARATORS: ReadonlySet<string> = new Set(['/', '+', 'or']);

/**
 * Human label for a key name. Accepts display names ("Shift", "E"), `KeyboardEvent.key`
 * values (" ", "Control") and `KeyboardEvent.code` values ("KeyE", "ShiftLeft", "Digit1").
 */
export function keyLabel(key: string): string {
  if (key === ' ') return 'Space';
  const trimmed = key.trim();
  const alias = KEY_ALIASES[trimmed.toLowerCase()];
  if (alias !== undefined) return alias;
  const code = /^(?:key|digit|numpad)([a-z0-9])$/i.exec(trimmed);
  if (code) return code[1].toUpperCase();
  return trimmed.length === 1 ? trimmed.toUpperCase() : trimmed;
}

/** Creates one `<kbd class="rl-key">` keycap. */
export function createKeycap(key: string): HTMLElement {
  const label = keyLabel(key);
  const kbd = document.createElement('kbd');
  kbd.className = label.length > 1 ? 'rl-key rl-key--wide' : 'rl-key';
  kbd.textContent = label;
  return kbd;
}

/**
 * Renders a key list as keycaps. Entries '/', '+' or 'or' become separators,
 * e.g. ['Ctrl', '/', 'C'] -> [CTRL] / [C], ['Shift', '+', 'W'] -> [SHIFT] + [W].
 */
export function createKeycaps(keys: readonly string[]): DocumentFragment {
  const fragment = document.createDocumentFragment();
  for (const key of keys) {
    const separator = key.trim().toLowerCase();
    if (key !== ' ' && KEY_SEPARATORS.has(separator)) {
      const span = document.createElement('span');
      span.className = 'rl-keysep';
      span.textContent = separator;
      fragment.append(span);
    } else {
      fragment.append(createKeycap(key));
    }
  }
  return fragment;
}

/** Finds `[data-ref="name"]` inside `scope` and checks its element type. */
export function uiRef<T extends Element>(scope: ParentNode, name: string, type: { new (): T; prototype: T }): T {
  const found = scope.querySelector(`[data-ref="${name}"]`);
  if (!(found instanceof type)) throw new Error(`REDLINE UI: missing element [data-ref="${name}"]`);
  return found;
}

/** Replaces the children of `el` with a single Text node and returns it (cheap per-frame text updates). */
export function uiText(el: Element, initial = ''): Text {
  const node = document.createTextNode(initial);
  el.replaceChildren(node);
  return node;
}

/* -------------------------------------------------------------------------- */
/* HUD                                                                        */
/* -------------------------------------------------------------------------- */

export type HudFlashKind = 'respawn' | 'checkpoint' | 'finish';

/** Sprint top speed (m/s): the speed bar is full here. */
const SPEED_BAR_FULL = 10.5;
/** The bar turns red at/above this speed and back below SPEED_HOT_OFF (hysteresis avoids flicker). */
const SPEED_HOT_ON = 9.6;
const SPEED_HOT_OFF = 9.2;
/** Exponential smoothing rate (1/s) of the displayed speed. */
const SPEED_SMOOTHING = 14;
const MPS_TO_KMH = 3.6;
/** Number of discrete bar positions; the transform is only rewritten when the step changes. */
const SPEED_BAR_STEPS = 400;

const CHECKPOINT_TOAST_SECONDS = 2.2;
const DEFAULT_MESSAGE_MS = 1200;
/** update() never advances timers by more than this per call (tab switches, breakpoints). */
const MAX_UPDATE_STEP = 0.1;

const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

interface FlashPreset {
  background: string;
  /** [offset 0..1, opacity] stops. */
  stops: ReadonlyArray<readonly [offset: number, opacity: number]>;
  durationMs: number;
  easing: string;
}

const FLASH_PRESETS: Readonly<Record<HudFlashKind, FlashPreset>> = {
  // Cool off-white cover that hides the teleport, then fades out.
  respawn: {
    background: '#eef3f8',
    stops: [
      [0, 1],
      [0.2, 0.96],
      [1, 0],
    ],
    durationMs: 620,
    easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
  },
  // Very faint red pulse that only tints the screen edges.
  checkpoint: {
    background:
      'radial-gradient(ellipse at center, rgba(224, 36, 27, 0) 50%, rgba(224, 36, 27, 0.14) 76%, rgba(224, 36, 27, 0.4) 100%)',
    stops: [
      [0, 0],
      [0.22, 1],
      [1, 0],
    ],
    durationMs: 760,
    easing: 'ease-out',
  },
  // Bright white flash when crossing the finish line.
  finish: {
    background: '#ffffff',
    stops: [
      [0, 0.94],
      [0.12, 0.94],
      [1, 0],
    ],
    durationMs: 1000,
    easing: 'ease-out',
  },
};

const HUD_TEMPLATE = `
  <div class="rl-hud__shade rl-hud__shade--top"></div>
  <div class="rl-hud__shade rl-hud__shade--corner"></div>

  <div class="rl-hud__section" data-ref="section" aria-hidden="true">
    <div class="rl-hud__section-count">
      <span class="rl-hud__section-index" data-ref="sectionIndex"></span> <span class="rl-hud__section-total" data-ref="sectionTotal"></span>
    </div>
    <div class="rl-hud__section-name" data-ref="sectionName"></div>
    <div class="rl-hud__progress"><div class="rl-hud__progress-fill" data-ref="sectionFill"></div></div>
  </div>

  <div class="rl-hud__timer" aria-hidden="true">
    <div class="rl-hud__time"><span class="rl-hud__time-main" data-ref="timeMain"></span><span class="rl-hud__time-frac" data-ref="timeFrac"></span></div>
    <div class="rl-hud__best" data-ref="best"><span class="rl-hud__best-label">BEST</span> <span data-ref="bestTime"></span></div>
  </div>

  <div class="rl-hud__toast" data-ref="toast" role="status" aria-live="polite">
    <div class="rl-hud__toast-rule" data-ref="toastRule"></div>
    <div class="rl-hud__toast-kicker">CHECKPOINT</div>
    <div class="rl-hud__toast-label" data-ref="toastLabel"></div>
  </div>

  <div class="rl-hud__crosshair"></div>

  <div class="rl-hud__action" data-ref="action">
    <kbd class="rl-key" data-ref="actionKey"></kbd>
    <span class="rl-hud__action-text" data-ref="actionText"></span>
  </div>

  <div class="rl-hud__message" data-ref="message" role="status" aria-live="polite">
    <div class="rl-hud__message-text" data-ref="messageText"></div>
    <div class="rl-hud__message-rule"></div>
    <div class="rl-hud__message-sub" data-ref="messageSub"></div>
  </div>

  <div class="rl-hud__hint" data-ref="hint" role="status" aria-live="polite">
    <div class="rl-hud__hint-keys" data-ref="hintKeys"></div>
    <div class="rl-hud__hint-text" data-ref="hintText"></div>
  </div>

  <div class="rl-hud__speed" data-ref="speed" aria-hidden="true">
    <div class="rl-hud__speed-readout"><span class="rl-hud__speed-value" data-ref="speedValue"></span><span class="rl-hud__speed-unit">KM/H</span></div>
    <div class="rl-hud__speed-bar"><div class="rl-hud__speed-fill" data-ref="speedFill"></div></div>
  </div>

  <div class="rl-hud__lock" data-ref="lock">
    <span class="rl-hud__lock-icon" aria-hidden="true"></span>
    <span class="rl-hud__lock-text">CLICK TO CONTINUE</span>
  </div>
`;

export class HUD {
  private readonly el: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;
  private readonly reducedMotion: MediaQueryList | null;

  // Timer
  private readonly timeMainText: Text;
  private readonly timeFracText: Text;
  private readonly bestEl: HTMLElement;
  private readonly bestText: Text;
  private lastTimeCs = -1;
  private lastClock = '';
  private lastBestCs = -1;

  // Section indicator
  private readonly sectionEl: HTMLElement;
  private readonly sectionIndexText: Text;
  private readonly sectionTotalText: Text;
  private readonly sectionNameText: Text;
  private readonly sectionFill: HTMLElement;
  private sectionIndex = -1;
  private sectionTotal = -1;
  private sectionName = '';

  // Speed readout
  private readonly speedEl: HTMLElement;
  private readonly speedText: Text;
  private readonly speedFill: HTMLElement;
  private targetSpeed = 0;
  private shownSpeed = 0;
  private lastKmh = -1;
  private lastBarStep = -1;
  private speedHot = false;

  // Checkpoint toast
  private readonly toastEl: HTMLElement;
  private readonly toastRule: HTMLElement;
  private readonly toastLabelText: Text;
  private toastTimer = 0;

  // Contextual hint
  private readonly hintEl: HTMLElement;
  private readonly hintKeysEl: HTMLElement;
  private readonly hintTextEl: HTMLElement;
  private readonly hintText: Text;
  private hintKeys: string[] = [];
  private hintMessage = '';
  private hintVisible = false;

  // Action prompt
  private readonly actionEl: HTMLElement;
  private readonly actionKeyEl: HTMLElement;
  private readonly actionKeyText: Text;
  private readonly actionText: Text;
  private actionLabel = '';
  private actionKey = '';
  private actionVisible = false;

  // Big message
  private readonly messageEl: HTMLElement;
  private readonly messageTextEl: HTMLElement;
  private readonly messageText: Text;
  private readonly messageSubEl: HTMLElement;
  private readonly messageSubText: Text;
  private messageTimer = 0;
  private messageVisible = false;

  // Pointer-lock prompt
  private readonly lockEl: HTMLElement;
  private lockVisible = false;

  private visible = false;
  private flashAnimation: Animation | null = null;

  constructor(root: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'rl-hud is-hidden';
    this.el.innerHTML = HUD_TEMPLATE;

    this.flashEl = document.createElement('div');
    this.flashEl.className = 'rl-flash';
    this.flashEl.setAttribute('aria-hidden', 'true');

    this.reducedMotion =
      typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    const el = this.el;
    this.timeMainText = uiText(uiRef(el, 'timeMain', HTMLElement), '0:00');
    this.timeFracText = uiText(uiRef(el, 'timeFrac', HTMLElement), '.00');
    this.bestEl = uiRef(el, 'best', HTMLElement);
    this.bestText = uiText(uiRef(el, 'bestTime', HTMLElement));

    this.sectionEl = uiRef(el, 'section', HTMLElement);
    this.sectionIndexText = uiText(uiRef(el, 'sectionIndex', HTMLElement));
    this.sectionTotalText = uiText(uiRef(el, 'sectionTotal', HTMLElement));
    this.sectionNameText = uiText(uiRef(el, 'sectionName', HTMLElement));
    this.sectionFill = uiRef(el, 'sectionFill', HTMLElement);

    this.speedEl = uiRef(el, 'speed', HTMLElement);
    this.speedText = uiText(uiRef(el, 'speedValue', HTMLElement), '0');
    this.speedFill = uiRef(el, 'speedFill', HTMLElement);

    this.toastEl = uiRef(el, 'toast', HTMLElement);
    this.toastRule = uiRef(el, 'toastRule', HTMLElement);
    this.toastLabelText = uiText(uiRef(el, 'toastLabel', HTMLElement));

    this.hintEl = uiRef(el, 'hint', HTMLElement);
    this.hintKeysEl = uiRef(el, 'hintKeys', HTMLElement);
    this.hintTextEl = uiRef(el, 'hintText', HTMLElement);
    this.hintText = uiText(this.hintTextEl);

    this.actionEl = uiRef(el, 'action', HTMLElement);
    this.actionKeyEl = uiRef(el, 'actionKey', HTMLElement);
    this.actionKeyText = uiText(this.actionKeyEl, 'E');
    this.actionText = uiText(uiRef(el, 'actionText', HTMLElement));

    this.messageEl = uiRef(el, 'message', HTMLElement);
    this.messageTextEl = uiRef(el, 'messageText', HTMLElement);
    this.messageText = uiText(this.messageTextEl);
    this.messageSubEl = uiRef(el, 'messageSub', HTMLElement);
    this.messageSubText = uiText(this.messageSubEl);

    this.lockEl = uiRef(el, 'lock', HTMLElement);

    root.append(this.el, this.flashEl);
  }

  /** Shows or hides the whole HUD (fades). The HUD starts hidden. Flashes are unaffected. */
  setVisible(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    this.el.classList.toggle('is-hidden', !visible);
  }

  /** Run timer, "m:ss.cc". Safe to call every frame. */
  setTime(seconds: number): void {
    const cs = toCentiseconds(seconds);
    if (cs === this.lastTimeCs) return;
    this.lastTimeCs = cs;
    const clock = formatClock(cs);
    if (clock !== this.lastClock) {
      this.lastClock = clock;
      this.timeMainText.data = clock;
    }
    this.timeFracText.data = `.${pad2(cs % 100)}`;
  }

  /** Best time shown under the timer; null hides it. */
  setBest(seconds: number | null): void {
    const cs = seconds === null || !Number.isFinite(seconds) || seconds <= 0 ? -1 : toCentiseconds(seconds);
    if (cs === this.lastBestCs) return;
    this.lastBestCs = cs;
    if (cs >= 0) this.bestText.data = formatCentiseconds(cs);
    this.bestEl.classList.toggle('is-visible', cs >= 0);
  }

  /**
   * Latest horizontal speed sample in m/s. The readout (km/h) and bar are smoothed and
   * rendered in update(dt); the bar is full at 10.5 m/s and turns red near that speed.
   */
  setSpeed(metersPerSecond: number): void {
    this.targetSpeed = Number.isFinite(metersPerSecond) ? Math.max(0, metersPerSecond) : 0;
  }

  /** Section indicator, e.g. setSection(2, 6, 'Rooftop jumps') -> "02 / 06  ROOFTOP JUMPS". `index` is 1-based. */
  setSection(index: number, total: number, name: string): void {
    const safeTotal = Math.max(1, Math.round(total));
    const safeIndex = Math.min(Math.max(0, Math.round(index)), safeTotal);
    if (safeIndex === this.sectionIndex && safeTotal === this.sectionTotal && name === this.sectionName) return;
    const changedIndex = this.sectionIndex >= 0 && safeIndex !== this.sectionIndex;
    this.sectionIndex = safeIndex;
    this.sectionTotal = safeTotal;
    this.sectionName = name;

    this.sectionIndexText.data = pad2(safeIndex);
    this.sectionTotalText.data = `/ ${pad2(safeTotal)}`;
    this.sectionNameText.data = name;
    this.sectionFill.style.transform = `scaleX(${safeIndex / safeTotal})`;
    this.sectionEl.classList.add('is-visible');

    if (changedIndex && !this.prefersReducedMotion()) {
      this.sectionEl.animate(
        [
          { opacity: 0.25, transform: 'translateX(-6px)' },
          { opacity: 1, transform: 'translateX(0)' },
        ],
        { duration: 320, easing: EASE_OUT },
      );
    }
  }

  /** "CHECKPOINT" toast with a label (auto-hides after ~2.2 s of update() time). */
  showCheckpoint(label: string): void {
    const wasVisible = this.toastTimer > 0;
    this.toastLabelText.data = label;
    this.toastTimer = CHECKPOINT_TOAST_SECONDS;
    this.toastEl.classList.add('is-visible');
    // Already on screen: re-sweep the red rule so the new checkpoint still reads as an event.
    if (wasVisible && !this.prefersReducedMotion()) {
      this.toastRule.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: 420,
        easing: EASE_OUT,
      });
    }
  }

  /**
   * Contextual hint at the bottom: keycaps + text. Stays until hideHint() or replaced.
   * Calling it again with the same content is a no-op, so it can be called every frame.
   * Key entries '/', '+', 'or' render as separators (e.g. ['Ctrl', '/', 'C']).
   */
  showHint(text: string, keys: string[]): void {
    const sameContent = text === this.hintMessage && sameStrings(keys, this.hintKeys);
    if (sameContent && this.hintVisible) return;

    if (!sameContent) {
      this.hintMessage = text;
      this.hintKeys = keys.slice();
      this.hintKeysEl.replaceChildren(createKeycaps(keys));
      this.hintText.data = text;
      // Replacing a visible hint: quick content cross-fade instead of a full exit/enter.
      if (this.hintVisible && !this.prefersReducedMotion()) {
        const frames: Keyframe[] = [
          { opacity: 0, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ];
        const timing: KeyframeAnimationOptions = { duration: 200, easing: EASE_OUT };
        this.hintKeysEl.animate(frames, timing);
        this.hintTextEl.animate(frames, timing);
      }
    }
    this.hintVisible = true;
    this.hintEl.classList.add('is-visible');
  }

  hideHint(): void {
    if (!this.hintVisible) return;
    this.hintVisible = false;
    this.hintEl.classList.remove('is-visible');
  }

  /** Prompt under the crosshair, e.g. setActionPrompt('Vault', 'E') -> [E] VAULT. null hides it. Per-frame safe. */
  setActionPrompt(text: string | null, key = 'E'): void {
    if (text === null || text === '') {
      if (this.actionVisible) {
        this.actionVisible = false;
        this.actionEl.classList.remove('is-visible');
      }
      return;
    }
    if (text !== this.actionLabel) {
      this.actionLabel = text;
      this.actionText.data = text;
    }
    if (key !== this.actionKey) {
      this.actionKey = key;
      const label = keyLabel(key);
      this.actionKeyText.data = label;
      this.actionKeyEl.classList.toggle('rl-key--wide', label.length > 1);
    }
    if (!this.actionVisible) {
      this.actionVisible = true;
      this.actionEl.classList.add('is-visible');
    }
  }

  /** Brief full-screen overlay: respawn (off-white fade), checkpoint (faint red edge pulse), finish (white flash). */
  flash(kind: HudFlashKind): void {
    const preset = FLASH_PRESETS[kind];
    // Reduced motion: keep the cue but halve its intensity (large bright flashes can be uncomfortable).
    const intensity = this.prefersReducedMotion() ? 0.5 : 1;
    const keyframes: Keyframe[] = preset.stops.map(([offset, opacity]) => ({ offset, opacity: opacity * intensity }));
    this.flashAnimation?.cancel();
    this.flashEl.style.background = preset.background;
    this.flashAnimation = this.flashEl.animate(keyframes, {
      duration: preset.durationMs,
      easing: preset.easing,
    });
  }

  /** Large centered text (e.g. "GO") with an optional subline; fades after durationMs (default 1200) of update() time. */
  showMessage(text: string, sub?: string, durationMs: number = DEFAULT_MESSAGE_MS): void {
    const subtitle = sub ?? '';
    this.messageText.data = text;
    this.messageSubText.data = subtitle;
    this.messageSubEl.hidden = subtitle === '';
    this.messageTimer = Math.max(0, Number.isFinite(durationMs) ? durationMs : DEFAULT_MESSAGE_MS) / 1000;
    this.messageVisible = true;
    this.messageEl.classList.add('is-visible');
    if (!this.prefersReducedMotion()) {
      this.messageTextEl.animate(
        [
          { opacity: 0, transform: 'scale(1.12)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 240, easing: EASE_OUT },
      );
    }
  }

  /** Centered "CLICK TO CONTINUE" plate (pointer-events stay off; the game listens on #game-root). */
  setLockPrompt(visible: boolean): void {
    if (visible === this.lockVisible) return;
    this.lockVisible = visible;
    this.lockEl.classList.toggle('is-visible', visible);
    this.el.classList.toggle('has-lock', visible);
  }

  /** Hides all transient elements (toast, message, hint, action prompt, lock prompt). Useful on restart/quit. */
  reset(): void {
    this.toastTimer = 0;
    this.toastEl.classList.remove('is-visible');
    this.messageTimer = 0;
    this.messageVisible = false;
    this.messageEl.classList.remove('is-visible');
    this.hideHint();
    this.setActionPrompt(null);
    this.setLockPrompt(false);
    this.targetSpeed = 0;
    this.shownSpeed = 0;
    this.renderSpeed(0);
  }

  /** Advances toast/message timers and speed smoothing. Call once per rendered frame with dt in seconds. */
  update(dt: number): void {
    const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), MAX_UPDATE_STEP) : 0;

    if (this.toastTimer > 0) {
      this.toastTimer -= step;
      if (this.toastTimer <= 0) {
        this.toastTimer = 0;
        this.toastEl.classList.remove('is-visible');
      }
    }

    if (this.messageVisible) {
      this.messageTimer -= step;
      if (this.messageTimer <= 0) {
        this.messageTimer = 0;
        this.messageVisible = false;
        this.messageEl.classList.remove('is-visible');
      }
    }

    // Frame-rate independent exponential smoothing toward the latest speed sample.
    const blend = 1 - Math.exp(-SPEED_SMOOTHING * step);
    this.shownSpeed += (this.targetSpeed - this.shownSpeed) * blend;
    if (Math.abs(this.targetSpeed - this.shownSpeed) < 0.005) this.shownSpeed = this.targetSpeed;
    this.renderSpeed(this.shownSpeed);
  }

  dispose(): void {
    this.flashAnimation?.cancel();
    this.flashAnimation = null;
    for (const animation of this.el.getAnimations({ subtree: true })) animation.cancel();
    this.el.remove();
    this.flashEl.remove();
  }

  private renderSpeed(speed: number): void {
    const kmh = Math.round(speed * MPS_TO_KMH);
    if (kmh !== this.lastKmh) {
      this.lastKmh = kmh;
      this.speedText.data = String(kmh);
    }

    const barStep = Math.round(Math.min(speed / SPEED_BAR_FULL, 1) * SPEED_BAR_STEPS);
    if (barStep !== this.lastBarStep) {
      this.lastBarStep = barStep;
      this.speedFill.style.transform = `scaleX(${barStep / SPEED_BAR_STEPS})`;
    }

    const hot = this.speedHot ? speed > SPEED_HOT_OFF : speed >= SPEED_HOT_ON;
    if (hot !== this.speedHot) {
      this.speedHot = hot;
      this.speedEl.classList.toggle('is-hot', hot);
    }
  }

  private prefersReducedMotion(): boolean {
    return this.reducedMotion?.matches ?? false;
  }
}

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
