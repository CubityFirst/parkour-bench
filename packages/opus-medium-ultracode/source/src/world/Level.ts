/**
 * The rooftop course. Built from axis-aligned boxes (plus a few cylinders for decoration),
 * merged into one mesh per material to keep draw calls low. Every solid piece also
 * registers an AABB in the CollisionWorld, so what you see is exactly what you collide with.
 *
 * Route (player runs toward -Z):
 *   1 Tutorial        z  18 … -48   run, sprint, vault, slide, short gap
 *   2 Rooftop jumps   z -51 … -128  sprint jumps of 4.5–5 m, narrow bridge, ledge climb
 *   3 Slide challenge z-128 … -160  vent ducts you must slide under, a vault wall
 *   4 Wall run        z-160 … -176  16 m gap beside a red wall (jump distance ≈ 6.7 m)
 *   5 Combination     z-176 … -236  vault, 2 m climb, slide, left-side wall run
 *   6 Final sprint    z-236 … -400  two gap jumps, zipline down to the finish roof
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CollisionWorld, type AABB, type ColliderTags } from './CollisionWorld';
import type { Materials } from './Materials';
import type { CheckpointDef } from './Checkpoints';
import type { Zipline } from '../player/ParkourSystem';

export interface HintZone {
  box: AABB;
  text: string;
  shown?: boolean;
}

export interface SectionDef {
  name: string;
  /** Section starts when player z is below this value. */
  startZ: number;
}

export interface LevelData {
  spawn: { x: number; y: number; z: number; yaw: number };
  checkpoints: CheckpointDef[];
  finish: AABB;
  hints: HintZone[];
  sections: SectionDef[];
  ziplines: Zipline[];
  exclusion: THREE.Box3[];
  dispose(): void;
}

type MatKey = keyof Materials;

const STREET_Y = -80;

class Builder {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>();
  private noShadow = new Map<MatKey, THREE.BufferGeometry[]>();
  readonly exclusion: THREE.Box3[] = [];
  private meshes: THREE.Mesh[] = [];

  constructor(
    readonly scene: THREE.Scene,
    readonly world: CollisionWorld,
    readonly mats: Materials,
  ) {}

  /** Visual box (and optional collider) from min/max corners. */
  box(mat: MatKey, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, collide: boolean | ColliderTags = true, castShadow = true): void {
    const w = Math.abs(x1 - x0);
    const h = Math.abs(y1 - y0);
    const d = Math.abs(z1 - z0);
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.push(mat, g, castShadow);
    if (collide) this.world.add(x0, y0, z0, x1, y1, z1, collide === true ? {} : collide);
  }

