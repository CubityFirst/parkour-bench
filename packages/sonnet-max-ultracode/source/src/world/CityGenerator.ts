/**
 * ROOFTOP FLOW - city / skyline generator.
 *
 * generateCity() plans a jittered street grid with hundreds to a few thousand buildings (cityPlan.ts),
 * keeps them clear of the route (level.exclusion), and merges everything into a few dozen static meshes:
 *   - white facades  (ribbon-window texture + per-building vertex tint)    x up to 12 spatial chunks
 *   - glass facades  (curtain-wall texture + tint, reflective, envMap)     x up to 12 chunks
 *   - detail         (roofs, parapets, clutter, accents; vertex colours)   x up to 12 chunks
 *   - instances      (repeated rooftop boxes: AC units, huts, masts)       x up to 12 InstancedMeshes
 *                    sharing ONE unit-box geometry, per-instance matrix + colour
 *   - roads (1), ground plane (1), two blinking beacon point clouds (2)
 * No shadows, no custom shaders, no per-frame allocations.
 *
 * Coordinates: metres, +X east, +Y up, -Z north. The ground is y = 0.
 */
import * as THREE from 'three';
import type { LevelData } from '../types';
import { clamp } from '../utils/math';
import { createCityMaterials } from './CityMaterials';
import { GeoBuffer, hexLinear } from './cityGeometry';
import { InstanceSink } from './cityInstances';
import type { CityBuilding, CityPlan, Tier } from './cityPlan';
import { CITY_DEFAULT_SEED, planCity, tierTopAt } from './cityPlan';
import { addRoofDetails, ROOF_HEX } from './cityRoof';
import { buildRoadGeometry } from './cityRoads';

export interface BuiltCity {
  readonly root: THREE.Group;
  /** Cheap animation (blinking tower beacons). */
  update(dt: number, time: number): void;
  dispose(): void;
}

/** Statistics attached to root.userData.cityStats. */
export interface CityStats {
  buildings: number;
  /** Draw calls of the city: merged meshes + instanced meshes + beacon point clouds. */
  meshes: number;
  /** Rendered triangles, instanced ones included (instances x 12). */
  triangles: number;
  vertices: number;
  beacons: number;
  /** Number of instanced rooftop boxes (drawn by `instancedMeshes` InstancedMesh draw calls). */
  instances: number;
  instancedMeshes: number;
}

/** Spatial merge grid: CHUNKS_X slabs x CHUNKS_Z cells, balanced by building count (k-d style). */
const CHUNKS_X = 4;
const CHUNKS_Z = 3;
const MAX_BEACONS = 360;
/** Walls are darkened toward street level (cheap ambient occlusion) up to this height. */
const SHADE_H = 70;
const GROUND_SIZE = 12000;

type RGB = [number, number, number];

const shadeAt = (y: number): number => 0.72 + 0.28 * clamp(y / SHADE_H, 0, 1);

/** Facade wall with window-rhythm UVs: an integer number of bays per wall, v counted in floors. */
function emitWall(
  buf: GeoBuffer, ax: number, az: number, bx: number, bz: number,
  y0: number, ya: number, yb: number, bays: number, floorH: number, vOrigin: number, c: RGB,
): void {
  const v = (y: number): number => (y - vOrigin) / floorH;
  if (y0 < SHADE_H && Math.min(ya, yb) > SHADE_H + 1) {
    buf.uvs(0, v(y0), bays, v(y0), bays, v(SHADE_H), 0, v(SHADE_H)).shades(shadeAt(y0), shadeAt(y0), 1, 1)
      .wall(ax, az, bx, bz, y0, SHADE_H, SHADE_H, c[0], c[1], c[2]);
    buf.uvs(0, v(SHADE_H), bays, v(SHADE_H), bays, v(yb), 0, v(ya))
      .wall(ax, az, bx, bz, SHADE_H, ya, yb, c[0], c[1], c[2]);
  } else {
    buf.uvs(0, v(y0), bays, v(y0), bays, v(yb), 0, v(ya)).shades(shadeAt(y0), shadeAt(y0), shadeAt(yb), shadeAt(ya))
      .wall(ax, az, bx, bz, y0, ya, yb, c[0], c[1], c[2]);
  }
}

