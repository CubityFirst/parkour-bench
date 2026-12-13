/**
 * Level – the hand-designed rooftop route.
 *
 * The player runs toward -Z through six sections:
 *   1 Movement tutorial   (big rooftop: vault box, slide duct, short gap)
 *   2 Rooftop jumps       (three rooftops, rising/falling gaps, narrow bridge)
 *   3 Slide challenge     (rooftop crossed by low ducts and a vent tunnel)
 *   4 Wall run            (12 m gap beside a red wall)
 *   5 Combination         (vault → jump → slide → wall run → ledge climb)
 *   6 Final sprint        (five-jump chain down to the red finish gate)
 *
 * Every visible solid is also registered in the CollisionWorld, and the
 * static geometry is merged per material to keep draw calls low.
 *
 * Jump distances were chosen from the movement constants in PlayerController:
 * a flat sprint jump covers ~6 m (plus collider overhang and coyote time), so
 * the gaps here are 3–4.5 m on the flat, 5.5 m when dropping 2 m, and the
 * wall-run gaps (10–12 m) are impossible without the wall.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AABB, CollisionWorld, SolidFlags } from './CollisionWorld';
import { CheckpointDef, HintZone, SpawnPoint } from './Checkpoints';
import type { WorldMaterials } from './Materials';

export const GROUND_Y = -90;
/** Falling below this height respawns the player. */
export const KILL_Y = -16;

type Style = 'white' | 'gray' | 'glass';

interface Accents {
  red: THREE.MeshStandardMaterial;
  /** Vertical red surfaces (wall-run panels): slightly self-lit so they stay vivid in shadow. */
  redWall: THREE.MeshStandardMaterial;
  redGlow: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  stripe: THREE.MeshStandardMaterial;
}

export interface LevelData {
  collision: CollisionWorld;
  checkpoints: CheckpointDef[];
  hints: HintZone[];
  finishZone: AABB;
  start: SpawnPoint;
  /** XZ rectangles the background city must avoid. */
  exclusions: { minX: number; maxX: number; minZ: number; maxZ: number }[];
  /** Section start zones (index 1..6) – used for the section banner. */
  sections: { index: number; name: string; zone: AABB }[];
  /** Finish gate group (animated). */
  finishGate: THREE.Group;
  dispose(): void;
}

const box = (minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): AABB => ({
  minX,
  minY,
  minZ,
  maxX,
  maxY,
  maxZ,
});

class Builder {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private noShadow = new Set<THREE.Material>();
  readonly collision = new CollisionWorld();
  private unitBox = new THREE.BoxGeometry(1, 1, 1);

  constructor(readonly scene: THREE.Scene, readonly mats: WorldMaterials, readonly accent: Accents) {}

  private push(mat: THREE.Material, geo: THREE.BufferGeometry): void {
    let list = this.buckets.get(mat);
    if (!list) {
      list = [];
      this.buckets.set(mat, list);
    }
    list.push(geo);
  }

