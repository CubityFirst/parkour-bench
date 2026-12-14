import * as THREE from 'three';
import { createGroundMaterial, type MaterialKey, type MaterialLibrary } from './Materials';

/** Axis aligned rectangle on the ground plane (world meters). */
export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityOptions {
  /** Areas reserved for the playable level: nothing is generated inside them (ground plane excepted). */
  exclusions: Rect[];
  /** Centre of the city disc. */
  center: { x: number; z: number };
  /** City radius in meters (2000-2600 recommended: the fog fully hides the edge from ~2300 m). */
  radius: number;
  /** Typical (lowest) roof height of the route: near-route buildings stay below it. */
  routeHeight: number;
  /** Deterministic seed. */
  seed: number;
}

/** Counts of the last generate() call (debug / HUD). */
export interface CityStats {
  buildings: number;
  instances: number;
  drawCalls: number;
}

// ---------------------------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------------------------

const FLOOR_HEIGHT = 3.6;
/** Within this distance of the route buildings stay below the route roofs. */
const NEAR_ZONE = 120;
/** Beyond this distance the dense glass skyline starts. */
const FAR_ZONE = 500;
/** Buildings this close to the route go into the shadow casting meshes. */
const SHADOW_ZONE = 150;
/** Roof slabs and parapets are added to visible roofs within this distance. */
const DETAIL_ZONE = 400;
/** Roof clutter (AC units, tanks...) is added to visible roofs within this distance. */
const CLUTTER_ZONE = 650;
/** Crosswalks are painted on intersections within this distance. */
const MARKING_ZONE = 260;
/** Sidewalk plinths are only built within this distance (invisible further out). */
const PLINTH_ZONE = 1200;
/** Minimum clearance between generated content and the exclusion rects. */
const EXCLUSION_MARGIN = 6;
const PLINTH_HEIGHT = 0.2;
const MARKING_HEIGHT = 0.03;
const ROOF_SLAB_HEIGHT = 0.12;

/** Multipliers applied (as instance colour) to the blue glass facade material. */
const GLASS_TINTS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 1, 1],
  [0.8, 0.9, 1.08],
  [0.82, 1.02, 1.0],
  [1.12, 1.1, 1.05],
  [0.68, 0.78, 0.95],
  [0.95, 1.0, 1.08],
];

type Shape = 'box' | 'cylinder';

interface BatchSpec {
  material: MaterialKey;
  shape: Shape;
  castShadow: boolean;
  receiveShadow: boolean;
}

/** One InstancedMesh (= one draw call) per entry. */
const BATCH_SPECS = {
  facadeNear: { material: 'facade', shape: 'box', castShadow: true, receiveShadow: true },
  facadeFar: { material: 'facade', shape: 'box', castShadow: false, receiveShadow: false },
  glassNear: { material: 'facadeGlass', shape: 'box', castShadow: true, receiveShadow: true },
  glassFar: { material: 'facadeGlass', shape: 'box', castShadow: false, receiveShadow: false },
  roofSlab: { material: 'roof', shape: 'box', castShadow: false, receiveShadow: true },
  roofAltSlab: { material: 'roofAlt', shape: 'box', castShadow: false, receiveShadow: true },
  roofConcrete: { material: 'concrete', shape: 'box', castShadow: true, receiveShadow: true },
  roofConcreteFar: { material: 'concrete', shape: 'box', castShadow: false, receiveShadow: false },
  plinth: { material: 'concrete', shape: 'box', castShadow: false, receiveShadow: false },
  markings: { material: 'white', shape: 'box', castShadow: false, receiveShadow: false },
  white: { material: 'white', shape: 'box', castShadow: true, receiveShadow: true },
  whiteFar: { material: 'white', shape: 'box', castShadow: false, receiveShadow: false },
  dark: { material: 'dark', shape: 'box', castShadow: false, receiveShadow: true },
  trim: { material: 'trim', shape: 'box', castShadow: false, receiveShadow: true },
  red: { material: 'red', shape: 'box', castShadow: false, receiveShadow: true },
  orange: { material: 'orange', shape: 'box', castShadow: false, receiveShadow: true },
  cylinder: { material: 'white', shape: 'cylinder', castShadow: true, receiveShadow: true },
  cylinderFar: { material: 'white', shape: 'cylinder', castShadow: false, receiveShadow: false },
} satisfies Record<string, BatchSpec>;

type BatchName = keyof typeof BATCH_SPECS;

/**
 * Shadow casting clutter batches and their non-casting twins. The shadow map only covers +-70 m
 * around the player, so content beyond SHADOW_ZONE goes into the twin and never enters the shadow pass.
 */
const FAR_TWIN: Partial<Record<BatchName, BatchName>> = {
  roofConcrete: 'roofConcreteFar',
  white: 'whiteFar',
  cylinder: 'cylinderFar',
};

/** A building face: the side of a footprint whose outward normal is +-X or +-Z. */
interface Face {
  axis: 'x' | 'z';
  sign: 1 | -1;
}

interface CraneZone {
  x: number;
  z: number;
  /** Buildings within this radius are kept below `maxHeight` (the jib swings over them). */
  radius: number;
  maxHeight: number;
}

interface CranePlan {
  x: number;
  z: number;
  height: number;
  jibLength: number;
  counterLength: number;
  angle: number;
  /** Building under construction next to the mast. */
  site: Rect;
}

interface TowerPlan {
  x: number;
  z: number;
  height: number;
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

/** Small seeded PRNG (mulberry32). */
class Random {
  private state: number;

