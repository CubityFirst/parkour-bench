import type { Face } from './CollisionWorld';

/**
 * Pure-data description of the one ROOFTOP FLOW level. No rendering code lives
 * here: `Level.ts` turns this into meshes and `CollisionWorld` boxes.
 *
 * Coordinates: +Y up, the route runs toward -Z. Roof "tops" are the walkable
 * surface heights. Jump gaps and heights were chosen against the numbers in
 * player/PlayerPhysics.ts (a full sprint-jump covers ~7 m on the flat).
 *
 * Section map (z):
 *   1 Tutorial          +16 ..  -58   run, sprint, vault, slide, short gap
 *   2 Rooftop jumps      -62 .. -173   four gaps, a climbable ledge
 *   3 Slide challenge   -178 .. -256   ducts and low vents
 *   4 Wall run          -256 .. -294   14 m gap, wall on the right
 *   5 Combination       -299 .. -376   vault, slide, ledge climb, wall run (left)
 *   6 Final sprint      -382 .. -519   six jumps to the red finish arch
 */

export type MatKey =
  | 'roof'
  | 'facade'
  | 'glass'
  | 'concrete'
  | 'white'
  | 'metal'
  | 'dark'
  | 'red';

export type V3 = [number, number, number];

export interface SolidDef {
  min: V3;
  max: V3;
  top: MatKey;
  side: MatKey;
  collide: boolean;
  wallrun?: Face[];
  /** Darken toward the bottom (cheap fake ambient occlusion on tall faces). */
  aoGradient?: boolean;
  label?: string;
}

export interface CylDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  length: number;
  axis: 'x' | 'y' | 'z';
  mat: MatKey;
  collide: boolean;
}

/** A thin square-section bar between two points (cables, braces). */
export interface BarDef {
  a: V3;
  b: V3;
  thickness: number;
  mat: MatKey;
}

export interface FlagDef {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
}

export interface CheckpointDef {
  id: number;
  /** Spawn position (feet) and facing. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Trigger volume. */
  min: V3;
  max: V3;
}

export interface HintDef {
  id: string;
  text: string;
  min: V3;
  max: V3;
}

export interface RouteRect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

export interface LevelLayout {
  solids: SolidDef[];
  cylinders: CylDef[];
  bars: BarDef[];
  flags: FlagDef[];
  checkpoints: CheckpointDef[];
  hints: HintDef[];
  spawn: { x: number; y: number; z: number; yaw: number };
  finish: { min: V3; max: V3 };
  /** Footprints of every route roof (the generator keeps neighbours clear). */
  routeRects: RouteRect[];
  bottom: number;
}

const BOTTOM = -90;

class Builder {
  solids: SolidDef[] = [];
  cylinders: CylDef[] = [];
  bars: BarDef[] = [];
  flags: FlagDef[] = [];
  checkpoints: CheckpointDef[] = [];
  hints: HintDef[] = [];
  routeRects: RouteRect[] = [];

  /** Solid, collidable prop. */
  prop(min: V3, max: V3, top: MatKey, side: MatKey, label?: string, wallrun?: Face[]): void {
    this.solids.push({ min, max, top, side, collide: true, label, wallrun });
  }

  /** Visual only. */
  deco(min: V3, max: V3, mat: MatKey): void {
    this.solids.push({ min, max, top: mat, side: mat, collide: false });
  }

  cyl(c: Omit<CylDef, 'collide'> & { collide?: boolean }): void {
    this.cylinders.push({ collide: false, ...c });
  }

  /**
   * A rooftop: a tall building whose top face is the walkable surface, with a
   * thin non-colliding sill around the edge. Returns its footprint.
   */
  roof(cx: number, w: number, zBack: number, len: number, top: number, side: MatKey = 'facade', label?: string): RouteRect {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const zFront = zBack - len;
    this.solids.push({
      min: [x0, BOTTOM, zFront],
      max: [x1, top, zBack],
      top: 'roof',
      side,
      collide: true,
      aoGradient: true,
      label: label ?? 'roof',
    });
    // Coping / sill strips (visual only).
    const t = 0.07;
    const wdt = 0.4;
    this.deco([x0, top, zFront], [x1, top + t, zFront + wdt], 'concrete');
    this.deco([x0, top, zBack - wdt], [x1, top + t, zBack], 'concrete');
    this.deco([x0, top, zFront + wdt], [x0 + wdt, top + t, zBack - wdt], 'concrete');
    this.deco([x1 - wdt, top, zFront + wdt], [x1, top + t, zBack - wdt], 'concrete');
    const rect = { x0, x1, z0: zFront, z1: zBack, top };
    this.routeRects.push(rect);
    return rect;
  }

