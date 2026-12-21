import { Vector3 } from 'three';
import { lerp } from '../core/math.ts';
import { CollisionWorld, type ColliderSpec, type Surface } from './CollisionWorld.ts';
import { FacadeBuilder, Pattern, type FacadeStyle } from './FacadeBuilder.ts';
import { GeometryBuilder, type BoxOptions, type Paint } from './GeometryBuilder.ts';
import { Color, paint } from './palette.ts';
import { PROP_KINDS, PROP_SIZE, type PropKind } from './props.ts';
import type { SignId, SignSpec } from './signs.ts';
import type { Zipline } from '../player/ParkourSystem.ts';

/** Height of the streets. Everything playable is far above them. */
export const STREET = -125;

/** Rectangle on the ground plane: x from, x to, z from (north), z to (south). */
export type Area = readonly [x0: number, x1: number, z0: number, z1: number];
export type Side = 'north' | 'south' | 'east' | 'west';
type Range = readonly [from: number, to: number];

export interface PropInstance {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
}

/** Soft shade on a floor around something that stands on it. */
export interface ContactShade {
  x: number;
  y: number;
  z: number;
  halfWidth: number;
  halfDepth: number;
  yaw: number;
  spread: number;
  strength: number;
}

export interface FlagSpec {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  color: number;
}

interface BuildingOptions {
  /** Stretches of the edge left without a parapet, as a guide where to leave. */
  open?: Partial<Record<Side, readonly Range[]>>;
  /** Sides with no parapet at all. */
  bare?: readonly Side[];
  /** Sides with a railing on the parapet: only where nobody leaves or lands. */
  railed?: readonly Side[];
  /** Red end pieces and edge strip on the openings. On by default. */
  marked?: boolean;
  bottom?: number;
}

const PARAPET_WIDTH = 0.34;
const PARAPET_HEIGHT = 0.42;
/** Top of a railing, measured from the roof. */
const RAILING_HEIGHT = 1.1;
/** Length of the red end pieces beside an opening. */
const MARKER = 0.55;
const FASCIA = 0.95;
const FLOAT = -1000;

/**
 * A set of architectural parts for assembling rooftops. Each part adds its
 * visible shape and its collider together, so what you see is always exactly
 * what you can touch. Nothing in here needs a browser, which lets the tests
 * build and run the real course.
 */
export class LevelKit {
  readonly collision = new CollisionWorld();
  readonly ziplines: Zipline[] = [];
  /** Matte surfaces, polished surfaces, and flat graphics painted on them. */
  readonly matte = new GeometryBuilder();
  readonly gloss = new GeometryBuilder();
  readonly decals = new GeometryBuilder();
  readonly facades = new FacadeBuilder();
  readonly signs: SignSpec[] = [];
  readonly flags: FlagSpec[] = [];
  readonly contacts: ContactShade[] = [];
  /** Places that let off a little steam. */
  readonly steam: Vector3[] = [];
  readonly props = Object.fromEntries(PROP_KINDS.map((kind) => [kind, [] as PropInstance[]])) as Record<
    PropKind,
    PropInstance[]
  >;
  /** Footprints the background city has to keep clear of. */
  readonly footprints: Area[] = [];

  private shapes(p: Paint): GeometryBuilder {
    return (p.gloss ?? 0) > 0 ? this.gloss : this.matte;
  }

  // ---------------------------------------------------------- basic parts

  /** Visible box without a collider, for trim too small to matter. */
  trim(area: Area, y0: number, y1: number, p: Paint, options: BoxOptions = {}): void {
    const [x0, x1, z0, z1] = area;
    this.shapes(p).box(x0, y0, z0, x1, y1, z1, p, options);
  }

  collider(area: Area, bottom: number, top: number, extra: Partial<ColliderSpec> = {}): void {
    const [x0, x1, z0, z1] = area;
    this.collision.add({
      x: (x0 + x1) / 2,
      z: (z0 + z1) / 2,
      width: x1 - x0,
      depth: z1 - z0,
      bottom,
      top,
      ...extra,
    });
  }

