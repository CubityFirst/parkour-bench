import { CollisionWorld, type Solid, type SolidOptions } from './CollisionWorld';
import { Kit, Pattern, type BoxFinish, type Finish } from './Kit';
import { COLOR, FINISH } from './palette';
import { Zipline } from './Zipline';

export type Range = readonly [number, number];
type WorldPoint = readonly [number, number, number];

export interface SignSpec {
  /** Centre of the sign face. */
  x: number;
  y: number;
  z: number;
  /** Direction the sign faces, as a yaw (0 faces -Z). */
  yaw: number;
  width: number;
  height: number;
  /** Which artwork to print; see `render/Signs.ts`. */
  art: string;
}

export interface FlagSpec {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  color: number;
}

/** Everything a district is made of: what it looks like and what it feels like. */
export class Site {
  /**
   * Thicker copies of cables, rails and poles, drawn only into the baked shadow
   * map. The real ones are thinner than its pixels and would leave dotted lines.
   */
  readonly shadowKit = new Kit(200);
  /**
   * Cables strung high above everything. They are left out of the baked shadows
   * altogether: by the time it reaches a roof, the shadow of something this thin
   * has blurred away to nothing.
   */
  readonly wires = new Kit(200);
  readonly collision = new CollisionWorld();
  readonly ziplines: Zipline[] = [];
  readonly signs: SignSpec[] = [];
  readonly flags: FlagSpec[] = [];
  /** Footprints the background city must keep clear of. */
  readonly footprints: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

  constructor(readonly kit = new Kit()) {}
}

export interface BlockSpec {
  r: Range;
  f: Range;
  y: Range;
  finish: BoxFinish;
  /** Collision behaviour, or false for something purely visual. */
  solid?: SolidOptions | false;
}

export type EdgeKind = 'open' | 'lip' | 'wall' | 'rail';
type EdgeName = 'front' | 'back' | 'left' | 'right';

export interface BuildingSpec {
  r: Range;
  f: Range;
  top: number;
  facade: Finish;
  /** Treatment of each roof edge. Defaults to a chest-high wall. */
  edges?: Partial<Record<EdgeName, EdgeKind>>;
  /** Openings in those edges, as a range along the edge. */
  gaps?: Partial<Record<EdgeName, Range>>;
  roof?: Finish;
  /** How far down the building goes. */
  base?: number;
}

/** Street level, far below the course. */
export const STREET_Y = -96;
const COLLISION_DEPTH = 30;
const EDGE_WALL_HEIGHT = 0.95;
export const EDGE_WALL_WIDTH = 0.32;
/** Bars thinner than this get a stand-in of this radius for the baked shadows. */
const SHADOW_RADIUS = 0.13;

/**
 * A stretch of the course laid out in its own axes: `r` metres to the runner's
 * right and `f` metres forward from the section's origin. Heights are world
 * heights. Each call adds both the visible shape and its collision.
 */
export class Section {
  private readonly cos: number;
  private readonly sin: number;

  constructor(
    readonly site: Site,
    readonly originX: number,
    readonly originZ: number,
    readonly yaw: number,
  ) {
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
  }

  /** World position of a local point. */
  at(r: number, f: number): { x: number; z: number } {
    return {
      x: this.originX + r * this.cos - f * this.sin,
      z: this.originZ - r * this.sin - f * this.cos,
    };
  }

  point(r: number, y: number, f: number): WorldPoint {
    const { x, z } = this.at(r, f);
    return [x, y, z];
  }

  block(spec: BlockSpec): Solid | null {
    const { x, z } = this.at((spec.r[0] + spec.r[1]) / 2, (spec.f[0] + spec.f[1]) / 2);
    const w = spec.r[1] - spec.r[0];
    const d = spec.f[1] - spec.f[0];
    this.site.kit.box({ x, z, w, d, y0: spec.y[0], y1: spec.y[1], yaw: this.yaw }, spec.finish);
    if (spec.solid === false) return null;
    return this.site.collision.addBox(x, z, w, d, spec.y[0], spec.y[1], { yaw: this.yaw, ...spec.solid });
  }

  /** Collision with nothing to see, for shapes whose visuals are drawn separately. */
  collider(r: Range, f: Range, y: Range, options: SolidOptions = {}): Solid {
    const { x, z } = this.at((r[0] + r[1]) / 2, (f[0] + f[1]) / 2);
    return this.site.collision.addBox(x, z, r[1] - r[0], f[1] - f[0], y[0], y[1], { yaw: this.yaw, ...options });
  }