  constructor(seed: number) {
    this.state = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  int(min: number, maxInclusive: number): number {
    return Math.min(maxInclusive, Math.floor(this.range(min, maxInclusive + 1)));
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  pick<T>(items: ReadonlyArray<T>): T {
    return items[Math.min(items.length - 1, Math.floor(this.next() * items.length))];
  }

  sign(): 1 | -1 {
    return this.next() < 0.5 ? -1 : 1;
  }
}

function rect(minX: number, maxX: number, minZ: number, maxZ: number): Rect {
  return { minX, maxX, minZ, maxZ };
}

function rectWidth(r: Rect): number {
  return r.maxX - r.minX;
}

function rectDepth(r: Rect): number {
  return r.maxZ - r.minZ;
}

function minSide(r: Rect): number {
  return Math.min(rectWidth(r), rectDepth(r));
}

function inset(r: Rect, amount: number): Rect {
  return rect(r.minX + amount, r.maxX - amount, r.minZ + amount, r.maxZ - amount);
}

function rectsOverlap(a: Rect, b: Rect, margin = 0): boolean {
  return a.minX < b.maxX + margin && a.maxX > b.minX - margin && a.minZ < b.maxZ + margin && a.maxZ > b.minZ - margin;
}

function rectRectDistance(a: Rect, b: Rect): number {
  const dx = Math.max(0, b.minX - a.maxX, a.minX - b.maxX);
  const dz = Math.max(0, b.minZ - a.maxZ, a.minZ - b.maxZ);
  return Math.hypot(dx, dz);
}

/** `source` minus `cut` as up to four disjoint rectangles. */
function subtractRect(source: Rect, cut: Rect): Rect[] {
  if (!rectsOverlap(source, cut)) return [source];
  const pieces: Rect[] = [];
  if (cut.minX > source.minX) pieces.push(rect(source.minX, cut.minX, source.minZ, source.maxZ));
  if (cut.maxX < source.maxX) pieces.push(rect(cut.maxX, source.maxX, source.minZ, source.maxZ));
  const middleMinX = Math.max(source.minX, cut.minX);
  const middleMaxX = Math.min(source.maxX, cut.maxX);
  if (cut.minZ > source.minZ) pieces.push(rect(middleMinX, middleMaxX, source.minZ, cut.minZ));
  if (cut.maxZ < source.maxZ) pieces.push(rect(middleMinX, middleMaxX, cut.maxZ, source.maxZ));
  return pieces;
}

function subtractAll(source: Rect, cuts: Rect[]): Rect[] {
  let pieces = [source];
  for (const cut of cuts) {
    const next: Rect[] = [];
    for (const piece of pieces) next.push(...subtractRect(piece, cut));
    pieces = next;
  }
  return pieces;
}

/** Rounds to whole floors plus a parapet band, so window rows end cleanly below the roof. */
function snapHeight(height: number): number {
  return Math.max(2, Math.round(height / FLOOR_HEIGHT)) * FLOOR_HEIGHT + 1.0;
}

/** Records instance transforms/colours for one InstancedMesh and builds it at the end. */
class InstanceBatch {
  private readonly matrices: number[] = [];
  private readonly colors: number[] = [];
  private readonly sortKeys: number[] = [];
  private colored = false;

  constructor(
    readonly name: string,
    private readonly geometry: THREE.BufferGeometry,
    private readonly material: THREE.Material,
    private readonly spec: BatchSpec,
  ) {}

  get count(): number {
    return this.sortKeys.length;
  }

  add(matrix: THREE.Matrix4, color: THREE.Color | null, sortKey: number): void {
    const e = matrix.elements;
    for (let i = 0; i < 16; i++) this.matrices.push(e[i]);
    if (color) {
      this.colored = true;
      this.colors.push(color.r, color.g, color.b);
    } else {
      this.colors.push(1, 1, 1);
    }
    this.sortKeys.push(sortKey);
  }

  /** Creates the InstancedMesh with instances ordered by sort key (near the route first: better early-z). */
  build(): THREE.InstancedMesh | null {
    const count = this.count;
    if (count === 0) return null;
    const order = Array.from({ length: count }, (_, i) => i);
    const keys = this.sortKeys;
    order.sort((a, b) => keys[a] - keys[b]);

    const matrixArray = new Float32Array(count * 16);
    const colorArray = this.colored ? new Float32Array(count * 3) : null;
    for (let slot = 0; slot < count; slot++) {
      const source = order[slot];
      for (let k = 0; k < 16; k++) matrixArray[slot * 16 + k] = this.matrices[source * 16 + k];
      if (colorArray) {
        colorArray[slot * 3] = this.colors[source * 3];
        colorArray[slot * 3 + 1] = this.colors[source * 3 + 1];
        colorArray[slot * 3 + 2] = this.colors[source * 3 + 2];
      }
    }

    const mesh = new THREE.InstancedMesh(this.geometry, this.material, count);
    mesh.name = `City.${this.name}`;
    mesh.instanceMatrix = new THREE.InstancedBufferAttribute(matrixArray, 16);
    if (colorArray) mesh.instanceColor = new THREE.InstancedBufferAttribute(colorArray, 3);
    mesh.castShadow = this.spec.castShadow;
    mesh.receiveShadow = this.spec.receiveShadow;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    // Bounds over all instances keep frustum culling correct.
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    return mesh;
  }
}

// ---------------------------------------------------------------------------------------------
// Generation (one instance per generate() call)
// ---------------------------------------------------------------------------------------------

class CityBuilder {
  buildingCount = 0;

  private readonly rng: Random;
  private readonly exclusions: Rect[];
  /** Exclusions grown by the safety margin plus reserved structure sites. */
  private readonly blockers: Rect[];
  private readonly routeBounds: Rect;
  private readonly nearMaxHeight: number;
  private readonly closeMaxHeight: number;
  private readonly craneZones: CraneZone[] = [];
  private readonly cranes: CranePlan[] = [];
  private readonly towers: TowerPlan[] = [];
  private landmarkCount = 0;

  // Scratch objects (no per-instance allocations).
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly quaternion = new THREE.Quaternion();
  private readonly direction = new THREE.Vector3();
  private readonly color = new THREE.Color();
  private readonly upAxis = new THREE.Vector3(0, 1, 0);

  constructor(
    private readonly options: CityOptions,
    private readonly batches: Record<BatchName, InstanceBatch>,
  ) {
    this.rng = new Random(options.seed);
    this.exclusions = options.exclusions.map((r) => ({ ...r }));
    this.blockers = this.exclusions.map((r) => inset(r, -EXCLUSION_MARGIN));
    this.routeBounds = this.exclusions.length
      ? this.exclusions.reduce(
          (acc, r) => rect(Math.min(acc.minX, r.minX), Math.max(acc.maxX, r.maxX), Math.min(acc.minZ, r.minZ), Math.max(acc.maxZ, r.maxZ)),
          { ...this.exclusions[0] },
        )
      : rect(options.center.x - 1, options.center.x + 1, options.center.z - 1, options.center.z + 1);
    // Near-route roofs stay clearly below the route so the player looks down across them.
    this.nearMaxHeight = Math.max(18, Math.min(50, options.routeHeight - 8));
    this.closeMaxHeight = Math.max(14, options.routeHeight - 16);
  }

  run(): void {
    const { center, radius } = this.options;
    this.planStructures();

    const xSpans = this.makeBlockSpans(center.x - radius, center.x + radius);
    const zSpans = this.makeBlockSpans(center.z - radius, center.z + radius);
    for (const [x0, x1] of xSpans) {
      for (const [z0, z1] of zSpans) {
        const cx = (x0 + x1) / 2;
        const cz = (z0 + z1) / 2;
        if (Math.hypot(cx - center.x, cz - center.z) > radius - 30) continue;
        this.buildBlock(rect(x0, x1, z0, z1));
      }
    }
    this.addCrosswalks(xSpans, zSpans);
    for (const crane of this.cranes) this.addCrane(crane);
    for (const tower of this.towers) this.addRadioTower(tower);
  }

  // --- street grid -------------------------------------------------------------------------

  /** Alternating blocks (40-90 m) and streets (12-20 m) along one axis. */
  private makeBlockSpans(start: number, end: number): Array<[number, number]> {
    const spans: Array<[number, number]> = [];
    let cursor = start + this.rng.range(0, 20);
    while (cursor < end) {
      const size = this.rng.range(40, 90);
      spans.push([cursor, cursor + size]);
      cursor += size + this.rng.range(12, 20);
    }
    return spans;
  }

  private buildBlock(block: Rect): void {
    const rng = this.rng;
    const distance = this.routeDistance(block);

    // Raised sidewalk plinth (cut around the level's buildings).
    if (distance < PLINTH_ZONE) {
      const cuts = this.exclusions.filter((r) => rectsOverlap(r, block));
      for (const piece of subtractAll(block, cuts)) {
        if (minSide(piece) >= 2) this.boxRect('plinth', piece, 0, PLINTH_HEIGHT, null, distance);
      }
    }

    const inner = inset(block, rng.range(3, 5));
    const maxDepth = distance < NEAR_ZONE ? 3 : distance < FAR_ZONE ? 2 : distance < 1000 ? 2 : 1;
    const lots: Rect[] = [];
    this.subdivide(inner, maxDepth, lots);

    // Some empty lots (plazas) keep the skyline readable instead of a solid wall.
    const skipChance = distance > 1500 ? 0.45 : distance > 1000 ? 0.3 : distance > FAR_ZONE ? 0.12 : 0.04;
    const relevantBlockers = this.blockers.filter((r) => rectsOverlap(r, inner));
    for (const lot of lots) {
      if (rng.chance(skipChance)) continue;
      const pieces = relevantBlockers.length ? subtractAll(lot, relevantBlockers) : [lot];
      for (const piece of pieces) {
        if (minSide(piece) >= 10) this.addBuilding(piece);
      }
    }
  }

  /** Recursive split along the longer side; optional alleys between the halves. */
  private subdivide(r: Rect, depth: number, out: Rect[]): void {
    const rng = this.rng;
    const w = rectWidth(r);
    const d = rectDepth(r);
    if (depth <= 0 || Math.max(w, d) < 30 || rng.chance(0.18)) {
      out.push(r);
      return;
    }
    const t = rng.range(0.35, 0.65);
    const gap = rng.chance(0.45) ? rng.range(2, 5) : 0;
    if (w >= d) {
      const split = r.minX + w * t;
      this.subdivide(rect(r.minX, split - gap / 2, r.minZ, r.maxZ), depth - 1, out);
      this.subdivide(rect(split + gap / 2, r.maxX, r.minZ, r.maxZ), depth - 1, out);
    } else {
      const split = r.minZ + d * t;
      this.subdivide(rect(r.minX, r.maxX, r.minZ, split - gap / 2), depth - 1, out);
      this.subdivide(rect(r.minX, r.maxX, split + gap / 2, r.maxZ), depth - 1, out);
    }
  }

  private addCrosswalks(xSpans: Array<[number, number]>, zSpans: Array<[number, number]>): void {
    const { center, radius } = this.options;
    for (let i = 0; i + 1 < xSpans.length; i++) {
      const streetX0 = xSpans[i][1];
      const streetX1 = xSpans[i + 1][0];
      for (let j = 0; j + 1 < zSpans.length; j++) {
        const streetZ0 = zSpans[j][1];
        const streetZ1 = zSpans[j + 1][0];
        const crossing = rect(streetX0, streetX1, streetZ0, streetZ1);
        if (this.routeDistance(crossing) > MARKING_ZONE) continue;
        if (Math.hypot((streetX0 + streetX1) / 2 - center.x, (streetZ0 + streetZ1) / 2 - center.z) > radius - 60) continue;
        // Zebra stripes are long in the traffic direction and repeat across the street.
        for (const side of [-1, 1]) {
          const zA = side < 0 ? streetZ0 - 4.2 : streetZ1 + 1.2;
          this.zebra(streetX0 + 0.8, streetX1 - 0.8, zA, zA + 3, 'x');
          const xA = side < 0 ? streetX0 - 4.2 : streetX1 + 1.2;
          this.zebra(streetZ0 + 0.8, streetZ1 - 0.8, xA, xA + 3, 'z');
        }
      }
    }
  }

  /** Stripes repeating along `across` ('x' = world X) from a0 to a1, each spanning b0..b1 on the other axis. */
  private zebra(a0: number, a1: number, b0: number, b1: number, across: 'x' | 'z'): void {
    const area = across === 'x' ? rect(a0, a1, b0, b1) : rect(b0, b1, a0, a1);
    if (this.blockers.some((r) => rectsOverlap(r, area))) return;
    const pitch = 1.1;
    const count = Math.floor((a1 - a0) / pitch);
    const start = a0 + (a1 - a0 - count * pitch) / 2 + 0.25;
    for (let k = 0; k < count; k++) {
      const s = start + k * pitch;
      if (across === 'x') this.box('markings', s, s + 0.6, 0, MARKING_HEIGHT, b0, b1);
      else this.box('markings', b0, b1, 0, MARKING_HEIGHT, s, s + 0.6);
    }
  }

  // --- buildings -----------------------------------------------------------------------------

  private addBuilding(lot: Rect): void {
    const rng = this.rng;
    const distance = this.routeDistance(lot);

    // Random setbacks from the lot edges (narrow alleys / forecourts).
    let footprint = rect(
      lot.minX + (rng.chance(0.5) ? rng.range(0, 1.5) : 0),
      lot.maxX - (rng.chance(0.5) ? rng.range(0, 1.5) : 0),
      lot.minZ + (rng.chance(0.5) ? rng.range(0, 1.5) : 0),
      lot.maxZ - (rng.chance(0.5) ? rng.range(0, 1.5) : 0),
    );
    if (minSide(footprint) < 8) return;

    let height: number;
    let glass: boolean;
    let tiers = 1;
    let landmark = false;
    if (distance < NEAR_ZONE) {
      if (distance > 35 && rng.chance(0.05)) {
        // Framing tower beside the route.
        height = rng.range(70, 140);
        glass = rng.chance(0.7);
        tiers = rng.chance(0.3) ? 2 : 1;
      } else {
        const maxHeight = distance < 25 ? this.closeMaxHeight : this.nearMaxHeight;
        height = THREE.MathUtils.lerp(Math.min(16, maxHeight - 2), maxHeight, Math.pow(rng.next(), 0.85));
        glass = rng.chance(0.15);
      }
    } else if (distance < FAR_ZONE) {
      height = 30 + 90 * Math.pow(rng.next(), 1.8);
      glass = rng.chance(0.12 + 0.55 * ((height - 30) / 90));
      tiers = height > 70 && rng.chance(0.4) ? 2 : 1;
    } else {
      height = 80 + 220 * Math.pow(rng.next(), 1.4);
      glass = rng.chance(0.78);
      tiers = height > 150 && rng.chance(0.35) ? 2 : 1;
      if (distance < 1500 && minSide(footprint) >= 26 && this.landmarkCount < 9 && rng.chance(0.035)) {
        landmark = true;
        this.landmarkCount++;
        height = rng.range(240, 330);
        glass = rng.chance(0.75);
      }
    }

    // Slender towers: cap the footprint of tall buildings.
    const maxSideLength = landmark ? rng.range(44, 56) : distance >= FAR_ZONE ? rng.range(28, 50) : height > 80 ? 46 : Infinity;
    footprint = this.limitFootprint(footprint, maxSideLength);
    height = snapHeight(this.clampForCranes(footprint, height));

    const near = distance < SHADOW_ZONE;
    const batch: BatchName = glass ? (near ? 'glassNear' : 'glassFar') : near ? 'facadeNear' : 'facadeFar';
    const tint = this.buildingColor(glass);
    this.buildingCount++;

    // Stacked tiers (setbacks); landmarks get three tiers plus a spire.
    let top = footprint;
    if (landmark) {
      const levels = [0, snapHeight(height * 0.5), snapHeight(height * 0.78), height];
      for (let i = 0; i < 3; i++) {
        this.boxRect(batch, top, levels[i], levels[i + 1], tint, distance);
        if (i < 2) top = this.setback(top, rng.range(0.12, 0.2));
      }
      const spireHeight = rng.range(30, 65);
      this.cylinder((top.minX + top.maxX) / 2, height, (top.minZ + top.maxZ) / 2, rng.range(0.9, 1.6), spireHeight, this.color.setRGB(0.62, 0.64, 0.68), distance);
      // Crown ring under the spire.
      this.boxRect('trim', this.setback(top, 0.3), height, height + 4, null, distance);
    } else if (tiers === 2) {
      const lowerHeight = snapHeight(height * rng.range(0.55, 0.75));
      this.boxRect(batch, footprint, 0, lowerHeight, tint, distance);
      top = this.setback(footprint, rng.range(0.15, 0.25));
      this.boxRect(batch, top, lowerHeight, height, tint, distance);
    } else {
      this.boxRect(batch, footprint, 0, height, tint, distance);
    }

    const face = this.faceTowardRoute(footprint);
    const roofVisible = height < this.options.routeHeight + 12 && distance < CLUTTER_ZONE;
    if (roofVisible) {
      this.decorateRoof(top, height, distance, !glass && distance < DETAIL_ZONE, face);
    } else if (height > 100 && rng.chance(0.3)) {
      // Antenna mast on a tall tower.
      const cx = (top.minX + top.maxX) / 2 + rng.range(-3, 3);
      const cz = (top.minZ + top.maxZ) / 2 + rng.range(-3, 3);
      this.box('trim', cx - 0.4, cx + 0.4, height, height + rng.range(12, 30), cz - 0.4, cz + 0.4, null, distance);
    }

    // Sparse orange accents (cladding band near the top, facade billboards).
    if (!glass && distance < FAR_ZONE && height > 20) {
      if (rng.chance(0.06)) this.boxRect('orange', inset(top, -0.2), height - 3.2, height - 0.8, null, distance);
      if (rng.chance(0.06)) this.facadeBillboard(footprint, face, tiers === 2 ? Math.min(height, snapHeight(height * 0.55)) : height, distance);
    }
  }

  private buildingColor(glass: boolean): THREE.Color {
    const rng = this.rng;
    if (glass) {
      const tint = rng.pick(GLASS_TINTS);
      const brightness = rng.range(0.9, 1.06);
      return this.color.setRGB(tint[0] * brightness, tint[1] * brightness, tint[2] * brightness);
    }
    const tone = rng.chance(0.14) ? rng.range(0.74, 0.84) : rng.range(0.93, 1.0);
    const warmth = rng.range(-0.025, 0.03);
    return this.color.setRGB(tone * (1 + warmth), tone, tone * (1 - warmth));
  }

  /** Shrinks a footprint to at most `maxSide` per axis at a random position inside it. */
  private limitFootprint(r: Rect, maxSide: number): Rect {
    const result = { ...r };
    const w = rectWidth(r);
    const d = rectDepth(r);
    if (w > maxSide) {
      result.minX = r.minX + this.rng.range(0, w - maxSide);
      result.maxX = result.minX + maxSide;
    }
    if (d > maxSide) {
      result.minZ = r.minZ + this.rng.range(0, d - maxSide);
      result.maxZ = result.minZ + maxSide;
    }
    return result;
  }

  /** Upper tier footprint: shrinks each side by `fraction` of the size (keeps at least 8 m). */
  private setback(r: Rect, fraction: number): Rect {
    const dx = Math.min(rectWidth(r) * fraction, Math.max(0, (rectWidth(r) - 8) / 2));
    const dz = Math.min(rectDepth(r) * fraction, Math.max(0, (rectDepth(r) - 8) / 2));
    return rect(r.minX + dx, r.maxX - dx, r.minZ + dz, r.maxZ - dz);
  }

  private clampForCranes(r: Rect, height: number): number {
    let result = height;
    for (const zone of this.craneZones) {
      const closestX = THREE.MathUtils.clamp(zone.x, r.minX, r.maxX);
      const closestZ = THREE.MathUtils.clamp(zone.z, r.minZ, r.maxZ);
      if (Math.hypot(closestX - zone.x, closestZ - zone.z) < zone.radius) result = Math.min(result, zone.maxHeight);
    }
    return result;
  }

  // --- roofs ---------------------------------------------------------------------------------

  private decorateRoof(roof: Rect, topY: number, distance: number, detailed: boolean, face: Face): void {
    const rng = this.rng;
    let baseY = topY;
    if (detailed) {
      const thickness = 0.35;
      const parapetHeight = rng.range(0.9, 1.25);
      this.boxRect(rng.chance(0.25) ? 'roofAltSlab' : 'roofSlab', inset(roof, thickness), topY, topY + ROOF_SLAB_HEIGHT, null, distance);
      const { minX, maxX, minZ, maxZ } = roof;
      const y1 = topY + parapetHeight;
      this.box('roofConcrete', minX, maxX, topY, y1, minZ, minZ + thickness, null, distance);
      this.box('roofConcrete', minX, maxX, topY, y1, maxZ - thickness, maxZ, null, distance);
      this.box('roofConcrete', minX, minX + thickness, topY, y1, minZ + thickness, maxZ - thickness, null, distance);
      this.box('roofConcrete', maxX - thickness, maxX, topY, y1, minZ + thickness, maxZ - thickness, null, distance);
      baseY = topY + ROOF_SLAB_HEIGHT;
    }

    const usable = inset(roof, detailed ? 1.2 : 0.8);
    if (minSide(usable) < 4) return;
    const placed: Rect[] = [];
    const area = rectWidth(usable) * rectDepth(usable);

    // Edge features facing the route.
    if (rng.chance(0.09)) this.roofFlags(usable, baseY, face, placed, distance);
    else if (distance < FAR_ZONE && rng.chance(0.06)) this.roofBillboard(usable, baseY, face, placed, distance);

    if (detailed && area > 90) this.stairHousing(usable, baseY, placed, distance);
    if (area > 380 && rng.chance(0.35)) this.mechanicalRoom(usable, baseY, placed, distance);

    const acCount = THREE.MathUtils.clamp(Math.round((area / (detailed ? 90 : 150)) * rng.range(0.5, 1.2)), 1, 10);
    for (let i = 0; i < acCount; i++) this.acUnit(usable, baseY, placed, distance);

    if (rng.chance(detailed ? 0.3 : 0.2)) this.waterTank(usable, baseY, placed, distance);
    if (rng.chance(0.25)) this.antenna(usable, baseY, placed, distance);
    if (detailed) {
      const vents = rng.int(0, 4);
      for (let i = 0; i < vents; i++) {
        const spot = this.tryPlace(usable, 0.6, 0.6, placed, 0.3);
        if (!spot) break;
        const radius = rng.range(0.14, 0.26);
        this.cylinder((spot.minX + spot.maxX) / 2, baseY, (spot.minZ + spot.maxZ) / 2, radius, rng.range(0.7, 1.6), this.color.setRGB(0.72, 0.74, 0.77), distance);
      }
    }
  }

  /** Finds a free w x d spot on the roof (random tries), records and returns it. */
  private tryPlace(area: Rect, w: number, d: number, placed: Rect[], spacing = 0.8): Rect | null {
    if (rectWidth(area) < w || rectDepth(area) < d) return null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = this.rng.range(area.minX, area.maxX - w);
      const z = this.rng.range(area.minZ, area.maxZ - d);
      const candidate = rect(x, x + w, z, z + d);
      if (!placed.some((p) => rectsOverlap(p, candidate, spacing))) {
        placed.push(candidate);
        return candidate;
      }
    }
    return null;
  }

  private acUnit(area: Rect, baseY: number, placed: Rect[], key: number): void {
    const rng = this.rng;
    let w = rng.range(1.2, 2.6);
    let d = rng.range(1.0, 1.6);
    if (rng.chance(0.5)) [w, d] = [d, w];
    const spot = this.tryPlace(area, w, d, placed);
    if (!spot) return;
    const h = rng.range(0.9, 1.8);
    this.boxRect('white', spot, baseY, baseY + h, null, key);
    // Fan grille on top.
    this.boxRect('dark', inset(spot, 0.16), baseY + h, baseY + h + 0.05, null, key);
  }

  private waterTank(area: Rect, baseY: number, placed: Rect[], key: number): void {
    const rng = this.rng;
    const radius = rng.range(1.0, 1.8);
    const spot = this.tryPlace(area, radius * 2 + 0.4, radius * 2 + 0.4, placed);
    if (!spot) return;
    const cx = (spot.minX + spot.maxX) / 2;
    const cz = (spot.minZ + spot.maxZ) / 2;
    this.boxRect('roofConcrete', spot, baseY, baseY + 0.5, null, key);
    const shade = rng.range(0.82, 1.0);
    this.cylinder(cx, baseY + 0.5, cz, radius, rng.range(2.5, 4.2), this.color.setRGB(shade, shade, shade * 1.01), key);
  }

  private stairHousing(area: Rect, baseY: number, placed: Rect[], key: number): void {
    const rng = this.rng;
    const w = rng.range(2.8, 3.6);
    const d = rng.range(2.5, 3.4);
    const spot = this.tryPlace(area, w, d, placed);
    if (!spot) return;
    const h = rng.range(2.7, 3.2);
    this.boxRect('roofConcrete', spot, baseY, baseY + h, null, key);
    // Overhanging lid and a dark door on a random side.
    this.boxRect('trim', inset(spot, -0.15), baseY + h, baseY + h + 0.15, null, key);
    const doorFace: Face = rng.chance(0.5) ? { axis: 'x', sign: rng.sign() } : { axis: 'z', sign: rng.sign() };
    const centre = doorFace.axis === 'x' ? (spot.minZ + spot.maxZ) / 2 : (spot.minX + spot.maxX) / 2;
    this.faceBox('dark', spot, doorFace, -0.02, 0.12, centre - 0.5, centre + 0.5, baseY, baseY + 2.1, key);
  }

  private mechanicalRoom(area: Rect, baseY: number, placed: Rect[], key: number): void {
    const rng = this.rng;
    const w = Math.min(rectWidth(area) * rng.range(0.3, 0.45), 16);
    const d = Math.min(rectDepth(area) * rng.range(0.3, 0.45), 16);
    const spot = this.tryPlace(area, w, d, placed, 1.2);
    if (!spot) return;
    const h = rng.range(3, 4.5);
    this.boxRect('roofConcrete', spot, baseY, baseY + h, null, key);
    // Louvre band along one side.
    const face: Face = rectWidth(spot) > rectDepth(spot) ? { axis: 'z', sign: rng.sign() } : { axis: 'x', sign: rng.sign() };
    const along0 = face.axis === 'x' ? spot.minZ + 0.5 : spot.minX + 0.5;
    const along1 = face.axis === 'x' ? spot.maxZ - 0.5 : spot.maxX - 0.5;
    this.faceBox('dark', spot, face, -0.02, 0.12, along0, along1, baseY + h * 0.45, baseY + h - 0.4, key);
  }

  private antenna(area: Rect, baseY: number, placed: Rect[], key: number): void {
    const rng = this.rng;
    const spot = this.tryPlace(area, 0.6, 0.6, placed, 0.4);
    if (!spot) return;
    const cx = (spot.minX + spot.maxX) / 2;
    const cz = (spot.minZ + spot.maxZ) / 2;
    const h = rng.range(3, 10);
    this.box('trim', cx - 0.07, cx + 0.07, baseY, baseY + h, cz - 0.07, cz + 0.07, null, key);
    const bars = rng.int(0, 2);
    for (let i = 0; i < bars; i++) {
      const y = baseY + h * (0.6 + 0.3 * i);
      if (rng.chance(0.5)) this.box('trim', cx - 0.8, cx + 0.8, y, y + 0.08, cz - 0.04, cz + 0.04, null, key);
      else this.box('trim', cx - 0.04, cx + 0.04, y, y + 0.08, cz - 0.8, cz + 0.8, null, key);
    }
  }

  /** Row of 2-4 flags (red or orange) along the roof edge that faces the route. */
  private roofFlags(area: Rect, baseY: number, face: Face, placed: Rect[], key: number): void {
    const rng = this.rng;
    const edgeLength = face.axis === 'x' ? rectDepth(area) : rectWidth(area);
    const count = Math.min(rng.int(2, 4), Math.floor(edgeLength / 3));
    if (count < 1) return;
    const batch: BatchName = rng.chance(0.5) ? 'red' : 'orange';
    const spacing = 3;
    const alongCentre = face.axis === 'x' ? (area.minZ + area.maxZ) / 2 : (area.minX + area.maxX) / 2;
    const first = alongCentre - ((count - 1) * spacing) / 2;
    const poleHeight = rng.range(4, 5.5);
    // Pole line 0.3 m inside the usable edge.
    const edge = face.axis === 'x' ? (face.sign > 0 ? area.maxX : area.minX) : face.sign > 0 ? area.maxZ : area.minZ;
    const across = edge - face.sign * 0.3;
    for (let i = 0; i < count; i++) {
      const along = first + i * spacing;
      const flagWidth = 1.5;
      const y1 = baseY + poleHeight;
      if (face.axis === 'x') {
        this.box('trim', across - 0.05, across + 0.05, baseY, y1, along - 0.05, along + 0.05, null, key);
        this.box(batch, across - 0.03, across + 0.03, y1 - 1.05, y1 - 0.05, along + 0.05, along + 0.05 + flagWidth, null, key);
      } else {
        this.box('trim', along - 0.05, along + 0.05, baseY, y1, across - 0.05, across + 0.05, null, key);
        this.box(batch, along + 0.05, along + 0.05 + flagWidth, y1 - 1.05, y1 - 0.05, across - 0.03, across + 0.03, null, key);
      }
    }
    placed.push(this.edgeStrip(area, face, 1.0));
  }

  /** Blank orange billboard on legs along the roof edge facing the route. */
  private roofBillboard(area: Rect, baseY: number, face: Face, placed: Rect[], key: number): void {
    const rng = this.rng;
    const edgeLength = face.axis === 'x' ? rectDepth(area) : rectWidth(area);
    if (edgeLength < 9) return;
    const width = Math.min(edgeLength * 0.75, rng.range(8, 13));
    const height = width * rng.range(0.35, 0.45);
    const alongCentre = face.axis === 'x' ? (area.minZ + area.maxZ) / 2 : (area.minX + area.maxX) / 2;
    const along0 = alongCentre - width / 2;
    const along1 = alongCentre + width / 2;
    const bottom = baseY + 1.8;
    // Panel 0.6-0.95 m inside the usable edge, legs behind it.
    this.faceBox('orange', area, face, -0.95, -0.6, along0, along1, bottom, bottom + height, key);
    this.faceBox('white', area, face, -0.6, -0.48, along0 + 0.3, along1 - 0.3, bottom + height * 0.18, bottom + height * 0.3, key);
    const legs = width > 10 ? 3 : 2;
    for (let i = 0; i < legs; i++) {
      const along = along0 + 0.8 + ((width - 1.6) * i) / (legs - 1);
      this.faceBox('trim', area, face, -1.35, -0.95, along - 0.15, along + 0.15, baseY, bottom + height * 0.85, key);
    }
    placed.push(this.edgeStrip(area, face, 2.0));
  }

  /** Blank orange panel mounted on the facade that faces the route. */
  private facadeBillboard(footprint: Rect, face: Face, buildingTop: number, key: number): void {
    const rng = this.rng;
    const faceLength = face.axis === 'x' ? rectDepth(footprint) : rectWidth(footprint);
    const width = Math.min(faceLength * 0.7, rng.range(9, 15));
    if (width < 6) return;
    const height = width * rng.range(0.38, 0.5);
    const top = buildingTop - rng.range(2, 6);
    const bottom = top - height;
    if (bottom < 8) return;
    const faceCentre = face.axis === 'x' ? (footprint.minZ + footprint.maxZ) / 2 : (footprint.minX + footprint.maxX) / 2;
    const centre = faceCentre + rng.range(-0.15, 0.15) * (faceLength - width);
    this.faceBox('trim', footprint, face, 0.0, 0.25, centre - width / 2 - 0.25, centre + width / 2 + 0.25, bottom - 0.25, top + 0.25, key);
    this.faceBox('orange', footprint, face, 0.25, 0.55, centre - width / 2, centre + width / 2, bottom, top, key);
    this.faceBox('white', footprint, face, 0.55, 0.67, centre - width / 2 + 0.4, centre + width / 2 - 0.4, bottom + height * 0.2, bottom + height * 0.32, key);
  }

  /** Strip of the roof along a face (reserved so clutter does not overlap edge features). */
  private edgeStrip(area: Rect, face: Face, depth: number): Rect {
    if (face.axis === 'x') {
      return face.sign > 0 ? rect(area.maxX - depth, area.maxX, area.minZ, area.maxZ) : rect(area.minX, area.minX + depth, area.minZ, area.maxZ);
    }
    return face.sign > 0 ? rect(area.minX, area.maxX, area.maxZ - depth, area.maxZ) : rect(area.minX, area.maxX, area.minZ, area.minZ + depth);
  }

  // --- structures (cranes, radio tower) ------------------------------------------------------

  private planStructures(): void {
    const rng = this.rng;
    const r = this.routeBounds;
    const midX = (r.minX + r.maxX) / 2;
    const midZ = (r.minZ + r.maxZ) / 2;

    // Crane beside the route, roughly half way along it.
    const side = rng.sign();
    this.planCrane(side > 0 ? r.maxX + rng.range(180, 300) : r.minX - rng.range(180, 300), THREE.MathUtils.lerp(r.minZ, r.maxZ, rng.range(0.25, 0.6)), side, 0, midX, midZ);
    // Crane ahead of the route end (the player mostly looks toward -Z).
    this.planCrane(midX + rng.range(-260, 260), r.minZ - rng.range(260, 420), 0, -1, midX, midZ);
    // Radio tower far ahead.
    const towerSpot = this.findStructureSpot(midX + rng.range(-380, 380), r.minZ - rng.range(620, 820), 14, 0, -1);
    if (towerSpot) {
      const height = rng.range(200, 245);
      this.towers.push({ x: towerSpot.x, z: towerSpot.z, height });
      this.blockers.push(rect(towerSpot.x - 16, towerSpot.x + 16, towerSpot.z - 16, towerSpot.z + 16));
    }
  }

  private planCrane(x: number, z: number, pushX: number, pushZ: number, routeX: number, routeZ: number): void {
    const rng = this.rng;
    const jibLength = rng.range(48, 60);
    const spot = this.findStructureSpot(x, z, jibLength + 8, pushX, pushZ);
    if (!spot) return;
    const height = rng.range(95, 125);
    // Jib points roughly away from the route so it never reaches over it.
    const angle = Math.atan2(spot.z - routeZ, spot.x - routeX) + rng.range(-0.7, 0.7);
    const siteSide = rng.sign();
    const siteCentreX = spot.x + siteSide * 17;
    const site = rect(siteCentreX - 12, siteCentreX + 12, spot.z - 12, spot.z + 12);
    this.cranes.push({ x: spot.x, z: spot.z, height, jibLength, counterLength: rng.range(15, 20), angle, site });
    this.craneZones.push({ x: spot.x, z: spot.z, radius: jibLength + 10, maxHeight: height - 12 });
    // Keep regular buildings off the mast and the construction site.
    this.blockers.push(rect(Math.min(spot.x - 5, site.minX) - 4, Math.max(spot.x + 5, site.maxX) + 4, site.minZ - 4, site.maxZ + 4));
  }

  /** Moves a candidate position in steps along the push direction until its square footprint is free. */
  private findStructureSpot(x: number, z: number, halfSize: number, pushX: number, pushZ: number): { x: number; z: number } | null {
    const { center, radius } = this.options;
    let px = x;
    let pz = z;
    const stepX = pushX === 0 && pushZ === 0 ? 1 : pushX;
    for (let attempt = 0; attempt < 30; attempt++) {
      const footprint = rect(px - halfSize, px + halfSize, pz - halfSize, pz + halfSize);
      const inside = Math.hypot(px - center.x, pz - center.z) < radius - halfSize - 40;
      if (inside && !this.blockers.some((b) => rectsOverlap(b, footprint))) return { x: px, z: pz };
      if (!inside) return null;
      px += stepX * 25;
      pz += pushZ * 25;
    }
    return null;
  }

  private addCrane(crane: CranePlan): void {
    const rng = this.rng;
    const { x, z, height } = crane;
    const key = this.routeDistance(rect(x - 1, x + 1, z - 1, z + 1));

    // Footing and lattice mast.
    this.box('plinth', x - 4, x + 4, 0, 1.2, z - 4, z + 4, null, key);
    this.latticeColumn(x, z, 1.2, height, 4.2, 0.6, 0.35, 4.2, key);

    // Slewing platform, cab and tower head (apex).
    const deckY = height + 1.2;
    this.box('red', x - 2.6, x + 2.6, deckY, deckY + 1.4, z - 2.6, z + 2.6, null, key);
    const ux = Math.cos(crane.angle);
    const uz = Math.sin(crane.angle);
    const px = -uz;
    const pz = ux;
    const cabX = x + px * 3.4 + ux * 1.5;
    const cabZ = z + pz * 3.4 + uz * 1.5;
    this.box('white', cabX - 1.4, cabX + 1.4, deckY - 0.6, deckY + 2.2, cabZ - 1.4, cabZ + 1.4, null, key);
    const chordY = deckY + 1.4;
    const apexY = chordY + 12;
    for (const [cx, cz] of [[-2.3, -2.3], [2.3, -2.3], [2.3, 2.3], [-2.3, 2.3]]) {
      this.beam('red', x + cx, chordY, z + cz, x, apexY, z, 0.45, key);
    }

    // Jib: triangular lattice (two bottom chords, one top chord) along the jib direction.
    const L = crane.jibLength;
    const halfWidth = 1.5;
    const topY = chordY + 2.6;
    const bottomLeft = (s: number): [number, number, number] => [x + ux * s + px * halfWidth, chordY, z + uz * s + pz * halfWidth];
    const bottomRight = (s: number): [number, number, number] => [x + ux * s - px * halfWidth, chordY, z + uz * s - pz * halfWidth];
    const topChord = (s: number): [number, number, number] => [x + ux * s, topY, z + uz * s];
    this.beamPoints('red', bottomLeft(0), bottomLeft(L), 0.4, key);
    this.beamPoints('red', bottomRight(0), bottomRight(L), 0.4, key);
    this.beamPoints('red', topChord(0), topChord(L - 2), 0.4, key);
    const segment = 3.5;
    for (let s = 0; s + segment <= L + 0.01; s += segment) {
      const mid = Math.min(s + segment / 2, L - 2);
      this.beamPoints('red', bottomLeft(s), topChord(mid), 0.25, key);
      this.beamPoints('red', topChord(mid), bottomLeft(s + segment), 0.25, key);
      this.beamPoints('red', bottomRight(s), topChord(mid), 0.25, key);
      this.beamPoints('red', topChord(mid), bottomRight(s + segment), 0.25, key);
      this.beamPoints('red', bottomLeft(s + segment), bottomRight(s + segment), 0.25, key);
    }

    // Counter-jib with concrete counterweights.
    const C = crane.counterLength;
    this.beamPoints('red', bottomLeft(0), bottomLeft(-C), 0.45, key);
    this.beamPoints('red', bottomRight(0), bottomRight(-C), 0.45, key);
    for (let s = 0; s >= -C; s -= segment) this.beamPoints('red', bottomLeft(s), bottomRight(s), 0.3, key);
    const weightX = x - ux * (C - 2.5);
    const weightZ = z - uz * (C - 2.5);
    this.box('plinth', weightX - 2.2, weightX + 2.2, chordY - 3, chordY, weightZ - 2.2, weightZ + 2.2, null, key);

    // Pendant ties from the apex.
    this.beamPoints('red', [x, apexY, z], topChord(L * 0.68), 0.2, key);
    this.beamPoints('red', [x, apexY, z], bottomLeft(-C + 0.5), 0.2, key);
    this.beamPoints('red', [x, apexY, z], bottomRight(-C + 0.5), 0.2, key);

    // Trolley, cable and hook block.
    const trolley = L * rng.range(0.4, 0.75);
    const tx = x + ux * trolley;
    const tz = z + uz * trolley;
    const hookY = Math.max(20, height - rng.range(20, 50));
    this.box('dark', tx - 1, tx + 1, chordY - 0.8, chordY, tz - 1, tz + 1, null, key);
    this.box('dark', tx - 0.06, tx + 0.06, hookY, chordY - 0.8, tz - 0.06, tz + 0.06, null, key);
    this.box('dark', tx - 0.6, tx + 0.6, hookY - 1.6, hookY, tz - 0.4, tz + 0.4, null, key);

    this.constructionSite(crane.site, height, key);
  }

  /** Building under construction: core, columns, open floor slabs, partial glass cladding. */
  private constructionSite(site: Rect, craneHeight: number, key: number): void {
    const rng = this.rng;
    const floors = Math.min(rng.int(7, 14), Math.floor((craneHeight - 20) / FLOOR_HEIGHT));
    const top = floors * FLOOR_HEIGHT;
    const cx = (site.minX + site.maxX) / 2;
    const cz = (site.minZ + site.maxZ) / 2;
    this.box('plinth', cx - 4, cx + 4, 0, top + 4, cz - 4, cz + 4, null, key);
    for (let f = 1; f <= floors; f++) {
      const y = f * FLOOR_HEIGHT;
      this.boxRect('plinth', site, y - 0.35, y, null, key);
    }
    for (const fx of [0.1, 0.5, 0.9]) {
      for (const fz of [0.1, 0.5, 0.9]) {
        const colX = THREE.MathUtils.lerp(site.minX, site.maxX, fx);
        const colZ = THREE.MathUtils.lerp(site.minZ, site.maxZ, fz);
        this.box('plinth', colX - 0.4, colX + 0.4, 0, top, colZ - 0.4, colZ + 0.4, null, key);
      }
    }
    const cladFloors = Math.floor(floors * rng.range(0.3, 0.55));
    if (cladFloors > 0) this.boxRect('glassFar', inset(site, 0.2), 0, cladFloors * FLOOR_HEIGHT, this.color.setRGB(0.95, 1, 1.05), key);
  }

  /** Tapered red lattice radio tower with an antenna mast. */
  private addRadioTower(tower: TowerPlan): void {
    const { x, z, height } = tower;
    const key = this.routeDistance(rect(x - 1, x + 1, z - 1, z + 1));
    const latticeHeight = height * 0.88;
    const segments = 22;
    const baseHalf = 9;
    const topHalf = 1.6;
    const halfAt = (i: number): number => THREE.MathUtils.lerp(baseHalf, topHalf, i / segments);
    const corner = (i: number, k: number): [number, number, number] => {
      const h = halfAt(i);
      const sx = k === 0 || k === 3 ? -1 : 1;
      const sz = k < 2 ? -1 : 1;
      return [x + sx * h, (latticeHeight * i) / segments, z + sz * h];
    };
    for (let k = 0; k < 4; k++) {
      const [fx, , fz] = corner(0, k);
      this.box('plinth', fx - 1.5, fx + 1.5, 0, 1, fz - 1.5, fz + 1.5, null, key);
    }
    for (let i = 0; i < segments; i++) {
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4;
        this.beamPoints('red', corner(i, k), corner(i + 1, k), 1.2, key);
        this.beamPoints('red', corner(i + 1, k), corner(i + 1, next), 0.6, key);
        // X bracing on every face.
        this.beamPoints('red', corner(i, k), corner(i + 1, next), 0.5, key);
        this.beamPoints('red', corner(i, next), corner(i + 1, k), 0.5, key);
      }
      // Service platforms at one and two thirds of the height.
      if (i === Math.round(segments / 3) || i === Math.round((2 * segments) / 3)) {
        const h = halfAt(i) + 1.2;
        const y = (latticeHeight * i) / segments;
        this.box('white', x - h, x + h, y - 0.5, y, z - h, z + h, null, key);
      }
    }
    // Antenna mast and beacon.
    this.box('red', x - 0.7, x + 0.7, latticeHeight, height + 18, z - 0.7, z + 0.7, null, key);
    this.box('white', x - 1.2, x + 1.2, height + 18, height + 20, z - 1.2, z + 1.2, null, key);
  }

