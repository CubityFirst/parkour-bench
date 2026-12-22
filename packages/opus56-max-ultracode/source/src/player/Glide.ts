/** A value that glides to a moving target: it eases in as well as out and never overshoots. */
export class Glide {
  constructor(public value: number, private velocity = 0) {}

  /** Moves on by `dt` seconds. The higher the `sharpness` (per second), the sooner it gets there. */
  update(target: number, sharpness: number, dt: number): void {
    // The exact solution of a critically damped spring, so every step length gives the same motion.
    const offset = this.value - target;
    const pull = (this.velocity + sharpness * offset) * dt;
    const decay = Math.exp(-sharpness * dt);
    this.value = target + (offset + pull) * decay;
    this.velocity = (this.velocity - sharpness * pull) * decay;
  }

  jumpTo(value: number, velocity = 0): void {
    this.value = value;
    this.velocity = velocity;
  }
}
