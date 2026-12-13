/**
 * In-game heads-up display: run timer, speed line, crosshair, contextual
 * control hints, checkpoint toast, section titles and full-screen flashes.
 *
 * Everything is plain DOM layered over the canvas (inside #ui-root). The
 * per-frame setters (setTime, setSpeed) cache their last output and only
 * touch the DOM when the visible result actually changes, so they are safe
 * to call every frame. One-shot animations use the Web Animations API so
 * re-triggering simply cancels and restarts them without layout thrash.
 */
import { formatTime } from '../game/GameState';

type CrosshairState = 'normal' | 'interact' | 'hidden';

/** Speed ratio above which the speed line turns red. */
const FAST_RATIO = 0.88;
/** Speed line is quantised to this many steps to avoid needless style writes. */
const SPEED_STEPS = 200;

const CHECKPOINT_TOAST_MS = 2200;
const SECTION_TITLE_MS = 2800;

/** Small DOM helper: create an element with an optional class and text. */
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

/** True when the user asked the OS for reduced motion (shortens animations). */
function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class HUD {
  private readonly container: HTMLDivElement;
  private readonly timerText: Text;
  private readonly speedBar: HTMLDivElement;
  private readonly speedFill: HTMLDivElement;
  private readonly crosshair: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly toastLabel: HTMLSpanElement;
  private readonly section: HTMLDivElement;
  private readonly sectionIndex: HTMLDivElement;
  private readonly sectionName: HTMLDivElement;
  private readonly pauseHint: HTMLDivElement;
  private readonly flashLayer: HTMLDivElement;

  // Cached last-rendered values so per-frame calls are nearly free.
  private lastTimeText = '';
  private lastSpeedStep = -1;
  private lastFast = false;
  private lastHint: string | null = null;
  private crosshairState: CrosshairState = 'normal';

  private toastAnim: Animation | null = null;
  private sectionAnim: Animation | null = null;
  private flashAnim: Animation | null = null;

  constructor(root: HTMLElement) {
    this.container = el('div', 'rf-hud');
    this.container.setAttribute('aria-hidden', 'true');

    // Timer (top center). A dedicated Text node keeps updates to a single
    // nodeValue write.
    const timer = el('div', 'rf-hud__timer');
    this.timerText = document.createTextNode(formatTime(0));
    this.lastTimeText = this.timerText.data;
    timer.appendChild(this.timerText);

    // Speed line (bottom center).
    this.speedBar = el('div', 'rf-hud__speed');
    this.speedFill = el('div', 'rf-hud__speed-fill');
    this.speedBar.appendChild(this.speedFill);

    // Crosshair (center).
    this.crosshair = el('div', 'rf-hud__crosshair');

    // Contextual hint (above the speed line).
    this.hint = el('div', 'rf-hud__hint');

    // Checkpoint toast.
    this.toast = el('div', 'rf-hud__toast');
    this.toast.appendChild(el('span', 'rf-label', 'Checkpoint'));
    this.toastLabel = el('span', 'rf-hud__toast-label');
    this.toast.appendChild(this.toastLabel);

    // Section title.
    this.section = el('div', 'rf-hud__section');
    this.sectionIndex = el('div', 'rf-hud__section-index');
    this.sectionName = el('div', 'rf-hud__section-name');
    this.section.append(this.sectionIndex, this.sectionName);

    // "Click to resume" chip.
    this.pauseHint = el('div', 'rf-hud__pause-hint');
    this.pauseHint.appendChild(el('span', 'rf-label', 'Click to resume'));

    // Full-screen flash. Lives outside the HUD container so it still plays
    // while the HUD is hidden (e.g. the finish flash under the finish menu).
    this.flashLayer = el('div', 'rf-flash');
    this.flashLayer.setAttribute('aria-hidden', 'true');

    this.container.append(
      timer,
      this.speedBar,
      this.crosshair,
      this.hint,
      this.toast,
      this.section,
      this.pauseHint,
    );
    // HUD first so menus (appended later by Menu) stack above it; the flash
    // is inserted below the menus too so it never washes out a menu panel.
    root.prepend(this.flashLayer);
    root.prepend(this.container);
  }

  show(): void {
    this.container.classList.add('is-visible');
  }

  hide(): void {
    this.container.classList.remove('is-visible');
  }

  /** Updates the run timer. Cheap: only writes when the formatted text changes. */
  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text === this.lastTimeText) return;
    this.lastTimeText = text;
    this.timerText.data = text;
  }

  /** Updates the thin speed line. Cheap: quantised and cached. */
  setSpeed(speed: number, max: number): void {
    const ratio = max > 0 ? Math.min(1, Math.max(0, speed / max)) : 0;
    const step = Math.round(ratio * SPEED_STEPS);
    if (step !== this.lastSpeedStep) {
      this.lastSpeedStep = step;
      this.speedFill.style.transform = `scaleX(${step / SPEED_STEPS})`;
    }
    const fast = ratio >= FAST_RATIO;
    if (fast !== this.lastFast) {
      this.lastFast = fast;
      this.speedBar.classList.toggle('is-fast', fast);
    }
  }

  /** Slide-in toast: "CHECKPOINT" + label, visible ~2.2 s. */
  showCheckpoint(label: string): void {
    this.toastLabel.textContent = label;
    this.toastAnim?.cancel();
    const reduced = prefersReducedMotion();
    this.toastAnim = this.toast.animate(
      [
        { opacity: 0, transform: reduced ? 'none' : 'translateX(28px)', offset: 0 },
        { opacity: 1, transform: 'none', offset: 0.1 },
        { opacity: 1, transform: 'none', offset: 0.82 },
        { opacity: 0, transform: reduced ? 'none' : 'translateX(14px)', offset: 1 },
      ],
      { duration: CHECKPOINT_TOAST_MS, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'both' },
    );
  }

  /** Large, light section title (e.g. "02" / "ROOFTOP JUMPS"), fades after ~2.8 s. */
  showSection(index: number, name: string): void {
    this.sectionIndex.textContent = String(Math.max(0, Math.floor(index))).padStart(2, '0');
    this.sectionName.textContent = name;
    this.sectionAnim?.cancel();
    const reduced = prefersReducedMotion();
    this.sectionAnim = this.section.animate(
      [
        {
          opacity: 0,
          transform: reduced ? 'translateX(-50%)' : 'translate(-50%, 10px)',
          offset: 0,
        },
        { opacity: 1, transform: 'translateX(-50%)', offset: 0.14 },
        { opacity: 1, transform: 'translateX(-50%)', offset: 0.72 },
        {
          opacity: 0,
          transform: reduced ? 'translateX(-50%)' : 'translate(-50%, -6px)',
          offset: 1,
        },
      ],
      { duration: SECTION_TITLE_MS, easing: 'ease-out', fill: 'both' },
    );
  }

  /**
   * Shows a contextual control hint, or hides it (fade) when `text` is null.
   * Square-bracket tokens become keycaps: "Hold [SHIFT] to sprint". All text
   * is inserted as text nodes, so no HTML in `text` is ever interpreted.
   */
  showHint(text: string | null): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    if (text === null || text.trim() === '') {
      // Keep the old content during the fade-out; just drop visibility.
      this.hint.classList.remove('is-visible');
      return;
    }
    this.hint.replaceChildren(...HUD.parseHint(text));
    this.hint.classList.add('is-visible');
  }

  setCrosshair(state: CrosshairState): void {
    if (state === this.crosshairState) return;
    this.crosshairState = state;
    this.crosshair.classList.toggle('is-interact', state === 'interact');
    this.crosshair.classList.toggle('is-hidden', state === 'hidden');
  }

  /** Quick full-screen white fade. 'finish' is longer and brighter. */
  flash(kind: 'respawn' | 'finish'): void {
    this.flashAnim?.cancel();
    const finish = kind === 'finish';
    const peak = finish ? 0.9 : 0.75;
    this.flashAnim = this.flashLayer.animate(
      [
        { opacity: peak, offset: 0 },
        { opacity: peak, offset: finish ? 0.12 : 0.08 },
        { opacity: 0, offset: 1 },
      ],
      { duration: finish ? 900 : 420, easing: 'ease-out', fill: 'forwards' },
    );
  }

  /** Small "Click to resume" text shown when pointer lock is lost without pausing. */
  setPauseHint(visible: boolean): void {
    this.pauseHint.classList.toggle('is-visible', visible);
  }

  /** Splits "Press [E] to vault" into text nodes and <kbd> keycaps. */
  private static parseHint(text: string): Node[] {
    const nodes: Node[] = [];
    const re = /\[([^\]]+)\]/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(text)) !== null) {
      if (match.index > last) nodes.push(document.createTextNode(text.slice(last, match.index)));
      nodes.push(el('kbd', 'rf-kbd', match[1].trim()));
      last = match.index + match[0].length;
    }
    if (last < text.length) nodes.push(document.createTextNode(text.slice(last)));
    return nodes;
  }
}
