/**
 * LevelBuilder - a small turtle-style DSL for laying out the rooftop course.
 *
 * The course is a chain of roofs. The builder keeps a *cursor* (the centre of the front edge of the last
 * roof, a height and a heading in 90 degree steps). Calls like `gap(5)` and `roof({...})` advance it, so
 * the level reads like a route description instead of a list of coordinates.
 *
 * Conventions
 *  - Headings: 0 = north (-Z), 1 = east (+X), 2 = south (+Z), 3 = west (-X). "Right" is clockwise seen from above.
 *  - Roof-local coordinates: `u` runs along the heading from the back edge, `v` runs to the right of the
 *    direction of travel from the centre line. Heights are relative to the roof top.
 *  - Every collidable box is created together with its visual (`addBox`), so there are no invisible walls.
 *    Purely decorative geometry uses `addVisual` / props without a solid.
 */
import {
  Face,
  SurfaceFlag,
  type AABB,
  type CheckpointDef,
  type CylinderVisual,
  type FinishDef,
  type HintDef,
  type LevelData,
  type MaterialId,
  type PropInstance,
  type PropKind,
  type RouteAction,
  type RouteWaypoint,
  type SolidBox,
  type SpawnPoint,
  type VisualBox,
} from '../types';
import { MANTLE } from '../config';
import { createRng } from '../utils/math';

export type Heading = 0 | 1 | 2 | 3;

/** Solid scenery taller than this cannot be mantled (it would only be a way to skip part of the course). */
const MAX_CLIMBABLE_PROP = MANTLE.MAX_HEIGHT + 0.2;

const FWD: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const RGT: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
/** Yaw that looks along each heading (yaw 0 = -Z, positive turns left). */
export const HEADING_YAW: readonly number[] = [0, -Math.PI / 2, Math.PI, Math.PI / 2];

/** Yaw of a prop whose local +Z (front) should point along world direction (dx, dz). */
export const faceYaw = (dx: number, dz: number): number => Math.atan2(dx, dz);

export interface BoxStyle {
  top: MaterialId;
  side: MaterialId;
  bottom?: MaterialId;
  group?: string;
  tile?: number;
  cast?: boolean;
  receive?: boolean;
  /** Bitmask of Face.* that are never visible. */
  skip?: number;
}

/** A roof (or bridge deck) in its own frame. */
export class Roof {
  readonly fx: number;
  readonly fz: number;
  readonly rx: number;
  readonly rz: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;

  constructor(
    readonly name: string,
    readonly section: number,
    readonly h: Heading,
    /** Back edge centre. */
    readonly bx: number,
    readonly bz: number,
    readonly len: number,
    readonly width: number,
    readonly top: number,
    readonly kind: 'building' | 'bridge',
  ) {
    this.fx = FWD[h][0];
    this.fz = FWD[h][1];
    this.rx = RGT[h][0];
    this.rz = RGT[h][1];
    const xa = this.x(0, -width / 2);
    const xb = this.x(len, width / 2);
    const za = this.z(0, -width / 2);
    const zb = this.z(len, width / 2);
    this.minX = Math.min(xa, xb);
    this.maxX = Math.max(xa, xb);
    this.minZ = Math.min(za, zb);
    this.maxZ = Math.max(za, zb);
  }

  x(u: number, v = 0): number {
    return this.bx + this.fx * u + this.rx * v;
  }
  z(u: number, v = 0): number {
    return this.bz + this.fz * u + this.rz * v;
  }

  /** World AABB of a local box; y0 / y1 are relative to the roof top. */
  box(u0: number, u1: number, v0: number, v1: number, y0: number, y1: number): AABB {
    const xa = this.x(u0, v0);
    const xb = this.x(u1, v1);
    const za = this.z(u0, v0);
    const zb = this.z(u1, v1);
    return { minX: Math.min(xa, xb), maxX: Math.max(xa, xb), minY: this.top + y0, maxY: this.top + y1, minZ: Math.min(za, zb), maxZ: Math.max(za, zb) };
  }

  /** Yaw that looks along the roof's heading. */
  get yaw(): number {
    return HEADING_YAW[this.h];
  }
}

export interface RoofOpts {
  len: number;
  width: number;
  /** Height change relative to the previous roof. */
  dy?: number;
  /** Lateral shift of the roof relative to the cursor (+ = right). */
  lat?: number;
  /** Corner roof: leave through the given side edge at distance `at` from the back edge. */
  exit?: { side: 'left' | 'right'; at: number };
  /** Glass curtain wall instead of the white facade. */
  glass?: boolean;
  name?: string;
}

