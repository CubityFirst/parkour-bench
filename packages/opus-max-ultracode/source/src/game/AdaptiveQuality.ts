/**
 * Adaptive render quality: keeps a run near 60 fps on slower GPUs without reacting to
 * hitches, frame-rate caps or CPU-bound machines.
 *
 * While a run is playing, the game feeds every rendered frame's interval to update(). When
 * frames stay slow, the controller steps through the render-cost levers in order of how much
 * they cost visually:
 *   1. pause the optional bloom for the rest of the session (only if the player enabled it);
 *   2. lower the render resolution to 0.85, then 0.75;
 *   3. halve the sun's shadow map for the rest of the session (4096 -> 2048, 2048 -> 1024);
 *   4. lower the resolution to 0.6.
 * Resolution steps are undone one at a time once frames are fast again; the two session
 * levers are not (re-enabling them mid-run would reallocate GPU memory for little gain).
 *
 * Robustness rules:
 *  - Decisions use the mean of the last WINDOW frame intervals, in which hitches (intervals over
 *    HITCH_FACTOR times their median: a shader compile, garbage collection, a tab switch) count
 *    as median frames, up to HITCH_ALLOWANCE per WINDOW frames (see there for a window that is
 *    still filling up); any further ones count as HITCH_FACTOR medians. Occasional hitches
 *    therefore do not move it, while frequent long frames (a periodic stall) and frequent missed
 *    refreshes (vsync judder, twice the median), which a plain median would ignore until half the
 *    frames miss, raise it in proportion. It must then stay slow for DROP_HOLD seconds. In all time
 *    accounting (the holds and the verification time) a frame counts for at most HITCH_FACTOR
 *    median intervals, so one long frame cannot complete a hold or a verification on its own.
 *    Under heavy GPU load a browser can also pace frames in a repeating pattern of one-refresh
 *    and three- or four-refresh intervals. This statistic forgives some of those long frames and
 *    then reads below the real cost (it still turns slow, only later), so a step down is not
 *    judged on it.
 *  - Every step down is verified. After it settles, the frames since (as many as the window the
 *    step was decided on: usually a full window, about 1.5 s at 60 fps, 3 s at 30 fps) are
 *    compared with that window. Each of the two forgives its long frames (over HITCH_FACTOR
 *    medians, counted as its median) only as far as the other has as many (in proportion, plus a
 *    slack for the chance variation of random hitches) and within its hitch allowance, and counts
 *    the rest in full (up to VERIFY_CAP medians). Random hitches that both windows share cancel
 *    out, while long frames that the step removed count as the gain they are. The slack is wider
 *    for the frames since: a few more random hitches there must not hide a real gain (that would
 *    end in a wrong freeze). The price is that a step after which the same slowness shows as long
 *    frames can read as a gain, which only keeps a cheaper level. The mean must have dropped by
 *    MIN_GAIN, so long frames that no step can shorten rarely read as a gain (very frequent random
 *    hitches, several a second, still can). If it has not, a second lever is tried, because a
 *    vsync-locked display only shows a gain once a frame fits into the next shorter refresh
 *    multiple. If that second step does not help either, the last good levels are restored and
 *    measured once more, the same way: if they now read clearly slower than when the step was
 *    decided, the scene got dearer during the test, so its verdict is not trusted and measuring
 *    resumes (once until a step pays off). Otherwise the GPU is not the bottleneck (a 30 or 50 Hz
 *    cap, browser power saving, or a CPU-bound machine) and the controller freezes (for the
 *    session, unless the canvas grows).
 *  - Raising the resolution again is a probe. If frames turn slow, the raise is reverted and
 *    that level waits twice as long before its next try, so a GPU sitting right at the
 *    vsync limit does not ping-pong between two resolutions.
 *  - Coarse steps (four resolution levels) keep canvas reallocations rare.
 *  - Measurements restart on run start and resume (resetMeasurements) and on a resize; the levels
 *    themselves last for the session, until the player changes quality or bloom (resetSession).
 *  - What was learned holds for the canvas size it was learned on (in pixels, within
 *    RESIZE_MARGIN). A change still being verified is undone if, once VERIFY_SAMPLES frames and
 *    VERIFY_TIME have passed since the last resize (or resume), the canvas differs by more than
 *    that from the one it was decided on (its `before` no longer applies; a canvas that grew
 *    past it is judged after VERIFY_SAMPLES frames already); a resize back to the same size,
 *    such as a pause that leaves and re-enters fullscreen (whose resize can come a few hundred
 *    ms after play resumes), keeps it and verifies it again on fresh frames. A freeze ends once
 *    the canvas grows past it (the GPU may now be the bottleneck). The re-probe that follows is
 *    over once a step pays off, a raise holds or a full window on its largest canvas is not slow.
 *    Until then a freeze it reaches covers that canvas only if reached on about that size, and once
 *    resizes have undone two changes decided on, or undone on, about that size, it freezes again,
 *    covering it (a window that keeps switching to and from that size). Both undos must be about
 *    the largest canvas as it is at the second: one about a size it has since grown clearly past
 *    no longer counts. An unknown size (0) counts as clearly smaller than any known one.
 *    A resolution's longer raise wait and its block do not apply while the canvas is clearly
 *    smaller than where they were set; a wait set there continues from the stricter one, which
 *    therefore still applies when the canvas grows back.
 *
 * Pure logic with no DOM or Three.js, so it can be unit tested with synthetic frame times:
 * the game applies `levels` whenever update() reports a change.
 */

