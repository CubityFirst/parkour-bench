import { formatTime } from '../core/format';

/** How long the checkpoint toast stays up before fading out (ms). */
const TOAST_VISIBLE_MS = 2600;
/** Must match the fade duration of `.hud__hint` / `.hud__prompt` in main.css (ms). */
const TEXT_FADE_MS = 170;
/** At or above this fraction of `maxForBar` the speed bar turns red. */
const FAST_SPEED_RATIO = 0.82;

function createElement(tag: string, className: string, text?: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/**
 * Fills `target` with `text`, turning tokens in [BRACKETS] into key caps:
 * "[SHIFT] Sprint" -> <kbd>SHIFT</kbd> Sprint. Uses DOM nodes (never innerHTML),
 * so level-authored text cannot inject markup.
 */
function renderKeyText(target: HTMLElement, text: string): void {
  target.replaceChildren();
  const tokenPattern = /\[([^[\]]+)\]/g;
  let cursor = 0;
  for (let match = tokenPattern.exec(text); match !== null; match = tokenPattern.exec(text)) {
    if (match.index > cursor) target.append(text.slice(cursor, match.index));
    target.append(createElement('kbd', 'key', match[1]));
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) target.append(text.slice(cursor));
}

/** Removes `is-visible` without playing the fade-out transition. */
function hideInstantly(element: HTMLElement): void {
  element.style.transition = 'none';
  element.classList.remove('is-visible');
  void element.offsetWidth; // flush, so the next change animates again
  element.style.transition = '';
}

/**
 * A line of text that fades in / out and cross-fades when its content changes.
 * The element is absolutely positioned by the CSS, so changes never move
 * anything else on screen.
 */
class FadingText {
  private shownText: string | null = null;
  private pendingSwap: number | null = null;

  constructor(private readonly element: HTMLElement) {}

  set(text: string | null): void {
    const next = text === null || text === '' ? null : text;
    if (next === this.shownText) return;
    const wasVisible = this.shownText !== null;
    this.shownText = next;

    if (this.pendingSwap !== null) {
      window.clearTimeout(this.pendingSwap);
      this.pendingSwap = null;
    }

    if (next === null) {
      // Fade out; the old content stays in place while it fades.
      this.element.classList.remove('is-visible');
      return;
    }

    if (wasVisible) {
      // Cross-fade: fade the old text out, swap the content, fade back in.
      this.element.classList.remove('is-visible');
      this.pendingSwap = window.setTimeout(() => {
        this.pendingSwap = null;
        renderKeyText(this.element, next);
        this.element.classList.add('is-visible');
      }, TEXT_FADE_MS);
    } else {
      renderKeyText(this.element, next);
      this.element.classList.add('is-visible');
    }
  }

  /** Hides the text at once, without a fade, and drops a cross-fade that is still pending. */
  clear(): void {
    if (this.pendingSwap !== null) {
      window.clearTimeout(this.pendingSwap);
      this.pendingSwap = null;
    }
    this.shownText = null;
    hideInstantly(this.element);
  }
}

/**
 * In-game heads-up display. Pure DOM, driven by the game loop. Every setter
 * that is called per frame caches its last value and only touches the DOM
 * when the visible result changes.
 */
export class HUD {
  private readonly layer: HTMLElement;
  private readonly timerValue: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastLabel: HTMLElement;
  private readonly toastTime: HTMLElement;
  private readonly pips: HTMLElement;
  private readonly speedValue: HTMLElement;
  private readonly speedBar: HTMLElement;
  private readonly speedFill: HTMLElement;
  private readonly flashElement: HTMLElement;
  private readonly hint: FadingText;
  private readonly prompt: FadingText;

  private visible = false;
  private lastTimerCentis = -1;
  private lastSpeedTenths = -1;
  private lastBarPermille = -1;
  private lastFast = false;
  private lastProgressIndex = -1;
  private lastProgressTotal = -1;
  private toastTimeout: number | null = null;
  private flashAnimation: Animation | null = null;

  constructor(root: HTMLElement) {
    root.classList.add('hud');
    root.setAttribute('aria-hidden', 'true'); // decorative for assistive tech; the menus are the accessible UI
    root.replaceChildren();

    // Everything except the flash lives in `layer`, so the HUD can be hidden
    // while a flash still plays over the menu transition.
    this.layer = createElement('div', 'hud__layer');

    const crosshair = createElement('div', 'hud__crosshair');

    const timer = createElement('div', 'hud__timer');
    this.timerValue = createElement('span', 'hud__timer-value', formatTime(0));
    timer.append(this.timerValue);

    this.toast = createElement('div', 'hud__toast');
    const toastTag = createElement('span', 'hud__toast-tag', 'Checkpoint');
    const toastBody = createElement('span', 'hud__toast-body');
    this.toastLabel = createElement('span', 'hud__toast-label');
    this.toastTime = createElement('span', 'hud__toast-time');
    toastBody.append(this.toastLabel, this.toastTime);
    this.toast.append(toastTag, toastBody);

    const hintElement = createElement('div', 'hud__hint');
    const promptElement = createElement('div', 'hud__prompt');
    this.hint = new FadingText(hintElement);
    this.prompt = new FadingText(promptElement);

    const corner = createElement('div', 'hud__corner');
    this.pips = createElement('div', 'hud__pips');
    const speed = createElement('div', 'hud__speed');
    this.speedValue = createElement('span', 'hud__speed-value', '0.0');
    const speedUnit = createElement('span', 'hud__speed-unit', 'm/s');
    this.speedBar = createElement('span', 'hud__speed-bar');
    this.speedFill = createElement('span', 'hud__speed-fill');
    this.speedBar.append(this.speedFill);
    speed.append(this.speedValue, speedUnit, this.speedBar);
    corner.append(this.pips, speed);

    this.layer.append(crosshair, timer, this.toast, hintElement, promptElement, corner);
    this.flashElement = createElement('div', 'hud__flash');
    root.append(this.layer, this.flashElement);
  }

  setVisible(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    this.layer.classList.toggle('is-visible', visible);
  }

  /** Run timer. Called every frame: the DOM is only written when the displayed centisecond changes. */
  setTimer(ms: number): void {
    const centis = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 10) : 0;
    if (centis === this.lastTimerCentis) return;
    this.lastTimerCentis = centis;
    this.timerValue.textContent = formatTime(ms);
  }

  /** Speed readout (one decimal) plus a thin bar that fills towards `maxForBar`. */
  setSpeed(metersPerSecond: number, maxForBar: number): void {
    const speed = Number.isFinite(metersPerSecond) ? Math.max(0, metersPerSecond) : 0;

    const tenths = Math.round(speed * 10);
    if (tenths !== this.lastSpeedTenths) {
      this.lastSpeedTenths = tenths;
      this.speedValue.textContent = (tenths / 10).toFixed(1);
    }

    const ratio = maxForBar > 0 ? Math.min(1, speed / maxForBar) : 0;
    const permille = Math.round(ratio * 1000);
    if (permille !== this.lastBarPermille) {
      this.lastBarPermille = permille;
      this.speedFill.style.transform = `scaleX(${permille / 1000})`;
    }

    const fast = ratio >= FAST_SPEED_RATIO;
    if (fast !== this.lastFast) {
      this.lastFast = fast;
      this.speedBar.classList.toggle('is-fast', fast);
    }
  }

  /**
   * Section pips: one per checkpoint. Pips up to and including
   * `checkpointIndex` are filled, the latest one is red.
   */
  setProgress(checkpointIndex: number, totalCheckpoints: number): void {
    const total = Math.max(0, Math.floor(totalCheckpoints));
    const index = Math.floor(checkpointIndex);
    if (index === this.lastProgressIndex && total === this.lastProgressTotal) return;

    if (total !== this.lastProgressTotal) {
      const pipElements: HTMLElement[] = [];
      for (let i = 0; i < total; i++) pipElements.push(createElement('span', 'hud__pip'));
      this.pips.replaceChildren(...pipElements);
    }
    this.lastProgressIndex = index;
    this.lastProgressTotal = total;

    const pipList = this.pips.children;
    for (let i = 0; i < pipList.length; i++) {
      const pip = pipList[i]!;
      pip.classList.toggle('is-reached', i <= index);
      pip.classList.toggle('is-current', i === index);
    }
  }

  /** Toast under the timer: "CHECKPOINT" + section label + split time. Hides itself. */
  showCheckpoint(label: string, timeMs: number): void {
    this.toastLabel.textContent = label;
    this.toastTime.textContent = formatTime(timeMs);

    // Restart the entrance animation when a toast is already on screen.
    this.toast.classList.remove('is-visible');
    void this.toast.offsetWidth; // force a style flush so the transition runs again
    this.toast.classList.add('is-visible');

    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.toastTimeout = null;
      this.toast.classList.remove('is-visible');
    }, TOAST_VISIBLE_MS);
  }

  /**
   * Start of a new run: the checkpoint toast, the hint and the prompt of the
   * previous run are removed at once (they would otherwise still be fading at
   * the start line).
   */
  clearTransient(): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    hideInstantly(this.toast);
    this.hint.clear();
    this.prompt.clear();
  }

  /** Contextual control hint in the lower centre; `[KEY]` tokens render as key caps. */
  setHint(text: string | null): void {
    this.hint.set(text);
  }

  /** Small prompt just under the crosshair, e.g. "[E] Vault". */
  setActionPrompt(text: string | null): void {
    this.prompt.set(text);
  }

  /**
   * Short full-screen fade. 'respawn' whites the view out and clears quickly;
   * 'finish' dips to dark and back as a beat before the finish screen.
   * Works even while the rest of the HUD is hidden.
   */
  flash(kind: 'respawn' | 'finish'): void {
    this.flashAnimation?.cancel();
    this.flashElement.classList.toggle('hud__flash--dark', kind === 'finish');

    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const keyframes: Keyframe[] =
      kind === 'respawn'
        ? [{ opacity: calm ? 0.6 : 1 }, { opacity: 0 }]
        : [{ opacity: 0 }, { opacity: calm ? 0.3 : 0.55, offset: 0.22 }, { opacity: 0 }];
    this.flashAnimation = this.flashElement.animate(keyframes, {
      duration: kind === 'respawn' ? 520 : 900,
      easing: 'ease-out',
    });
  }
}
