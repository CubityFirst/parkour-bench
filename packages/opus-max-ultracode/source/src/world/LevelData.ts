/**
 * MERIDIAN HEIGHTS — the level layout as pure data (no Three.js), so the exact same
 * geometry feeds the renderer, the collision world and the Node route test.
 *
 * Units are metres, Y up, street level y = 0. The route runs toward -Z (sections 1-3),
 * turns west toward -X (sections 4-5) and turns south again for the final sprint.
 *
 * Gap sizes are derived from the movement tuning (see PlayerPhysics.ts):
 *   run jump ≈ 4.1 m, sprint jump ≈ 6.7 m (≈ 8.2 m onto a roof 1.5 m lower),
 *   slide-jump ≤ ~9.5 m best case, wall-run carries ≈ 13–16 m.
 * Wall-run gaps are 12 m (E to H) and 12.5 m (I to J): impossible without the wall,
 * comfortable with it. Both wall-run towers start on their take-off roofs, so a runner who
 * drifts toward the wall bumps into it instead of falling past a tower corner.
 */
import { SurfaceFlag, type Vec3T } from './CollisionWorld';
import type { MaterialKey } from './Materials';

export type Shape = 'box' | 'cylX' | 'cylY' | 'cylZ';

export interface Block {
  min: Vec3T;
  max: Vec3T;
  /** Material of every face (side faces when topMat is set). */
  mat: MaterialKey;
  /** Optional material for the top face (e.g. roof on buildings). */
  topMat?: MaterialKey;
  collide: boolean;
  visible: boolean;
  flags: number;
  shape: Shape;
  castShadow: boolean;
  /** Skip the bottom face (blocks that rest on the ground or a roof). */
  open: boolean;
  tag: string;
}

export interface Zone {
  min: Vec3T;
  max: Vec3T;
}

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Roof height of the playable building on this footprint (absent for gaps). */
  top?: number;
}

export interface CheckpointDef {
  /** 1-based checkpoint number. */
  index: number;
  zone: Zone;
  spawn: Vec3T;
  yaw: number;
}

export interface HintDef {
  zone: Zone;
  text: string;
}

export interface SectionDef {
  index: number;
  title: string;
  zone: Zone;
}

/** A taut cable the runner can jump into and ride downhill (start must be the high end). */
export interface ZiplineDef {
  start: Vec3T;
  end: Vec3T;
  tag: string;
}

export interface LevelDef {
  name: string;
  blocks: Block[];
  /** Level start (feet position) and the view yaw there. */
  spawn: { pos: Vec3T; yaw: number };
  checkpoints: CheckpointDef[];
  /** Control hints; the first zone containing the player wins. */
  hints: HintDef[];
  sections: SectionDef[];
  /** Crossing this volume finishes the run. */
  finish: Zone;
  ziplines: ZiplineDef[];
  /** Background city must keep clear of these (playable buildings and the gaps between them). */
  cityExclusions: Rect[];
  /** Bounding rectangle of the whole route (the background city is laid out around it). */
  playArea: Rect;
  /** Typical playable roof height (m), the background city's fallback reference roof. */
  roofHeight: number;
  /** Absolute safety net: anything below this respawns. */
  killY: number;
}

/** yaw values: 0 faces -Z, PI/2 faces -X. */
export const FACE_SOUTH = 0;
export const FACE_WEST = Math.PI / 2;

interface BlockOpts {
  topMat?: MaterialKey;
  collide?: boolean;
  visible?: boolean;
  flags?: number;
  shape?: Shape;
  castShadow?: boolean;
  open?: boolean;
  tag?: string;
}

class LevelBuilder {
  readonly blocks: Block[] = [];
  readonly exclusions: Rect[] = [];

