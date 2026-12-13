/**
 * CityGenerator – deterministic background city around the playable route.
 *
 * Everything is instanced: one InstancedMesh per material over a shared unit
 * box (plus one cylinder mesh for water tanks), so the whole city costs about
 * ten draw calls no matter how many buildings it contains.
 *
 * Zoning by distance d from the nearest exclusion rect (the playable route):
 *   d <  25 m : mid-rise white/gray blocks, roofs (incl. clutter) below y=-6 so
 *               the player looks DOWN onto them between the playable roofs
 *   d <  80 m : low to play height
 *   d < 230 m : around / somewhat above play height, rooftop clutter
 *   beyond    : skyline – tall glass/white towers with setbacks and antennas
 * Blocks follow the same street grid the ground shader paints (STREET_GRID).
 */
import * as THREE from 'three';
import { STREET_GRID, type WorldMaterials } from './Materials';

export interface CityOptions {
  /** XZ rects no generated building may intrude (the playable corridor). */
  exclusions: { minX: number; maxX: number; minZ: number; maxZ: number }[];
  /** Seed for the deterministic PRNG. */
  seed: number;
  /** Street level (e.g. -90). */
  groundY: number;
}

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// ---------------------------------------------------------------------------
// Tunables
// ---------------------------------------------------------------------------