  /** Square lattice column: four legs, horizontal ties and alternating diagonals on every face. */
  private latticeColumn(x: number, z: number, y0: number, height: number, width: number, legThickness: number, braceThickness: number, segmentHeight: number, key: number): void {
    const half = width / 2;
    const corners: Array<[number, number]> = [
      [-half, -half],
      [half, -half],
      [half, half],
      [-half, half],
    ];
    for (const [cx, cz] of corners) this.box('red', x + cx - legThickness / 2, x + cx + legThickness / 2, y0, y0 + height, z + cz - legThickness / 2, z + cz + legThickness / 2, null, key);
    const segments = Math.max(1, Math.round(height / segmentHeight));
    const step = height / segments;
    for (let i = 0; i < segments; i++) {
      const ya = y0 + i * step;
      const yb = ya + step;
      for (let k = 0; k < 4; k++) {
        const [ax, az] = corners[k];
        const [bx, bz] = corners[(k + 1) % 4];
        this.beam('red', x + ax, yb, z + az, x + bx, yb, z + bz, braceThickness, key);
        if ((i + k) % 2 === 0) this.beam('red', x + ax, ya, z + az, x + bx, yb, z + bz, braceThickness, key);
        else this.beam('red', x + bx, ya, z + bz, x + ax, yb, z + az, braceThickness, key);
      }
    }
  }

