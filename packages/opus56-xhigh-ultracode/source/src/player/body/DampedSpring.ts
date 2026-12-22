/**
 * A damped spring solved in closed form: the result after one second is the same whether it was
 * reached in 30 or in 240 steps. Used for everything that has to feel identical at any frame rate.
 */
export class DampedSpring {
  value = 0;
  velocity = 0;

  /**
   * @param frequency stiffness in rad/s; the spring settles after roughly 5 / frequency seconds
   * @param damping 1 = no overshoot, below that one soft swing past the target (must be <= 1)
   */
  constructor(
    readonly frequency: number,
    readonly damping = 1,
  ) {}

  update(dt: number, target = 0, frequency = this.frequency): number {
    const offset = this.value - target;
    const decay = Math.exp(-this.damping * frequency * dt);
    if (this.damping >= 1) {
      const slope = this.velocity + frequency * offset;
      this.value = target + (offset + slope * dt) * decay;
      this.velocity = (this.velocity - frequency * slope * dt) * decay;
      return this.value;
    }
    const pull = this.damping * frequency;
    const swing = frequency * Math.sqrt(1 - this.damping * this.damping);
    const cos = Math.cos(swing * dt);
    const sin = Math.sin(swing * dt) / swing;
    const velocity = this.velocity;
    this.value = target + (offset * cos + (velocity + pull * offset) * sin) * decay;
    this.velocity = (velocity * cos - (pull * velocity + frequency * frequency * offset) * sin) * decay;
    return this.value;
  }

  /** Impulse that makes a critically damped spring at rest swing out by `peak` before it returns. */
  kick(peak: number): void {
    this.velocity += peak * this.frequency * Math.E;
  }

  reset(value = 0): void {
    this.value = value;
    this.velocity = 0;
  }
}
