/**
 * Instanced background skyline.
 *
 * This is what sells the height: a deep, dense city filling every direction
 * outside the playable bounds, built from a handful of InstancedMeshes so the
 * whole backdrop costs a few draw calls.
 *
 * Two details carry the reference look:
 *
 *  - **Storey banding that lines up with every roof.** The shared box geometry
 *    carries UVs counted in storeys rather than 0..1 per face, and every tower
 *    uses the SAME vertical scale, so one tile of the facade texture is one
 *    ~3.6 m floor on all of them and the floor lines meet the parapet exactly.
 *    (0..1 face UVs stretched a single storey over a 400 m box, which is why
 *    the skyline used to read as blank prisms.) Box top and bottom faces get a
 *    constant UV pinned to the flat corner of the texture, so roofs stay plain
 *    decks instead of smeared banding.
 *  - **Per-instance value.** `setColorAt` gives each tower its own brightness
 *    and tint, so white blocks range from bright to slate and the glass towers
 *    span pale cyan to deep blue instead of being one flat grey.
 *
 * It is purely decorative - nothing here is ever added to the CollisionWorld -
 * and it is fully deterministic (seeded), so screenshots reproduce exactly.
 */

import * as THREE from 'three';
import type { LevelDef } from '../core/Types.ts';
import { makeRng, clamp, lerp } from '../core/MathUtils.ts';
import type { MaterialLibrary } from './Materials.ts';

export interface CityBackdrop {
  group: THREE.Group;
  dispose(): void;
}

/** Clear ring kept between the playable bounds and the nearest background tower. */
const MARGIN = 40;
/** Outer radius of the city. */
const CITY_RADIUS = 1400;
/**
 * How far every tower extends below its roof. The same for all of them, which
 * is what lets a single shared geometry carry storey-accurate UVs. Deep enough
 * that no base is ever visible from a rooftop.
 */
const TOWER_DEPTH = 560;
/** Storeys baked into a tower's side UVs: 560 m / 156 = 3.59 m per floor. */
const TOWER_STOREYS = 156;
/** Horizontal tiles across a tower face - sets the vertical mullion spacing. */
const TOWER_BAYS = 7;
/** Storeys on the small setback caps, whose boxes are only 6-32 m tall. */
const CAP_STOREYS = 5;
const CAP_BAYS = 3;

/**
 * UV that every top and bottom face collapses to. `Materials.stampFlatCorner`
 * paints a flat patch over the bottom-left 1/16 of each facade texture; this is
 * its centre, so roofs sample one plain value no matter how the sides are
 * tiled. It is baked into the geometry, so the texture `repeat` must stay 1.
 */
const FLAT_UV = 1 / 32;

interface Placed {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  /** World Y of this block's roof, so caps and accent panels can sit on it. */
  top: number;
}

/**
 * A unit box with its origin on the TOP face (x, z span -0.5..0.5, y spans
 * -1..0) and UVs baked in storeys rather than 0..1, so a shared instanced
 * geometry still produces floor lines that line up with every roof.
 */