  // --- route relation ------------------------------------------------------------------------

  /** Distance from a rectangle to the nearest exclusion rect (or to the city centre without exclusions). */
  private routeDistance(r: Rect): number {
    if (this.exclusions.length === 0) {
      const c = this.options.center;
      return rectRectDistance(r, rect(c.x, c.x, c.z, c.z));
    }
    let best = Infinity;
    for (const exclusion of this.exclusions) best = Math.min(best, rectRectDistance(r, exclusion));
    return best;
  }

  /** The footprint side whose outward normal points most directly at the nearest route rect. */
  private faceTowardRoute(r: Rect): Face {
    const cx = (r.minX + r.maxX) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    let targetX = this.options.center.x;
    let targetZ = this.options.center.z;
    let best = Infinity;
    for (const exclusion of this.exclusions) {
      const px = THREE.MathUtils.clamp(cx, exclusion.minX, exclusion.maxX);
      const pz = THREE.MathUtils.clamp(cz, exclusion.minZ, exclusion.maxZ);
      const distance = Math.hypot(px - cx, pz - cz);
      if (distance < best) {
        best = distance;
        targetX = px;
        targetZ = pz;
      }
    }
    const dx = targetX - cx;
    const dz = targetZ - cz;
    if (Math.abs(dx) >= Math.abs(dz)) return { axis: 'x', sign: dx >= 0 ? 1 : -1 };
    return { axis: 'z', sign: dz >= 0 ? 1 : -1 };
  }