  /** A section with its own origin and heading somewhere in this one. `turn` is to the left, in radians. */
  within(r: number, f: number, turn: number): Section {
    const { x, z } = this.at(r, f);
    return new Section(this.site, x, z, this.yaw + turn);
  }

  /** A sloped slab. `rise` gives the top height at the near and far ends of `f`. */
  ramp(
    r: Range, f: Range, bottom: number, near: number, far: number, finish: BoxFinish, solid: SolidOptions = {},
  ): Solid {
    const { x, z } = this.at((r[0] + r[1]) / 2, (f[0] + f[1]) / 2);
    const w = r[1] - r[0];
    const d = f[1] - f[0];
    // Ramps rise along local -Z; one that falls away from the runner is the same shape turned round.
    const up = far >= near;
    const yaw = up ? this.yaw : this.yaw + Math.PI;
    const high = Math.max(near, far);
    const low = Math.min(near, far);
    this.site.kit.ramp({ x, z, w, d, y0: bottom, y1: high, yaw }, low, finish);
    return this.site.collision.addRamp(x, z, w, d, bottom, low, high, { yaw, ...solid });
  }

  beam(
    from: readonly [number, number, number], to: readonly [number, number, number],
    radius: number, finish: Finish, sides = 7,
  ): void {
    const a = this.point(...from);
    const b = this.point(...to);
    this.site.kit.beam(a, b, radius, finish, sides);
    if (radius < SHADOW_RADIUS) this.site.shadowKit.beam(a, b, SHADOW_RADIUS, finish, 4);
  }

  /** A round bar that changes thickness along its length. */
  taper(
    from: readonly [number, number, number], to: readonly [number, number, number],
    r0: number, r1: number, finish: Finish, cap?: Finish,
  ): void {
    this.site.kit.taper(this.point(...from), this.point(...to), r0, r1, finish, 16, cap);
  }

  cylinder(
    r: number, f: number, radius: number, y: Range, finish: Finish,
    options: { sides?: number; topRadius?: number; cap?: Finish | false; solid?: SolidOptions | false } = {},
  ): void {
    const { x, z } = this.at(r, f);
    this.site.kit.cylinder(x, z, radius, y[0], y[1], finish, options);
    if (options.solid !== false) {
      this.site.collision.addCylinder(x, z, Math.max(radius, options.topRadius ?? 0), y[0], y[1], options.solid ?? {});
    }
  }

  /** A whole building with a roof the runner can use. */
  building(spec: BuildingSpec): void {
    const { r, f, top } = spec;
    const base = spec.base ?? STREET_Y;
    const { x, z } = this.at((r[0] + r[1]) / 2, (f[0] + f[1]) / 2);
    const w = r[1] - r[0];
    const d = f[1] - f[0];
    const fascia = 0.9;
    this.site.kit.box(
      { x, z, w, d, y0: base, y1: top - fascia, yaw: this.yaw },
      {
        side: spec.facade,
        front: fitBays(spec.facade, w), back: fitBays(spec.facade, w),
        left: fitBays(spec.facade, d), right: fitBays(spec.facade, d),
        top: FINISH.plaster,
      },
    );
    // The roof slab stands slightly proud of the facade, which gives the roofline a shadow.
    this.site.kit.box(
      { x, z, w: w + 0.24, d: d + 0.24, y0: top - fascia, y1: top, yaw: this.yaw },
      { side: FINISH.plaster, top: spec.roof ?? FINISH.roof, bottom: true },
    );
    this.site.collision.addBox(x, z, w, d, top - COLLISION_DEPTH, top, { yaw: this.yaw });
    this.registerFootprint(r, f);

    const edges = { front: 'wall', back: 'wall', left: 'wall', right: 'wall', ...spec.edges } as const;
    const t = EDGE_WALL_WIDTH;
    const across: Range = [r[0] + t, r[1] - t];
    for (const span of splitRange(f, spec.gaps?.left)) this.edge(edges.left, [r[0], r[0] + t], span, top);
    for (const span of splitRange(f, spec.gaps?.right)) this.edge(edges.right, [r[1] - t, r[1]], span, top);
    for (const span of splitRange(across, spec.gaps?.front)) this.edge(edges.front, span, [f[1] - t, f[1]], top);
    for (const span of splitRange(across, spec.gaps?.back)) this.edge(edges.back, span, [f[0], f[0] + t], top);
  }

