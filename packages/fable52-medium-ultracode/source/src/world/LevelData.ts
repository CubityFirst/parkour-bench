/**
 * The hand-designed ROOFTOP FLOW level as pure data (no Three.js - runs under Node for tests).
 *
 * Layout conventions used in this file:
 *  - The route heads "north" = -Z. Roof edges are named by compass side:
 *      'n' = min Z (direction of travel), 's' = max Z, 'w' = min X, 'e' = max X.
 *  - Every building is a roof slab (`roof:<key>`) on top of a tall body (`body:<key>`) that
 *    reaches down to LEVEL_GROUND_Y, so rooftops read as the tops of towers.
 *  - Low parapet lips (0.25 m, below the 0.32 m step height) never block movement and are
 *    left off every jump / landing edge.
 *  - The accent material is used ONLY for traversal guidance.
 */
import type {
  BoxDef,
  CheckpointDef,
  HintZone,
  LevelData,
  SurfaceKind,
  TriggerBox,
  Vec3Tuple,
} from '../core/types';

/** Street level - the base of every tower. */
export const LEVEL_GROUND_Y = -60;
/** Thickness of the roof slab that caps each building body. */
export const ROOF_SLAB_THICKNESS = 1.0;

const PARAPET_HEIGHT = 0.25;
const PARAPET_THICKNESS = 0.3;
/** Clear height under every slide duct (slide collider 0.9 m fits, standing 1.8 m does not). */
const DUCT_CLEARANCE = 1.2;
const DUCT_THICKNESS = 0.8;

/* ------------------------------------------------------------------ */
/* Visual-only dressing that is not box shaped (consumed by Level.ts)   */
/* ------------------------------------------------------------------ */

export interface PipeDef {
  from: Vec3Tuple;
  to: Vec3Tuple;
  radius: number;
  /** true = flow-line emerald guide pipe, false = plain metal conduit. */
  accent: boolean;
}

export interface AntennaDef {
  base: Vec3Tuple;
  height: number;
}

/** A row of painted chevrons on a roof, pointing along `yaw` (same yaw convention as the player). */
export interface ArrowDef {
  position: Vec3Tuple;
  yaw: number;
  /** Number of chevrons in the row. */
  count: number;
  /** Chevron width in metres. */
  scale: number;
}

export interface LevelDressing {
  pipes: PipeDef[];
  antennas: AntennaDef[];
  arrows: ArrowDef[];
}

/* ------------------------------------------------------------------ */
/* Builder                                                              */
/* ------------------------------------------------------------------ */

type Edge = 'n' | 's' | 'w' | 'e';

interface RoofRect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

class LevelBuilder {
  readonly boxes: BoxDef[] = [];
  readonly pipes: PipeDef[] = [];
  readonly antennas: AntennaDef[] = [];
  readonly arrows: ArrowDef[] = [];
  private readonly roofs = new Map<string, RoofRect>();

