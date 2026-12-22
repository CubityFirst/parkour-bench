/**
 * In-game heads-up display (plain DOM): crosshair, run timer, checkpoint progress and
 * notification, momentum meter, contextual control hints and full-screen flashes.
 *
 * The setters that the game calls every frame (timer, momentum, hint, context action)
 * remember what is on screen and only touch the DOM when it actually changes, and all
 * motion is opacity / transform, so a frame never costs more than a few glyphs of text.
 * The look lives in styles/main.css.
 */
import { formatTime } from '../game/Settings';
import { PLAYER } from '../player/PlayerConfig';
import type { ContextAction } from '../player/PlayerTypes';

export interface HintContent {
  /** Key caps, e.g. ["Shift"] or ["Ctrl", "C"]. */
  keys: string[];
  text: string;
}

type FlashKind = 'respawn' | 'finish';

/** How long the checkpoint notification stays up. */
const CHECKPOINT_NOTICE_MS = 2200;
/**
 * A checkpoint carries the name of the section that ends at it, and the notification appears
 * as the player runs into the next one. The verb settles which of the two is meant.
 */
const CHECKPOINT_VERB = 'cleared';
/**
 * A change of hint takes the plate down before the new text goes onto it, so two hints are
 * never on screen together and the plate never changes size in view. main.css fades the
 * plate out in 120 ms; this is that, and a frame to spare.
 */
const HINT_CLEAR_MS = 140;

/** The meter's speed fill is full at the fastest sustained run: a sprint with the whole flow bonus. */
const METER_FULL_SPEED = PLAYER.sprintSpeed + PLAYER.flowBonusSpeed;
/** Bar fills are quantised to this many steps: finer than a pixel, coarse enough to skip no-op frames. */
const METER_STEPS = 400;

/** The meter turns teal above HIGH_FLOW_ON and back below HIGH_FLOW_OFF; the gap stops it flickering at the edge. */
const HIGH_FLOW_ON = 0.72;
const HIGH_FLOW_OFF = 0.62;

/** The screen-edge streaks fade in between this flow and full flow. */
const STREAK_MIN_FLOW = 0.6;
const STREAK_MAX_OPACITY = 0.55;
const STREAK_STEPS = 24;
/** Warm-up behind the title menu (see `prewarm`): how long it lasts, and how faintly the streak layer is displayed. */
const WARM_UP_MS = 400;
const WARM_UP_STREAK_OPACITY = 0.01;

const FLASH_DURATION_MS: Record<FlashKind, number> = { respawn: 250, finish: 600 };
/** Peak opacity of each flash, and the gentler peak used when the system asks for reduced motion. */
const FLASH_PEAK: Record<FlashKind, number> = { respawn: 0.94, finish: 0.8 };
const FLASH_CALM_PEAK: Record<FlashKind, number> = { respawn: 0.6, finish: 0.3 };