  /** One roof edge: open, a low lip, a chest-high wall or a railing. */
  edge(kind: EdgeKind, r: Range, f: Range, top: number): void {
    if (kind === 'open') return;
    if (kind === 'rail') {
      const alongF = f[1] - f[0] > r[1] - r[0];
      const midR = (r[0] + r[1]) / 2;
      const midF = (f[0] + f[1]) / 2;
      if (alongF) this.railing([midR, f[0]], [midR, f[1]], top);
      else this.railing([r[0], midF], [r[1], midF], top);
      return;
    }
    const height = kind === 'lip' ? 0.14 : EDGE_WALL_HEIGHT;
    this.block({
      r, f, y: [top, top + height],
      finish: { side: kind === 'lip' ? FINISH.plaster : FINISH.parapet, top: FINISH.coping, bevel: 0.03 },
      solid: { wallRun: false },
    });
  }

  /** Posts and rails between two local points [r, f]. Solid enough to vault. */
  railing(from: Range, to: Range, y: number, color: number = COLOR.chalk, height = 1.05): void {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const posts = Math.max(1, Math.round(length / 1.9));
    const finish: Finish = { color };
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const r = from[0] + (to[0] - from[0]) * t;
      const f = from[1] + (to[1] - from[1]) * t;
      this.beam([r, y, f], [r, y + height, f], 0.032, finish, 6);
    }
    for (const h of [height, height * 0.52]) {
      this.beam([from[0], y + h, from[1]], [to[0], y + h, to[1]], h === height ? 0.036 : 0.024, finish, 6);
    }
    const half = 0.05;
    const along = this.within(from[0], from[1], Math.atan2(from[0] - to[0], to[1] - from[1]));
    along.collider([-half, half], [-half, length + half], [y, y + height], { surface: 'metal', wallRun: false, mantle: false });
  }

  /** A flat painted marking just above a surface. */
  marking(r: Range, f: Range, y: number, finish: Finish): void {
    const lift = y + 0.012;
    this.site.kit.face(
      [this.point(r[0], lift, f[1]), this.point(r[0], lift, f[0]), this.point(r[1], lift, f[0]), this.point(r[1], lift, f[1])],
      [r[1] - r[0], f[1] - f[0]], finish,
    );
  }

  sign(r: number, y: number, f: number, facing: number, width: number, height: number, art: string): void {
    const { x, z } = this.at(r, f);
    this.site.signs.push({ x, y, z, yaw: this.yaw + facing, width, height, art });
  }

  flag(r: number, f: number, y: number, height: number, color: number = COLOR.red, size = 1.3): void {
    const { x, z } = this.at(r, f);
    this.beam([r, y, f], [r, y + height, f], 0.035, FINISH.metal, 6);
    this.site.flags.push({ x, y: y + height - size * 0.36, z, yaw: this.yaw, size, color });
  }

  /** A cable the runner can ride from here to a point in another section. */
  zipline(from: readonly [number, number, number], to: { section: Section; at: readonly [number, number, number] }): Zipline {
    const a = this.point(...from);
    const b = to.section.point(...to.at);
    const line = new Zipline(a[0], a[1], a[2], b[0], b[1], b[2]);
    this.site.ziplines.push(line);
    this.site.wires.beam(a, b, 0.035, FINISH.red, 6);
    return line;
  }

  registerFootprint(r: Range, f: Range): void {
    const corners = [this.at(r[0], f[0]), this.at(r[1], f[0]), this.at(r[0], f[1]), this.at(r[1], f[1])];
    this.site.footprints.push({
      minX: Math.min(...corners.map((c) => c.x)),
      maxX: Math.max(...corners.map((c) => c.x)),
      minZ: Math.min(...corners.map((c) => c.z)),
      maxZ: Math.max(...corners.map((c) => c.z)),
    });
  }
}

/** The parts of a range left over once a gap is cut out of it. */
function splitRange(range: Range, gap?: Range): Range[] {
  if (!gap) return [range];
  const parts: Range[] = [[range[0], gap[0]], [gap[1], range[1]]];
  return parts.filter(([from, to]) => to - from > 0.05);
}

/** Adjusts a window pattern so a whole number of bays fits the wall. */
export function fitBays(finish: Finish, width: number): Finish {
  const windowed = finish.pattern === Pattern.ribbon || finish.pattern === Pattern.punched
    || finish.pattern === Pattern.curtain || finish.pattern === Pattern.panel;
  if (!windowed || !finish.a) return finish;
  return { ...finish, a: width / Math.max(1, Math.round(width / finish.a)) };
}