  /** Vertical cylinder (visual only unless collide). */
  cyl(mat: MatKey, x: number, z: number, y0: number, y1: number, r: number, collide = false, seg = 12): void {
    const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg);
    g.translate(x, (y0 + y1) / 2, z);
    this.push(mat, g, true);
    if (collide) this.world.add(x - r, y0, z - r, x + r, y1, z + r);
  }

  /** Horizontal pipe along X or Z (visual only). */
  pipe(mat: MatKey, axis: 'x' | 'z', a0: number, a1: number, y: number, c: number, r: number): void {
    const g = new THREE.CylinderGeometry(r, r, Math.abs(a1 - a0), 10);
    if (axis === 'x') {
      g.rotateZ(Math.PI / 2);
      g.translate((a0 + a1) / 2, y, c);
    } else {
      g.rotateX(Math.PI / 2);
      g.translate(c, y, (a0 + a1) / 2);
    }
    this.push(mat, g, true);
  }

  push(mat: MatKey, g: THREE.BufferGeometry, castShadow: boolean): void {
    const map = castShadow ? this.parts : this.noShadow;
    let list = map.get(mat);
    if (!list) {
      list = [];
      map.set(mat, list);
    }
    list.push(g);
  }

  /**
   * A level building: facade body down to the street, a slightly overhanging roof slab,
   * and optional parapets on its sides. The whole volume is one collider.
   */
  building(x0: number, x1: number, z0: number, z1: number, top: number, opts: { parapet?: ('l' | 'r' | 'f' | 'b')[]; glass?: boolean; wallRun?: { x: number; z: number } } = {}): void {
    const minZ = Math.min(z0, z1);
    const maxZ = Math.max(z0, z1);
    const bodyMat: MatKey = opts.glass ? 'glass' : 'facade';
    // Body (visual) – slightly inset so the roof slab reads as a cornice.
    this.box(bodyMat, x0 + 0.15, x1 - 0.15, STREET_Y, top - 0.6, minZ + 0.15, maxZ - 0.15, false, true);
    // Roof slab.
    this.box('roof', x0, x1, top - 0.6, top, minZ, maxZ, false, true);
    // Single collider for the whole building.
    this.world.add(x0, STREET_Y, minZ, x1, top, maxZ, opts.wallRun ? { wallRun: true, wallRunNormal: opts.wallRun } : {});
    this.exclusion.push(new THREE.Box3(new THREE.Vector3(x0, STREET_Y, minZ), new THREE.Vector3(x1, top + 20, maxZ)));
    const pt = 0.35;
    const ph = 0.9;
    for (const p of opts.parapet ?? []) {
      if (p === 'l') this.box('white', x0, x0 + pt, top, top + ph, minZ, maxZ);
      if (p === 'r') this.box('white', x1 - pt, x1, top, top + ph, minZ, maxZ);
      if (p === 'b') this.box('white', x0, x1, top, top + ph, maxZ - pt, maxZ);
      if (p === 'f') this.box('white', x0, x1, top, top + ph, minZ, minZ + pt);
    }
  }

  /** Red take-off strip painted at a jump edge (visual). */
  edgeMark(x0: number, x1: number, zEdge: number, top: number, depth = 1.2): void {
    this.box('red', x0, x1, top, top + 0.025, zEdge, zEdge + depth, false, false);
  }

  /** Rooftop AC unit with a dark grille (solid). */
  acUnit(x: number, z: number, top: number, w = 1.6, d = 1.2, h = 1.1): void {
    this.box('gray', x - w / 2, x + w / 2, top, top + h, z - d / 2, z + d / 2);
    this.box('dark', x - w / 2 + 0.12, x + w / 2 - 0.12, top + h, top + h + 0.04, z - d / 2 + 0.12, z + d / 2 - 0.12, false, false);
    this.cyl('dark', x, z, top + h + 0.02, top + h + 0.08, Math.min(w, d) * 0.3, false, 16);
  }

  /** Stair head / roof access box with a red door facing +Z (solid). */
  stairHead(x0: number, x1: number, z0: number, z1: number, top: number, h = 3): void {
    this.box('white', x0, x1, top, top + h, z0, z1);
    this.box('gray', x0 - 0.1, x1 + 0.1, top + h, top + h + 0.2, z0 - 0.1, z1 + 0.1, false);
    const cx = (x0 + x1) / 2;
    this.box('red', cx - 0.5, cx + 0.5, top, top + 2.1, z1, z1 + 0.06, false);
  }

  /** Metal railing along X or Z (solid, low). */
  railing(axis: 'x' | 'z', a0: number, a1: number, c: number, top: number): void {
    const h = 1.05;
    if (axis === 'x') this.box('metal', a0, a1, top + h - 0.06, top + h, c - 0.04, c + 0.04, false);
    else this.box('metal', c - 0.04, c + 0.04, top + h - 0.06, top + h, a0, a1, false);
    const n = Math.max(2, Math.round(Math.abs(a1 - a0) / 1.5));
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      if (axis === 'x') this.box('metal', a - 0.03, a + 0.03, top, top + h, c - 0.03, c + 0.03, false);
      else this.box('metal', c - 0.03, c + 0.03, top, top + h, a - 0.03, a + 0.03, false);
    }
    // One thin collider for the whole run.
    if (axis === 'x') this.world.add(Math.min(a0, a1), top, c - 0.06, Math.max(a0, a1), top + h, c + 0.06);
    else this.world.add(c - 0.06, top, Math.min(a0, a1), c + 0.06, top + h, Math.max(a0, a1));
  }

  /** Low red vent duct spanning X that must be slid under (bottom `gap` above the roof). */
  slideDuct(x0: number, x1: number, z0: number, z1: number, top: number, gap = 1.05, height = 1.9): void {
    this.box('red', x0, x1, top + gap, top + gap + height, z0, z1, { noClimb: true });
    // Flanges and a pipe on top for detail.
    this.box('white', x0, x1, top + gap - 0.05, top + gap, z0 - 0.05, z1 + 0.05, false, false);
    this.pipe('gray', 'x', x0, x1, top + gap + height + 0.25, (z0 + z1) / 2, 0.25);
    // Support legs outside the walkable width (beyond the building edge).
    for (const x of [x0 - 0.3, x1 + 0.3]) this.box('gray', x - 0.2, x + 0.2, top - 3, top + gap + height, (z0 + z1) / 2 - 0.2, (z0 + z1) / 2 + 0.2, false);
  }

  /** Low vaultable barrier (white body, red top rail). */
  vaultBox(x0: number, x1: number, z0: number, z1: number, top: number, h = 1.0): void {
    this.box('white', x0, x1, top, top + h - 0.12, z0, z1, { vault: true });
    this.box('red', x0, x1, top + h - 0.12, top + h, z0, z1, { vault: true });
  }

  /** Lattice tower (red), e.g. holding the zipline. */
  tower(x: number, z: number, base: number, h: number, mat: MatKey = 'red'): void {
    const s = 0.9;
    for (const [dx, dz] of [
      [-s, -s],
      [s, -s],
      [-s, s],
      [s, s],
    ])
      this.box(mat, x + dx - 0.09, x + dx + 0.09, base, base + h, z + dz - 0.09, z + dz + 0.09, false);
    for (let y = base + 1.2; y < base + h; y += 1.6) {
      this.box(mat, x - s, x + s, y, y + 0.1, z - s - 0.05, z - s + 0.05, false);
      this.box(mat, x - s, x + s, y, y + 0.1, z + s - 0.05, z + s + 0.05, false);
      this.box(mat, x - s - 0.05, x - s + 0.05, y, y + 0.1, z - s, z + s, false);
      this.box(mat, x + s - 0.05, x + s + 0.05, y, y + 0.1, z - s, z + s, false);
    }
    this.box(mat, x - s - 0.3, x + s + 0.3, base, base + 0.15, z - s - 0.3, z + s + 0.3, false);
    // Electrical box on the tower like a real rooftop mast.
    this.box(mat, x - 0.6, x + 0.6, base + 1.0, base + 2.4, z + s + 0.05, z + s + 0.55, false);
    this.world.add(x - s - 0.1, base, z - s - 0.1, x + s + 0.1, base + h, z + s + 0.1);
  }

  /** Two masts either side of x = cx (3 m apart from centre) joined by a crossbar at the top. */
  gantry(cx: number, z: number, base: number, h: number): void {
    this.tower(cx - 3.2, z, base, h);
    this.tower(cx + 3.2, z, base, h);
    this.box('red', cx - 3.2, cx + 3.2, base + h - 0.5, base + h, z - 0.25, z + 0.25, false);
    this.box('redGlow', cx - 0.3, cx + 0.3, base + h - 0.9, base + h - 0.5, z - 0.3, z + 0.3, false);
  }

  /** Thin cable between two points (visual). */
  cable(a: THREE.Vector3, b: THREE.Vector3, r = 0.035, mat: MatKey = 'dark'): void {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, 6);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
    this.push(mat, g, true);
  }

  /** Merge collected geometry into one mesh per material (and shadow mode). */
  finalize(): void {
    for (const [map, shadow] of [
      [this.parts, true],
      [this.noShadow, false],
    ] as const) {
      for (const [key, list] of map) {
        const merged = mergeGeometries(list, false);
        for (const g of list) g.dispose();
        if (!merged) continue;
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, this.mats[key]);
        mesh.castShadow = shadow;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        this.scene.add(mesh);
        this.meshes.push(mesh);
      }
    }
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.removeFromParent();
      m.geometry.dispose();
    }
  }
}

