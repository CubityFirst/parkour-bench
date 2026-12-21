const MIN_SCALE = 0.7;
const STEP = 0.84;
/** Frame time worth reacting to: a little under 60 FPS. */
const SLOW_FRAME = 1 / 55;
/** Seconds of measurement before each decision. */
const WINDOW = 1.5;
/** A step down must cut frame time by this much to be worth the blur. */
const WORTHWHILE = 0.92;

/**
 * Lowers render resolution while the GPU cannot keep up, and gives it back once
 * there is room. A step that does not help (a capped or CPU-bound machine) is
 * undone, so nobody gets a blurry picture for nothing.
 */
export class AdaptiveResolution {
  scale = 1;
  private frames: number[] = [];
  private time = 0;
  private fastTime = 0;
  /** Seconds of smooth play needed before trying a sharper picture again. */
  private patience = 10;
  /** Typical frame time before the latest step down, until it is judged. */
  private before = 0;
  private pinned = false;
  /** True when the latest change was a step up. */
  private sharpened = false;

  constructor(private readonly changed: () => void) {}

  sample(frameTime: number): void {
    if (this.pinned || frameTime <= 0 || frameTime > 0.25) return; // Ignore stalls.
    this.frames.push(frameTime);
    this.time += frameTime;
    if (this.time < WINDOW) return;
    // The median ignores one-off hitches, such as shaders compiling at the start.
    const typical = this.frames.sort((a, b) => a - b)[this.frames.length >> 1];
    this.restartMeasuring();

    if (this.before > 0) {
      const helped = typical < this.before * WORTHWHILE;
      this.before = 0;
      if (!helped) {
        this.pinned = true;
        this.setScale(this.scale / STEP);
        return;
      }
    }

    if (typical > SLOW_FRAME) {
      // Falling behind again soon after a step up means that step was too much.
      if (this.sharpened && this.fastTime < this.patience) this.patience *= 4;
      this.sharpened = false;
      this.fastTime = 0;
      if (this.scale > MIN_SCALE) {
        this.before = typical;
        this.setScale(this.scale * STEP);
      }
      return;
    }
    this.fastTime += WINDOW;
    if (this.scale < 1 && this.fastTime >= this.patience) {
      this.fastTime = 0;
      this.sharpened = true;
      this.setScale(this.scale / STEP);
    }
  }

  /** Drops a half-finished measurement, e.g. after a pause. */
  restartMeasuring(): void {
    this.frames.length = 0;
    this.time = 0;
  }

  private setScale(scale: number): void {
    this.scale = Math.min(1, Math.max(MIN_SCALE, scale));
    this.changed();
  }
}