  contact(area: Area, y: number, spread = 0.9, strength = 0.55): void {
    const [x0, x1, z0, z1] = area;
    this.contacts.push({
      x: (x0 + x1) / 2,
      y,
      z: (z0 + z1) / 2,
      halfWidth: (x1 - x0) / 2,
      halfDepth: (z1 - z0) / 2,
      yaw: 0,
      spread,
      strength,
    });
  }

  /** Solid box standing on a floor. */
  block(
    area: Area,
    y0: number,
    y1: number,
    p: Paint,
    options: BoxOptions & { surface?: Surface; shade?: number } = {},
  ): void {
    this.trim(area, y0, y1, p, { bevel: 0.035, ...options });
    this.collider(area, y0, y1, { surface: options.surface ?? 'concrete' });
    const shade = options.shade ?? 0.55;
    if (shade > 0) this.contact(area, y0, Math.min(1.3, 0.35 + (y1 - y0) * 0.45), shade);
  }

  /** A piece of repeating rooftop equipment. */
  prop(kind: PropKind, x: number, y: number, z: number, yaw = 0, solid = true): void {
    this.props[kind].push({ x, y, z, yaw, scale: 1 });
    const { width, depth, height } = PROP_SIZE[kind];
    if (solid) {
      this.collision.add({ x, z, width, depth, bottom: y, top: y + height, yaw, surface: 'metal' });
    }
    this.contacts.push({
      x,
      y,
      z,
      halfWidth: width / 2 - 0.08,
      halfDepth: depth / 2 - 0.08,
      yaw,
      spread: Math.min(1.1, 0.4 + height * 0.3),
      strength: 0.55,
    });
  }

  sign(
    id: SignId,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    yaw: number,
    floor = false,
  ): void {
    this.signs.push({ id, x, y, z, width, height, yaw, floor });
  }

  // ------------------------------------------------------------ buildings

  /**
   * A complete building: walls down to the street, a paved roof, and a low
   * parapet that leaves the route's exits open.
   */
  building(area: Area, roof: number, style: FacadeStyle, options: BuildingOptions = {}): void {
    const [x0, x1, z0, z1] = area;
    const bottom = options.bottom ?? STREET;
    const marked = options.marked ?? true;
    this.footprints.push(area);
    this.collider(area, bottom, roof);
    this.facades.block(x0, x1, z0, z1, bottom, roof - FASCIA, style);

    const lip = 0.1;
    const outer: Area = [x0 - lip, x1 + lip, z0 - lip, z1 + lip];
    this.trim(outer, roof - FASCIA, roof, paint.trim, { bevel: 0.05, base: FLOAT, skipTop: true });
    this.matte.quad(
      [outer[0], roof, outer[2]],
      [outer[1], roof, outer[2]],
      [outer[1], roof, outer[3]],
      [outer[0], roof, outer[3]],
      [0, 1, 0],
      paint.roof,
    );

    const bare = options.bare ?? [];
    for (const side of ['north', 'south', 'east', 'west'] as const) {
      if (bare.includes(side)) continue;
      const openings = options.open?.[side] ?? [];
      this.parapetSide(area, roof, side, openings, marked, options.railed?.includes(side) ?? false);
    }
  }

