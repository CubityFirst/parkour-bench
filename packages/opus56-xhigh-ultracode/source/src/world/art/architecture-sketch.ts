import * as THREE from 'three';
import {
  architectureMaterials,
  SHEET_METRES,
  type ArchitectureMaterials,
  type SignArea,
  type StripName,
  type TrimStrip,
} from './architecture-trim';
import { propMaterials } from './props-materials';
import type { ArtContext } from './types';

export type Vec = readonly [x: number, y: number, z: number];

/** What a face is made of: a strip of the trim sheet, or a whole material with UVs in metres. */
export type Skin = TrimStrip | THREE.Material;

export interface FaceOptions {
  /** Tint, multiplied with the skin. */
  color?: number;
  /** Tint at the upper edge, if it differs. */
  highColor?: number;
  /** Brightness at the lower / upper edge of the face: baked ambient occlusion. */
  low?: number;
  high?: number;
  /** Number of vertical repeats of a tiling strip; by default as many as fit. */
  rows?: number;
}

export interface BoxOptions extends FaceOptions {
  /** Faces to leave out, any of 'n s e w t b' (n = local -Z, e = local +X). */
  skip?: string;
  /** Different skin / tint for the upper face. */
  top?: Skin;
  topColor?: number;
}

interface FaceBuffer {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

const IDENTITY = new THREE.Matrix4();
/** Contact shadows keep the blue of the sky light. */
const SHADE = new THREE.Color(0x7f98bd);
const tint = new THREE.Color();
const highTint = new THREE.Color();

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a: Vec, b: Vec, t: number): Vec => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const lengthOf = (a: Vec): number => Math.hypot(a[0], a[1], a[2]);
const scaled = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
const unit = (a: Vec): Vec => scaled(a, 1 / (lengthOf(a) || 1));

const isStrip = (skin: Skin): skin is TrimStrip => 'module' in skin;

/**
 * Drawing board for one piece: everything is given in a local frame (metres, +X right, +Y up,
 * -Z forward, same yaw convention as the pieces) and collected per material. `at()` opens a nested
 * frame that draws onto the same board, e.g. one per wall. `commit()` hands the result to the batch.
 */
export class Sketch {
  readonly strips: Readonly<Record<StripName, TrimStrip>>;
  private readonly cos: number;
  private readonly sin: number;
  /** Shifts the grain of motif-free strips from face to face. */
  private grain = 0;

  private constructor(
    readonly context: ArtContext,
    private readonly art: ArchitectureMaterials,
    private readonly buffers: Map<THREE.Material, FaceBuffer>,
    readonly x: number,
    readonly y: number,
    readonly z: number,
    readonly yaw: number,
  ) {
    this.strips = art.strips;
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
  }

  static on(context: ArtContext, place: { x: number; y: number; z: number; yaw: number }): Sketch {
    return new Sketch(context, architectureMaterials(context.materials), new Map(), place.x, place.y, place.z, place.yaw);
  }

  /** Nested frame; `turn` in radians, positive = counter-clockwise seen from above. */
  at(x: number, y: number, z: number, turn = 0): Sketch {
    return new Sketch(
      this.context,
      this.art,
      this.buffers,
      this.x + x * this.cos + z * this.sin,
      this.y + y,
      this.z - x * this.sin + z * this.cos,
      this.yaw + turn,
    );
  }

  get signs(): readonly SignArea[] {
    return this.art.signs;
  }

  /** World position of a local point, for textures that continue from piece to piece. */
  world(x: number, z: number): { x: number; z: number } {
    return { x: this.x + x * this.cos + z * this.sin, z: this.z - x * this.sin + z * this.cos };
  }

  private buffer(material: THREE.Material): FaceBuffer {
    let b = this.buffers.get(material);
    if (!b) this.buffers.set(material, (b = { positions: [], normals: [], uvs: [], colors: [], indices: [] }));
    return b;
  }

