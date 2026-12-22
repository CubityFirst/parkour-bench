import { Glide } from './Glide';
import { TUNING } from './tuning';
import type { PlayerState } from './PlayerState';
import type { Zipline } from '../world/Zipline';

const { hang, swingRate } = TUNING.zipline;

/**
 * How a body gets from where it was when the hands caught the cable to hanging
 * straight below it. It sets out with the speed it had, so catching the cable
 * is never a jolt, however fast or slow the runner came in.
 */
export class Swing {
  private readonly x = new Glide(0);
  private readonly y = new Glide(0);
  private readonly z = new Glide(0);

  /** Begins at the body, with the hands `distance` along the cable and moving on at `speed`. */
  start(body: PlayerState, line: Zipline, distance: number, speed: number): void {
    this.x.jumpTo(body.x - line.ax - line.dx * distance, body.vx - line.dx * speed);
    this.y.jumpTo(body.y - line.ay - line.dy * distance + hang, body.vy - line.dy * speed);
    this.z.jumpTo(body.z - line.az - line.dz * distance, body.vz - line.dz * speed);
  }

  /** Moves on by `dt` seconds. */
  update(dt: number): void {
    for (const axis of [this.x, this.y, this.z]) axis.update(0, swingRate, dt);
  }

  /** How far the body still is from hanging straight down. */
  offset(out: { x: number; y: number; z: number }): void {
    out.x = this.x.value;
    out.y = this.y.value;
    out.z = this.z.value;
  }

  /** Where the feet are when the hands are `distance` along the cable. */
  feetAt(line: Zipline, distance: number, out: { x: number; y: number; z: number }): void {
    out.x = line.ax + line.dx * distance + this.x.value;
    out.y = line.ay + line.dy * distance + this.y.value - hang;
    out.z = line.az + line.dz * distance + this.z.value;
  }
}
