import * as THREE from 'three';
import { clamp, hash01, lerp, makeRng } from '../core/MathUtils.ts';
import type { MaterialLibrary } from './Materials.ts';

/**
 * ROOFTOP FLOW - the background skyline.
 *
 * A few hundred buildings drawn as six InstancedMesh objects (white blocks,
 * blue glass towers, mid-grey towers, rooftop plant, hazy far silhouettes and
 * the red accents). Nothing here is ever added to the CollisionWorld: it is
 * pure scenery, it casts and receives no shadows, and it exists only to make
 * the playable rooftops feel like part of a much larger city.
 *
 * The whole layout is generated from `makeRng(1337)`, so the skyline is
 * byte-identical on every load.
 */

/* ------------------------------------------------------------------ layout */

const MIN_X = -700;
const MAX_X = 1100;
const MIN_Z = -700;
const MAX_Z = 700;

/** Grid cell size; one candidate building per cell, jittered inside it. */
const CELL = 52;

/**
 * The playable route runs along z = 0 from x = 0 to x = 440 (with playable
 * geometry out to |z| <= 70). The contract demands at least 55 m of clearance
 * from the route spine; we use 72 m plus a slack term, which also guarantees
 * no background building can ever intersect the widest playable geometry, and
 * we extend the protected span past the finish so nothing walls off the view
 * at the end of the run.
 */
const CORRIDOR_MIN_X = -80;
const CORRIDOR_MAX_X = 560;
const CORRIDOR_CLEAR = 72;

/** Beyond this distance from the route a building is drawn as a hazy silhouette. */
const FAR_RING_DIST = 560;

const MIN_HEIGHT = 10;
const MAX_HEIGHT = 95;

interface Placement {
  /** Centre of the box. */
  x: number;
  y: number;
  z: number;
  /** Full size. */
  sx: number;
  sy: number;
  sz: number;
  /** Yaw, radians. */
  ry: number;
}

/**
 * Euclidean distance from an axis-aligned footprint to the route spine
 * (the segment z = 0, x in [CORRIDOR_MIN_X, CORRIDOR_MAX_X]).
 */
function distanceToCorridor(x: number, z: number, sx: number, sz: number): number {
  // 6 m of slack absorbs the small yaw jitter applied to each building.
  const hx = sx * 0.5 + 6;
  const hz = sz * 0.5 + 6;
  const dx = Math.max(0, Math.max(CORRIDOR_MIN_X - (x + hx), x - hx - CORRIDOR_MAX_X));
  const dz = Math.max(0, Math.abs(z) - hz);
  return Math.sqrt(dx * dx + dz * dz);
}

/** Distance from a point to the infinite-ish route spine, used for density falloff. */
function distanceToSpine(x: number, z: number): number {
  const cx = clamp(x, CORRIDOR_MIN_X, CORRIDOR_MAX_X);
  const dx = x - cx;
  return Math.sqrt(dx * dx + z * z);
}

export class CityGenerator {
  readonly group: THREE.Group;

  private readonly meshes: THREE.InstancedMesh[] = [];