  // --- primitive emitters --------------------------------------------------------------------

  /** Axis aligned box from min to max corner. */
  private box(batch: BatchName, minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number, color: THREE.Color | null = null, sortKey = 0): void {
    const sx = maxX - minX;
    const sy = maxY - minY;
    const sz = maxZ - minZ;
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) return;
    // Unit box geometry has its base at y = 0, so the instance origin is the bottom centre.
    this.matrix.makeScale(sx, sy, sz);
    this.matrix.setPosition((minX + maxX) / 2, minY, (minZ + maxZ) / 2);
    this.batches[this.shadowBatch(batch, sortKey)].add(this.matrix, color, sortKey);
  }

  /** Redirects content beyond SHADOW_ZONE (sort key = route distance) to the non-casting twin batch. */
  private shadowBatch(batch: BatchName, sortKey: number): BatchName {
    return sortKey >= SHADOW_ZONE ? (FAR_TWIN[batch] ?? batch) : batch;
  }

  private boxRect(batch: BatchName, r: Rect, minY: number, maxY: number, color: THREE.Color | null = null, sortKey = 0): void {
    this.box(batch, r.minX, r.maxX, minY, maxY, r.minZ, r.maxZ, color, sortKey);
  }

  /**
   * Box attached to a footprint face. `out0..out1` is the distance range outward from the face plane
   * (negative = inside the footprint), `along0..along1` absolute world coordinates along the face.
   */
  private faceBox(batch: BatchName, footprint: Rect, face: Face, out0: number, out1: number, along0: number, along1: number, minY: number, maxY: number, sortKey: number): void {
    if (face.axis === 'x') {
      const plane = face.sign > 0 ? footprint.maxX : footprint.minX;
      const a = plane + face.sign * out0;
      const b = plane + face.sign * out1;
      this.box(batch, Math.min(a, b), Math.max(a, b), minY, maxY, along0, along1, null, sortKey);
    } else {
      const plane = face.sign > 0 ? footprint.maxZ : footprint.minZ;
      const a = plane + face.sign * out0;
      const b = plane + face.sign * out1;
      this.box(batch, along0, along1, minY, maxY, Math.min(a, b), Math.max(a, b), null, sortKey);
    }
  }