function emitTierWalls(buf: GeoBuffer, t: Tier, c: RGB): void {
  // perimeter order +Z, +X, -Z, -X gives outward normals (see GeoBuffer.box)
  const corners: [number, number][] = [[t.x0, t.z1], [t.x1, t.z1], [t.x1, t.z0], [t.x0, t.z0]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i]!;
    const [bx, bz] = corners[(i + 1) & 3]!;
    const len = Math.hypot(bx - ax, bz - az);
    const bays = Math.max(1, Math.round(len / t.bayW));
    emitWall(buf, ax, az, bx, bz, t.y0, tierTopAt(t, ax, az), tierTopAt(t, bx, bz), bays, t.floorH, t.y0, c);
  }
}

/** k-d style spatial chunk id for each building. */
function assignChunks(buildings: readonly CityBuilding[]): Int32Array {
  const n = buildings.length;
  const out = new Int32Array(n);
  const cxOf = (b: CityBuilding): number => (b.footprint.x0 + b.footprint.x1) / 2;
  const czOf = (b: CityBuilding): number => (b.footprint.z0 + b.footprint.z1) / 2;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => cxOf(buildings[a]!) - cxOf(buildings[b]!) || a - b);
  for (let s = 0; s < CHUNKS_X; s++) {
    const lo = Math.floor((s * n) / CHUNKS_X), hi = Math.floor(((s + 1) * n) / CHUNKS_X);
    const slab = order.slice(lo, hi).sort((a, b) => czOf(buildings[a]!) - czOf(buildings[b]!) || a - b);
    for (let k = 0; k < slab.length; k++) out[slab[k]!] = s * CHUNKS_Z + Math.min(CHUNKS_Z - 1, Math.floor((k * CHUNKS_Z) / slab.length));
  }
  return out;
}

