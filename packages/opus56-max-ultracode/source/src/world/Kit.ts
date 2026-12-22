import * as THREE from 'three';

/**
 * Surface patterns drawn by the shared city material (see `render/CityMaterial.ts`).
 * Every static mesh in the game uses that one material, so whole districts can
 * be merged into a handful of draw calls while still looking varied.
 */
export const Pattern = {
  /** Flat colour with faint wear. */
  plain: 0,
  /** Roofing membrane: welded sheets with seams and weathering. a = sheet width, b = sheet length. */
  roof: 1,
  /** Ribbon windows between solid bands. a = bay width, b = floor height. */
  ribbon: 2,
  /** Individual windows punched into a wall. a = bay width, b = floor height. */
  punched: 3,
  /** Glass curtain wall with slim mullions. a = pane width, b = floor height. */
  curtain: 4,
  /** Ribbed sheet metal. a = rib spacing. */
  ribbed: 5,
  /** Horizontal vent slats. a = slat spacing. */
  louver: 6,
  /** Framed roof glazing. a = pane size. */
  skylight: 7,
  /** Route chevrons. a = spacing, b = where they point: 0 up the face, 1 along +u, -1 along -u. */
  chevron: 8,
  /** Precast wall panels with recessed joints. a = panel width, b = panel height. */
  panel: 9,
  /** Round fan grille centred on the face. */
  fan: 10,
  /** Road seen from above: u runs across it, v along it. Pavements, lanes and end crossings are drawn in. */
  street: 11,
  /** Upstand round a roof: dark flashing along the foot, joints in the capping. a = joint spacing. */
  parapet: 12,
} as const;

export type PatternId = (typeof Pattern)[keyof typeof Pattern];

export interface Finish {
  /** Base colour as sRGB hex. */
  color: number;
  pattern?: PatternId;
  a?: number;
  b?: number;
  /** Varies window lighting, stains and so on between otherwise equal surfaces. */
  seed?: number;
}

export interface BoxShape {
  /** Centre on the ground plane. */
  x: number;
  z: number;
  /** Width along local X, depth along local Z. */
  w: number;
  d: number;
  /** Heights of the underside and the top. */
  y0: number;
  y1: number;
  yaw?: number;
}

export interface BoxFinish {
  side: Finish;
  top?: Finish;
  /** Local -Z face, the one pointing the way a runner faces at yaw 0. */
  front?: Finish;
  back?: Finish;
  left?: Finish;
  right?: Finish;
  /** Draw the underside too. Only needed for things seen from below. */
  bottom?: Finish | true;
  /** Width of a chamfer along the top edges, to catch the light. */
  bevel?: number;
}

type Vec3 = readonly [number, number, number];

class Chunk {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly color: number[] = [];
  readonly surface: number[] = [];
  readonly face: number[] = [];
  readonly index: number[] = [];
}

/**
 * Collects static geometry and merges it into a few meshes, grouped by area so
 * the ones behind the camera can be culled.
 */
export class Kit {
  private readonly chunks = new Map<string, Chunk>();
  private readonly tint = new THREE.Color();

  constructor(private readonly chunkSize = 60) {}

  /**
   * A flat four-sided face. Corners go counter-clockwise seen from outside,
   * starting at the top left. `size` is its width and height in metres. Under a
   * sloping top edge, `drop` says how far below that height the top left and
   * the top right corner are, so that storeys and joints stay level.
   */
  face(
    corners: readonly [Vec3, Vec3, Vec3, Vec3], size: readonly [number, number], finish: Finish, drop: readonly [number, number] = [0, 0],
  ): void {
    const [a, b, c, d] = corners;
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2];
    const vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length;
    ny /= length;
    nz /= length;
    const chunk = this.chunkAt((a[0] + c[0]) / 2, (a[2] + c[2]) / 2);
    const [w, h] = size;
    const base = chunk.position.length / 3;
    // a = top left, b = bottom left, c = bottom right, d = top right.
    this.vertex(chunk, a, nx, ny, nz, 0, drop[0], w, h, finish);
    this.vertex(chunk, b, nx, ny, nz, 0, h, w, h, finish);
    this.vertex(chunk, c, nx, ny, nz, w, h, w, h, finish);
    this.vertex(chunk, d, nx, ny, nz, w, drop[1], w, h, finish);
    chunk.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  box(shape: BoxShape, finish: BoxFinish): void {
    this.prism(shape, shape.y1, finish);
  }

