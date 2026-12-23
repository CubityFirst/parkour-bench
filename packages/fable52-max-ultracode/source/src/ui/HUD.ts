/**
 * The in-run display: crosshair, clock, strip map of the stops, momentum line, stop notices,
 * control hints and the fade that covers being put back at a stop.
 *
 * `update` runs on every rendered frame. It builds no strings and no elements: each displayed
 * value is compared with what is already on screen and the DOM is touched only where it differs.
 */
import { formatDelta, formatTime } from '../game/GameState';
import type { InteractHint, MoveMode, PlayerEvent } from '../player/PlayerTypes';
import { TUNING } from '../player/Tuning';
import type { HintZone, LevelData } from '../world/LevelTypes';
import { createCrosshair } from './Marks';
import { add, el, ownStopName, signedDelta, stopNumber } from './dom';

/** Everything the HUD needs for one rendered frame of a live run. */
export interface HudFrame {
  /** Run clock in seconds. */
  time: number;
  /** False until the player first moves. */
  clockRunning: boolean;
  /** Horizontal speed in m/s. */
  speed: number;
  /** Momentum meter 0..1. */
  flow: number;
  mode: MoveMode;
  /** What pressing E would do right now. */
  interactHint: InteractHint;
  /** Control hint for where the player is standing, if any. */
  zoneHint: HintZone | null;
  /** Index of the active checkpoint. */
  checkpointIndex: number;
  /** Seconds since the previous frame. */
  dt: number;
}

export interface CheckpointNotice {
  index: number;
  name: string;
  /** Clock time at the checkpoint. */
  split: number;
  /** Difference to the best run at this checkpoint (negative is ahead), or null without a best run. */
  delta: number | null;
}

/** Seconds a notice stays up once it has faded in (the fades themselves are in the style sheet). */
const NOTICE_HOLD = 1.8;
const NOTICE_FADE_IN = 0.14;
/** Seconds the momentum line stays lit after a move that fed it. */
const PACE_KICK_TIME = 0.12;
/** The momentum line moves in this many steps, so its transforms can be prepared once. */
const PACE_STEPS = 200;
/** The clock stops counting up at 99:59.99. */
const MAX_CENTISECONDS = 100 * 60 * 100 - 1;
/** Cells of the clock: a digit position per `0`, a fixed mark otherwise. */
const CLOCK_PATTERN = '00:00.00';
const DIGITS: readonly string[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const INTERACT_KEYS: readonly string[] = ['E'];

function buildPaceTransforms(): string[] {
  const transforms: string[] = [];
  for (let step = 0; step <= PACE_STEPS; step++) {
    transforms.push(`translateX(${((step / PACE_STEPS - 1) * 100).toFixed(1)}%)`);
  }
  return transforms;
}

/**
 * What the route-coloured block of a notice says. Beside a name the number is enough ("04 SPOOL");
 * for a stop without a name of its own the block stands alone, so it says what the number is.
 */
function blockText(number: string, name: string | null): string {
  return name === null ? `Stop ${number}` : number;
}

/** One line of the control hints: key caps and a label on a plate. */
class HintSlot {
  readonly element = el('div', 'hud-hint');
  private readonly caps = el('span', 'hud-hint-keys');
  private readonly label = document.createTextNode('');
  private keys: readonly string[] | null = null;
  private either = false;
  private text = '';
  private shown = false;

  constructor() {
    add(this.element, this.caps, add(el('span', 'hud-hint-label'), this.label));
  }

  /** `either`: the keys are alternatives (C or Ctrl), told apart from keys pressed together as on the Controls screen. */
  show(keys: readonly string[], text: string, either = false): void {
    if (keys !== this.keys || either !== this.either) {
      this.keys = keys;
      this.either = either;
      const caps: HTMLElement[] = [];
      keys.forEach((key, index) => {
        if (either && index > 0) caps.push(el('span', 'key-or', 'or'));
        caps.push(el('kbd', 'keycap', key));
      });
      this.caps.replaceChildren(...caps);
    }
    if (text !== this.text) {
      this.text = text;
      this.label.data = text;
    }
    if (!this.shown) {
      this.shown = true;
      this.element.classList.add('is-shown');
    }
  }

  /** Fade out. The words stay in place until the next hint replaces them. */
  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    this.element.classList.remove('is-shown');
  }
}