/** Render resolution multipliers, from full quality down. */
const RESOLUTION_LEVELS: readonly number[] = [1, 0.85, 0.75, 0.6];
/** The last resolution level reached before the shadow-map lever is used. */
const LAST_LEVEL_BEFORE_SHADOWS = 2;

/** Frame intervals in the measurement window (about 1.5 s at 60 fps). */
const WINDOW = 90;
/** Samples needed before any decision. */
const MIN_SAMPLES = 45;
/**
 * A longer interval (s) is not a frame but a suspended tab or device: update() ignores it. (The
 * game caps the intervals it feeds at 0.25 s, so this guards other callers, such as tests.)
 */
const MAX_INTERVAL = 10;
/** A window interval (the hitch-filtered mean, see above) above this is slow (s): under ~54 fps. */
const SLOW_INTERVAL = 0.0185;
/** A window interval below this is fast enough to probe a higher resolution (s): ~58 fps. */
const FAST_INTERVAL = 0.0172;
/** The window interval must stay slow this long before a step down (s). */
const DROP_HOLD = 1.5;
/** After a change, ignore this long (and at least SETTLE_FRAMES frames) while buffers reallocate (s). */
const SETTLE_TIME = 0.3;
const SETTLE_FRAMES = 3;
/**
 * Then judge the change on fresh frames only: at least VERIFY_SAMPLES of them and VERIFY_TIME
 * seconds (a step down also waits for as many as its decision window held, see verify). A
 * resolution probe that is clearly too slow fails as soon as VERIFY_SAMPLES are in (after a
 * resize: once the resize is judged, on the frames since it, at most WINDOW). A change pending
 * across a resize is checked against the new canvas size once both are in (once VERIFY_SAMPLES
 * are in if the canvas grew).
 */
const VERIFY_SAMPLES = 24;
const VERIFY_TIME = 1;
/** A step down has to shorten the verification statistic (see verify) by at least this fraction. */
const MIN_GAIN = 0.08;
/** Fast frames needed before the first probe of a higher resolution (s); doubles after each failed probe. */
const RAISE_HOLD = 8;
const MAX_RAISE_HOLD = 128;
/** A resolution that just proved too slow is not probed again for this long (s). */
const RETRY_BLOCK = 10;
/**
 * Hitch filter: a frame longer than this many median intervals is a hitch. The window statistic
 * counts up to HITCH_ALLOWANCE per WINDOW frames as median frames and the rest as this many
 * median intervals; time accounting counts each as this many median intervals.
 */
