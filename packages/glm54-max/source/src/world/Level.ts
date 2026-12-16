/**
 * Level - the playable rooftop course, described as pure data.
 *
 * Nothing in this file touches the renderer. The same data drives:
 *   - the collision world (boxes + ramps),
 *   - the mesh builder (LevelMeshes.ts),
 *   - checkpoints / hints / the finish trigger,
 *   - and an automated route (used by headless tests to prove the level is
 *     completable with the real movement values).
 *
 * Route overview (the course generally heads toward -Z):
 *   1. Tutorial      - big roof, a jump box, a short gap, a slide duct, a vault crate
 *   2. Rooftop jumps - four roofs with growing gaps and a narrow bridge
 *   3. Slide challenge - a long roof with three low ducts and a vault box
 *   4. Wall run      - a 12 m gap bridged by a red-banded wall
 *   5. Combination   - gap jump, vault, a second wall run (other side), slide
 *   6. Final sprint  - descending jump sequence to the red finish gate
 */

import { CollisionWorld } from './CollisionWorld.ts';
import type { AABB } from './CollisionWorld.ts';
import type { Checkpoint } from './Checkpoints.ts';
import type { SpawnPoint } from '../player/PlayerController.ts';

export type MatKey =
  | 'roof'
  | 'roofGray'
  | 'concrete'
  | 'red'
  | 'redDark'
  | 'metal'
  | 'darkMetal'
  | 'glass'
  | 'orange'
  | 'white'
  | 'blue'
  | 'black'
  | 'grate'
  | 'green';

export interface VisualBox {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  mat: MatKey;
  /** Optional Y rotation (radians). Rotated boxes are always visual-only. */
  rotY?: number;
  cast?: boolean;
}

export interface VisualCylinder {
  x: number;
  y: number;
  z: number;
  r: number;
  h: number;
  mat: MatKey;
  axis?: 'x' | 'y' | 'z';
}

export interface VisualRamp {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  yLow: number;
  yHigh: number;
  axis: 'x' | 'z';
  sign: 1 | -1;
  mat: MatKey;
}

export interface BuildingSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  base: number;
  top: number;
  type: 'concrete' | 'glass';
  /** 0..1 colour variation seed. */
  tint: number;
  /** Optional lit-window seed. */
  seed: number;
  /** Top of the wide podium block under this roof (defaults to top - 16). */
  podiumTop?: number;
}

export interface HintTrigger {
  id: string;
  text: string;
  sub: string;
  box: AABB;
}

export type WaypointAction = 'run' | 'jump' | 'slide' | 'vault' | 'finish';

export interface Waypoint {
  x: number;
  z: number;
  action: WaypointAction;
  /** Trigger distance (default 1.0). */
  at?: number;
  /** Slide hold time in seconds. */
  hold?: number;
}

export interface LevelData {
  name: string;
  collision: CollisionWorld;
  buildings: BuildingSpec[];
  boxes: VisualBox[];
  cylinders: VisualCylinder[];
  ramps: VisualRamp[];
  checkpoints: Checkpoint[];
  finish: AABB;
  finishCenter: { x: number; y: number; z: number };
  hints: HintTrigger[];
  route: Waypoint[];
  spawn: SpawnPoint;
  killY: number;
  /** Region that background buildings must keep clear of. */
  exclusion: AABB;
}

type Edge = 'N' | 'S' | 'E' | 'W';

