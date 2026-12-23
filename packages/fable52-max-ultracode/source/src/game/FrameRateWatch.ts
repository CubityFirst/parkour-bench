/**
 * The frame-rate watch: lowers the graphics quality on a machine that cannot hold the frame rate.
 *
 * The quality starts at its highest. Where the frames stay slow it steps down a level at a time
 * and never back up, and every step is saved with the settings: so a step must not rest on a few
 * busy seconds.
 *
 * Frames are judged in short samples (SAMPLE_FRAMES frames or SAMPLE_SECONDS, whichever is over
 * first). A sample is slow when more than a third of its frames took longer than SLOW_FRAME, which
 * is 40 frames a second: slower than any display's own rhythm from 48 Hz up. The length of a slow
 * sample is added to a count of slow time and the length of a fast one is taken off it again; the
 * quality steps down when the count reaches SLOW_SECONDS. One slow spell therefore has to last
 * more than six seconds wherever it begins, and frames that are slow most of the time get there as
 * well. (At 30 frames a second a sample is a second long, and the eighth one in a row is the step.)
 *
 * A single gap of STALL or more between two frames is a hitch. It says nothing about the frame
 * rate and is left out; a row of them is a very slow machine and counts. A gap of AWAY or more
 * means the page was not being drawn at all (a hidden tab, a debugger, a sleeping laptop), and
 * what was counted before it is dropped. The first SETTLE_FRAMES frames at the start, after such
 * a gap and after a change of quality are not counted either.
 *
 * Frames can be slow for reasons the picture has nothing to do with: a 30 Hz screen, a browser
 * that halves the frame rate to save energy. The watch finds that out at the lowest quality: if
 * the frames there are still slow, and a frame is not at least HELPED times shorter than where the
 * stepping began, lowering the quality did nothing. The watch then gives the quality back and is
 * over.
 *
 * This is arithmetic on frame times and nothing else, so tools/watch-test.ts tries it without a
 * browser.
 */
import type { QualityLevel } from '../core/Settings';

const SAMPLE_FRAMES = 30;
const SAMPLE_SECONDS = 1;
const SLOW_FRAME = 1 / 40;
const SLOW_SECONDS = 7.5;
const STALL = 0.25;
const AWAY = 1;
const SETTLE_FRAMES = 12;
const HELPED = 0.85;

/** What the watch asks for: the quality to change to, and whether the watch is over with that change. */
export interface WatchStep {
  quality: QualityLevel;
  over: boolean;
}

export class FrameRateWatch {
  /** The sample being taken: its frames (negative while things settle), their time, and how many were slow. */
  private frames = -SETTLE_FRAMES;
  private time = 0;
  private slowFrames = 0;
  private lastFrameStalled = false;
  /** The count of slow time at the quality in use, and the slow samples it is made of. */
  private slowTime = 0;
  private slowSampleTime = 0;
  private slowSampleFrames = 0;
  /** Where the watch began to step down, and how long a frame took there: what the lowest quality is judged against. */
  private start: { quality: QualityLevel; frameTime: number } | null = null;

  /**
   * One frame, `elapsed` seconds after the one before it, drawn at `quality`. Returns the change of
   * quality to make, if this frame calls for one; the caller makes it and reports it with
   * `qualityChanged(true)`.
   */
  frame(elapsed: number, quality: QualityLevel): WatchStep | null {
    // At the lowest quality there is nothing left to step to. The watch only goes on there to judge its own steps.
    if (quality === 'low' && !this.start) return null;
    // Not a length of time (a clock that ran backwards, a missing time stamp): it must not get into the sums.
    if (!(elapsed >= 0)) return null;
    if (elapsed >= AWAY) {
      this.measureAfresh();
      this.lastFrameStalled = true;
      return null;
    }
    const stalled = elapsed >= STALL;
    const hitch = stalled && !this.lastFrameStalled;
    this.lastFrameStalled = stalled;
    if (hitch) return null;
    if (++this.frames <= 0) return null;
    this.time += elapsed;
    if (elapsed > SLOW_FRAME) this.slowFrames++;
    if (this.frames < SAMPLE_FRAMES && this.time < SAMPLE_SECONDS) return null;

    const slow = this.slowFrames * 3 > this.frames;
    const frames = this.frames;
    const time = this.time;
    this.frames = 0;
    this.time = 0;
    this.slowFrames = 0;
    if (!slow) {
      this.slowTime -= time;
      if (this.slowTime <= 0) {
        // Fast enough here: this quality stands, and a later slow spell is judged against it, not against the past.
        this.forgetSlowTime();
        this.start = null;
      }
      return null;
    }
    this.slowTime += time;
    this.slowSampleTime += time;
    this.slowSampleFrames += frames;
    if (this.slowTime < SLOW_SECONDS) return null;

    const frameTime = this.slowSampleTime / this.slowSampleFrames;
    this.forgetSlowTime();
    if (quality !== 'low') {
      this.start ??= { quality, frameTime };
      return { quality: quality === 'high' ? 'medium' : 'low', over: false };
    }
    // Still slow at the lowest quality. If that is no faster than where the stepping began, the picture is not
    // what makes the frames slow: the quality goes back, and the watch is over.
    const start = this.start;
    this.start = null;
    return start && frameTime > start.frameTime * HELPED ? { quality: start.quality, over: true } : null;
  }

  /**
   * The quality has changed, so what was measured belongs to another picture. A change the watch
   * did not ask for (`byWatch` false) also ends the judging of its own steps: the quality is then
   * somebody's choice.
   */
  qualityChanged(byWatch: boolean): void {
    this.measureAfresh();
    if (!byWatch) this.start = null;
  }

  private measureAfresh(): void {
    this.frames = -SETTLE_FRAMES;
    this.time = 0;
    this.slowFrames = 0;
    this.forgetSlowTime();
  }

  private forgetSlowTime(): void {
    this.slowTime = 0;
    this.slowSampleTime = 0;
    this.slowSampleFrames = 0;
  }
}
