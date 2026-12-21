import { GeometryBatcher, rectangle } from './GeometryBatcher.ts';
import type { FacadeLook, Paint } from './GeometryBatcher.ts';
import { CollisionWorld } from './CollisionWorld.ts';
import type { Solid, SolidSpec } from './CollisionWorld.ts';
import { PAINT } from './palette.ts';

export type Side = 'n' | 's' | 'e' | 'w';

export interface Opening {
  side: Side;
  from: number;
  to: number;
}

export interface TowerSpec {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
  look: FacadeLook;
  /** Gaps in the parapet, given along the side's own axis in world metres. */
  openings?: Opening[];
  parapet?: boolean;
  roof?: Paint;
  base?: number;
}

/** A blade set or wind sock the renderer animates each frame. */
export interface Animated {
  kind: 'fan' | 'sock' | 'vane';
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
}

export interface SignSpec {
  /** Index into the poster sheet drawn in Textures.ts. */
  poster: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  height: number;
}

export const STREET_LEVEL = -92;
export const PARAPET_HEIGHT = 0.42;
const PARAPET_WIDTH = 0.38;
const CORNICE = 1.5;

/** Extra collision options for boxes that are both drawn and solid. */
export type SolidOptions = Partial<Pick<SolidSpec, 'surface' | 'wallRun' | 'mantle' | 'vault' | 'tag'>>;

/**
 * Builds the course. Each call adds what the player sees and what they collide
 * with together, so the two cannot drift apart.
 */
export class LevelBuilder {
  readonly batch: GeometryBatcher;
  readonly world = new CollisionWorld();
  readonly animated: Animated[] = [];
  readonly signs: SignSpec[] = [];
  readonly towers: TowerSpec[] = [];

  /** `cellSize` is the edge length of the map cells that geometry is grouped by. */
  constructor(cellSize = 72) {
    this.batch = new GeometryBatcher(cellSize);
  }

  /** Moves the origin for everything drawn inside, solids included. */
  at(x: number, y: number, z: number, yaw: number, draw: () => void): void {
    this.batch.within(x, y, z, yaw, draw);
  }

  /** World position and heading of a point in the current frame. */
  locate(x: number, y: number, z: number): { x: number; y: number; z: number; yaw: number } {
    const e = this.batch.frame.elements;
    return {
      x: e[0]! * x + e[4]! * y + e[8]! * z + e[12]!,
      y: e[1]! * x + e[5]! * y + e[9]! * z + e[13]!,
      z: e[2]! * x + e[6]! * y + e[10]! * z + e[14]!,
      yaw: Math.atan2(e[8]!, e[0]!),
    };
  }

  /** Invisible collision for detailed props. Sizes and position are local. */
  solid(x: number, y: number, z: number, sx: number, sy: number, sz: number, options: SolidOptions = {}): Solid {
    const p = this.locate(x, y, z);
    return this.world.add({
      x: p.x, z: p.z, sx, sz, yaw: p.yaw,
      bottom: p.y - sy / 2, top: p.y + sy / 2,
      ...options,
    });
  }

  box(paint: Paint, x: number, y: number, z: number, sx: number, sy: number, sz: number, bevel = 0.025): void {
    this.batch.box('paint', paint, x, y, z, sx, sy, sz, bevel);
  }

  /** Box standing on `y`, drawn and solid. */
  block(
    paint: Paint, x: number, y: number, z: number, sx: number, sy: number, sz: number,
    options: SolidOptions = {}, bevel = 0.035,
  ): void {
    this.box(paint, x, y + sy / 2, z, sx, sy, sz, bevel);
    this.solid(x, y + sy / 2, z, sx, sy, sz, options);
  }

  tube(paint: Paint, a: readonly number[], b: readonly number[], radius: number, segments = 10, radiusB = radius): void {
    this.batch.tube('paint', paint, a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, radius, radiusB, segments);
  }

  bar(paint: Paint, a: readonly number[], b: readonly number[], size: number): void {
    this.batch.bar('paint', paint, a, b, size);
  }

