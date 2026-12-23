/**
 * Geometry writing for the course renderer.
 *
 * The course is a few thousand small shapes (boxes, plates, rings, tubes). Making a three.js
 * geometry for each and merging them afterwards would spend most of the construction time on
 * allocation, so shapes are written straight into the growing vertex and index lists of the mesh
 * they will end up in: one `MeshWriter` per material, shadow role and chunk.
 *
 * Shapes that lie on a surface (paint, route marks, fan wells) are written through a `Frame`: a
 * rectangle in space with its own two axes, so the same code paints a deck, any wall face and the
 * top of a duct.
 */
import * as THREE from 'three';
import type { AABB } from '../core/math';

/** Faces of an axis-aligned box as bit flags, named by the way they look (north is -Z, east is +X). */
export const FACE = {
  east: 1,
  west: 2,
  top: 4,
  bottom: 8,
  south: 16,
  north: 32,
  all: 63,
} as const;

export type BoxSide = 'east' | 'west' | 'top' | 'bottom' | 'south' | 'north';

/**
 * A rectangle in space. `u` and `v` are unit vectors spanning it and `n` = u x v looks out of the
 * surface; positions on it are measured from its centre.
 */
export interface Frame {
  ox: number;
  oy: number;
  oz: number;
  ux: number;
  uy: number;
  uz: number;
  vx: number;
  vy: number;
  vz: number;
  nx: number;
  ny: number;
  nz: number;
  /** Full size along `u`. */
  width: number;
  /** Full size along `v`. */
  height: number;
}

/**
 * The frame of one face of a box. On wall faces `v` is up and `u` runs to the right for someone
 * facing the wall from outside; on the top `u` is east and `v` north; on the underside `u` is east
 * and `v` south.
 */
export function faceFrame(box: AABB, side: BoxSide): Frame {
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  const sx = box.maxX - box.minX;
  const sy = box.maxY - box.minY;
  const sz = box.maxZ - box.minZ;
  switch (side) {
    case 'east':
      return { ox: box.maxX, oy: cy, oz: cz, ux: 0, uy: 0, uz: -1, vx: 0, vy: 1, vz: 0, nx: 1, ny: 0, nz: 0, width: sz, height: sy };
    case 'west':
      return { ox: box.minX, oy: cy, oz: cz, ux: 0, uy: 0, uz: 1, vx: 0, vy: 1, vz: 0, nx: -1, ny: 0, nz: 0, width: sz, height: sy };
    case 'south':
      return { ox: cx, oy: cy, oz: box.maxZ, ux: 1, uy: 0, uz: 0, vx: 0, vy: 1, vz: 0, nx: 0, ny: 0, nz: 1, width: sx, height: sy };
    case 'north':
      return { ox: cx, oy: cy, oz: box.minZ, ux: -1, uy: 0, uz: 0, vx: 0, vy: 1, vz: 0, nx: 0, ny: 0, nz: -1, width: sx, height: sy };
    case 'top':
      return { ox: cx, oy: box.maxY, oz: cz, ux: 1, uy: 0, uz: 0, vx: 0, vy: 0, vz: -1, nx: 0, ny: 1, nz: 0, width: sx, height: sz };
    case 'bottom':
      return { ox: cx, oy: box.minY, oz: cz, ux: 1, uy: 0, uz: 0, vx: 0, vy: 0, vz: 1, nx: 0, ny: -1, nz: 0, width: sx, height: sz };
  }
}

/**
 * A frame lying flat and facing up, turned so that `v` points along the heading `yaw` (yaw 0 is
 * north, positive turns left) and `u` to its right. `width` and `height` are given in that turned
 * system.
 */
export function deckFrame(x: number, y: number, z: number, yaw: number, width: number, height: number): Frame {
  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  // right = forward x up
  return { ox: x, oy: y, oz: z, ux: -forwardZ, uy: 0, uz: forwardX, vx: forwardX, vy: 0, vz: forwardZ, nx: 0, ny: 1, nz: 0, width, height };
}