const HITCH_FACTOR = 2.5;
/**
 * Hitches per WINDOW frames that the window statistic ignores (about 6 per second at 60 fps).
 * More than that is a pattern, not a hitch: they then count, so a periodic stall is still seen.
 * A partly filled window gets its share of the allowance plus HITCH_SLACK for the sampling noise
 * of a few dozen frames, never more than the whole; a step down is verified on as many frames as
 * the window it was decided on, within that window's allowance (see verify).
 */
const HITCH_ALLOWANCE = 9;
const HITCH_SLACK = 2;
/**
 * Verifying a step down (see verify): a window forgives its long frames only as far as the other
 * window has as many (in proportion), plus a slack for the chance variation of random hitches, with
 * s the square root of both windows' long frames (in proportion): VERIFY_SLACK_BEFORE + s for the
 * window the step was decided on, VERIFY_SLACK_AFTER + 2 s for the frames since. The others count
 * up to VERIFY_CAP medians (enough for the three- and four-refresh frames of a GPU-bound pattern,
 * while one huge stall stays bounded).
 */
const VERIFY_SLACK_BEFORE = 2;
const VERIFY_SLACK_AFTER = 3;
const VERIFY_CAP = 2 * HITCH_FACTOR;
/**
 * Canvas size ratio (in pixels) that counts as a different size for what was learned: a freeze
 * ends on a canvas this much larger than the one it covers, a pending change is undone on one
 * this much larger or smaller, and raise waits and blocks are ignored on one this much smaller
 * than where they were set. A scrollbar or the last step of entering fullscreen (the taskbar or
 * toolbar going away) does not count; going from a maximised window to fullscreen usually does.
 */
const RESIZE_MARGIN = 1.1;

export interface AdaptiveLevels {
  /** Multiplier on the preset's pixel ratio (one of RESOLUTION_LEVELS). */
  resolutionScale: number;
  /** The optional bloom pass is paused for the rest of the session. */
  bloomPaused: boolean;
  /** The sun's shadow map is one size step smaller for the rest of the session. */
  shadowReduced: boolean;
}

/** Which session levers exist with the current settings. */
export interface AdaptiveLevers {
  /** Bloom is on, so pausing it is the first lever. */
  bloom: boolean;
  /** The shadow map is larger than its minimum size, so it can be halved. */
  shadowStep: boolean;
}

/** What the controller is doing right now (debug overlay / tests). */
export type AdaptiveStatus = 'measuring' | 'verifying' | 'frozen';

/** A change waiting for its verdict. `restore` holds the last levels known to be fine. */
type PendingChange =
  | {
      /**
       * 'drop': a step down being verified. 'confirm': neither step paid off and the restored
       * levels are measured once more before freezing (see verify).
       */
      kind: 'drop' | 'confirm';
      restore: AdaptiveLevels;
      /** Samples in the window the step was decided on (kept in beforeSorted) and its hitch allowance. */
      beforeCount: number;
      beforeAllowance: number;
      /** The first step showed no gain and a second lever was added on top of it. */
      chained: boolean;
      /** Canvas pixels when the step was decided. */
      pixels: number;
    }
  | { kind: 'raise'; restore: AdaptiveLevels; pixels: number };

const FULL_QUALITY: Readonly<AdaptiveLevels> = Object.freeze({ resolutionScale: 1, bloomPaused: false, shadowReduced: false });

/** A canvas pixel count, or 0 (unknown) for anything but a finite positive number. */
function validPixels(pixels: number): number {
  return Number.isFinite(pixels) && pixels > 0 ? pixels : 0;
}

/**
 * Two canvas sizes count as the same for what was learned on them (within RESIZE_MARGIN). An
 * unknown size (0) only matches another unknown one: it counts as clearly smaller than any other.
 */