  /** A box whose top slopes from `y1` at its local -Z edge down to `lowTop` at +Z. */
  ramp(shape: BoxShape, lowTop: number, finish: BoxFinish): void {
    this.prism(shape, lowTop, finish);
  }

  private prism(shape: BoxShape, lowTop: number, finish: BoxFinish): void {
    const { x, z, w, d, y0, y1 } = shape;
    const cos = Math.cos(shape.yaw ?? 0);
    const sin = Math.sin(shape.yaw ?? 0);
    const at = (lx: number, y: number, lz: number): Vec3 => [x + lx * cos + lz * sin, y, z - lx * sin + lz * cos];
    const hx = w / 2;
    const hz = d / 2;
    const bevel = Math.min(finish.bevel ?? 0, w / 3, d / 3, Math.max(0, lowTop - y0) / 2);
    const high = y1 - bevel;
    const low = lowTop - bevel;
    const { side } = finish;

    if (high > y0) {
      this.face([at(hx, high, -hz), at(hx, y0, -hz), at(-hx, y0, -hz), at(-hx, high, -hz)], [w, high - y0], finish.front ?? side);
    }
    if (low > y0) {
      this.face([at(-hx, low, hz), at(-hx, y0, hz), at(hx, y0, hz), at(hx, low, hz)], [w, low - y0], finish.back ?? side);
    }
    this.face([at(-hx, high, -hz), at(-hx, y0, -hz), at(-hx, y0, hz), at(-hx, low, hz)], [d, high - y0], finish.left ?? side, [0, high - low]);
    this.face([at(hx, low, hz), at(hx, y0, hz), at(hx, y0, -hz), at(hx, high, -hz)], [d, high - y0], finish.right ?? side, [high - low, 0]);

    const topFinish = finish.top ?? side;
    const ix = hx - bevel;
    const iz = hz - bevel;
    const slope = Math.hypot(d - 2 * bevel, y1 - lowTop);
    this.face([at(-ix, y1, -iz), at(-ix, lowTop, iz), at(ix, lowTop, iz), at(ix, y1, -iz)], [w - 2 * bevel, slope], topFinish);
    if (bevel > 0) {
      const edge: Finish = { color: topFinish.color };
      const run = bevel * Math.SQRT2;
      this.face([at(ix, y1, -iz), at(hx, high, -hz), at(-hx, high, -hz), at(-ix, y1, -iz)], [w, run], edge);
      this.face([at(-ix, lowTop, iz), at(-hx, low, hz), at(hx, low, hz), at(ix, lowTop, iz)], [w, run], edge);
      this.face([at(-ix, y1, -iz), at(-hx, high, -hz), at(-hx, low, hz), at(-ix, lowTop, iz)], [d, run], edge);
      this.face([at(ix, lowTop, iz), at(hx, low, hz), at(hx, high, -hz), at(ix, y1, -iz)], [d, run], edge);
    }
    if (finish.bottom) {
      const under = finish.bottom === true ? side : finish.bottom;
      this.face([at(-hx, y0, hz), at(-hx, y0, -hz), at(hx, y0, -hz), at(hx, y0, hz)], [w, d], under);
    }
  }

  /** An upright cylinder, optionally tapering towards the top. */
  cylinder(
    x: number, z: number, radius: number, y0: number, y1: number, finish: Finish,
    options: { sides?: number; topRadius?: number; cap?: Finish | false } = {},
  ): void {
    this.tube([x, y0, z], [x, y1, z], radius, options.topRadius ?? radius, finish, options.sides ?? 14, options.cap);
  }

  /** A round bar between two points: pipes, poles, cables, truss members. */
  beam(from: Vec3, to: Vec3, radius: number, finish: Finish, sides = 7, cap: Finish | false = false): void {
    this.tube(from, to, radius, radius, finish, sides, cap);
  }

  /** Like `beam`, but tapering from one radius to another, with closed ends. */
  taper(from: Vec3, to: Vec3, r0: number, r1: number, finish: Finish, sides = 16, cap?: Finish): void {
    this.tube(from, to, r0, r1, finish, sides, cap);
  }