  constructor(materials: MaterialLibrary) {
    this.group = new THREE.Group();
    this.group.name = 'city';

    const rng = makeRng(1337);

    const white: Placement[] = [];
    const glass: Placement[] = [];
    const dark: Placement[] = [];
    const far: Placement[] = [];
    const caps: Placement[] = [];
    const accents: Placement[] = [];

    for (let gx = MIN_X; gx < MAX_X; gx += CELL) {
      for (let gz = MIN_Z; gz < MAX_Z; gz += CELL) {
        // Jitter inside the cell so the grid never reads as a grid.
        const x = gx + CELL * 0.5 + (rng() - 0.5) * CELL * 0.5;
        const z = gz + CELL * 0.5 + (rng() - 0.5) * CELL * 0.5;

        const spine = distanceToSpine(x, z);

        // Density falls off with distance from the route.
        const far01 = clamp(spine / 950, 0, 1);
        if (rng() > lerp(0.86, 0.22, far01)) continue;

        // 3x3 cells share a "district": a height multiplier and a slight yaw,
        // which produces clusters of towers instead of uniform noise.
        const dKey = Math.floor(gx / (CELL * 3)) * 13.1 + Math.floor(gz / (CELL * 3)) * 5.7;
        const district = 0.62 + 0.78 * hash01(dKey);
        const ry = (hash01(dKey + 91.3) - 0.5) * 0.2;

        const isFar = spine > FAR_RING_DIST;
        let sx: number;
        let sz: number;
        let h: number;
        let bucket: Placement[];

        if (isFar) {
          // The far ring reads as haze: simple, tall-ish, no detail on top.
          sx = 20 + rng() * 26;
          sz = 20 + rng() * 26;
          h = (22 + rng() * 62) * district;
          bucket = far;
        } else {
          const r = rng();
          if (r < 0.45) {
            // Wide white block - the bread and butter of the near skyline.
            sx = 22 + rng() * 24;
            sz = 22 + rng() * 24;
            h = (13 + rng() * 30) * district;
            bucket = white;
          } else if (r < 0.72) {
            // Slim blue glass tower.
            sx = 15 + rng() * 15;
            sz = 15 + rng() * 15;
            h = (44 + rng() * 50) * district;
            bucket = glass;
          } else {
            // Mid grey-blue tower.
            sx = 18 + rng() * 17;
            sz = 18 + rng() * 17;
            h = (22 + rng() * 40) * district;
            bucket = dark;
          }
        }

        h = clamp(h, MIN_HEIGHT, MAX_HEIGHT);

        if (distanceToCorridor(x, z, sx, sz) < CORRIDOR_CLEAR) continue;

        // Buildings sit on the ground at y = 0 and rise to their height, so
        // the centre of the unit box goes to h / 2.
        bucket.push({ x, y: h * 0.5, z, sx, sy: h, sz, ry });

        if (isFar) continue;

        /* ------------------------------------------------- rooftop detail */

        // Air-handling plant / lift overruns on the roof.
        if (rng() < 0.6) {
          const n = rng() < 0.35 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const cw = 3.5 + rng() * 6;
            const cd = 3.5 + rng() * 6;
            const ch = 1.6 + rng() * 3.4;
            // Keep the cap fully inside the footprint.
            const ox = (rng() - 0.5) * Math.max(0, sx - cw - 2);
            const oz = (rng() - 0.5) * Math.max(0, sz - cd - 2);
            const cos = Math.cos(ry);
            const sin = Math.sin(ry);
            caps.push({
              x: x + ox * cos + oz * sin,
              y: h + ch * 0.5,
              z: z - ox * sin + oz * cos,
              sx: cw,
              sy: ch,
              sz: cd,
              ry,
            });
          }
        }

        // Tiny saturated red accents dotted across the distant rooftops, plus
        // the occasional tall thin antenna mast. Only on buildings that are a
        // fair way off, so they never compete with the route's own red.
        if (spine > 110 && rng() < 0.11) {
          const aw = 1.4 + rng() * 2.2;
          const ah = 0.9 + rng() * 1.6;
          const ox = (rng() - 0.5) * Math.max(0, sx - aw - 2);
          const oz = (rng() - 0.5) * Math.max(0, sz - aw - 2);
          const cos = Math.cos(ry);
          const sin = Math.sin(ry);
          accents.push({
            x: x + ox * cos + oz * sin,
            y: h + ah * 0.5,
            z: z - ox * sin + oz * cos,
            sx: aw,
            sy: ah,
            sz: aw * (0.5 + rng() * 0.8),
            ry,
          });
        }
        if (spine > 180 && h > 50 && rng() < 0.12) {
          const mh = 9 + rng() * 14;
          const mw = 0.5 + rng() * 0.45;
          accents.push({ x, y: h + mh * 0.5, z, sx: mw, sy: mh, sz: mw, ry });
        }
      }
    }

    this.addInstances(white, materials.cityWhite, materials.unitBox, 'city-white');
    this.addInstances(glass, materials.cityGlass, materials.unitBox, 'city-glass');
    this.addInstances(dark, materials.cityDark, materials.unitBox, 'city-dark');
    this.addInstances(far, materials.cityFar, materials.unitBox, 'city-far');
    this.addInstances(caps, materials.cityDark, materials.unitBox, 'city-caps');
    this.addInstances(accents, materials.red, materials.unitBox, 'city-accents');
  }

  private addInstances(
    items: Placement[],
    material: THREE.Material,
    geometry: THREE.BufferGeometry,
    name: string,
  ): void {
    if (items.length === 0) return;

    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ry, 0);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    // A deliberately generous bounding sphere centred on the middle of the
    // city: instanced bounds are computed from the *geometry*, not the
    // instances, so without this the whole skyline pops out of view whenever
    // the camera looks away from the origin.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(200, 50, 0), 2400);

    this.group.add(mesh);
    this.meshes.push(mesh);
  }

  /**
   * Releases everything this class owns. The box geometry and the materials
   * come from the shared MaterialLibrary and are deliberately left alone -
   * `InstancedMesh.dispose()` only frees the per-instance matrix buffer.
   */
  dispose(): void {
    for (const m of this.meshes) {
      m.dispose();
      this.group.remove(m);
    }
    this.meshes.length = 0;
  }
}