  /** Visual box (no collision). */
  vbox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material): void {
    const g = this.unitBox.clone();
    g.scale(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.push(mat, g);
  }

  /** Solid box: visual + collision. */
  solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material, flags = 0): void {
    this.vbox(x0, y0, z0, x1, y1, z1, mat);
    this.collision.add(x0, y0, z0, x1, y1, z1, flags);
  }

  /** Vertical cylinder, visual only. */
  cyl(x: number, y0: number, z: number, radius: number, height: number, mat: THREE.Material, segments = 14): void {
    const g = new THREE.CylinderGeometry(radius, radius, height, segments);
    g.translate(x, y0 + height / 2, z);
    this.push(mat, g);
  }

  /** Horizontal cylinder (pipe) along X or Z, visual only. */
  pipe(axis: 'x' | 'z', a0: number, a1: number, y: number, c: number, radius: number, mat: THREE.Material): void {
    const len = Math.abs(a1 - a0);
    const g = new THREE.CylinderGeometry(radius, radius, len, 12);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    else g.rotateX(Math.PI / 2);
    const mid = (a0 + a1) / 2;
    if (axis === 'x') g.translate(mid, y, c);
    else g.translate(c, y, mid);
    this.push(mat, g);
  }

  /**
   * A building whose roof is at `roofY`. The body reaches down to the street.
   * Adds a thin concrete roof rim so the silhouette reads crisply.
   */
  building(x0: number, x1: number, z0: number, z1: number, roofY: number, style: Style, flags = 0): void {
    const m = style === 'white' ? this.mats.wallWhite : style === 'gray' ? this.mats.wallGray : this.mats.wallGlass;
    this.solid(x0, GROUND_Y, Math.min(z0, z1), x1, roofY, Math.max(z0, z1), m, flags);
    // Slab band right below the roof (cornice) – slightly proud of the facade, visual only.
    const zMin = Math.min(z0, z1);
    const zMax = Math.max(z0, z1);
    this.vbox(x0 - 0.12, roofY - 0.7, zMin - 0.12, x1 + 0.12, roofY - 0.05, zMax + 0.12, this.mats.concrete);
  }

  /** Parapet wall along a roof edge. */
  parapet(x0: number, z0: number, x1: number, z1: number, roofY: number, h = 1.0): void {
    this.solid(x0, roofY, z0, x1, roofY + h, z1, this.mats.concrete);
    // cap
    this.vbox(x0 - 0.04, roofY + h, z0 - 0.04, x1 + 0.04, roofY + h + 0.06, z1 + 0.04, this.mats.metal);
  }

  /** Metal railing along X or Z (collides, can't be mantled). */
  railing(axis: 'x' | 'z', a0: number, a1: number, c: number, y: number): void {
    const h = 1.05;
    const n = Math.max(2, Math.round(Math.abs(a1 - a0) / 1.6) + 1);
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / (n - 1);
      if (axis === 'x') this.vbox(a - 0.035, y, c - 0.035, a + 0.035, y + h, c + 0.035, this.mats.metal);
      else this.vbox(c - 0.035, y, a - 0.035, c + 0.035, y + h, a + 0.035, this.mats.metal);
    }
    if (axis === 'x') {
      this.pipe('x', a0, a1, y + h, c, 0.04, this.mats.metal);
      this.pipe('x', a0, a1, y + h * 0.5, c, 0.025, this.mats.metal);
      this.collision.add(Math.min(a0, a1), y, c - 0.06, Math.max(a0, a1), y + h, c + 0.06, SolidFlags.NO_MANTLE);
    } else {
      this.pipe('z', a0, a1, y + h, c, 0.04, this.mats.metal);
      this.pipe('z', a0, a1, y + h * 0.5, c, 0.025, this.mats.metal);
      this.collision.add(c - 0.06, y, Math.min(a0, a1), c + 0.06, y + h, Math.max(a0, a1), SolidFlags.NO_MANTLE);
    }
  }

  /** Rooftop AC unit with a dark fan grille. */
  acUnit(x: number, z: number, y: number, w = 1.6, d = 1.2, h = 1.1): void {
    this.solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, this.mats.metal);
    this.cyl(x, y + h, z, Math.min(w, d) * 0.32, 0.04, this.mats.darkMetal, 16);
    // feet
    this.vbox(x - w / 2 + 0.05, y + h * 0.15, z - d / 2 - 0.01, x + w / 2 - 0.05, y + h * 0.22, z + d / 2 + 0.01, this.mats.darkMetal);
  }

  /** Water tank on legs (collision = simple box). */
  waterTank(x: number, z: number, y: number): void {
    const legH = 1.2;
    for (const [dx, dz] of [
      [-0.9, -0.9],
      [0.9, -0.9],
      [-0.9, 0.9],
      [0.9, 0.9],
    ]) {
      this.vbox(x + dx - 0.07, y, z + dz - 0.07, x + dx + 0.07, y + legH, z + dz + 0.07, this.mats.metal);
    }
    this.cyl(x, y + legH, z, 1.35, 2.6, this.mats.metal, 20);
    this.cyl(x, y + legH + 2.6, z, 1.42, 0.12, this.mats.darkMetal, 20);
    // Collision matches the visuals: four legs + the tank body (inset toward the round shape).
    for (const [dx, dz] of [
      [-0.9, -0.9],
      [0.9, -0.9],
      [-0.9, 0.9],
      [0.9, 0.9],
    ]) {
      this.collision.add(x + dx - 0.07, y, z + dz - 0.07, x + dx + 0.07, y + legH, z + dz + 0.07);
    }
    this.collision.add(x - 1.15, y + legH, z - 1.15, x + 1.15, y + legH + 2.72, z + 1.15, SolidFlags.NO_MANTLE);
  }

  /** Stair hut with a red door facing +Z or -Z. */
  stairHut(x0: number, x1: number, z0: number, z1: number, y: number, h: number, doorFace: 'pz' | 'nz' | 'px' | 'nx'): void {
    this.solid(x0, y, z0, x1, y + h, z1, this.mats.wallGray);
    this.vbox(x0 - 0.1, y + h, z0 - 0.1, x1 + 0.1, y + h + 0.15, z1 + 0.1, this.mats.concrete);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const dw = 0.55;
    if (doorFace === 'pz') this.vbox(cx - dw, y, z1, cx + dw, y + 2.1, z1 + 0.06, this.accent.red);
    if (doorFace === 'nz') this.vbox(cx - dw, y, z0 - 0.06, cx + dw, y + 2.1, z0, this.accent.red);
    if (doorFace === 'px') this.vbox(x1, y, cz - dw, x1 + 0.06, y + 2.1, cz + dw, this.accent.red);
    if (doorFace === 'nx') this.vbox(x0 - 0.06, y, cz - dw, x0, y + 2.1, cz + dw, this.accent.red);
  }

  /** Flat painted strip on a roof (visual only, slightly raised to avoid z-fighting). */
  stripe(x0: number, z0: number, x1: number, z1: number, y: number, mat?: THREE.Material): void {
    this.vbox(x0, y + 0.004, z0, x1, y + 0.018, z1, mat ?? this.accent.red);
  }

  /** Arrow chevron painted on the floor pointing toward -Z (or along dir). */
  chevron(x: number, z: number, y: number, dirZ = -1, size = 0.9): void {
    // two angled bars approximated with thin boxes rotated around Y
    for (const s of [-1, 1]) {
      const g = this.unitBox.clone();
      g.scale(0.18, 0.012, size);
      g.rotateY(s * 0.75 * (dirZ < 0 ? 1 : -1));
      g.translate(x + s * size * 0.27, y + 0.012, z - dirZ * size * 0.1);
      this.push(this.accent.red, g);
    }
  }

  /** Skylight: low glass box (solid, vaultable). */
  skylight(x0: number, z0: number, x1: number, z1: number, y: number, h = 0.6): void {
    this.solid(x0, y, z0, x1, y + h, z1, this.mats.concrete);
    this.vbox(x0 + 0.1, y + h, z0 + 0.1, x1 - 0.1, y + h + 0.03, z1 - 0.1, this.mats.glassPane);
  }

  /**
   * Red low duct across the route that must be slid under. It can't be mantled
   * (NO_MANTLE) and can't be jumped (top 1.6 m > jump apex). `risers` are x-ranges
   * (e.g. over parapets) where the duct turns upward into a tall vertical riser so
   * nobody can walk around it along a parapet.
   */
  slideDuct(x0: number, x1: number, zc: number, floorY: number, depth = 1.0, risers: Array<[number, number]> = []): void {
    const bottom = floorY + 1.0;
    const top = bottom + 0.6;
    this.solid(x0, bottom, zc - depth / 2, x1, top, zc + depth / 2, this.accent.red, SolidFlags.NO_MANTLE);
    for (const [a, b2] of risers) this.riser(a, b2, zc, floorY, depth);
    // flanges every ~2.5 m (visual)
    const n = Math.max(2, Math.round((x1 - x0) / 2.5));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      this.vbox(x - 0.05, bottom - 0.04, zc - depth / 2 - 0.04, x + 0.05, top + 0.04, zc + depth / 2 + 0.04, this.mats.metal);
    }
    // support legs at both ends
    this.solid(x0, floorY, zc - 0.15, x0 + 0.22, bottom, zc + 0.15, this.mats.metal);
    this.solid(x1 - 0.22, floorY, zc - 0.15, x1, bottom, zc + 0.15, this.mats.metal);
  }

  /** Vertical duct riser (blocks parapet-top bypasses). */
  riser(x0: number, x1: number, zc: number, floorY: number, depth = 1.0): void {
    this.solid(x0 - 0.05, floorY + 1.0, zc - depth / 2, x1 + 0.05, floorY + 4.2, zc + depth / 2, this.accent.red, SolidFlags.NO_MANTLE);
    this.vbox(x0 - 0.1, floorY + 4.2, zc - depth / 2 - 0.05, x1 + 0.1, floorY + 4.32, zc + depth / 2 + 0.05, this.mats.metal);
  }

  /** Low obstacle to vault over (red top). */
  vaultBlock(x0: number, x1: number, z0: number, z1: number, floorY: number, h = 0.9): void {
    this.collision.add(x0, floorY, z0, x1, floorY + h, z1, SolidFlags.VAULT);
    this.vbox(x0, floorY, z0, x1, floorY + h - 0.12, z1, this.mats.metal);
    this.vbox(x0 - 0.02, floorY + h - 0.12, z0 - 0.02, x1 + 0.02, floorY + h, z1 + 0.02, this.accent.red);
    // vent slots
    const n = Math.max(1, Math.floor((x1 - x0) / 1.4));
    for (let i = 0; i < n; i++) {
      const cx = x0 + ((i + 0.5) * (x1 - x0)) / n;
      this.vbox(cx - 0.45, floorY + 0.2, z1, cx + 0.45, floorY + h - 0.25, z1 + 0.02, this.mats.darkMetal);
      this.vbox(cx - 0.45, floorY + 0.2, z0 - 0.02, cx + 0.45, floorY + h - 0.25, z0, this.mats.darkMetal);
    }
  }

  /** Red wall-run panels on a building face (visual). Face is at x = fx, facing +X (dir 1) or -X (dir -1). */
  wallPanels(fx: number, dir: 1 | -1, z0: number, z1: number, y0: number, y1: number): void {
    const t = 0.05;
    const x0 = dir === 1 ? fx : fx - t;
    const x1 = dir === 1 ? fx + t : fx;
    const len = Math.abs(z1 - z0);
    const n = Math.max(1, Math.round(len / 3));
    const zMin = Math.min(z0, z1);
    for (let i = 0; i < n; i++) {
      const a = zMin + (len * i) / n + 0.06;
      const b = zMin + (len * (i + 1)) / n - 0.06;
      this.vbox(x0, y0, a, x1, y1, b, this.accent.redWall);
    }
    // white guide line along the top
    this.vbox(x0, y1 + 0.15, zMin, x1, y1 + 0.3, zMin + len, this.accent.white);
  }

  /** Antenna mast (visual). */
  antenna(x: number, z: number, y: number, h: number): void {
    this.cyl(x, y, z, 0.07, h, this.mats.metal, 6);
    this.cyl(x, y + h, z, 0.12, 0.25, this.accent.redGlow, 8);
  }

  finish(): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [mat, list] of this.buckets) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !this.noShadow.has(mat);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.scene.add(mesh);
      meshes.push(mesh);
    }
    this.buckets.clear();
    this.unitBox.dispose();
    return meshes;
  }
}