/** Minimum clearance between generated buildings and exclusion rects (m). */
const EXCLUSION_MARGIN = 1.5;
/** Inside this distance of an exclusion every top (incl. clutter) stays below LOW_CAP. */
const NEAR_DIST = 25;
const LOW_CAP = -6;
/** Max clutter height above a roof – roofs near the route stay below LOW_CAP - this. */
const CLUTTER_MAX = 3.6;
/** City radius around the route's bounding box. */
const CITY_REACH = 950;
/** Downtown clusters (relative to the route bbox) that pull towers together. */
const CLUSTERS: { dx: number; dz: number; r: number; w: number }[] = [
  { dx: -60, dz: -520, r: 320, w: 1.0 }, // ahead of the finish
  { dx: -560, dz: -260, r: 300, w: 0.8 }, // left
  { dx: 520, dz: -380, r: 280, w: 0.8 }, // right
  { dx: 380, dz: 420, r: 260, w: 0.55 }, // behind right
  { dx: -420, dz: 380, r: 240, w: 0.5 }, // behind left
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

function rectDist(a: Rect, b: Rect): number {
  const dx = Math.max(0, b.minX - a.maxX, a.minX - b.maxX);
  const dz = Math.max(0, b.minZ - a.maxZ, a.minZ - b.maxZ);
  return Math.hypot(dx, dz);
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function expand(r: Rect, m: number): Rect {
  return { minX: r.minX - m, maxX: r.maxX + m, minZ: r.minZ - m, maxZ: r.maxZ + m };
}

const w = (r: Rect) => r.maxX - r.minX;
const d = (r: Rect) => r.maxZ - r.minZ;

/**
 * Cut a lot so it no longer overlaps any of the (expanded) blockers by
 * keeping the largest remaining side strip. Returns null if too little is left.
 */
function clipLot(lot: Rect, blockers: Rect[], minSize: number): Rect | null {
  let cur: Rect = { ...lot };
  for (let guard = 0; guard < 8; guard++) {
    const hit = blockers.find((b) => overlaps(cur, b));
    if (!hit) return cur;
    const options: Rect[] = [
      { ...cur, maxX: Math.min(cur.maxX, hit.minX) },
      { ...cur, minX: Math.max(cur.minX, hit.maxX) },
      { ...cur, maxZ: Math.min(cur.maxZ, hit.minZ) },
      { ...cur, minZ: Math.max(cur.minZ, hit.maxZ) },
    ].filter((r) => w(r) >= minSize && d(r) >= minSize);
    if (options.length === 0) return null;
    options.sort((p, q) => w(q) * d(q) - w(p) * d(p));
    cur = options[0];
  }
  return blockers.some((b) => overlaps(cur, b)) ? null : cur;
}

/** Collects instance transforms + colours for one InstancedMesh. */
class InstanceBatch {
  readonly matrices: THREE.Matrix4[] = [];
  readonly colors: THREE.Color[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private static readonly UP = new THREE.Vector3(0, 1, 0);

  /** Axis-aligned box from min/max corners (optionally rotated about Y). */
  box(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, color?: THREE.Color, rotY = 0): void {
    this.p.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    this.s.set(maxX - minX, maxY - minY, maxZ - minZ);
    this.q.setFromAxisAngle(InstanceBatch.UP, rotY);
    this.push(color);
  }

  /** Centred box with size and Y rotation. */
  centered(x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0, color?: THREE.Color): void {
    this.p.set(x, y, z);
    this.s.set(sx, sy, sz);
    this.q.setFromAxisAngle(InstanceBatch.UP, rotY);
    this.push(color);
  }

  /** Square-section beam from a to b (unit box / unit cylinder stretched along Y). */
  beam(a: THREE.Vector3, b: THREE.Vector3, thickness: number): void {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    this.p.copy(a).add(b).multiplyScalar(0.5);
    this.s.set(thickness, len, thickness);
    this.q.setFromUnitVectors(InstanceBatch.UP, dir.divideScalar(len));
    this.push();
  }

  private push(color?: THREE.Color): void {
    this.m.compose(this.p, this.q, this.s);
    this.matrices.push(this.m.clone());
    this.colors.push(color ?? new THREE.Color(1, 1, 1));
  }

  build(geo: THREE.BufferGeometry, mat: THREE.Material, name: string, shadows: { cast: boolean; receive: boolean }): THREE.InstancedMesh | null {
    const n = this.matrices.length;
    if (n === 0) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.name = name;
    const tinted = this.colors.some((c) => c.r !== 1 || c.g !== 1 || c.b !== 1);
    for (let i = 0; i < n; i++) {
      mesh.setMatrixAt(i, this.matrices[i]);
      if (tinted) mesh.setColorAt(i, this.colors[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = shadows.cast;
    mesh.receiveShadow = shadows.receive;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    return mesh;
  }
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

export function generateCity(scene: THREE.Scene, mats: WorldMaterials, opts: CityOptions): { dispose(): void } {
  const rand = mulberry32(opts.seed);
  const rr = (lo: number, hi: number) => lo + (hi - lo) * rand();
  const groundY = opts.groundY;
  const exclusions: Rect[] = opts.exclusions.map((e) => ({ ...e }));
  const blockers = exclusions.map((e) => expand(e, EXCLUSION_MARGIN));

  // Route bounding box (falls back to a box around the origin).
  const route: Rect = exclusions.length
    ? {
        minX: Math.min(...exclusions.map((e) => e.minX)),
        maxX: Math.max(...exclusions.map((e) => e.maxX)),
        minZ: Math.min(...exclusions.map((e) => e.minZ)),
        maxZ: Math.max(...exclusions.map((e) => e.maxZ)),
      }
    : { minX: -15, maxX: 25, minZ: -400, maxZ: 15 };
  const routeCX = (route.minX + route.maxX) / 2;
  const routeCZ = (route.minZ + route.maxZ) / 2;
  const distToRoute = (r: Rect) => (exclusions.length ? Math.min(...exclusions.map((e) => rectDist(r, e))) : rectDist(r, route));

  // Batches
  const white = new InstanceBatch();
  const gray = new InstanceBatch();
  const glass = new InstanceBatch();
  const trim = new InstanceBatch(); // concrete: parapets, stair huts, crowns
  const metal = new InstanceBatch(); // AC units, antennas
  const dark = new InstanceBatch(); // vents / fan housings
  const tanks = new InstanceBatch(); // water tanks (cylinder geometry)
  const red = new InstanceBatch(); // sparse red accents

  // Reserve a construction site for a red tower crane ahead-left of the finish.
  const craneX = route.minX - 120;
  const craneZ = route.minZ - 170;
  const craneSite: Rect = { minX: craneX - 22, maxX: craneX + 14, minZ: craneZ - 14, maxZ: craneZ + 22 };
  const reserved = [...blockers, craneSite];

  let beaconsLeft = 6;
  let redRoofsLeft = 3;

  const tint = (base: number, spread: number) => {
    const k = base + rand() * spread;
    return new THREE.Color(k, k, k);
  };

  /** Rooftop clutter on a roof rect at height `top`. */
  function addClutter(r: Rect, top: number, allowRed: boolean, detailed: boolean): void {
    const rw = w(r);
    const rd = d(r);
    if (rw < 8 || rd < 8) return;
    // coarse slots so items never overlap
    const cols = Math.max(1, Math.floor((rw - 3) / 5.5));
    const rows = Math.max(1, Math.floor((rd - 3) / 5.5));
    const sx = (rw - 3) / cols;
    const sz = (rd - 3) / rows;
    const used = new Set<number>();
    const pick = (): [number, number] | null => {
      for (let t = 0; t < 6; t++) {
        const i = Math.floor(rand() * cols);
        const j = Math.floor(rand() * rows);
        const key = j * cols + i;
        if (!used.has(key)) {
          used.add(key);
          return [r.minX + 1.5 + (i + 0.5) * sx, r.minZ + 1.5 + (j + 0.5) * sz];
        }
      }
      return null;
    };
    const slot = Math.min(sx, sz);
    const nAc = 1 + Math.floor(rand() * Math.min(detailed ? 4 : 2, cols * rows));
    for (let k = 0; k < nAc; k++) {
      const p = pick();
      if (!p) break;
      const ax = Math.min(slot - 0.8, rr(1.6, 3.4));
      const az = Math.min(slot - 0.8, rr(1.4, 2.6));
      const ah = rr(1.0, 1.9);
      const rot = rand() < 0.5 ? 0 : Math.PI / 2;
      metal.centered(p[0], top + ah / 2, p[1], ax, ah, az, rot);
      // dark fan housing on top (only visible up close)
      if (detailed) dark.centered(p[0], top + ah + 0.08, p[1], Math.min(ax, az) * 0.6, 0.16, Math.min(ax, az) * 0.6, rot);
    }
    if (rand() < 0.35) {
      const p = pick();
      if (p) {
        const radius = Math.min(slot / 2 - 0.4, rr(1.2, 2.0));
        const h = rr(2.4, 3.4);
        tanks.centered(p[0], top + h / 2, p[1], radius * 2, h, radius * 2);
      }
    }
    if (rand() < 0.55) {
      const p = pick();
      if (p) {
        const hx = Math.min(slot - 0.6, 3.6);
        const hz = Math.min(slot - 0.6, 4.4);
        const hh = rr(2.6, 3.2);
        trim.centered(p[0], top + hh / 2, p[1], hx, hh, hz);
        if (allowRed && redRoofsLeft > 0 && rand() < 0.25) {
          // a red door on the stair hut
          redRoofsLeft--;
          red.centered(p[0], top + 1.05, p[1] + hz / 2 + 0.03, 1.0, 2.1, 0.08);
        }
      }
    }
    for (let k = 0, n = detailed ? Math.floor(rand() * 3) : 0; k < n; k++) {
      const p = pick();
      if (!p) break;
      dark.centered(p[0], top + 0.4, p[1], 0.9, 0.8, 0.9);
    }
  }

  /** Thin coping/parapet around a roof (slightly proud of the facade). */
  function addParapet(r: Rect, top: number): void {
    const o = 0.12;
    const t = 0.35;
    const h = 0.9;
    trim.box(r.minX - o, top - 0.05, r.minZ - o, r.maxX + o, top + h, r.minZ - o + t);
    trim.box(r.minX - o, top - 0.05, r.maxZ + o - t, r.maxX + o, top + h, r.maxZ + o);
    trim.box(r.minX - o, top - 0.05, r.minZ - o + t, r.minX - o + t, top + h, r.maxZ + o - t);
    trim.box(r.maxX + o - t, top - 0.05, r.minZ - o + t, r.maxX + o, top + h, r.maxZ + o - t);
  }

  type Kind = 'white' | 'gray' | 'glass';
  const batchOf = (k: Kind) => (k === 'white' ? white : k === 'gray' ? gray : glass);
  const colorOf = (k: Kind) => {
    if (k === 'glass') {
      const v = rr(0.82, 1.0);
      return new THREE.Color(v * rr(0.92, 1.0), v * rr(0.95, 1.0), v);
    }
    return k === 'white' ? tint(0.93, 0.07) : tint(0.88, 0.12);
  };

  /** Ordinary building: one or two volumes, parapet, clutter. */
  function addBuilding(r: Rect, top: number, kind: Kind, dist: number): void {
    const color = colorOf(kind);
    const batch = batchOf(kind);
    let roof = r;
    const roofTop = top;
    const twoTier = top - groundY > 30 && w(r) > 18 && d(r) > 18 && rand() < 0.3;
    if (twoTier) {
      const lowTop = top - rr(6, 14);
      batch.box(r.minX, groundY, r.minZ, r.maxX, lowTop, r.maxZ, color);
      addParapet(r, lowTop);
      const ix = rr(2, w(r) * 0.25);
      const iz = rr(2, d(r) * 0.25);
      roof = { minX: r.minX + ix, maxX: r.maxX - rr(2, w(r) * 0.25), minZ: r.minZ + iz, maxZ: r.maxZ - rr(2, d(r) * 0.25) };
      batch.box(roof.minX, lowTop - 0.1, roof.minZ, roof.maxX, top, roof.maxZ, color);
    } else {
      batch.box(r.minX, groundY, r.minZ, r.maxX, top, r.maxZ, color);
    }
    if (dist < 200 || (dist < 320 && w(roof) * d(roof) > 500)) addParapet(roof, roofTop);
    if (dist < 260) addClutter(roof, roofTop, dist > 90, dist < 120);
  }

  /** Skyline tower: 1–3 stacked setbacks, optional crown / antenna. */
  function addTower(r: Rect, top: number, kind: Kind): void {
    const color = colorOf(kind);
    const batch = batchOf(kind);
    const tiers = top > 140 ? 1 + Math.floor(rand() * 3) : 1 + Math.floor(rand() * 2);
    let cur = r;
    let base = groundY;
    const total = top - groundY;
    // optional white podium under glass towers
    if (kind === 'glass' && rand() < 0.5) {
      const podTop = groundY + rr(10, 22);
      white.box(r.minX, groundY, r.minZ, r.maxX, podTop, r.maxZ, tint(0.93, 0.07));
      const inset = rr(3, 6);
      cur = { minX: r.minX + inset, maxX: r.maxX - inset, minZ: r.minZ + inset, maxZ: r.maxZ - inset };
      base = podTop - 0.1;
    }
    for (let t = 0; t < tiers; t++) {
      const last = t === tiers - 1;
      const tierTop = last ? top : base + (top - base) * rr(0.55, 0.75);
      batch.box(cur.minX, base, cur.minZ, cur.maxX, tierTop, cur.maxZ, color);
      if (!last) {
        const ix = rr(2.5, Math.max(2.6, w(cur) * 0.18));
        const iz = rr(2.5, Math.max(2.6, d(cur) * 0.18));
        cur = { minX: cur.minX + ix, maxX: cur.maxX - ix, minZ: cur.minZ + iz, maxZ: cur.maxZ - iz };
        base = tierTop - 0.1; // embed slightly: no coplanar faces
        if (w(cur) < 8 || d(cur) < 8) break;
      }
    }
    const cx = (cur.minX + cur.maxX) / 2;
    const cz = (cur.minZ + cur.maxZ) / 2;
    // mechanical crown
    if (rand() < 0.6) {
      const cw = w(cur) * rr(0.4, 0.7);
      const cd = d(cur) * rr(0.4, 0.7);
      trim.centered(cx, top + 2.5 - 0.05, cz, cw, 5, cd);
    }
    // slim antenna with a red beacon on a few of the tallest towers
    if (total > 220 && rand() < 0.45) {
      const ah = rr(18, 42);
      metal.centered(cx, top + ah / 2, cz, 0.7, ah, 0.7);
      metal.centered(cx, top + ah * 0.35, cz, 1.6, 0.4, 1.6);
      if (beaconsLeft > 0) {
        beaconsLeft--;
        red.centered(cx, top + ah + 0.6, cz, 1.4, 1.2, 1.4);
      }
    }
  }

  /** Tower probability boost from downtown clusters. */
  function clusterWeight(x: number, z: number): number {
    let best = 0;
    for (const c of CLUSTERS) {
      const dd = Math.hypot(x - (routeCX + c.dx), z - (routeCZ + c.dz));
      best = Math.max(best, c.w * Math.max(0, 1 - dd / c.r));
    }
    return best;
  }

  // --- walk the street grid ----------------------------------------------
  const G = STREET_GRID;
  const half = G.street / 2;
  const reach: Rect = expand(route, CITY_REACH);
  const i0 = Math.floor((reach.minX - G.offsetX) / G.pitchX);
  const i1 = Math.ceil((reach.maxX - G.offsetX) / G.pitchX);
  const j0 = Math.floor((reach.minZ - G.offsetZ) / G.pitchZ);
  const j1 = Math.ceil((reach.maxZ - G.offsetZ) / G.pitchZ);

  for (let i = i0; i < i1; i++) {
    for (let j = j0; j < j1; j++) {
      const block: Rect = {
        minX: G.offsetX + i * G.pitchX + half,
        maxX: G.offsetX + (i + 1) * G.pitchX - half,
        minZ: G.offsetZ + j * G.pitchZ + half,
        maxZ: G.offsetZ + (j + 1) * G.pitchZ - half,
      };
      const bcx = (block.minX + block.maxX) / 2;
      const bcz = (block.minZ + block.maxZ) / 2;
      const routeD = rectDist(block, route);
      if (routeD > CITY_REACH) continue;
      const blockD = distToRoute(block);
      const cw = clusterWeight(bcx, bcz);
      const far = blockD > 230;

      // Far blocks thin out with distance (fog hides the gaps) unless downtown.
      if (far && rand() > 0.6 - routeD / 2200 + cw * 0.45) continue;

      // Tower blocks: one large lot; otherwise split into 1–4 lots with alleys.
      const towerChance = far ? Math.min(0.6, 0.04 + (blockD - 230) / 2600 + cw * 0.6) : 0;
      const isTowerBlock = rand() < towerChance;
      const lots: Rect[] = [];
      if (isTowerBlock) {
        const inset = rr(1, 4);
        lots.push(expand(block, -inset));
      } else {
        const coarse = blockD > 400; // far away: fewer, bigger lots
        const splitX = w(block) > 30 && rand() < (coarse ? 0.4 : 0.75) ? 1 + Math.floor(rand() * (coarse ? 1 : 2)) : 0;
        const splitZ = !coarse && d(block) > 26 && rand() < 0.6 ? 1 : 0;
        const xs = [block.minX];
        for (let s = 1; s <= splitX; s++) xs.push(block.minX + (w(block) * s) / (splitX + 1) + rr(-3, 3));
        xs.push(block.maxX);
        const zs = [block.minZ];
        for (let s = 1; s <= splitZ; s++) zs.push(block.minZ + (d(block) * s) / (splitZ + 1) + rr(-3, 3));
        zs.push(block.maxZ);
        for (let a = 0; a < xs.length - 1; a++) {
          for (let b = 0; b < zs.length - 1; b++) {
            const gap = rand() < 0.5 ? 0 : rr(1, 3.5);
            lots.push({ minX: xs[a] + gap / 2, maxX: xs[a + 1] - gap / 2, minZ: zs[b] + gap / 2, maxZ: zs[b + 1] - gap / 2 });
          }
        }
      }

      for (const raw of lots) {
        const lot = clipLot(raw, reserved, 6);
        if (!lot) continue;
        const dist = distToRoute(lot);
        // occasional empty lot (plaza / low building) breaks the rhythm
        if (!isTowerBlock && rand() < 0.06) {
          if (dist > 40) trim.box(lot.minX, groundY, lot.minZ, lot.maxX, groundY + rr(4, 9), lot.maxZ);
          continue;
        }

        if (isTowerBlock) {
          const top = rr(55, 95) + rand() * rand() * 130 + cw * rr(10, 80);
          const kind: Kind = rand() < 0.55 ? 'glass' : rand() < 0.7 ? 'white' : 'gray';
          addTower(lot, Math.min(top, 265), kind);
          continue;
        }

        let top: number;
        let kind: Kind;
        if (dist < NEAR_DIST) {
          top = rr(-45, LOW_CAP - CLUTTER_MAX - 0.5);
          kind = rand() < 0.68 ? 'white' : 'gray';
        } else if (dist < 80) {
          top = rr(-40, LOW_CAP - CLUTTER_MAX + (dist - NEAR_DIST) * 0.16);
          kind = rand() < 0.68 ? 'white' : 'gray';
        } else if (dist < 230) {
          top = rr(-12, 8 + (dist - 80) * 0.22);
          kind = rand() < 0.62 ? 'white' : rand() < 0.75 ? 'gray' : 'glass';
        } else {
          top = rr(-5, 45);
          kind = rand() < 0.6 ? 'white' : rand() < 0.65 ? 'gray' : 'glass';
        }
        addBuilding(lot, top, kind, dist);
      }
    }
  }

  // --- red tower crane on the reserved site -------------------------------
  {
    const mastTop = 70;
    const mastH = mastTop - groundY;
    const s = 2.2; // mast section width
    const post = 0.28;
    const seg = 6;
    const corners: [number, number][] = [
      [-s / 2, -s / 2],
      [s / 2, -s / 2],
      [s / 2, s / 2],
      [-s / 2, s / 2],
    ];
    for (const [ox, oz] of corners) red.box(craneX + ox - post / 2, groundY, craneZ + oz - post / 2, craneX + ox + post / 2, mastTop, craneZ + oz + post / 2);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const levels = Math.floor(mastH / seg);
    for (let l = 0; l < levels; l++) {
      const y0 = groundY + l * seg;
      for (let c = 0; c < 4; c++) {
        const [x0, z0] = corners[c];
        const [x1, z1] = corners[(c + 1) % 4];
        a.set(craneX + x0, y0, craneZ + z0);
        b.set(craneX + x1, y0 + seg, craneZ + z1);
        red.beam(a, b, 0.14); // diagonal lacing
        b.set(craneX + x1, y0, craneZ + z1);
        red.beam(a, b, 0.14); // horizontal tie
      }
    }
    // slewing unit, cab, jib and counter-jib (jib points over the street, away from the route)
    const jibY = mastTop + 1.2;
    red.centered(craneX, mastTop + 0.6, craneZ, 3.2, 1.2, 3.2);
    white.box(craneX + 1.2, mastTop - 1.4, craneZ - 1.0, craneX + 3.4, mastTop + 0.4, craneZ + 1.0, new THREE.Color(0.95, 0.95, 0.95));
    const jibLen = 58;
    const cjLen = 18;
    const dirX = -1; // jib towards -X
    const jw = 1.6;
    for (const oz of [-jw / 2, jw / 2]) {
      a.set(craneX - dirX * cjLen, jibY, craneZ + oz);
      b.set(craneX + dirX * jibLen, jibY, craneZ + oz);
      red.beam(a, b, 0.22);
    }
    a.set(craneX - dirX * cjLen, jibY + 1.5, craneZ);
    b.set(craneX + dirX * jibLen, jibY + 1.5, craneZ);
    red.beam(a, b, 0.2);
    for (let x = -cjLen; x < jibLen; x += 3) {
      for (const oz of [-jw / 2, jw / 2]) {
        a.set(craneX + dirX * x, jibY, craneZ + oz);
        b.set(craneX + dirX * (x + 3), jibY + 1.5, craneZ);
        red.beam(a, b, 0.1);
      }
    }
    // A-frame peak + pendant ties
    const peak = new THREE.Vector3(craneX, mastTop + 12, craneZ);
    for (const [ox, oz] of corners) {
      a.set(craneX + ox * 0.8, jibY, craneZ + oz * 0.8);
      red.beam(a, peak, 0.22);
    }
    a.set(craneX + dirX * jibLen * 0.7, jibY + 1.5, craneZ);
    red.beam(peak, a, 0.08);
    a.set(craneX - dirX * cjLen, jibY + 1.5, craneZ);
    red.beam(peak, a, 0.08);
    // counterweights
    trim.box(craneX - dirX * (cjLen - 5) - 2.5, jibY - 2.8, craneZ - 1.1, craneX - dirX * (cjLen - 5) + 2.5, jibY - 0.1, craneZ + 1.1);
    // hook line + block
    const hx = craneX + dirX * 34;
    metal.centered(hx, jibY - 15, craneZ, 0.06, 30, 0.06);
    dark.centered(hx, jibY - 30.6, craneZ, 0.8, 1.2, 0.5);
    // half-built core on the site
    trim.box(craneX + 3, groundY, craneZ - 10, craneX + 13, groundY + 38, craneZ + 8);
  }

  // --- meshes ---------------------------------------------------------------
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1);
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xd8231c,
    roughness: 0.55,
    metalness: 0.1,
    emissive: 0x5a0a06,
  });
  redMat.name = 'cityRed';

  const group = new THREE.Group();
  group.name = 'City';
  // InstancedMesh shadow culling uses the bounding sphere of the WHOLE batch, so
  // casting would render the entire city into the shadow map every frame.
  // The playable level casts its own shadows; the city only receives them.
  const shadowed = { cast: false, receive: true };
  const meshes = [
    white.build(boxGeo, mats.wallWhite, 'CityWhite', shadowed),
    gray.build(boxGeo, mats.wallGray, 'CityGray', shadowed),
    glass.build(boxGeo, mats.wallGlass, 'CityGlass', shadowed),
    trim.build(boxGeo, mats.concrete, 'CityTrim', shadowed),
    metal.build(boxGeo, mats.metal, 'CityMetal', shadowed),
    dark.build(boxGeo, mats.darkMetal, 'CityDark', { cast: false, receive: true }),
    tanks.build(cylGeo, mats.metal, 'CityTanks', shadowed),
    red.build(boxGeo, redMat, 'CityRed', { cast: false, receive: false }),
  ].filter((m): m is THREE.InstancedMesh => m !== null);
  for (const m of meshes) group.add(m);

  // Street level, large enough to reach well past the fog.
  const groundGeo = new THREE.PlaneGeometry(1, 1);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, mats.ground);
  ground.name = 'CityGround';
  ground.scale.set(CITY_REACH * 2 + 2600, 1, CITY_REACH * 2 + 2600 + (route.maxZ - route.minZ));
  ground.position.set(routeCX, groundY, routeCZ);
  ground.receiveShadow = false;
  group.add(ground);

  group.updateMatrixWorld(true);
  scene.add(group);

  return {
    dispose(): void {
      scene.remove(group);
      for (const m of meshes) m.dispose();
      boxGeo.dispose();
      cylGeo.dispose();
      groundGeo.dispose();
      redMat.dispose();
    },
  };
}