function sameSize(a: number, b: number): boolean {
  return Math.max(a, b) <= Math.min(a, b) * RESIZE_MARGIN;
}

function sameLevels(a: Readonly<AdaptiveLevels>, b: Readonly<AdaptiveLevels>): boolean {
  return a.resolutionScale === b.resolutionScale && a.bloomPaused === b.bloomPaused && a.shadowReduced === b.shadowReduced;
}

/** Median of the first n values of an ascending array. */
function sortedMedian(sorted: Float64Array, n: number): number {
  return n % 2 === 1 ? sorted[n >> 1] : 0.5 * (sorted[n / 2 - 1] + sorted[n / 2]);
}

/** How many of the first n values of an ascending array exceed `limit`. */
function countAbove(sorted: Float64Array, n: number, limit: number): number {
  let k = 0;
  while (k < n && sorted[n - 1 - k] > limit) k++;
  return k;
}

/**
 * Mean of the first n values of an ascending array with its `forgiven` largest values counted as
 * `median` and the others capped at VERIFY_CAP medians.
 */
function forgivingMean(sorted: Float64Array, n: number, median: number, forgiven: number): number {
  const cap = VERIFY_CAP * median;
  let sum = forgiven * median;
  for (let i = 0; i < n - forgiven; i++) sum += Math.min(sorted[i], cap);
  return sum / n;
}

export class AdaptiveQuality {
  private current: AdaptiveLevels = { ...FULL_QUALITY };
  private levers: AdaptiveLevers;
  private isFrozen = false;
  private pending: PendingChange | null = null;

  // Ring buffer of recent frame intervals and a scratch copy for sorting.
  private readonly samples = new Float64Array(WINDOW);
  private readonly sorted = new Float64Array(WINDOW);
  private count = 0;
  private head = 0;
  /** The window a pending step down was decided on, sorted (the first beforeCount values). */
  private readonly beforeSorted = new Float64Array(WINDOW);

  /** Seconds fed to the controller since the session started (its clock). */
  private time = 0;
  private settleTime = 0;
  private settleFrames = 0;
  private slowFor = 0;
  private fastFor = 0;
  private verifyFor = 0;
  /**
   * Per resolution level: fast time needed before probing it, the clock time before which it is
   * blocked, and the canvas pixels when either was last set (see learnedHere).
   */
  private readonly raiseHold = RESOLUTION_LEVELS.map(() => RAISE_HOLD);
  private readonly blockedUntil = RESOLUTION_LEVELS.map(() => 0);
  private readonly learnedPixels = RESOLUTION_LEVELS.map(() => 0);
  /** Full-resolution canvas pixels (resetSession, resize; 0 = unknown). */
  private pixels = 0;
  /** While frozen: the largest canvas the freeze covers (see freeze); one clearly larger ends it (resize). */
  private frozenPixels = 0;
  /** The canvas was resized while a change was pending: judged once fresh frames are in (verify). */
  private resized = false;
  /**
   * After a freeze ended on a larger canvas: the largest canvas since (0 = not re-probing). The
   * re-probe is over (0) once a step pays off, a raise holds or a full window on that canvas is not
   * slow (measure), or when the controller freezes again.
   */
  private reprobePixels = 0;
  /**
   * During a re-probe: the undos counted toward the refreeze (two freeze again, see undo) and the
   * larger canvas of the first of them. A count whose first undo is no longer about the largest
   * canvas starts over at the next counted undo.
   */
  private reprobeUndos = 0;
  private reprobeUndoPixels = 0;
  /** Verdicts not trusted because the scene got dearer during the test, since the last step that paid off. */
  private driftRetries = 0;

  constructor(levers: AdaptiveLevers = { bloom: false, shadowStep: true }) {
    this.levers = { ...levers };
  }

  get levels(): Readonly<AdaptiveLevels> {
    return this.current;
  }

  get status(): AdaptiveStatus {
    return this.isFrozen ? 'frozen' : this.pending ? 'verifying' : 'measuring';
  }