  private vertex(b: FaceBuffer, p: Vec, n: Vec, u: number, v: number, red: number, green: number, blue: number): void {
    b.positions.push(this.x + p[0] * this.cos + p[2] * this.sin, this.y + p[1], this.z - p[0] * this.sin + p[2] * this.cos);
    b.normals.push(n[0] * this.cos + n[2] * this.sin, n[1], -n[0] * this.sin + n[2] * this.cos);
    b.uvs.push(u, v);
    b.colors.push(red, green, blue);
  }

  private quad(b: FaceBuffer): void {
    const base = b.positions.length / 3 - 4;
    b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /**
   * A flat face from corner `origin`, spanned by the full edges `u` (to the right, seen from the
   * front) and `v` (up). Its normal is u x v. Motifs of the strip are fitted so none is cut off.
   */
  face(skin: Skin, origin: Vec, u: Vec, v: Vec, options: FaceOptions = {}): this {
    const n = unit(cross(u, v));
    const width = lengthOf(u);
    const height = lengthOf(v);
    const low = options.low ?? 1;
    const high = options.high ?? 1;
    tint.set(options.color ?? 0xffffff).multiplyScalar(low);
    highTint.set(options.highColor ?? options.color ?? 0xffffff).multiplyScalar(high);

    let rows = 1;
    let u0 = 0;
    let u1 = width;
    let v0 = 0;
    let v1 = height;
    let buffer: FaceBuffer;
    if (isStrip(skin)) {
      buffer = this.buffer(skin.material);
      if (skin.module > 0) {
        const count = Math.max(1, Math.round(width / skin.module));
        u0 = (Math.floor(this.grain) * skin.module) / SHEET_METRES;
        u1 = u0 + (count * skin.module) / SHEET_METRES;
      } else {
        u0 = this.grain / SHEET_METRES;
        u1 = u0 + width / SHEET_METRES;
      }
      this.grain = (this.grain + 1.618) % 8;
      if (skin.tile) rows = options.rows ?? Math.max(1, Math.round(height / skin.height));
      v0 = skin.v0;
      v1 = skin.v1;
    } else {
      buffer = this.buffer(skin);
    }

    const corner = (s: number, t: number, uu: number, vv: number): void => {
      const mix = (from: number, to: number): number => from + (to - from) * t;
      const p = along(along(origin, u, s), v, t);
      this.vertex(buffer, p, n, uu, vv, mix(tint.r, highTint.r), mix(tint.g, highTint.g), mix(tint.b, highTint.b));
    };
    for (let row = 0; row < rows; row++) {
      const t0 = row / rows;
      const t1 = (row + 1) / rows;
      corner(0, t0, u0, v0);
      corner(1, t0, u1, v0);
      corner(1, t1, u1, v1);
      corner(0, t1, u0, v1);
      this.quad(buffer);
    }
    return this;
  }

  /** A face with explicit UVs in metres (facade grids, roof membrane). */
  mapped(material: THREE.Material, origin: Vec, u: Vec, v: Vec, uvMin: [number, number], uvMax: [number, number], options: FaceOptions = {}): this {
    const n = unit(cross(u, v));
    const buffer = this.buffer(material);
    const low = options.low ?? 1;
    const high = options.high ?? 1;
    tint.set(options.color ?? 0xffffff);
    const { r, g, b } = tint;
    const [p0, p1, p2, p3] = [origin, along(origin, u, 1), along(along(origin, u, 1), v, 1), along(origin, v, 1)];
    this.vertex(buffer, p0, n, uvMin[0], uvMin[1], r * low, g * low, b * low);
    this.vertex(buffer, p1, n, uvMax[0], uvMin[1], r * low, g * low, b * low);
    this.vertex(buffer, p2, n, uvMax[0], uvMax[1], r * high, g * high, b * high);
    this.vertex(buffer, p3, n, uvMin[0], uvMax[1], r * high, g * high, b * high);
    this.quad(buffer);
    return this;
  }

  /** Small convex polygon with a uniform tint, corners counter-clockwise seen from the front. */
  polygon(skin: TrimStrip, corners: readonly Vec[], color: number): this {
    const n = unit(cross(sub(corners[1], corners[0]), sub(corners[2], corners[0])));
    const buffer = this.buffer(skin.material);
    tint.set(color);
    const base = buffer.positions.length / 3;
    for (const p of corners) this.vertex(buffer, p, n, 0, (skin.v0 + skin.v1) / 2, tint.r, tint.g, tint.b);
    for (let i = 2; i < corners.length; i++) buffer.indices.push(base, base + i - 1, base + i);
    return this;
  }

  /** One of the sheet's pictures, filling the given face. */
  sign(area: SignArea, origin: Vec, u: Vec, v: Vec, color = 0xffffff): this {
    return this.mapped(this.strips.plain.material, origin, u, v, [area.u0, area.v0], [area.u1, area.v1], { color });
  }

  /** Upright box; (x, z) is the centre of its footprint, y its bottom. */
  box(skin: Skin, x: number, y: number, z: number, w: number, h: number, d: number, options: BoxOptions = {}): this {
    const { skip = '', top, topColor, ...side } = options;
    const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    const shade = { color: side.color, low: side.high, high: side.high };
    // Motifs would be squeezed on narrow flanks: those fall back to the plain strip.
    const fits = (length: number): Skin => (isStrip(skin) && skin.module > length * 2 ? this.strips.plain : skin);
    if (!skip.includes('s')) this.face(fits(w), [x0, y, z1], [w, 0, 0], [0, h, 0], side);
    if (!skip.includes('n')) this.face(fits(w), [x1, y, z0], [-w, 0, 0], [0, h, 0], side);
    if (!skip.includes('e')) this.face(fits(d), [x1, y, z1], [0, 0, -d], [0, h, 0], side);
    if (!skip.includes('w')) this.face(fits(d), [x0, y, z0], [0, 0, d], [0, h, 0], side);
    const cap = isStrip(skin) ? this.strips.plain : skin;
    if (!skip.includes('t')) this.face(top ?? cap, [x0, y + h, z1], [w, 0, 0], [0, 0, -d], { ...shade, color: topColor ?? side.color });
    if (!skip.includes('b')) this.face(cap, [x0, y, z0], [w, 0, 0], [0, 0, d], { ...shade, low: side.low, high: side.low });
    return this;
  }

  /** Straight bar of rectangular section between two points: struts, rails, truss members. */
  beam(skin: Skin, from: Vec, to: Vec, width: number, height: number, options: FaceOptions & { ends?: boolean } = {}): this {
    const axis = sub(to, from);
    const direction = unit(axis);
    const reference: Vec = Math.abs(direction[1]) > 0.98 ? [0, 0, -1] : [0, 1, 0];
    const side = scaled(unit(cross(direction, reference)), width);
    const up = scaled(unit(cross(side, direction)), height);
    // `corner(i, j)` = edge line at half extents; faces are listed so that u x v points outwards.
    const corner = (i: number, j: number): Vec => along(along(from, side, i / 2), up, j / 2);
    this.face(skin, corner(1, -1), axis, up, options);
    this.face(skin, along(corner(-1, -1), axis, 1), scaled(axis, -1), up, options);
    this.face(skin, corner(1, 1), axis, scaled(side, -1), options);
    this.face(skin, corner(-1, -1), axis, side, options);
    if (options.ends) {
      this.face(skin, corner(-1, -1), side, up, options);
      this.face(skin, along(corner(1, -1), axis, 1), scaled(side, -1), up, options);
    }
    return this;
  }

  /** Round pipe along a polyline, with mitred bends. */
  pipe(skin: Skin, points: readonly Vec[], radius: number, options: FaceOptions & { sides?: number } = {}): this {
    const sides = options.sides ?? 8;
    const buffer = this.buffer(isStrip(skin) ? skin.material : skin);
    const v = isStrip(skin) ? (skin.v0 + skin.v1) / 2 : 0;
    tint.set(options.color ?? 0xffffff);
    const { r, g, b } = tint;
    const first = unit(sub(points[1], points[0]));
    let side = unit(cross(first, Math.abs(first[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
    const base = buffer.positions.length / 3;
    points.forEach((point, i) => {
      const before = i > 0 ? unit(sub(point, points[i - 1])) : first;
      const after = i < points.length - 1 ? unit(sub(points[i + 1], point)) : before;
      const tangent = unit([before[0] + after[0], before[1] + after[1], before[2] + after[2]]);
      const up = unit(cross(side, tangent));
      side = unit(cross(tangent, up));
      // Widen the ring in the bend so the pipe keeps its thickness.
      const mitre = 1 / Math.max(0.5, before[0] * tangent[0] + before[1] * tangent[1] + before[2] * tangent[2]);
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const n = along(scaled(side, Math.cos(angle)), up, Math.sin(angle));
        this.vertex(buffer, along(point, n, radius * mitre), n, k / sides, v, r, g, b);
      }
    });
    const ring = sides + 1;
    for (let i = 0; i < points.length - 1; i++) {
      for (let k = 0; k < sides; k++) {
        const a = base + i * ring + k;
        buffer.indices.push(a, a + ring, a + ring + 1, a, a + ring + 1, a + 1);
      }
    }
    return this;
  }

  /**
   * Contact shadow: dark along the edge `u` at `origin`, gone at the far side `v`. The far side can
   * be shorter (positive inset) or longer (negative) at its start and end, to mitre corners.
   */
  contact(origin: Vec, u: Vec, v: Vec, strength: number, insetStart = 0, insetEnd = insetStart): this {
    const buffer = this.buffer(propMaterials(this.context.materials).contact);
    const n = unit(cross(u, v));
    const direction = unit(u);
    // Two bands approximate a smooth falloff.
    const bands: [number, number][] = [[0, 1], [0.32, 0.42], [1, 0]];
    const point = (t: number, end: 0 | 1): Vec => along(along(along(origin, u, end), v, t), direction, (end ? -insetEnd : insetStart) * t);
    const mix = (channel: number, amount: number): number => 1 + (channel - 1) * amount * strength;
    for (let i = 0; i < 2; i++) {
      const [t0, s0] = bands[i];
      const [t1, s1] = bands[i + 1];
      for (const [t, end, s] of [[t0, 0, s0], [t0, 1, s0], [t1, 1, s1], [t1, 0, s1]] as const) {
        this.vertex(buffer, point(t, end), n, 0, 0, mix(SHADE.r, s), mix(SHADE.g, s), mix(SHADE.b, s));
      }
      this.quad(buffer);
    }
    return this;
  }

  /** Occlusion on a wall (normal +Z) directly under something that projects from it. */
  shadeBelow(x0: number, x1: number, y: number, z: number, reach: number, strength: number): this {
    return this.contact([x1, y, z], [x0 - x1, 0, 0], [0, -reach, 0], strength);
  }

  /** Contact shadow on the ground around a rectangular foot centred on (x, z). */
  contactRing(x: number, y: number, z: number, w: number, d: number, reach: number, strength: number, skip = ''): this {
    const [hw, hd] = [w / 2, d / 2];
    if (!skip.includes('s')) this.contact([x + hw, y, z + hd], [-w, 0, 0], [0, 0, reach], strength, -reach);
    if (!skip.includes('n')) this.contact([x - hw, y, z - hd], [w, 0, 0], [0, 0, -reach], strength, -reach);
    if (!skip.includes('e')) this.contact([x + hw, y, z - hd], [0, 0, d], [reach, 0, 0], strength, -reach);
    if (!skip.includes('w')) this.contact([x - hw, y, z + hd], [0, 0, -d], [-reach, 0, 0], strength, -reach);
    return this;
  }

  /** Hands everything drawn so far to the merged geometry of the course section. */
  commit(): void {
    for (const [material, b] of this.buffers) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
      geometry.setIndex(b.indices);
      this.context.batch.add(material, geometry, IDENTITY);
      geometry.dispose();
    }
    this.buffers.clear();
  }
}
