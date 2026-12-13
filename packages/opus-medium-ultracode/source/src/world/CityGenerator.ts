import * as THREE from 'three';
import type { Materials } from './Materials';

export interface CityOptions {
  exclusion: THREE.Box3[];
  seed?: number;
}

/** Deterministic PRNG so the skyline is identical on every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STREET_Y = -80;
const CENTER_X = 0;
const CENTER_Z = -160;
const RADIUS = 900;
const PITCH = 64; // block + street
const STREET = 16;
const EXCL_PAD = 6;

type Kind = 'facade' | 'glass' | 'gray' | 'white' | 'dark' | 'orange';

/** Axis-aligned box list per material; each entry is base-centre position + size. */
class BoxBatch {
  readonly data: number[] = [];
  add(x: number, y: number, z: number, sx: number, sy: number, sz: number): void {
    this.data.push(x, y, z, sx, sy, sz);
  }
  get count(): number {
    return this.data.length / 6;
  }
}

export function generateCity(
  scene: THREE.Scene,
  materials: Materials,
  opts: CityOptions,
): { dispose(): void } {
  const rnd = mulberry32(opts.seed ?? 0x5c7f10);
  const range = (a: number, b: number) => a + (b - a) * rnd();

  // Horizontal-only exclusion rectangles (expanded). Ignoring Y is stricter, so it is always safe
  // and also keeps the gaps between level rooftops free of background buildings.
  const excl = opts.exclusion.map((b) => ({
    minX: b.min.x - EXCL_PAD,
    maxX: b.max.x + EXCL_PAD,
    minZ: b.min.z - EXCL_PAD,
    maxZ: b.max.z + EXCL_PAD,
  }));

  // Route rectangle used for distance-based height zones (default = the known level corridor).
  const route = { minX: -30, maxX: 30, minZ: -330, maxZ: 15 };
  if (opts.exclusion.length > 0) {
    const u = new THREE.Box3();
    for (const b of opts.exclusion) u.union(b);
    // Only trust the union if it looks like the level corridor (not something huge).
    if (u.max.x - u.min.x < 160 && u.max.z - u.min.z < 600) {
      route.minX = u.min.x;
      route.maxX = u.max.x;
      route.minZ = u.min.z;
      route.maxZ = u.max.z;
      // Gaps between rooftops inside the corridor are kept clear too.
      excl.push({
        minX: u.min.x - EXCL_PAD,
        maxX: u.max.x + EXCL_PAD,
        minZ: u.min.z - EXCL_PAD,
        maxZ: u.max.z + EXCL_PAD,
      });
    }
  }

  const blocked = (x0: number, z0: number, x1: number, z1: number): boolean => {
    for (const e of excl) {
      if (x1 > e.minX && x0 < e.maxX && z1 > e.minZ && z0 < e.maxZ) return true;
    }
    return false;
  };
  const routeDist = (x: number, z: number): number => {
    const dx = Math.max(route.minX - x, 0, x - route.maxX);
    const dz = Math.max(route.minZ - z, 0, z - route.maxZ);
    return Math.hypot(dx, dz);
  };

  const batches: Record<Kind, BoxBatch> = {
    facade: new BoxBatch(),
    glass: new BoxBatch(),
    gray: new BoxBatch(),
    white: new BoxBatch(),
    dark: new BoxBatch(),
    orange: new BoxBatch(),
  };
  let signs = 0;
  let buildings = 0;

  /** Rooftop clutter on lower, visible buildings. */
  const addRoofDetails = (x: number, z: number, w: number, d: number, top: number): void => {
    const n = 2 + Math.floor(rnd() * 5);
    const hw = w / 2 - 2;
    const hd = d / 2 - 2;
    if (hw < 2 || hd < 2) return;
    for (let i = 0; i < n; i++) {
      const px = x + range(-hw, hw);
      const pz = z + range(-hd, hd);
      const r = rnd();
      if (r < 0.4) {
        // AC unit
        batches[rnd() < 0.5 ? 'gray' : 'white'].add(px, top, pz, range(1.6, 3), range(1, 1.6), range(1.4, 2.4));
      } else if (r < 0.6) {
        // stair / lift head
        batches.white.add(px, top, pz, range(3, 4.5), range(2.6, 3.4), range(3, 5));
      } else if (r < 0.75) {
        // water tank on short legs (legs approximated by raising the box)
        batches.gray.add(px, top + 1.2, pz, range(2.2, 3.2), range(2.5, 3.5), range(2.2, 3.2));
        batches.dark.add(px, top, pz, 1.8, 1.2, 1.8);
      } else {
        // dark vent grate
        batches.dark.add(px, top, pz, range(2, 4), 0.25, range(1.5, 3));
      }
    }
    // A handful of orange sign boards on near/mid roofs.
    if (signs < 9 && rnd() < 0.06 && w > 14) {
      signs++;
      const alongX = rnd() < 0.5;
      batches.orange.add(x, top + 1.2, z, alongX ? Math.min(w * 0.6, 10) : 0.35, range(2.2, 3.2), alongX ? 0.35 : Math.min(d * 0.6, 10));
      batches.dark.add(x, top, z, alongX ? 4 : 0.3, 1.2, alongX ? 0.3 : 4); // support frame
    }
  };

  /** Places one building with footprint centred at (x,z); top is the world-space roof height. */
  const addBuilding = (x: number, z: number, w: number, d: number, top: number, kind: Kind, details: boolean): void => {
    if (blocked(x - w / 2, z - d / 2, x + w / 2, z + d / 2)) return;
    const h = top - STREET_Y;
    if (h < 4) return;
    batches[kind].add(x, STREET_Y, z, w, h, d);
    buildings++;
    if (kind === 'glass') {
      // Mechanical penthouse breaks up the silhouette of towers.
      if (rnd() < 0.6) batches.gray.add(x, top, z, w * range(0.4, 0.7), range(3, 7), d * range(0.4, 0.7));
      return;
    }
    // Parapet cap: slightly wider flat white slab.
    let roofY = top;
    if (rnd() < 0.5) {
      batches.white.add(x, top, z, w + 0.6, 0.6, d + 0.6);
      roofY += 0.6;
    }
    if (details) addRoofDetails(x, z, w, d, roofY);
  };

  const pickKind = (glassChance: number): Kind => {
    const r = rnd();
    if (r < glassChance) return 'glass';
    if (r < glassChance + (1 - glassChance) * 0.84) return 'facade';
    return 'gray';
  };

  const cells = Math.ceil(RADIUS / PITCH);
  const block = PITCH - STREET;
  for (let gx = -cells; gx <= cells; gx++) {
    for (let gz = -cells; gz <= cells; gz++) {
      const cx = CENTER_X + gx * PITCH;
      const cz = CENTER_Z + gz * PITCH;
      const rCenter = Math.hypot(cx - CENTER_X, cz - CENTER_Z);
      if (rCenter > RADIUS) continue;
      // Exclusions are tested per lot in addBuilding, so blocks touching the level still fill in.
      const dist = routeDist(cx, cz);

      if (dist < 350) {
        // Near / mid: split the block into 2x2 lots (sometimes merged into one big building).
        const merged = rnd() < 0.2;
        const lots = merged ? 1 : 2;
        const lot = block / lots;
        for (let i = 0; i < lots; i++) {
          for (let j = 0; j < lots; j++) {
            const lx = cx - block / 2 + lot * (i + 0.5);
            const lz = cz - block / 2 + lot * (j + 0.5);
            const w = lot * range(0.72, 0.94);
            const d = lot * range(0.72, 0.94);
            const ld = routeDist(lx, lz);
            let top: number;
            let kind: Kind;
            if (ld < 90) {
              // Mostly below rooftop level: the player looks down on busy roofs.
              if (ld > 25 && rnd() < 0.12) top = range(-10, 20);
              else top = range(-45, -12);
              kind = pickKind(0.12);
            } else {
              top = range(-20, 80);
              kind = pickKind(top > 30 ? 0.45 : 0.2);
            }
            addBuilding(lx + range(-1.5, 1.5), lz + range(-1.5, 1.5), w, d, top, kind, top < 30);
          }
        }
      } else {
        // Far ring: tall towers, strongest ahead (-Z) and to the sides; lower behind (+Z).
        if (rnd() < 0.35) continue;
        const ahead = (CENTER_Z - cz) / Math.max(rCenter, 1); // 1 = straight ahead, -1 = behind
        const heightScale = 0.75 + 0.25 * Math.max(ahead, -0.2) + (ahead < -0.3 ? -0.15 : 0);
        const slim = rnd() < 0.1;
        const w = slim ? range(12, 16) : range(20, 42);
        const d = slim ? range(12, 16) : range(20, 42);
        let top = range(40, 230) * heightScale;
        if (slim) top = Math.max(top, range(170, 230));
        const kind = pickKind(0.5);
        addBuilding(cx + range(-4, 4), cz + range(-4, 4), w, d, top, kind, false);
        // Occasional low companion building in the same block for density.
        if (rnd() < 0.3) {
          const sx = cx + (rnd() < 0.5 ? -1 : 1) * block * 0.3;
          const sz = cz + (rnd() < 0.5 ? -1 : 1) * block * 0.3;
          addBuilding(sx, sz, range(12, 18), range(12, 18), range(-10, 60), pickKind(0.2), false);
        }
      }
    }
  }

  // --- Build instanced meshes: one per material, all sharing one unit box ---
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0); // base at y=0 so scale.y = height
  const meshes: THREE.Object3D[] = [];
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const matFor: Record<Kind, THREE.Material> = {
    facade: materials.facade,
    glass: materials.glass,
    gray: materials.gray,
    white: materials.white,
    dark: materials.dark,
    orange: materials.orange,
  };
  for (const kind of Object.keys(batches) as Kind[]) {
    const b = batches[kind];
    if (b.count === 0) continue;
    const mesh = new THREE.InstancedMesh(box, matFor[kind], b.count);
    for (let i = 0; i < b.count; i++) {
      const o = i * 6;
      pos.set(b.data[o], b.data[o + 1], b.data[o + 2]);
      scl.set(b.data[o + 3], b.data[o + 4], b.data[o + 5]);
      m.compose(pos, quat, scl);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.name = `City_${kind}`;
    scene.add(mesh);
    meshes.push(mesh);
  }

  // --- Street-level ground so looking down never shows void ---
  const groundGeo = new THREE.PlaneGeometry(4000, 4000);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x8a9097, roughness: 0.95, metalness: 0 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(CENTER_X, STREET_Y, CENTER_Z);
  ground.name = 'City_ground';
  scene.add(ground);
  meshes.push(ground);

  console.debug(`[city] ${buildings} buildings, ${meshes.length} draw calls`);

  return {
    dispose(): void {
      for (const obj of meshes) scene.remove(obj);
      for (const obj of meshes) if (obj instanceof THREE.InstancedMesh) obj.dispose();
      box.dispose();
      groundGeo.dispose();
      groundMat.dispose();
    },
  };
}