  /** Square-section beam between two points (unit box stretched along its local +Y). */
  private beam(batch: BatchName, ax: number, ay: number, az: number, bx: number, by: number, bz: number, thickness: number, sortKey: number): void {
    this.direction.set(bx - ax, by - ay, bz - az);
    const length = this.direction.length();
    if (length < 0.001) return;
    this.direction.divideScalar(length);
    this.quaternion.setFromUnitVectors(this.upAxis, this.direction);
    this.position.set(ax, ay, az);
    this.scale.set(thickness, length, thickness);
    this.matrix.compose(this.position, this.quaternion, this.scale);
    this.batches[this.shadowBatch(batch, sortKey)].add(this.matrix, null, sortKey);
  }

  private beamPoints(batch: BatchName, a: [number, number, number], b: [number, number, number], thickness: number, sortKey: number): void {
    this.beam(batch, a[0], a[1], a[2], b[0], b[1], b[2], thickness, sortKey);
  }

  /** Vertical cylinder standing on y0. */
  private cylinder(cx: number, y0: number, cz: number, radius: number, height: number, color: THREE.Color | null, sortKey: number): void {
    this.matrix.makeScale(radius, height, radius);
    this.matrix.setPosition(cx, y0, cz);
    this.batches[this.shadowBatch('cylinder', sortKey)].add(this.matrix, color, sortKey);
  }
}