  add(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: MaterialKey, o: BlockOpts = {}): void {
    this.blocks.push({
      min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)],
      max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)],
      mat,
      topMat: o.topMat,
      collide: o.collide ?? true,
      visible: o.visible ?? true,
      flags: o.flags ?? SurfaceFlag.None,
      shape: o.shape ?? 'box',
      castShadow: o.castShadow ?? true,
      open: o.open ?? false,
      tag: o.tag ?? '',
    });
  }

  /** A playable building from the street (y = 0) to its roof. */
  building(x0: number, x1: number, z0: number, z1: number, top: number, facade: MaterialKey, tag: string, flags = 0): void {
    this.add(x0, 0, z0, x1, top, z1, facade, { topMat: 'roof', open: true, tag, flags });
    this.exclusions.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), top });
  }

  /** Keeps the background city out of a gap so it always reads as a drop. */
  gap(x0: number, x1: number, z0: number, z1: number): void {
    this.exclusions.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });
  }

  /** Solid, visible block resting on a roof. */
  solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: MaterialKey, o: BlockOpts = {}): void {
    this.add(x0, y0, z0, x1, y1, z1, mat, { open: true, ...o });
  }

  /** Visual-only detail (no collision). */
  decor(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: MaterialKey, o: BlockOpts = {}): void {
    this.add(x0, y0, z0, x1, y1, z1, mat, { collide: false, ...o });
  }

  /** Invisible collider that matches nearby visual detail (pipe runs, railings, tanks, skylight glass). */
  collider(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags = 0, tag = ''): void {
    this.add(x0, y0, z0, x1, y1, z1, 'concrete', { visible: false, flags, tag });
  }

  /** Low wall along a roof edge. */
  parapet(x0: number, z0: number, x1: number, z1: number, roof: number, height = 0.8): void {
    this.solid(x0, roof, z0, x1, roof + height, z1, 'trim', { tag: 'parapet' });
  }

  /** Metal safety railing along a roof edge: posts + two rails, one thin non-climbable collider. */
  railing(axis: 'x' | 'z', from: number, to: number, fixed: number, roof: number, h = 1.05): void {
    const a = Math.min(from, to);
    const b = Math.max(from, to);
    const len = b - a;
    const n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) {
      const p0 = Math.min(Math.max(a + (len * i) / n - 0.03, a), b - 0.06);
      if (axis === 'x') this.decor(p0, roof, fixed - 0.03, p0 + 0.06, roof + h, fixed + 0.03, 'metal', { tag: 'rail-post' });
      else this.decor(fixed - 0.03, roof, p0, fixed + 0.03, roof + h, p0 + 0.06, 'metal', { tag: 'rail-post' });
    }
    const r = 0.028;
    for (const y of [roof + h - r, roof + h * 0.52]) {
      if (axis === 'x') this.decor(a, y - r, fixed - r, b, y + r, fixed + r, 'metal', { shape: 'cylX', tag: 'rail' });
      else this.decor(fixed - r, y - r, a, fixed + r, y + r, b, 'metal', { shape: 'cylZ', tag: 'rail' });
    }
    const flags = SurfaceFlag.NoWallRun | SurfaceFlag.NoMantle | SurfaceFlag.NoVault;
    if (axis === 'x') this.collider(a, roof, fixed - 0.05, b, roof + h, fixed + 0.05, flags, 'railing');
    else this.collider(fixed - 0.05, roof, a, fixed + 0.05, roof + h, b, flags, 'railing');
  }

  /** Thin red marking on the roof at a take-off edge. */
  jumpMark(x0: number, z0: number, x1: number, z1: number, roof: number): void {
    this.decor(x0, roof, z0, x1, roof + 0.022, z1, 'red', { castShadow: false, tag: 'mark' });
  }

  /** Rooftop AC unit with a fan on top (solid). */
  acUnit(x0: number, z0: number, x1: number, z1: number, roof: number, h = 1.3): void {
    this.solid(x0, roof, z0, x1, roof + h, z1, 'metal', { tag: 'ac' });
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const rr = Math.min(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 0.32;
    this.decor(cx - rr, roof + h, cz - rr, cx + rr, roof + h + 0.08, cz + rr, 'darkMetal', { shape: 'cylY', tag: 'fan' });
  }

  /** Small stair / access house with a red door on one face. */
  accessHouse(x0: number, z0: number, x1: number, z1: number, roof: number, h: number, doorFace: '+x' | '-x' | '+z' | '-z'): void {
    this.solid(x0, roof, z0, x1, roof + h, z1, 'trim', { tag: 'house' });
    // The cap overhangs the walls, so its underside is seen from the roof: keep the bottom face.
    this.solid(x0 - 0.15, roof + h, z0 - 0.15, x1 + 0.15, roof + h + 0.18, z1 + 0.15, 'concrete', { tag: 'house-cap', open: false });
    const dw = 0.65;
    const dh = 2.15;
    const t = 0.06;
    if (doorFace === '+x' || doorFace === '-x') {
      const x = doorFace === '+x' ? x1 : x0 - t;
      const cz = (z0 + z1) / 2;
      this.decor(x, roof, cz - dw, x + t, roof + dh, cz + dw, 'red', { tag: 'door' });
    } else {
      const z = doorFace === '+z' ? z1 : z0 - t;
      const cx = (x0 + x1) / 2;
      this.decor(cx - dw, roof, z, cx + dw, roof + dh, z + t, 'red', { tag: 'door' });
    }
  }

  /** Vertical antenna mast (a thin solid cylinder) on a concrete base. */
  antenna(x: number, z: number, roof: number, h: number): void {
    this.solid(x - 0.06, roof, z - 0.06, x + 0.06, roof + h, z + 0.06, 'darkMetal', { shape: 'cylY', flags: SurfaceFlag.NoWallRun, tag: 'antenna' });
    this.decor(x - 0.3, roof, z - 0.3, x + 0.3, roof + 0.2, z + 0.3, 'concrete', { tag: 'antenna-base' });
  }

  /** Water tank on legs (solid bounding box, cylindrical visual). */
  waterTank(x0: number, z0: number, x1: number, z1: number, roof: number, h: number): void {
    const legH = 1.1;
    this.collider(x0, roof, z0, x1, roof + legH + h, z1, SurfaceFlag.NoWallRun, 'tank');
    this.decor(x0, roof + legH, z0, x1, roof + legH + h, z1, 'metal', { shape: 'cylY', tag: 'tank' });
    this.decor(x0 + 0.1, roof + legH + h, z0 + 0.1, x1 - 0.1, roof + legH + h + 0.25, z1 - 0.1, 'trim', { shape: 'cylY', tag: 'tank-lid' });
    const lx = [x0 + 0.25, x1 - 0.4];
    const lz = [z0 + 0.25, z1 - 0.4];
    for (const a of lx) for (const b of lz) this.decor(a, roof, b, a + 0.15, roof + legH, b + 0.15, 'darkMetal', { tag: 'leg' });
  }

  /** Skylight: concrete curb with a glass top (solid, 0.55 m). */
  skylight(x0: number, z0: number, x1: number, z1: number, roof: number): void {
    this.solid(x0, roof, z0, x1, roof + 0.4, z1, 'concrete', { tag: 'skylight' });
    this.decor(x0 + 0.15, roof + 0.4, z0 + 0.15, x1 - 0.15, roof + 0.55, z1 - 0.15, 'glass', { tag: 'skylight-glass' });
    this.collider(x0, roof + 0.4, z0, x1, roof + 0.55, z1, 0, 'skylight-top');
  }

  /** Horizontal pipe along X or Z resting on small sleepers (visual; pair with a collider). */
  pipeRun(axis: 'x' | 'z', from: number, to: number, fixed: number, y: number, r: number, mat: MaterialKey, roof: number): void {
    if (axis === 'x') this.decor(from, y - r, fixed - r, to, y + r, fixed + r, mat, { shape: 'cylX', tag: 'pipe' });
    else this.decor(fixed - r, y - r, from, fixed + r, y + r, to, mat, { shape: 'cylZ', tag: 'pipe' });
    const len = Math.abs(to - from);
    const n = Math.max(2, Math.round(len / 3));
    for (let i = 0; i <= n; i++) {
      const t = Math.min(from, to) + (len * i) / n;
      const a = Math.min(Math.max(t - 0.12, Math.min(from, to)), Math.max(from, to) - 0.24);
      if (axis === 'x') this.decor(a, roof, fixed - r - 0.05, a + 0.24, y - r, fixed + r + 0.05, 'concrete', { tag: 'sleeper' });
      else this.decor(fixed - r - 0.05, roof, a, fixed + r + 0.05, y - r, a + 0.24, 'concrete', { tag: 'sleeper' });
    }
  }
}