/** Axes of a tube: `a` runs along it, `e1` and `e2` span its cross-section with e1 x e2 = a. */
export interface TubeAxes {
  ax: number;
  ay: number;
  az: number;
  e1x: number;
  e1y: number;
  e1z: number;
  e2x: number;
  e2y: number;
  e2z: number;
}

/**
 * Tube axes along a world axis. On a horizontal tube `e1` is up, so the angle 0 is its top and
 * the angle pi its underside; on an upright one `e1` is south.
 */
export const TUBE_AXES: Readonly<Record<'x' | 'y' | 'z', TubeAxes>> = {
  x: { ax: 1, ay: 0, az: 0, e1x: 0, e1y: 1, e1z: 0, e2x: 0, e2y: 0, e2z: 1 },
  y: { ax: 0, ay: 1, az: 0, e1x: 0, e1y: 0, e1z: 1, e2x: 1, e2y: 0, e2z: 0 },
  z: { ax: 0, ay: 0, az: 1, e1x: 0, e1y: 1, e1z: 0, e2x: -1, e2y: 0, e2z: 0 },
};

/** Smallest box around everything written while it is attached to a writer (the contract check). */
export class BoundsProbe {
  minX = Infinity;
  minY = Infinity;
  minZ = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;
  maxZ = -Infinity;
  /** While true, what is written is not measured: the extras the course contract lets stick out. */
  paused = false;

  get isEmpty(): boolean {
    return this.minX > this.maxX;
  }

  reset(): void {
    this.minX = this.minY = this.minZ = Infinity;
    this.maxX = this.maxY = this.maxZ = -Infinity;
    this.paused = false;
  }

  point(x: number, y: number, z: number): void {
    if (this.paused) return;
    if (x < this.minX) this.minX = x;
    if (y < this.minY) this.minY = y;
    if (z < this.minZ) this.minZ = z;
    if (x > this.maxX) this.maxX = x;
    if (y > this.maxY) this.maxY = y;
    if (z > this.maxZ) this.maxZ = z;
  }

  box(box: AABB): void {
    this.point(box.minX, box.minY, box.minZ);
    this.point(box.maxX, box.maxY, box.maxZ);
  }
}

/** Number of sides that makes a circle of this radius look round from as close as the player gets. */
function roundSegments(radius: number): number {
  if (radius < 0.2) return 16;
  if (radius < 0.6) return 28;
  if (radius < 2.4) return 48;
  return 64;
}

/**
 * Lettering can be read from this many times its own height away: there it stands two pixels
 * tall on a screen of 1080 lines, and beyond it is a smudge not worth a draw call. Lettering that
 * lies flat on a deck is seen at a glancing angle from wherever a player can stand and is lost
 * far sooner: at 80 times its height it is two pixels tall even from a roof 20 m above it.
 */
const READING_DISTANCE = 400;
const READING_DISTANCE_FLAT = 80;

/** Growing lists of vertices and triangles for one mesh. */
export class MeshWriter {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  /** Filled only by `letteringRect`; a writer is used either with texture coordinates or without. */
  private readonly uvs: number[] = [];
  private readonly indices: number[] = [];
  private vertexCount = 0;
  /** The greatest distance in metres from which any lettering written here can be read. */
  private farthestReading = 0;

  constructor(private readonly probe: BoundsProbe | null = null) {}

  get triangleCount(): number {
    return this.indices.length / 3;
  }

  get indexCount(): number {
    return this.indices.length;
  }

  /** From how far the lettering in this writer can be read, in metres; 0 without lettering. */
  get readingDistance(): number {
    return this.farthestReading;
  }