  /** Tall neighbouring tower used for wall-running. */
  tower(x0: number, x1: number, zFront: number, zBack: number, top: number, face: Face): void {
    this.solids.push({
      min: [x0, BOTTOM, zFront],
      max: [x1, top, zBack],
      top: 'roof',
      side: 'glass',
      collide: true,
      aoGradient: true,
      wallrun: [face],
      label: 'wallrun-tower',
    });
    this.routeRects.push({ x0, x1, z0: zFront, z1: zBack, top });
  }

  /** Red marker line painted across the roof (jump indicators, guides). */
  paint(x0: number, x1: number, z0: number, z1: number, y: number): void {
    this.deco([x0, y + 0.002, z0], [x1, y + 0.03, z1], 'red');
  }

  /** Visual railing along a roof edge (posts + two rails). */
  railing(axis: 'x' | 'z', fixed: number, from: number, to: number, y: number): void {
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    const h = 1.05;
    const p = 0.05;
    if (axis === 'z') {
      this.deco([fixed - p, y + h - 0.04, lo], [fixed + p, y + h + 0.04, hi], 'metal');
      this.deco([fixed - 0.03, y + 0.5, lo], [fixed + 0.03, y + 0.55, hi], 'metal');
      for (let z = lo; z <= hi + 0.01; z += 2.4) this.deco([fixed - p, y, z - p], [fixed + p, y + h, z + p], 'metal');
    } else {
      this.deco([lo, y + h - 0.04, fixed - p], [hi, y + h + 0.04, fixed + p], 'metal');
      this.deco([lo, y + 0.5, fixed - 0.03], [hi, y + 0.55, fixed + 0.03], 'metal');
      for (let x = lo; x <= hi + 0.01; x += 2.4) this.deco([x - p, y, fixed - p], [x + p, y + h, fixed + p], 'metal');
    }
  }

  /** Air-conditioning unit with a fan grille on top. */
  ac(x: number, z: number, y: number, w = 2.2, d = 1.5, h = 1.15): void {
    this.prop([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], 'metal', 'white', 'ac');
    this.deco([x - w * 0.3, y + h, z - d * 0.3], [x + w * 0.3, y + h + 0.03, z + d * 0.3], 'dark');
    this.deco([x - w / 2 - 0.02, y + 0.15, z - d * 0.35], [x - w / 2, y + h - 0.2, z + d * 0.35], 'dark');
  }

  /** Small rooftop vent stack. */
  vent(x: number, z: number, y: number, h = 1.5): void {
    this.prop([x - 0.45, y, z - 0.45], [x + 0.45, y + h, z + 0.45], 'metal', 'concrete', 'vent');
    this.deco([x - 0.55, y + h, z - 0.55], [x + 0.55, y + h + 0.1, z + 0.55], 'white');
  }

  /** Stairwell penthouse with a red door on its -z face. */
  penthouse(x: number, z: number, y: number, w = 3.6, d = 3.6, h = 3): void {
    this.prop([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], 'concrete', 'white', 'penthouse');
    // Red door
    this.deco([x - 0.6, y, z - d / 2 - 0.03], [x + 0.6, y + 2.1, z - d / 2], 'red');
    this.deco([x - 0.75, y + 2.1, z - d / 2 - 0.05], [x + 0.75, y + 2.2, z - d / 2], 'metal');
    // Roof lip
    this.deco([x - w / 2 - 0.1, y + h, z - d / 2 - 0.1], [x + w / 2 + 0.1, y + h + 0.1, z + d / 2 + 0.1], 'metal');
  }