  /**
   * Launch ramp. In its own frame it rises towards +Z, centred on (x, z).
   * Drawn as a thin curved board on trestles, solid as a wedge.
   */
  ramp(paint: Paint, x: number, y: number, z: number, width: number, length: number, rise: number, yaw: number): void {
    this.at(x, y, z, yaw, () => {
      const p = this.locate(0, 0, 0);
      this.world.add({
        x: p.x, z: p.z, sx: width, sz: length, yaw: p.yaw,
        bottom: p.y - 0.3, topStart: p.y + 0.02, top: p.y + rise, surface: 'metal',
      });
      const half = length / 2;
      const w = width / 2;
      const t = 0.07;
      const lo = 0.02;
      this.batch.quad('paint', paint, [-w, lo, -half, -w, rise, half, w, rise, half, w, lo, -half]);
      this.batch.quad('paint', paint, [-w, rise - t, half, w, rise - t, half, w, rise, half, -w, rise, half]);
      this.batch.quad('paint', PAINT.redDeep, [w, lo - t, -half, w, lo, -half, w, rise, half, w, rise - t, half]);
      this.batch.quad('paint', PAINT.redDeep, [-w, lo, -half, -w, lo - t, -half, -w, rise - t, half, -w, rise, half]);
      this.batch.quad('paint', PAINT.dark, [w, lo - t, -half, w, rise - t, half, -w, rise - t, half, -w, lo - t, -half]);
      for (const s of [-1, 1]) {
        const px = s * (w - 0.12);
        this.bar(PAINT.redDeep, [px, 0, half - 0.12], [px, rise - t, half - 0.12], 0.07);
        this.bar(PAINT.redDeep, [px, 0, half - 0.12], [px, rise * 0.45, -half * 0.1], 0.05);
      }
      this.bar(PAINT.redDeep, [-w + 0.12, 0.06, half - 0.12], [w - 0.12, 0.06, half - 0.12], 0.05);
    });
  }

  /** A whole building of the course: walls down to the street, roof, parapet. */
  tower(spec: TowerSpec): void {
    const { x0, x1, z0, z1, top, look, roof = { color: 0xf1f3f2, rough: 0.86 } } = spec;
    const base = spec.base ?? STREET_LEVEL;
    const inset = 0.22;
    this.towers.push(spec);
    this.world.add({
      x: (x0 + x1) / 2, z: (z0 + z1) / 2, sx: x1 - x0, sz: z1 - z0, bottom: base, top, tag: 'tower',
    });
    this.batch.walls('facade', look, rectangle(x0 + inset, x1 - inset, z0 + inset, z1 - inset), base, top - CORNICE);
    // Cornice: a clean band that hides the seam and frames the roof line.
    const cy = top - CORNICE / 2;
    const band = (x: number, z: number, sx: number, sz: number): void => {
      this.batch.box('wall', PAINT.white, x, cy - 0.01, z, sx, CORNICE - 0.02, sz, 0.05);
    };
    const depth = 0.6;
    band((x0 + x1) / 2, z0 + depth / 2, x1 - x0, depth);
    band((x0 + x1) / 2, z1 - depth / 2, x1 - x0, depth);
    band(x0 + depth / 2, (z0 + z1) / 2, depth, z1 - z0 - depth * 2);
    band(x1 - depth / 2, (z0 + z1) / 2, depth, z1 - z0 - depth * 2);
    this.batch.cap('roof', roof, rectangle(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02), top);
    if (spec.parapet !== false) this.parapet(spec);
  }

  private parapet({ x0, x1, z0, z1, top, openings = [] }: TowerSpec): void {
    const w = PARAPET_WIDTH;
    const h = PARAPET_HEIGHT;
    for (const side of ['n', 's', 'e', 'w'] as const) {
      const alongX = side === 'n' || side === 's';
      const lo = alongX ? x0 : z0 + w;
      const hi = alongX ? x1 : z1 - w;
      const cuts = openings.filter((o) => o.side === side).sort((a, b) => a.from - b.from);
      let cursor = lo;
      const spans: [number, number][] = [];
      for (const cut of cuts) {
        if (cut.from > cursor) spans.push([cursor, cut.from]);
        cursor = Math.max(cursor, cut.to);
      }
      if (cursor < hi) spans.push([cursor, hi]);
      const across = side === 'n' ? z0 + w / 2 : side === 's' ? z1 - w / 2 : side === 'w' ? x0 + w / 2 : x1 - w / 2;
      for (const [a, b] of spans) {
        const mid = (a + b) / 2;
        const len = b - a;
        const x = alongX ? mid : across;
        const z = alongX ? across : mid;
        this.batch.box('wall', PAINT.white, x, top + h / 2 - 0.02, z, alongX ? len : w, h - 0.04, alongX ? w : len, 0.03);
        // Coping stones, slightly proud of the wall, with a joint every few metres.
        const pieces = Math.max(1, Math.round(len / 3.2));
        for (let i = 0; i < pieces; i++) {
          const m = a + ((i + 0.5) / pieces) * len;
          const l = len / pieces - 0.015;
          this.batch.box(
            'wall', PAINT.plaster,
            alongX ? m : across, top + h - 0.045, alongX ? across : m,
            alongX ? l : w + 0.1, 0.09, alongX ? w + 0.1 : l, 0.02,
          );
        }
        this.world.add({
          x, z, sx: alongX ? len : w, sz: alongX ? w : len, bottom: top - 0.2, top: top + h,
          vault: false, mantle: false, wallRun: false, tag: 'parapet',
        });
      }
    }
  }
}