export class HUD {
  private readonly root = el('div', 'hud');
  private readonly flash = el('div', 'hud-flash');
  private readonly crosshair = createCrosshair();
  private readonly timer = el('div', 'hud-timer');
  private readonly tenMinutesCell: HTMLElement;
  /** Text nodes of the six clock digits, most significant first. */
  private readonly clockDigits: Text[] = [];
  private readonly shownDigits: number[] = [];
  private readonly strip = el('div', 'hud-strip');
  private readonly doneLine = el('span', 'hud-line-done');
  /** One element per stop, then the terminus. */
  private readonly stops: HTMLElement[] = [];
  private readonly pace = el('div', 'hud-pace');
  private readonly paceFill = el('span', 'hud-pace-fill');
  private readonly paceTransforms = buildPaceTransforms();
  private readonly note = el('div', 'hud-note', 'The clock starts on your first move');
  private readonly notice = el('div', 'hud-notice');
  private readonly noticeBlock = el('span', 'hud-notice-block');
  private readonly noticeNumber = document.createTextNode('');
  private readonly noticeNameCell = el('span', 'hud-notice-name');
  private readonly noticeName = document.createTextNode('');
  private readonly noticeSplit = el('span', 'hud-notice-split');
  private readonly noticeChip = el('span', 'hud-chip');
  private readonly hints = el('div', 'hud-hints');
  private readonly zoneSlot = new HintSlot();
  private readonly interactSlot = new HintSlot();
  /** Spoken copy of each notice; the drawn plate is hidden from assistive technology. */
  private readonly announcer = el('div', 'sr-only');

  private readonly stopCount: number;
  private shownCentiseconds = -1;
  private clockRunning = false;
  private shownCheckpoint = -1;
  private finished = false;
  private shownPaceStep = -1;
  private paceHeld = false;
  private paceKickTime = 0;
  private noticeTime = 0;
  private shownZone: HintZone | null = null;
  private shownInteract: InteractHint = 'none';
  private crosshairLive = false;

  constructor(parent: HTMLElement, private readonly level: LevelData) {
    this.stopCount = level.checkpoints.length;
    this.root.hidden = true;
    this.announcer.setAttribute('role', 'status');
    this.announcer.setAttribute('aria-live', 'polite');

    this.tenMinutesCell = this.buildClock();
    this.buildStrip();
    this.notice.setAttribute('aria-hidden', 'true');
    add(
      this.notice,
      add(this.noticeBlock, this.noticeNumber),
      add(this.noticeNameCell, this.noticeName),
      this.noticeSplit,
      this.noticeChip,
    );

    add(
      this.root,
      this.flash,
      this.crosshair,
      add(
        el('div', 'hud-top'),
        add(el('div', 'hud-cluster'), this.timer, this.strip),
        add(el('div', 'hud-under'), this.notice, this.note),
      ),
      add(this.hints, this.zoneSlot.element, this.interactSlot.element),
      this.announcer,
    );
    parent.appendChild(this.root);
    this.reset();
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }

  /** Clear everything for a new run. */
  reset(): void {
    this.finished = false;
    this.root.classList.remove('is-finished');
    this.timer.classList.remove('is-final');
    this.clockRunning = false;
    this.timer.classList.add('is-waiting');
    this.note.classList.add('is-shown');
    this.showTime(0);
    this.showProgress(0, false);
    this.showPace(0, false);
    this.paceKickTime = 0;
    this.pace.classList.remove('is-fed');
    this.noticeTime = 0;
    this.notice.classList.remove('is-shown');
    this.flash.classList.remove('is-on');
    this.showHints(null, 'none');
    this.announcer.textContent = '';
  }

  update(frame: HudFrame): void {
    // Once the terminus is reached the display stays frozen on the final time.
    if (this.finished) return;

    if (frame.clockRunning !== this.clockRunning) {
      this.clockRunning = frame.clockRunning;
      this.timer.classList.toggle('is-waiting', !frame.clockRunning);
      this.note.classList.toggle('is-shown', !frame.clockRunning);
    }
    this.showTime(frame.clockRunning ? frame.time : 0);
    this.showProgress(frame.checkpointIndex, false);
    this.showPace(frame.flow, frame.speed >= TUNING.FLOW_KEEP_SPEED);
    this.showHints(frame.zoneHint, frame.interactHint);

    if (this.noticeTime > 0) {
      this.noticeTime -= frame.dt;
      if (this.noticeTime <= 0) this.notice.classList.remove('is-shown');
    }
    if (this.paceKickTime > 0) {
      this.paceKickTime -= frame.dt;
      if (this.paceKickTime <= 0) this.pace.classList.remove('is-fed');
    }
  }

  /** Moves that feed the momentum meter light its line for an instant. */
  onPlayerEvent(event: PlayerEvent): void {
    const type = event.type;
    if (type !== 'vault' && type !== 'mantle' && type !== 'wallRunStart' && type !== 'slideStart') return;
    if (this.paceKickTime <= 0) this.pace.classList.add('is-fed');
    this.paceKickTime = PACE_KICK_TIME;
  }