export interface GapRecord {
  from: string;
  to: string;
  section: number;
  gap: number;
  dy: number;
}

export interface ScatterKind {
  kind: PropKind;
  w: number;
  h: number;
  d: number;
  solid?: boolean;
  red?: boolean;
}

/** Extra information about how the level was built (used by describeLevel / validateLevel). */
export interface LevelInfo {
  roofs: Roof[];
  gaps: GapRecord[];
  sectionNames: string[];
}

export class LevelBuilder {
  readonly solids: SolidBox[] = [];
  readonly boxes: VisualBox[] = [];
  readonly cylinders: CylinderVisual[] = [];
  readonly props: PropInstance[] = [];
  readonly hints: HintDef[] = [];
  readonly route: RouteWaypoint[] = [];
  readonly checkpoints: CheckpointDef[] = [];
  readonly roofs: Roof[] = [];
  readonly gaps: GapRecord[] = [];
  readonly sectionNames: string[] = [];
  readonly exclusion: AABB[] = [];
  startSpawn: SpawnPoint | null = null;
  finishDef: FinishDef | null = null;

  /** Cursor: front-edge centre of the last roof. */
  cur = { x: 0, z: 0, y: 0, h: 0 as Heading };
  section = 1;
  private nextId = 1;
  private lastRoof: Roof | null = null;
  private pendingGap = 0;
  private roofCount = 0;
  private readonly rng = createRng(0x600d1e57);
  /** Decoration footprints per roof (to keep scattered props from overlapping). */
  private readonly placed = new Map<string, AABB[]>();

  /* ------------------------------ low level ------------------------------ */

  get group(): string {
    return 's' + this.section;
  }

  /** A solid box with a matching visual. */
  addBox(a: AABB, s: BoxStyle, flags = 0): SolidBox {
    const solid: SolidBox = { id: this.nextId++, flags, minX: a.minX, minY: a.minY, minZ: a.minZ, maxX: a.maxX, maxY: a.maxY, maxZ: a.maxZ };
    this.solids.push(solid);
    this.addVisual(a, s);
    return solid;
  }

  /** Decorative box without collision. */
  addVisual(a: AABB, s: BoxStyle): void {
    const v: VisualBox = {
      minX: a.minX,
      minY: a.minY,
      minZ: a.minZ,
      maxX: a.maxX,
      maxY: a.maxY,
      maxZ: a.maxZ,
      top: s.top,
      side: s.side,
      group: s.group ?? this.group,
      castShadow: s.cast ?? true,
      receiveShadow: s.receive ?? true,
    };
    if (s.bottom) v.bottom = s.bottom;
    if (s.tile) v.tile = s.tile;
    if (s.skip) v.skipFaces = s.skip;
    this.boxes.push(v);
  }

  addCylinder(c: Omit<CylinderVisual, 'group'> & { group?: string }): void {
    this.cylinders.push({ ...c, group: c.group ?? this.group });
  }

  /**
   * A prop standing on `baseY` at (cx, cz). `solid` adds a collision box equal to the (axis aligned) footprint.
   * Props rotated by non multiples of 90 degrees must not be solid.
   */
  addProp(kind: PropKind, cx: number, baseY: number, cz: number, w: number, h: number, d: number, rotY: number, o: { red?: boolean; variant?: number; solid?: boolean; flags?: number } = {}): PropInstance {
    const p: PropInstance = { kind, x: cx, y: baseY, z: cz, w, h, d, rotY, red: o.red, variant: o.variant };
    this.props.push(p);
    if (o.solid) {
      const quarter = Math.abs(Math.round(rotY / (Math.PI / 2))) % 2 === 1;
      const hw = (quarter ? d : w) / 2;
      const hd = (quarter ? w : d) / 2;
      // Huts, stacks and cranes above mantle reach are cover, not climbing aids: a jump + mantle onto a 3 m hut
      // would let a runner skip a roof of the course.
      const flags = o.flags ?? (h > MAX_CLIMBABLE_PROP ? SurfaceFlag.NO_GRAB : 0);
      const solid: SolidBox = { id: this.nextId++, flags, minX: cx - hw, maxX: cx + hw, minY: baseY, maxY: baseY + h, minZ: cz - hd, maxZ: cz + hd };
      this.solids.push(solid);
    }
    return p;
  }