class Builder {
  readonly collision = new CollisionWorld();
  readonly buildings: BuildingSpec[] = [];
  readonly boxes: VisualBox[] = [];
  readonly cylinders: VisualCylinder[] = [];
  readonly ramps: VisualRamp[] = [];
  readonly checkpoints: Checkpoint[] = [];
  readonly hints: HintTrigger[] = [];

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: MatKey, opts: { collide?: boolean; kind?: 'obstacle' | 'prop'; cast?: boolean; rotY?: number } = {}): void {
    this.boxes.push({
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      z: (z0 + z1) / 2,
      w: x1 - x0,
      h: y1 - y0,
      d: z1 - z0,
      mat,
      cast: opts.cast ?? true,
      rotY: opts.rotY,
    });
    if (opts.collide) this.collision.addBox(x0, y0, z0, x1, y1, z1, opts.kind ?? 'prop');
  }

  /** A rooftop building: solid body from far below up to the roof, plus an overhanging roof slab. */
  rooftop(x0: number, z0: number, x1: number, z1: number, top: number, opts: { roof?: MatKey; type?: BuildingSpec['type']; open?: Edge[]; railing?: boolean; podiumTop?: number } = {}): void {
    const base = -95;
    this.collision.addBox(x0, base, z0, x1, top, z1, 'roof');
    this.buildings.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, base, top, type: opts.type ?? 'concrete', tint: 0.2, seed: 1, podiumTop: opts.podiumTop });
    const over = 0.22;
    this.box(x0 - over, top - 0.36, z0 - over, x1 + over, top, z1 + over, opts.roof ?? 'roof', { cast: false });
    if (opts.railing !== false) {
      const open = opts.open ?? [];
      if (!open.includes('N')) this.railing(x0 + 0.2, z1 - 0.15, x1 - 0.2, z1 - 0.15, top);
      if (!open.includes('S')) this.railing(x0 + 0.2, z0 + 0.15, x1 - 0.2, z0 + 0.15, top);
      if (!open.includes('E')) this.railing(x1 - 0.15, z0 + 0.2, x1 - 0.15, z1 - 0.2, top);
      if (!open.includes('W')) this.railing(x0 + 0.15, z0 + 0.2, x0 + 0.15, z1 - 0.2, top);
    }
  }

  /** A white railing along an axis-aligned segment, with a thin collider. */
  railing(x0: number, z0: number, x1: number, z1: number, baseY: number, height = 1.05): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const ux = dx / len;
    const uz = dz / len;
    const thick = 0.16;
    this.collision.addBox(
      Math.min(x0, x1) - thick / 2,
      baseY,
      Math.min(z0, z1) - thick / 2,
      Math.max(x0, x1) + thick / 2,
      baseY + height,
      Math.max(z0, z1) + thick / 2,
      'railing',
    );
    const count = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      this.boxes.push({ x: x0 + dx * t, y: baseY + height / 2, z: z0 + dz * t, w: 0.07, h: height, d: 0.07, mat: 'white' });
    }
    const along = (y: number, s: number): void => {
      this.boxes.push({ x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, w: Math.abs(dx) + s * (ux === 0 ? 1 : 0) + (ux !== 0 ? 0 : s), h: s, d: Math.abs(dz) + (uz !== 0 ? 0 : s) + (uz !== 0 ? s : 0), mat: 'white' });
    };
    along(baseY + height, 0.08);
    along(baseY + height * 0.55, 0.05);
    along(baseY + 0.12, 0.05);
  }

  /** Low ventilation duct to slide under. `clearance` is the gap between the roof and the duct. */
  duct(x0: number, z0: number, x1: number, z1: number, roofY: number, clearance = 1.1, height = 1.25, mat: MatKey = 'red'): void {
    const y0 = roofY + clearance;
    this.box(x0, y0, z0, x1, y0 + height, z1, mat, { collide: true, kind: 'obstacle' });
    const inset = 0.08;
    this.box(x0 - inset, y0 + height * 0.15, z0 - inset, x1 + inset, y0 + height * 0.85, z1 + inset, mat === 'red' ? 'redDark' : 'metal', { cast: false });
    // Support legs at the corners (visual only, outside the running line).
    for (const [lx, lz] of [
      [x0 + 0.25, z0 + 0.25],
      [x1 - 0.25, z0 + 0.25],
      [x0 + 0.25, z1 - 0.25],
      [x1 - 0.25, z1 - 0.25],
    ]) {
      this.boxes.push({ x: lx, y: roofY + clearance / 2, z: lz, w: 0.18, h: clearance, d: 0.18, mat: 'darkMetal' });
    }
  }

  /** Red crate to vault (or jump) over. */
  vaultBox(x0: number, z0: number, x1: number, z1: number, roofY: number, height = 1.1): void {
    this.box(x0, roofY, z0, x1, roofY + height, z1, 'red', { collide: true, kind: 'obstacle' });
    const t = 0.06;
    this.box(x0 + t, roofY + height - t, z0 + t, x1 - t, roofY + height, z1 - t, 'redDark', { cast: false });
  }

  /** Air-conditioning unit: white body, dark grille, fan on top. */
  ac(x: number, z: number, roofY: number, w = 1.9, h = 1.25, d = 1.5, grille: 'N' | 'S' | 'E' | 'W' = 'N'): void {
    this.box(x - w / 2, roofY, z - d / 2, x + w / 2, roofY + h, z + d / 2, 'metal', { collide: true, kind: 'prop' });
    const g = 0.04;
    const gh0 = roofY + h * 0.2;
    const gh1 = roofY + h * 0.8;
    if (grille === 'N') this.box(x - w * 0.4, gh0, z + d / 2, x + w * 0.4, gh1, z + d / 2 + g, 'darkMetal', { cast: false });
    if (grille === 'S') this.box(x - w * 0.4, gh0, z - d / 2 - g, x + w * 0.4, gh1, z - d / 2, 'darkMetal', { cast: false });
    if (grille === 'E') this.box(x + w / 2, gh0, z - d * 0.4, x + w / 2 + g, gh1, z + d * 0.4, 'darkMetal', { cast: false });
    if (grille === 'W') this.box(x - w / 2 - g, gh0, z - d * 0.4, x - w / 2, gh1, z + d * 0.4, 'darkMetal', { cast: false });
    this.cylinders.push({ x, y: roofY + h, z, r: Math.min(w, d) * 0.3, h: 0.12, mat: 'darkMetal', axis: 'y' });
  }

  /** Tall red ventilation stack. */
  vent(x: number, z: number, roofY: number, h = 2.6): void {
    this.box(x - 0.45, roofY, z - 0.45, x + 0.45, roofY + h, z + 0.45, 'red', { collide: true, kind: 'prop' });
    this.box(x - 0.55, roofY + h, z - 0.55, x + 0.55, roofY + h + 0.18, z + 0.55, 'redDark', { cast: false });
    this.box(x - 0.5, roofY + 0.9, z - 0.5, x + 0.5, roofY + 1.05, z + 0.5, 'redDark', { cast: false });
  }

  /** Roof-access penthouse with a red door on the given side. */
  penthouse(x0: number, z0: number, x1: number, z1: number, roofY: number, h: number, door: 'N' | 'S' | 'E' | 'W'): void {
    this.box(x0, roofY, z0, x1, roofY + h, z1, 'white', { collide: true, kind: 'prop' });
    this.box(x0 - 0.12, roofY + h, z0 - 0.12, x1 + 0.12, roofY + h + 0.22, z1 + 0.12, 'concrete', { cast: false });
    const dw = 1.1;
    const dh = 2.15;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const t = 0.08;
    if (door === 'S') this.box(cx - dw / 2, roofY, z0 - t, cx + dw / 2, roofY + dh, z0, 'red', { cast: false });
    if (door === 'N') this.box(cx - dw / 2, roofY, z1, cx + dw / 2, roofY + dh, z1 + t, 'red', { cast: false });
    if (door === 'W') this.box(x0 - t, roofY, cz - dw / 2, x0, roofY + dh, cz + dw / 2, 'red', { cast: false });
    if (door === 'E') this.box(x1, roofY, cz - dw / 2, x1 + t, roofY + dh, cz + dw / 2, 'red', { cast: false });
    // A small lamp above the door.
    this.boxes.push({ x: door === 'W' || door === 'E' ? (door === 'E' ? x1 + 0.2 : x0 - 0.2) : cx, y: roofY + dh + 0.3, z: door === 'N' || door === 'S' ? (door === 'N' ? z1 + 0.2 : z0 - 0.2) : cz, w: 0.3, h: 0.12, d: 0.3, mat: 'black' });
  }

  /** Red pipe run along an axis, resting on small supports. */
  pipe(x0: number, z0: number, x1: number, z1: number, y: number, r = 0.16): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const axis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z';
    this.cylinders.push({ x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, r, h: len, mat: 'red', axis });
    this.collision.addBox(Math.min(x0, x1) - r, y - r, Math.min(z0, z1) - r, Math.max(x0, x1) + r, y + r, Math.max(z0, z1) + r, 'prop');
    const count = Math.max(1, Math.round(len / 4));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      this.boxes.push({ x: x0 + dx * t, y: y - r - 0.15, z: z0 + dz * t, w: 0.2, h: 0.3, d: 0.2, mat: 'darkMetal' });
    }
  }

  skylight(x: number, z: number, roofY: number, w = 1.6, d = 2.4): void {
    this.box(x - w / 2 - 0.1, roofY, z - d / 2 - 0.1, x + w / 2 + 0.1, roofY + 0.5, z + d / 2 + 0.1, 'white', { collide: true, kind: 'prop' });
    this.box(x - w / 2, roofY + 0.5, z - d / 2, x + w / 2, roofY + 0.56, z + d / 2, 'glass', { cast: false });
  }

  waterTank(x: number, z: number, roofY: number): void {
    const r = 1.4;
    this.cylinders.push({ x, y: roofY + 0.8, z, r, h: 2.8, mat: 'metal', axis: 'y' });
    this.cylinders.push({ x, y: roofY + 3.6, z, r: r + 0.05, h: 0.12, mat: 'darkMetal', axis: 'y' });
    for (const [ox, oz] of [
      [-0.9, -0.9],
      [0.9, -0.9],
      [-0.9, 0.9],
      [0.9, 0.9],
    ]) {
      this.boxes.push({ x: x + ox, y: roofY + 0.4, z: z + oz, w: 0.16, h: 0.8, d: 0.16, mat: 'darkMetal' });
    }
    this.collision.addBox(x - r, roofY, z - r, x + r, roofY + 3.7, z + r, 'prop');
  }

  /** Red strip painted along a roof edge to mark a take-off point. */
  edgeStrip(x0: number, z0: number, x1: number, z1: number, roofY: number): void {
    this.box(x0, roofY, z0, x1, roofY + 0.03, z1, 'red', { cast: false });
  }

  /** Red chevron on the floor pointing along the look direction `yaw` (yaw 0 = toward -Z). */
  chevron(x: number, z: number, roofY: number, yaw = 0): void {
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const arm = 1.1;
    for (const s of [1, -1]) {
      const dirX = (-fx + rx * s) * 0.7071;
      const dirZ = (-fz + rz * s) * 0.7071;
      const rotY = Math.atan2(-dirZ, dirX);
      this.boxes.push({ x: x + dirX * arm * 0.5, y: roofY + 0.015, z: z + dirZ * arm * 0.5, w: arm, h: 0.03, d: 0.28, mat: 'red', rotY, cast: false });
    }
  }

  /** Red band painted on a wall face to mark a wall-run surface. */
  wallBand(face: 'xMin' | 'xMax' | 'zMin' | 'zMax', at: number, a0: number, a1: number, y0: number, y1: number): void {
    const t = 0.05;
    if (face === 'xMin') this.box(at - t, y0, a0, at, y1, a1, 'red', { cast: false });
    if (face === 'xMax') this.box(at, y0, a0, at + t, y1, a1, 'red', { cast: false });
    if (face === 'zMin') this.box(a0, y0, at - t, a1, y1, at, 'red', { cast: false });
    if (face === 'zMax') this.box(a0, y0, at, a1, y1, at + t, 'red', { cast: false });
  }

  flag(x: number, z: number, roofY: number, h = 2.8): void {
    this.boxes.push({ x, y: roofY + h / 2, z, w: 0.07, h, d: 0.07, mat: 'darkMetal' });
    this.boxes.push({ x: x + 0.5, y: roofY + h - 0.3, z, w: 0.95, h: 0.55, d: 0.03, mat: 'orange', cast: false });
  }

  grate(x: number, z: number, roofY: number, w: number, d: number): void {
    this.box(x - w / 2, roofY, z - d / 2, x + w / 2, roofY + 0.04, z + d / 2, 'grate', { cast: false });
  }

  ramp(minX: number, minZ: number, maxX: number, maxZ: number, yLow: number, yHigh: number, axis: 'x' | 'z', sign: 1 | -1, mat: MatKey = 'red'): void {
    this.collision.addWedge(minX, minZ, maxX, maxZ, yLow, yHigh, axis, sign);
    this.ramps.push({ minX, minZ, maxX, maxZ, yLow, yHigh, axis, sign, mat });
  }

  checkpoint(id: number, label: string, spawn: SpawnPoint, trigger: AABB): void {
    this.checkpoints.push({ id, label, spawn, trigger });
  }

  hint(id: string, text: string, sub: string, box: AABB): void {
    this.hints.push({ id, text, sub, box });
  }
}

