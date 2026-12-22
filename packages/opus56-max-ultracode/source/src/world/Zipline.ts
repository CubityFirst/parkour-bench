/** A taut cable the runner can hang from. Always ridden from A to B. */
export class Zipline {
  readonly length: number;
  /** Unit vector from A to B. */
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;

  constructor(
    readonly ax: number, readonly ay: number, readonly az: number,
    readonly bx: number, readonly by: number, readonly bz: number,
  ) {
    this.length = Math.hypot(bx - ax, by - ay, bz - az);
    this.dx = (bx - ax) / this.length;
    this.dy = (by - ay) / this.length;
    this.dz = (bz - az) / this.length;
  }

  /** Distance along the cable of the point nearest to (x, y, z). */
  closest(x: number, y: number, z: number): number {
    const t = (x - this.ax) * this.dx + (y - this.ay) * this.dy + (z - this.az) * this.dz;
    return Math.min(this.length, Math.max(0, t));
  }

  /** How far (x, y, z) is from the point at `distance` along the cable. */
  gapAt(distance: number, x: number, y: number, z: number): number {
    return Math.hypot(
      this.ax + this.dx * distance - x,
      this.ay + this.dy * distance - y,
      this.az + this.dz * distance - z,
    );
  }
}
