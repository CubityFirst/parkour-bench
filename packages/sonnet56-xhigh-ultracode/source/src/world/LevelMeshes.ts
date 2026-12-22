/**
 * Turns the course data into meshes. Anything solid is drawn inside its collision box, so
 * what you see is what you collide with. Static geometry is merged per material to keep
 * draw calls low.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createRandom } from '../core/math.ts';
import type { LevelView } from '../render/contracts.ts';
import { createLevelMaterials, RED } from '../render/materials.ts';
import { bannerTexture, beamTexture, signTexture, type SignStyle } from '../render/textures.ts';
import type { BoxDef, DecorDef, LevelData, ZiplineDef } from './types.ts';

type Materials = ReturnType<typeof createLevelMaterials>['materials'];

const UP = new Vector3(0, 1, 0);

// -----------------------------------------------------------------------------------------
// Geometry helpers
// -----------------------------------------------------------------------------------------

function cuboid(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxGeometry {
  const g = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** A cylinder from a to b. */
function tube(a: Vector3, b: Vector3, radius: number, sides = 8, open = false): BufferGeometry {
  const direction = b.clone().sub(a);
  const length = direction.length();
  const g = new CylinderGeometry(radius, radius, length, sides, 1, open);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, direction.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

/** A flat rectangle lying on a floor. */
function floorRect(x: number, y: number, z: number, width: number, depth: number): PlaneGeometry {
  const g = new PlaneGeometry(width, depth);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

/** Replace UVs with world coordinates so textures keep one scale on every surface. */
function worldUV<T extends BufferGeometry>(g: T, tile: number): T {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const ay = Math.abs(n.getY(i));
    const ax = Math.abs(n.getX(i));
    if (ay > 0.5) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
    else if (ax > 0.5) uv.setXY(i, p.getZ(i) / tile, p.getY(i) / tile);
    else uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
  }
  return g;
}

class Batcher {
  private readonly buckets = new Map<string, { material: Material; list: BufferGeometry[]; cast: boolean }>();

  add(material: Material, geometry: BufferGeometry, cast = true): void {
    const key = `${material.id}:${cast ? 1 : 0}`;
    let bucket = this.buckets.get(key);
    if (!bucket) this.buckets.set(key, (bucket = { material, list: [], cast }));
    bucket.list.push(geometry);
  }

  build(group: Group): void {
    for (const { material, list, cast } of this.buckets.values()) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      const mesh = new Mesh(merged, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
  }
}

// -----------------------------------------------------------------------------------------
// Buildings
// -----------------------------------------------------------------------------------------

/** The four walls and roof of a building, without the underside. */
function tower(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  const facade =
    b.style === 'tower-glass' ? mats.facadeGlass : b.style === 'tower-stone' ? mats.facadeStone : mats.facadeWhite;

  const wall = (width: number, yaw: number, x: number, z: number): void => {
    const g = new PlaneGeometry(width, y1 - y0);
    g.rotateY(yaw);
    g.translate(x, (y0 + y1) / 2, z);
    batch.add(facade, g);
  };
  wall(x1 - x0, 0, (x0 + x1) / 2, z1);
  wall(x1 - x0, Math.PI, (x0 + x1) / 2, z0);
  wall(z1 - z0, Math.PI / 2, x1, (z0 + z1) / 2);
  wall(z1 - z0, -Math.PI / 2, x0, (z0 + z1) / 2);
  batch.add(mats.roof, worldUV(floorRect((x0 + x1) / 2, y1, (z0 + z1) / 2, x1 - x0, z1 - z0), 6), false);

  // Cornice and coping: a slim white lip that outlines every roof edge.
  const out = 0.09;
  const inset = 0.32;
  const top = y1 + 0.07;
  const low = y1 - 0.55;
  batch.add(mats.trim, cuboid(x0 - out, x1 + out, low, top, z0 - out, z0 + inset));
  batch.add(mats.trim, cuboid(x0 - out, x1 + out, low, top, z1 - inset, z1 + out));
  batch.add(mats.trim, cuboid(x0 - out, x0 + inset, low, top, z0 + inset, z1 - inset));
  batch.add(mats.trim, cuboid(x1 - inset, x1 + out, low, top, z0 + inset, z1 - inset));
  // Shadow gap under the cornice.
  batch.add(mats.dark, cuboid(x0 - 0.02, x1 + 0.02, low - 0.18, low, z0 - 0.02, z1 + 0.02), false);

  if (b.style === 'tower-stone') {
    for (let x = x0 + 4.8; x < x1 - 2; x += 4.8) {
      batch.add(mats.trim, cuboid(x - 0.22, x + 0.22, y0, low, z0 - 0.07, z0 + 0.01), false);
      batch.add(mats.trim, cuboid(x - 0.22, x + 0.22, y0, low, z1 - 0.01, z1 + 0.07), false);
    }
    for (let z = z0 + 4.8; z < z1 - 2; z += 4.8) {
      batch.add(mats.trim, cuboid(x0 - 0.07, x0 + 0.01, y0, low, z - 0.22, z + 0.22), false);
      batch.add(mats.trim, cuboid(x1 - 0.01, x1 + 0.07, y0, low, z - 0.22, z + 0.22), false);
    }
  }
}

/** Flat hatches, grates and vents along the roof edges. Purely cosmetic. */
function dressRoof(batch: Batcher, mats: Materials, b: BoxDef, boxes: readonly BoxDef[], random: () => number): void {
  const [x0, , z0] = b.min;
  const [x1, y, z1] = b.max;
  const width = x1 - x0;
  const depth = z1 - z0;
  if (width < 6 || depth < 6) return;

  const occupied = (ax: number, az: number, halfW: number, halfD: number): boolean =>
    boxes.some(
      (o) =>
        o !== b &&
        o.max[1] > y + 0.01 &&
        o.min[1] < y + 2 &&
        ax + halfW > o.min[0] - 0.3 &&
        ax - halfW < o.max[0] + 0.3 &&
        az + halfD > o.min[2] - 0.3 &&
        az - halfD < o.max[2] + 0.3,
    );

  const wanted = Math.min(14, Math.round((width * depth) / 55));
  for (let placed = 0, tries = 0; placed < wanted && tries < wanted * 8; tries++) {
    // Keep to the outer strips of the roof, away from the running line.
    const alongX = depth < width;
    const side = random() < 0.5;
    const margin = 1.2 + random() * Math.min(3, (alongX ? depth : width) * 0.18);
    const x = alongX ? x0 + 1.5 + random() * (width - 3) : side ? x0 + margin : x1 - margin;
    const z = alongX ? (side ? z0 + margin : z1 - margin) : z0 + 1.5 + random() * (depth - 3);
    if (occupied(x, z, 1, 1)) continue;
    placed++;

    const kind = random();
    if (kind < 0.3) {
      // Grating panel, like a plant access walkway.
      const w = 1 + Math.floor(random() * 2);
      const d = 1 + Math.floor(random() * 2);
      batch.add(mats.dark, cuboid(x - w / 2 - 0.06, x + w / 2 + 0.06, y, y + 0.035, z - d / 2 - 0.06, z + d / 2 + 0.06), false);
      batch.add(mats.grate, worldUV(floorRect(x, y + 0.042, z, w, d), 1), false);
    } else if (kind < 0.55) {
      batch.add(mats.steel, cuboid(x - 0.55, x + 0.55, y, y + 0.05, z - 0.55, z + 0.55), false);
      batch.add(mats.trim, cuboid(x - 0.45, x + 0.45, y + 0.05, y + 0.07, z - 0.45, z + 0.45), false);
      batch.add(mats.dark, cuboid(x - 0.18, x + 0.18, y + 0.07, y + 0.09, z + 0.28, z + 0.34), false);
    } else if (kind < 0.78) {
      for (let i = 0; i < 2; i++) {
        const vent = new CylinderGeometry(0.16, 0.19, 0.11, 10);
        vent.translate(x + i * 0.55, y + 0.055, z);
        batch.add(mats.unit, vent, false);
        const cap = new CircleGeometry(0.11, 10);
        cap.rotateX(-Math.PI / 2);
        cap.translate(x + i * 0.55, y + 0.112, z);
        batch.add(mats.dark, cap, false);
      }
    } else {
      // Cable tray.
      const length = 2 + random() * 3;
      if (occupied(x, z, length / 2, length / 2)) continue;
      batch.add(mats.steel, alongX ? cuboid(x - length / 2, x + length / 2, y, y + 0.06, z - 0.1, z + 0.1) : cuboid(x - 0.1, x + 0.1, y, y + 0.06, z - length / 2, z + length / 2), false);
    }
  }
}

// -----------------------------------------------------------------------------------------
// Props
// -----------------------------------------------------------------------------------------

function airConditioner(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  batch.add(mats.dark, cuboid(x0 + 0.12, x1 - 0.12, y0, y0 + 0.14, z0 + 0.12, z1 - 0.12));
  batch.add(mats.unit, cuboid(x0, x1, y0 + 0.14, y1, z0, z1));
  // Louvres on all four sides.
  for (let y = y0 + 0.36; y < y1 - 0.25; y += 0.17) {
    batch.add(mats.dark, cuboid(x0 + 0.3, x1 - 0.3, y, y + 0.06, z0 - 0.012, z1 + 0.012), false);
    batch.add(mats.dark, cuboid(x0 - 0.012, x1 + 0.012, y, y + 0.06, z0 + 0.3, z1 - 0.3), false);
  }
  // Fans on top, as many as fit.
  const alongX = x1 - x0 >= z1 - z0;
  const long = alongX ? x1 - x0 : z1 - z0;
  const short = alongX ? z1 - z0 : x1 - x0;
  const count = Math.max(1, Math.floor(long / short + 0.2));
  const radius = Math.min(short, long / count) * 0.36;
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) / count) * long;
    const x = alongX ? x0 + t : (x0 + x1) / 2;
    const z = alongX ? (z0 + z1) / 2 : z0 + t;
    const disc = new CircleGeometry(radius, 20);
    disc.rotateX(-Math.PI / 2);
    disc.translate(x, y1 + 0.006, z);
    batch.add(mats.dark, disc, false);
    const ring = new RingGeometry(radius * 0.92, radius * 1.1, 20);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, y1 + 0.012, z);
    batch.add(mats.steel, ring, false);
    batch.add(mats.steel, cuboid(x - radius, x + radius, y1, y1 + 0.016, z - 0.03, z + 0.03), false);
    batch.add(mats.steel, cuboid(x - 0.03, x + 0.03, y1, y1 + 0.016, z - radius, z + radius), false);
  }
}