  /**
   * New baseline (game start, or the player changed quality or bloom): full quality, nothing
   * learned. `pixels`: the canvas size at full resolution (drawing-buffer pixels).
   */
  resetSession(levers: AdaptiveLevers, pixels: number): void {
    this.levers = { ...levers };
    this.pixels = validPixels(pixels);
    this.current = { ...FULL_QUALITY };
    this.isFrozen = false;
    this.pending = null;
    this.time = 0;
    this.raiseHold.fill(RAISE_HOLD);
    this.blockedUntil.fill(0);
    this.learnedPixels.fill(0);
    this.resized = false;
    this.reprobePixels = 0;
    this.reprobeUndos = 0;
    this.reprobeUndoPixels = 0;
    this.driftRetries = 0;
    this.resetMeasurements();
  }

  /**
   * Forgets the frame history (run start, resume): the next decision needs fresh frames. A change
   * that was being verified keeps its levels and is verified again.
   */
  resetMeasurements(): void {
    this.count = 0;
    this.head = 0;
    this.slowFor = 0;
    this.fastFor = 0;
    this.verifyFor = 0;
    this.settleTime = 0;
    this.settleFrames = 0;
  }

  /**
   * The canvas size changed to `pixels` (at full resolution). Measuring starts over. A freeze
   * ends on a canvas more than RESIZE_MARGIN larger than the one it covers (the GPU may be the
   * bottleneck now), and a re-probe of the larger canvas starts. A change still being verified is
   * checked against the canvas once VERIFY_SAMPLES frames and VERIFY_TIME have passed since the
   * last resize or resume (verify; VERIFY_SAMPLES frames if the canvas grew), when the resize
   * events of a step such as re-entering fullscreen are all in.
   */
  resize(pixels: number): void {
    this.pixels = validPixels(pixels);
    if (this.isFrozen && this.pixels > this.frozenPixels * RESIZE_MARGIN) {
      this.isFrozen = false;
      this.reprobePixels = this.pixels;
      this.reprobeUndos = 0;
    }
    if (this.reprobePixels > 0) this.reprobePixels = Math.max(this.reprobePixels, this.pixels);
    if (this.pending) this.resized = true;
    this.resetMeasurements();
  }

  /** Feeds one rendered frame's interval (s). Returns true when `levels` changed. */
  update(dt: number): boolean {
    if (this.isFrozen || !(dt > 0 && dt <= MAX_INTERVAL)) return false;
    this.time += dt;
    if (this.settleFrames > 0 || this.settleTime > 0) {
      this.settleFrames--;
      this.settleTime -= dt;
      return false;
    }
    this.push(dt);
    if (this.pending) return this.verify(this.pending, dt);
    if (this.count < MIN_SAMPLES) return false;
    const median = this.median();
    return this.measure(this.filteredMean(median, this.hitchAllowance()), Math.min(dt, HITCH_FACTOR * median));
  }

  // ---------------------------------------------------------------------------------------
  // Decisions
  // ---------------------------------------------------------------------------------------

  /** interval: the window statistic (filteredMean); frameTime: this frame's hitch-filtered time. */
  private measure(interval: number, frameTime: number): boolean {
    // A full window on the re-probe's canvas that is not slow: the levels hold there, so the
    // re-probe is over (a later slowdown is measured as usual, and undos no longer freeze).
    if (this.reprobePixels > 0 && this.count >= WINDOW && interval <= SLOW_INTERVAL && sameSize(this.pixels, this.reprobePixels)) {
      this.reprobePixels = 0;
    }
    this.slowFor = interval > SLOW_INTERVAL ? this.slowFor + frameTime : 0;
    this.fastFor = interval < FAST_INTERVAL ? this.fastFor + frameTime : 0;
    if (this.slowFor >= DROP_HOLD) {
      this.slowFor = 0;
      const next = this.nextDrop(this.current);
      if (!next) return false; // already at the floor
      this.beforeSorted.set(this.sorted); // sorted by median() this frame
      this.begin(
        {
          kind: 'drop',
          restore: { ...this.current },
          beforeCount: this.count,
          beforeAllowance: this.hitchAllowance(),
          chained: false,
          pixels: this.pixels,
        },
        next,
      );
      return true;
    }
    const target = this.levelIndex() - 1;
    if (target >= 0 && this.mayProbe(target)) {
      this.fastFor = 0;
      this.begin({ kind: 'raise', restore: { ...this.current }, pixels: this.pixels }, { ...this.current, resolutionScale: RESOLUTION_LEVELS[target] });
      return true;
    }
    return false;
  }