  private tube(
    from: Vec3, to: Vec3, r0: number, r1: number, finish: Finish, sides: number, cap?: Finish | false,
  ): void {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-6) return;
    const ax = dx / length, ay = dy / length, az = dz / length;
    // Any two directions perpendicular to the axis.
    const helper: Vec3 = Math.abs(ay) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let ux = helper[1] * az - helper[2] * ay;
    let uy = helper[2] * ax - helper[0] * az;
    let uz = helper[0] * ay - helper[1] * ax;
    const ul = Math.hypot(ux, uy, uz);
    ux /= ul;
    uy /= ul;
    uz /= ul;
    const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;

    // Long bars are cut up so each piece lands in the right culling chunk.
    const pieces = Math.max(1, Math.ceil(length / this.chunkSize));
    const girth = Math.PI * 2 * Math.max(r0, r1);
    for (let p = 0; p < pieces; p++) {
      const t0 = p / pieces;
      const t1 = (p + 1) / pieces;
      const midT = (t0 + t1) / 2;
      const chunk = this.chunkAt(from[0] + dx * midT, from[2] + dz * midT);
      const base = chunk.position.length / 3;
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s;
        for (const t of [t1, t0]) {
          const r = r0 + (r1 - r0) * t;
          const point: Vec3 = [
            from[0] + dx * t + nx * r, from[1] + dy * t + ny * r, from[2] + dz * t + nz * r,
          ];
          this.vertex(chunk, point, nx, ny, nz, (i / sides) * girth, (1 - t) * length, girth, length, finish);
        }
      }
      for (let i = 0; i < sides; i++) {
        const k = base + i * 2;
        chunk.index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }

    if (cap === false) return;
    const capFinish = cap ?? finish;
    for (const end of [0, 1]) {
      const r = end ? r1 : r0;
      const sign = end ? 1 : -1;
      const centre: Vec3 = end ? to : from;
      const chunk = this.chunkAt(centre[0], centre[2]);
      const base = chunk.position.length / 3;
      this.vertex(chunk, centre, ax * sign, ay * sign, az * sign, r, r, r * 2, r * 2, capFinish);
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const c = Math.cos(angle) * r;
        const s = Math.sin(angle) * r;
        const point: Vec3 = [centre[0] + ux * c + vx * s, centre[1] + uy * c + vy * s, centre[2] + uz * c + vz * s];
        this.vertex(chunk, point, ax * sign, ay * sign, az * sign, r + c, r + s, r * 2, r * 2, capFinish);
      }
      for (let i = 0; i < sides; i++) {
        if (end) chunk.index.push(base, base + 1 + i, base + 2 + i);
        else chunk.index.push(base, base + 2 + i, base + 1 + i);
      }
    }
  }

  /** Merges everything collected so far into one geometry per area. */
  build(): THREE.BufferGeometry[] {
    const geometries: THREE.BufferGeometry[] = [];
    for (const chunk of this.chunks.values()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(chunk.position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(chunk.normal, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(chunk.uv, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(chunk.color, 3));
      geometry.setAttribute('aSurface', new THREE.Float32BufferAttribute(chunk.surface, 4));
      geometry.setAttribute('aFace', new THREE.Float32BufferAttribute(chunk.face, 2));
      geometry.setIndex(chunk.index);
      geometry.computeBoundingSphere();
      geometries.push(geometry);
    }
    this.chunks.clear();
    return geometries;
  }

  private chunkAt(x: number, z: number): Chunk {
    const key = `${Math.floor(x / this.chunkSize)},${Math.floor(z / this.chunkSize)}`;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = new Chunk();
      this.chunks.set(key, chunk);
    }
    return chunk;
  }

  private vertex(
    chunk: Chunk, p: Vec3, nx: number, ny: number, nz: number,
    u: number, v: number, w: number, h: number, finish: Finish,
  ): void {
    this.tint.setHex(finish.color);
    chunk.position.push(p[0], p[1], p[2]);
    chunk.normal.push(nx, ny, nz);
    chunk.uv.push(u, v);
    chunk.color.push(this.tint.r, this.tint.g, this.tint.b);
    chunk.surface.push(finish.pattern ?? Pattern.plain, finish.a ?? 0, finish.b ?? 0, finish.seed ?? 0);
    chunk.face.push(w, h);
  }
}