function waterTank(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const radius = Math.min(x1 - x0, z1 - z0) / 2 - 0.16;
  // The steel cage marks the solid volume; the drum sits inside it.
  for (const x of [x0, x1 - 0.14]) {
    for (const z of [z0, z1 - 0.14]) batch.add(mats.dark, cuboid(x, x + 0.14, y0, y1, z, z + 0.14));
  }
  for (const y of [y0 + 0.75, y1 - 0.16]) {
    batch.add(mats.dark, cuboid(x0, x1, y, y + 0.08, z0, z0 + 0.08));
    batch.add(mats.dark, cuboid(x0, x1, y, y + 0.08, z1 - 0.08, z1));
    batch.add(mats.dark, cuboid(x0, x0 + 0.08, y, y + 0.08, z0, z1));
    batch.add(mats.dark, cuboid(x1 - 0.08, x1, y, y + 0.08, z0, z1));
  }
  const drum = new CylinderGeometry(radius, radius, y1 - y0 - 0.35, 24);
  drum.translate(cx, y0 + 0.2 + (y1 - y0 - 0.35) / 2, cz);
  batch.add(mats.unit, drum);
  const band = new CylinderGeometry(radius + 0.02, radius + 0.02, 0.22, 24, 1, true);
  band.translate(cx, y0 + (y1 - y0) * 0.62, cz);
  batch.add(mats.red, band);
  batch.add(mats.steel, cuboid(x0, x1, y1 - 0.08, y1, z0, z1));
}

