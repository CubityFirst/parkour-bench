import * as THREE from 'three';
import { MAT, UNIT_PLANE, WorldBuilder } from './Materials';

export interface BuildingOptions {
  baseY?: number;
  /** Add a parapet wall around the roof (edges listed are left open). */
  parapet?: boolean;
  parapetHeight?: number;
  openEdges?: Array<'n' | 's' | 'e' | 'w'>;
  glass?: boolean;
  /** Vertical faces can be wall-run (true for most real buildings). */
  wallrun?: boolean;
  /** Horizontal window band stripes on the facade. */
  bands?: boolean;
}

/**
 * A playable rooftop: solid block from the ground up, a bright white roof slab,
 * a darker facade and optional parapet. The roof top surface ends up exactly at `roofY`.
 */
export function building(
  b: WorldBuilder,
  x: number, z: number, w: number, d: number, roofY: number,
  opts: BuildingOptions = {},
): void {
  const baseY = opts.baseY ?? -60;
  const slab = 0.6;
  const bodyTop = roofY - slab;
  const bodyH = bodyTop - baseY;

  b.box(x, baseY + bodyH / 2, z, w, bodyH, d,
    opts.glass ? MAT.glass : MAT.facade,
    { wallrun: opts.wallrun !== false, receiveShadow: true });

  // roof slab, slightly inset so the facade reads as a separate surface
  b.box(x, bodyTop + slab / 2, z, w, slab, d, MAT.roof, { wallrun: false });

  if (opts.bands !== false && !opts.glass) {
    const bandCount = Math.min(10, Math.max(2, Math.floor(bodyH / 4)));
    for (let i = 1; i <= bandCount; i++) {
      const by = roofY - i * 3.6;
      if (by < baseY + 1) break;
      b.box(x, by, z, w + 0.06, 0.9, d + 0.06, MAT.glassDark, { solid: false, castShadow: false });
    }
  }

  if (opts.parapet) {
    const h = opts.parapetHeight ?? 0.42;
    const t = 0.34;
    const open = new Set(opts.openEdges ?? []);
    const y = roofY + h / 2;
    if (!open.has('n')) b.box(x, y, z - d / 2 + t / 2, w, h, t, MAT.roofEdge, { wallrun: false });
    if (!open.has('s')) b.box(x, y, z + d / 2 - t / 2, w, h, t, MAT.roofEdge, { wallrun: false });
    if (!open.has('w')) b.box(x - w / 2 + t / 2, y, z, t, h, d, MAT.roofEdge, { wallrun: false });
    if (!open.has('e')) b.box(x + w / 2 - t / 2, y, z, t, h, d, MAT.roofEdge, { wallrun: false });
  }
}

/** Grey ventilation block — low enough to vault, tall enough to read as an obstacle. */
export function ventBox(b: WorldBuilder, x: number, y: number, z: number, w = 1.6, h = 0.95, d = 1.6, red = false) {
  b.box(x, y + h / 2, z, w, h, d, red ? MAT.red : MAT.concrete, { vault: true, wallrun: false });
  b.box(x, y + h + 0.04, z, w * 0.82, 0.08, d * 0.82, MAT.grate, { solid: false });
}

/** Boxy air-conditioning unit with a fan grate on top. */
export function acUnit(b: WorldBuilder, x: number, y: number, z: number, scale = 1) {
  const w = 2.2 * scale, h = 1.15 * scale, d = 1.7 * scale;
  b.box(x, y + h / 2, z, w, h, d, MAT.facadeShade, { vault: true, wallrun: false });
  b.box(x, y + h + 0.05, z, w * 0.5, 0.1, d * 0.6, MAT.grate, { solid: false });
  b.box(x, y + h * 0.5, z + d / 2 + 0.03, w * 0.7, h * 0.55, 0.06, MAT.grate, { solid: false });
}

/**
 * Red duct on legs. The duct body hangs at `clearance` above the roof so the player
 * has to slide underneath it — the legs are placed outside the running lane.
 */
export function slideDuct(
  b: WorldBuilder, x: number, y: number, z: number,
  span = 9, clearance = 1.18, depth = 1.9, alongZ = true,
) {
  const thickness = 0.85;
  const sx = alongZ ? depth : span;
  const sz = alongZ ? span : depth;
  b.box(x, y + clearance + thickness / 2, z, sx, thickness, sz, MAT.red, { wallrun: false });
  b.box(x, y + clearance + thickness + 0.06, z,
    alongZ ? depth * 0.7 : span * 0.98, 0.1, alongZ ? span * 0.98 : depth * 0.7,
    MAT.redDark, { solid: false });
  // Legs sit at the far ends so the running lane underneath stays completely clear.
  for (const side of [-1, 1]) {
    const lEnd = side * (span / 2 - 0.35);
    for (const off of [-1, 1]) {
      const lOff = off * (depth / 2 - 0.2);
      const lx = alongZ ? x + lOff : x + lEnd;
      const lz = alongZ ? z + lEnd : z + lOff;
      b.box(lx, y + clearance / 2, lz, 0.28, clearance, 0.28, MAT.redDark, { wallrun: false });
    }
  }
}

