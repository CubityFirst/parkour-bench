import type { MoveState, PlayerSnapshot } from '../core/types';
import { MovementConfig } from '../player/MovementConfig';
import { formatTime } from './Settings';

/** Speed at which the speed bar is full. A boosted slide tops out around here. */
const SPEED_BAR_MAX = MovementConfig.slideMaxSpeed;
const TOAST_DURATION_MS = 2600;

const STATE_LABELS: Record<MoveState, string> = {
  ground: '',
  air: '',
  slide: 'SLIDE',
  wallrun: 'WALL RUN',
  vault: 'VAULT',
  mantle: 'CLIMB',
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  parent?.appendChild(node);
  return node;
}

/**
 * In-game overlay. Purely presentational: the game pushes values in, and every setter
 * compares against what is already displayed so a 60 Hz caller costs almost no DOM work.
 */
export class HUD {
  readonly element: HTMLDivElement;

  private readonly timerEl: HTMLDivElement;
  private readonly pipsEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly toastNameEl: HTMLSpanElement;
  private readonly toastTimeEl: HTMLSpanElement;
  private readonly stateEl: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private readonly speedValueEl: HTMLSpanElement;
  private readonly speedFillEl: HTMLDivElement;
  private readonly speedEl: HTMLDivElement;
  private readonly flashEl: HTMLDivElement;

  private visible = false;
  private shownTime = '';
  private shownSpeedText = '';
  private shownSpeedPercent = -1;
  private shownSpeedFast = false;
  private shownState = '';
  private shownHint: string | null = null;
  private shownProgressIndex = -1;
  private shownProgressTotal = -1;
  private pips: HTMLSpanElement[] = [];
  private toastTimer: number | null = null;
  private hintClearTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.element = el('div', 'hud');
    this.element.setAttribute('aria-hidden', 'true');

    const crosshair = el('div', 'hud-crosshair', this.element);
    el('span', 'hud-crosshair-ring', crosshair);
    el('span', 'hud-crosshair-dot', crosshair);

    const top = el('div', 'hud-top', this.element);
    this.timerEl = el('div', 'hud-timer', top);
    this.pipsEl = el('div', 'hud-pips', top);

    this.toastEl = el('div', 'hud-toast', this.element);
    const toastLabel = el('span', 'hud-toast-label', this.toastEl);
    toastLabel.textContent = 'CHECKPOINT';
    this.toastNameEl = el('span', 'hud-toast-name', this.toastEl);
    this.toastTimeEl = el('span', 'hud-toast-time', this.toastEl);

    this.stateEl = el('div', 'hud-state', this.element);
    this.hintEl = el('div', 'hud-hint', this.element);

    this.speedEl = el('div', 'hud-speed', this.element);
    const speedReadout = el('div', 'hud-speed-readout', this.speedEl);
    this.speedValueEl = el('span', 'hud-speed-value', speedReadout);
    const unit = el('span', 'hud-speed-unit', speedReadout);
    unit.textContent = 'M/S';
    const track = el('div', 'hud-speed-track', this.speedEl);
    this.speedFillEl = el('div', 'hud-speed-fill', track);

    this.flashEl = el('div', 'hud-flash', this.element);