function stairwell(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  batch.add(mats.white, worldUV(cuboid(x0, x1, y0, y1, z0, z1), 4));
  batch.add(mats.trim, cuboid(x0 - 0.07, x1 + 0.07, y1 - 0.24, y1 + 0.02, z0 - 0.07, z1 + 0.07));
  batch.add(mats.dark, cuboid(x0 - 0.012, x1 + 0.012, y0, y0 + 0.16, z0 - 0.012, z1 + 0.012), false);
  for (let x = x0 + 0.7; x < x0 + 2.4 && x < x1 - 0.5; x += 0.22) {
    batch.add(mats.dark, cuboid(x, x + 0.09, y1 - 1.3, y1 - 0.55, z0 - 0.012, z1 + 0.012), false);
  }
}

function skylight(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  batch.add(mats.trim, cuboid(x0, x1, y0, y0 + (y1 - y0) * 0.45, z0, z1));
  batch.add(mats.glass, cuboid(x0 + 0.08, x1 - 0.08, y0 + (y1 - y0) * 0.45, y1, z0 + 0.08, z1 - 0.08));
  for (let x = x0; x <= x1 + 1e-3; x += (x1 - x0) / 4) {
    const at = Math.min(x1 - 0.08, x);
    batch.add(mats.trim, cuboid(at, at + 0.08, y0, y1 + 0.012, z0, z1));
  }
  batch.add(mats.trim, cuboid(x0, x1, y1 - 0.07, y1 + 0.012, z0, z0 + 0.08));
  batch.add(mats.trim, cuboid(x0, x1, y1 - 0.07, y1 + 0.012, z1 - 0.08, z1));
}

/** Stacked ventilation ducts with a high-contrast lip along the edge you slide under. */
function duct(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  const red = b.style === 'duct-red';
  const body = red ? mats.red : mats.unit;
  const flange = red ? mats.redDeep : mats.steel;
  // The long axis spans the roof; the runner passes along the short one.
  const alongX = x1 - x0 >= z1 - z0;
  const mid = y0 + (y1 - y0) * 0.52;
  batch.add(body, cuboid(x0, x1, y0, mid - 0.05, z0, z1));
  batch.add(mats.unit, cuboid(x0, x1, mid + 0.05, y1, z0, z1));
  batch.add(mats.dark, alongX ? cuboid(x0, x1, mid - 0.05, mid + 0.05, z0 + 0.12, z1 - 0.12) : cuboid(x0 + 0.12, x1 - 0.12, mid - 0.05, mid + 0.05, z0, z1), false);

  const from = alongX ? x0 : z0;
  const to = alongX ? x1 : z1;
  const slab = (a: number, c: number, lo: number, hi: number, proud: number): BoxGeometry =>
    alongX ? cuboid(a, c, lo, hi, z0 - proud, z1 + proud) : cuboid(x0 - proud, x1 + proud, lo, hi, a, c);

  for (let at = from + 0.9; at < to - 0.5; at += 2.4) {
    batch.add(flange, slab(at, at + 0.12, y0 + 0.16, mid - 0.05, 0.045), false);
    batch.add(mats.steel, slab(at, at + 0.12, mid + 0.05, y1 + 0.03, 0.045), false);
  }
  // Ribs across the underside, so it reads as a surface when sliding beneath it.
  for (let at = from + 0.9; at < to - 0.5; at += 1.2) {
    batch.add(mats.dark, alongX ? cuboid(at, at + 0.09, y0 - 0.006, y0, z0 + 0.1, z1 - 0.1) : cuboid(x0 + 0.1, x1 - 0.1, y0 - 0.006, y0, at, at + 0.09), false);
  }
  // Hazard lip: alternating blocks along both lower edges, flush with the underside.
  const lip = (a: number, c: number, far: boolean): BoxGeometry => {
    const lo = y0 - 0.004;
    const hi = y0 + 0.17;
    if (alongX) return far ? cuboid(a, c, lo, hi, z1 - 0.12, z1 + 0.05) : cuboid(a, c, lo, hi, z0 - 0.05, z0 + 0.12);
    return far ? cuboid(x1 - 0.12, x1 + 0.05, lo, hi, a, c) : cuboid(x0 - 0.05, x0 + 0.12, lo, hi, a, c);
  };
  let index = 0;
  for (let at = from; at < to - 1e-3; at += 0.55, index++) {
    for (const far of [false, true]) {
      batch.add(index % 2 ? mats.trim : red ? mats.redDeep : mats.red, lip(at, Math.min(at + 0.55, to), far), false);
    }
  }
}

function redBarrier(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  batch.add(mats.dark, cuboid(x0, x1, y0, y0 + 0.08, z0 + 0.03, z1 - 0.03));
  batch.add(mats.red, cuboid(x0, x1, y0 + 0.08, y1 - 0.07, z0 + 0.025, z1 - 0.025));
  batch.add(mats.red, cuboid(x0, x1, y1 - 0.07, y1, z0 - 0.015, z1 + 0.015));
  const alongX = x1 - x0 >= z1 - z0;
  for (let at = (alongX ? x0 : z0) + 1.6; at < (alongX ? x1 : z1) - 0.4; at += 3.2) {
    batch.add(
      mats.trim,
      alongX ? cuboid(at, at + 0.14, y0 + 0.12, y1 - 0.12, z0, z1) : cuboid(x0, x1, y0 + 0.12, y1 - 0.12, at, at + 0.14),
      false,
    );
  }
}

