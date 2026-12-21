import { BufferAttribute, BufferGeometry, Color, Matrix4, Sphere, Vector3 } from 'three';

/** Surface look of a primitive. Colours are sRGB hex values. */
export interface Paint {
  color: number;
  rough?: number;
  metal?: number;
}

/** Extra per-vertex data for buildings drawn with the window shader. */
export interface FacadeLook {
  /** Which window pattern to draw; see the shader in Materials.ts. */
  style: number;
  /** 0 to 1; shifts the pattern so neighbours differ. */
  seed: number;
  /** Colour of the solid parts of the wall. */
  tint: number;
  /** 0 to 1; how much accent colour the building may show. */
  accent?: number;
}

class Buffers {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly color: number[] = [];
  /** Painted surfaces: roughness, metalness. Facades: style, seed. */
  readonly data: number[] = [];
  readonly index: number[] = [];
  count = 0;
}

export interface BuiltGeometry {
  layer: string;
  geometry: BufferGeometry;
}

const colorCache = new Map<number, Color>();
function linear(hex: number): Color {
  let c = colorCache.get(hex);
  if (!c) {
    c = new Color(hex);
    colorCache.set(hex, c);
  }
  return c;
}

const DEFAULT_ROUGH = 0.62;

/**
 * Collects many small primitives into a few large meshes. Primitives are sorted
 * by layer (which material draws them) and by map cell, so the renderer makes
 * few draw calls but can still skip parts of the city that are out of view.
 */
export class GeometryBatcher {
  private readonly buffers = new Map<string, Buffers>();
  private readonly cell: number;
  private readonly frames: Matrix4[] = [new Matrix4()];
  private readonly p = new Vector3();
  private readonly n = new Vector3();

  constructor(cellSize: number) {
    this.cell = cellSize;
  }

  get frame(): Matrix4 {
    return this.frames[this.frames.length - 1]!;
  }

  /** Runs `draw` with the origin moved and turned; frames nest. */
  within(x: number, y: number, z: number, yaw: number, draw: () => void): void {
    const local = new Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    this.frames.push(new Matrix4().multiplyMatrices(this.frame, local));
    draw();
    this.frames.pop();
  }

  /** As `within`, for frames that also tilt. */
  withinMatrix(local: Matrix4, draw: () => void): void {
    this.frames.push(new Matrix4().multiplyMatrices(this.frame, local));
    draw();
    this.frames.pop();
  }

  private target(layer: string, x: number, y: number, z: number): Buffers {
    this.p.set(x, y, z).applyMatrix4(this.frame);
    const key = `${layer}|${Math.floor(this.p.x / this.cell)}|${Math.floor(this.p.z / this.cell)}`;
    let b = this.buffers.get(key);
    if (!b) {
      b = new Buffers();
      this.buffers.set(key, b);
    }
    return b;
  }

  private vertex(
    b: Buffers,
    x: number, y: number, z: number,
    nx: number, ny: number, nz: number,
    color: Color, d0: number, d1: number,
    u?: number, v?: number,
  ): number {
    const m = this.frame;
    this.p.set(x, y, z).applyMatrix4(m);
    this.n.set(nx, ny, nz).transformDirection(m);
    b.position.push(this.p.x, this.p.y, this.p.z);
    b.normal.push(this.n.x, this.n.y, this.n.z);
    if (u !== undefined && v !== undefined) {
      b.uv.push(u, v);
    } else {
      // Texture coordinates are world metres, so patterns line up across parts.
      const ax = Math.abs(this.n.x);
      const ay = Math.abs(this.n.y);
      const az = Math.abs(this.n.z);
      if (ay >= ax && ay >= az) b.uv.push(this.p.x, -this.p.z);
      else if (ax >= az) b.uv.push(this.p.z, this.p.y);
      else b.uv.push(this.p.x, this.p.y);
    }
    b.color.push(color.r, color.g, color.b);
    b.data.push(d0, d1);
    return b.count++;
  }