export function buildLevel(): LevelData {
  const b = new Builder();
  const route: Waypoint[] = [];

  // ------------------------------------------------------------------ 1. Tutorial
  b.rooftop(-13, -30, 13, 12, 0, { open: ['S'] });
  b.penthouse(-12.6, 4.6, -5.2, 11.6, 0, 3.2, 'S');
  b.ac(6.2, 7.2, 0, 2.2, 1.3, 1.6, 'S');
  b.ac(10.2, 3.0, 0, 1.6, 1.1, 1.6, 'W');
  b.ac(-9.5, -3.0, 0, 2.4, 1.2, 3.0, 'E');
  b.ac(-6.5, -12.5, 0, 1.8, 1.2, 1.4, 'N');
  b.vent(11.0, -13.0, 0);
  b.vent(11.0, -18.5, 0);
  b.pipe(12.3, -27, 12.3, 9.5, 0.42);
  b.skylight(-4.0, -21.0, 0);
  b.skylight(-1.4, -21.0, 0);
  b.skylight(-4.0, -24.5, 0);
  b.skylight(-1.4, -24.5, 0);
  b.waterTank(8.5, -24.0, 0);
  b.grate(3.5, -14.0, 0, 3.2, 4.2);
  b.box(-1.5, 0, -8.7, 1.5, 0.7, -8.0, 'red', { collide: true, kind: 'obstacle' });
  b.box(-1.44, 0.64, -8.64, 1.44, 0.7, -8.06, 'redDark', { cast: false });
  b.chevron(0, 5.0, 0);
  b.chevron(0, 2.0, 0);
  b.chevron(0, -1.5, 0);
  b.chevron(0, -25.5, 0);
  b.edgeStrip(-4, -30.3, 4, -29.85, 0);
  b.flag(-12.2, -28.8, 0);
  b.flag(12.2, -28.8, 0);
  b.hint('move', 'W A S D', 'MOVE', { minX: -13, minY: -1, minZ: 3, maxX: 13, maxY: 3, maxZ: 9 });
  b.hint('sprint', 'HOLD SHIFT', 'SPRINT', { minX: -13, minY: -1, minZ: -1.5, maxX: 13, maxY: 3, maxZ: 2.5 });
  b.hint('jump', 'SPACE', 'JUMP', { minX: -6, minY: -1, minZ: -6.5, maxX: 6, maxY: 3, maxZ: -3.5 });
  b.hint('gap', 'SPRINT + SPACE', 'CLEAR THE GAP', { minX: -9, minY: -1, minZ: -28.5, maxX: 9, maxY: 3, maxZ: -25 });

  b.rooftop(-9, -52, 9, -33, -0.4, { open: ['N', 'S'], roof: 'roofGray' });
  b.duct(-9, -41.2, 9, -38.8, -0.4, 1.1, 1.25, 'red');
  b.vaultBox(-1.5, -47.8, 1.5, -47.0, -0.4, 1.1);
  b.ac(-6.2, -36.0, -0.4, 1.8, 1.2, 1.4, 'E');
  b.ac(6.2, -36.0, -0.4, 1.8, 1.2, 1.4, 'W');
  b.skylight(5.5, -50.0, -0.4, 1.4, 2.0);
  b.vent(-7.3, -49.5, -0.4, 2.2);
  b.edgeStrip(-3, -52.3, 3, -51.85, -0.4);
  b.chevron(0, -52.8, -0.4);
  b.hint('slide', 'C  /  CTRL', 'SLIDE UNDER', { minX: -9, minY: -1.5, minZ: -37.6, maxX: 9, maxY: 1, maxZ: -34.5 });
  b.hint('vault', 'E', 'VAULT', { minX: -9, minY: -1.5, minZ: -45.6, maxX: 9, maxY: 1, maxZ: -43.2 });
  b.hint('restart', 'R', 'RESTART FROM CHECKPOINT', { minX: -9, minY: -1.5, minZ: -51.4, maxX: 9, maxY: 1, maxZ: -49.8 });
  b.checkpoint(0, 'ROOFTOP JUMPS', { x: 0, y: -0.4, z: -50.6, yaw: 0 }, { minX: -9, minY: -2, minZ: -51.4, maxX: 9, maxY: 2, maxZ: -49.8 });

  // -------------------------------------------------------------- 2. Rooftop jumps
  b.rooftop(-7, -72, 7, -56, 0.2, { open: ['N', 'S'] });
  b.ac(-4.2, -62.0, 0.2, 2.0, 1.2, 1.6, 'E');
  b.vent(5.0, -68.0, 0.2);
  b.ac(4.6, -59.0, 0.2, 1.6, 1.0, 1.6, 'S');
  b.edgeStrip(-2.5, -72.3, 2.5, -71.85, 0.2);
  b.chevron(0, -73.0, 0.2);

  b.rooftop(-2, -84, 2, -76.5, 0.2, { open: ['N', 'S'], roof: 'roofGray' });
  b.grate(0, -80.2, 0.2, 3.2, 6.0);

  b.rooftop(-7, -104, 7, -89, -0.2, { open: ['N', 'S'] });
  b.ac(-4.0, -95.0, -0.2, 2.2, 1.3, 1.8, 'E');
  b.ac(-4.0, -99.5, -0.2, 2.2, 1.3, 1.8, 'E');
  b.skylight(4.5, -93.0, -0.2, 1.6, 2.4);
  b.vent(4.8, -99.0, -0.2);
  b.edgeStrip(1, -104.3, 6.5, -103.85, -0.2);
  b.chevron(3.6, -101.5, -0.2, 0.5);
  b.flag(6.4, -102.5, -0.2);

  b.rooftop(0, -126, 16, -109.5, -0.8, { open: ['N', 'S'] });
  b.ac(12.5, -114.0, -0.8, 2.0, 1.2, 1.6, 'W');
  b.ac(12.5, -118.5, -0.8, 2.0, 1.2, 1.6, 'W');
  b.vent(2.0, -120.0, -0.8);
  b.pipe(15.4, -124, 15.4, -112, 0.0);
  b.skylight(7.5, -113.0, -0.8, 1.6, 2.4);
  b.edgeStrip(6, -126.3, 10, -125.85, -0.8);
  b.checkpoint(1, 'SLIDE', { x: 7, y: -0.8, z: -123.0, yaw: 0 }, { minX: 0, minY: -2, minZ: -124.4, maxX: 16, maxY: 2, maxZ: -122.4 });

  // ------------------------------------------------------------ 3. Sliding challenge
  b.rooftop(-2, -166, 14, -129, -0.8, { open: ['N', 'S'], roof: 'roofGray' });
  b.duct(-2, -137.2, 14, -134.8, -0.8, 1.1, 1.25, 'red');
  b.vaultBox(3, -143.8, 9, -143.0, -0.8, 1.1);
  b.duct(-2, -150.2, 14, -147.8, -0.8, 1.1, 1.25, 'red');
  b.duct(-2, -153.8, 14, -151.4, -0.8, 1.1, 1.25, 'red');
  b.ac(-0.2, -141.0, -0.8, 1.6, 1.1, 1.6, 'E');
  b.grate(6, -160.0, -0.8, 4.0, 3.0);
  b.chevron(7.5, -159.5, -0.8);
  b.chevron(7.5, -162.5, -0.8);
  b.edgeStrip(5.5, -166.3, 8, -165.85, -0.8);
  b.flag(0.5, -164.0, -0.8);
  b.hint('vault2', 'E', 'VAULT', { minX: -2, minY: -2, minZ: -141.8, maxX: 14, maxY: 1, maxZ: -139.6 });
  b.hint('wallrun', 'JUMP ALONG THE RED WALL', 'WALL RUN', { minX: 2, minY: -2, minZ: -163.5, maxX: 14, maxY: 3, maxZ: -158.5 });
  b.checkpoint(2, 'WALL RUN', { x: 7.5, y: -0.8, z: -161.0, yaw: 0 }, { minX: -2, minY: -2.2, minZ: -162.4, maxX: 14, maxY: 2, maxZ: -160.4 });

  // ------------------------------------------------------------------ 4. Wall run
  // A tall building runs along the right-hand side of a 12 m gap.
  b.rooftop(8, -204, 30, -166, 16, { railing: false, type: 'concrete', podiumTop: -17 });
  b.buildings[b.buildings.length - 1].tint = 0.1;
  b.wallBand('xMin', 8, -178, -166, 0.0, 3.0);
  b.wallBand('xMin', 8, -192, -178, -1.4, 1.6);
  b.rooftop(0, -204, 8, -178, -2.4, { open: ['N', 'W', 'E'] });
  // The west edge is only open between z -196 and -182 (the departure to the next roof).
  b.railing(0.15, -204, 0.15, -196, -2.4);
  b.railing(0.15, -182, 0.15, -178, -2.4);
  b.ac(2.0, -201.0, -2.4, 1.6, 1.1, 1.6, 'S');
  b.chevron(3.0, -189.0, -2.4, Math.PI / 2);
  b.chevron(1.5, -189.0, -2.4, Math.PI / 2);
  b.edgeStrip(-0.3, -191.5, 0.15, -186.5, -2.4);
  b.checkpoint(3, 'COMBINATION', { x: 4, y: -2.4, z: -194.0, yaw: Math.PI / 2 }, { minX: 0, minY: -4, minZ: -195.5, maxX: 8, maxY: 0, maxZ: -193.0 });

  // -------------------------------------------------------------- 5. Combination
  b.rooftop(-24, -196, -5, -182, -1.6, { open: ['E', 'W'] });
  b.vaultBox(-13.8, -190.4, -13.0, -188.4, -1.6, 1.1);
  b.ac(-22.0, -194.0, -1.6, 1.6, 1.1, 1.6, 'N');
  b.hint('wallrun2', 'JUMP ALONG THE RED WALL', 'WALL RUN', { minX: -12, minY: -3, minZ: -196, maxX: -9, maxY: 1, maxZ: -182 });
  b.edgeStrip(-24.3, -184.2, -23.85, -182.5, -1.6);
  // Second wall on the left-hand side this time.
  b.rooftop(-48, -182, -24, -170, 12, { railing: false, podiumTop: -17 });
  b.buildings[b.buildings.length - 1].tint = 0.3;
  b.wallBand('zMin', -182, -36, -24, -2.4, 0.6);
  b.wallBand('zMin', -182, -48, -36, -4.0, -1.0);
  b.rooftop(-48, -196, -36, -182, -3.2, { open: ['N', 'S'] });
  b.checkpoint(4, 'FINAL SPRINT', { x: -42, y: -3.2, z: -190.0, yaw: 0 }, { minX: -48, minY: -5, minZ: -191.5, maxX: -36, maxY: -1, maxZ: -189.0 });
  b.chevron(-42, -194.0, -3.2);
  b.edgeStrip(-44.5, -196.3, -39.5, -195.85, -3.2);
  b.hint('climb', 'JUMP AT THE LEDGE', 'CLIMB UP', { minX: -48, minY: -5, minZ: -196, maxX: -36, maxY: -1, maxZ: -193 });

  // This roof sits 2.4 m above the previous one: too high for a plain jump, so the
  // player jumps at the wall and ledge recovery carries them onto the roof.
  b.rooftop(-48, -212, -36, -200.5, -0.8, { open: ['N', 'S'], roof: 'roofGray' });
  b.wallBand('zMax', -200.5, -47.6, -36.4, -2.0, -0.8);
  b.edgeStrip(-47.5, -201.5, -36.5, -200.6, -0.8);
  b.duct(-48, -207.2, -36, -204.8, -0.8, 1.1, 1.25, 'red');
  b.edgeStrip(-44.5, -212.3, -39.5, -211.85, -0.8);

  b.rooftop(-48, -226, -36, -216, -1.4, { open: ['N', 'S'] });
  b.ac(-46.0, -219.0, -1.4, 1.6, 1.1, 1.6, 'E');
  b.ramp(-44.2, -226, -39.8, -222, -1.4, -0.2, 'z', -1, 'red');

  // -------------------------------------------------------------- 6. Final sprint
  b.rooftop(-50, -242, -34, -231, -2.6, { open: ['N', 'S'] });
  b.ac(-47.0, -236.0, -2.6, 2.0, 1.2, 1.6, 'E');
  b.ac(-37.0, -233.5, -2.6, 1.6, 1.1, 1.6, 'S');
  b.vent(-36.5, -239.0, -2.6);
  b.edgeStrip(-44.5, -242.3, -39.5, -241.85, -2.6);

  b.rooftop(-46, -260, -38, -248, -3.4, { open: ['N', 'S'], roof: 'roofGray' });
  b.grate(-42, -254.0, -3.4, 3.2, 8.0);
  b.edgeStrip(-44.5, -260.3, -39.5, -259.85, -3.4);
  b.flag(-45.2, -258.5, -3.4);
  b.flag(-38.8, -258.5, -3.4);

  b.rooftop(-48, -274, -36, -266, -4.2, { open: ['N', 'S'] });
  b.ac(-38.5, -269.0, -4.2, 1.6, 1.1, 1.6, 'S');
  b.edgeStrip(-44.5, -274.3, -39.5, -273.85, -4.2);

  b.rooftop(-56, -314, -28, -280.5, -5.8, { open: ['N'] });
  // Finish gate
  b.box(-47.0, -5.8, -298.6, -46.2, -1.4, -297.8, 'red', { collide: true, kind: 'prop' });
  b.box(-37.8, -5.8, -298.6, -37.0, -1.4, -297.8, 'red', { collide: true, kind: 'prop' });
  b.box(-47.4, -1.4, -298.8, -36.6, -0.4, -297.6, 'red', { cast: true });
  b.box(-47.6, -0.4, -298.9, -36.4, 0.0, -297.5, 'redDark', { cast: false });
  b.edgeStrip(-46.2, -300.2, -37.8, -299.4, -5.8);
  b.chevron(-42, -286.0, -5.8);
  b.chevron(-42, -290.0, -5.8);
  b.chevron(-42, -294.0, -5.8);
  b.penthouse(-55.6, -313.6, -46.0, -305.0, -5.8, 3.4, 'N');
  b.penthouse(-38.0, -313.6, -28.4, -305.0, -5.8, 3.4, 'N');
  b.ac(-31.5, -286.0, -5.8, 2.0, 1.2, 1.6, 'W');
  b.waterTank(-52.5, -285.5, -5.8);
  b.pipe(-28.6, -304, -28.6, -282, -5.4);
  b.flag(-55.0, -298.0, -5.8);
  b.flag(-29.0, -298.0, -5.8);

  // ------------------------------------------------------------ Automated route
  route.push(
    { x: 0, z: -5.0, action: 'run' },
    { x: 0, z: -7.4, action: 'jump', at: 0.45 },
    { x: 0, z: -29.8, action: 'jump', at: 0.4 },
    { x: 0, z: -39.0, action: 'slide', hold: 0.55 },
    { x: 0, z: -46.1, action: 'vault', at: 0.3 },
    { x: 0, z: -51.8, action: 'jump', at: 0.4 },
    { x: 0, z: -71.8, action: 'jump', at: 0.4 },
    { x: 0, z: -83.8, action: 'jump', at: 0.4 },
    { x: 3.5, z: -103.8, action: 'jump', at: 0.4 },
    { x: 8.0, z: -125.8, action: 'jump', at: 0.4 },
    { x: 6.5, z: -132.6, action: 'slide', hold: 0.5 },
    { x: 6.0, z: -142.1, action: 'vault', at: 0.3 },
    { x: 6.0, z: -145.4, action: 'slide', hold: 1.5 },
    { x: 7.5, z: -160.0, action: 'run' },
    { x: 7.5, z: -165.8, action: 'jump', at: 0.4 },
    { x: 4.5, z: -188.0, action: 'run' },
    { x: 0.2, z: -189.0, action: 'jump', at: 0.4 },
    { x: -12.1, z: -189.4, action: 'vault', at: 0.3 },
    { x: -20.0, z: -182.7, action: 'run' },
    { x: -23.8, z: -182.7, action: 'jump', at: 0.4 },
    { x: -42.0, z: -190.0, action: 'run' },
    { x: -42.0, z: -195.8, action: 'jump', at: 0.4 },
    { x: -42.0, z: -202.6, action: 'slide', hold: 0.6 },
    { x: -42.0, z: -211.8, action: 'jump', at: 0.4 },
    { x: -42.0, z: -225.8, action: 'jump', at: 0.4 },
    { x: -42.0, z: -241.8, action: 'jump', at: 0.4 },
    { x: -42.0, z: -259.8, action: 'jump', at: 0.4 },
    { x: -42.0, z: -273.8, action: 'jump', at: 0.4 },
    { x: -42.0, z: -298.2, action: 'finish', at: 0.6 },
  );

  const spawn: SpawnPoint = { x: 0, y: 0, z: 8, yaw: 0 };
  return {
    name: 'ROOFTOP FLOW',
    collision: b.collision,
    buildings: b.buildings,
    boxes: b.boxes,
    cylinders: b.cylinders,
    ramps: b.ramps,
    checkpoints: b.checkpoints,
    finish: { minX: -46.2, minY: -8, minZ: -299.2, maxX: -37.8, maxY: -2, maxZ: -297.2 },
    finishCenter: { x: -42, y: -5.8, z: -298.2 },
    hints: b.hints,
    route,
    spawn,
    killY: -14,
    exclusion: { minX: -72, minY: -200, minZ: -332, maxX: 48, maxY: 200, maxZ: 24 },
  };
}