  private vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.probe?.point(x, y, z);
    return this.vertexCount++;
  }

  /** Two triangles over four vertices given counter-clockwise as seen from outside. */
  private face(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  /** A flat quad; corners counter-clockwise as seen from the side its normal points to. */
  quad(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    nx: number, ny: number, nz: number,
  ): void {
    const a = this.vertex(ax, ay, az, nx, ny, nz);
    this.vertex(bx, by, bz, nx, ny, nz);
    this.vertex(cx, cy, cz, nx, ny, nz);
    this.vertex(dx, dy, dz, nx, ny, nz);
    this.face(a, a + 1, a + 2, a + 3);
  }

  /** An axis-aligned box, or only the faces named in `faces` (FACE flags). */
  box(b: AABB, faces: number = FACE.all): void {
    const { minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 } = b;
    if (faces & FACE.east) this.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0);
    if (faces & FACE.west) this.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0);
    if (faces & FACE.top) this.quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0);
    if (faces & FACE.bottom) this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0);
    if (faces & FACE.south) this.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1);
    if (faces & FACE.north) this.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1);
  }

  /** A rectangle on a frame, from (a0, b0) to (a1, b1) along its axes, `lift` metres off it. */
  rect(f: Frame, a0: number, b0: number, a1: number, b1: number, lift = 0): void {
    const x = f.ox + f.nx * lift;
    const y = f.oy + f.ny * lift;
    const z = f.oz + f.nz * lift;
    this.quad(
      x + f.ux * a0 + f.vx * b0, y + f.uy * a0 + f.vy * b0, z + f.uz * a0 + f.vz * b0,
      x + f.ux * a1 + f.vx * b0, y + f.uy * a1 + f.vy * b0, z + f.uz * a1 + f.vz * b0,
      x + f.ux * a1 + f.vx * b1, y + f.uy * a1 + f.vy * b1, z + f.uz * a1 + f.vz * b1,
      x + f.ux * a0 + f.vx * b1, y + f.uy * a0 + f.vy * b1, z + f.uz * a0 + f.vz * b1,
      f.nx, f.ny, f.nz,
    );
  }

  /**
   * The same rectangle with texture coordinates 0..1 across it, for lettering. `u` of the frame
   * is the reading direction.
   */
  letteringRect(f: Frame, a0: number, b0: number, a1: number, b1: number, lift = 0): void {
    this.rect(f, a0, b0, a1, b1, lift);
    this.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    const perHeight = Math.abs(f.ny) > 0.5 ? READING_DISTANCE_FLAT : READING_DISTANCE;
    this.farthestReading = Math.max(this.farthestReading, Math.abs(b1 - b0) * perHeight);
  }

  /**
   * A plate lying on a frame: its face `proud` metres off the surface and the four thin edges
   * down to it, but no back, because paint must not have faces inside the solid it lies on.
   *
   * The edges go to `edges`, a writer of the same colour WITHOUT the depth offset of paint. That
   * offset grows with the slope of a face and has no limit on one seen edge-on, which the edges
   * of a plate are whenever the plate itself is looked at squarely: drawn as paint they show
   * through whatever stands close in front of them (a wall with a board on both faces).
   */
  plate(f: Frame, a0: number, b0: number, a1: number, b1: number, proud: number, edges: MeshWriter): void {
    this.rect(f, a0, b0, a1, b1, proud);
    edges.plateEdge(f, a0, b0, a1, b0, proud, -f.vx, -f.vy, -f.vz);
    edges.plateEdge(f, a1, b0, a1, b1, proud, f.ux, f.uy, f.uz);
    edges.plateEdge(f, a1, b1, a0, b1, proud, f.vx, f.vy, f.vz);
    edges.plateEdge(f, a0, b1, a0, b0, proud, -f.ux, -f.uy, -f.uz);
  }

  /** One edge of a plate: from its foot line (p -> q on the surface) out to `proud`. */
  private plateEdge(f: Frame, pa: number, pb: number, qa: number, qb: number, proud: number, nx: number, ny: number, nz: number): void {
    const px = f.ox + f.ux * pa + f.vx * pb;
    const py = f.oy + f.uy * pa + f.vy * pb;
    const pz = f.oz + f.uz * pa + f.vz * pb;
    const qx = f.ox + f.ux * qa + f.vx * qb;
    const qy = f.oy + f.uy * qa + f.vy * qb;
    const qz = f.oz + f.uz * qa + f.vz * qb;
    const lx = f.nx * proud;
    const ly = f.ny * proud;
    const lz = f.nz * proud;
    this.quad(px, py, pz, qx, qy, qz, qx + lx, qy + ly, qz + lz, px + lx, py + ly, pz + lz, nx, ny, nz);
  }

  /** A flat ring on a frame, centred at (ca, cb). With `inner` 0 it is a disc. */
  ring(f: Frame, ca: number, cb: number, inner: number, outer: number, lift = 0, segments = roundSegments(outer)): void {
    const x = f.ox + f.nx * lift + f.ux * ca + f.vx * cb;
    const y = f.oy + f.ny * lift + f.uy * ca + f.vy * cb;
    const z = f.oz + f.nz * lift + f.uz * ca + f.vz * cb;
    if (inner <= 0) {
      const centre = this.vertex(x, y, z, f.nx, f.ny, f.nz);
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const a = Math.cos(angle) * outer;
        const b = Math.sin(angle) * outer;
        this.vertex(x + f.ux * a + f.vx * b, y + f.uy * a + f.vy * b, z + f.uz * a + f.vz * b, f.nx, f.ny, f.nz);
        if (i > 0) this.indices.push(centre, centre + i, centre + i + 1);
      }
      return;
    }
    const first = this.vertexCount;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (const radius of [inner, outer]) {
        const a = c * radius;
        const b = s * radius;
        this.vertex(x + f.ux * a + f.vx * b, y + f.uy * a + f.vy * b, z + f.uz * a + f.vz * b, f.nx, f.ny, f.nz);
      }
      if (i > 0) {
        const k = first + i * 2;
        this.face(k - 2, k - 1, k + 1, k);
      }
    }
  }

  /**
   * Part of the wall of a tube with an elliptical cross-section: along its axis from `t0` to `t1`
   * (measured from the centre), around it from the angle `from` to `to`, with half-widths `r1`
   * along e1 and `r2` along e2. Smooth normals. A whole turn makes a pipe; a narrow range makes a
   * mark that follows the pipe's curve.
   */
  tube(
    axes: TubeAxes,
    cx: number, cy: number, cz: number,
    t0: number, t1: number,
    r1: number, r2: number,
    from = 0, to = Math.PI * 2,
    segments = roundSegments(Math.max(r1, r2)),
  ): void {
    const first = this.vertexCount;
    for (let i = 0; i <= segments; i++) {
      const angle = from + ((to - from) * i) / segments;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      // The normal of an ellipse is its gradient: each axis divided by its own radius.
      let nx = (axes.e1x * c) / r1 + (axes.e2x * s) / r2;
      let ny = (axes.e1y * c) / r1 + (axes.e2y * s) / r2;
      let nz = (axes.e1z * c) / r1 + (axes.e2z * s) / r2;
      const length = Math.hypot(nx, ny, nz);
      nx /= length;
      ny /= length;
      nz /= length;
      const px = cx + axes.e1x * c * r1 + axes.e2x * s * r2;
      const py = cy + axes.e1y * c * r1 + axes.e2y * s * r2;
      const pz = cz + axes.e1z * c * r1 + axes.e2z * s * r2;
      this.vertex(px + axes.ax * t0, py + axes.ay * t0, pz + axes.az * t0, nx, ny, nz);
      this.vertex(px + axes.ax * t1, py + axes.ay * t1, pz + axes.az * t1, nx, ny, nz);
      if (i > 0) {
        const k = first + i * 2;
        this.face(k - 2, k, k + 1, k - 1);
      }
    }
  }

  /** A flat elliptical end of a tube at `t` along its axis, looking along the axis (`sign` 1) or against it (-1). */
  tubeCap(axes: TubeAxes, cx: number, cy: number, cz: number, t: number, r1: number, r2: number, sign: 1 | -1, segments = roundSegments(Math.max(r1, r2))): void {
    const x = cx + axes.ax * t;
    const y = cy + axes.ay * t;
    const z = cz + axes.az * t;
    const nx = axes.ax * sign;
    const ny = axes.ay * sign;
    const nz = axes.az * sign;
    const centre = this.vertex(x, y, z, nx, ny, nz);
    for (let i = 0; i <= segments; i++) {
      // Counter-clockwise about the axis when it is the outward normal, clockwise otherwise.
      const angle = (sign * i * Math.PI * 2) / segments;
      const c = Math.cos(angle) * r1;
      const s = Math.sin(angle) * r2;
      this.vertex(x + axes.e1x * c + axes.e2x * s, y + axes.e1y * c + axes.e2y * s, z + axes.e1z * c + axes.e2z * s, nx, ny, nz);
      if (i > 0) this.indices.push(centre, centre + i, centre + i + 1);
    }
  }

  /** A straight bar of square section between two points (cables and stays). */
  strut(ax: number, ay: number, az: number, bx: number, by: number, bz: number, thickness: number): void {
    let dx = bx - ax;
    let dy = by - ay;
    let dz = bz - az;
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-4) return;
    dx /= length;
    dy /= length;
    dz /= length;
    // First side axis `s`: level and across the bar (east for a bar that stands upright).
    const level = Math.hypot(dx, dz);
    const sx = level > 0.01 ? -dz / level : 1;
    const sy = 0;
    const sz = level > 0.01 ? dx / level : 0;
    // Second side axis `t` = d x s.
    const tx = dy * sz - dz * sy;
    const ty = dz * sx - dx * sz;
    const tz = dx * sy - dy * sx;
    const h = thickness / 2;
    // Four sides, looking along +s, +t, -s and -t in turn; each is given with the direction d x n
    // that runs across it.
    const sides: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
      [sx, sy, sz, tx, ty, tz],
      [tx, ty, tz, -sx, -sy, -sz],
      [-sx, -sy, -sz, -tx, -ty, -tz],
      [-tx, -ty, -tz, sx, sy, sz],
    ];
    for (const [nx, ny, nz, wx, wy, wz] of sides) {
      const ox = nx * h;
      const oy = ny * h;
      const oz = nz * h;
      const px = wx * h;
      const py = wy * h;
      const pz = wz * h;
      this.quad(
        ax + ox - px, ay + oy - py, az + oz - pz,
        ax + ox + px, ay + oy + py, az + oz + pz,
        bx + ox + px, by + oy + py, bz + oz + pz,
        bx + ox - px, by + oy - py, bz + oz - pz,
        nx, ny, nz,
      );
    }
  }

  /** Adds everything another writer holds (chunks too light for a draw call of their own are joined). */
  append(other: MeshWriter): void {
    const offset = this.vertexCount;
    for (const value of other.positions) this.positions.push(value);
    for (const value of other.normals) this.normals.push(value);
    for (const value of other.uvs) this.uvs.push(value);
    for (const index of other.indices) this.indices.push(index + offset);
    this.vertexCount += other.vertexCount;
    this.farthestReading = Math.max(this.farthestReading, other.farthestReading);
  }

  /** The finished geometry. The caller owns it and disposes it. */
  toGeometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.normals), 3));
    if (this.uvs.length === this.vertexCount * 2 && this.vertexCount > 0) {
      geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uvs), 2));
    }
    const Index = this.vertexCount > 65535 ? Uint32Array : Uint16Array;
    geometry.setIndex(new THREE.BufferAttribute(new Index(this.indices), 1));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return geometry;
  }
}