function redPipe(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  const alongX = x1 - x0 >= z1 - z0;
  const radius = (alongX ? z1 - z0 : x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const y = y1 - radius;
  const a = alongX ? v(x0, y, cz) : v(cx, y, z0);
  const c = alongX ? v(x1, y, cz) : v(cx, y, z1);
  batch.add(mats.red, tube(a, c, radius, 16));
  for (let at = (alongX ? x0 : z0) + 0.6; at < (alongX ? x1 : z1) - 0.2; at += 2.8) {
    const x = alongX ? at : cx;
    const z = alongX ? cz : at;
    batch.add(mats.dark, cuboid(x - 0.09, x + 0.09, y0, y, z - 0.09, z + 0.09));
    batch.add(
      mats.redDeep,
      alongX ? tube(v(at - 0.09, y, cz), v(at + 0.09, y, cz), radius + 0.03, 16) : tube(v(cx, y, at - 0.09), v(cx, y, at + 0.09), radius + 0.03, 16),
    );
  }
}

function railing(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  const alongX = x1 - x0 >= z1 - z0;
  const from = alongX ? x0 : z0;
  const to = alongX ? x1 : z1;
  for (let at = from; at <= to; at += Math.min(2, (to - from) / 2)) {
    const p = Math.min(to - 0.07, at);
    batch.add(mats.dark, alongX ? cuboid(p, p + 0.07, y0, y1, z0 + 0.04, z1 - 0.04) : cuboid(x0 + 0.04, x1 - 0.04, y0, y1, p, p + 0.07));
  }
  for (const y of [y1 - 0.07, y0 + (y1 - y0) * 0.52]) {
    batch.add(mats.steel, alongX ? cuboid(x0, x1, y, y + 0.07, z0 + 0.02, z1 - 0.02) : cuboid(x0 + 0.02, x1 - 0.02, y, y + 0.07, z0, z1));
  }
}

/** A tall panel you can run along: red with arrows on both long faces. */
function runWall(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  batch.add(mats.white, worldUV(cuboid(x0, x1, y0, y1, z0, z1), 4));
  batch.add(mats.dark, cuboid(x0 - 0.05, x1 + 0.05, y1 - 0.16, y1 + 0.05, z0 - 0.05, z1 + 0.05));

  const low = y1 - 6.4;
  const high = y1 - 0.45;
  const alongX = x1 - x0 >= z1 - z0;
  const faces: [number, number][] = alongX
    ? [[0, 1], [0, -1]]
    : [[1, 0], [-1, 0]];
  for (const [nx, nz] of faces) {
    const length = alongX ? x1 - x0 : z1 - z0;
    const g = new PlaneGeometry(length, high - low);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(
      (x0 + x1) / 2 + (nx * (x1 - x0)) / 2 + nx * 0.006,
      (low + high) / 2,
      (z0 + z1) / 2 + (nz * (z1 - z0)) / 2 + nz * 0.006,
    );
    // u grows in the direction of travel (north, or east for walls that lie along X).
    const p = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, (alongX ? p.getX(i) : -p.getZ(i)) / 6, (p.getY(i) - low) / (high - low));
    }
    batch.add(mats.runPanel, g, false);
  }
  // A frame at each end so the panel reads as a deliberate object.
  for (const z of alongX ? [] : [z0 + 0.12, z1 - 0.12]) {
    batch.add(mats.trim, cuboid(x0 - 0.05, x1 + 0.05, y0, y1, z - 0.12, z + 0.12));
  }
}

function bridge(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  batch.add(mats.concrete, worldUV(cuboid(x0, x1, y0, y1, z0, z1), 3));
  batch.add(mats.grate, worldUV(floorRect((x0 + x1) / 2, y1 + 0.006, (z0 + z1) / 2, x1 - x0 - 0.5, z1 - z0), 1), false);
  for (const x of [x0 + 0.09, x1 - 0.21]) {
    batch.add(mats.red, cuboid(x, x + 0.12, y1, y1 + 0.02, z0, z1), false);
  }
  for (let z = z0 + 2; z < z1 - 1; z += 4) {
    batch.add(mats.dark, cuboid(x0 - 0.02, x1 + 0.02, y0 - 0.5, y0, z - 0.12, z + 0.12));
  }
}

/** A red wedge to jump from. It rises toward the direction of travel across the short side. */
function springRamp(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  const northward = x1 - x0 > z1 - z0;
  const slopeAt = (x: number, z: number): number => {
    const t = northward ? (z1 - z) / (z1 - z0) : (x - x0) / (x1 - x0);
    return y0 + 0.04 + (y1 + 0.02 - y0 - 0.04) * t;
  };
  const wedge = cuboid(x0, x1, y0, y1, z0, z1);
  const p = wedge.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > y0 + 0.01) p.setY(i, slopeAt(p.getX(i), p.getZ(i)));
  }
  wedge.computeVertexNormals();
  batch.add(mats.red, wedge);

  for (const t of [0.35, 0.65]) {
    const x = northward ? (x0 + x1) / 2 : x0 + (x1 - x0) * t;
    const z = northward ? z1 - (z1 - z0) * t : (z0 + z1) / 2;
    const stripe = floorRect(0, 0, 0, northward ? (x1 - x0) * 0.6 : 0.14, northward ? 0.14 : (z1 - z0) * 0.6);
    const q = stripe.getAttribute('position');
    for (let i = 0; i < q.count; i++) q.setY(i, slopeAt(x + q.getX(i), z + q.getZ(i)) + 0.008 - slopeAt(x, z));
    stripe.translate(x, slopeAt(x, z), z);
    batch.add(mats.trim, stripe, false);
  }
}