  /** Judges a change on the frames rendered since it settled (the window was cleared). */
  private verify(change: PendingChange, dt: number): boolean {
    const median = this.median();
    this.verifyFor += Math.min(dt, HITCH_FACTOR * median);
    if (this.count < VERIFY_SAMPLES) return false;
    // A resize while the change was pending is judged once VERIFY_SAMPLES frames and VERIFY_TIME
    // have passed since the last one (or the last resume): by then every resize of a step such as
    // re-entering fullscreen is in, even when play resumed before the window got its size back
    // (a time, not a frame count, so a high refresh rate does not shorten it). Until then these
    // frames, maybe of another canvas size, decide nothing. A canvas that grew past RESIZE_MARGIN
    // is judged after VERIFY_SAMPLES already: its frames are slower, and a canvas that grows
    // (entering fullscreen, maximising) usually stays so, unlike one that shrinks as a pause
    // leaves fullscreen.
    if (this.resized) {
      if (this.verifyFor < VERIFY_TIME && this.pixels <= change.pixels * RESIZE_MARGIN) return false;
      this.resized = false;
      if (!sameSize(change.pixels, this.pixels)) return this.undo(change);
    }
    if (change.kind === 'raise') {
      // A raise keeps the slack of a partly filled window (random hitches must not fail it).
      if (this.filteredMean(median, this.hitchAllowance()) > SLOW_INTERVAL) {
        // Too slow up here: go back down and wait twice as long before probing this level again.
        this.pending = null;
        this.learn(this.levelIndex(), true);
        this.setLevels(change.restore);
        return true;
      }
      if (this.verifyFor >= VERIFY_TIME) {
        this.pending = null; // the higher resolution holds up: keep it
        this.reprobePixels = 0;
      }
      return false;
    }
    // A step down is judged on as many fresh frames as the window it was decided on, against that
    // window (see the header and comparedMeans).
    if (this.verifyFor < VERIFY_TIME || this.count < change.beforeCount) return false;
    const [before, after] = this.comparedMeans(change, median);
    if (change.kind === 'confirm') {
      this.pending = null;
      if (this.driftRetries < 1 && after >= before * (1 + MIN_GAIN)) {
        // The last good levels now read clearly slower than when the step was decided: the scene
        // got dearer during the test, so its "no gain" says nothing. Measure on (once until a
        // step pays off).
        this.driftRetries++;
        return false;
      }
      this.freeze();
      return false;
    }
    if (after <= before * (1 - MIN_GAIN)) {
      // The step paid off. Don't probe the resolution it left again for a while.
      this.pending = null;
      this.driftRetries = 0;
      this.reprobePixels = 0;
      const left = RESOLUTION_LEVELS.indexOf(change.restore.resolutionScale);
      if (left >= 0 && left < this.levelIndex()) this.learn(left, false);
      return false;
    }
    // No gain. Give the next lever one chance (vsync quantisation); if that does not pay off
    // either, restore the last good levels and measure them once more before concluding that
    // the GPU is not what limits the frame rate.
    const next = change.chained ? null : this.nextDrop(this.current);
    this.begin(next ? { ...change, chained: true } : { ...change, kind: 'confirm' }, next ?? change.restore);
    return true;
  }