  showCheckpoint(notice: CheckpointNotice): void {
    const number = stopNumber(notice.index);
    const name = ownStopName(notice.name);
    const split = formatTime(notice.split);
    const delta = notice.delta === null ? null : signedDelta(formatDelta(notice.delta));
    const ahead = notice.delta !== null && notice.delta < 0;
    this.presentNotice(blockText(number, name), name, split, delta, ahead, NOTICE_HOLD);
    const headway = notice.delta === null ? '' : `, ${delta} against the best run`;
    this.announcer.textContent = `Stop ${number}, ${name === null ? '' : `${name}, `}${split}${headway}`;
  }

  /** The player was put back at a checkpoint; `fell` is false when they asked for it. */
  flashRespawn(checkpointName: string, fell: boolean): void {
    const number = stopNumber(this.stopIndexOf(checkpointName));
    const name = ownStopName(checkpointName);
    const label = name === null ? 'Back on the line' : `Back to ${name}`;
    this.presentNotice(blockText(number, name), label, null, null, false, NOTICE_HOLD);
    const spoken = name === null ? `Back to stop ${number}` : label;
    this.announcer.textContent = fell ? `Off the line. ${spoken}` : spoken;

    // A fall dissolves fully into the haze; a return the player asked for only veils the view.
    this.flash.classList.toggle('is-soft', !fell);
    // Restart the fade if one is still running: the class has to go and come back across a style
    // pass, which reading a layout value forces.
    this.flash.classList.remove('is-on');
    void this.flash.offsetWidth;
    this.flash.classList.add('is-on');
  }

  /** The finish line was crossed (the finish screen follows a moment later). */
  showFinish(time: number, isNewBest: boolean): void {
    this.finished = true;
    this.clockRunning = true;
    this.timer.classList.remove('is-waiting');
    this.note.classList.remove('is-shown');
    this.showTime(time);
    this.timer.classList.add('is-final');
    this.showProgress(this.stopCount, true);
    this.showHints(null, 'none');
    this.root.classList.add('is-finished');
    this.presentNotice(null, 'Terminus', null, isNewBest ? 'New best' : null, true, 0);
    this.announcer.textContent = `Terminus. ${formatTime(time)}.${isNewBest ? ' New best.' : ''}`;
  }

  dispose(): void {
    this.root.remove();
  }

  // ------------------------------------------------------------------ construction

  /** Fills the timer plate with one fixed-width cell per character. Returns the tens-of-minutes cell. */
  private buildClock(): HTMLElement {
    const clock = el('span', 'hud-clock');
    let first: HTMLElement | null = null;
    for (const character of CLOCK_PATTERN) {
      if (character === '0') {
        const text = document.createTextNode('0');
        const cell = add(el('span', 'hud-digit'), text);
        first ??= cell;
        this.clockDigits.push(text);
        this.shownDigits.push(0);
        clock.appendChild(cell);
      } else {
        clock.appendChild(el('span', 'hud-digit is-mark', character));
      }
    }
    this.timer.setAttribute('role', 'timer');
    this.timer.setAttribute('aria-label', 'Run time');
    this.timer.appendChild(clock);
    // Runs are over long before ten minutes, so that cell appears only if it is ever needed.
    first!.hidden = true;
    return first!;
  }

  private buildStrip(): void {
    const line = add(el('div', 'hud-stops'), this.doneLine);
    for (let index = 0; index <= this.stopCount; index++) {
      const stop = add(
        el('span', index === this.stopCount ? 'hud-stop is-terminus' : 'hud-stop'),
        el('span', 'hud-stop-ring'),
        el('span', 'hud-stop-core'),
      );
      this.stops.push(stop);
      line.appendChild(stop);
    }
    this.strip.setAttribute('role', 'img');
    add(this.strip, line, add(this.pace, this.paceFill));
  }

  /** Index of the stop called `name`: the active one if that is its name (names may repeat), else the first so called. */
  private stopIndexOf(name: string): number {
    const checkpoints = this.level.checkpoints;
    const active = Math.max(0, this.shownCheckpoint);
    if (checkpoints[active]?.name === name) return active;
    const index = checkpoints.findIndex((checkpoint) => checkpoint.name === name);
    return index >= 0 ? index : active;
  }

  // ------------------------------------------------------------------ display

