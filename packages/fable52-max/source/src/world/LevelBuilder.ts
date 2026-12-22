/**
 * Helpers for authoring a level as plain data.
 *
 * Every helper emits *both* collision solids and visuals from the same numbers, so what
 * the player sees is always exactly what they collide with. Props are composed from
 * three visual primitives only (box, cylinder, decal), which the renderer merges into a
 * handful of meshes.
 */
import { SolidFlags } from './CollisionWorld.ts';
import type {
  Beacon,
  BoxVisual,
  Checkpoint,
  CheckpointLine,
  CourseBounds,
  DecalKind,
  DecalVisual,
  FacadeStyle,
  FinishZone,
  HintZone,
  LevelData,
  MaterialId,
  SolidDef,
  Visual,
  ZipLine,
} from './LevelTypes.ts';

export type Side = 'north' | 'south' | 'east' | 'west';

export interface Roof {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  top: number;
}

export interface BoxOptions {
  flags?: number;
  /** Set to false for purely visual geometry (must be out of the player's reach). */
  solid?: boolean;
  ao?: boolean;
  topMat?: MaterialId;
  tint?: number;
  noBottom?: boolean;
}

/** How far down building bodies extend; far below the haze layer. */
export const BUILDING_BOTTOM = -170;

const PROP = SolidFlags.NoWallRun;

export class LevelBuilder {
  readonly solids: SolidDef[] = [];
  readonly visuals: Visual[] = [];
  readonly checkpoints: Checkpoint[] = [];
  readonly hints: HintZone[] = [];
  readonly ziplines: ZipLine[] = [];
  readonly beacons: Beacon[] = [];
  readonly checkpointLines: CheckpointLine[] = [];
  readonly courseRoofs: CourseBounds[] = [];
  finish: FinishZone | null = null;

  // ------------------------------------------------------------------- primitives

  solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags = 0): void {
    this.solids.push({
      minX: Math.min(x0, x1),
      minY: Math.min(y0, y1),
      minZ: Math.min(z0, z1),
      maxX: Math.max(x0, x1),
      maxY: Math.max(y0, y1),
      maxZ: Math.max(z0, z1),
      flags,
    });
  }

  /** A box that is both drawn and solid (unless `solid: false`). */
  box(
    mat: MaterialId,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    opts: BoxOptions = {},
  ): BoxVisual {
    const v: BoxVisual = {
      kind: 'box',
      mat,
      minX: Math.min(x0, x1),
      minY: Math.min(y0, y1),
      minZ: Math.min(z0, z1),
      maxX: Math.max(x0, x1),
      maxY: Math.max(y0, y1),
      maxZ: Math.max(z0, z1),
    };
    if (opts.ao) v.ao = true;
    if (opts.topMat) v.topMat = opts.topMat;
    if (opts.tint !== undefined) v.tint = opts.tint;
    if (opts.noBottom) v.noBottom = true;
    this.visuals.push(v);
    if (opts.solid !== false) this.solid(x0, y0, z0, x1, y1, z1, opts.flags ?? 0);
    return v;
  }

  /** Visual-only box. Use only where the player cannot touch it. */
  deco(mat: MaterialId, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tint?: number): void {
    this.box(mat, x0, y0, z0, x1, y1, z1, { solid: false, tint });
  }

  cyl(
    mat: MaterialId,
    x: number,
    y: number,
    z: number,
    radius: number,
    length: number,
    axis: 'x' | 'y' | 'z',
    segments = 14,
    caps = true,
  ): void {
    this.visuals.push({ kind: 'cylinder', mat, x, y, z, radius, length, axis, segments, caps });
  }

  decal(
    decal: DecalKind,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    facing: DecalVisual['facing'],
    color: string,
    extra: Partial<DecalVisual> = {},
  ): void {
    this.visuals.push({ kind: 'decal', decal, x, y, z, w, h, facing, color, ...extra });
  }

  // -------------------------------------------------------------------- buildings

  /**
   * A building: one tall solid box with a facade and a roof. `course` roofs are
   * registered so the background city keeps its distance from them.
   */
  building(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    top: number,
    facade: FacadeStyle,
    opts: { roof?: MaterialId; course?: boolean; flags?: number; tint?: number } = {},
  ): Roof {
    const r: Roof = {
      x0: Math.min(x0, x1),
      z0: Math.min(z0, z1),
      x1: Math.max(x0, x1),
      z1: Math.max(z0, z1),
      top,
    };
    const v = this.box(facade, r.x0, BUILDING_BOTTOM, r.z0, r.x1, top, r.z1, {
      topMat: opts.roof ?? 'roof',
      noBottom: true,
      flags: opts.flags ?? 0,
      tint: opts.tint,
    });
    v.facade = true;
    if (opts.course) this.courseRoofs.push({ minX: r.x0, minZ: r.z0, maxX: r.x1, maxZ: r.z1, topY: top });
    return r;
  }

  /**
   * Low perimeter wall along one side of a roof, between `from` and `to` (coordinates
   * along the edge: X for north/south sides, Z for east/west sides).
   */
  parapet(r: Roof, side: Side, from: number, to: number, height = 0.45, thick = 0.3): void {
    if (to - from < 0.05) return;
    const y0 = r.top;
    const y1 = r.top + height;
    let bx0: number;
    let bz0: number;
    let bx1: number;
    let bz1: number;
    if (side === 'north') {
      [bx0, bx1, bz0, bz1] = [from, to, r.z0, r.z0 + thick];
    } else if (side === 'south') {
      [bx0, bx1, bz0, bz1] = [from, to, r.z1 - thick, r.z1];
    } else if (side === 'west') {
      [bx0, bx1, bz0, bz1] = [r.x0, r.x0 + thick, from, to];
    } else {
      [bx0, bx1, bz0, bz1] = [r.x1 - thick, r.x1, from, to];
    }
    // The coping strip is the top 4 cm, so the solid top is exactly what is drawn.
    this.box('wall', bx0, y0, bz0, bx1, y1 - 0.04, bz1, { solid: false, ao: true });
    this.deco('trim', bx0 - 0.02, y1 - 0.04, bz0 - 0.02, bx1 + 0.02, y1, bz1 + 0.02);
    this.solid(bx0, y0, bz0, bx1, y1, bz1, PROP);
  }

  /**
   * Parapets around a whole roof, leaving the listed openings free.
   * Each opening is [side, from, to].
   */
  parapets(r: Roof, openings: Array<[Side, number, number]> = [], height = 0.45, thick = 0.3): void {
    const sides: Side[] = ['north', 'south', 'east', 'west'];
    for (const side of sides) {
      const alongX = side === 'north' || side === 'south';
      // East/west runs stop short of the corners so the boxes never overlap.
      const lo = alongX ? r.x0 : r.z0 + thick;
      const hi = alongX ? r.x1 : r.z1 - thick;
      const cuts = openings
        .filter((o) => o[0] === side)
        .map((o) => [Math.max(lo, Math.min(o[1], o[2])), Math.min(hi, Math.max(o[1], o[2]))] as [number, number])
        .sort((a, b) => a[0] - b[0]);
      let cursor = lo;
      for (const [a, b] of cuts) {
        if (a > cursor) this.parapet(r, side, cursor, a, height, thick);
        cursor = Math.max(cursor, b);
      }
      if (hi > cursor) this.parapet(r, side, cursor, hi, height, thick);
    }
  }

  /** Thin steel railing: vaultable, not wall-runnable. Axis aligned between two points. */
  railing(x0: number, z0: number, x1: number, z1: number, y: number, height = 1.05): void {
    const t = 0.06;
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const a0 = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
    const a1 = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
    const c = alongX ? z0 : x0;
    const bx = (a: number, b: number, y0: number, y1: number, half: number): void => {
      if (alongX) this.deco('dark', a, y0, c - half, b, y1, c + half);
      else this.deco('dark', c - half, y0, a, c + half, y1, b);
    };
    bx(a0, a1, y + height - 0.05, y + height, t / 2 + 0.01);
    bx(a0, a1, y + height * 0.5 - 0.02, y + height * 0.5 + 0.02, t / 2 - 0.01);
    const count = Math.max(1, Math.round((a1 - a0) / 1.6));
    for (let i = 0; i <= count; i++) {
      const p = a0 + ((a1 - a0) * i) / count;
      bx(p - 0.03, p + 0.03, y, y + height, t / 2);
    }
    if (alongX) this.solid(a0, y, c - t / 2, a1, y + height, c + t / 2, PROP);
    else this.solid(c - t / 2, y, a0, c + t / 2, y + height, a1, PROP);
  }

  // ------------------------------------------------------------------------ props

  /** Soft dark skirt on the floor around an object: cheap fake ambient occlusion. */
  contactShadow(x0: number, z0: number, x1: number, z1: number, y: number, spread = 0.55, opacity = 0.42): void {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    // `variant` carries the width of the soft border in centimetres.
    this.decal('shadow', cx, y + 0.012, cz, Math.abs(x1 - x0) + spread * 2, Math.abs(z1 - z0) + spread * 2, 'up', '#1b2a44', {
      opacity,
      variant: Math.round(spread * 100),
    });
  }

  /** Rooftop air-conditioning unit. `redTop` marks it as a vault target. */
  acUnit(x0: number, z0: number, x1: number, z1: number, y: number, h: number, redTop = false): void {
    const ax0 = Math.min(x0, x1);
    const ax1 = Math.max(x0, x1);
    const az0 = Math.min(z0, z1);
    const az1 = Math.max(z0, z1);
    const top = y + h;
    this.box('unit', ax0, y + 0.08, az0, ax1, top, az1, { ao: true, solid: false });
    // Skid rails underneath.
    this.deco('dark', ax0 + 0.08, y, az0 + 0.1, ax1 - 0.08, y + 0.08, az0 + 0.24);
    this.deco('dark', ax0 + 0.08, y, az1 - 0.24, ax1 - 0.08, y + 0.08, az1 - 0.1);
    const capH = redTop ? 0.06 : 0;
    if (redTop) this.deco('red', ax0 - 0.03, top, az0 - 0.03, ax1 + 0.03, top + capH, az1 + 0.03);
    this.solid(ax0, y, az0, ax1, top + capH, az1, PROP);

    // Fans on top, grilles on the long sides.
    const w = ax1 - ax0;
    const d = az1 - az0;
    const long = Math.max(w, d);
    const short = Math.min(w, d);
    const fans = Math.max(1, Math.floor(long / (short * 1.05)));
    const fr = Math.min(short * 0.36, 0.55);
    for (let i = 0; i < fans; i++) {
      const f = (i + 0.5) / fans;
      const fx = w >= d ? ax0 + w * f : (ax0 + ax1) / 2;
      const fz = w >= d ? (az0 + az1) / 2 : az0 + d * f;
      if (!redTop) {
        this.cyl('dark', fx, top + 0.012, fz, fr, 0.024, 'y', 16);
        this.cyl('metal', fx, top + 0.02, fz, fr * 0.28, 0.04, 'y', 10);
      }
    }
    const gh = Math.min(h * 0.5, 0.6);
    const gy = y + 0.08 + (h - 0.08) * 0.5;
    if (w >= d) {
      this.decal('panel', (ax0 + ax1) / 2, gy, az1 + 0.004, w * 0.8, gh, 'south', '#39424d', { variant: 1 });
      this.decal('panel', (ax0 + ax1) / 2, gy, az0 - 0.004, w * 0.8, gh, 'north', '#39424d', { variant: 1 });
    } else {
      this.decal('panel', ax1 + 0.004, gy, (az0 + az1) / 2, d * 0.8, gh, 'east', '#39424d', { variant: 1 });
      this.decal('panel', ax0 - 0.004, gy, (az0 + az1) / 2, d * 0.8, gh, 'west', '#39424d', { variant: 1 });
    }
    this.contactShadow(ax0, az0, ax1, az1, y);
  }

  /**
   * A stairwell hut / plant room: a plain block with an optional door.
   * The door is a slightly proud panel so it catches light and shadow.
   */
  hut(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    h: number,
    door: { side: Side; offset?: number; mat?: MaterialId } | null = null,
    mat: MaterialId = 'wall',
  ): void {
    const ax0 = Math.min(x0, x1);
    const ax1 = Math.max(x0, x1);
    const az0 = Math.min(z0, z1);
    const az1 = Math.max(z0, z1);
    // The roof cap is the top 12 cm (with a small overhang), so the solid top is exactly
    // what is drawn: huts low enough to pull up onto can be stood on without sinking in.
    this.box(mat, ax0, y, az0, ax1, y + h - 0.12, az1, { ao: true, solid: false });
    this.box('trim', ax0 - 0.08, y + h - 0.12, az0 - 0.08, ax1 + 0.08, y + h, az1 + 0.08, { solid: false, topMat: 'roofGray' });
    this.solid(ax0, y, az0, ax1, y + h, az1);
    this.contactShadow(ax0, az0, ax1, az1, y, 0.8, 0.5);
    if (door) {
      const off = door.offset ?? 0;
      const dm = door.mat ?? 'red';
      const dw = 1.1;
      const dh = 2.1;
      const p = 0.05;
      if (door.side === 'north' || door.side === 'south') {
        const cx = (ax0 + ax1) / 2 + off;
        const z = door.side === 'north' ? az0 : az1;
        const s = door.side === 'north' ? -1 : 1;
        this.deco(dm, cx - dw / 2, y + 0.02, z, cx + dw / 2, y + dh, z + s * p);
        this.deco('trim', cx - dw / 2 - 0.08, y, z, cx + dw / 2 + 0.08, y + dh + 0.08, z + s * (p - 0.02));
        this.deco('dark', cx + dw / 2 - 0.2, y + 0.98, z + s * p, cx + dw / 2 - 0.08, y + 1.06, z + s * (p + 0.05));
      } else {
        const cz = (az0 + az1) / 2 + off;
        const x = door.side === 'west' ? ax0 : ax1;
        const s = door.side === 'west' ? -1 : 1;
        this.deco(dm, x, y + 0.02, cz - dw / 2, x + s * p, y + dh, cz + dw / 2);
        this.deco('trim', x, y, cz - dw / 2 - 0.08, x + s * (p - 0.02), y + dh + 0.08, cz + dw / 2 + 0.08);
        this.deco('dark', x + s * p, y + 0.98, cz + dw / 2 - 0.2, x + s * (p + 0.05), y + 1.06, cz + dw / 2 - 0.08);
      }
    }
  }

  /** Cylindrical water tank on a steel frame. */
  waterTank(x: number, z: number, y: number, radius: number, height: number): void {
    const leg = 0.9;
    const r = radius;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const lx = x + sx * r * 0.62;
      const lz = z + sz * r * 0.62;
      this.deco('dark', lx - 0.07, y, lz - 0.07, lx + 0.07, y + leg, lz + 0.07);
    }
    this.deco('dark', x - r * 0.75, y + leg - 0.1, z - r * 0.75, x + r * 0.75, y + leg, z + r * 0.75);
    this.cyl('unit', x, y + leg + height / 2, z, r, height, 'y', 20);
    this.cyl('trim', x, y + leg + height + 0.06, z, r * 1.04, 0.12, 'y', 20);
    this.cyl('trim', x, y + leg + height * 0.33, z, r * 1.015, 0.07, 'y', 20, false);
    this.cyl('trim', x, y + leg + height * 0.66, z, r * 1.015, 0.07, 'y', 20, false);
    this.solid(x - r * 0.9, y, z - r * 0.9, x + r * 0.9, y + leg + height + 0.12, z + r * 0.9, PROP);
    this.contactShadow(x - r * 0.7, z - r * 0.7, x + r * 0.7, z + r * 0.7, y, 0.7, 0.3);
  }

  /** Small mushroom vent. */
  ventCap(x: number, z: number, y: number, radius = 0.22, height = 0.55): void {
    this.cyl('metal', x, y + height / 2, z, radius * 0.7, height, 'y', 10);
    this.cyl('metal', x, y + height + 0.06, z, radius * 1.25, 0.14, 'y', 12);
    this.solid(x - radius, y, z - radius, x + radius, y + height + 0.13, z + radius, PROP);
    this.contactShadow(x - radius, z - radius, x + radius, z + radius, y, 0.3, 0.35);
  }

  /** Raised bed with a clipped hedge: a soft green accent, and a vaultable obstacle. */
  planter(x0: number, z0: number, x1: number, z1: number, y: number, hedge = 0.5): void {
    const ax0 = Math.min(x0, x1);
    const ax1 = Math.max(x0, x1);
    const az0 = Math.min(z0, z1);
    const az1 = Math.max(z0, z1);
    this.box('planter', ax0, y, az0, ax1, y + 0.5, az1, { ao: true, solid: false });
    this.deco('hedge', ax0 + 0.12, y + 0.5, az0 + 0.12, ax1 - 0.12, y + 0.5 + hedge, az1 - 0.12);
    this.solid(ax0, y, az0, ax1, y + 0.5 + hedge, az1, PROP);
    this.contactShadow(ax0, az0, ax1, az1, y);
  }

  /** Low table of solar panels. */
  solarTable(x0: number, z0: number, x1: number, z1: number, y: number): void {
    const ax0 = Math.min(x0, x1);
    const ax1 = Math.max(x0, x1);
    const az0 = Math.min(z0, z1);
    const az1 = Math.max(z0, z1);
    const h = 0.62;
    for (const lx of [ax0 + 0.15, ax1 - 0.15]) {
      for (const lz of [az0 + 0.15, az1 - 0.15]) {
        this.deco('dark', lx - 0.04, y, lz - 0.04, lx + 0.04, y + h - 0.06, lz + 0.04);
      }
    }
    this.box('metal', ax0, y + h - 0.06, az0, ax1, y + h, az1, { solid: false, topMat: 'solar' });
    this.solid(ax0, y, az0, ax1, y + h, az1, PROP);
    this.contactShadow(ax0, az0, ax1, az1, y, 0.4, 0.3);
  }

  /** Flush skylight: a low glazed box. */
  skylight(x0: number, z0: number, x1: number, z1: number, y: number): void {
    const ax0 = Math.min(x0, x1);
    const ax1 = Math.max(x0, x1);
    const az0 = Math.min(z0, z1);
    const az1 = Math.max(z0, z1);
    this.box('trim', ax0, y, az0, ax1, y + 0.28, az1, { topMat: 'solar', ao: true, flags: PROP | SolidFlags.Glass });
    this.contactShadow(ax0, az0, ax1, az1, y, 0.35, 0.3);
  }

  /** Thin antenna mast (visual), with a tiny solid base. */
  antenna(x: number, z: number, y: number, height: number): void {
    this.box('dark', x - 0.2, y, z - 0.2, x + 0.2, y + 0.3, z + 0.2, { flags: PROP });
    this.cyl('dark', x, y + 0.3 + height / 2, z, 0.045, height, 'y', 6);
    this.deco('dark', x - 0.6, y + height * 0.72, z - 0.02, x + 0.6, y + height * 0.72 + 0.04, z + 0.02);
    this.deco('dark', x - 0.02, y + height * 0.86, z - 0.4, x + 0.02, y + height * 0.86 + 0.04, z + 0.4);
    this.deco('red', x - 0.07, y + 0.3 + height, z - 0.07, x + 0.07, y + 0.44 + height, z + 0.07);
    this.solid(x - 0.06, y + 0.3, z - 0.06, x + 0.06, y + 0.3 + height, z + 0.06, PROP | SolidFlags.NoClimb);
  }

  /**
   * Billboard on two posts. The panel sits above reach, so only the posts are solid.
   * `axis` is the direction the panel spans.
   */
  billboard(
    x: number,
    z: number,
    y: number,
    width: number,
    height: number,
    axis: 'x' | 'z',
    variant: number,
    clearance = 3.7,
  ): void {
    const half = width / 2;
    const t = 0.14;
    const y0 = y + clearance;
    const y1 = y0 + height;
    for (const s of [-0.72, 0.72]) {
      const px = axis === 'x' ? x + half * s : x;
      const pz = axis === 'x' ? z : z + half * s;
      this.box('dark', px - 0.11, y, pz - 0.11, px + 0.11, y1 - 0.1, pz + 0.11, { flags: PROP | SolidFlags.NoClimb });
    }
    if (axis === 'x') {
      this.deco('trim', x - half, y0, z - t, x + half, y1, z + t);
      this.decal('poster', x, (y0 + y1) / 2, z + t + 0.006, width - 0.3, height - 0.3, 'south', '#ffffff', { variant });
      this.decal('poster', x, (y0 + y1) / 2, z - t - 0.006, width - 0.3, height - 0.3, 'north', '#ffffff', { variant: variant + 1 });
    } else {
      this.deco('trim', x - t, y0, z - half, x + t, y1, z + half);
      this.decal('poster', x + t + 0.006, (y0 + y1) / 2, z, width - 0.3, height - 0.3, 'east', '#ffffff', { variant });
      this.decal('poster', x - t - 0.006, (y0 + y1) / 2, z, width - 0.3, height - 0.3, 'west', '#ffffff', { variant: variant + 1 });
    }
  }

  /**
   * A multi-tier pipe rack spanning a roof: the slide obstacle. The lowest tier leaves
   * `clearance` of headroom (enough to slide, not to stand) and the rack is tall enough
   * that it cannot be climbed over.
   *
   * `travel` is the axis the player moves along; the rack spans [s0, s1] across it and
   * occupies [d0, d1] along it.
   */
  pipeRack(travel: 'x' | 'z', d0: number, d1: number, s0: number, s1: number, y: number, clearance = 1.15): void {
    const a0 = Math.min(d0, d1);
    const a1 = Math.max(d0, d1);
    const b0 = Math.min(s0, s1);
    const b1 = Math.max(s0, s1);
    const top = y + 3.8;
    const bx = (
      mat: MaterialId,
      da: number,
      db: number,
      sa: number,
      sb: number,
      ya: number,
      yb: number,
      solid = false,
      flags = 0,
    ): void => {
      if (travel === 'x') this.box(mat, da, ya, sa, db, yb, sb, { solid, flags });
      else this.box(mat, sa, ya, da, sb, yb, db, { solid, flags });
    };
    const depth = a1 - a0;
    const leg = 0.5;
    // End frames (solid, full height) - the gap between them is the slide lane.
    bx('dark', a0 + 0.05, a1 - 0.05, b0, b0 + leg, y, top, true, PROP | SolidFlags.NoClimb);
    bx('dark', a0 + 0.05, a1 - 0.05, b1 - leg, b1, y, top, true, PROP | SolidFlags.NoClimb);
    // Lowest tier: the red duct you slide under.
    const ductTop = y + clearance + 0.78;
    bx('red', a0, a1, b0 + leg, b1 - leg, y + clearance, ductTop);
    // Flanges on the duct.
    const span = b1 - b0 - leg * 2;
    const flanges = Math.max(2, Math.round(span / 2.6));
    for (let i = 1; i < flanges; i++) {
      const p = b0 + leg + (span * i) / flanges;
      bx('trim', a0 - 0.04, a1 + 0.04, p - 0.05, p + 0.05, y + clearance - 0.03, ductTop + 0.03);
    }
    // Middle tier: pipes.
    const pipes = depth > 2.5 ? 4 : depth > 1.6 ? 3 : 2;
    for (let i = 0; i < pipes; i++) {
      const p = a0 + (depth * (i + 0.5)) / pipes;
      const rad = Math.min(0.2, (depth / pipes) * 0.36);
      const cy = ductTop + 0.38;
      if (travel === 'x') this.cyl(i % 2 ? 'metal' : 'unit', p, cy, (b0 + b1) / 2, rad, b1 - b0 - leg * 2, 'z', 12, false);
      else this.cyl(i % 2 ? 'metal' : 'unit', (b0 + b1) / 2, cy, p, rad, b1 - b0 - leg * 2, 'x', 12, false);
    }
    // Upper tier: cable tray and header beam.
    bx('dark', a0 + depth * 0.15, a1 - depth * 0.15, b0 + leg, b1 - leg, ductTop + 0.86, ductTop + 1.0);
    bx('metal', a0, a1, b0 + leg, b1 - leg, top - 0.26, top);
    // One solid for everything above the slide lane.
    if (travel === 'x') this.solid(a0, y + clearance, b0 + leg, a1, top, b1 - leg, PROP | SolidFlags.Metal);
    else this.solid(b0 + leg, y + clearance, a0, b1 - leg, top, a1, PROP | SolidFlags.Metal);
    // Painted guide on the floor in front of the lane.
    if (travel === 'x') this.contactShadow(a0, b0, a1, b1, y, 0.5, 0.35);
    else this.contactShadow(b0, a0, b1, a1, y, 0.5, 0.35);
  }

  /** Pipe lying along a roof (stepped over without slowing down). */
  floorPipe(mat: MaterialId, x0: number, z0: number, x1: number, z1: number, y: number, radius = 0.11): void {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const cy = y + radius + 0.06;
    this.cyl(mat, cx, cy, cz, radius, len, alongX ? 'x' : 'z', 10);
    const n = Math.max(2, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) {
      const p = -len / 2 + 0.15 + ((len - 0.3) * i) / n;
      if (alongX) this.deco('dark', cx + p - 0.05, y, cz - radius - 0.03, cx + p + 0.05, cy, cz + radius + 0.03);
      else this.deco('dark', cx - radius - 0.03, y, cz + p - 0.05, cx + radius + 0.03, cy, cz + p + 0.05);
    }
    if (alongX) this.solid(cx - len / 2, y, cz - radius, cx + len / 2, y + radius * 2 + 0.06, cz + radius, PROP);
    else this.solid(cx - radius, y, cz - len / 2, cx + radius, y + radius * 2 + 0.06, cz + len / 2, PROP);
  }

  // ------------------------------------------------------------------ gameplay data

  checkpoint(
    section: number,
    name: string,
    area: { x0: number; z0: number; x1: number; z1: number; y: number },
    spawn: { x: number; z: number; yaw: number },
    killY: number,
  ): Checkpoint {
    const previous = this.checkpoints[this.checkpoints.length - 1];
    const cp: Checkpoint = {
      index: this.checkpoints.length,
      section,
      name,
      startsSection: !previous || previous.section !== section,
      minX: Math.min(area.x0, area.x1),
      minZ: Math.min(area.z0, area.z1),
      maxX: Math.max(area.x0, area.x1),
      maxZ: Math.max(area.z0, area.z1),
      minY: area.y - 0.5,
      maxY: area.y + 7,
      spawnX: spawn.x,
      spawnY: area.y,
      spawnZ: spawn.z,
      spawnYaw: spawn.yaw,
      killY,
    };
    this.checkpoints.push(cp);
    return cp;
  }

  hint(id: string, text: string, x0: number, z0: number, x1: number, z1: number, y: number): void {
    this.hints.push({
      id,
      text,
      minX: Math.min(x0, x1),
      minZ: Math.min(z0, z1),
      maxX: Math.max(x0, x1),
      maxZ: Math.max(z0, z1),
      minY: y - 1,
      maxY: y + 6,
    });
  }

  build(name: string, flyPath: number[], sunDir: [number, number, number]): LevelData {
    if (!this.finish) throw new Error('Level has no finish zone');
    const len = Math.hypot(sunDir[0], sunDir[1], sunDir[2]);
    return {
      name,
      solids: this.solids,
      visuals: this.visuals,
      checkpoints: this.checkpoints,
      hints: this.hints,
      ziplines: this.ziplines,
      beacons: this.beacons,
      checkpointLines: this.checkpointLines,
      finish: this.finish,
      courseRoofs: this.courseRoofs,
      flyPath,
      sunDir: [sunDir[0] / len, sunDir[1] / len, sunDir[2] / len],
    };
  }
}