function solidBox(batch: Batcher, mats: Materials, b: BoxDef): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  switch (b.style) {
    case 'white': {
      batch.add(mats.white, worldUV(cuboid(x0, x1, y0, y1, z0, z1), 4));
      batch.add(mats.trim, cuboid(x0 - 0.05, x1 + 0.05, y1 - 0.14, y1 + 0.02, z0 - 0.05, z1 + 0.05));
      batch.add(mats.dark, cuboid(x0 - 0.01, x1 + 0.01, y0, y0 + 0.14, z0 - 0.01, z1 + 0.01), false);
      return;
    }
    case 'concrete':
      batch.add(mats.concrete, worldUV(cuboid(x0, x1, y0, y1, z0, z1), 3));
      return;
    case 'dark':
      batch.add(mats.dark, cuboid(x0, x1, y0, y1, z0, z1));
      return;
    case 'red':
      batch.add(mats.red, cuboid(x0, x1, y0, y1, z0, z1));
      return;
    case 'post': {
      batch.add(mats.steel, cuboid(x0 + 0.03, x1 - 0.03, y0, y1, z0 + 0.03, z1 - 0.03));
      batch.add(mats.dark, cuboid(x0, x1, y0, y0 + 0.1, z0, z1));
      batch.add(mats.dark, cuboid(x0, x1, y1 - 0.1, y1, z0, z1));
      return;
    }
  }
}

function buildBox(batch: Batcher, mats: Materials, b: BoxDef): void {
  switch (b.style) {
    case 'tower-white':
    case 'tower-glass':
    case 'tower-stone':
      tower(batch, mats, b);
      return;
    case 'ac':
      airConditioner(batch, mats, b);
      return;
    case 'tank':
      waterTank(batch, mats, b);
      return;
    case 'stairwell':
      stairwell(batch, mats, b);
      return;
    case 'skylight':
      skylight(batch, mats, b);
      return;
    case 'duct-red':
    case 'duct-white':
      duct(batch, mats, b);
      return;
    case 'barrier-red':
      redBarrier(batch, mats, b);
      return;
    case 'pipe-red':
      redPipe(batch, mats, b);
      return;
    case 'railing':
      railing(batch, mats, b);
      return;
    case 'wallrun':
      runWall(batch, mats, b);
      return;
    case 'bridge':
      bridge(batch, mats, b);
      return;
    case 'spring':
      springRamp(batch, mats, b);
      return;
    case 'hidden':
      // Drawn by the decor that owns it.
      return;
    default:
      solidBox(batch, mats, b);
  }
}

// -----------------------------------------------------------------------------------------
// Decor
// -----------------------------------------------------------------------------------------

/** Shared state for pieces that move or need their own material. */
interface Extras {
  group: Group;
  materials: Material[];
  textures: { dispose(): void }[];
  geometries: BufferGeometry[];
  flagTime: { value: number };
  flags: BufferGeometry[];
  beams: MeshBasicMaterial[];
}

const SIGNS: Record<string, SignStyle> = {
  'HALCYON WATER': { title: 'HALCYON WATER', tagline: 'BOTTLED AT ALTITUDE', background: '#1466b0', ink: '#ffffff', accent: '#9fd6ff' },
  'ORBIT NOODLE CO.': { title: 'ORBIT NOODLE CO.', tagline: 'HOT BOWLS · ALL NIGHT · LEVEL 31', background: '#d8261d', ink: '#ffffff', accent: '#ffd7a8' },
  'VELLA TRANSIT': { title: 'VELLA TRANSIT', tagline: 'EVERY ROOF WITHIN REACH', background: '#f4f6f8', ink: '#1c232e', accent: '#e3241b' },
  'SABLE AIR': { title: 'SABLE AIR', tagline: 'NONSTOP TO THE COAST', background: '#10233f', ink: '#ffffff', accent: '#46a7ff' },
  CINNABAR: { title: 'CINNABAR', tagline: 'MERIDIAN HEIGHTS · ROOFTOP TRIAL', background: '#e3241b', ink: '#ffffff', accent: '#ffffff' },
};

/** Place geometry authored around the origin, facing +Z, at a point with a yaw. */
function place<T extends BufferGeometry>(g: T, yaw: number, x: number, y: number, z: number): T {
  g.rotateY(yaw);
  g.translate(x, y, z);
  return g;
}