  /**
   * Overhead duct to slide under: a beam whose underside is 1.0 m above the
   * floor (slide height is 0.9 m, standing height 1.8 m) closed off by posts
   * at both roof edges so the slide lane is always the intended route.
   */
  duct(xMin: number, xMax: number, zFront: number, zBack: number, floor: number, thick = 1.4): void {
    const bottom = floor + 1.0;
    this.prop([xMin, bottom, zFront], [xMax, bottom + thick, zBack], 'metal', 'white', 'duct');
    // Red underside band that is visible when sliding in.
    this.deco([xMin + 0.6, bottom - 0.04, zFront + 0.15], [xMax - 0.6, bottom, zBack - 0.15], 'red');
    // Red end bands on the face
    this.deco([xMin, bottom + 0.18, zBack], [xMax, bottom + 0.42, zBack + 0.03], 'red');
    // Side posts
    this.prop([xMin, floor, zFront], [xMin + 0.6, bottom, zBack], 'red', 'red', 'duct-post');
    this.prop([xMax - 0.6, floor, zFront], [xMax, bottom, zBack], 'red', 'red', 'duct-post');
  }

  /** Low obstacle to vault: red top, concrete body. */
  vaultBlock(xMin: number, xMax: number, zFront: number, zBack: number, floor: number, h: number): void {
    this.prop([xMin, floor, zFront], [xMax, floor + h, zBack], 'red', 'concrete', 'vault');
  }

  /** Red lattice tower with an electrical cabinet at its foot (reference style). */
  craneTower(x: number, z: number, y: number, h: number): void {
    const s = 1.1;
    const p = 0.12;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this.prop([x + sx * s - p, y, z + sz * s - p], [x + sx * s + p, y + h, z + sz * s + p], 'red', 'red', 'crane-post');
      }
    }
    for (let yy = 1.6; yy < h; yy += 2.4) {
      this.deco([x - s, y + yy, z - s - 0.05], [x + s, y + yy + 0.12, z - s + 0.05], 'red');
      this.deco([x - s, y + yy, z + s - 0.05], [x + s, y + yy + 0.12, z + s + 0.05], 'red');
      this.deco([x - s - 0.05, y + yy, z - s], [x - s + 0.05, y + yy + 0.12, z + s], 'red');
      this.deco([x + s - 0.05, y + yy, z - s], [x + s + 0.05, y + yy + 0.12, z + s], 'red');
    }
    for (let yy = 0; yy < h - 2.4; yy += 2.4) {
      this.bars.push({ a: [x - s, y + yy + 1.6, z - s], b: [x + s, y + yy + 4, z - s], thickness: 0.07, mat: 'red' });
      this.bars.push({ a: [x + s, y + yy + 1.6, z + s], b: [x - s, y + yy + 4, z + s], thickness: 0.07, mat: 'red' });
    }
    // Base plate and cabinet
    this.deco([x - 1.5, y, z - 1.5], [x + 1.5, y + 0.12, z + 1.5], 'red');
    this.prop([x + 1.9, y, z - 0.6], [x + 2.5, y + 1.9, z + 0.8], 'red', 'red', 'cabinet');
    this.deco([x + 1.88, y + 1.0, z - 0.4], [x + 1.9, y + 1.7, z + 0.6], 'dark');
    // Red cable running off into the skyline
    this.bars.push({ a: [x, y + h, z], b: [x - 4, y + 1.0, z - 78], thickness: 0.09, mat: 'red' });
  }

  flag(x: number, y: number, z: number, yaw = 0, height = 3): void {
    this.flags.push({ x, y, z, yaw, height });
  }

  checkpoint(id: number, x: number, y: number, z: number, yaw = 0): void {
    this.checkpoints.push({
      id,
      x,
      y,
      z,
      yaw,
      min: [x - 7, y - 1, z - 2.2],
      max: [x + 7, y + 4, z + 2.2],
    });
    // Visible marker: red floor band + two slim gate posts (run-through, not solid).
    this.paint(x - 3, x + 3, z - 0.15, z + 0.15, y);
    this.deco([x - 3.2, y, z - 0.1], [x - 2.95, y + 2.2, z + 0.1], 'red');
    this.deco([x + 2.95, y, z - 0.1], [x + 3.2, y + 2.2, z + 0.1], 'red');
  }

  hint(id: string, text: string, xMin: number, xMax: number, zFront: number, zBack: number, y: number): void {
    this.hints.push({ id, text, min: [xMin, y - 2, zFront], max: [xMax, y + 6, zBack] });
  }
}