  /* ------------------------------ turtle ------------------------------ */

  begin(x: number, z: number, y: number, heading: Heading): void {
    this.cur = { x, z, y, h: heading };
  }

  beginSection(n: number, name: string): void {
    this.section = n;
    this.sectionNames[n] = name;
  }

  gap(g: number): void {
    const f = FWD[this.cur.h];
    this.cur.x += f[0] * g;
    this.cur.z += f[1] * g;
    this.pendingGap += g;
  }

  turn(side: 'left' | 'right'): void {
    this.cur.h = (((this.cur.h + (side === 'right' ? 1 : 3)) % 4) as Heading);
  }

  /** A rooftop: a solid building from the ground to its roof. */
  roof(o: RoofOpts): Roof {
    const c = this.cur;
    const r0 = RGT[c.h];
    const top = c.y + (o.dy ?? 0);
    const lat = o.lat ?? 0;
    const bx = c.x + r0[0] * lat;
    const bz = c.z + r0[1] * lat;
    const name = o.name ?? `s${this.section}r${++this.roofCount}`;
    const r = new Roof(name, this.section, c.h, bx, bz, o.len, o.width, top, 'building');
    this.registerRoof(r, c.y);

    const body = r.box(0, o.len, -o.width / 2, o.width / 2, -top, 0);
    this.addBox(body, { top: 'roof', side: o.glass ? 'glass' : 'facade', skip: Face.NY });
    this.exclusion.push({ minX: r.minX - 1, maxX: r.maxX + 1, minZ: r.minZ - 1, maxZ: r.maxZ + 1, minY: 0, maxY: top });
    this.advance(r, o.exit);
    return r;
  }

  /** A narrow bridge deck (thin slab with red side beams) - the cursor continues from its front edge. */
  bridge(o: { len: number; width: number; dy?: number; name?: string }): Roof {
    const c = this.cur;
    const top = c.y + (o.dy ?? 0);
    const name = o.name ?? `s${this.section}bridge`;
    const r = new Roof(name, this.section, c.h, c.x, c.z, o.len, o.width, top, 'bridge');
    this.registerRoof(r, c.y);
    const thick = 0.55;
    this.addBox(r.box(0, o.len, -o.width / 2, o.width / 2, -thick, 0), { top: 'concrete', side: 'metal', skip: 0 });
    // Red side beams (decorative, flush with the deck sides) + a red guide strip along the deck.
    for (const s of [-1, 1]) {
      const v0 = s < 0 ? -o.width / 2 - 0.12 : o.width / 2;
      this.addVisual(r.box(0, o.len, v0, v0 + 0.12, -1.25, -0.1), { top: 'red', side: 'red' });
    }
    // Red support beams under the deck every 5 m.
    for (let u = 1.5; u < o.len; u += 5) {
      this.addVisual(r.box(u, u + 0.35, -o.width / 2 - 0.12, o.width / 2 + 0.12, -1.6, -thick), { top: 'red', side: 'red' });
    }
    this.advance(r, undefined);
    return r;
  }

  private registerRoof(r: Roof, prevTop: number): void {
    if (this.lastRoof) {
      this.gaps.push({ from: this.lastRoof.name, to: r.name, section: this.section, gap: this.pendingGap, dy: r.top - prevTop });
    }
    this.pendingGap = 0;
    this.roofs.push(r);
    this.lastRoof = r;
  }

  private advance(r: Roof, exit?: RoofOpts['exit']): void {
    if (exit) {
      const s = exit.side === 'right' ? 1 : -1;
      this.cur = { x: r.x(exit.at, s * r.width / 2), z: r.z(exit.at, s * r.width / 2), y: r.top, h: (((r.h + (s === 1 ? 1 : 3)) % 4) as Heading) };
    } else {
      this.cur = { x: r.x(r.len, 0), z: r.z(r.len, 0), y: r.top, h: r.h };
    }
  }

  /* ------------------------------ roof details ------------------------------ */