const ACTION_LABELS: Record<Exclude<ContextAction, 'none'>, string> = {
  vault: 'Vault',
  climb: 'Climb',
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Appends a text node whose `data` can later be swapped without rebuilding any elements. */
function appendText(parent: HTMLElement, initial: string): Text {
  const node = document.createTextNode(initial);
  parent.append(node);
  return node;
}

function createKeyCap(label: string): HTMLElement {
  return el('kbd', 'keycap', label);
}

function clamp01(value: number): number {
  return value > 0 ? (value < 1 ? value : 1) : 0;
}

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function flashKeyframes(kind: FlashKind, peak: number): Keyframe[] {
  // The respawn blink starts fully dark so it hides the camera cut, then clears;
  // the finish wash blooms in quickly and takes its time to settle.
  return kind === 'respawn'
    ? [{ opacity: peak }, { opacity: peak, offset: 0.3 }, { opacity: 0 }]
    : [{ opacity: 0 }, { opacity: peak, offset: 0.16 }, { opacity: 0 }];
}

export class HUD {
  private readonly element: HTMLDivElement;
  private readonly flashLayer: HTMLDivElement;
  private readonly calmFlashes: MediaQueryList;

  private readonly clock: HTMLDivElement;
  private readonly timeMain: Text;
  private readonly timeFraction: Text;
  private readonly pips: HTMLDivElement;

  private readonly checkpoint: HTMLDivElement;
  private readonly checkpointLabel: Text;
  private readonly checkpointTime: Text;
  private readonly checkpointDelta: HTMLSpanElement;

  private readonly action: HTMLDivElement;
  private readonly actionLabel: Text;
  private readonly hintPlate: HTMLDivElement;

  private readonly meter: HTMLDivElement;
  private readonly speedFill: HTMLDivElement;
  private readonly flowFill: HTMLDivElement;
  private readonly speedValue: Text;
  private readonly streaks: HTMLDivElement;

  // What is currently displayed: the per-frame setters compare against these before touching the DOM.
  private visible = false;
  private timerSeconds = 0;
  private timerText = '0:00.00';
  private timerRunning = false;
  private pipCount = 0;
  private pipsReached = 0;
  private speedStep = 0;
  private flowStep = 0;
  private speedTenths = 0;
  private highFlow = false;
  private streakStep = 0;
  private shownAction: ContextAction = 'none';
  /** The hint on the plate, whether the plate is up or fading out. */
  private hintText: string | null = null;
  private hintKeys: string[] = [];
  private hintShown = false;
  /** `performance.now()` from which a plate that was taken down has faded out and can take another hint. */
  private hintClearAt = 0;

  private checkpointTimer: number | undefined;
  private warmUpFrame: number | undefined;
  private flashAnimation: Animation | null = null;

  /** Creates the HUD elements inside `root`. Hidden until `setVisible(true)`. */
  constructor(root: HTMLElement) {
    this.element = el('div', 'hud');
    this.element.setAttribute('aria-hidden', 'true');

    this.streaks = el('div', 'hud__streaks');

    this.action = el('div', 'hud__action hud__plate');
    this.action.append(createKeyCap('E'));
    this.actionLabel = appendText(this.action, ACTION_LABELS.vault);

    // --- top centre: run timer, checkpoint pips and the checkpoint notification below them ---
    this.clock = el('div', 'hud__clock hud__plate is-ready');
    const time = el('div', 'hud__time');
    this.timeMain = appendText(time, '0:00');
    const fraction = el('span', 'hud__time-fraction');
    this.timeFraction = appendText(fraction, '.00');
    time.append(fraction);
    this.pips = el('div', 'hud__pips');
    this.clock.append(time, this.pips);

    this.checkpoint = el('div', 'hud__checkpoint hud__plate');
    const checkpointLabel = el('span', 'hud__checkpoint-label');
    this.checkpointLabel = appendText(checkpointLabel, '');
    checkpointLabel.append(el('span', 'hud__checkpoint-verb', CHECKPOINT_VERB));
    const checkpointTimes = el('span', 'hud__checkpoint-times');
    const checkpointTime = el('span', 'hud__checkpoint-time');
    this.checkpointTime = appendText(checkpointTime, '');
    this.checkpointDelta = el('span', 'hud__checkpoint-delta');
    checkpointTimes.append(checkpointTime, this.checkpointDelta);
    this.checkpoint.append(el('span', 'hud__checkpoint-kicker', 'Checkpoint'), checkpointLabel, checkpointTimes);

    const top = el('div', 'hud__top');
    top.append(this.clock, this.checkpoint);

    // --- bottom centre: contextual hint above the momentum meter ---
    this.hintPlate = el('div', 'hud__hint hud__plate');
    const hints = el('div', 'hud__hints');
    hints.append(this.hintPlate);

    this.meter = el('div', 'hud__meter hud__plate');
    const track = el('div', 'hud__meter-track');
    this.speedFill = el('div', 'hud__meter-speed');
    this.flowFill = el('div', 'hud__meter-flow');
    track.append(this.speedFill, this.flowFill);
    const speed = el('div', 'hud__speed');
    const speedValue = el('span', 'hud__speed-value');
    this.speedValue = appendText(speedValue, '0.0');
    speed.append(speedValue, el('span', 'hud__speed-unit', 'm/s'));
    this.meter.append(el('span', 'hud__meter-label', 'Flow'), track, speed);

    const bottom = el('div', 'hud__bottom');
    bottom.append(hints, this.meter);

    this.element.append(this.streaks, el('div', 'hud__crosshair'), this.action, top, bottom);

    // The flash is a sibling of the HUD rather than a child, so the finish wash keeps
    // playing while the HUD itself is being hidden for the finish screen.
    this.flashLayer = el('div', 'ui-flash');
    this.flashLayer.setAttribute('aria-hidden', 'true');
    this.calmFlashes = window.matchMedia('(prefers-reduced-motion: reduce)');

    root.append(this.element, this.flashLayer);
  }

  setVisible(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    this.element.classList.toggle('is-visible', visible);
    if (visible) {
      // A run started while the warm-up was still on takes the HUD over, fade-in included.
      this.endWarmUp();
    } else {
      // A notification or a hint from the run that is being left must not reappear when the
      // next one starts.
      this.hideCheckpoint();
      this.setHint(null);
    }
  }

  /** `running` is false before the first movement of a run (the timer is armed but idle). */
  setTimer(seconds: number, running: boolean): void {
    // Nothing is formatted while the clock stands still (armed, or the same tick rendered twice).
    if (seconds !== this.timerSeconds) {
      this.timerSeconds = seconds;
      const text = formatTime(Number.isFinite(seconds) ? seconds : 0);
      if (text !== this.timerText) {
        this.timerText = text;
        // "m:ss.cc": the hundredths are set smaller, and the part before them only changes once a second.
        const minutesAndSeconds = text.slice(0, -3);
        if (minutesAndSeconds !== this.timeMain.data) this.timeMain.data = minutesAndSeconds;
        this.timeFraction.data = text.slice(-3);
      }
    }
    if (running !== this.timerRunning) {
      this.timerRunning = running;
      this.clock.classList.toggle('is-ready', !running);
    }
  }

  /** @param speed horizontal speed in m/s  @param flow 0..1 momentum meter */
  setMomentum(speed: number, flow: number): void {
    const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 0;
    const safeFlow = Number.isFinite(flow) ? clamp01(flow) : 0;

    const speedStep = Math.round(clamp01(safeSpeed / METER_FULL_SPEED) * METER_STEPS);
    if (speedStep !== this.speedStep) {
      this.speedStep = speedStep;
      this.speedFill.style.transform = `scaleX(${speedStep / METER_STEPS})`;
    }

    const flowStep = Math.round(safeFlow * METER_STEPS);
    if (flowStep !== this.flowStep) {
      this.flowStep = flowStep;
      this.flowFill.style.transform = `scaleX(${flowStep / METER_STEPS})`;
    }

    const speedTenths = Math.round(safeSpeed * 10);
    if (speedTenths !== this.speedTenths) {
      this.speedTenths = speedTenths;
      this.speedValue.data = (speedTenths / 10).toFixed(1);
    }

    const highFlow = safeFlow >= (this.highFlow ? HIGH_FLOW_OFF : HIGH_FLOW_ON);
    if (highFlow !== this.highFlow) {
      this.highFlow = highFlow;
      this.meter.classList.toggle('is-high', highFlow);
    }

    const streakStep =
      safeFlow > STREAK_MIN_FLOW
        ? Math.round(((safeFlow - STREAK_MIN_FLOW) / (1 - STREAK_MIN_FLOW)) * STREAK_STEPS)
        : 0;
    if (streakStep !== this.streakStep) {
      // The layer is taken out of rendering entirely while idle, so it costs nothing at low flow.
      const active = streakStep > 0;
      if (active !== this.streakStep > 0) this.streaks.classList.toggle('is-active', active);
      this.streakStep = streakStep;
      this.streaks.style.opacity = String((streakStep / STREAK_STEPS) * STREAK_MAX_OPACITY);
    }
  }

  /** Checkpoint pips: `reached` of `total` activated. */
  setProgress(reached: number, total: number): void {
    const count = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
    const done = Number.isFinite(reached) ? Math.min(count, Math.max(0, Math.floor(reached))) : 0;
    if (count !== this.pipCount) {
      this.pipCount = count;
      this.pipsReached = 0;
      const pips: HTMLElement[] = [];
      for (let i = 0; i < count; i++) pips.push(el('i', 'hud__pip'));
      this.pips.replaceChildren(...pips);
    }
    if (done !== this.pipsReached) {
      this.pipsReached = done;
      const pips = this.pips.children;
      for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('is-reached', i < done);
    }
  }

  /**
   * Brief notification that the section called `label` is behind the player, with the run
   * time and, once there is a best run, the difference to it: showCheckpoint("Vent Run",
   * "0:29.64", "-0.82") reads "CHECKPOINT / VENT RUN CLEARED / 0:29.64 -0.82".
   */
  showCheckpoint(label: string, timeText: string, deltaText?: string): void {
    this.checkpointLabel.data = label;
    this.checkpointTime.data = timeText;
    const delta = deltaText?.trim() ?? '';
    // A negative delta means the player is ahead of their best run: the one place the HUD text goes teal.
    const ahead = delta.startsWith('-') || delta.startsWith('\u2212');
    this.checkpointDelta.textContent = ahead ? `\u2212${delta.slice(1)}` : delta;
    this.checkpointDelta.classList.toggle('is-ahead', ahead);

    this.checkpoint.classList.add('is-shown');
    window.clearTimeout(this.checkpointTimer);
    this.checkpointTimer = window.setTimeout(this.hideCheckpoint, CHECKPOINT_NOTICE_MS);
  }

  /**
   * The tutorial hint to display, or null for none. Called on every frame of a run, which is
   * what lets a different hint wait here, without a timer, until the plate has faded out.
   */
  setHint(hint: HintContent | null): void {
    const onPlate = hint !== null && hint.text === this.hintText && sameStrings(hint.keys, this.hintKeys);
    if (this.hintShown) {
      if (onPlate) return;
      this.hintShown = false;
      this.hintPlate.classList.remove('is-shown');
      this.hintClearAt = performance.now() + HINT_CLEAR_MS;
      return;
    }
    if (hint === null) return;
    if (!onPlate) {
      if (performance.now() < this.hintClearAt) return;
      this.hintText = hint.text;
      this.hintKeys = hint.keys.slice();
      this.hintPlate.replaceChildren(...hint.keys.map(createKeyCap), el('span', 'hud__hint-text', hint.text));
    }
    // The hint that is still fading out is wanted again (the player stepped back into its zone): it just returns.
    this.hintShown = true;
    this.hintPlate.classList.add('is-shown');
  }

  /** Small prompt next to the crosshair when the interact key would vault or climb. */
  setContextAction(action: ContextAction): void {
    if (action === this.shownAction) return;
    this.shownAction = action;
    // The label is left untouched when hiding, so the chip fades out with its last text.
    if (action !== 'none') this.actionLabel.data = ACTION_LABELS[action];
    this.action.classList.toggle('is-shown', action !== 'none');
  }

  /** Full-screen flash: a quick dark blink on respawn, a bright wash on finish. */
  flash(kind: FlashKind): void {
    this.flashAnimation?.cancel();
    this.flashLayer.className = `ui-flash ui-flash--${kind}`;
    const peak = this.calmFlashes.matches ? FLASH_CALM_PEAK[kind] : FLASH_PEAK[kind];
    this.flashAnimation = this.flashLayer.animate(flashKeyframes(kind, peak), {
      duration: FLASH_DURATION_MS[kind],
      easing: 'ease-out',
    });
  }

  private readonly hideCheckpoint = (): void => {
    window.clearTimeout(this.checkpointTimer);
    this.checkpoint.classList.remove('is-shown');
  };

  /**
   * Displays the whole HUD once, all but transparent, behind the title menu. The first time
   * the browser draws these layers it stalls for 100 to 200 ms, whatever their size: once as
   * the HUD appears and once more as the streaks first move. Paid here, that is part of
   * loading; left alone, it is two hitches in the first seconds of the first run. Later
   * displays are free.
   */
  prewarm(): void {
    if (this.visible || this.warmUpFrame !== undefined) return;
    this.element.classList.add('is-warming');
    this.streaks.classList.add('is-active');
    this.streaks.style.opacity = String(WARM_UP_STREAK_OPACITY);
    // Timed in frames the browser really delivered: while it stalls there are none, so the
    // warm-up cannot end before the stall it is there to absorb.
    let firstFrame = -1;
    const onFrame = (now: number): void => {
      if (firstFrame < 0) firstFrame = now;
      if (now - firstFrame >= WARM_UP_MS) this.endWarmUp();
      else this.warmUpFrame = window.requestAnimationFrame(onFrame);
    };
    this.warmUpFrame = window.requestAnimationFrame(onFrame);
  }

  /** Ends the warm-up: when it has run its time, when the HUD is needed for real, or when it goes away. */
  private endWarmUp(): void {
    if (this.warmUpFrame === undefined) return;
    window.cancelAnimationFrame(this.warmUpFrame);
    this.warmUpFrame = undefined;
    this.element.classList.remove('is-warming');
    // Flow may have brought the streaks in for real in the meantime: then they stay.
    if (this.streakStep > 0) return;
    this.streaks.classList.remove('is-active');
    this.streaks.style.opacity = '0';
  }

  dispose(): void {
    window.clearTimeout(this.checkpointTimer);
    this.endWarmUp();
    this.flashAnimation?.cancel();
    this.flashAnimation = null;
    this.element.remove();
    this.flashLayer.remove();
  }
}