function buildDecor(batch: Batcher, mats: Materials, extras: Extras, d: DecorDef): void {
  const [x, y, z] = d.pos;
  const size = d.size ?? [1, 1, 1];
  const yaw = d.yaw ?? 0;
  const paint = d.color === 'white' ? mats.trim : d.color === 'dark' ? mats.dark : d.color === 'blue' ? mats.glass : mats.red;

  switch (d.kind) {
    case 'stripe':
      batch.add(mats.paint, floorRect(x, y + 0.014, z, size[0], size[2]), false);
      return;

    case 'chevron': {
      const arrow = new Shape();
      arrow.moveTo(-0.5, -0.5);
      arrow.lineTo(0, -0.05);
      arrow.lineTo(0.5, -0.5);
      arrow.lineTo(0.5, -0.12);
      arrow.lineTo(0, 0.34);
      arrow.lineTo(-0.5, -0.12);
      arrow.closePath();
      for (const offset of [-0.28, 0.3]) {
        const g = new ShapeGeometry(arrow);
        g.scale(size[0], size[2], 1);
        g.translate(0, offset * size[2], 0);
        g.rotateX(-Math.PI / 2);
        batch.add(mats.paint, place(g, yaw, x, y + 0.016, z), false);
      }
      return;
    }

    case 'flag': {
      const height = size[1];
      batch.add(mats.steel, tube(v(x, y, z), v(x, y + height, z), 0.045, 8));
      const knob = new SphereGeometry(0.09, 8, 6);
      knob.translate(x, y + height, z);
      batch.add(mats.red, knob);
      const banner = new PlaneGeometry(size[0], size[2], 10, 4);
      banner.translate(size[0] / 2 + 0.03, 0, 0);
      extras.flags.push(place(banner, yaw, x, y + height - size[2] / 2 - 0.08, z));
      return;
    }

    case 'antenna': {
      const height = size[1];
      batch.add(mats.dark, tube(v(x, y, z), v(x, y + height, z), 0.05, 6));
      batch.add(mats.steel, tube(v(x + 0.5, y, z + 0.3), v(x + 0.5, y + height * 0.62, z + 0.3), 0.035, 6));
      batch.add(mats.steel, tube(v(x - 0.45, y, z - 0.2), v(x - 0.45, y + height * 0.45, z - 0.2), 0.035, 6));
      for (const t of [0.7, 0.82, 0.93]) batch.add(mats.dark, cuboid(x - 0.3, x + 0.3, y + height * t, y + height * t + 0.04, z - 0.02, z + 0.02));
      const tip = new SphereGeometry(0.08, 8, 6);
      tip.translate(x, y + height, z);
      batch.add(mats.red, tip);
      return;
    }

    case 'billboard': {
      const [w, h] = size;
      const centre = y + h / 2;
      batch.add(mats.dark, place(cuboid(-w / 2 - 0.16, w / 2 + 0.16, -h / 2 - 0.16, h / 2 + 0.16, -0.22, -0.012), yaw, x, centre, z));
      for (const side of [-w * 0.38, w * 0.38]) {
        batch.add(mats.steel, place(cuboid(side - 0.1, side + 0.1, -h / 2 - 1.1, -h / 2, -0.2, -0.08), yaw, x, centre, z));
      }
      const style = SIGNS[d.text ?? ''] ?? { title: d.text ?? '', tagline: '', background: '#f4f6f8', ink: '#1c232e', accent: '#e3241b' };
      const map = signTexture(style, w / h);
      const material = new MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.6 });
      const geometry = place(new PlaneGeometry(w, h), yaw, x, centre, z);
      const mesh = new Mesh(geometry, material);
      mesh.receiveShadow = true;
      extras.group.add(mesh);
      extras.textures.push(map);
      extras.materials.push(material);
      extras.geometries.push(geometry);
      return;
    }

    case 'door': {
      const [w, h] = size;
      batch.add(mats.dark, place(cuboid(-w / 2 - 0.12, w / 2 + 0.12, 0, h + 0.12, -0.08, 0.02), yaw, x, y, z), false);
      batch.add(mats.red, place(cuboid(-w / 2, w / 2, 0, h, -0.04, 0.06), yaw, x, y, z), false);
      batch.add(mats.steel, place(cuboid(w / 2 - 0.32, w / 2 - 0.16, 1.02, 1.1, 0.06, 0.13), yaw, x, y, z), false);
      batch.add(mats.glass, place(cuboid(-0.14, 0.14, 1.45, 2.05, 0.05, 0.072), yaw, x, y, z), false);
      batch.add(mats.trim, place(cuboid(-0.42, 0.42, h + 0.2, h + 0.44, -0.02, 0.05), yaw, x, y, z), false);
      return;
    }

    case 'pipe': {
      const a = v(x, y, z);
      const b = v(...d.to!);
      const radius = size[0] / 2;
      batch.add(paint, tube(a, b, radius, 12));
      const length = a.distanceTo(b);
      const direction = b.clone().sub(a).normalize();
      for (let at = 0; at <= length + 1e-3; at += Math.max(3, length / Math.ceil(length / 6))) {
        const centre = a.clone().addScaledVector(direction, Math.min(at, length - 0.1));
        batch.add(mats.dark, tube(centre, centre.clone().addScaledVector(direction, 0.1), radius * 1.3, 12), false);
      }
      return;
    }

    case 'mast':
      mast(batch, mats, x, y, z, size[0], size[1]);
      return;

    case 'crane':
      crane(batch, mats, x, y, z, size[0], size[1], yaw);
      return;

    case 'dish': {
      const radius = size[0] / 2;
      const bowl = new SphereGeometry(radius, 20, 8, 0, Math.PI * 2, 0, Math.PI / 3.2);
      bowl.rotateX(Math.PI);
      bowl.translate(0, radius, 0);
      bowl.rotateX(0.85);
      batch.add(mats.dish, place(bowl, yaw, x, y + radius * 1.1, z));
      batch.add(mats.steel, tube(v(x, y, z), v(x, y + radius * 1.15, z), 0.12, 8));
      return;
    }

    case 'finish':
      finishArch(batch, mats, extras, d);
      return;
  }
}