export function generateCity(level: LevelData, envMap: THREE.Texture | null, seed: number = CITY_DEFAULT_SEED): BuiltCity {
  const plan: CityPlan = planCity(level, seed);
  const mats = createCityMaterials(envMap);
  const root = new THREE.Group();
  root.name = 'city';

  const chunkCount = CHUNKS_X * CHUNKS_Z;
  const whiteBufs: (GeoBuffer | undefined)[] = new Array(chunkCount).fill(undefined);
  const glassBufs: (GeoBuffer | undefined)[] = new Array(chunkCount).fill(undefined);
  const detailBufs: (GeoBuffer | undefined)[] = new Array(chunkCount).fill(undefined);
  const instSinks: (InstanceSink | undefined)[] = new Array(chunkCount).fill(undefined);
  const get = (arr: (GeoBuffer | undefined)[], i: number): GeoBuffer => (arr[i] ??= new GeoBuffer());

  const chunkOf = assignChunks(plan.buildings);
  const roofBase = hexLinear(ROOF_HEX);
  const glassRoof = hexLinear(0xaec6dc);
  const beaconSrc: number[] = [];

  for (const b of plan.buildings) {
    const ch = chunkOf[b.id]!;
    const detail = get(detailBufs, ch);
    const tint = hexLinear(b.tint);
    const roofVar = 0.92 + 0.08 * (((b.seed >>> 7) & 255) / 255);

    for (let ti = 0; ti < b.tiers.length; ti++) {
      const t = b.tiers[ti]!;
      emitTierWalls(get(t.kind === 'white' ? whiteBufs : glassBufs, ch), t, tint);
      // roof (sloped for slanted tops); upper tiers sit on it, so the covered part is never seen
      const rc = t.slantRise > 0 ? glassRoof : roofBase;
      const k = t.slantRise > 0 ? 1 : roofVar;
      detail.quad(
        t.x0, tierTopAt(t, t.x0, t.z0), t.z0, t.x0, tierTopAt(t, t.x0, t.z1), t.z1,
        t.x1, tierTopAt(t, t.x1, t.z1), t.z1, t.x1, tierTopAt(t, t.x1, t.z0), t.z0,
        rc[0] * k, rc[1] * k, rc[2] * k,
      );
    }
    addRoofDetails(detail, b, beaconSrc, (instSinks[ch] ??= new InstanceSink()));
  }

  /* ---- meshes ---- */
  const meshes: THREE.Mesh[] = [];
  let triangles = 0;
  let vertices = 0;
  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, name: string): void => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = false;
    m.receiveShadow = false;
    m.matrixAutoUpdate = false; // static
    m.updateMatrix();
    root.add(m);
    meshes.push(m);
    triangles += (geo.index?.count ?? 0) / 3;
    vertices += geo.getAttribute('position').count;
  };

  for (let i = 0; i < chunkCount; i++) {
    const w = whiteBufs[i];
    if (w && w.vertexCount > 0) addMesh(w.toGeometry(true, true), mats.white, `city-white-${i}`);
    const g = glassBufs[i];
    if (g && g.vertexCount > 0) addMesh(g.toGeometry(true, true), mats.glass, `city-glass-${i}`);
    const d = detailBufs[i];
    if (d && d.vertexCount > 0) addMesh(d.toGeometry(false, true), mats.detail, `city-detail-${i}`);
  }

  // repeated rooftop boxes: one InstancedMesh per chunk, all sharing a single unit-box geometry
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitBoxTris = (unitBox.index?.count ?? 0) / 3;
  const instanced: THREE.InstancedMesh[] = [];
  let instanceCount = 0;
  for (let i = 0; i < chunkCount; i++) {
    const s = instSinks[i];
    if (!s || s.count === 0) continue;
    const im = s.toMesh(unitBox, mats.instanced, `city-instances-${i}`);
    root.add(im);
    instanced.push(im);
    instanceCount += s.count;
    triangles += s.count * unitBoxTris;
  }

  // streets + ground plane
  addMesh(buildRoadGeometry(plan).toGeometry(true, false), mats.road, 'city-roads');
  const groundGeo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.computeBoundingSphere();
  addMesh(groundGeo, mats.ground, 'city-ground');
  const ground = meshes[meshes.length - 1]!;
  ground.position.set(plan.centre.x, 0, plan.centre.z);
  ground.updateMatrix();

  /* ---- blinking beacons (highest towers first), two phase groups ---- */
  const beaconCount = Math.min(MAX_BEACONS, beaconSrc.length / 3);
  const idx = Array.from({ length: beaconSrc.length / 3 }, (_, i) => i).sort((a, b) => beaconSrc[b * 3 + 1]! - beaconSrc[a * 3 + 1]! || a - b);
  const groupA: number[] = [];
  const groupB: number[] = [];
  for (let k = 0; k < beaconCount; k++) {
    const i = idx[k]!;
    (k % 2 === 0 ? groupA : groupB).push(beaconSrc[i * 3]!, beaconSrc[i * 3 + 1]!, beaconSrc[i * 3 + 2]!);
  }
  const points: THREE.Points[] = [];
  const addPoints = (pos: number[], mat: THREE.PointsMaterial, name: string): void => {
    if (pos.length === 0) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeBoundingSphere();
    const p = new THREE.Points(geo, mat);
    p.name = name;
    p.matrixAutoUpdate = false;
    p.updateMatrix();
    root.add(p);
    points.push(p);
  };
  addPoints(groupA, mats.beaconA, 'city-beacons-a');
  addPoints(groupB, mats.beaconB, 'city-beacons-b');

  const stats: CityStats = {
    buildings: plan.buildings.length,
    meshes: meshes.length + instanced.length + points.length,
    triangles,
    vertices,
    beacons: beaconCount,
    instances: instanceCount,
    instancedMeshes: instanced.length,
  };
  root.userData.cityStats = stats;
  root.updateMatrixWorld(true);

  let disposed = false;
  return {
    root,
    update(_dt: number, time: number): void {
      // two groups flash alternately: a short bright pulse every ~1.7 s each, never fully off
      const s = Math.sin(time * 3.7);
      const pulse = s > 0.55 ? 1 : 0.18 + 0.2 * (s * 0.5 + 0.5);
      const s2 = Math.sin(time * 3.7 + Math.PI);
      const pulse2 = s2 > 0.55 ? 1 : 0.18 + 0.2 * (s2 * 0.5 + 0.5);
      mats.beaconA.opacity = pulse;
      mats.beaconB.opacity = pulse2;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const m of meshes) m.geometry.dispose();
      for (const im of instanced) im.dispose(); // frees the instance matrix / colour buffers
      unitBox.dispose(); // shared by every InstancedMesh
      for (const p of points) p.geometry.dispose();
      mats.dispose();
      root.removeFromParent();
      root.clear();
    },
  };
}