function makeCityBox(bays: number, storeys: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];

  /** One quad: origin + u + v, counter-clockwise seen from along +normal. */
  const face = (
    ox: number, oy: number, oz: number,
    ux: number, uy: number, uz: number,
    vx: number, vy: number, vz: number,
    nx: number, ny: number, nz: number,
    flat: boolean,
  ): void => {
    const base = pos.length / 3;
    const corners = [
      [0, 0], [1, 0], [1, 1], [0, 1],
    ];
    for (let i = 0; i < 4; i++) {
      const [a, b] = corners[i];
      pos.push(ox + ux * a + vx * b, oy + uy * a + vy * b, oz + uz * a + vz * b);
      nrm.push(nx, ny, nz);
      uv.push(flat ? FLAT_UV : a * bays, flat ? FLAT_UV : b * storeys);
      // Flat white: the per-instance colour multiplies on top of this.
      col.push(1, 1, 1);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Sides: u runs around the box, v runs from the base (y = -1) to the roof.
  face(0.5, -1, 0.5, 0, 0, -1, 0, 1, 0, 1, 0, 0, false);
  face(-0.5, -1, -0.5, 0, 0, 1, 0, 1, 0, -1, 0, 0, false);
  face(-0.5, -1, 0.5, 1, 0, 0, 0, 1, 0, 0, 0, 1, false);
  face(0.5, -1, -0.5, -1, 0, 0, 0, 1, 0, 0, 0, -1, false);
  // Roof and underside: one flat sample, never banded.
  face(-0.5, 0, 0.5, 1, 0, 0, 0, 0, -1, 0, 1, 0, true);
  face(-0.5, -1, -0.5, 1, 0, 0, 0, 0, 1, 0, -1, 0, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return geo;
}

/**
 * Rejection-sample a position outside the playable bounds (plus margin) and
 * clear of everything placed so far. Returns false when it gives up, which just
 * means this instance is skipped - the city is dense enough not to notice.
 */
function findSpot(
  rng: () => number,
  placed: Placed[],
  cells: Map<number, Placed[]>,
  cellSize: number,
  minR: number,
  maxR: number,
  halfW: number,
  halfD: number,
  keepOut: { minX: number; maxX: number; minZ: number; maxZ: number },
  cx: number,
  cz: number,
  out: { x: number; z: number }
): Placed | null {
  for (let attempt = 0; attempt < 24; attempt++) {
    // Uniform-by-area sampling in the annulus so the city does not clump at the
    // centre: r = sqrt(lerp(minR^2, maxR^2, u)).
    const u = rng();
    const r = Math.sqrt(lerp(minR * minR, maxR * maxR, u));
    const a = rng() * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;

    // Never intrude into the play area.
    if (
      x + halfW > keepOut.minX && x - halfW < keepOut.maxX &&
      z + halfD > keepOut.minZ && z - halfD < keepOut.maxZ
    ) continue;

    // Cheap overlap rejection against the neighbouring grid cells.
    let clash = false;
    const gx = Math.floor(x / cellSize);
    const gz = Math.floor(z / cellSize);
    for (let ox = -1; ox <= 1 && !clash; ox++) {
      for (let oz = -1; oz <= 1 && !clash; oz++) {
        const bucket = cells.get((gx + ox) * 73856093 ^ (gz + oz) * 19349663);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          if (
            Math.abs(p.x - x) < p.halfW + halfW + 3 &&
            Math.abs(p.z - z) < p.halfD + halfD + 3
          ) { clash = true; break; }
        }
      }
    }
    if (clash) continue;

    const entry: Placed = { x, z, halfW, halfD, top: 0 };
    placed.push(entry);
    const key = gx * 73856093 ^ gz * 19349663;
    let bucket = cells.get(key);
    if (!bucket) { bucket = []; cells.set(key, bucket); }
    bucket.push(entry);

    out.x = x;
    out.z = z;
    return entry;
  }
  return null;
}

export function createCity(bounds: LevelDef['bounds'], materials: MaterialLibrary): CityBackdrop {
  const group = new THREE.Group();
  group.name = 'city-backdrop';

  const rng = makeRng(0x5eed1234);

  const cx = (bounds.min[0] + bounds.max[0]) * 0.5;
  const cz = (bounds.min[2] + bounds.max[2]) * 0.5;
  const halfSpanX = (bounds.max[0] - bounds.min[0]) * 0.5;
  const halfSpanZ = (bounds.max[2] - bounds.min[2]) * 0.5;
  /** Radius that circumscribes the playable area, plus the clear margin. */
  const innerR = Math.hypot(halfSpanX, halfSpanZ) + MARGIN;
  const roofY = bounds.max[1];

  const keepOut = {
    minX: bounds.min[0] - MARGIN,
    maxX: bounds.max[0] + MARGIN,
    minZ: bounds.min[2] - MARGIN,
    maxZ: bounds.max[2] + MARGIN,
  };

  const placed: Placed[] = [];
  const cells = new Map<number, Placed[]>();
  const cellSize = 60;
  const spot = { x: 0, z: 0 };

  // Two shared boxes: full-height towers, and the short setback caps whose own
  // boxes are a few storeys tall. Both have their origin on the top face so a
  // tower "hangs" from its roof height, which makes the skyline silhouette the
  // only thing we have to reason about.
  const towerGeo = makeCityBox(TOWER_BAYS, TOWER_STOREYS);
  const capGeo = makeCityBox(CAP_BAYS, CAP_STOREYS);

  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const tint = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);

  /** Build one InstancedMesh by repeatedly calling `place`. */
  function layer(
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    count: number,
    tinted: boolean,
    place: (i: number, t: number) => boolean
  ): THREE.InstancedMesh | null {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    // The backdrop spans kilometres; let the renderer cull it as one object
    // against a sphere big enough to contain every instance.
    mesh.frustumCulled = true;

    let written = 0;
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      // `place` writes pos/scale and may tint this instance; default to plain.
      tint.setRGB(1, 1, 1);
      if (!place(i, t)) continue;
      quat.setFromAxisAngle(up, rng() * Math.PI * 2);
      matrix.compose(pos, quat, scale);
      mesh.setMatrixAt(written, matrix);
      if (tinted) mesh.setColorAt(written, tint);
      written++;
    }
    if (written === 0) {
      mesh.dispose();
      return null;
    }
    mesh.count = written;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(cx, roofY - TOWER_DEPTH * 0.5, cz),
      CITY_RADIUS * 1.6
    );
    mesh.boundingBox = new THREE.Box3(
      new THREE.Vector3(cx - CITY_RADIUS * 1.2, roofY - TOWER_DEPTH * 1.2, cz - CITY_RADIUS * 1.2),
      new THREE.Vector3(cx + CITY_RADIUS * 1.2, roofY + 260, cz + CITY_RADIUS * 1.2)
    );
    group.add(mesh);
    return mesh;
  }

  /**
   * Height profile: nearby blocks sit at or just below the player's rooftops so
   * the eye reads a continuous city surface, and towers grow taller with
   * distance so the far skyline stands above the haze (as in the reference).
   */
  function roofHeightFor(r: number, tall: number): number {
    const d = clamp((r - innerR) / (CITY_RADIUS - innerR), 0, 1);
    const base = lerp(-26, 34, d);
    const spread = lerp(16, 150, d);
    return roofY + base + tall * spread;
  }

  /* ---------------- layer 1: white mid-rise blocks ---------------- */
  layer('city-white', towerGeo, materials.cityWhite, 430, true, () => {
    const w = 16 + rng() * 44;
    const d = 16 + rng() * 44;
    const entry = findSpot(rng, placed, cells, cellSize, innerR, CITY_RADIUS, w / 2, d / 2, keepOut, cx, cz, spot);
    if (entry === null) return false;
    const r = Math.hypot(spot.x - cx, spot.z - cz);
    // Mostly squat; a minority reach up.
    const tall = Math.pow(rng(), 2.1);
    const top = roofHeightFor(r, tall);
    entry.top = top;
    pos.set(spot.x, top, spot.z);
    scale.set(w, TOWER_DEPTH, d);
    // Value variation: mostly bright concrete, with a tail of slate blocks so
    // the field of prisms has light and dark in it instead of one grey.
    const v = rng() < 0.16 ? lerp(0.66, 0.86, rng()) : lerp(0.84, 1.08, rng());
    tint.setRGB(v * 0.985, v * 0.995, v * 1.02);
    return true;
  });

  /* ---------------- layer 2: blue glass towers -------------------- */
  // Nearly as many as the white blocks: the reference skyline is at least half
  // cool blue-grey curtain wall, and that blue is what the white reads against.
  layer('city-glass', towerGeo, materials.cityGlass, 400, true, () => {
    const w = 20 + rng() * 34;
    const d = 20 + rng() * 34;
    // Glass towers favour the middle and far distance.
    const minR = innerR + (CITY_RADIUS - innerR) * 0.1;
    const entry = findSpot(rng, placed, cells, cellSize, minR, CITY_RADIUS, w / 2, d / 2, keepOut, cx, cz, spot);
    if (entry === null) return false;
    const r = Math.hypot(spot.x - cx, spot.z - cz);
    const tall = 0.35 + Math.pow(rng(), 1.3) * 0.65;
    const top = roofHeightFor(r, tall);
    entry.top = top;
    pos.set(spot.x, top, spot.z);
    scale.set(w, TOWER_DEPTH, d);
    // Pale cyan curtain wall through to deep blue-green glass.
    const v = lerp(0.72, 1.28, rng() * rng() + rng() * 0.35);
    const cool = lerp(0.78, 1.0, rng());
    tint.setRGB(v * cool * 0.9, v * lerp(0.92, 1.0, rng()), v * 1.06);
    return true;
  });

  /* ---------------- layer 3: setback caps + crowns ---------------- */
  // A second, smaller box sitting on a share of the blocks already placed. This
  // is what stops the skyline reading as a field of plain prisms.
  const capCount = Math.min(280, placed.length);
  layer('city-caps', capGeo, materials.cityWhite, capCount, true, () => {
    const host = placed[Math.floor(rng() * placed.length)];
    if (!host) return false;
    const w = host.halfW * (0.3 + rng() * 0.5) * 2;
    const d = host.halfD * (0.3 + rng() * 0.5) * 2;
    const h = 6 + rng() * 26;
    pos.set(
      host.x + (rng() - 0.5) * host.halfW * 0.5,
      host.top + h,
      host.z + (rng() - 0.5) * host.halfD * 0.5
    );
    scale.set(w, h, d);
    const v = lerp(0.86, 1.06, rng());
    tint.setRGB(v * 0.99, v, v * 1.01);
    return true;
  });

  /* ---------------- layer 4: accent bands and rooftop clutter ----- */
  // Small saturated panels on building flanks - the orange/red signage that
  // punctuates all that white in the reference.
  layer('city-accent', capGeo, materials.cityAccent, 190, false, () => {
    const host = placed[Math.floor(rng() * placed.length)];
    if (!host) return false;
    const r = Math.hypot(host.x - cx, host.z - cz);
    if (r > CITY_RADIUS * 0.6) return false; // only readable up close
    const onX = rng() < 0.5;
    const w = onX ? host.halfW * 1.9 : 1.2;
    const d = onX ? 1.2 : host.halfD * 1.9;
    const h = 3 + rng() * 7;
    pos.set(
      host.x + (onX ? 0 : (rng() < 0.5 ? -1 : 1) * host.halfW),
      host.top - 3 - rng() * 26,
      host.z + (onX ? (rng() < 0.5 ? -1 : 1) * host.halfD : 0)
    );
    scale.set(w, h, d);
    return true;
  });

  /* ---------------- layer 5: antenna masts ------------------------ */
  layer('city-masts', capGeo, materials.cityAccent, 90, false, () => {
    const host = placed[Math.floor(rng() * placed.length)];
    if (!host) return false;
    const h = 14 + rng() * 46;
    pos.set(host.x, host.top + h, host.z);
    scale.set(0.9, h, 0.9);
    return true;
  });

  return {
    group,
    dispose() {
      group.traverse((obj) => {
        const im = obj as THREE.InstancedMesh;
        if (im.isInstancedMesh) im.dispose();
      });
      towerGeo.dispose();
      capGeo.dispose();
      group.clear();
    },
  };
}