/** A red lattice mast with an equipment cabinet and guy cables. */
function mast(batch: Batcher, mats: Materials, x: number, y: number, z: number, width: number, height: number): void {
  const half = width / 2;
  const corners: [number, number][] = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (const [cx, cz] of corners) batch.add(mats.red, tube(v(x + cx, y, z + cz), v(x + cx, y + height, z + cz), width * 0.05, 8));
  const bay = Math.max(1.4, height / 8);
  let flip = false;
  for (let at = 0; at < height - 0.2; at += bay, flip = !flip) {
    const top = Math.min(height, at + bay);
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i]!;
      const [bx, bz] = corners[(i + 1) % 4]!;
      batch.add(mats.red, tube(v(x + ax, y + top, z + az), v(x + bx, y + top, z + bz), width * 0.028, 5));
      const from = flip ? v(x + bx, y + at, z + bz) : v(x + ax, y + at, z + az);
      const to = flip ? v(x + ax, y + top, z + az) : v(x + bx, y + top, z + bz);
      batch.add(mats.red, tube(from, to, width * 0.02, 5), false);
    }
  }
  batch.add(mats.red, cuboid(x - half - 0.1, x + half + 0.1, y, y + 0.12, z - half - 0.1, z + half + 0.1));
  // Cabinet with louvres, on the side facing south.
  batch.add(mats.red, cuboid(x - half * 0.8, x + half * 0.8, y + 1.5, y + 2.9, z + half - 0.05, z + half + 0.2));
  for (let k = 0; k < 6; k++) {
    batch.add(mats.redDeep, cuboid(x - half * 0.5, x + half * 0.5, y + 1.75 + k * 0.17, y + 1.82 + k * 0.17, z + half + 0.2, z + half + 0.215), false);
  }
  batch.add(mats.dark, tube(v(x, y + height, z), v(x, y + height + height * 0.18, z), width * 0.035, 6));
  const lamp = new SphereGeometry(width * 0.09, 10, 8);
  lamp.translate(x, y + height + height * 0.18, z);
  batch.add(mats.red, lamp);
  // Guy cables fall away to one side, clear of the running line.
  for (const [dx, dz] of [[0.34, 0.16], [0.24, 0.3]]) {
    batch.add(mats.redDeep, tube(v(x + half, y + height, z), v(x + half + dx! * height, y, z + dz! * height), 0.03, 5), false);
  }
}

function crane(batch: Batcher, mats: Materials, x: number, y: number, z: number, jib: number, height: number, yaw: number): void {
  const top = y + height;
  const half = 1;
  const corners: [number, number][] = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (const [cx, cz] of corners) batch.add(mats.red, tube(v(x + cx, 0, z + cz), v(x + cx, top, z + cz), 0.14, 4), false);
  let flip = false;
  for (let at = 0; at < top - 1; at += 4, flip = !flip) {
    const next = Math.min(top, at + 4);
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i]!;
      const [bx, bz] = corners[(i + 1) % 4]!;
      const from = flip ? v(x + bx, at, z + bz) : v(x + ax, at, z + az);
      const to = flip ? v(x + ax, next, z + az) : v(x + bx, next, z + bz);
      batch.add(mats.red, tube(from, to, 0.07, 3), false);
    }
  }
  const forward = v(Math.cos(yaw), 0, -Math.sin(yaw));
  const at = (along: number, rise: number): Vector3 => v(x, top + rise, z).addScaledVector(forward, along);
  batch.add(mats.red, tube(at(-jib * 0.36, 0), at(jib, 0), 0.2, 4), false);
  batch.add(mats.red, tube(at(-jib * 0.36, 1.2), at(jib * 0.96, 1.2), 0.12, 4), false);
  for (let a = -jib * 0.34; a < jib * 0.94; a += 2.6) {
    batch.add(mats.red, tube(at(a, 0), at(a + 1.3, 1.2), 0.06, 3), false);
    batch.add(mats.red, tube(at(a + 1.3, 1.2), at(a + 2.6, 0), 0.06, 3), false);
  }
  batch.add(mats.red, tube(at(0, 0), at(0, 5.5), 0.18, 4), false);
  batch.add(mats.dark, tube(at(0, 5.5), at(jib * 0.7, 1.2), 0.05, 3), false);
  batch.add(mats.dark, tube(at(0, 5.5), at(-jib * 0.34, 1.2), 0.05, 3), false);
  batch.add(mats.concrete, tube(at(-jib * 0.36, -0.9), at(-jib * 0.24, -0.9), 0.9, 4), false);
  const cab = at(1.8, -1.2);
  batch.add(mats.trim, cuboid(cab.x - 0.9, cab.x + 0.9, cab.y - 0.9, cab.y + 0.9, cab.z - 0.9, cab.z + 0.9), false);
  batch.add(mats.dark, tube(at(jib * 0.72, 0), at(jib * 0.72, -height * 0.3), 0.04, 3), false);
  batch.add(mats.dark, tube(at(jib * 0.72, -height * 0.3), at(jib * 0.72, -height * 0.3 - 0.8), 0.25, 5), false);
}

/** The red arch over the finishing line, with a column of light that can be seen from afar. */
function finishArch(batch: Batcher, mats: Materials, extras: Extras, d: DecorDef): void {
  const [x, y, z] = d.pos;
  const [depth, height, span] = d.size!;
  const yaw = d.yaw ?? 0;
  // Authored facing +Z (toward the arriving runner) with the span along X, then turned.
  const turn = <T extends BufferGeometry>(g: T): T => place(g, yaw, x, y, z);
  const half = span / 2;
  for (const side of [-1, 1]) {
    const cx = side * half;
    batch.add(mats.red, turn(cuboid(cx - 0.35, cx + 0.35, 0, height, -depth / 4, depth / 4)));
    batch.add(mats.trim, turn(cuboid(cx - 0.5, cx + 0.5, 0, 0.3, -depth / 4 - 0.15, depth / 4 + 0.15)));
    for (let k = 1; k < 6; k++) {
      batch.add(mats.trim, turn(cuboid(cx - 0.37, cx + 0.37, k * 0.9, k * 0.9 + 0.08, -depth / 4 - 0.02, depth / 4 + 0.02)), false);
    }
  }
  batch.add(mats.red, turn(cuboid(-half - 0.35, half + 0.35, height - 0.55, height, -depth / 4, depth / 4)));

  const map = bannerTexture('FINISH');
  const banner = new MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.6, side: DoubleSide });
  const bannerGeometry = turn(new PlaneGeometry(span - 0.7, (span - 0.7) / 8).translate(0, height - 0.55 - (span - 0.7) / 16, depth / 4));
  extras.group.add(new Mesh(bannerGeometry, banner));

  const fade = beamTexture();
  const beam = new MeshBasicMaterial({ color: RED, map: fade, transparent: true, opacity: 0.26, depthWrite: false, side: DoubleSide, fog: false });
  const column = turn(new CylinderGeometry(1.6, 1.6, 70, 20, 1, true).translate(0, 35 + height, 0));
  const columnMesh = new Mesh(column, beam);
  columnMesh.renderOrder = 20;
  extras.group.add(columnMesh);

  extras.textures.push(map, fade);
  extras.materials.push(banner, beam);
  extras.geometries.push(bannerGeometry, column);
  extras.beams.push(beam);
}