/** Long red surface designed to be wall-run along. */
export function wallrunPanel(
  b: WorldBuilder, x: number, y: number, z: number,
  length: number, height: number, thickness: number, alongX: boolean,
) {
  const w = alongX ? length : thickness;
  const d = alongX ? thickness : length;
  b.box(x, y + height / 2, z, w, height, d, MAT.red, { wallrun: true });
  // white trim top and bottom to read as architecture rather than a floating slab
  b.box(x, y + height + 0.1, z, w + 0.18, 0.2, d + 0.18, MAT.roof, { solid: false });
  const stripes = Math.max(2, Math.floor(length / 4));
  for (let i = 0; i < stripes; i++) {
    const t = (i + 0.5) / stripes - 0.5;
    const sx = alongX ? x + t * length : x + (thickness / 2 + 0.03);
    const sz = alongX ? z + (thickness / 2 + 0.03) : z + t * length;
    b.box(sx, y + height * 0.5, sz,
      alongX ? 0.22 : 0.06, height * 0.8, alongX ? 0.06 : 0.22,
      MAT.redDark, { solid: false, castShadow: false });
  }
}

/** Thin railing: posts + two bars. Collides as a single low blocker. */
export function railing(
  b: WorldBuilder, x: number, y: number, z: number,
  length: number, alongX: boolean, height = 1.05,
) {
  const posts = Math.max(2, Math.round(length / 2.4));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts - 0.5;
    const px = alongX ? x + t * length : x;
    const pz = alongX ? z : z + t * length;
    b.box(px, y + height / 2, pz, 0.08, height, 0.08, MAT.metal, { solid: false });
  }
  for (const hy of [height, height * 0.55]) {
    b.box(x, y + hy, z,
      alongX ? length : 0.07, 0.07, alongX ? 0.07 : length,
      MAT.metal, { solid: false });
  }
  b.blocker(x, y + height / 2, z,
    alongX ? length : 0.18, height, alongX ? 0.18 : length, { noMantle: true });
}

/** Red rooftop access door in a small housing — a classic runner-vision landmark. */
export function roofDoor(b: WorldBuilder, x: number, y: number, z: number, rotation = 0) {
  const w = 2.6, h = 2.8, d = 2.2;
  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  b.box(x, y + h / 2, z, w, h, d, MAT.facade, { wallrun: true });
  // door leaf on the +Z face (rotated around the housing centre)
  const off = d / 2 + 0.06;
  b.box(x + sin * off, y + 1.05, z + cos * off, 1.25, 2.1, 0.12, MAT.red,
    { solid: false, rotationY: rotation });
  b.box(x, y + h + 0.1, z, w + 0.25, 0.2, d + 0.25, MAT.roof, { solid: false });
}

/** Rooftop machinery tower, like the red frame in the reference shot. */
export function redTower(b: WorldBuilder, x: number, y: number, z: number, height = 7) {
  const s = 1.1;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    b.box(x + dx * s, y + height / 2, z + dz * s, 0.2, height, 0.2, MAT.red, { solid: false });
  }
  for (let i = 1; i <= 3; i++) {
    const ry = y + (height * i) / 4;
    b.box(x, ry, z - s, s * 2, 0.14, 0.14, MAT.red, { solid: false });
    b.box(x, ry, z + s, s * 2, 0.14, 0.14, MAT.red, { solid: false });
    b.box(x - s, ry, z, 0.14, 0.14, s * 2, MAT.red, { solid: false });
    b.box(x + s, ry, z, 0.14, 0.14, s * 2, MAT.red, { solid: false });
  }
  b.box(x, y + 0.08, z, s * 2.8, 0.16, s * 2.8, MAT.red, { solid: false });
  b.box(x + s * 0.3, y + 2.2, z - s - 0.3, 1.5, 1.9, 0.7, MAT.red, { wallrun: false });
  b.blocker(x, y + height / 2, z, s * 2.2, height, s * 2.2);
}