export function buildLevel(scene: THREE.Scene, world: CollisionWorld, mats: Materials): LevelData {
  const b = new Builder(scene, world, mats);
  const hints: HintZone[] = [];
  const hint = (x0: number, x1: number, z0: number, z1: number, y0: number, text: string): void => {
    hints.push({ box: { minX: x0, maxX: x1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), minY: y0 - 3, maxY: y0 + 6 }, text });
  };
  const cps: CheckpointDef[] = [];
  const cp = (name: string, section: number, x: number, y: number, z: number, tx0: number, tx1: number, tz0: number, tz1: number): void => {
    cps.push({ name, section, x, y, z, yaw: 0, trigger: { minX: tx0, maxX: tx1, minY: y - 1, maxY: y + 4, minZ: Math.min(tz0, tz1), maxZ: Math.max(tz0, tz1) } });
  };

  // ======================================================== Section 1 — Tutorial (roof A, y = 0)
  b.building(-12, 12, -48, 18, 0, { parapet: ['l', 'r', 'b'] });
  cp('START', 1, 0, 0, 12, -12, 12, 10, 14);
  // Decor along the sides (kept out of the central lane).
  b.stairHead(-11.6, -7.6, 6, 10, 0);
  b.acUnit(9.5, 8, 0);
  b.acUnit(9.5, 4.5, 0);
  b.acUnit(-9.6, -9, 0, 1.4, 2.2);
  b.cyl('white', 9, -30, 0, 3.4, 1.3, true, 20); // water tank
  b.box('gray', 7.6, 10.4, 3.4, 3.6, -31.4, -28.6, false);
  b.pipe('red', 'z', -46, -24, 0.35, 11.3, 0.18);
  // Obstacle 1: low barrier (vault with E or jump over).
  b.vaultBox(-3.5, 3.5, -4.8, -4.0, 0);
  // Slide duct spanning the whole roof.
  b.slideDuct(-11.65, 11.65, -21, -18.5, 0);
  // Grate decor near the start (like a rooftop drain cover).
  b.box('dark', -1.6, 1.6, 0, 0.03, 4, 6.4, false, false);
  b.edgeMark(-12, 12, -48, 0);
  hint(-12, 12, 13, 18, 0, 'Use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move, hold <kbd>Shift</kbd> to sprint');
  hint(-12, 12, -1, 3, 0, 'Low barrier: press <kbd>E</kbd> to vault, or jump it with <kbd>Space</kbd>');
  hint(-12, 12, -14, -9, 0, 'Sprint, then press <kbd>Ctrl</kbd> or <kbd>C</kbd> to slide under the duct');
  hint(-12, 12, -38, -30, 0, 'Sprint and press <kbd>Space</kbd> at the red edge. Hold it to jump higher');

  // ======================================================== Section 2 — Rooftop jumps
  b.building(-10, 10, -72, -51, 0, { parapet: ['l', 'r'] });
  cp('ROOFTOP JUMPS', 2, 0, 0, -55, -10, 10, -58, -52);
  b.acUnit(-7.5, -60, 0);
  b.acUnit(-7.5, -64, 0);
  b.stairHead(6, 9.6, -66, -62, 0);
  b.edgeMark(-10, 10, -72, 0);
  hint(-10, 10, -60, -56, 0, 'Red marks the route. Sprint jumps carry you much further');

  b.building(-6, 12, -94, -76.5, -1, { parapet: ['l', 'r'] });
  b.acUnit(9.4, -80, -1, 1.4, 2.4);
  b.cyl('gray', -3.5, -88, -1, 0.9, 0.45, true, 14);
  b.edgeMark(-6, 12, -94, -1);

  b.building(-4, 14, -116, -99, -2.5, { parapet: ['l', 'r'] });
  b.acUnit(-1.5, -103, -2.5);
  b.acUnit(11.5, -110, -2.5, 1.4, 2);
  b.box('gray', -3.6, -0.5, -2.5, -1.9, -114.5, -111, true); // low skylight block
  b.box('glass', -3.4, -0.7, -1.9, -1.86, -114.3, -111.2, false, false);
  // Narrow bridge (red-edged beam) to the climb.
  b.box('white', 4.3, 5.7, -2.9, -2.5, -128, -116);
  b.box('red', 4.3, 4.4, -2.5, -2.45, -128, -116, false, false);
  b.box('red', 5.6, 5.7, -2.5, -2.45, -128, -116, false, false);
  b.box('gray', 4.7, 5.3, -7, -2.9, -122.3, -121.7, false); // support strut
  hint(3, 7, -120, -116, -2.5, 'Jump at a ledge to grab it and climb up automatically');

  // ======================================================== Section 3 — Slide challenge (roof E, y = -1)
  b.building(-2, 12, -160, -128, -1, { parapet: ['l'] });
  b.box('red', -2, 12, -1.0, -0.95, -128.3, -128, false, false); // red ledge trim to climb
  b.box('red', -2, 12, -1.6, -1.0, -128.12, -127.98, false, false);
  cp('SLIDE CHALLENGE', 3, 5, -1, -131, -2, 12, -133, -128.2);
  b.slideDuct(-1.65, 12, -136.5, -134.5, -1);
  b.slideDuct(-1.65, 12, -142.5, -140.5, -1, 1.0);
  b.vaultBox(-1.65, 12, -147.2, -146.4, -1);
  hint(-2, 12, -134, -131, -1, 'Hold slide to keep your momentum under the vents');

  // ======================================================== Section 4 — Wall run
  cp('WALL RUN', 4, 9.9, -1, -151, -2, 12, -152, -149);
  // Guide stripe leading to the red wall.
  b.box('red', 9.5, 10.3, -1, -0.975, -159.8, -152, false, false);
  b.edgeMark(-2, 12, -160, -1, 0.8);
  // Tall building with a red wall-run face (west face at x = 10.6).
  b.building(10.6, 19, -176, -160.5, 8, { wallRun: { x: -1, z: 0 } });
  b.box('red', 10.48, 10.6, -2.5, 5.5, -176, -160.5, false, true);
  for (let z = -175; z < -161; z += 2) b.box('white', 10.44, 10.48, -2.5, 5.5, z, z + 0.1, false, false);
  hint(-2, 12, -156, -152, -1, 'Wall run: sprint along the red wall and jump beside it. <kbd>Space</kbd> kicks off');

  // ======================================================== Section 5 — Parkour combination
  b.building(-4, 12, -195, -176, -2.5, { parapet: ['l'] });
  cp('COMBINATION', 5, 6, -2.5, -180, -4, 12, -183, -176.2);
  b.vaultBox(-3.65, 12, -186, -185.2, -2.5, 1.05);
  b.acUnit(9.8, -191, -2.5, 1.2, 1.6);
  b.edgeMark(-4, 12, -195, -2.5, 0.8);
  hint(-4, 12, -184, -181, -2.5, 'Vault, climb, slide, wall run. Keep your speed up');

  // Roof G sits 2.5 m higher: jump and grab the red ledge.
  b.building(-6, 10, -222, -197, 0, { parapet: ['r'] });
  b.box('red', -6, 10, -0.7, 0, -197.12, -196.98, false, false);
  b.box('red', -6, 10, 0, 0.03, -198.2, -197, false, false);
  b.slideDuct(-6, 9.65, -209, -207, 0);
  b.acUnit(7.8, -214, 0, 1.4, 1.4);
  b.box('red', -5.2, -4.2, 0, 0.025, -221.8, -212, false, false); // guide to the left wall
  b.edgeMark(-6, 10, -222, 0, 0.8);
  // Left wall-run building (east face at x = -5.2).
  b.building(-14, -5.2, -235.8, -222.5, 7, { wallRun: { x: 1, z: 0 } });
  b.box('red', -5.2, -5.08, -3, 4.5, -235.8, -222.5, false, true);
  for (let z = -235; z < -223; z += 2) b.box('white', -5.08, -5.04, -3, 4.5, z, z + 0.1, false, false);
  hint(-6, 10, -218, -213, 0, 'Wall run on the left wall');

  // ======================================================== Section 6 — Final sprint
  b.building(-8, 8, -262, -236, -1, { parapet: ['r'] });
  cp('FINAL SPRINT', 6, 0, -1, -242, -8, 8, -244, -236.2);
  b.stairHead(4, 7.6, -252, -248, -1);
  b.acUnit(-6, -256, -1);
  b.edgeMark(-8, 8, -262, -1);

  b.building(-6, 8, -285, -267, -2, { parapet: ['l', 'r'] });
  b.vaultBox(-5.65, 7.65, -276.4, -275.6, -2, 1.0);
  b.edgeMark(-6, 8, -285, -2);

  b.building(-4, 10, -307, -290.5, -2.5, { parapet: ['l', 'r'] });
  cp('ZIPLINE', 6, 3, -2.5, -293, -4, 10, -296, -290.7);
  // Zipline gantry (two red lattice masts + crossbar); the rider passes between the masts.
  const zipA = new THREE.Vector3(3, 0.95, -303.5);
  const zipB = new THREE.Vector3(3, -9.35, -372);
  b.gantry(3, -306, -2.5, 6.2);
  b.cable(new THREE.Vector3(3, 1.6, -306), zipA, 0.04, 'red');
  b.cable(zipA, zipB, 0.04, 'red');
  // Low red plinth under the cable start marks where to jump.
  b.box('red', 1.6, 4.4, -2.5, -2.4, -303.5, -299.5, true);
  b.edgeMark(-4, 10, -307, -2.5, 0.6);
  hint(-4, 10, -299, -295, -2.5, 'Jump up to grab the zipline. <kbd>Space</kbd> lets go');

  // Landing roof K (y = -12) after the zipline.
  b.building(-10, 10, -400, -366, -12, { parapet: ['l', 'r'] });
  b.gantry(3, -376, -12, 3.6); // cable anchor
  b.cable(zipB, new THREE.Vector3(3, -8.6, -376), 0.04, 'red');
  b.acUnit(-7.5, -392, -12);
  b.acUnit(8, -388, -12, 1.4, 2.2);
  b.edgeMark(-10, 10, -400, -12);
  hint(-10, 10, -384, -378, -12, 'Final stretch: two more gaps to the finish');

  // Roof L: low barrier then a jump.
  b.building(-7, 9, -424, -404.5, -12.5, { parapet: ['l', 'r'] });
  b.vaultBox(-6.65, 8.65, -412.4, -411.6, -12.5, 1.0);
  b.edgeMark(-7, 9, -424, -12.5);

  // Finish roof M (y = -13.5): open roof with the red finish arch.
  b.building(-10, 10, -462, -429, -13.5, { parapet: ['l', 'r', 'f'] });
  b.box('red', -9.6, -8.6, -13.5, -5.5, -450.5, -449.5, false);
  b.box('red', 8.6, 9.6, -13.5, -5.5, -450.5, -449.5, false);
  b.box('redGlow', -9.6, 9.6, -6.5, -5.5, -450.5, -449.5, false);
  b.box('red', -10, 10, -13.5, -13.475, -450.6, -449.4, false, false);
  b.stairHead(4, 8, -460, -456, -13.5);
  b.acUnit(-7.5, -457, -13.5);
  const finish: AABB = { minX: -10, maxX: 10, minY: -14.5, maxY: -5.5, minZ: -451, maxZ: -449 };

  // ------------------------------------------------ extra set dressing near the route
  // Antenna masts and a billboard on the wall-run tower for silhouette interest.
  b.cyl('metal', 16, -165, 8, 16, 0.08);
  b.cyl('metal', 17.5, -171, 8, 13, 0.06);
  b.box('white', 12, 18.5, 8, 12, -175.5, -175.2, false);
  b.box('orange', 12.3, 18.2, 8.3, 11.7, -175.6, -175.5, false, false);
  b.cyl('metal', -10, -230, 7, 14, 0.08);
  // Red pipes running along roof sides.
  b.pipe('red', 'z', -158, -130, -0.7, -1.6, 0.14);
  b.pipe('red', 'z', -260, -240, -0.6, 7.5, 0.16);

  b.finalize();

  const sections: SectionDef[] = [
    { name: 'MOVEMENT TUTORIAL', startZ: 100 },
    { name: 'ROOFTOP JUMPS', startZ: -50 },
    { name: 'SLIDE CHALLENGE', startZ: -128.5 },
    { name: 'WALL RUN', startZ: -148 },
    { name: 'COMBINATION', startZ: -176 },
    { name: 'FINAL SPRINT', startZ: -236 },
  ];

  return {
    spawn: { x: 0, y: 0, z: 12, yaw: 0 },
    checkpoints: cps,
    finish,
    hints,
    sections,
    ziplines: [{ ax: zipA.x, ay: zipA.y, az: zipA.z, bx: zipB.x, by: zipB.y, bz: zipB.z }],
    exclusion: b.exclusion,
    dispose: () => b.dispose(),
  };
}