  /** Adds a box given by its extents on each axis (order of each pair does not matter). */
  span(
    xa: number,
    xb: number,
    ya: number,
    yb: number,
    za: number,
    zb: number,
    material: SurfaceKind,
    extra: Partial<BoxDef> = {},
  ): BoxDef {
    const def: BoxDef = {
      ...extra,
      center: [(xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2],
      size: [Math.abs(xb - xa), Math.abs(yb - ya), Math.abs(zb - za)],
      material,
    };
    this.boxes.push(def);
    return def;
  }

  /** Non-colliding dressing box. */
  visual(
    xa: number,
    xb: number,
    ya: number,
    yb: number,
    za: number,
    zb: number,
    material: SurfaceKind,
    castShadow = false,
  ): void {
    this.span(xa, xb, ya, yb, za, zb, material, { collide: false, castShadow });
  }

  /** Flat painted marking lying on a roof. */
  paint(xa: number, xb: number, za: number, zb: number, top: number): void {
    this.visual(xa, xb, top - 0.02, top + 0.05, za, zb, 'accent');
  }

  roof(key: string): RoofRect {
    const r = this.roofs.get(key);
    if (!r) throw new Error(`Unknown roof "${key}"`);
    return r;
  }

  /** A tower: roof slab on a body reaching the street. */
  building(
    key: string,
    xa: number,
    xb: number,
    za: number,
    zb: number,
    top: number,
    body: SurfaceKind = 'wall',
    wallRun = false,
  ): RoofRect {
    const rect: RoofRect = {
      x0: Math.min(xa, xb),
      x1: Math.max(xa, xb),
      z0: Math.min(za, zb),
      z1: Math.max(za, zb),
      top,
    };
    this.roofs.set(key, rect);
    const slabBottom = top - ROOF_SLAB_THICKNESS;
    const flags: Partial<BoxDef> = wallRun ? { wallRun: true } : {};
    this.span(rect.x0, rect.x1, slabBottom, top, rect.z0, rect.z1, 'roof', { id: `roof:${key}`, ...flags });
    this.span(rect.x0, rect.x1, LEVEL_GROUND_Y, slabBottom, rect.z0, rect.z1, body, {
      id: `body:${key}`,
      ...flags,
    });
    return rect;
  }

  /** Resolves an edge segment [a,b] (world coordinate along the edge) to box extents `inset` metres deep. */
  private edgeStrip(
    r: RoofRect,
    edge: Edge,
    a: number | undefined,
    b: number | undefined,
    insetNear: number,
    insetFar: number,
  ): { xa: number; xb: number; za: number; zb: number } {
    if (edge === 'w' || edge === 'e') {
      const za = a ?? r.z0;
      const zb = b ?? r.z1;
      return edge === 'w'
        ? { xa: r.x0 + insetNear, xb: r.x0 + insetFar, za, zb }
        : { xa: r.x1 - insetFar, xb: r.x1 - insetNear, za, zb };
    }
    const xa = a ?? r.x0;
    const xb = b ?? r.x1;
    return edge === 'n'
      ? { xa, xb, za: r.z0 + insetNear, zb: r.z0 + insetFar }
      : { xa, xb, za: r.z1 - insetFar, zb: r.z1 - insetNear };
  }

  /** Low trim lip along a roof edge. Steppable, never placed on jump edges. */
  parapet(key: string, edge: Edge, a?: number, b?: number): void {
    const r = this.roof(key);
    const s = this.edgeStrip(r, edge, a, b, 0, PARAPET_THICKNESS);
    this.span(s.xa, s.xb, r.top, r.top + PARAPET_HEIGHT, s.za, s.zb, 'trim');
  }

  /** Two-bar metal railing standing on the parapet. Only for edges the route never crosses. */
  rail(key: string, edge: Edge, a?: number, b?: number): void {
    const r = this.roof(key);
    const bar = this.edgeStrip(r, edge, a, b, 0.12, 0.18);
    const flags: Partial<BoxDef> = { noMantle: true, vaultable: false };
    this.span(bar.xa, bar.xb, r.top + 1.07, r.top + 1.13, bar.za, bar.zb, 'metal', flags);
    this.span(bar.xa, bar.xb, r.top + 0.62, r.top + 0.67, bar.za, bar.zb, 'metal', flags);

    const alongZ = edge === 'w' || edge === 'e';
    const start = alongZ ? Math.min(bar.za, bar.zb) : Math.min(bar.xa, bar.xb);
    const end = alongZ ? Math.max(bar.za, bar.zb) : Math.max(bar.xa, bar.xb);
    const length = end - start;
    const segments = Math.max(1, Math.ceil(length / 2));
    for (let i = 0; i <= segments; i++) {
      const t = start + (length * i) / segments;
      const y0 = r.top + PARAPET_HEIGHT;
      const y1 = r.top + 1.07;
      if (alongZ) this.visual(bar.xa, bar.xb, y0, y1, t - 0.03, t + 0.03, 'metal', true);
      else this.visual(t - 0.03, t + 0.03, y0, y1, bar.za, bar.zb, 'metal', true);
    }
  }

  /** Parapet lip plus railing. */
  guard(key: string, edge: Edge, a?: number, b?: number): void {
    this.parapet(key, edge, a, b);
    this.rail(key, edge, a, b);
  }

  /** Painted accent strip marking a jump lip. */
  lip(key: string, edge: Edge, a: number, b: number, depth = 0.5): void {
    const r = this.roof(key);
    const s = this.edgeStrip(r, edge, a, b, 0, depth);
    this.paint(s.xa, s.xb, s.za, s.zb, r.top);
  }

  /** Stair-access hut with an accent door on the side that points along the route. */
  hut(xa: number, xb: number, za: number, zb: number, top: number, door: Edge, height = 2.8): void {
    const x0 = Math.min(xa, xb);
    const x1 = Math.max(xa, xb);
    const z0 = Math.min(za, zb);
    const z1 = Math.max(za, zb);
    const roofY = top + height;
    this.span(x0, x1, top, roofY, z0, z1, 'concrete');
    this.visual(x0 - 0.12, x1 + 0.12, roofY, roofY + 0.14, z0 - 0.12, z1 + 0.12, 'trim', true);

    const doorW = 1.1;
    const doorH = 2.1;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const canopyY = top + doorH + 0.12;
    if (door === 'n' || door === 's') {
      const face = door === 'n' ? z0 : z1;
      const out = door === 'n' ? -1 : 1;
      this.visual(cx - doorW / 2, cx + doorW / 2, top, top + doorH, face - 0.02 * out, face + 0.05 * out, 'accent');
      this.visual(cx - 0.8, cx + 0.8, canopyY, canopyY + 0.08, face, face + 0.55 * out, 'trim', true);
    } else {
      const face = door === 'w' ? x0 : x1;
      const out = door === 'w' ? -1 : 1;
      this.visual(face - 0.02 * out, face + 0.05 * out, top, top + doorH, cz - doorW / 2, cz + doorW / 2, 'accent');
      this.visual(face, face + 0.55 * out, canopyY, canopyY + 0.08, cz - 0.8, cz + 0.8, 'trim', true);
    }
  }

  /** Air-conditioning unit, min corner at (x, z). */
  ac(x: number, z: number, top: number, w = 1.6, d = 1.6, h = 1.15): void {
    this.span(x, x + w, top, top + h, z, z + d, 'metal');
    this.visual(x + 0.2, x + w - 0.2, top + h - 0.01, top + h + 0.04, z + 0.2, z + d - 0.2, 'dark');
  }

  /** Small roof vent centred on (x, z). */
  vent(x: number, z: number, top: number): void {
    this.span(x - 0.35, x + 0.35, top, top + 0.85, z - 0.35, z + 0.35, 'metal');
    this.visual(x - 0.42, x + 0.42, top + 0.85, top + 0.95, z - 0.42, z + 0.42, 'dark', true);
  }

  skylight(xa: number, xb: number, za: number, zb: number, top: number): void {
    const x0 = Math.min(xa, xb);
    const x1 = Math.max(xa, xb);
    const z0 = Math.min(za, zb);
    const z1 = Math.max(za, zb);
    this.span(x0, x1, top, top + 0.3, z0, z1, 'trim');
    this.span(x0 + 0.15, x1 - 0.15, top + 0.3, top + 0.4, z0 + 0.15, z1 - 0.15, 'glass', { castShadow: false });
  }

  waterTank(xa: number, xb: number, za: number, zb: number, top: number): void {
    const x0 = Math.min(xa, xb);
    const x1 = Math.max(xa, xb);
    const z0 = Math.min(za, zb);
    const z1 = Math.max(za, zb);
    this.span(x0, x1, top, top + 0.35, z0, z1, 'concrete');
    this.span(x0 + 0.15, x1 - 0.15, top + 0.35, top + 2.6, z0 + 0.15, z1 - 0.15, 'metal');
    this.visual(x0 + 0.05, x1 - 0.05, top + 2.6, top + 2.72, z0 + 0.05, z1 - 0.05, 'trim', true);
  }

  /**
   * Low dividing wall across a roof: vaultable (E) or jumpable. The accent section marks the line.
   */
  vaultWall(key: string, z: number, accentA: number, accentB: number, height = 0.95, depth = 0.6): void {
    const r = this.roof(key);
    const za = z - depth / 2;
    const zb = z + depth / 2;
    const a0 = Math.min(accentA, accentB);
    const a1 = Math.max(accentA, accentB);
    const flags: Partial<BoxDef> = { vaultable: true };
    if (a0 > r.x0) this.span(r.x0, a0, r.top, r.top + height, za, zb, 'concrete', flags);
    this.span(a0, a1, r.top, r.top + height, za, zb, 'accent', { ...flags, id: `vault:${key}` });
    if (a1 < r.x1) this.span(a1, r.x1, r.top, r.top + height, za, zb, 'concrete', flags);
  }

  /**
   * Ventilation duct bridging a roof (or a corridor) with DUCT_CLEARANCE under it: slide only.
   * The accent section marks the intended line; the duct cannot be mantled.
   */
  slideDuct(
    id: string,
    xa: number,
    xb: number,
    za: number,
    zb: number,
    top: number,
    accentA: number,
    accentB: number,
    legs: boolean,
  ): void {
    const x0 = Math.min(xa, xb);
    const x1 = Math.max(xa, xb);
    const a0 = Math.max(x0, Math.min(accentA, accentB));
    const a1 = Math.min(x1, Math.max(accentA, accentB));
    const y0 = top + DUCT_CLEARANCE;
    const y1 = y0 + DUCT_THICKNESS;
    const flags: Partial<BoxDef> = { noMantle: true, vaultable: false };
    if (a0 > x0) this.span(x0, a0, y0, y1, za, zb, 'metal', flags);
    this.span(a0, a1, y0, y1, za, zb, 'accent', { ...flags, id });
    if (a1 < x1) this.span(a1, x1, y0, y1, za, zb, 'metal', flags);
    if (legs) {
      this.span(x0, x0 + 0.4, top, y0, za, zb, 'metal', flags);
      this.span(x1 - 0.4, x1, top, y0, za, zb, 'metal', flags);
    }
    // Riser stack on one end so the duct reads as plant, not a floating beam.
    const zc = (Math.min(za, zb) + Math.max(za, zb)) / 2;
    this.span(x1 - 1.5, x1 - 0.5, y1, y1 + 0.7, zc - 0.5, zc + 0.5, 'metal', flags);
    this.visual(x1 - 1.6, x1 - 0.4, y1 + 0.7, y1 + 0.8, zc - 0.6, zc + 0.6, 'dark', true);
  }

  /** Horizontal pipe along Z with small support brackets down to `supportTop`. */
  pipeAlongZ(x: number, y: number, za: number, zb: number, radius: number, accent: boolean, supportTop?: number): void {
    this.pipes.push({ from: [x, y, za], to: [x, y, zb], radius, accent });
    if (supportTop === undefined) return;
    const z0 = Math.min(za, zb);
    const z1 = Math.max(za, zb);
    const count = Math.max(1, Math.round((z1 - z0) / 3.5));
    for (let i = 0; i <= count; i++) {
      const z = z0 + 0.3 + ((z1 - z0 - 0.6) * i) / count;
      this.visual(x - 0.04, x + 0.04, supportTop, y, z - 0.04, z + 0.04, 'metal', true);
    }
  }

  zone(xa: number, xb: number, za: number, zb: number, top: number, height = 4.5): TriggerBox {
    const y0 = top - 0.5;
    const y1 = top + height;
    return {
      center: [(xa + xb) / 2, (y0 + y1) / 2, (za + zb) / 2],
      size: [Math.abs(xb - xa), y1 - y0, Math.abs(zb - za)],
    };
  }
}

/* ------------------------------------------------------------------ */
/* The level                                                            */
/* ------------------------------------------------------------------ */

interface BuiltLevel {
  data: LevelData;
  dressing: LevelDressing;
  route: string[];
  wallRunCrossings: Array<[string, string]>;
}

function buildLevel(): BuiltLevel {
  const b = new LevelBuilder();
  const checkpoints: CheckpointDef[] = [];
  const hints: HintZone[] = [];
  /** Checkpoint triggers span the whole roof width and reach well above any jump or wall-run arc. */
  const CHECKPOINT_HEIGHT = 9;

  /* ============ SECTION 1 - TUTORIAL ROOF ============ */
  // One long roof with room to read each hint: vault wall, slide corridor, then the first gap.
  const A = b.building('A', -9, 9, 6, -46, 40);
  // The runner steps out of this stair hut: the door behind the spawn points down the route.
  b.hut(-2, 2, 2.4, 5.7, A.top, 'n');
  b.parapet('A', 's');
  b.rail('A', 's');
  b.guard('A', 'w', -27, 6);
  b.guard('A', 'e', -27, 6);
  b.guard('A', 'w', -46, -31);
  b.guard('A', 'e', -46, -31);
  // Grouped props, well off the centre line.
  b.ac(6.1, -2.9, A.top);
  b.ac(6.1, -5.1, A.top);
  b.skylight(-7.6, -4.6, -0.5, -3.5, A.top);
  b.skylight(-7.6, -4.6, -4.5, -7.5, A.top);
  b.vent(6.8, -18, A.top);
  b.vent(6.8, -20, A.top);
  // Vault: a low dividing wall across the roof, emerald where you should cross it.
  b.vaultWall('A', -13, -2.5, 2.5);
  // Slide: two plant rooms pinch the roof to a corridor bridged by a low duct.
  b.span(-9, -3, A.top, A.top + 4, -27, -31, 'concrete', { id: 'plant:A-west' });
  b.span(3, 9, A.top, A.top + 4, -27, -31, 'concrete', { id: 'plant:A-east' });
  b.visual(-9.1, -2.9, A.top + 4, A.top + 4.15, -26.9, -31.1, 'trim', true);
  b.visual(2.9, 9.1, A.top + 4, A.top + 4.15, -26.9, -31.1, 'trim', true);
  b.span(-3, 3, A.top + DUCT_CLEARANCE, A.top + DUCT_CLEARANCE + DUCT_THICKNESS, -28.2, -29.8, 'accent', {
    id: 'duct:A',
    noMantle: true,
    vaultable: false,
  });
  // Guide pipe along the west parapet, running into the plant room.
  b.pipeAlongZ(-8.4, A.top + 0.5, 1.5, -27, 0.09, true, A.top);
  b.lip('A', 'n', -4, 4);
  b.arrows.push({ position: [0, A.top, -40], yaw: 0, count: 3, scale: 1.6 });
  b.antennas.push({ base: [6, A.top + 4.15, -29], height: 4 });

  hints.push(
    { id: 'move', text: 'WASD - MOVE     MOUSE - LOOK', trigger: b.zone(-9, 9, 6, -2, A.top) },
    { id: 'sprint', text: 'SHIFT - SPRINT', trigger: b.zone(-9, 9, -2, -6.5, A.top) },
    { id: 'vault', text: 'E - VAULT THE LOW WALL', trigger: b.zone(-9, 9, -6.5, -13.6, A.top) },
    { id: 'slide', text: 'C / CTRL - SLIDE WHILE SPRINTING', trigger: b.zone(-9, 9, -16, -28.2, A.top) },
    { id: 'jump', text: 'SPACE - JUMP     HOLD FOR HEIGHT', trigger: b.zone(-9, 9, -32, -46, A.top) },
  );

  // Landing roof after the first short gap (3 m, 0.5 m down).
  const A2 = b.building('A2', -7, 7, -49, -65, 39.5);
  b.guard('A2', 'w');
  b.guard('A2', 'e');
  b.ac(4.9, -63, A2.top);
  b.ac(4.9, -60.8, A2.top);
  b.vent(-5.9, -61, A2.top);
  b.vent(-5.9, -63, A2.top);
  b.lip('A2', 'n', -4, 4);
  checkpoints.push({
    id: 'cp1',
    name: 'ROOFTOP JUMPS',
    position: [0, A2.top, -56],
    yaw: 0,
    trigger: b.zone(-7, 7, -49.2, -60, A2.top, CHECKPOINT_HEIGHT),
  });
  hints.push({
    id: 'restart',
    text: 'R - RESTART FROM CHECKPOINT',
    trigger: b.zone(-7, 7, -60, -65, A2.top),
  });

  /* ============ SECTION 2 - ROOFTOP JUMPS ============ */
  // B1: land, then turn left - the hut door and the lip strip point west.
  const B1 = b.building('B1', -6, 6, -69, -85, 38.5);
  b.guard('B1', 'e');
  b.guard('B1', 'n');
  b.parapet('B1', 'w', -72, -69);
  b.hut(2.5, 5.5, -81.3, -84.3, B1.top, 'w');
  b.lip('B1', 'w', -84, -73);
  b.arrows.push({ position: [-2.2, B1.top, -78.5], yaw: Math.PI / 2, count: 3, scale: 1.5 });

  // B2: 3.5 m west and 0.5 m up; the plank bridge leaves from its north edge.
  const B2 = b.building('B2', -21.5, -9.5, -72, -88, 39);
  b.guard('B2', 's');
  b.guard('B2', 'w');
  b.parapet('B2', 'e', -88, -85);
  // The gap in the railing is wider than the plank, so its ends never catch a runner on the plank.
  b.guard('B2', 'n', -21.5, -17);
  b.guard('B2', 'n', -14, -9.5);
  b.ac(-20.6, -75.8, B2.top);
  b.ac(-20.6, -78, B2.top);
  b.arrows.push({ position: [-15.5, B2.top, -83.5], yaw: 0, count: 2, scale: 1.3 });

  // Narrow emerald plank between two buildings.
  b.span(-16.2, -14.8, 38.75, 39, -88, -98, 'accent', { id: 'bridge:B2-B3' });
  b.visual(-16.05, -15.85, 38.4, 38.75, -87.9, -98.1, 'metal', true);
  b.visual(-15.15, -14.95, 38.4, 38.75, -87.9, -98.1, 'metal', true);

  const B3 = b.building('B3', -22.5, -8.5, -98, -114, 39);
  b.guard('B3', 's', -22.5, -17);
  b.guard('B3', 's', -14, -8.5);
  b.guard('B3', 'w');
  b.guard('B3', 'e');
  b.skylight(-21.4, -18.9, -101, -104, B3.top);
  b.skylight(-21.4, -18.9, -105, -108, B3.top);
  b.waterTank(-12.2, -9.6, -101, -103.6, B3.top);
  b.lip('B3', 'n', -19.5, -11.5);
  b.arrows.push({ position: [-15.5, B3.top, -109.5], yaw: 0, count: 3, scale: 1.6 });

  // B4: the long drop jump (4.5 m gap, 1.5 m down).
  const B4 = b.building('B4', -22, -9, -118.5, -134.5, 37.5);
  b.parapet('B4', 'w');
  b.parapet('B4', 'e');
  b.ac(-21.1, -125.6, B4.top);
  b.ac(-21.1, -127.8, B4.top);
  b.vent(-10.2, -125, B4.top);
  b.vent(-10.2, -127, B4.top);
  b.lip('B4', 'n', -19.5, -11.5);

  // B5: a short gap up onto a slightly higher roof (3.5 m gap, 0.7 m up).
  const B5 = b.building('B5', -22, -9, -138, -154, 38.2);
  b.guard('B5', 'w');
  b.guard('B5', 'e');
  b.hut(-12.4, -9.7, -148.5, -151.5, B5.top, 'w');
  // The next roof sits further west: the east half of this edge is fenced, the lip marks the rest.
  b.guard('B5', 'n', -15, -9);
  b.lip('B5', 'n', -21.5, -15.5);
  b.arrows.push({ position: [-18.5, B5.top, -149.5], yaw: 0, count: 3, scale: 1.5 });

  // B6: stepped 6 m west (4 m gap, 0.8 m down), then back east onto B7.
  const B6 = b.building('B6', -28, -15, -158, -174, 37.4);
  b.guard('B6', 'w');
  b.parapet('B6', 'e');
  b.ac(-27.1, -164.6, B6.top);
  b.ac(-27.1, -166.8, B6.top);
  b.guard('B6', 'n', -28, -22);
  b.lip('B6', 'n', -21.5, -15.5);
  b.arrows.push({ position: [-18.5, B6.top, -169.5], yaw: 0, count: 3, scale: 1.5 });

  // B7: 3.5 m gap, 0.5 m up. Checkpoint roof before the slide challenge.
  const B7 = b.building('B7', -22, -9, -177.5, -194, 37.9);
  b.guard('B7', 'w');
  b.guard('B7', 'e');
  b.vent(-10.2, -186, B7.top);
  b.vent(-10.2, -188, B7.top);
  b.lip('B7', 'n', -19.5, -12.5);
  checkpoints.push({
    id: 'cp2',
    name: 'SLIDE CHALLENGE',
    position: [-16, B7.top, -185],
    yaw: 0,
    trigger: b.zone(-22, -9, -177.7, -189, B7.top, CHECKPOINT_HEIGHT),
  });

  /* ============ SECTION 3 - SLIDE CHALLENGE ============ */
  // A long plant roof crossed edge-to-edge by six low ducts in three pairs: the only way through is under.
  const C = b.building('C', -22, -10, -198, -275, 37.2);
  b.parapet('C', 'w');
  b.parapet('C', 'e', -267, -198);
  const ducts: Array<[number, number]> = [
    [-209, -211],
    [-215, -217],
    [-226, -227.8],
    [-234, -236],
    [-245, -247],
    [-250.5, -252.5],
  ];
  ducts.forEach(([za, zb], i) => b.slideDuct(`duct:C${i + 1}`, C.x0, C.x1, za, zb, C.top, -18.5, -13.5, true));
  b.rail('C', 'w', -208.5, -198);
  b.rail('C', 'e', -208.5, -198);
  b.rail('C', 'w', -225.5, -217.5);
  b.rail('C', 'e', -225.5, -217.5);
  b.rail('C', 'w', -244.5, -236.5);
  b.rail('C', 'e', -244.5, -236.5);
  b.rail('C', 'w', -275, -253);
  b.pipeAlongZ(-21.45, C.top + 0.42, -198.4, -274.6, 0.07, false, C.top);
  hints.push({
    id: 'slide-chain',
    text: 'SLIDE UNDER THE DUCTS - KEEP YOUR SPEED',
    trigger: b.zone(-22, -10, -198, -209, C.top),
  });
  checkpoints.push({
    id: 'cp3',
    name: 'WALL RUN',
    position: [-14, C.top, -263],
    yaw: 0,
    trigger: b.zone(-22, -10, -258, -266, C.top, CHECKPOINT_HEIGHT),
  });

  /* ============ SECTION 4 - WALL RUN (wall on the right) ============ */
  // A taller service tower stands flush against the east edge; its emerald panel spans the gap.
  // It runs on past the whole landing roof, so a runner who rides the wall to the end comes
  // down on open roof beside it (no railing under the wall-run line).
  const W4 = b.building('W4', -10, 4, -267, -303, 46, 'concrete', true);
  b.visual(-10.04, -10, C.top - 4, C.top + 5, -267, -303, 'accent');
  b.pipeAlongZ(-10.14, C.top + 5.4, -267, -303, 0.1, true);
  b.pipeAlongZ(-10.14, C.top + 5.75, -267, -303, 0.1, true);
  b.paint(-10.6, -10, -268, -275, C.top);
  b.lip('C', 'n', -14, -10);
  b.arrows.push({ position: [-11.6, C.top, -270.5], yaw: 0, count: 3, scale: 1.3 });
  b.antennas.push({ base: [-3, W4.top, -280], height: 9 });
  hints.push({
    id: 'wallrun',
    text: 'JUMP INTO THE WALL TO WALL RUN, SPACE TO LEAP OFF',
    trigger: b.zone(-22, -10, -266, -275, C.top),
  });

  const D = b.building('D', -24, -10, -285.5, -303, 36.2);
  b.guard('D', 'w');
  b.hut(-23.5, -20.6, -288, -291, D.top, 'n');
  b.lip('D', 'n', -21, -13);
  b.arrows.push({ position: [-17, D.top, -299], yaw: 0, count: 2, scale: 1.5 });
  checkpoints.push({
    id: 'cp4',
    name: 'COMBINATION',
    position: [-16.5, D.top, -293],
    yaw: 0,
    trigger: b.zone(-24, -10, -285.7, -298, D.top, CHECKPOINT_HEIGHT),
  });

  /* ============ SECTION 5 - COMBINATION ============ */
  // Jump -> vault -> wall run on the LEFT -> slide -> climb up to the right.
  const E1 = b.building('E1', -23, -11, -307, -325, 35.7);
  b.guard('E1', 'e');
  b.parapet('E1', 'w', -317, -307);
  b.vaultWall('E1', -314, -23, -17);
  b.vent(-12.2, -318, E1.top);
  b.vent(-12.2, -320, E1.top);

  const W5 = b.building('W5', -37, -23, -317, -343, 44.5, 'concrete', true);
  b.visual(-23, -22.96, E1.top - 4, E1.top + 5, -317, -343, 'accent');
  b.pipeAlongZ(-22.86, E1.top + 5.4, -317, -343, 0.1, true);
  b.pipeAlongZ(-22.86, E1.top + 5.75, -317, -343, 0.1, true);
  b.paint(-23, -22.4, -318, -325, E1.top);
  b.lip('E1', 'n', -23, -19);
  b.arrows.push({ position: [-21.3, E1.top, -320.5], yaw: 0, count: 3, scale: 1.3 });
  b.antennas.push({ base: [-30, W5.top, -330], height: 8 });
  hints.push({
    id: 'combo',
    text: 'VAULT, THEN WALL RUN ON THE LEFT',
    trigger: b.zone(-23, -11, -307, -314, E1.top),
  });

  // E2: a long landing strip after the wall, then the slide duct, then the climb.
  const E2 = b.building('E2', -23, -9, -335, -363, 34.7);
  b.slideDuct('duct:E2', E2.x0, E2.x1, -347, -349, E2.top, -21, -15, true);
  b.guard('E2', 'e', -346.7, -335);
  b.guard('E2', 'e', -352, -349.3);
  b.guard('E2', 'w', -363, -349.3);
  b.guard('E2', 'n');
  b.ac(-20, -362.2, E2.top);
  b.ac(-17.9, -362.2, E2.top);
  b.ac(-15.8, -362.2, E2.top);

  // E3 rises 2 m above E2 along its east edge: the deliberate ledge climb.
  const E3 = b.building('E3', -9, 7, -352, -378, 36.7);
  b.visual(-9.04, -9, E3.top - 0.45, E3.top, -352.5, -361.5, 'accent');
  b.paint(-9, -8.5, -352.5, -361.5, E3.top);
  b.paint(-9.6, -9, -352.5, -361.5, E2.top);
  b.pipes.push(
    { from: [-9.09, E2.top, -352.4], to: [-9.09, E3.top + 0.05, -352.4], radius: 0.07, accent: true },
    { from: [-9.09, E2.top, -361.6], to: [-9.09, E3.top + 0.05, -361.6], radius: 0.07, accent: true },
  );
  b.arrows.push(
    { position: [-12.2, E2.top, -354.5], yaw: -Math.PI / 2, count: 2, scale: 1.4 },
    { position: [-12.2, E2.top, -359], yaw: -Math.PI / 2, count: 2, scale: 1.4 },
  );
  hints.push({
    id: 'climb',
    text: 'JUMP AT THE LEDGE TO CLIMB UP',
    trigger: b.zone(-18, -9, -349.3, -363, E2.top),
  });
  b.guard('E3', 's');
  b.guard('E3', 'e');
  b.guard('E3', 'w', -378, -363);
  // One more low wall on the way out: vault it and carry the speed into the final sprint.
  b.vaultWall('E3', -371, -5, 3);
  b.waterTank(3.3, 5.9, -354.4, -357, E3.top);
  b.hut(3, 5.9, -359.5, -362.5, E3.top, 'n');
  b.lip('E3', 'n', -5, 3);
  b.arrows.push({ position: [-1, E3.top, -374.5], yaw: 0, count: 2, scale: 1.6 });
  checkpoints.push({
    id: 'cp5',
    name: 'FINAL SPRINT',
    position: [-1, E3.top, -359],
    yaw: 0,
    trigger: b.zone(-9, 7, -352.3, -366, E3.top, CHECKPOINT_HEIGHT),
  });

  /* ============ SECTION 6 - FINAL SPRINT ============ */
  // Five fast jumps down a staggered staircase of roofs onto the finish roof. Each roof is
  // offset sideways from the last; the fenced part of every edge shows which way to lean.
  const F1 = b.building('F1', -8, 6, -382.5, -396, 35.2);
  b.parapet('F1', 'w');
  b.parapet('F1', 'e');
  b.vent(-6.9, -387, F1.top);
  b.vent(-6.9, -389, F1.top);
  b.guard('F1', 'n', -8, -3);
  b.lip('F1', 'n', -2.5, 5.5);
  b.arrows.push({ position: [1.5, F1.top, -392], yaw: 0, count: 2, scale: 1.5 });

  const F2 = b.building('F2', -3, 11, -401, -414, 33.2);
  b.parapet('F2', 'w');
  b.parapet('F2', 'e');
  b.ac(9, -408.3, F2.top);
  b.guard('F2', 'n', 6, 11);
  b.lip('F2', 'n', -2.5, 5.5);
  b.arrows.push({ position: [1.5, F2.top, -410], yaw: 0, count: 2, scale: 1.5 });

  const F3 = b.building('F3', -8, 6, -418.5, -431.5, 31.7);
  b.parapet('F3', 'w');
  b.parapet('F3', 'e');
  b.vent(4.9, -423, F3.top);
  b.vent(4.9, -425, F3.top);
  b.guard('F3', 'n', 0, 6);
  b.lip('F3', 'n', -7.5, -0.5);
  b.arrows.push({ position: [-4, F3.top, -427.5], yaw: 0, count: 2, scale: 1.5 });

  // F4: the one jump UP in the final sprint (4 m gap, 0.6 m up).
  const F4 = b.building('F4', -14, 0, -435.5, -448.5, 32.3);
  b.parapet('F4', 'w');
  b.parapet('F4', 'e');
  b.ac(-13.1, -442.3, F4.top);
  b.guard('F4', 'n', -14, -8);
  b.lip('F4', 'n', -7.5, -0.5);
  b.arrows.push({ position: [-4, F4.top, -444.5], yaw: 0, count: 2, scale: 1.5 });

  const F5 = b.building('F5', -8, 6, -453, -466, 31);
  b.parapet('F5', 'w');
  b.parapet('F5', 'e');
  b.vent(4.9, -458, F5.top);
  b.vent(4.9, -460, F5.top);
  b.lip('F5', 'n', -5, 3);

  const G = b.building('G', -14, 12, -470.5, -506, 30.2);
  b.guard('G', 'w');
  b.guard('G', 'e');
  b.guard('G', 'n');
  b.skylight(-12.6, -9.6, -476, -479, G.top);
  b.skylight(-12.6, -9.6, -480, -483, G.top);
  b.ac(8.9, -477.6, G.top);
  b.ac(8.9, -479.8, G.top);
  b.ac(8.9, -482, G.top);
  b.hut(-3.5, 1.5, -501, -505, G.top, 's', 3.1);
  b.arrows.push({ position: [-1, G.top, -477], yaw: 0, count: 3, scale: 1.8 });
  b.arrows.push({ position: [-1, G.top, -484], yaw: 0, count: 3, scale: 1.8 });
  // Finish arch: two pillars and a lintel, all emerald.
  const archZ0 = -490.5;
  const archZ1 = -489.5;
  b.span(-7.5, -6.5, G.top, G.top + 6.1, archZ0, archZ1, 'accent', { id: 'finish:pillar-w', noMantle: true, vaultable: false });
  b.span(4.5, 5.5, G.top, G.top + 6.1, archZ0, archZ1, 'accent', { id: 'finish:pillar-e', noMantle: true, vaultable: false });
  b.span(-7.5, 5.5, G.top + 6.1, G.top + 7, archZ0, archZ1, 'accent', { id: 'finish:lintel', noMantle: true });
  b.paint(-6.5, 4.5, -490.4, -489.6, G.top);
  const finish: TriggerBox = b.zone(G.x0, G.x1, -490, -493, G.top, 6.5);

  /* ============ NEIGHBOURING TOWERS (not part of the route) ============ */
  // Tall ones frame the route; low ones sit below killY so a fall onto them still respawns.
  b.building('T0', -11, 13, 12, 36, 52, 'wall');
  b.building('T1', 15, 33, -6, -34, 55, 'glass');
  b.building('T2', -30, -14, -10, -40, 19, 'wall');
  b.building('T3', 12, 28, -56, -84, 47, 'glass');
  b.building('T4', -4, 10, -96, -122, 17, 'wall');
  b.building('T5', -42, -27, -98, -128, 50, 'glass');
  b.building('T6', -40, -27, -203, -235, 20, 'wall');
  b.building('T7', -4, 12, -203, -233, 43, 'glass');
  b.building('T8', -2, 14, -309, -339, 46, 'glass');
  b.building('T9', -44, -29, -277, -309, 15, 'wall');
  b.building('T10', 16, 32, -384, -416, 48, 'glass');
  b.building('T11', -26, -13, -382, -428, 18, 'wall');
  b.building('T12', 18, 34, -468, -500, 52, 'glass');
  b.building('T13', -34, -19, -474, -504, 44, 'wall');
  b.building('T14', -4, 12, -140, -170, 45, 'glass');
  b.building('T15', -47, -33, -150, -180, 16, 'wall');
  b.building('T16', 10, 24, -428, -458, 16, 'wall');
  for (const key of ['T2', 'T4', 'T6', 'T9', 'T11', 'T15', 'T16']) {
    const r = b.roof(key);
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    b.parapet(key, 'n');
    b.parapet(key, 's');
    b.parapet(key, 'w');
    b.parapet(key, 'e');
    b.ac(cx - 3.5, cz - 0.8, r.top);
    b.ac(cx - 1.3, cz - 0.8, r.top);
    b.ac(cx + 0.9, cz - 0.8, r.top);
    b.skylight(cx - 3.5, cx + 2.5, cz + 3, cz + 6, r.top);
  }
  b.antennas.push(
    { base: [24, 55, -20], height: 12 },
    { base: [20, 47, -70], height: 9 },
    { base: [-34.5, 50, -113], height: 11 },
    { base: [4, 45, -155], height: 8 },
    { base: [6, 46, -324], height: 8 },
    { base: [24, 48, -400], height: 10 },
    { base: [26, 52, -484], height: 12 },
  );

  const data: LevelData = {
    boxes: b.boxes,
    spawn: { position: [0, A.top, 0], yaw: 0 },
    checkpoints,
    finish,
    // Lowest route roof is 30.2 m; every roof the player could fall onto is below this.
    killY: 22,
    hints,
  };

  return {
    data,
    dressing: { pipes: b.pipes, antennas: b.antennas, arrows: b.arrows },
    route: [
      'roof:A',
      'roof:A2',
      'roof:B1',
      'roof:B2',
      'bridge:B2-B3',
      'roof:B3',
      'roof:B4',
      'roof:B5',
      'roof:B6',
      'roof:B7',
      'roof:C',
      'roof:D',
      'roof:E1',
      'roof:E2',
      'roof:E3',
      'roof:F1',
      'roof:F2',
      'roof:F3',
      'roof:F4',
      'roof:F5',
      'roof:G',
    ],
    wallRunCrossings: [
      ['roof:C', 'roof:D'],
      ['roof:E1', 'roof:E2'],
    ],
  };
}

const reference = buildLevel();

/** Ids of the walking surfaces the route crosses, in order. */
export const ROUTE_PLATFORM_IDS: readonly string[] = reference.route;

/** Consecutive route platforms whose gap is deliberately too wide to jump: a wall run is required. */
export const WALL_RUN_CROSSINGS: ReadonlyArray<readonly [string, string]> = reference.wallRunCrossings;

/** Returns a fresh copy of the level (safe to mutate). */
export function createLevelData(): LevelData {
  return buildLevel().data;
}

/** Non-box visual dressing (pipes, antenna masts, painted arrows) that belongs to the level. */
export function createLevelDressing(): LevelDressing {
  return buildLevel().dressing;
}

/* ------------------------------------------------------------------ */
/* Tiny helpers shared by the world modules and the tests               */
/* ------------------------------------------------------------------ */

export interface BoxBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export function boxBounds(box: { center: Vec3Tuple; size: Vec3Tuple }): BoxBounds {
  const [cx, cy, cz] = box.center;
  const [sx, sy, sz] = box.size;
  return {
    minX: cx - sx / 2,
    maxX: cx + sx / 2,
    minY: cy - sy / 2,
    maxY: cy + sy / 2,
    minZ: cz - sz / 2,
    maxZ: cz + sz / 2,
  };
}

/** Horizontal (XZ) edge-to-edge distance between two boxes; 0 when their footprints touch or overlap. */
export function horizontalGap(a: BoxBounds, b: BoxBounds): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
}

export function pointInTrigger(trigger: TriggerBox, x: number, y: number, z: number): boolean {
  const [cx, cy, cz] = trigger.center;
  const [sx, sy, sz] = trigger.size;
  return (
    Math.abs(x - cx) <= sx / 2 && Math.abs(y - cy) <= sy / 2 && Math.abs(z - cz) <= sz / 2
  );
}
