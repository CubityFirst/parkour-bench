/**
 * Closed Catmull-Rom path through a list of points, parameterised by distance so that a
 * camera moving along it travels at a constant speed. Used for the menu fly-through
 * (and sampled by the tests to prove the path never passes through a building).
 */
export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

const SAMPLES_PER_SEGMENT = 48;

export class ClosedPath {
  readonly length: number;
  private readonly points: ArrayLike<number>;
  private readonly count: number;
  /** Cumulative distance at each sample. */
  private readonly table: Float32Array;

  constructor(points: ArrayLike<number>) {
    if (points.length < 12 || points.length % 3 !== 0) throw new Error('ClosedPath needs at least four xyz points');
    this.points = points;
    this.count = points.length / 3;
    const total = this.count * SAMPLES_PER_SEGMENT;
    this.table = new Float32Array(total + 1);
    const a = { x: 0, y: 0, z: 0 };
    const b = { x: 0, y: 0, z: 0 };
    this.atParam(0, a);
    let sum = 0;
    for (let i = 1; i <= total; i++) {
      this.atParam(i / total, b);
      sum += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      this.table[i] = sum;
      a.x = b.x;
      a.y = b.y;
      a.z = b.z;
    }
    this.length = sum;
  }

  /** Point at normalised spline parameter u (wraps around). */
  atParam(u: number, out: Vec3Like): Vec3Like {
    const n = this.count;
    const f = (((u % 1) + 1) % 1) * n;
    const i1 = Math.floor(f) % n;
    const t = f - Math.floor(f);
    const i0 = (i1 + n - 1) % n;
    const i2 = (i1 + 1) % n;
    const i3 = (i1 + 2) % n;
    const t2 = t * t;
    const t3 = t2 * t;
    const w0 = -0.5 * t3 + t2 - 0.5 * t;
    const w1 = 1.5 * t3 - 2.5 * t2 + 1;
    const w2 = -1.5 * t3 + 2 * t2 + 0.5 * t;
    const w3 = 0.5 * t3 - 0.5 * t2;
    const p = this.points;
    out.x = p[i0 * 3] * w0 + p[i1 * 3] * w1 + p[i2 * 3] * w2 + p[i3 * 3] * w3;
    out.y = p[i0 * 3 + 1] * w0 + p[i1 * 3 + 1] * w1 + p[i2 * 3 + 1] * w2 + p[i3 * 3 + 1] * w3;
    out.z = p[i0 * 3 + 2] * w0 + p[i1 * 3 + 2] * w1 + p[i2 * 3 + 2] * w2 + p[i3 * 3 + 2] * w3;
    return out;
  }

  /** Point at a distance along the path (wraps around). */
  atDistance(distance: number, out: Vec3Like): Vec3Like {
    const d = ((distance % this.length) + this.length) % this.length;
    const table = this.table;
    let lo = 0;
    let hi = table.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (table[mid] <= d) lo = mid;
      else hi = mid;
    }
    const span = table[hi] - table[lo];
    const k = span > 1e-9 ? (d - table[lo]) / span : 0;
    return this.atParam((lo + k) / (table.length - 1), out);
  }
}