function zone(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Zone {
  return {
    min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)],
    max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)],
  };
}

export function createLevel(): LevelDef {
  const L = new LevelBuilder();
  const NoClimb = SurfaceFlag.NoMantle | SurfaceFlag.NoVault;

  /* ================================================================== */
  /* SECTION 1 — WARM-UP: building A, roof y = 40                        */
  /* ================================================================== */
  const A = 40;
  L.building(-11, 11, -44, 8, A, 'facadeWhite', 'A');
  L.parapet(-11, -44, -10.65, 8, A, 0.85);
  L.parapet(10.65, -44, 11, 8, A, 0.85);
  L.parapet(-10.65, 7.65, 10.65, 8, A, 0.85);
  L.parapet(-10.65, -44, -4, -43.65, A, 0.85);
  L.parapet(4, -44, 10.65, -43.65, A, 0.85);
  L.jumpMark(-4, -44, 4, -43.25, A);

  // Start area: access house with a red door, AC units, an antenna.
  L.accessHouse(-10.65, 1, -6.2, 7.65, A, 3.2, '+x');
  L.acUnit(6.4, 1.5, 10.2, 4.3, A, 1.5);
  L.acUnit(6.4, -3.4, 10.2, -0.6, A, 1.5);
  L.antenna(-9.2, -2.5, A, 7);
  // Start line.
  L.jumpMark(-3, -0.2, 3, 0.2, A);

  // Gate 1 (z ≈ -9.2): red pipe run across the roof — jump it (0.55 m, above step height).
  L.pipeRun('x', -10.65, 10.65, -9.4, A + 0.35, 0.2, 'red', A);
  L.pipeRun('x', -10.65, 10.65, -9.0, A + 0.33, 0.18, 'red', A);
  L.collider(-10.65, A, -9.62, 10.65, A + 0.55, -8.78, 0, 'pipes-gate1');

  // Gate 2 (z ≈ -19): red vault block between big HVAC units.
  L.solid(-3, A, -19.4, 3, A + 1.05, -18.6, 'red', { tag: 'vault-gate2' });
  L.solid(-10.65, A, -20.6, -3, A + 2.3, -17.4, 'metal', { tag: 'hvac' });
  L.solid(3, A, -20.6, 10.65, A + 2.3, -17.4, 'metal', { tag: 'hvac' });
  L.decor(-9.8, A + 2.3, -20.1, -3.8, A + 2.42, -17.9, 'grate', { tag: 'hvac-grate' });
  L.decor(3.8, A + 2.3, -20.1, 9.8, A + 2.42, -17.9, 'grate', { tag: 'hvac-grate' });

  // Gate 3 (z ≈ -30): red duct over a channel between machine rooms — slide under (1.05 m clearance).
  L.solid(-3.2, A + 1.05, -30.6, 3.2, A + 1.95, -29.4, 'red', { flags: NoClimb, tag: 'duct-gate3', open: false });
  L.solid(-10.65, A, -31.6, -3.2, A + 4, -28.4, 'trim', { tag: 'machine-room' });
  L.solid(3.2, A, -31.6, 10.65, A + 4, -28.4, 'trim', { tag: 'machine-room' });
  L.decor(-3.25, A + 1.95, -30.4, 3.25, A + 2.15, -29.6, 'metal', { tag: 'duct-cap' });
  L.decor(-10.5, A + 1.2, -28.4, -4.0, A + 2.6, -28.34, 'darkMetal', { tag: 'louvre' });
  L.decor(4.0, A + 1.2, -28.4, 10.5, A + 2.6, -28.34, 'darkMetal', { tag: 'louvre' });

  // Run-up to the first gap.
  L.skylight(-9.5, -40, -5.5, -35, A);
  L.acUnit(6.2, -41.5, 10.2, -38.5, A, 1.2);

  /* ================================================================== */
  /* SECTION 2 — ROOFTOP JUMPS                                          */
  /* ================================================================== */
  // A -> B: 3.2 m gap, same height.
  L.gap(-8, 8, -47.2, -44);
  const B = 40;
  L.building(-8, 8, -66, -47.2, B, 'facadeConcrete', 'B');
  L.railing('z', -66, -47.2, -7.85, B);
  L.railing('z', -66, -47.2, 7.85, B);
  L.skylight(3.0, -60, 7.0, -52, B);
  L.acUnit(-7.2, -58, -4.6, -55, B, 1.2);
  L.jumpMark(-3.5, -66, 3.5, -65.25, B);

  // B -> C: 5 m gap, C is 1.5 m lower (needs a sprint jump).
  L.gap(-7, 8, -71, -66);
  const C = 38.5;
  L.building(-7, 9, -87, -71, C, 'facadeWhite', 'C');
  L.parapet(-7, -87, -6.7, -71, C, 0.7);
  L.parapet(8.7, -87, 9, -71, C, 0.7);
  L.waterTank(5.0, -85.2, 8.2, -82.0, C, 2.6);
  L.acUnit(-6.4, -76, -3.8, -73.2, C, 1.1);
  L.jumpMark(-3.5, -87, 3.5, -86.25, C);

  // C -> D: 4 m gap, D is 2.2 m HIGHER: jump and grab the ledge (red coping).
  L.gap(-7, 6, -91, -87);
  const D = 40.7;
  L.building(-9, 6, -108, -91, D, 'facadeConcrete', 'D');
  // The coping sits just outside the facade (not in its plane, where it would z-fight).
  L.decor(-9, D - 0.28, -91, 6, D + 0.02, -90.93, 'red', { tag: 'ledge-coping' });
  L.parapet(-9, -108, -8.7, -91.5, D, 0.6);
  L.parapet(5.7, -108, 6, -91.5, D, 0.6);
  L.parapet(-8.7, -108, -2.6, -107.7, D, 0.6);
  L.parapet(-1.4, -108, 5.7, -107.7, D, 0.6);
  L.accessHouse(1.8, -104.5, 5.7, -98, D, 2.9, '-x');
  L.acUnit(-8.2, -104, -5.4, -101, D, 1.3);
  L.antenna(-7.6, -95, D, 5.5);

  // D -> E: 12 m narrow red beam (1.2 m wide).
  L.gap(-9, 6, -120, -108);
  L.solid(-2.6, D - 0.35, -120, -1.4, D, -108, 'red', { tag: 'beam', flags: SurfaceFlag.NoWallRun, open: false });
  L.decor(-2.45, D - 0.75, -120, -1.55, D - 0.35, -108, 'darkMetal', { tag: 'beam-web', open: false });

  /* ================================================================== */
  /* SECTION 3 — DUCTWORK: building E, roof y = 40.7                    */
  /* ================================================================== */
  const E = 40.7;
  L.building(-16, 8, -188, -120, E, 'facadeWhite', 'E');
  L.parapet(7.7, -188, 8, -120, E, 0.8);
  // West edge: tower W stands on it from z = -176 to -156 (see section 4).
  L.parapet(-16, -156, -15.7, -120, E, 0.8);
  L.parapet(-15.7, -188, 7.7, -187.7, E, 0.8);
  L.parapet(-15.7, -120.3, -2.6, -120, E, 0.8);
  L.parapet(-1.4, -120.3, 7.7, -120, E, 0.8);

  // Slide corridor x ∈ [-4, 4], walled in by machine halls of varying height.
  const hallsW: Array<[number, number, number]> = [
    [-140, -131, 4.6],
    [-152, -140, 4.2],
    [-162, -152, 5.2],
    [-170, -162, 4.4],
  ];
  for (const [z0, z1, h] of hallsW) {
    L.solid(-15.7, E, z0, -4, E + h, z1, 'facadeConcrete', { tag: 'hall' });
    L.solid(4, E, z0, 7.7, E + h, z1, 'facadeConcrete', { tag: 'hall' });
  }
  L.acUnit(-13.5, -150, -9.5, -146, E + 4.2, 1.2);
  L.antenna(-12, -158, E + 5.2, 6);
  // Red ducts across the corridor (1.05 m clearance) — slide under; they cannot be climbed.
  const ductY = E + 1.05;
  for (const [z0, z1, top] of [
    [-137.2, -136.0, ductY + 1.0],
    [-146.2, -145.0, ductY + 1.0],
    [-158.6, -153.4, ductY + 1.55],
    [-166.6, -165.4, ductY + 1.0],
  ] as Array<[number, number, number]>) {
    L.solid(-4, ductY, z0, 4, top, z1, 'red', { flags: NoClimb, tag: 'duct', open: false });
    L.decor(-4, top, z0 + 0.15, 4, top + 0.12, z1 - 0.15, 'metal', { tag: 'duct-cap' });
  }
  // Turn area: guide stripe toward the wall-run take-off. The take-off mark covers only the
  // band that catches the wall: lines closer to W bump into its corner, lines further out
  // than the run wall's catch distance miss it.
  L.jumpMark(-15.3, -176.85, 1, -176.45, E);
  L.jumpMark(-16, -177.1, -15.3, -176.35, E);
  L.acUnit(-3, -186.5, 1, -183.5, E, 1.4);
  L.acUnit(3.5, -186.5, 7.2, -182.5, E, 1.6);
  L.skylight(-13.5, -186.5, -8.5, -182, E);

  /* ================================================================== */
  /* SECTION 4 — WALL RUN: 12 m gap beside the glass tower W            */
  /* ================================================================== */
  L.gap(-28, -16, -190, -176);
  // Tower W: its south face (z = -176) is the wall-run surface. Its corner stands on E, 1 m in
  // from the take-off edge: a line drifting toward the wall bumps into the tower on the roof
  // (instead of dropping past its corner), and one that scrapes the corner still has room to
  // pick up speed before the jump. A red strip wraps the corner, facing the approach.
  L.building(-46, -15, -176, -156, 58, 'facadeGlass', 'W', SurfaceFlag.WallRun);
  L.decor(-44, E - 0.5, -176.05, -15, E + 4.4, -176, 'red', { tag: 'wallrun-panel', castShadow: false });
  L.decor(-44, E + 4.4, -176.08, -15, E + 4.6, -176, 'trim', { tag: 'wallrun-trim', castShadow: false });
  L.decor(-15, E, -176.05, -14.95, E + 4.4, -174.8, 'red', { tag: 'wallrun-panel', castShadow: false });
  L.decor(-15, E + 4.4, -176.08, -14.92, E + 4.6, -174.8, 'trim', { tag: 'wallrun-trim', castShadow: false });

  const H = 39.7;
  L.building(-62, -28, -190, -176, H, 'facadeWhite', 'H');
  L.parapet(-62, -190, -28, -189.7, H, 0.7);
  L.parapet(-62, -176.3, -46, -176, H, 0.7);
  L.parapet(-62, -182, -61.7, -176.3, H, 0.7);
  L.jumpMark(-29, -189.7, -28, -176.3, H);

  /* ================================================================== */
  /* SECTION 5 — FLOW LINE: vault, jump, wall-run, slide, beam, climb   */
  /* ================================================================== */
  // Vault barrier across H (1.15 m): E vaults it without losing speed.
  L.solid(-48.6, H, -189.7, -48, H + 1.15, -176.3, 'red', { tag: 'vault-barrier' });
  L.decor(-48.7, H + 1.15, -189.7, -47.9, H + 1.21, -176.3, 'trim', { tag: 'barrier-cap' });
  L.acUnit(-58, -180.5, -54, -177, H, 1.3);
  L.jumpMark(-62, -189.7, -61.25, -182, H);

  // H -> I: 5.5 m gap, I is 1 m lower.
  L.gap(-67.5, -62, -194, -176);
  const I = 38.7;
  L.building(-84, -67.5, -194, -182, I, 'facadeConcrete', 'I');
  L.parapet(-84, -182.3, -67.5, -182, I, 0.7);
  // Take-off mark only where a jump reaches W2 (lines further from the wall miss it).
  L.jumpMark(-84, -193.7, -83.25, -192.8, I);
  L.jumpMark(-83, -193.7, -68, -193.3, I);

  // Glass tower W2: north face (z = -194) is the second wall-run (on the right). It runs
  // along all of I and J, so the landing on J continues straight along the tower.
  L.building(-116, -66, -212, -194, 56, 'facadeGlass', 'W2', SurfaceFlag.WallRun);
  L.decor(-100, I - 0.5, -194, -82, I + 4.4, -193.95, 'red', { tag: 'wallrun-panel', castShadow: false });
  L.decor(-100, I + 4.4, -194, -82, I + 4.6, -193.92, 'trim', { tag: 'wallrun-trim', castShadow: false });

  // I -> J: 12.5 m gap along W2.
  L.gap(-96.5, -84, -194, -182);
  const J = 38.2;
  L.building(-114, -96.5, -194, -182, J, 'facadeWhite', 'J');
  L.parapet(-114, -182.3, -96.5, -182, J, 0.6);
  L.parapet(-114, -194, -113.7, -191.6, J, 0.6);
  L.parapet(-114, -190.4, -113.7, -182.3, J, 0.6);
  // Duct from the tower face across J — slide under it right after the wall-run.
  L.solid(-106.6, J + 1.05, -194, -105.4, J + 2.1, -182.6, 'red', { flags: NoClimb, tag: 'duct', open: false });
  L.solid(-106.6, J, -182.6, -105.4, J + 1.05, -182.3, 'metal', { tag: 'duct-post' });
  L.decor(-106.75, J + 1.6, -194, -105.25, J + 2.25, -193.6, 'metal', { tag: 'duct-flange' });

  // J -> K: 12 m red beam ending at K's wall, 2.2 m below its roof: jump and climb.
  L.gap(-126, -114, -196, -180);
  L.solid(-126, J - 0.35, -191.6, -114, J, -190.4, 'red', { tag: 'beam', flags: SurfaceFlag.NoWallRun, open: false });
  L.decor(-126, J - 0.75, -191.45, -114, J - 0.35, -190.55, 'darkMetal', { tag: 'beam-web', open: false });

  const K = 40.4;
  L.building(-142, -126, -196, -180, K, 'facadeConcrete', 'K');
  L.decor(-125.93, K - 0.28, -196, -126, K + 0.02, -180, 'red', { tag: 'ledge-coping' });
  L.parapet(-142, -180.3, -126, -180, K, 0.7);
  L.parapet(-142, -196, -141.7, -180.3, K, 0.7);
  L.accessHouse(-140.5, -186, -136.5, -181.5, K, 2.9, '+z');
  L.waterTank(-133, -184.2, -129.6, -180.8, K, 2.4);
  L.jumpMark(-141.7, -196, -126, -195.25, K);

  /* ================================================================== */
  /* SECTION 6 — FINAL SPRINT: roofs stepping down, zipline, the gate */
  /* ================================================================== */
  L.gap(-142, -126, -201, -196);
  const L1 = 39.2;
  L.building(-142, -126, -216, -201, L1, 'facadeWhite', 'L1');
  L.railing('z', -216, -201, -141.85, L1);
  L.railing('z', -216, -201, -126.15, L1);
  L.acUnit(-141.2, -211, -138.4, -207.5, L1, 1.3);
  L.jumpMark(-141.7, -216, -126.3, -215.25, L1);

  L.gap(-142, -126, -222, -216);
  const L2 = 38.0;
  L.building(-142, -126, -237, -222, L2, 'facadeGlass', 'L2');
  L.railing('z', -237, -222, -141.85, L2);
  L.railing('z', -237, -222, -126.15, L2);
  // A red hurdle: jump it or vault it at full speed.
  L.solid(-141.7, L2, -229.9, -126.3, L2 + 0.9, -229.3, 'red', { tag: 'hurdle' });
  L.jumpMark(-141.7, -237, -126.3, -236.25, L2);

  L.gap(-142, -126, -243, -237);
  const L3 = 37.0;
  L.building(-142, -126, -258, -243, L3, 'facadeConcrete', 'L3');
  L.railing('z', -258, -243, -141.85, L3);
  L.railing('z', -258, -243, -126.15, L3);
  L.antenna(-127.5, -246, L3, 8);
  L.jumpMark(-141.7, -258, -126.3, -257.25, L3);

  L.gap(-143, -125, -264, -258);
  const L4 = 35.5;
  L.building(-143, -125, -292, -264, L4, 'facadeWhite', 'L4');
  L.parapet(-143, -292, -142.7, -264, L4, 0.9);
  L.parapet(-125.3, -292, -125, -264, L4, 0.9);
  // South edge: open under the zipline.
  L.parapet(-142.7, -292, -138, -291.7, L4, 0.9);
  L.parapet(-130, -292, -125.3, -291.7, L4, 0.9);
  // Zipline start gantry (run through it, the cable leaves from the beam).
  L.solid(-138.3, L4, -269, -137.5, L4 + 6.3, -268, 'red', { tag: 'zip-leg', flags: SurfaceFlag.NoWallRun });
  L.solid(-130.5, L4, -269, -129.7, L4 + 6.3, -268, 'red', { tag: 'zip-leg', flags: SurfaceFlag.NoWallRun });
  L.solid(-138.3, L4 + 5.6, -269, -129.7, L4 + 6.3, -268, 'red', { tag: 'zip-beam', open: false });
  L.decor(-134.35, L4 + 5.25, -268.85, -133.65, L4 + 5.6, -268.15, 'darkMetal', { tag: 'zip-pulley', open: false });
  L.decor(-138.8, L4, -269.5, -137, L4 + 0.12, -267.5, 'concrete', { tag: 'zip-foot' });
  L.decor(-131, L4, -269.5, -129.2, L4 + 0.12, -267.5, 'concrete', { tag: 'zip-foot' });
  // Guide stripe under the cable and the take-off zone.
  L.decor(-134.12, L4, -291.7, -133.88, L4 + 0.022, -270.5, 'red', { castShadow: false, tag: 'mark' });
  L.jumpMark(-135.6, -286.6, -132.4, -285.9, L4);
  L.acUnit(-141.8, -283, -139.2, -279.5, L4, 1.3);
  L.acUnit(-128.8, -276, -126.2, -272.5, L4, 1.3);

  // The zipline: 100 m across the plaza, 11.5 m down (6.6 degrees).
  const ziplines: ZiplineDef[] = [{ start: [-134, L4 + 5.6, -268.5], end: [-134, 29.6, -368.5], tag: 'zipline' }];
  L.gap(-143, -125, -344, -292);

  const Z = 27.0;
  L.building(-143, -125, -397, -344, Z, 'facadeConcrete', 'Z');
  L.parapet(-143, -397, -142.7, -344, Z, 0.9);
  L.parapet(-125.3, -397, -125, -344, Z, 0.9);
  L.parapet(-142.7, -344.3, -138, -344, Z, 0.9);
  L.parapet(-130, -344.3, -125.3, -344, Z, 0.9);
  // End gantry: the runner drops off just before the cable's end. The beam sits well above head
  // height, so letting go near the end (which hops the runner up) never hits it; the cable hangs
  // from it on a slim drop rod.
  L.solid(-138.3, Z, -369, -137.5, Z + 4.3, -368, 'red', { tag: 'zip-leg', flags: SurfaceFlag.NoWallRun });
  L.solid(-130.5, Z, -369, -129.7, Z + 4.3, -368, 'red', { tag: 'zip-leg', flags: SurfaceFlag.NoWallRun });
  L.solid(-138.3, Z + 3.6, -369, -129.7, Z + 4.3, -368, 'red', { tag: 'zip-beam', open: false, flags: NoClimb });
  L.decor(-134.04, Z + 2.5, -368.54, -133.96, Z + 3.6, -368.46, 'darkMetal', { tag: 'zip-hanger' });
  // Pipe to slide under (posts at both sides), far enough past the drop-off to see it coming.
  L.solid(-142.7, Z + 1.05, -385.6, -125.3, Z + 2.0, -384.4, 'red', { flags: NoClimb, tag: 'duct', open: false });
  L.solid(-142.7, Z, -385.6, -141.7, Z + 1.05, -384.4, 'metal', { tag: 'duct-post' });
  L.solid(-126.3, Z, -385.6, -125.3, Z + 1.05, -384.4, 'metal', { tag: 'duct-post' });
  L.jumpMark(-142.7, -397, -125.3, -396.25, Z);

  L.gap(-143, -125, -401, -397);
  const Z2 = 26.0;
  L.building(-143, -125, -421, -401, Z2, 'facadeWhite', 'Z2');
  L.parapet(-143, -421, -142.7, -401, Z2, 0.9);
  L.parapet(-125.3, -421, -125, -401, Z2, 0.9);
  L.solid(-142.7, Z2, -411.3, -125.3, Z2 + 0.95, -410.7, 'red', { tag: 'hurdle' });
  L.jumpMark(-142.7, -421, -125.3, -420.25, Z2);

  L.gap(-143, -125, -426, -421);
  const Z3 = 25.0;
  L.building(-143, -125, -452, -426, Z3, 'facadeGlass', 'Z3');
  L.parapet(-143, -452, -142.7, -426, Z3, 0.9);
  L.parapet(-125.3, -452, -125, -426, Z3, 0.9);
  L.parapet(-142.7, -452, -125.3, -451.7, Z3, 0.9);
  // Finish gate.
  L.solid(-142.7, Z3, -436.7, -141.2, Z3 + 6.5, -435.3, 'redGlow', { tag: 'gate-pillar' });
  L.solid(-126.8, Z3, -436.7, -125.3, Z3 + 6.5, -435.3, 'redGlow', { tag: 'gate-pillar' });
  L.solid(-142.7, Z3 + 5.4, -436.7, -125.3, Z3 + 6.5, -435.3, 'redGlow', { tag: 'gate-beam', open: false });
  L.decor(-141.2, Z3, -436.2, -126.8, Z3 + 0.025, -435.8, 'trim', { tag: 'finish-line', castShadow: false });
  L.acUnit(-140, -450, -136.5, -446, Z3, 1.4);
  L.acUnit(-131.5, -450, -128, -446, Z3, 1.4);

  /* ================================================================== */
  /* Triggers                                                            */
  /* ================================================================== */
  // A checkpoint at the start of every section after the first, plus one before the zipline.
  const checkpoints: CheckpointDef[] = [
    { index: 1, zone: zone(-8, B - 1, -56, 8, B + 6, -47.2), spawn: [0, B, -50], yaw: FACE_SOUTH },
    { index: 2, zone: zone(-16, E - 1, -128, 8, E + 6, -120.5), spawn: [-2, E, -123.5], yaw: FACE_SOUTH },
    { index: 3, zone: zone(-16, E - 1, -188, 8, E + 6, -171), spawn: [5, E, -176.7], yaw: FACE_WEST },
    { index: 4, zone: zone(-48, H - 1, -190, -28, H + 6, -176), spawn: [-33.5, H, -182.5], yaw: FACE_WEST },
    { index: 5, zone: zone(-142, K - 1, -196, -126, K + 6, -180), spawn: [-134, K, -186.5], yaw: FACE_SOUTH },
    { index: 6, zone: zone(-143, L4 - 1, -275, -125, L4 + 6, -264), spawn: [-134, L4, -266.2], yaw: FACE_SOUTH },
  ];

  const hints: HintDef[] = [
    { zone: zone(-11, A - 1, 1, 11, A + 6, 8), text: '[W] [A] [S] [D] to move — mouse to look' },
    { zone: zone(-11, A - 1, -6, 11, A + 6, 1), text: 'Hold [SHIFT] to sprint' },
    { zone: zone(-11, A - 1, -14, 11, A + 6, -6), text: '[SPACE] to jump — hold it for more height' },
    { zone: zone(-11, A - 1, -24, 11, A + 6, -14), text: '[E] to vault over red obstacles' },
    { zone: zone(-11, A - 1, -34, 11, A + 6, -24), text: 'While running, [C] or [CTRL] to slide under' },
    { zone: zone(-11, A - 1, -44, 11, A + 6, -34), text: 'Sprint with [SHIFT] and jump the gap' },
    { zone: zone(-8, B - 1, -66, 8, B + 6, -47.2), text: 'Long gaps need a sprinting jump' },
    { zone: zone(-7, C - 1, -87, 9, C + 6, -71), text: 'Sprint, jump at the red line and hold [W] to grab the ledge' },
    { zone: zone(-16, E - 1, -132, 8, E + 6, -120.5), text: '[C] slide under the red ducts to keep your speed' },
    { zone: zone(-16, E - 1, -188, 8, E + 6, -171), text: 'Sprint along the red line, jump at the edge, hold [W] — red wall on your left' },
    // Over the gap: holding W is all it takes (Space here would throw the runner off the wall).
    { zone: zone(-28, 30, -182, -16, 50, -176), text: 'Keep holding [W] — the wall carries you to the roof' },
    { zone: zone(-62, H - 1, -190, -42, H + 6, -176), text: '[E] vault, then sprint and jump — wall-run on the right' },
    { zone: zone(-142, K - 1, -196, -126, K + 6, -180), text: 'Final sprint — reach the red gate' },
    { zone: zone(-143, L4 - 1, -292, -125, L4 + 8, -264), text: 'Run along the red line and [SPACE] jump into the zipline' },
    // From over the plaza to the drop-off: ride it out (letting go over the plaza is a fall).
    { zone: zone(-143, Z - 1, -369, -125, Z + 10, -310), text: 'Hold on — it drops you off. Then [C] slide under the red pipe' },
    { zone: zone(-143, Z - 1, -397, -125, Z + 6, -369), text: '[C] slide under the pipe — then jump, the gate is close' },
  ];

  const sections: SectionDef[] = [
    { index: 1, title: 'WARM-UP', zone: zone(-11, A - 1, -44, 11, A + 6, 8) },
    { index: 2, title: 'ROOFTOP JUMPS', zone: zone(-8, B - 1, -66, 8, B + 6, -47.2) },
    { index: 3, title: 'DUCTWORK', zone: zone(-16, E - 1, -132, 8, E + 6, -120.5) },
    { index: 4, title: 'WALL RUN', zone: zone(-16, E - 1, -188, 8, E + 6, -171) },
    { index: 5, title: 'FLOW LINE', zone: zone(-46, H - 1, -190, -28, H + 6, -176) },
    { index: 6, title: 'FINAL SPRINT', zone: zone(-142, K - 1, -196, -126, K + 6, -180) },
  ];

  return {
    name: 'MERIDIAN HEIGHTS',
    blocks: L.blocks,
    spawn: { pos: [0, A, 4], yaw: FACE_SOUTH },
    checkpoints,
    hints,
    sections,
    finish: zone(-142.7, Z3 - 1, -437.2, -125.3, Z3 + 7, -435.6),
    ziplines,
    cityExclusions: L.exclusions,
    playArea: { minX: -150, maxX: 15, minZ: -455, maxZ: 10 },
    roofHeight: 39,
    killY: 18,
  };
}