  /** Four corners, counter-clockwise seen from the front, sharing one normal. */
  quad(layer: string, paint: Paint, corners: readonly number[], uvs?: readonly number[]): void {
    const [ax, ay, az, bx, by, bz, , , , dx, dy, dz] = corners as number[];
    const b = this.target(layer, ax!, ay!, az!);
    const e1 = new Vector3(bx! - ax!, by! - ay!, bz! - az!);
    const e2 = new Vector3(dx! - ax!, dy! - ay!, dz! - az!);
    const n = e1.cross(e2).normalize();
    const c = linear(paint.color);
    const start = b.count;
    for (let i = 0; i < 4; i++) {
      this.vertex(
        b, corners[i * 3]!, corners[i * 3 + 1]!, corners[i * 3 + 2]!, n.x, n.y, n.z, c,
        paint.rough ?? DEFAULT_ROUGH, paint.metal ?? 0,
        uvs?.[i * 2], uvs?.[i * 2 + 1],
      );
    }
    b.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  /**
   * Axis-aligned box (in the current frame) with bevelled edges. The bevels
   * catch the sun, which is most of what makes a plain box look manufactured.
   */
  box(
    layer: string, paint: Paint,
    x: number, y: number, z: number,
    sx: number, sy: number, sz: number,
    bevel = 0.02,
  ): void {
    const b = this.target(layer, x, y, z);
    const c = linear(paint.color);
    const r = paint.rough ?? DEFAULT_ROUGH;
    const m = paint.metal ?? 0;
    const h = [sx / 2, sy / 2, sz / 2];
    const k = Math.min(bevel, h[0]! * 0.45, h[1]! * 0.45, h[2]! * 0.45);
    const o = [x, y, z];

    const put = (l: number[], nl: number[]): number =>
      this.vertex(b, o[0]! + l[0]!, o[1]! + l[1]!, o[2]! + l[2]!, nl[0]!, nl[1]!, nl[2]!, c, r, m);
    const tri = (i0: number, i1: number, i2: number, l0: number[], l1: number[], l2: number[], nl: number[]): void => {
      // Orientation is checked numerically, so callers can list corners in any order.
      const cx = (l1[1]! - l0[1]!) * (l2[2]! - l0[2]!) - (l1[2]! - l0[2]!) * (l2[1]! - l0[1]!);
      const cy = (l1[2]! - l0[2]!) * (l2[0]! - l0[0]!) - (l1[0]! - l0[0]!) * (l2[2]! - l0[2]!);
      const cz = (l1[0]! - l0[0]!) * (l2[1]! - l0[1]!) - (l1[1]! - l0[1]!) * (l2[0]! - l0[0]!);
      if (cx * nl[0]! + cy * nl[1]! + cz * nl[2]! >= 0) b.index.push(i0, i1, i2);
      else b.index.push(i0, i2, i1);
    };
    const quad = (ls: number[][], nl: number[]): void => {
      const i = ls.map((l) => put(l, nl));
      tri(i[0]!, i[1]!, i[2]!, ls[0]!, ls[1]!, ls[2]!, nl);
      tri(i[0]!, i[2]!, i[3]!, ls[0]!, ls[2]!, ls[3]!, nl);
    };

    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3;
      const v = (a + 2) % 3;
      for (const s of [-1, 1]) {
        const at = (su: number, sv: number): number[] => {
          const l = [0, 0, 0];
          l[a] = s * h[a]!;
          l[u] = su * (h[u]! - k);
          l[v] = sv * (h[v]! - k);
          return l;
        };
        const nl = [0, 0, 0];
        nl[a] = s;
        quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], nl);
      }
      if (k <= 0) continue;
      // Edges that run along axis `a`.
      for (const su of [-1, 1]) {
        for (const sv of [-1, 1]) {
          const at = (along: number, onU: boolean): number[] => {
            const l = [0, 0, 0];
            l[a] = along * (h[a]! - k);
            l[u] = su * (onU ? h[u]! : h[u]! - k);
            l[v] = sv * (onU ? h[v]! - k : h[v]!);
            return l;
          };
          const nl = [0, 0, 0];
          nl[u] = su * Math.SQRT1_2;
          nl[v] = sv * Math.SQRT1_2;
          quad([at(-1, true), at(1, true), at(1, false), at(-1, false)], nl);
        }
      }
    }
    if (k <= 0) return;
    for (const px of [-1, 1]) {
      for (const py of [-1, 1]) {
        for (const pz of [-1, 1]) {
          const s = 1 / Math.sqrt(3);
          const nl = [px * s, py * s, pz * s];
          const l0 = [px * h[0]!, py * (h[1]! - k), pz * (h[2]! - k)];
          const l1 = [px * (h[0]! - k), py * h[1]!, pz * (h[2]! - k)];
          const l2 = [px * (h[0]! - k), py * (h[1]! - k), pz * h[2]!];
          tri(put(l0, nl), put(l1, nl), put(l2, nl), l0, l1, l2, nl);
        }
      }
    }
  }

  /** Cylinder or cone between two points. */
  tube(
    layer: string, paint: Paint,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    radiusA: number, radiusB = radiusA, segments = 10, caps = true,
  ): void {
    const axis = new Vector3(bx - ax, by - ay, bz - az);
    const length = axis.length();
    if (length < 1e-6) return;
    axis.divideScalar(length);
    const side = Math.abs(axis.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const e1 = side.cross(axis).normalize();
    const e2 = new Vector3().crossVectors(axis, e1);
    const buf = this.target(layer, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    const c = linear(paint.color);
    const r = paint.rough ?? DEFAULT_ROUGH;
    const m = paint.metal ?? 0;
    const lean = (radiusA - radiusB) / length;
    const start = buf.count;
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const cs = Math.cos(t);
      const sn = Math.sin(t);
      const dx = e1.x * cs + e2.x * sn;
      const dy = e1.y * cs + e2.y * sn;
      const dz = e1.z * cs + e2.z * sn;
      const u = (i / segments) * Math.PI * 2 * Math.max(radiusA, radiusB);
      this.vertex(buf, ax + dx * radiusA, ay + dy * radiusA, az + dz * radiusA, dx + axis.x * lean, dy + axis.y * lean, dz + axis.z * lean, c, r, m, u, 0);
      this.vertex(buf, bx + dx * radiusB, by + dy * radiusB, bz + dz * radiusB, dx + axis.x * lean, dy + axis.y * lean, dz + axis.z * lean, c, r, m, u, length);
      if (i < segments) {
        const o = start + i * 2;
        buf.index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      }
    }
    if (!caps) return;
    for (const end of [0, 1]) {
      const radius = end ? radiusB : radiusA;
      if (radius < 1e-4) continue;
      const px = end ? bx : ax;
      const py = end ? by : ay;
      const pz = end ? bz : az;
      const s = end ? 1 : -1;
      const centre = this.vertex(buf, px, py, pz, axis.x * s, axis.y * s, axis.z * s, c, r, m);
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        const cs = Math.cos(t) * radius;
        const sn = Math.sin(t) * radius;
        const v = this.vertex(
          buf, px + e1.x * cs + e2.x * sn, py + e1.y * cs + e2.y * sn, pz + e1.z * cs + e2.z * sn,
          axis.x * s, axis.y * s, axis.z * s, c, r, m,
        );
        if (i === 0) continue;
        if (end) buf.index.push(centre, v - 1, v);
        else buf.index.push(centre, v, v - 1);
      }
    }
  }

  /** Square-section bar between two points, for trusses and frames. */
  bar(layer: string, paint: Paint, a: readonly number[], b: readonly number[], size: number): void {
    // A four-sided tube turned 45 degrees is a square bar.
    this.tube(layer, paint, a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, size * 0.707, size * 0.707, 4, false);
  }

  /**
   * Walls of a building from a footprint. Texture coordinates are metres round
   * the perimeter and metres below the top, which the window shader relies on.
   * `points` runs counter-clockwise seen from above (x to the right, z down).
   */
  walls(
    layer: string, look: FacadeLook,
    points: readonly (readonly [number, number])[],
    y0: number, y1: number,
    options: { topScale?: number; twist?: number; smooth?: boolean; vTop?: number; cx?: number; cz?: number } = {},
  ): void {
    const { topScale = 1, twist = 0, smooth = false, vTop = 0, cx = 0, cz = 0 } = options;
    const buf = this.target(layer, cx + points[0]![0], y1, cz + points[0]![1]);
    const c = linear(look.tint);
    const cos = Math.cos(twist);
    const sin = Math.sin(twist);
    const upper = (p: readonly [number, number]): [number, number] => [
      (p[0] * cos + p[1] * sin) * topScale,
      (-p[0] * sin + p[1] * cos) * topScale,
    ];
    const count = points.length;
    let run = 0;
    for (let i = 0; i < count; i++) {
      const p = points[i]!;
      const q = points[(i + 1) % count]!;
      const pu = upper(p);
      const qu = upper(q);
      const width = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const e1 = new Vector3(q[0] - p[0], 0, q[1] - p[1]);
      const e2 = new Vector3(pu[0] - p[0], y1 - y0, pu[1] - p[1]);
      const n = new Vector3().crossVectors(e1, e2).normalize();
      const height = y1 - y0;
      // Narrow facets of round towers share smooth normals.
      const np = smooth ? new Vector3(p[0], 0, p[1]).normalize() : n;
      const nq = smooth ? new Vector3(q[0], 0, q[1]).normalize() : n;
      const start = buf.count;
      // Accent strength and seed share one number; the shader takes them apart.
      const seed = Math.round(look.seed * 256) / 256 + Math.round((look.accent ?? 0) * 10) * 2;
      this.vertex(buf, cx + p[0], y0, cz + p[1], np.x, np.y, np.z, c, look.style, seed, run, vTop - height);
      this.vertex(buf, cx + q[0], y0, cz + q[1], nq.x, nq.y, nq.z, c, look.style, seed, run + width, vTop - height);
      this.vertex(buf, cx + qu[0], y1, cz + qu[1], nq.x, nq.y, nq.z, c, look.style, seed, run + width, vTop);
      this.vertex(buf, cx + pu[0], y1, cz + pu[1], np.x, np.y, np.z, c, look.style, seed, run, vTop);
      buf.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
      run += smooth ? width : Math.ceil(width) + 7;
    }
  }

  /** Flat top for a footprint. */
  cap(layer: string, paint: Paint, points: readonly (readonly [number, number])[], y: number, cx = 0, cz = 0): void {
    const buf = this.target(layer, cx + points[0]![0], y, cz + points[0]![1]);
    const c = linear(paint.color);
    const start = buf.count;
    for (const p of points) {
      this.vertex(buf, cx + p[0], y, cz + p[1], 0, 1, 0, c, paint.rough ?? 0.9, paint.metal ?? 0);
    }
    for (let i = 1; i < points.length - 1; i++) buf.index.push(start, start + i, start + i + 1);
  }

  get triangles(): number {
    let total = 0;
    for (const b of this.buffers.values()) total += b.index.length / 3;
    return total;
  }

  /** Turns everything collected so far into geometry and forgets the raw data. */
  build(): BuiltGeometry[] {
    const out: BuiltGeometry[] = [];
    for (const [key, b] of this.buffers) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(b.position), 3));
      geometry.setAttribute('normal', new BufferAttribute(new Float32Array(b.normal), 3));
      geometry.setAttribute('uv', new BufferAttribute(new Float32Array(b.uv), 2));
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(b.color), 3));
      geometry.setAttribute('surf', new BufferAttribute(new Float32Array(b.data), 2));
      const index = b.count > 65535 ? new Uint32Array(b.index) : new Uint16Array(b.index);
      geometry.setIndex(new BufferAttribute(index, 1));
      geometry.computeBoundingBox();
      geometry.boundingSphere = geometry.boundingBox!.getBoundingSphere(new Sphere());
      out.push({ layer: key.split('|')[0]!, geometry });
    }
    this.buffers.clear();
    return out;
  }
}

/** Rectangle footprint in the winding order `walls` and `cap` expect. */
export function rectangle(x0: number, x1: number, z0: number, z1: number): [number, number][] {
  return [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
}