/** The cable, its anchors, the arms that hold them and a red trolley waiting at the top. */
function zipline(batch: Batcher, mats: Materials, zip: ZiplineDef, boxes: readonly BoxDef[]): void {
  const a = v(...zip.a);
  const b = v(...zip.b);
  batch.add(mats.dark, tube(a, b, 0.035, 8));
  const direction = b.clone().sub(a).normalize();
  for (const end of [a, b]) {
    const fitting = new SphereGeometry(0.14, 10, 8);
    fitting.translate(end.x, end.y, end.z);
    batch.add(mats.red, fitting);
    // Reach across to the nearest support post.
    const post = boxes.find(
      (o) => o.style === 'post' && Math.abs((o.min[2] + o.max[2]) / 2 - end.z) < 3 && Math.abs((o.min[0] + o.max[0]) / 2 - end.x) < 4 && o.max[1] > end.y,
    );
    if (post) {
      const top = v((post.min[0] + post.max[0]) / 2, end.y, (post.min[2] + post.max[2]) / 2);
      batch.add(mats.red, tube(top, end, 0.08, 8));
      batch.add(mats.dark, tube(top.clone().setY(end.y + 1.4), end, 0.02, 5));
    }
  }
  const at = a.clone().addScaledVector(direction, 1.1);
  batch.add(mats.red, cuboid(at.x - 0.13, at.x + 0.13, at.y - 0.13, at.y + 0.08, at.z - 0.2, at.z + 0.2));
  batch.add(mats.red, tube(v(at.x - 0.28, at.y - 0.3, at.z), v(at.x + 0.28, at.y - 0.3, at.z), 0.035, 8));
  batch.add(mats.dark, tube(v(at.x, at.y - 0.3, at.z), v(at.x, at.y - 0.1, at.z), 0.025, 6));
}

// -----------------------------------------------------------------------------------------
// Entry point
// -----------------------------------------------------------------------------------------

export function buildLevelMeshes(level: LevelData): LevelView {
  const { materials: mats, textures } = createLevelMaterials();
  const group = new Group();
  group.name = 'course';
  const batch = new Batcher();
  const extras: Extras = {
    group,
    materials: [],
    textures: [],
    geometries: [],
    flagTime: { value: 0 },
    flags: [],
    beams: [],
  };

  const random = createRandom(7);
  for (const b of level.boxes) {
    buildBox(batch, mats, b);
    if (b.style.startsWith('tower')) dressRoof(batch, mats, b, level.boxes, random);
  }
  for (const d of level.decor) buildDecor(batch, mats, extras, d);
  for (const zip of level.ziplines) zipline(batch, mats, zip, level.boxes);
  batch.build(group);

  // Flags share one waving material.
  if (extras.flags.length) {
    const cloth = new MeshStandardMaterial({ color: RED, roughness: 0.65, emissive: 0x420603, side: DoubleSide });
    cloth.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = extras.flagTime;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float phase = position.x * 1.7 + position.z * 1.3;
        transformed += objectNormal * sin(uTime * 5.2 - uv.x * 7.5 + phase) * uv.x * 0.17;
        transformed.y += sin(uTime * 3.4 - uv.x * 5.0 + phase) * uv.x * 0.06;`,
      );
    };
    const merged = mergeGeometries(extras.flags, false);
    for (const g of extras.flags) g.dispose();
    const flags = new Mesh(merged, cloth);
    flags.castShadow = true;
    group.add(flags);
    extras.materials.push(cloth);
    extras.geometries.push(merged);
  }

  // Checkpoint rings: red while ahead, pale once reached.
  const pending = new MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const reached = pending.clone();
  reached.color.set(0xffffff);
  reached.opacity = 0.55;
  const next = pending.clone();
  const ringGeometry = new RingGeometry(0.72, 0.9, 36);
  ringGeometry.rotateX(-Math.PI / 2);
  const rings = level.checkpoints.map((c, i) => {
    if (i === 0) return null;
    const ring = new Mesh(ringGeometry, pending);
    ring.position.set(c.spawn[0], c.spawn[1] + 0.02, c.spawn[2]);
    group.add(ring);
    return ring;
  });
  extras.materials.push(pending, reached, next);
  extras.geometries.push(ringGeometry);

  let latest = 0;
  const setCheckpoint = (index: number): void => {
    latest = index;
    rings.forEach((ring, i) => {
      if (!ring) return;
      ring.material = i <= index ? reached : i === index + 1 ? next : pending;
      ring.scale.setScalar(1);
    });
  };
  setCheckpoint(0);

  return {
    group,
    update(time) {
      extras.flagTime.value = time;
      for (const beam of extras.beams) beam.opacity = 0.24 + Math.sin(time * 2.4) * 0.06;
      const ring = rings[latest + 1];
      if (ring) ring.scale.setScalar(1 + Math.sin(time * 3.5) * 0.08);
    },
    setCheckpoint,
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
      });
      for (const material of Object.values(mats)) material.dispose();
      for (const material of extras.materials) material.dispose();
      for (const geometry of extras.geometries) geometry.dispose();
      for (const texture of [...textures, ...extras.textures]) texture.dispose();
      group.clear();
    },
  };
}