  /**
   * The verification statistic of the window a step down was decided on and of the frames since
   * (the current window, sorted by median()), as [before, after]: each forgives its long frames
   * (over HITCH_FACTOR medians) only as far as the other window has as many, in proportion, plus
   * its slack (VERIFY_SLACK_BEFORE / _AFTER), and within its hitch allowance (the decision
   * window's, scaled to the count).
   */
  private comparedMeans(change: { beforeCount: number; beforeAllowance: number }, median: number): [number, number] {
    const nb = change.beforeCount;
    const na = this.count;
    const before = this.beforeSorted;
    const after = this.sorted;
    const mb = sortedMedian(before, nb);
    const hb = countAbove(before, nb, HITCH_FACTOR * mb);
    const ha = countAbove(after, na, HITCH_FACTOR * median);
    // Each window's long frames in the other's proportion.
    const hbScaled = (hb * na) / nb;
    const haScaled = (ha * nb) / na;
    const allowanceA = Math.min(HITCH_ALLOWANCE, Math.round((change.beforeAllowance * na) / nb));
    const kb = Math.min(hb, change.beforeAllowance, Math.round(haScaled) + Math.round(VERIFY_SLACK_BEFORE + Math.sqrt(haScaled + hb)));
    const ka = Math.min(ha, allowanceA, Math.round(hbScaled) + Math.round(VERIFY_SLACK_AFTER + 2 * Math.sqrt(hbScaled + ha)));
    return [forgivingMean(before, nb, mb, kb), forgivingMean(after, na, median, ka)];
  }

  /** The next cheaper configuration, or null at the floor. */
  private nextDrop(from: AdaptiveLevels): AdaptiveLevels | null {
    const level = RESOLUTION_LEVELS.indexOf(from.resolutionScale);
    if (this.levers.bloom && !from.bloomPaused) return { ...from, bloomPaused: true };
    if (level < LAST_LEVEL_BEFORE_SHADOWS) return { ...from, resolutionScale: RESOLUTION_LEVELS[level + 1] };
    if (this.levers.shadowStep && !from.shadowReduced) return { ...from, shadowReduced: true };
    if (level < RESOLUTION_LEVELS.length - 1) return { ...from, resolutionScale: RESOLUTION_LEVELS[level + 1] };
    return null;
  }

  private begin(change: PendingChange, next: AdaptiveLevels): void {
    this.pending = change;
    this.setLevels(next);
  }

  /** Switches levels and restarts measuring once the change has settled. */
  private setLevels(levels: AdaptiveLevels): void {
    this.current = { ...levels };
    this.resetMeasurements();
    this.settleTime = SETTLE_TIME;
    this.settleFrames = SETTLE_FRAMES;
  }

  /**
   * The GPU is not the bottleneck at this canvas size: stop adapting. During a re-probe the freeze
   * covers its largest canvas if reached on about that size, or with `cover` (resizes undid two
   * changes on that size, see undo); a verdict reached on a clearly smaller canvas (or an unknown
   * size) covers only that one, so the larger canvas, where the GPU may well be the bottleneck, is
   * probed again.
   */
  private freeze(cover = false): void {
    this.isFrozen = true;
    this.frozenPixels = cover || this.onReprobeCanvas(this.pixels) ? Math.max(this.pixels, this.reprobePixels) : this.pixels;
    this.reprobePixels = 0;
  }

  /** Whether a canvas is about the re-probe's largest one (within RESIZE_MARGIN, see sameSize). */
  private onReprobeCanvas(pixels: number): boolean {
    return sameSize(pixels, this.reprobePixels);
  }