/** Slim antenna mast with a red warning band. */
export function antenna(b: WorldBuilder, x: number, y: number, z: number, height = 9) {
  b.cylinder(x, y + height / 2, z, 0.16, height, MAT.metal, { solid: false, receiveShadow: false });
  b.cylinder(x, y + height * 0.72, z, 0.3, 0.5, MAT.red, { solid: false, receiveShadow: false });
  b.cylinder(x, y + height * 0.92, z, 0.24, 0.4, MAT.red, { solid: false, receiveShadow: false });
  b.blocker(x, y + height / 2, z, 0.5, height, 0.5);
}

/** Pipe run along a roof — decorative, scaled red for route reading. */
export function pipeRun(
  b: WorldBuilder, x: number, y: number, z: number,
  length: number, alongX: boolean, red = false,
) {
  const mat = red ? MAT.red : MAT.metal;
  const mesh = b.cylinder(x, y + 0.35, z, 0.17, length, mat, { solid: false });
  mesh.rotation.z = alongX ? Math.PI / 2 : 0;
  mesh.rotation.x = alongX ? 0 : Math.PI / 2;
  const supports = Math.max(2, Math.round(length / 5));
  for (let i = 0; i <= supports; i++) {
    const t = i / supports - 0.5;
    b.box(alongX ? x + t * length : x, y + 0.17, alongX ? z : z + t * length,
      0.16, 0.34, 0.16, MAT.metal, { solid: false });
  }
}

/** Small orange pennant on a pole, straight from the reference rooftops. */
export function flag(b: WorldBuilder, x: number, y: number, z: number, height = 2.6) {
  b.cylinder(x, y + height / 2, z, 0.045, height, MAT.metal, { solid: false, receiveShadow: false });
  const cloth = new THREE.Mesh(UNIT_PLANE, MAT.orange);
  cloth.position.set(x + 0.42, y + height - 0.42, z);
  cloth.scale.set(0.85, 0.6, 1);
  cloth.castShadow = false;
  cloth.material.side = THREE.DoubleSide;
  b.group.add(cloth);
}

/** Dark non-slip grate painted on the roof (purely visual, like the reference). */
export function grate(b: WorldBuilder, x: number, y: number, z: number, w = 3, d = 2, rot = 0) {
  const mesh = new THREE.Mesh(UNIT_PLANE, MAT.grate);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = rot;
  mesh.position.set(x, y + 0.012, z);
  mesh.scale.set(w, d, 1);
  mesh.receiveShadow = true;
  b.group.add(mesh);
}

/** Flat painted marker used to telegraph take-off and landing zones. */
export function paint(b: WorldBuilder, x: number, y: number, z: number, w: number, d: number, red = true) {
  const mesh = new THREE.Mesh(UNIT_PLANE, red ? MAT.red : MAT.white);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.015, z);
  mesh.scale.set(w, d, 1);
  mesh.receiveShadow = false;
  b.group.add(mesh);
  return mesh;
}

/** Chevron arrow painted on the roof pointing along the route. */
export function arrow(b: WorldBuilder, x: number, y: number, z: number, rotation = 0, size = 1.6) {
  const g = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const a = new THREE.Mesh(UNIT_PLANE, MAT.red);
    a.rotation.x = -Math.PI / 2;
    a.rotation.z = (i === 0 ? 1 : -1) * Math.PI / 4;
    a.position.set(0, 0, (i === 0 ? -1 : 1) * size * 0.35);
    a.scale.set(size * 0.32, size, 1);
    g.add(a);
  }
  g.position.set(x, y + 0.016, z);
  g.rotation.y = rotation;
  b.group.add(g);
  return g;
}

/** Red springboard ramp (reference image), also usable as a step. */
export function redRamp(b: WorldBuilder, x: number, y: number, z: number, rotation = 0) {
  const len = 3.2, wide = 2.4, high = 0.95;
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const h = high * t;
    const dx = Math.sin(rotation) * (len * (t - 0.5));
    const dz = Math.cos(rotation) * (len * (t - 0.5));
    b.box(x + dx, y + h / 2, z + dz, wide, h, len / steps + 0.02, MAT.red,
      { wallrun: false, vault: true });
  }
}

/** Big flat water tank / housing used as a mantle target. */
export function roofBlock(b: WorldBuilder, x: number, y: number, z: number, w: number, h: number, d: number, red = false) {
  b.box(x, y + h / 2, z, w, h, d, red ? MAT.red : MAT.facadeShade, { wallrun: true, vault: h < 1.4 });
  b.box(x, y + h + 0.08, z, w + 0.2, 0.16, d + 0.2, MAT.roof, { solid: false });
}