    this.setTime(0);
    this.setSpeed(0);
    root.appendChild(this.element);
  }

  get isVisible(): boolean {
    return this.visible;
  }

  show(): void {
    if (this.visible) return;
    this.visible = true;
    this.element.classList.add('is-visible');
  }

  hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.element.classList.remove('is-visible');
  }

  setVisible(visible: boolean): void {
    if (visible) this.show();
    else this.hide();
  }

  /** Run timer, in seconds. */
  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text === this.shownTime) return;
    this.shownTime = text;
    this.timerEl.textContent = text;
  }

  /** Horizontal speed in m/s. */
  setSpeed(mps: number): void {
    const speed = Number.isFinite(mps) ? Math.max(0, mps) : 0;

    const text = speed.toFixed(1);
    if (text !== this.shownSpeedText) {
      this.shownSpeedText = text;
      this.speedValueEl.textContent = text;
    }

    const percent = Math.round(Math.min(1, speed / SPEED_BAR_MAX) * 100);
    if (percent !== this.shownSpeedPercent) {
      this.shownSpeedPercent = percent;
      this.speedFillEl.style.transform = `scaleX(${percent / 100})`;
    }

    // The bar picks up the guide colour once the runner is carrying real sprint momentum.
    const fast = speed >= MovementConfig.sprintSpeed - 0.5;
    if (fast !== this.shownSpeedFast) {
      this.shownSpeedFast = fast;
      this.speedEl.classList.toggle('is-fast', fast);
    }
  }

  /** Small tag under the crosshair for special moves. Ground/air (or null) clears it. */
  setState(state: MoveState | null): void {
    const label = state ? STATE_LABELS[state] : '';
    if (label === this.shownState) return;
    this.shownState = label;
    if (label) {
      this.stateEl.textContent = label;
      this.stateEl.classList.add('is-visible');
    } else {
      // Text is left in place so it fades out instead of vanishing.
      this.stateEl.classList.remove('is-visible');
    }
  }

  /** Convenience: speed readout + move tag from a player snapshot. */
  update(snapshot: PlayerSnapshot): void {
    this.setSpeed(snapshot.speed);
    this.setState(snapshot.state);
  }

  /** Contextual control hint. Pass null to fade it out. */
  setHint(text: string | null): void {
    const next = text && text.trim() ? text : null;
    if (next === this.shownHint) return;
    this.shownHint = next;
    if (this.hintClearTimer !== null) {
      window.clearTimeout(this.hintClearTimer);
      this.hintClearTimer = null;
    }
    if (next) {
      this.renderHint(next);
      this.hintEl.classList.add('is-visible');
    } else {
      this.hintEl.classList.remove('is-visible');
      this.hintClearTimer = window.setTimeout(() => {
        this.hintClearTimer = null;
        this.hintEl.textContent = '';
      }, 400);
    }
  }

  /** Checkpoint toast: "CHECKPOINT - <name>" with the split time underneath. */
  showCheckpoint(name: string, splitSeconds?: number | null): void {
    this.toastNameEl.textContent = name.toUpperCase();
    const hasSplit = typeof splitSeconds === 'number' && Number.isFinite(splitSeconds);
    this.toastTimeEl.textContent = hasSplit ? formatTime(splitSeconds) : '';
    this.toastTimeEl.hidden = !hasSplit;

    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.restartAnimationClass(this.toastEl, 'is-visible');
    this.toastTimer = window.setTimeout(() => {
      this.toastTimer = null;
      this.toastEl.classList.remove('is-visible');
    }, TOAST_DURATION_MS);
  }

  /**
   * Section progress pips. `index` = number of sections cleared so far (0..total);
   * the pip at `index` is marked as the current one.
   */
  setProgress(index: number, total: number): void {
    const count = Math.max(0, Math.floor(total));
    const done = Math.min(count, Math.max(0, Math.floor(index)));
    if (count !== this.shownProgressTotal) {
      this.shownProgressTotal = count;
      this.shownProgressIndex = -1;
      this.pipsEl.textContent = '';
      this.pips = [];
      for (let i = 0; i < count; i++) this.pips.push(el('span', 'hud-pip', this.pipsEl));
    }
    if (done === this.shownProgressIndex) return;
    this.shownProgressIndex = done;
    for (let i = 0; i < this.pips.length; i++) {
      const pip = this.pips[i];
      pip.classList.toggle('is-done', i < done);
      pip.classList.toggle('is-current', i === done);
    }
  }

  /** Brief paper-coloured fade used when the player is put back at a checkpoint. */
  flashRespawn(): void {
    this.restartAnimationClass(this.flashEl, 'is-active');
  }

  /** Clears transient elements (toast, hint, move tag) - call when a run restarts. */
  reset(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl.classList.remove('is-visible');
    this.flashEl.classList.remove('is-active');
    this.setHint(null);
    this.setState(null);
    this.setTime(0);
    this.setSpeed(0);
  }

  dispose(): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    if (this.hintClearTimer !== null) window.clearTimeout(this.hintClearTimer);
    this.toastTimer = null;
    this.hintClearTimer = null;
    this.element.remove();
  }

  /**
   * Renders a hint, turning [KEY] markers into key caps:
   * "Hold [SHIFT] to sprint" -> Hold <kbd>SHIFT</kbd> to sprint.
   */
  private renderHint(text: string): void {
    this.hintEl.textContent = '';
    const parts = text.split(/\[([^\]]+)\]/g);
    for (let i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      if (i % 2 === 1) {
        const key = document.createElement('kbd');
        key.textContent = parts[i];
        this.hintEl.appendChild(key);
      } else {
        this.hintEl.appendChild(document.createTextNode(parts[i]));
      }
    }
  }

  /** Removing + re-adding a class only restarts a CSS animation after a forced reflow. */
  private restartAnimationClass(node: HTMLElement, className: string): void {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
  }
}