  /** Puts a time on the clock, rounding exactly as `formatTime` does so both always agree. */
  private showTime(seconds: number): void {
    let centiseconds = Math.floor(seconds * 100 + 1e-6);
    if (!(centiseconds > 0)) centiseconds = 0;
    else if (centiseconds > MAX_CENTISECONDS) centiseconds = MAX_CENTISECONDS;
    if (centiseconds === this.shownCentiseconds) return;
    this.shownCentiseconds = centiseconds;

    const wholeSeconds = Math.floor(centiseconds / 100);
    const minutes = Math.floor(wholeSeconds / 60);
    const seconds60 = wholeSeconds % 60;
    this.showDigit(0, Math.floor(minutes / 10));
    this.showDigit(1, minutes % 10);
    this.showDigit(2, Math.floor(seconds60 / 10));
    this.showDigit(3, seconds60 % 10);
    this.showDigit(4, Math.floor(centiseconds / 10) % 10);
    this.showDigit(5, centiseconds % 10);
  }

  private showDigit(position: number, digit: number): void {
    if (this.shownDigits[position] === digit) return;
    this.shownDigits[position] = digit;
    this.clockDigits[position]!.data = DIGITS[digit]!;
    if (position === 0) this.tenMinutesCell.hidden = digit === 0;
  }

  /** Strip map: stops up to the active one are served, the one after it is next. */
  private showProgress(checkpointIndex: number, atTerminus: boolean): void {
    const served = atTerminus ? this.stopCount : Math.min(checkpointIndex, this.stopCount - 1);
    if (served === this.shownCheckpoint) return;
    this.shownCheckpoint = served;
    for (let index = 0; index < this.stops.length; index++) {
      const classes = this.stops[index]!.classList;
      classes.toggle('is-served', index <= served);
      classes.toggle('is-next', index === served + 1);
    }
    this.doneLine.style.transform = `scaleX(${(served / this.stopCount).toFixed(4)})`;
    this.strip.setAttribute(
      'aria-label',
      atTerminus ? 'Terminus reached' : `Stop ${served + 1} of ${this.stopCount} reached`,
    );
  }

  /** Momentum line: its length is the flow, and its tip lights while the pace is high enough to add to it. */
  private showPace(flow: number, held: boolean): void {
    const clamped = flow > 1 ? 1 : flow > 0 ? flow : 0;
    const step = Math.round(clamped * PACE_STEPS);
    if (step !== this.shownPaceStep) {
      this.shownPaceStep = step;
      this.paceFill.style.transform = this.paceTransforms[step]!;
    }
    if (held !== this.paceHeld) {
      this.paceHeld = held;
      this.pace.classList.toggle('is-held', held);
    }
  }

  /**
   * At most two hints. One line belongs to E: what it would do right now, or failing that a
   * hint zone that teaches E, so the two never show the same key twice.
   */
  private showHints(zone: HintZone | null, interact: InteractHint): void {
    if (zone === this.shownZone && interact === this.shownInteract) return;
    this.shownZone = zone;
    this.shownInteract = interact;

    const zoneTeachesInteract = zone !== null && zone.keys.length === 1 && zone.keys[0]!.toUpperCase() === 'E';
    if (interact !== 'none') this.interactSlot.show(INTERACT_KEYS, interact === 'vault' ? 'Vault' : 'Climb');
    else if (zone && zoneTeachesInteract) this.interactSlot.show(zone.keys, zone.text, zone.either);
    else this.interactSlot.hide();

    const zoneShown = zone !== null && !zoneTeachesInteract;
    if (zoneShown) this.zoneSlot.show(zone.keys, zone.text, zone.either);
    else this.zoneSlot.hide();
    // Tells the style sheet whether the E line stands on the zone line or takes the bottom place.
    this.hints.classList.toggle('has-zone', zoneShown);

    const live = interact !== 'none';
    if (live !== this.crosshairLive) {
      this.crosshairLive = live;
      this.crosshair.classList.toggle('is-live', live);
    }
  }

  /**
   * Shows the plate under the strip. `block` is what the route-coloured block says, or null for
   * the terminus mark; `name` is null when the block says it all; `hold` is how long the plate
   * stays, or 0 to keep it up.
   */
  private presentNotice(
    block: string | null,
    name: string | null,
    split: string | null,
    chip: string | null,
    ahead: boolean,
    hold: number,
  ): void {
    this.noticeBlock.classList.toggle('is-terminus', block === null);
    this.noticeNumber.data = block ?? '';
    this.noticeNameCell.hidden = name === null;
    this.noticeName.data = name ?? '';
    this.noticeSplit.hidden = split === null;
    this.noticeSplit.textContent = split ?? '';
    this.noticeChip.hidden = chip === null;
    this.noticeChip.textContent = chip ?? '';
    this.noticeChip.classList.toggle('is-ahead', ahead);
    this.notice.classList.add('is-shown');
    this.noticeTime = hold > 0 ? NOTICE_FADE_IN + hold : 0;
  }
}