  /**
   * Low parapet curbs along roof edges. `h` <= 0.3 is stepped over, taller walls are vaultable (up to 1.4).
   * `skip` lists [u0, u1] ranges (along the edge) that stay open.
   */
  parapet(r: Roof, sides: ('back' | 'front' | 'left' | 'right')[], o: { h?: number; t?: number; skip?: [number, number][] } = {}): void {
    const h = o.h ?? 0.28;
    const t = o.t ?? 0.3;
    const style: BoxStyle = { top: 'white', side: 'concrete', skip: Face.NY };
    const hw = r.width / 2;
    for (const side of sides) {
      let ranges: [number, number][] = [[0, side === 'back' || side === 'front' ? r.width : r.len]];
      for (const [s0, s1] of o.skip ?? []) {
        const next: [number, number][] = [];
        for (const [a, b] of ranges) {
          if (s1 <= a || s0 >= b) next.push([a, b]);
          else {
            if (s0 > a) next.push([a, s0]);
            if (s1 < b) next.push([s1, b]);
          }
        }
        ranges = next;
      }
      for (const [a, b] of ranges) {
        if (b - a < 0.2) continue;
        let box: AABB;
        if (side === 'back') box = r.box(0, t, -hw + a, -hw + b, 0, h);
        else if (side === 'front') box = r.box(r.len - t, r.len, -hw + a, -hw + b, 0, h);
        else if (side === 'left') box = r.box(a, b, -hw, -hw + t, 0, h);
        else box = r.box(a, b, hw - t, hw, 0, h);
        this.addBox(box, style);
      }
    }
  }

  /** Red paint strip on the roof surface at an edge (take-off marker). Visual only (3 cm). */
  edgeCap(r: Roof, side: 'front' | 'back' | 'left' | 'right', o: { from?: number; to?: number; w?: number } = {}): void {
    const w = o.w ?? 0.6;
    const hw = r.width / 2;
    const a = o.from ?? 0;
    const b = o.to ?? (side === 'front' || side === 'back' ? r.width : r.len);
    let box: AABB;
    const e = 0.035;
    if (side === 'front') box = r.box(r.len - w, r.len, -hw + a, -hw + b, 0, e);
    else if (side === 'back') box = r.box(0, w, -hw + a, -hw + b, 0, e);
    else if (side === 'left') box = r.box(a, b, -hw, -hw + w, 0, e);
    else box = r.box(a, b, hw - w, hw, 0, e);
    this.addVisual(box, { top: 'red', side: 'red', skip: Face.NY, cast: false });
  }

  /** Red painted bar across the lane on the floor (guide stripes). Visual only. */
  floorBar(r: Roof, u: number, depth: number, v0: number, v1: number, mat: MaterialId = 'red'): void {
    this.addVisual(r.box(u, u + depth, v0, v1, 0, 0.03), { top: mat, side: mat, skip: Face.NY, cast: false });
  }

  /** A row of chevron-like painted bars (a ">>" feel with axis aligned bars): bars shrink toward the target. */
  chevrons(r: Roof, u0: number, u1: number, v0: number, v1: number, step = 2.4): void {
    for (let u = u0; u < u1; u += step) {
      const k = (u - u0) / Math.max(1e-6, u1 - u0);
      const half = (v1 - v0) / 2;
      const c = (v0 + v1) / 2;
      const w = half * (1 - 0.35 * k);
      this.floorBar(r, u, 0.55, c - w, c + w);
    }
  }

  /** Low red vault obstacle across the lane. */
  vaultBlock(r: Roof, u: number, depth: number, v0: number, v1: number, h = 1.0): SolidBox {
    const box = r.box(u, u + depth, v0, v1, 0, h);
    const s = this.addBox(box, { top: 'red', side: 'red', skip: Face.NY }, SurfaceFlag.VAULT);
    // white cap line so the red block reads as an object, not a floor marking
    this.addVisual(r.box(u - 0.02, u + depth + 0.02, v0 - 0.02, v1 + 0.02, h - 0.1, h + 0.03), { top: 'white', side: 'white' });
    return s;
  }

  /**
   * A low duct you must slide under (underside `clear` metres above the roof). Solid from `clear` up to `top`.
   * Not grabbable (no mantle on top of it). `v0`/`v1` is the lateral extent.
   */
  duct(r: Roof, u: number, depth: number, v0: number, v1: number, o: { clear?: number; top?: number; legs?: boolean } = {}): SolidBox {
    const clear = o.clear ?? 1.05;
    const top = o.top ?? 2.7;
    const s = this.addBox(r.box(u, u + depth, v0, v1, clear, top), { top: 'metal', side: 'metal', skip: 0 }, SurfaceFlag.NO_GRAB);
    // red trim on the lower edge (both long faces) + a dark vent band
    this.addVisual(r.box(u - 0.04, u + depth + 0.04, v0 - 0.01, v1 + 0.01, clear - 0.02, clear + 0.22), { top: 'red', side: 'red' });
    this.addVisual(r.box(u + 0.2, u + depth - 0.2, v0 + 0.3, v1 - 0.3, top - 0.05, top + 0.1), { top: 'dark', side: 'dark' });
    if (o.legs !== false) {
      // Slim supports at the lane edges so the duct reads as mounted on the roof (0.3 m: a runner 0.8 m
      // from the roof edge, half-width 0.32, still passes). Inset 4 cm so their faces are not coplanar with
      // the 0.3 m parapet curbs that run under them (that would z-fight).
      for (const v of [v0 + 0.04, v1 - 0.34]) {
        this.addBox(r.box(u + 0.2, u + depth - 0.2, v, v + 0.3, 0, clear), { top: 'metal', side: 'metal', skip: Face.NY }, SurfaceFlag.NO_GRAB);
      }
    }
    return s;
  }