export function buildLevelLayout(): LevelLayout {
  const b = new Builder();

  // ===================================================================
  // SECTION 1 - Movement tutorial (big start roof)
  // ===================================================================
  const R1 = b.roof(0, 32, 16, 74, 0, 'facade', 'R1');
  // Back and side parapets around the spawn area
  b.prop([-16, 0, 15.6], [16, 1.1, 16], 'concrete', 'white', 'parapet');
  b.prop([-16, 0, -4], [-15.6, 0.9, 16], 'concrete', 'white', 'parapet');
  b.prop([15.6, 0, -4], [16, 0.9, 16], 'concrete', 'white', 'parapet');
  b.railing('z', -15.8, -4, -52, 0);
  b.railing('z', 15.8, -4, -52, 0);
  b.craneTower(-11, 3, 0, 11);
  b.penthouse(11.5, 6, 0);
  b.ac(-12.5, -20, 0);
  b.ac(-12.5, -23.2, 0, 2.2, 1.5, 0.9);
  b.ac(12.5, -12, 0);
  b.vent(13, -30, 0);
  b.vent(13, -32.5, 0, 1.1);
  b.ac(12.5, -44, 0);
  b.flag(-14.5, 0, -40, 0.3, 3.4);
  b.flag(14.5, 0, -52, -0.3, 3.4);
  // Low obstacle to vault / jump
  b.vaultBlock(-6, 6, -15.4, -14, 0, 1.0);
  // Slide frame
  b.duct(-4.6, 4.6, -35, -31, 0);
  // Tutorial gap takeoff line
  b.paint(-5, 5, -57.2, -56.7, 0);

  b.hint('move', 'WASD  RUN   ·   MOUSE  LOOK', -16, 16, 5, 17, 0);
  b.hint('sprint', 'HOLD  SHIFT  TO SPRINT', -16, 16, -6, 5, 0);
  b.hint('vault', 'PRESS  E  TO VAULT  (OR  SPACE  TO JUMP)', -16, 16, -14, -6, 0);
  b.hint('slide', 'PRESS  C  OR  CTRL  WHILE  RUNNING  TO  SLIDE', -16, 16, -30.5, -20, 0);
  b.hint('gap', 'SPRINT  +  SPACE  TO  JUMP  THE  GAP', -16, 16, -57, -42, 0);

  // ===================================================================
  // SECTION 2 - Rooftop jumps
  // ===================================================================
  // gap 4.2 -> R2
  const R2 = b.roof(2, 20, -62.2, 20, 0, 'facade', 'R2');
  b.penthouse(9.8, -66, 0, 3.6, 3.6, 3.2);
  b.ac(-6.4, -74, 0);
  b.vent(-6.8, -70, 0);
  b.railing('z', -7.8, -64, -80, 0);
  b.paint(-1.5, 5.5, -81.6, -81.1, 0);
  b.checkpoint(1, 2, 0, -71, 0);
  b.flag(10.5, 0, -78, 0.4, 3.2);
  b.hint('jumps', 'RED  MARKS  SHOW  WHERE  TO  JUMP', -8, 12, -80, -63, 0);

  // gap 4.6 -> R3 (1.2 lower)
  const R3 = b.roof(-1, 14, -86.8, 16, -1.2, 'glass', 'R3');
  b.ac(4.8, -92, -1.2, 2.0, 1.4);
  b.vent(-6.2, -97, -1.2);
  b.paint(-5, 3, -102.2, -101.7, -1.2);

  // gap 5.0 -> R4 (1.0 lower)
  const R4 = b.roof(4, 14, -107.8, 18, -2.2, 'facade', 'R4');
  b.vaultBlock(1, 7, -116.8, -115.8, -2.2, 0.85);
  b.ac(10, -111, -2.2, 1.8, 1.4);
  b.vent(-1.8, -121, -2.2);
  b.paint(0, 8, -125.2, -124.7, -2.2);

  // gap 5.0 -> R5 (0.6 higher)
  const R5 = b.roof(0, 14, -130.8, 16, -1.6, 'glass', 'R5');
  b.ac(-5.8, -136, -1.6, 1.8, 1.3);
  b.ac(5.8, -141, -1.6, 1.8, 1.3);
  b.paint(-4, 4, -146.6, -146.1, -1.6);

  // gap 4.8 -> R6 (ledge block + checkpoint)
  const R6 = b.roof(0, 18, -151.4, 22, -1.6, 'facade', 'R6');
  b.prop([-5, -1.6, -166.5], [5, -1.6 + 1.35, -160], 'white', 'concrete', 'ledge');
  b.deco([-5, -1.6 + 1.35, -160.04], [5, -1.6 + 1.43, -160], 'red');
  b.deco([-5.02, -1.6 + 1.35, -166.5], [-5, -1.6 + 1.43, -160], 'red');
  b.deco([5, -1.6 + 1.35, -166.5], [5.02, -1.6 + 1.43, -160], 'red');
  b.vent(-7.5, -156, -1.6);
  b.ac(7.4, -156, -1.6, 2.0, 1.4);
  b.railing('z', -8.8, -153, -172, -1.6);
  b.railing('z', 8.8, -153, -172, -1.6);
  b.paint(-4, 4, -172.9, -172.4, -1.6);
  b.checkpoint(2, 0, -1.6, -168.6, 0);
  b.hint('ledge', 'PRESS  E  TO  CLIMB  LEDGES', -9, 9, -160, -152, -1.6);

  // ===================================================================
  // SECTION 3 - Slide challenge (gap 4.4)
  // ===================================================================
  const R7 = b.roof(0, 16, -177.8, 78, -2.5, 'facade', 'R7');
  const f7 = -2.5;
  b.duct(-8, 8, -198, -192, f7);
  b.duct(-8, 8, -212, -206, f7);
  b.vaultBlock(-8, 8, -219.2, -218, f7, 1.1);
  b.duct(-8, 8, -236, -228, f7);
  b.duct(-8, 8, -244.5, -239, f7);
  b.flag(-8.6, f7, -200, 0, 3.4);
  b.hint('slide2', 'SLIDE  UNDER  THE  DUCTS  -  KEEP  YOUR  SPEED', -8, 8, -190, -178, f7);
  b.hint('wallrun', 'JUMP  TOWARD  THE  WALL  -  HOLD  W  TO  WALL-RUN  -  SPACE  TO  KICK  OFF', -8, 8, -254, -247, f7);
  b.paint(5.6, 8, -255.3, -254.8, f7); // takeoff beside the wall
  b.paint(6.9, 7.2, -254.5, -246, f7); // guide line to the wall edge
  b.checkpoint(3, 3.5, f7, -248.5, 0);

  // ===================================================================
  // SECTION 4 - Wall run (gap 14 m, wall on the right)
  // ===================================================================
  b.tower(8, 46, -283.8, -255.8, 12, '-x');
  // Red wall-run band painted on the wall face
  b.deco([7.93, -1.5, -283.8], [8.0, -0.7, -256.4], 'red');
  const R8 = b.roof(0, 16, -269.8, 24, -2.5, 'facade', 'R8');
  b.checkpoint(4, 0, -2.5, -279.5, 0);
  b.ac(-6.2, -288, -2.5, 2.0, 1.4);
  b.vent(-6.4, -273, -2.5);
  b.flag(-7.4, -2.5, -283, 0.2, 3.2);
  b.paint(-4, 4, -293.3, -292.8, -2.5);

  // ===================================================================
  // SECTION 5 - Combination (gap 5.0 -> R9)
  // ===================================================================
  const R9 = b.roof(-1, 16, -298.8, 28, -3.2, 'glass', 'R9');
  const f9 = -3.2;
  b.vaultBlock(-9, 7, -307.4, -306, f9, 1.15);
  b.duct(-9, 7, -321, -314, f9);
  b.ac(-8, -300.5, f9, 1.6, 1.2, 0.9);
  b.paint(-5, 3, -326.3, -325.8, f9);
  b.hint('combo', 'CHAIN  IT  ALL  TOGETHER', -9, 7, -304, -299, f9);

  // gap 5.4 -> R10 (ledge block, then wall-run gap on the left)
  const R10 = b.roof(0, 16, -332.2, 14, -3.2, 'facade', 'R10');
  const f10 = -3.2;
  b.prop([-8, f10, -346.2], [8, f10 + 1.9, -338.2], 'white', 'concrete', 'ledge-high');
  b.deco([-8, f10 + 1.9, -338.24], [8, f10 + 1.98, -338.2], 'red');
  b.paint(-7.2, -6.8, -345, -339, f10 + 1.9); // guide to the left wall
  b.paint(-8, -5.6, -346, -345.5, f10 + 1.9);
  b.checkpoint(5, 0, f10, -334.6, 0);
  b.hint('climb', 'JUMP  AT  TALL  LEDGES  TO  CLIMB  THEM', -8, 8, -338, -332, f10);
  b.hint('wallrun2', 'WALL-RUN  AGAIN  -  THIS  TIME  ON  THE  LEFT', -8, 8, -346, -339, f10 + 1.9);

  b.tower(-46, -8, -372.2, -346.2, 12, '+x');
  b.deco([-8.0, -1.2, -372.2], [-7.93, -0.4, -346.8], 'red');

  // gap 12 -> R11
  const R11 = b.roof(0, 16, -358.2, 18, -3.2, 'glass', 'R11');
  b.checkpoint(6, 0, -3.2, -366.5, 0);
  b.ac(6.2, -371, -3.2, 2.0, 1.4);
  b.paint(-4, 4, -375.7, -375.2, -3.2);

  // ===================================================================
  // SECTION 6 - Final sprint
  // ===================================================================
  const R12 = b.roof(-2, 14, -382.2, 14, -3.2, 'facade', 'R12'); // gap 6.0
  b.vent(-8.2, -388, -3.2);
  b.paint(-5, 1, -395.7, -395.2, -3.2);
  b.hint('final', 'FINAL  SPRINT  -  DON\'T  STOP!', -10, 6, -386, -378, -3.2);

  const R13 = b.roof(2, 12, -401.8, 12.4, -4.2, 'glass', 'R13'); // gap 5.6
  b.ac(6.6, -407, -4.2, 1.8, 1.3);
  b.paint(-1, 5, -413.7, -413.2, -4.2);

  const R14 = b.roof(-1, 12, -420, 12, -5.0, 'facade', 'R14'); // gap 5.8
  b.vaultBlock(-3, 1, -426.4, -425.6, -5.0, 0.7);
  b.paint(-4, 2, -431.5, -431, -5.0);

  const R15 = b.roof(1.5, 12, -438, 12, -6.0, 'glass', 'R15'); // gap 6.0
  b.ac(-3.8, -443, -6.0, 1.8, 1.3);
  b.paint(-1.5, 4.5, -449.5, -449, -6.0);

  const R16 = b.roof(0, 12, -456.2, 12, -7.0, 'facade', 'R16'); // gap 6.2
  b.paint(-3, 3, -467.7, -467.2, -7.0);

  // gap 6.4 -> finish roof
  const R17 = b.roof(0, 24, -474.6, 44, -8.0, 'facade', 'R17');
  const f17 = -8.0;
  // Finish arch: two posts, a beam and a hanging banner.
  b.prop([-10.6, f17, -500.4], [-9.8, f17 + 9, -499.6], 'red', 'red', 'finish-post');
  b.prop([9.8, f17, -500.4], [10.6, f17 + 9, -499.6], 'red', 'red', 'finish-post');
  b.deco([-10.6, f17 + 8.2, -500.5], [10.6, f17 + 9.2, -499.5], 'red');
  b.deco([-9.8, f17 + 6.6, -500.3], [9.8, f17 + 8.2, -499.7], 'white');
  b.deco([-1.8, f17 + 7.0, -500.35], [1.8, f17 + 7.8, -499.65], 'red');
  // Finish line painted across the roof
  b.paint(-12, 12, -501.2, -498.8, f17);
  b.deco([-12, f17 + 0.03, -500.15], [12, f17 + 0.04, -499.85], 'white');
  b.flag(-11.4, f17, -490, 0, 3.6);
  b.flag(11.4, f17, -490, 0, 3.6);
  b.flag(-11.4, f17, -510, 0, 3.6);
  b.flag(11.4, f17, -510, 0, 3.6);
  b.railing('z', -11.8, -480, -516, f17);
  b.railing('z', 11.8, -480, -516, f17);
  b.ac(-8, -508, f17, 2.4, 1.6);
  b.ac(8, -512, f17, 2.4, 1.6);
  b.hint('finish', 'CROSS  THE  RED  LINE', -12, 12, -496, -484, f17);

  // Keep unused rect handles referenced for readability of the layout script.
  void [R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12, R13, R14, R15, R16, R17];

  return {
    solids: b.solids,
    cylinders: b.cylinders,
    bars: b.bars,
    flags: b.flags,
    checkpoints: b.checkpoints,
    hints: b.hints,
    spawn: { x: 0, y: 0, z: 10, yaw: 0 },
    finish: { min: [-12, f17 - 1, -500.8], max: [12, f17 + 6, -499.2] },
    routeRects: b.routeRects,
    bottom: BOTTOM,
  };
}