  private parapetSide(
    [x0, x1, z0, z1]: Area,
    roof: number,
    side: Side,
    openings: readonly Range[],
    marked: boolean,
    railed: boolean,
  ): void {
    const alongX = side === 'north' || side === 'south';
    const start = alongX ? x0 : z0 + PARAPET_WIDTH;
    const end = alongX ? x1 : z1 - PARAPET_WIDTH;
    /** Area of a stretch of this edge, `depth` metres in from the outside. */
    const stretch = (from: number, to: number, outside: number, inside: number): Area => {
      if (side === 'north') return [from, to, z0 + outside, z0 + inside];
      if (side === 'south') return [from, to, z1 - inside, z1 - outside];
      if (side === 'west') return [x0 + outside, x0 + inside, from, to];
      return [x1 - inside, x1 - outside, from, to];
    };

    let cursor = start;
    const wall = (from: number, to: number): void => {
      if (to - from < 0.05) return;
      const area = stretch(from, to, 0, PARAPET_WIDTH);
      this.trim(stretch(from, to, 0.02, PARAPET_WIDTH - 0.03), roof, roof + PARAPET_HEIGHT - 0.06, paint.trim, {
        base: roof - 0.25,
      });
      this.trim(stretch(from, to, 0, PARAPET_WIDTH - 0.012), roof, roof + 0.11, paint.flashing);
      this.trim(
        stretch(from, to, -0.05, PARAPET_WIDTH + 0.04),
        roof + PARAPET_HEIGHT - 0.07,
        roof + PARAPET_HEIGHT,
        paint.coping,
        { bevel: 0.015, base: FLOAT },
      );
      this.collider(area, roof, roof + PARAPET_HEIGHT);
      this.contact(area, roof, 0.75, 0.6);
      if (!railed) return;

      // Railings meet in the corners and stop short of the red end pieces.
      const middle = PARAPET_WIDTH / 2;
      const first = from === start ? (alongX ? x0 : z0) + middle : from + MARKER + 0.1;
      const last = to === end ? (alongX ? x1 : z1) - middle : to - MARKER - 0.1;
      if (last - first < 1) return;
      this.railing(stretch(first, last, middle, middle), roof);
      // As deep as the parapet, so nobody gets a foot up on it from the roof.
      this.collider(stretch(first, last, 0, PARAPET_WIDTH), roof + PARAPET_HEIGHT, roof + RAILING_HEIGHT, {
        surface: 'metal',
        runnable: false,
        climbable: false,
      });
    };
    for (const [from, to] of [...openings].sort((a, b) => a[0] - b[0])) {
      wall(cursor, from);
      cursor = to;
      if (!marked) continue;
      // Red ends on the parapet frame the way out like a gate. They reach a
      // little past the wall inside them, so the two never share a face.
      for (const [a, b] of [
        [from - MARKER, from + 0.03],
        [to - 0.03, to + MARKER],
      ] as const) {
        this.trim(
          stretch(a, b, -0.07, PARAPET_WIDTH + 0.06),
          roof + 0.002,
          roof + PARAPET_HEIGHT + 0.02,
          paint.red,
          { bevel: 0.02, base: roof },
        );
      }
      const [sx0, sx1, sz0, sz1] = stretch(from, to, -0.1, 0.34);
      this.paintFloor([sx0, sx1, sz0, sz1], roof, paint.redMatte);
    }
    wall(cursor, end);
  }