// ---------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------

/**
 * Procedural background city around the playable route: street grid, instanced buildings
 * (white offices, blue glass towers, landmarks), rooftop clutter, cranes, a radio tower and the
 * ground plane. At most 19 draw calls (one per non-empty batch + ground), deterministic from the seed.
 */
export class CityGenerator {
  private readonly scene: THREE.Scene;
  private readonly materials: MaterialLibrary;
  private group: THREE.Group | null = null;
  private meshes: THREE.InstancedMesh[] = [];
  private boxGeometry: THREE.BoxGeometry | null = null;
  private cylinderGeometry: THREE.CylinderGeometry | null = null;
  private groundGeometry: THREE.CircleGeometry | null = null;
  private groundMaterial: THREE.MeshStandardMaterial | null = null;
  private lastStats: CityStats = { buildings: 0, instances: 0, drawCalls: 0 };

  constructor(scene: THREE.Scene, materials: MaterialLibrary) {
    this.scene = scene;
    this.materials = materials;
  }

  /** Counts from the last generate() call. */
  get stats(): CityStats {
    return { ...this.lastStats };
  }

  /** Builds the city (replacing a previously generated one). */
  generate(opts: CityOptions): void {
    this.dispose();

    const group = new THREE.Group();
    group.name = 'City';
    this.group = group;

    // Shared unit geometries with their base at y = 0 (instances are positioned by their bottom centre).
    const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    boxGeometry.translate(0, 0.5, 0);
    const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
    cylinderGeometry.translate(0, 0.5, 0);
    this.boxGeometry = boxGeometry;
    this.cylinderGeometry = cylinderGeometry;

    const batches = {} as Record<BatchName, InstanceBatch>;
    for (const name of Object.keys(BATCH_SPECS) as BatchName[]) {
      const spec: BatchSpec = BATCH_SPECS[name];
      const geometry = spec.shape === 'cylinder' ? cylinderGeometry : boxGeometry;
      batches[name] = new InstanceBatch(name, geometry, this.materials[spec.material], spec);
    }

    const builder = new CityBuilder(opts, batches);
    builder.run();

    let instances = 0;
    for (const batch of Object.values(batches)) {
      const mesh = batch.build();
      if (!mesh) continue;
      instances += batch.count;
      this.meshes.push(mesh);
      group.add(mesh);
    }

    // Street level ground: reaches past the far plane so the horizon is pure haze.
    const groundRadius = Math.max(opts.radius + 200, 3200);
    this.groundGeometry = new THREE.CircleGeometry(groundRadius, 96);
    this.groundGeometry.rotateX(-Math.PI / 2);
    this.groundMaterial = createGroundMaterial();
    const ground = new THREE.Mesh(this.groundGeometry, this.groundMaterial);
    ground.name = 'City.ground';
    ground.position.set(opts.center.x, 0, opts.center.z);
    ground.receiveShadow = false;
    ground.castShadow = false;
    ground.matrixAutoUpdate = false;
    ground.updateMatrix();
    group.add(ground);

    this.scene.add(group);
    this.lastStats = { buildings: builder.buildingCount, instances, drawCalls: this.meshes.length + 1 };
  }

  /** Removes and frees everything generate() created (the shared library materials are kept). */
  dispose(): void {
    if (this.group) {
      this.scene.remove(this.group);
      this.group.clear();
      this.group = null;
    }
    for (const mesh of this.meshes) mesh.dispose();
    this.meshes = [];
    this.boxGeometry?.dispose();
    this.cylinderGeometry?.dispose();
    this.groundGeometry?.dispose();
    this.groundMaterial?.dispose();
    this.boxGeometry = null;
    this.cylinderGeometry = null;
    this.groundGeometry = null;
    this.groundMaterial = null;
  }
}