export function buildLevel(scene: THREE.Scene, mats: WorldMaterials): LevelData {
  const accent: Accents = {
    red: new THREE.MeshStandardMaterial({ color: '#c8141e', roughness: 0.62, metalness: 0.0, emissive: '#3a0004', emissiveIntensity: 1 }),
    redWall: new THREE.MeshStandardMaterial({ color: '#d0121c', roughness: 0.55, metalness: 0.0, emissive: '#8a0610', emissiveIntensity: 1 }),
    redGlow: new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff1a1a', emissiveIntensity: 1.4, roughness: 0.4 }),
    white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }),
    stripe: new THREE.MeshStandardMaterial({ color: '#f4f5f6', roughness: 0.7 }),
  };
  const b = new Builder(scene, mats, accent);
  const R = accent.red;

  // =====================================================================
  // SECTION 1 — Movement tutorial. Rooftop A: x[-11,11] z[-52,12], y = 0
  // =====================================================================
  {
    const y = 0;
    b.building(-11, 11, -52, 12, y, 'white');
    b.parapet(-11, -52, -10.6, 12, y);
    b.parapet(10.6, -52, 11, 12, y);
    b.parapet(-10.6, 11.6, 10.6, 12, y);
    // start line
    b.stripe(-4, 5.6, 4, 6, y, accent.stripe);
    for (let i = 0; i < 8; i++) b.stripe(-4 + i, 5.2, -3.5 + i, 5.6, y, i % 2 ? accent.stripe : R);
    // stair hut with a red door, AC units, water tank, antenna
    b.stairHut(-9.8, -6.2, 6.5, 10.5, y, 3.0, 'nz');
    b.acUnit(8.2, 8.5, y);
    b.acUnit(8.2, 5.8, y);
    b.acUnit(-8.4, -4, y, 1.4, 1.4, 1.2);
    b.waterTank(7.6, -40, y);
    b.antenna(-9.6, 9.5, y + 3.15, 4.5);
    b.skylight(4.5, -9, 8.5, -6, y);
    b.pipe('z', -24, 4, 0.35, -10.1, 0.18, mats.metal);
    b.pipe('z', -24, 4, 0.75, -10.1, 0.12, R);
    b.collision.add(-10.6, y, -24, -9.88, y + 0.9, 4);
    // Low obstacle (vault or jump)
    b.vaultBlock(-10.6, 10.6, -17.4, -16.6, y, 0.85);
    b.chevron(0, -12, y);
    // Slide duct across the whole roof
    b.slideDuct(-10.6, 10.6, -30.5, y, 1.0, [
      [-11, -10.6],
      [10.6, 11],
    ]);
    b.chevron(0, -25, y);
    // Jump edge: red stripe + chevrons toward the gap
    b.stripe(-10.6, -52, 10.6, -51.6, y);
    b.chevron(-3, -45, y);
    b.chevron(3, -45, y);
    b.acUnit(-8, -46, y, 1.8, 1.4, 1.3);
  }

  // =====================================================================
  // SECTION 2 — Rooftop jumps
  // =====================================================================
  // B: x[-8,8] z[-74,-55] y=0 (3 m gap from A)
  b.building(-8, 8, -74, -55, 0, 'gray');
  b.railing('z', -55.5, -73.5, -7.7, 0);
  b.railing('z', -55.5, -73.5, 7.7, 0);
  b.acUnit(5.5, -66, 0);
  b.stripe(-8, -74, 8, -73.6, 0);
  b.chevron(0, -70, 0);
  // C: x[-7,7] z[-96,-78] y=-1.5 (4 m gap, drop 1.5)
  b.building(-7, 7, -96, -78, -1.5, 'white');
  b.parapet(-7, -96, -6.6, -78, -1.5, 0.9);
  b.parapet(6.6, -96, 7, -78, -1.5, 0.9);
  b.skylight(-4.5, -90, -1.5, -84, -1.5, 0.5);
  b.stripe(-6.6, -96, 6.6, -95.6, -1.5);
  b.chevron(2, -92, -1.5);
  // D: x[-8,6] z[-116,-100.5] y=-1 (4.5 m gap, rising 0.5)
  b.building(-8, 6, -116, -100.5, -1, 'gray');
  b.acUnit(-6, -104, -1);
  b.acUnit(-6, -106.2, -1);
  b.antenna(4.8, -114.5, -1, 5);
  // Narrow bridge D → E (red marker posts at both ends)
  b.solid(-0.6, -1.45, -128.2, 0.6, -1, -115.8, mats.concrete);
  b.vbox(-0.62, -1.5, -128.2, -0.58, -1.0, -115.8, R);
  b.vbox(0.58, -1.5, -128.2, 0.62, -1.0, -115.8, R);
  for (const x of [-1.0, 1.0]) {
    b.solid(x - 0.08, -1, -116.3, x + 0.08, 0.1, -116.1, R);
  }
  // bridge hangers (visual only, below the deck)
  b.pipe('z', -128, -116, -1.9, 0, 0.1, mats.metal);

  // =====================================================================
  // SECTION 3 — Slide challenge. E: x[-8,8] z[-176,-128] y=-1
  // =====================================================================
  {
    const y = -1;
    b.building(-8, 8, -176, -128, y, 'white');
    b.parapet(7.6, -176, 8, -128.5, y, 1.1);
    b.parapet(-8, -166, -7.6, -128.5, y, 1.1);
    b.parapet(-8, -128.4, -1.2, -128, y, 1.1);
    b.parapet(1.2, -128.4, 8, -128, y, 1.1);
    const sides: Array<[number, number]> = [
      [-8, -7.6],
      [7.6, 8],
    ];
    b.slideDuct(-7.6, 7.6, -140, y, 1.0, sides);
    b.slideDuct(-7.6, 7.6, -147.5, y, 1.0, sides);
    // Vent tunnel: 5 m long housing, 1.0 m clearance, walled off above both parapets
    b.solid(-7.6, y + 1.0, -161, 7.6, y + 1.9, -156, mats.metal, SolidFlags.NO_MANTLE);
    b.solid(-8.05, y + 1.1, -161, -7.55, y + 4.2, -156, mats.wallGray, SolidFlags.NO_MANTLE);
    b.solid(7.55, y + 1.1, -161, 8.05, y + 4.2, -156, mats.wallGray, SolidFlags.NO_MANTLE);
    b.vbox(-7.62, y + 1.0, -161.02, 7.62, y + 1.12, -155.98, R);
    b.vbox(-7.65, y + 1.9, -161.05, 7.65, y + 1.98, -155.95, mats.darkMetal);
    for (const x of [-6, -2, 2, 6]) b.cyl(x, y + 1.98, -158.5, 0.55, 0.5, mats.darkMetal, 12);
    b.chevron(0, -136, y);
    b.chevron(0, -153, y);
    // Wall-run approach guidance along the left edge
    b.stripe(-7.6, -176, -6.9, -167, y);
    b.chevron(-7.0, -171, y);
    b.stripe(-6.4, -176, 7.6, -175.6, y, accent.stripe);
    b.acUnit(5.6, -168, y, 1.6, 1.6, 1.3);
  }

  // =====================================================================
  // SECTION 4 — Wall run. Wall W1 at x=-8 (face +X) beside a 12 m gap.
  // =====================================================================
  b.building(-20, -8, -192, -166, 10, 'white', SolidFlags.WALLRUN);
  b.wallPanels(-8, 1, -166.5, -191.5, -2.2, 3.2);
  b.parapet(-20, -192, -8, -191.6, 10, 1.0);
  b.antenna(-14, -180, 10, 7);
  b.acUnit(-15, -172, 10);

  // =====================================================================
  // SECTION 5 — Combination
  // =====================================================================
  // G: x[-8,7] z[-206,-188] y=-1.5 (landing after the wall run)
  {
    const y = -1.5;
    b.building(-8, 7, -206, -188, y, 'gray');
    b.parapet(6.6, -206, 7, -188.5, y, 0.9);
    b.parapet(-8, -206, -7.6, -192, y, 0.9);
    b.vaultBlock(-7.6, 6.6, -198.2, -197.4, y, 1.0);
    b.stripe(-7.6, -206, 6.6, -205.6, y);
    b.chevron(0, -202, y);
  }
  // H: x[-6,6] z[-226,-210] y=-1 (4 m gap, rising 0.5), slide duct, then wall run on the right (W2)
  {
    const y = -1;
    b.building(-6, 6, -226, -210, y, 'white');
    b.parapet(-6, -226, -5.6, -210.5, y, 1.0);
    b.slideDuct(-5.6, 6, -215.5, y, 1.0, [[-6, -5.6]]);
    b.stripe(5.2, -226, 6, -221, y);
    b.chevron(5.2, -222, y);
  }
  b.building(6, 18, -240, -213, 12, 'white', SolidFlags.WALLRUN);
  b.wallPanels(6, -1, -213.5, -239.5, -2.0, 3.4);
  b.waterTank(12, -226, 12);
  // I: x[-6,6] z[-254,-236] y=-1.5 (10 m wall-run gap)
  {
    const y = -1.5;
    b.building(-6, 6, -254, -236, y, 'gray');
    b.parapet(-6, -254, -5.6, -236.5, y, 0.9);
    b.acUnit(-3.5, -240, y, 1.4, 1.2, 1.0);
    b.stripe(-5.6, -254, 6, -253.6, y);
  }
  // J: x[-7,7] z[-282,-256.5] y=+0.5 — 2 m higher: jump and climb the ledge (red trim)
  {
    const y = 0.5;
    b.building(-7, 7, -282, -256.5, y, 'white');
    b.vbox(-7.05, y - 0.25, -256.55, 7.05, y + 0.02, -256.35, R);
    b.railing('z', -258, -281.5, -6.7, y);
    b.railing('z', -258, -281.5, 6.7, y);
    b.stairHut(2.5, 6.2, -266, -262, y, 2.8, 'nx');
    b.acUnit(-5, -272, y);
    b.stripe(-6.7, -282, 6.7, -281.6, y);
    b.chevron(0, -277, y);
  }

  // =====================================================================
  // SECTION 6 — Final sprint
  // =====================================================================
  // K: x[-6,6] z[-300,-286] y=-0.5 (4 m gap, drop 1)
  b.building(-6, 6, -300, -286, -0.5, 'gray');
  b.vaultBlock(-5.6, 5.6, -293.4, -292.6, -0.5, 0.8);
  b.parapet(-6, -300, -5.6, -286.5, -0.5, 0.9);
  b.parapet(5.6, -300, 6, -286.5, -0.5, 0.9);
  b.stripe(-5.6, -300, 5.6, -299.6, -0.5);
  // L: x[-6,6] z[-319,-304.5] y=-1.5 (4.5 m gap, drop 1), slide duct
  b.building(-6, 6, -319, -304.5, -1.5, 'white');
  b.slideDuct(-6, 6, -311, -1.5);
  b.stripe(-6, -319, 6, -318.6, -1.5);
  b.chevron(0, -315.5, -1.5);
  // M: x[-9,9] z[-342,-324.5] y=-3.5 (5.5 m gap, drop 2) with a vault block
  {
    const y = -3.5;
    b.building(-9, 9, -342, -324.5, y, 'gray');
    b.parapet(-9, -342, -8.6, -324.5, y);
    b.parapet(8.6, -342, 9, -324.5, y);
    b.vaultBlock(-8.6, 8.6, -333.4, -332.6, y, 0.8);
    b.acUnit(-6.5, -339, y);
    b.stripe(-8.6, -342, 8.6, -341.6, y);
    b.chevron(0, -338, y);
  }
  // N: x[-6,6] z[-362,-346] y=-3 (4 m gap, rising 0.5)
  {
    const y = -3;
    b.building(-6, 6, -362, -346, y, 'white');
    b.railing('z', -346.5, -361.5, -5.7, y);
    b.railing('z', -346.5, -361.5, 5.7, y);
    b.skylight(2, -357, 4.8, -351, y, 0.45);
    b.stripe(-5.7, -362, 5.7, -361.6, y);

    b.chevron(0, -359, y);
  }
  // O: finish roof x[-12,12] z[-412,-366.5] y=-4 (4.5 m gap, drop 1)
  {
    const y = -4;
    b.building(-12, 12, -412, -366.5, y, 'white');
    b.parapet(-12, -412, -11.6, -366.5, y);
    b.parapet(11.6, -412, 12, -366.5, y);
    b.parapet(-11.6, -412, 11.6, -411.6, y);
    b.acUnit(-9, -400, y);
    b.acUnit(-9, -403, y);
    b.waterTank(8, -402, y);
    b.antenna(10.5, -409, y, 6);
    b.stairHut(-10.8, -7, -410.8, -406.5, y, 3, 'pz');
  }
  // Glass landmark towers just outside the route
  b.building(26, 46, -150, -118, 68, 'glass');
  b.building(-50, -28, -262, -236, 92, 'glass');
  b.building(24, 40, -330, -306, 46, 'gray');
  b.building(-44, -26, -58, -30, 34, 'glass');

  // Finish gate (red arch) at z = -386 on O
  const finishGate = new THREE.Group();
  {
    const y = -4;
    const z = -386;
    b.solid(-6.2, y, z - 0.4, -5.4, y + 5.2, z + 0.4, R);
    b.solid(5.4, y, z - 0.4, 6.2, y + 5.2, z + 0.4, R);
    b.vbox(-6.2, y + 4.6, z - 0.4, 6.2, y + 5.6, z + 0.4, R);
    b.stripe(-5.4, z - 0.6, 5.4, z + 0.6, y, accent.redGlow);
    const glowMat = accent.redGlow;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 0.2), glowMat);
    bar.position.set(0, y + 4.45, z);
    finishGate.add(bar);
    scene.add(finishGate);
  }

  const meshes = b.finish();

  // ---------------------------------------------------------------------
  // Checkpoints / sections / hints
  // ---------------------------------------------------------------------
  const start: SpawnPoint = { x: 0, y: 0.01, z: 8, yaw: 0 };
  const checkpoints: CheckpointDef[] = [
    { label: 'START', section: 1, sectionName: 'MOVEMENT', zone: box(-11, -1, -2, 11, 4, 12), spawn: start, beacon: { x: 0, y: 0, z: 8 } },
    {
      label: 'ROOFTOP JUMPS',
      section: 2,
      sectionName: 'ROOFTOP JUMPS',
      zone: box(-8, -1, -64, 8, 4, -55),
      spawn: { x: 0, y: 0.01, z: -59, yaw: 0 },
      beacon: { x: -6.8, y: 0, z: -59 },
    },
    {
      label: 'SLIDE CHALLENGE',
      section: 3,
      sectionName: 'SLIDE',
      zone: box(-8, -2, -136, 8, 3, -128),
      spawn: { x: 0, y: -0.99, z: -131.5, yaw: 0 },
      beacon: { x: -6.8, y: -1, z: -131 },
    },
    {
      label: 'WALL RUN',
      section: 4,
      sectionName: 'WALL RUN',
      zone: box(-8, -2, -167, 8, 3, -162),
      spawn: { x: -5.5, y: -0.99, z: -163.5, yaw: 0 },
      beacon: { x: 6.5, y: -1, z: -164 },
    },
    {
      label: 'COMBINATION',
      section: 5,
      sectionName: 'COMBINATION',
      zone: box(-8, -3, -195, 7, 2, -188),
      spawn: { x: -1, y: -1.49, z: -191.5, yaw: 0 },
      beacon: { x: 5.6, y: -1.5, z: -190.5 },
    },
    {
      label: 'FINAL SPRINT',
      section: 6,
      sectionName: 'FINAL SPRINT',
      zone: box(-7, -1, -266, 7, 4, -256.5),
      spawn: { x: 0, y: 0.51, z: -260, yaw: 0 },
      beacon: { x: -5.5, y: 0.5, z: -259.5 },
    },
  ];

  const sections = checkpoints.map((c) => ({ index: c.section, name: c.sectionName, zone: c.zone }));

  const hints: HintZone[] = [
    { zone: box(-11, -1, -6, 11, 4, 12), text: '[W][A][S][D] move  ·  hold [SHIFT] to sprint' },
    { zone: box(-11, -1, -16.5, 11, 4, -6), text: 'Low obstacle: [SPACE] or [E] to vault over it', untilStat: 'vaults', untilCount: 2 },
    { zone: box(-11, -1, -30, 11, 4, -18), text: 'Sprint, then [C] / [CTRL] to slide under the duct', untilStat: 'slides', untilCount: 2 },
    { zone: box(-11, -1, -52, 11, 4, -36), text: 'Sprint and [SPACE] at the red edge to jump the gap' },
    { zone: box(-8, -3, -128, 8, 3, -100), text: 'Narrow bridge — keep it steady' },
    { zone: box(-8, -2, -166, 8, 3, -159), text: 'Sprint along the red wall, [SPACE] at the edge and hold [W] to wall-run' },
    { zone: box(-8, -2, -176, 8, 3, -166), text: 'Jump at the red edge beside the wall · hold [W] to run along it' },
    { zone: box(-8, -3, -197, 7, 2, -188), text: 'Chain it: vault, jump, slide, wall-run', untilStat: 'vaults', untilCount: 6 },
    { zone: box(-6, -2, -226, 6, 2, -218), text: 'Hug the right wall and jump at the edge to wall-run' },
    { zone: box(-6, -3, -256, 6, 2, -244), text: 'Jump at the ledge and hold [W] to climb up' },
    { zone: box(-12, -6, -384, 12, 0, -366), text: 'Through the red gate!' },
  ];

  const finishZone = box(-11.6, -5, -395, 11.6, 3, -386.2);

  const exclusions = [
    { minX: -24, maxX: 22, minZ: -416, maxZ: 18 },
    { minX: 24, maxX: 48, minZ: -152, maxZ: -116 },
    { minX: -52, maxX: -26, minZ: -264, maxZ: -234 },
    { minX: 22, maxX: 42, minZ: -332, maxZ: -304 },
    { minX: -46, maxX: -24, minZ: -60, maxZ: -28 },
  ];

  return {
    collision: b.collision,
    checkpoints,
    hints,
    finishZone,
    start,
    exclusions,
    sections,
    finishGate,
    dispose() {
      for (const m of meshes) {
        m.geometry.dispose();
        m.removeFromParent();
      }
      finishGate.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      finishGate.removeFromParent();
      accent.red.dispose();
      accent.redWall.dispose();
      accent.redGlow.dispose();
      accent.white.dispose();
      accent.stripe.dispose();
    },
  };
}