  /** Slim steel railing on a parapet, along the line given as a flat area. */
  private railing([x0, x1, z0, z1]: Area, roof: number): void {
    for (const [height, radius] of [
      [RAILING_HEIGHT - 0.03, 0.03],
      [0.76, 0.019],
    ] as const) {
      this.gloss.cylinder([x0, roof + height, z0], [x1, roof + height, z1], radius, paint.steel, { segments: 8 });
    }
    const foot = roof + PARAPET_HEIGHT;
    const bays = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.9));
    for (let i = 0; i <= bays; i++) {
      const x = lerp(x0, x1, i / bays);
      const z = lerp(z0, z1, i / bays);
      this.trim([x - 0.025, x + 0.025, z - 0.025, z + 0.025], foot, roof + RAILING_HEIGHT - 0.04, paint.steel, {
        skipTop: true,
        skipBottom: true,
      });
      this.trim([x - 0.07, x + 0.07, z - 0.07, z + 0.07], foot, foot + 0.015, paint.steel, { skipBottom: true });
    }
  }

  // ----------------------------------------------------- painted graphics

  /** Flat rectangle of paint on a floor. */
  paintFloor([x0, x1, z0, z1]: Area, y: number, p: Paint): void {
    const h = y + 0.012;
    this.decals.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], p);
  }

  /** Row of floor chevrons pointing along `yaw` (0 points north). */
  chevrons(x: number, y: number, z: number, yaw: number, count = 3, width = 2.6, p = paint.redMatte): void {
    const half = width / 2;
    const band = 0.42;
    const point = half * 0.62;
    this.decals.at(x, y + 0.014, z, yaw, () => {
      for (let i = 0; i < count; i++) {
        const tip = -i * 1.25;
        for (const side of [-1, 1]) {
          this.decals.quad(
            [0, 0, tip],
            [side * half, 0, tip + point],
            [side * half, 0, tip + point + band],
            [0, 0, tip + band],
            [0, 1, 0],
            p,
          );
        }
      }
    });
  }

  /** Painted ring on a floor. */
  ring(x: number, y: number, z: number, inner: number, outer: number, p: Paint): void {
    const segments = 96;
    const h = y + 0.013;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const b = ((i + 1) / segments) * Math.PI * 2;
      this.decals.quad(
        [x + Math.cos(a) * inner, h, z + Math.sin(a) * inner],
        [x + Math.cos(a) * outer, h, z + Math.sin(a) * outer],
        [x + Math.cos(b) * outer, h, z + Math.sin(b) * outer],
        [x + Math.cos(b) * inner, h, z + Math.sin(b) * inner],
        [0, 1, 0],
        p,
      );
    }
  }

  // ------------------------------------------------------- route obstacles

  /**
   * Air duct crossing the way at chest height, with room to slide below.
   * Runs along its longer side.
   */
  lowDuct(area: Area, floor: number, clearance: number, height: number, p: Paint): void {
    const [x0, x1, z0, z1] = area;
    const y0 = floor + clearance;
    const y1 = y0 + height;
    this.trim(area, y0, y1, p, { bevel: 0.05, base: FLOAT });
    this.collider(area, y0, y1, { surface: 'metal' });
    this.contact(area, floor, 1.2, 0.3);

    const alongX = x1 - x0 >= z1 - z0;
    const length = alongX ? x1 - x0 : z1 - z0;
    const joints = Math.max(2, Math.round(length / 2.3));
    for (let i = 0; i <= joints; i++) {
      const at = (alongX ? x0 : z0) + 0.05 + ((length - 0.1) * i) / joints;
      const flange: Area = alongX
        ? [at - 0.05, at + 0.05, z0 - 0.055, z1 + 0.055]
        : [x0 - 0.055, x1 + 0.055, at - 0.05, at + 0.05];
      this.trim(flange, y0 - 0.045, y1 + 0.055, p, { base: FLOAT });
    }
    // A light bar along the lower edges marks the height to stay under.
    const bar = p.guide ? { color: Color.white } : paint.red;
    const edges: Area[] = alongX
      ? [
          [x0, x1, z0 - 0.03, z0 + 0.03],
          [x0, x1, z1 - 0.03, z1 + 0.03],
        ]
      : [
          [x0 - 0.03, x0 + 0.03, z0, z1],
          [x1 - 0.03, x1 + 0.03, z0, z1],
        ];
    for (const edge of edges) this.trim(edge, y0 + 0.03, y0 + 0.15, bar, { base: FLOAT });
  }

  /** Knee-high pair of red pipes to hop or vault. */
  hurdle(area: Area, floor: number, height = 0.72): void {
    const [x0, x1, z0, z1] = area;
    const alongX = x1 - x0 >= z1 - z0;
    this.collider(area, floor, floor + height, { surface: 'metal' });
    this.contact(area, floor, 0.8, 0.5);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const radius = 0.125;
    for (const y of [floor + height - radius, floor + height - radius * 3 - 0.09]) {
      if (alongX) this.gloss.cylinder([x0, y, cz], [x1, y, cz], radius, paint.red, { segments: 14, base: floor });
      else this.gloss.cylinder([cx, y, z0], [cx, y, z1], radius, paint.red, { segments: 14, base: floor });
    }
    const length = alongX ? x1 - x0 : z1 - z0;
    const posts = Math.max(2, Math.round(length / 2.6));
    for (let i = 0; i <= posts; i++) {
      const at = (alongX ? x0 : z0) + 0.2 + ((length - 0.4) * i) / posts;
      const post: Area = alongX ? [at - 0.05, at + 0.05, cz - 0.15, cz + 0.15] : [cx - 0.15, cx + 0.15, at - 0.05, at + 0.05];
      this.trim(post, floor, floor + height - 0.02, paint.steel);
      const foot: Area = alongX ? [at - 0.13, at + 0.13, cz - 0.2, cz + 0.2] : [cx - 0.2, cx + 0.2, at - 0.13, at + 0.13];
      this.trim(foot, floor, floor + 0.03, paint.steel);
    }
  }

  /** Waist-high housing with a red lid, built to be vaulted. */
  vaultBox(area: Area, floor: number, height = 1.05): void {
    const [x0, x1, z0, z1] = area;
    this.collider(area, floor, floor + height, { surface: 'metal' });
    this.contact(area, floor, 0.9, 0.6);
    this.trim([x0, x1, z0 + 0.06, z1 - 0.06], floor, floor + height - 0.12, paint.trim, { bevel: 0.02 });
    this.trim([x0 - 0.03, x1 + 0.03, z0 - 0.02, z1 + 0.02], floor + height - 0.13, floor + height, paint.red, {
      bevel: 0.035,
      base: FLOAT,
    });
    const alongX = x1 - x0 >= z1 - z0;
    const length = alongX ? x1 - x0 : z1 - z0;
    const panels = Math.max(1, Math.round(length / 1.7));
    for (let i = 0; i < panels; i++) {
      const from = (alongX ? x0 : z0) + (length * i) / panels + 0.14;
      const to = (alongX ? x0 : z0) + (length * (i + 1)) / panels - 0.14;
      const panel: Area = alongX ? [from, to, z0 + 0.04, z1 - 0.04] : [x0 + 0.04, x1 - 0.04, from, to];
      this.trim(panel, floor + 0.16, floor + height - 0.24, paint.louvre, { base: floor });
    }
  }

  /** Red ramp climbing north (yaw 0) from the floor to `rise`. */
  launchRamp(x: number, z: number, floor: number, width: number, length: number, rise: number, yaw: number): void {
    this.collision.add({ x, z, width, depth: length, bottom: floor, top: floor, rise, yaw, surface: 'metal' });
    this.contacts.push({
      x,
      y: floor,
      z,
      halfWidth: width / 2,
      halfDepth: length / 2,
      yaw,
      spread: 0.7,
      strength: 0.5,
    });
    const half = width / 2;
    const reach = length / 2;
    this.gloss.at(x, floor, z, yaw, () => {
      this.gloss.ramp(-half, -reach, half, reach, 0, 0.012, rise, paint.red, { color: Color.redDeep, guide: 1 });
      // Side rails follow the slope and give the plate some thickness.
      for (const side of [-1, 1]) {
        this.gloss.cylinder([side * half, 0.05, reach], [side * half, rise + 0.03, -reach], 0.05, paint.red, { segments: 8 });
      }
    });
  }

  // --------------------------------------------------- larger structures

  /** Louvred plant room that frames the lane and carries the ducts. */
  plenum(area: Area, floor: number, height: number, options: { vents?: number } = {}): void {
    const [x0, x1, z0, z1] = area;
    this.block(area, floor, floor + height, paint.wall, { bevel: 0.05 });
    this.trim([x0 - 0.08, x1 + 0.08, z0 - 0.08, z1 + 0.08], floor + height - 0.16, floor + height, paint.trim, {
      bevel: 0.03,
      base: FLOAT,
    });
    const y0 = floor + 0.55;
    const y1 = floor + height - 0.5;
    const inset = 0.4;
    const panelsX = Math.max(1, Math.round((x1 - x0) / 3));
    for (let i = 0; i < panelsX; i++) {
      const from = x0 + ((x1 - x0) * i) / panelsX + inset * 0.6;
      const to = x0 + ((x1 - x0) * (i + 1)) / panelsX - inset * 0.6;
      this.trim([from, to, z0 - 0.025, z1 + 0.025], y0, y1, paint.louvre, { base: floor });
    }
    const panelsZ = Math.max(1, Math.round((z1 - z0) / 3));
    for (let i = 0; i < panelsZ; i++) {
      const from = z0 + ((z1 - z0) * i) / panelsZ + inset * 0.6;
      const to = z0 + ((z1 - z0) * (i + 1)) / panelsZ - inset * 0.6;
      this.trim([x0 - 0.025, x1 + 0.025, from, to], y0, y1, paint.louvre, { base: floor });
    }
    const vents = options.vents ?? 0;
    for (let i = 0; i < vents; i++) {
      const t = (i + 0.5) / vents;
      const alongX = x1 - x0 > z1 - z0;
      const x = alongX ? x0 + (x1 - x0) * t : (x0 + x1) / 2;
      const z = alongX ? (z0 + z1) / 2 : z0 + (z1 - z0) * t;
      this.prop('mushroom', x, floor + height, z, 0, false);
    }
  }

  /** Stair house with a door. `doorSide` is where it opens. */
  stairhead(area: Area, floor: number, height: number, doorSide: Side, door: Paint): void {
    const [x0, x1, z0, z1] = area;
    this.block(area, floor, floor + height, paint.wall, { bevel: 0.04 });
    this.trim([x0 - 0.18, x1 + 0.18, z0 - 0.18, z1 + 0.18], floor + height, floor + height + 0.2, paint.trim, {
      bevel: 0.035,
      base: FLOAT,
    });
    this.trim([x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05], floor + height + 0.2, floor + height + 0.24, paint.roof, {
      base: FLOAT,
    });

    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const yaw = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[doorSide];
    const face = {
      south: [cx, z1],
      north: [cx, z0],
      east: [x1, cz],
      west: [x0, cz],
    }[doorSide] as [number, number];
    // Local frame: the wall is the plane z = 0 and the door faces +Z.
    for (const builder of [this.matte, this.gloss]) {
      builder.at(face[0], floor, face[1], yaw, () => {
        if (builder === this.matte) {
          builder.box(-0.92, 0, -0.02, 0.92, 2.46, 0.05, { color: Color.steel });
          builder.box(-1.25, 2.62, -0.1, 1.25, 2.72, 0.95, paint.trim, { bevel: 0.02, base: FLOAT });
          builder.box(-0.95, 0, 0, 0.95, 0.07, 0.55, paint.paver);
        } else {
          for (const side of [-1, 1]) {
            const inner = Math.min(side * 0.02, side * 0.78);
            const outer = Math.max(side * 0.02, side * 0.78);
            builder.box(inner, 0.08, 0.04, outer, 2.34, 0.1, door, { bevel: 0.015, base: 0 });
            const glass0 = Math.min(side * 0.18, side * 0.6);
            const glass1 = Math.max(side * 0.18, side * 0.6);
            builder.box(glass0, 1.35, 0.09, glass1, 2.05, 0.11, { color: 0x24415c, gloss: 0.95 });
            builder.box(side * 0.1 - 0.025, 0.95, 0.1, side * 0.1 + 0.025, 1.2, 0.17, paint.steel);
          }
          builder.box(-0.32, 2.5, 0.05, 0.32, 2.58, 0.2, { color: 0xf5f7f8, gloss: 0.4 });
        }
      });
    }
  }

  /** Four-legged lattice mast with rings and cross-bracing. */
  lattice(
    x: number,
    z: number,
    y0: number,
    y1: number,
    halfBottom: number,
    halfTop: number,
    p: Paint,
    options: { bays?: number; bar?: number; solid?: boolean } = {},
  ): void {
    const bays = options.bays ?? Math.max(2, Math.round((y1 - y0) / (halfBottom * 3)));
    const bar = options.bar ?? 0.07;
    const shapes = this.shapes(p);
    const corner = (i: number, level: number): [number, number, number] => {
      const t = level / bays;
      const half = halfBottom + (halfTop - halfBottom) * t;
      const sx = i === 0 || i === 3 ? -1 : 1;
      const sz = i < 2 ? -1 : 1;
      return [x + sx * half, y0 + (y1 - y0) * t, z + sz * half];
    };
    for (let i = 0; i < 4; i++) {
      shapes.cylinder(corner(i, 0), corner(i, bays), bar, p, { segments: 6, caps: false });
      const next = (i + 1) % 4;
      for (let level = 0; level < bays; level++) {
        if (level > 0) {
          shapes.cylinder(corner(i, level), corner(next, level), bar * 0.6, p, { segments: 5, caps: false });
        }
        const flip = (level + i) % 2 === 0;
        shapes.cylinder(
          corner(flip ? i : next, level),
          corner(flip ? next : i, level + 1),
          bar * 0.45,
          p,
          { segments: 4, caps: false },
        );
      }
      if (options.solid) {
        const [lx, , lz] = corner(i, 0);
        this.collision.add({
          x: lx,
          z: lz,
          width: bar * 2.4,
          depth: bar * 2.4,
          bottom: y0,
          top: Math.min(y1, y0 + 6),
          surface: 'metal',
          runnable: false,
        });
      }
    }
  }

  /** Narrow steel footbridge running east-west with red edge beams. */
  gantry(x0: number, x1: number, z: number, y: number, width: number): void {
    const half = width / 2;
    const area: Area = [x0, x1, z - half, z + half];
    this.collider(area, y - 0.3, y, { surface: 'metal' });
    this.trim([x0, x1, z - half + 0.08, z + half - 0.08], y - 0.09, y, paint.grating, { base: FLOAT });
    for (const side of [-1, 1]) {
      const edge = z + side * (half - 0.04);
      this.trim([x0 - 0.15, x1 + 0.15, edge - 0.055, edge + 0.055], y - 0.3, y + 0.035, paint.red, {
        bevel: 0.012,
        base: FLOAT,
      });
    }
    const bays = Math.round((x1 - x0) / 2);
    const depth = 1.15;
    for (const side of [-1, 1]) {
      const chord = z + side * half * 0.45;
      this.gloss.cylinder([x0 + 1, y - depth, chord], [x1 - 1, y - depth, chord], 0.05, paint.steel, { segments: 6 });
      for (let i = 0; i < bays; i++) {
        const from = x0 + ((x1 - x0) * i) / bays;
        const to = x0 + ((x1 - x0) * (i + 1)) / bays;
        const middle = (from + to) / 2;
        const top = z + side * (half - 0.08);
        this.gloss.cylinder([from, y - 0.25, top], [middle, y - depth, chord], 0.032, paint.steel, { segments: 5 });
        this.gloss.cylinder([middle, y - depth, chord], [to, y - 0.25, top], 0.032, paint.steel, { segments: 5 });
      }
    }
  }

  /** Glazed corridor running east-west between two buildings, high above the route. */
  skybridge(area: Area, y0: number, y1: number, style: FacadeStyle): void {
    const [x0, x1, z0, z1] = area;
    const slab = 0.26;
    this.collider(area, y0, y1, { runnable: false, climbable: false });
    this.facades.wall(x0, z1, x1, z1, y0 + slab, y1 - slab, style);
    this.facades.wall(x1, z0, x0, z0, y0 + slab, y1 - slab, style);
    for (const y of [y0, y1 - slab]) {
      this.trim([x0, x1, z0 - 0.09, z1 + 0.09], y, y + slab, paint.trim, { bevel: 0.03, base: FLOAT });
    }
  }

  /** Printed panel on a frame, readable from the direction it faces. */
  billboard(
    id: SignId,
    x: number,
    z: number,
    floor: number,
    lift: number,
    width: number,
    height: number,
    yaw: number,
    solid = true,
  ): void {
    const y0 = floor + lift;
    for (const builder of [this.matte, this.gloss]) {
      builder.at(x, 0, z, yaw, () => {
        if (builder === this.matte) {
          builder.box(-width / 2 - 0.12, y0 - 0.12, -0.16, width / 2 + 0.12, y0 + height + 0.12, 0.05, paint.trim, {
            bevel: 0.03,
            base: FLOAT,
          });
          return;
        }
        const legs = Math.max(2, Math.round(width / 3.2));
        for (let i = 0; i < legs; i++) {
          const lx = -width / 2 + 0.4 + ((width - 0.8) * i) / (legs - 1);
          builder.box(lx - 0.07, floor, -0.3, lx + 0.07, y0 + height, -0.16, paint.steel, { base: floor });
          builder.cylinder([lx, floor, -1.5], [lx, y0 + height * 0.7, -0.24], 0.05, paint.steel, { segments: 6 });
        }
        for (const t of [0.15, 0.5, 0.85]) {
          const y = y0 + height * t;
          builder.cylinder([-width / 2, y, -0.24], [width / 2, y, -0.24], 0.045, paint.steel, { segments: 6 });
        }
      });
    }
    this.sign(id, x + Math.sin(yaw) * 0.062, y0 + height / 2, z + Math.cos(yaw) * 0.062, width, height, yaw);
    if (solid) {
      this.collision.add({
        x: x - Math.sin(yaw) * 0.12,
        z: z - Math.cos(yaw) * 0.12,
        width: width + 0.24,
        depth: 0.34,
        bottom: lift < 0.6 ? floor : y0 - 0.12,
        top: y0 + height + 0.12,
        yaw,
        surface: 'metal',
      });
    }
  }

  flagPole(x: number, z: number, floor: number, height: number, color: number, size = 1): void {
    this.gloss.cylinder([x, floor, z], [x, floor + height, z], 0.045, paint.steel, {
      segments: 8,
      endRadius: 0.03,
      base: floor,
    });
    this.gloss.cylinder([x, floor, z], [x, floor + 0.12, z], 0.11, paint.steel, { segments: 10, base: floor });
    this.flags.push({
      x,
      y: floor + height - 0.08,
      z,
      width: 1.5 * size,
      height: 0.95 * size,
      color,
    });
  }

  /** Cable to glide along, hung between two anchors. */
  zipline(start: Vector3, end: Vector3): void {
    this.ziplines.push({ start, end });
    this.gloss.cylinder([start.x, start.y, start.z], [end.x, end.y, end.z], 0.045, paint.red, { segments: 7 });
  }
}