  /**
   * Undoes a pending change decided on a canvas that differs from the current one by more than
   * RESIZE_MARGIN (its `before` no longer applies): back to the last levels known to be fine, and
   * measuring starts over. During a re-probe, once resizes have undone two changes decided on, or
   * undone on, about its largest canvas, it freezes again, covering that canvas (so the next switch
   * to it does not start another one). Both must be about the largest canvas as it is at the
   * second: one about a size it has since grown clearly past no longer counts. Undos between other
   * sizes are ordinary.
   * Returns whether the levels changed (a confirm already runs on the levels it restores).
   */
  private undo(change: PendingChange): boolean {
    this.pending = null;
    // The two canvases differ by more than RESIZE_MARGIN and, during a re-probe, neither is larger
    // than its largest canvas (the change was decided after it began), so only the larger can be
    // about that one.
    const larger = Math.max(change.pixels, this.pixels);
    if (this.reprobePixels > 0 && this.onReprobeCanvas(larger)) {
      if (this.reprobeUndos > 0 && !this.onReprobeCanvas(this.reprobeUndoPixels)) this.reprobeUndos = 0;
      if (this.reprobeUndos === 0) this.reprobeUndoPixels = larger;
      if (++this.reprobeUndos >= 2) this.freeze(true);
    }
    const changed = !sameLevels(change.restore, this.current);
    this.setLevels(change.restore);
    return changed;
  }

  private levelIndex(): number {
    return Math.max(0, RESOLUTION_LEVELS.indexOf(this.current.resolutionScale));
  }

  /** Whether the controller has been fast long enough, and is not blocked, to probe `level`. */
  private mayProbe(level: number): boolean {
    if (!this.learnedHere(level)) return this.fastFor >= RAISE_HOLD;
    return this.fastFor >= this.raiseHold[level] && this.time >= this.blockedUntil[level];
  }

  /**
   * Whether `level`'s raise wait and block apply: they were set on a canvas at most RESIZE_MARGIN
   * larger than the current one. A clearly smaller canvas may well afford that resolution now.
   */
  private learnedHere(level: number): boolean {
    return this.pixels * RESIZE_MARGIN >= this.learnedPixels[level];
  }

  /**
   * Blocks `level` for RETRY_BLOCK on this canvas, after a failed probe of it with twice the wait.
   * A wait learned on a clearly larger canvas is not shortened: it carries over (and still holds
   * when that canvas comes back).
   */
  private learn(level: number, failedProbe: boolean): void {
    if (failedProbe) {
      this.raiseHold[level] = this.learnedHere(level)
        ? Math.min(MAX_RAISE_HOLD, this.raiseHold[level] * 2)
        : Math.max(this.raiseHold[level], 2 * RAISE_HOLD);
    }
    this.blockedUntil[level] = this.time + RETRY_BLOCK;
    this.learnedPixels[level] = this.pixels;
  }

  // ---------------------------------------------------------------------------------------
  // Frame window
  // ---------------------------------------------------------------------------------------

  private push(dt: number): void {
    this.samples[this.head] = dt;
    this.head = (this.head + 1) % WINDOW;
    if (this.count < WINDOW) this.count++;
  }

  private median(): number {
    const n = this.count;
    const sorted = this.sorted;
    // The ring buffer is only partly filled until WINDOW frames were seen (from index 0): pad the
    // copy with +Infinity, which sorts to the end, so the valid samples come first.
    sorted.set(this.samples);
    if (n < WINDOW) sorted.fill(Infinity, n);
    sorted.sort();
    return sortedMedian(sorted, n);
  }

  /** Hitches the current window forgives: HITCH_ALLOWANCE per WINDOW samples (see there). */
  private hitchAllowance(): number {
    return Math.min(HITCH_ALLOWANCE, Math.floor((HITCH_ALLOWANCE * this.count) / WINDOW) + HITCH_SLACK);
  }

  /**
   * Mean interval of the window with hitches (over HITCH_FACTOR medians) filtered: up to
   * `allowance` of them count as median frames, any further ones as HITCH_FACTOR medians.
   */
  private filteredMean(median: number, allowance: number): number {
    const limit = HITCH_FACTOR * median;
    let sum = 0;
    let hitches = 0;
    for (let i = 0; i < this.count; i++) {
      const x = this.samples[i];
      if (x <= limit) sum += x;
      else sum += ++hitches <= allowance ? median : limit;
    }
    return sum / this.count;
  }
}