  /** Red guide pipe lying along a wall / parapet (decoration, not solid). */
  pipe(axis: 'x' | 'y' | 'z', cx: number, cy: number, cz: number, length: number, radius = 0.14, mat: MaterialId = 'red'): void {
    this.addCylinder({ axis, cx, cy, cz, radius, length, material: mat, castShadow: true });
  }

  /* ------------------------------ props ------------------------------ */

  /** Prop in roof-local coordinates. `facing`: world direction the prop's front should face (default: back toward the player). */
  propAt(r: Roof, kind: PropKind, u: number, v: number, w: number, h: number, d: number, o: { solid?: boolean; red?: boolean; face?: 'back' | 'front' | 'left' | 'right' | number; variant?: number; lift?: number } = {}): PropInstance {
    const f = o.face ?? 'back';
    let yaw: number;
    if (typeof f === 'number') yaw = f;
    else if (f === 'back') yaw = faceYaw(-r.fx, -r.fz);
    else if (f === 'front') yaw = faceYaw(r.fx, r.fz);
    else if (f === 'left') yaw = faceYaw(-r.rx, -r.rz);
    else yaw = faceYaw(r.rx, r.rz);
    // snap to quarter turns when the prop is solid (axis aligned footprint)
    if (o.solid) yaw = Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2);
    return this.addProp(kind, r.x(u, v), r.top + (o.lift ?? 0), r.z(u, v), w, h, d, yaw, { red: o.red, variant: o.variant, solid: o.solid });
  }

  /** Mark a roof-local rectangle as occupied so scatter() keeps clear of it. */
  reserve(r: Roof, u0: number, u1: number, v0: number, v1: number): void {
    this.occupy(r, r.box(u0, u1, v0, v1, 0, 1));
  }

  private occupy(r: Roof, a: AABB): void {
    let list = this.placed.get(r.name);
    if (!list) this.placed.set(r.name, (list = []));
    list.push(a);
  }

  /** Scatter solid rooftop clutter beside the lane (deterministic). */
  scatter(r: Roof, o: { count: number; kinds: ScatterKind[]; laneHalf: number; u0?: number; u1?: number; margin?: number }): void {
    const margin = o.margin ?? 1.4;
    const u0 = o.u0 ?? margin + 1;
    const u1 = o.u1 ?? r.len - margin - 1;
    const hw = r.width / 2;
    let placed = 0;
    for (let attempt = 0; attempt < o.count * 25 && placed < o.count; attempt++) {
      const k = o.kinds[Math.floor(this.rng() * o.kinds.length)];
      const u = u0 + this.rng() * Math.max(0.001, u1 - u0);
      const sideSign = this.rng() < 0.5 ? -1 : 1;
      const vMin = o.laneHalf + Math.max(k.w, k.d) / 2 + 0.6;
      const vMax = hw - margin - Math.max(k.w, k.d) / 2;
      if (vMax <= vMin) continue;
      const v = sideSign * (vMin + this.rng() * (vMax - vMin));
      const quarter = this.rng() < 0.5;
      const w = quarter ? k.d : k.w;
      const d = quarter ? k.w : k.d;
      const a = r.box(u - d / 2 - 0.4, u + d / 2 + 0.4, v - w / 2 - 0.4, v + w / 2 + 0.4, 0, k.h);
      const list = this.placed.get(r.name) ?? [];
      if (list.some((b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ)) continue;
      // face the lane
      const face: 'left' | 'right' = sideSign < 0 ? 'right' : 'left';
      this.propAt(r, k.kind, u, v, k.w, k.h, k.d, { solid: k.solid ?? true, red: k.red, face, variant: Math.floor(this.rng() * 3) });
      this.occupy(r, a);
      placed++;
    }
  }

  /* ------------------------------ buildings (towers) ------------------------------ */

  /** A free standing building volume (ground to `top`) in plan coordinates. */
  building(minX: number, maxX: number, minZ: number, maxZ: number, top: number, o: { glass?: boolean; side?: MaterialId; flags?: number; topMat?: MaterialId; group?: string } = {}): SolidBox {
    const a: AABB = { minX, maxX, minZ, maxZ, minY: 0, maxY: top };
    const s = this.addBox(a, { top: o.topMat ?? 'roof', side: o.side ?? (o.glass ? 'glass' : 'facade'), skip: Face.NY, group: o.group }, o.flags ?? 0);
    this.exclusion.push({ minX: minX - 1, maxX: maxX + 1, minZ: minZ - 1, maxZ: maxZ + 1, minY: 0, maxY: top });
    return s;
  }

  /* ------------------------------ route, hints, checkpoints ------------------------------ */

  wp(x: number, y: number, z: number, action?: RouteAction, o: { radius?: number; note?: string } = {}): void {
    this.route.push({ x, y, z, action, radius: o.radius, note: o.note });
  }

  /** Waypoint in roof-local coordinates (y = roof top). */
  wpAt(r: Roof, u: number, v: number, action?: RouteAction, o: { radius?: number; note?: string } = {}): void {
    this.wp(r.x(u, v), r.top, r.z(u, v), action, o);
  }

  hint(id: string, text: string, r: Roof, u0: number, u1: number, duration = 4.5, v0?: number, v1?: number): void {
    const hw = r.width / 2;
    this.hints.push({ id, text, box: r.box(u0, u1, v0 ?? -hw, v1 ?? hw, -1, 4), duration });
  }

  /** Checkpoint across the full roof width at `u`, respawning slightly ahead facing `yaw`. */
  checkpoint(r: Roof, u: number, label: string, o: { yaw?: number; spawnU?: number; spawnV?: number; gateWidth?: number } = {}): void {
    const hw = r.width / 2;
    const id = this.checkpoints.length + 1;
    const spawnU = o.spawnU ?? u + 1.5;
    const spawnV = o.spawnV ?? 0;
    this.checkpoints.push({
      id,
      label,
      spawn: { x: r.x(spawnU, spawnV), y: r.top, z: r.z(spawnU, spawnV), yaw: o.yaw ?? r.yaw },
      trigger: r.box(u - 0.8, u + 0.8, -hw, hw, -0.5, 5),
      gate: { x: r.x(u, 0), y: r.top, z: r.z(u, 0), width: o.gateWidth ?? Math.min(r.width - 2, 16), height: 4.6, axis: r.fx !== 0 ? 'z' : 'x' },
    });
  }

  finishGate(r: Roof, u: number, width?: number): void {
    const hw = r.width / 2;
    this.finishDef = {
      trigger: r.box(u - 0.8, u + 1.6, -hw, hw, -0.5, 8),
      gate: { x: r.x(u, 0), y: r.top, z: r.z(u, 0), width: width ?? Math.min(r.width - 2, 14), height: 7.2, axis: r.fx !== 0 ? 'z' : 'x' },
    };
  }

  /* ------------------------------ output ------------------------------ */

  finish(name: string, menuView: LevelData['menuView']): { level: LevelData; info: LevelInfo } {
    if (!this.startSpawn || !this.finishDef) throw new Error('LevelBuilder: start and finish must be defined');
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (const r of this.roofs) {
      minX = Math.min(minX, r.minX);
      maxX = Math.max(maxX, r.maxX);
      minZ = Math.min(minZ, r.minZ);
      maxZ = Math.max(maxZ, r.maxZ);
      minY = Math.min(minY, r.top);
      maxY = Math.max(maxY, r.top);
    }
    const level: LevelData = {
      name,
      solids: this.solids,
      boxes: this.boxes,
      cylinders: this.cylinders,
      props: this.props,
      start: this.startSpawn,
      checkpoints: this.checkpoints,
      finish: this.finishDef,
      hints: this.hints,
      route: this.route,
      killY: minY - 45,
      bounds: { minX, maxX, minY, maxY: maxY + 20, minZ, maxZ },
      exclusion: this.exclusion,
      menuView,
    };
    return { level, info: { roofs: this.roofs, gaps: this.gaps, sectionNames: this.sectionNames } };
  }
}