/** Facades that suit the course, from punched concrete to ribbon glass. */
export const facade = {
  office: (seed: number): FacadeStyle => ({
    pattern: Pattern.ribbon,
    floorHeight: 3.7,
    bay: 1.6,
    wall: Color.chalk,
    glass: 0x2f5f8c,
    seed,
  }),
  punched: (seed: number): FacadeStyle => ({
    pattern: Pattern.punched,
    floorHeight: 3.4,
    bay: 2.7,
    wall: Color.white,
    glass: 0x33597d,
    seed,
  }),
  curtain: (seed: number): FacadeStyle => ({
    pattern: Pattern.curtain,
    floorHeight: 3.8,
    bay: 1.5,
    wall: 0xdfe6ea,
    glass: 0x3b7bb0,
    seed,
  }),
  fins: (seed: number): FacadeStyle => ({
    pattern: Pattern.fins,
    floorHeight: 3.8,
    bay: 1.2,
    wall: Color.white,
    glass: 0x29527a,
    seed,
  }),
  link: (seed: number): FacadeStyle => ({
    pattern: Pattern.curtain,
    floorHeight: 2.48,
    bay: 1.12,
    wall: Color.white,
    glass: 0x3b7bb0,
    seed,
  }),
  blank: (seed: number): FacadeStyle => ({
    pattern: Pattern.blank,
    floorHeight: 3.4,
    bay: 3.2,
    wall: Color.white,
    glass: 0x33597d,
    seed,
  }),
};
