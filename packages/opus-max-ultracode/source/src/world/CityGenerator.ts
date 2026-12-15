/**
 * Procedural background city (non-playable skyline around the level).
 *
 * Layout
 * - An axis-aligned street grid (blocks 30–70 m, streets 12–17 m, avenues 20–25 m) covers the
 *   play area plus `radius` metres around it. Blocks are split into lots, lots are clipped so
 *   they stay CLEARANCE (3.5 m) away from every exclusion (the playable buildings and the gaps
 *   between them), and tiny remnants are dropped.
 * - Heights follow the distance to the route (distance to the nearest exclusion) and, near the
 *   route, the height of the LOCAL playable roofs (`Rect.top`), so the city drops with the
 *   level (roofs from 40.7 m down to 25 m at the finish). The reference roof of a lot is the
 *   lowest of the playable roofs around it (see referenceRoof); `roofHeight` is the fallback.
 *     < 14 m        low (≈0.24–0.46 × reference, at most ≈18 m) so gaps along the route read
 *                   as drops, never as landings
 *     < 45 m        below the reference roof, so the player looks across rooftops (reference 1);
 *                   around open spaces (gaps longer than 30 m: the zipline plaza) even lower
 *     < 150 m       mostly at or below roof height with a few towers (60–110 m); the reference
 *                   blends from the local roof to `roofHeight` across this band
 *     < 450 m       more towers (60–160 m), setbacks, two construction cranes
 *     beyond        dense glass skyline (150–320 m) with several downtown clusters
 * - Building dimensions snap to the facade texture module and heights to whole floors, so
 *   windows end cleanly at corners and every roof sits on a white spandrel band.
 * - Determinism: the layout depends only on the seed. The grid is always laid out for the
 *   largest radius, and every block and lot draws from its own random stream, so the same
 *   seed gives the same streets and buildings at every quality (lower qualities only drop
 *   outer blocks, some far lots, tower tiers and rooftop detail).
 *
 * Rendering
 * - Buildings (facades, roofs, parapets, crowns) are written straight into one merged
 *   BufferGeometry per (layer, material): 'near' buildings cast and receive shadows, 'distant'
 *   ones do neither, and the ground (street plane + sidewalk slabs) only receives them.
 * - Repeated props (AC units, stair houses, ducts, water tanks, masts, aviation lights, plant
 *   rooms, billboards, roof blocks, the cranes) are THREE.InstancedMesh instances of two shared
 *   unit primitives (box, cylinder) in the shared 'prop' material, with the paint colour per
 *   instance. Props on lots within PROP_SHADOW_DISTANCE of the route cast shadows (the sun's
 *   shadow map never reaches further); all others are in separate non-casting meshes. That is
 *   4 instanced meshes and at most 12 merged ones in total.
 * - Box faces carry world-metre UVs (vertical faces: u = metres along the face from its left
 *   corner, v = world Y; horizontal faces: u = X, v = Z), matching the Materials convention.
 * - Hidden bottom faces are never emitted, nor are roofs above CAMERA_CEILING (no camera ever
 *   sees them from above). Buildings are emitted nearest-first so the merged buffers draw
 *   roughly front to back (better early-z rejection).
 */
import * as THREE from 'three';
import type { GraphicsQuality } from '../game/Settings';
import type { Rect } from './LevelData';
import { FACADE_MODULE, FLOOR_HEIGHT, rng } from './Materials';
import type { MaterialKey, Materials } from './Materials';

export interface CityOptions {
  /**
   * Footprints the city keeps CLEARANCE away from: playable buildings, whose `top` (roof
   * height) sizes the city buildings around them, and the gaps between them (no `top`), which
   * only keep the city out so they read as drops.
   */
  exclusions: Rect[];
  /** Bounding rectangle of the whole playable route. */
  playArea: Rect;
  /** Typical playable roof height in metres (street level is y = 0); fallback reference roof. */
  roofHeight: number;
  quality: GraphicsQuality;
  /** Deterministic seed for the layout. */
  seed?: number;
}

export interface City {
  group: THREE.Group;
  /** Frees the city's geometries and removes the group from its parent. */
  dispose(): void;
}

// ---------------------------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------------------------

interface QualityProfile {
  /** City extends this far beyond the play area (m). */
  radius: number;
  /** Rooftop clutter (AC units, tanks, masts) only within this distance of the route (m). */
  detailRadius: number;
  /** Sidewalk slabs only within this distance of the play area (m). */
  sidewalkRadius: number;
  /** Fraction of far-ring lots that get a building. */
  farDensity: number;
  /** Maximum stacked volumes on towers. */
  maxTiers: number;
}

const QUALITY: Record<GraphicsQuality, QualityProfile> = {
  high: { radius: 1200, detailRadius: 260, sidewalkRadius: 650, farDensity: 1, maxTiers: 3 },
  medium: { radius: 950, detailRadius: 180, sidewalkRadius: 420, farDensity: 0.85, maxTiers: 2 },
  low: { radius: 700, detailRadius: 110, sidewalkRadius: 260, farDensity: 0.7, maxTiers: 2 },
};

/**
 * The street grid is always laid out for the largest radius, so streets, lots and buildings
 * are identical at every quality; lower qualities only drop outer blocks and some detail.
 */
const GRID_RADIUS = Math.max(QUALITY.high.radius, QUALITY.medium.radius, QUALITY.low.radius);
/**
 * Facade texture phase step (m): a multiple of every facade tile (7.2 m and 6 m), so a phase
 * shift keeps windows ending cleanly at the corners but changes the per-pane pattern.
 */
const FACADE_PHASE_STEP = 36;

/** Clearance (m) from every exclusion: city buildings never touch a playable one or narrow a gap. */
const CLEARANCE = 3.5;
/** Buildings this close to the route are kept clearly below the playable roofs. */
const ROUTE_LOW_ZONE = 14;
/** Below-roof band: buildings closer than this stay under the local reference roof (mostly). */
const ROUTE_NEAR_ZONE = 45;
/** Layer split: buildings within this distance of the route cast/receive shadows. */
const NEAR_LAYER_DISTANCE = 150;
/**
 * Playable roofs at most this much further away than the nearest one also count as "local"
 * (the reference is the lowest of them, so the city steps down ahead of a lower roof).
 */
const ROOF_NEIGHBOURHOOD = 30;
/**
 * Playable buildings rising more than this above `roofHeight` are walls or landmarks (the
 * wall-run towers), not roofs the player looks across: their tops are capped to this.
 */
const ROOF_REFERENCE_MAX_ABOVE = 4;
/** A gap (exclusion without `top`) at least this long is an open space, e.g. a zipline plaza. */
const OPEN_SPACE_LENGTH = 30;
/** Around open spaces buildings stay low out to this distance, so the space reads as a drop. */
const OPEN_SPACE_ZONE = 40;
/**
 * Props on lots closer than this to the route cast shadows. The sun's shadow map covers at
 * most ~56 m around the player, and a 1–3 m prop's shadow is only ~1–3 m long, so props
 * further out could never put a visible shadow into it.
 */
const PROP_SHADOW_DISTANCE = 60;
/**
 * Aviation lights (0.9 m) on tower masts only within this distance of the play area: beyond it
 * they cover less than half a pixel at 720p (the masts themselves stay).
 */
const AVIATION_LIGHT_RADIUS = 650;
/** Thickness of the upside-down plate that closes the bottom of floating props (m). */
const PROP_BOTTOM_PLATE = 0.02;
/** Radial segments of the instanced water-tank cylinder. */
const PROP_CYLINDER_SEGMENTS = 12;
/** Parapet height and thickness (m). */
const PARAPET_H = 1.05;
const PARAPET_T = 0.32;
/** Half size of the street-level ground plane around the play area centre (m). */
const GROUND_HALF = 4200;
/**
 * No camera ever rises above this height (m): the runner stays below ~50 m and the menu
 * fly-over (Game.ts) below ~80 m. Upward faces higher than this can only ever be seen from
 * below, where back-face culling drops them, so box() does not emit them. Nor do they matter
 * for shadows: they face the sun, and three draws FrontSide materials into the PCF shadow map
 * with their back faces only. Raise this if a camera ever flies higher.
 */
const CAMERA_CEILING = 100;

type Layer = 'near' | 'distant' | 'ground';
type Facade = 'facadeWhite' | 'facadeGlass' | 'facadeConcrete';
/** Prop shadow class: 'near' props cast and receive shadows, 'far' ones do neither. */
type PropLayer = 'near' | 'far';
type PropShape = 'box' | 'cylinder';

/**
 * Prop paints (sRGB albedo). The 'prop' material is neutral white, so these become the
 * per-instance colours. They follow the colours of the Materials keys metal, darkMetal, trim,
 * roof, accent, red and concrete; `light` is the aviation-light red.
 */
const PROP_PAINT = {
  metal: 0xd3d6d9,
  dark: 0x3c4148,
  white: 0xf5f5f3,
  roof: 0xf1f1ef,
  accent: 0xe8781a,
  red: 0xa81b05,
  light: 0xe8260e,
  concrete: 0xc6c8c9,
} as const;
type PropPaint = keyof typeof PROP_PAINT;

// ---------------------------------------------------------------------------------------------
// Merged geometry buckets
// ---------------------------------------------------------------------------------------------

/** Growable Float32 storage. */
class FloatList {
  data = new Float32Array(4096);
  length = 0;
  reserve(n: number): void {
    if (this.length + n <= this.data.length) return;
    let cap = this.data.length * 2;
    while (cap < this.length + n) cap *= 2;
    const next = new Float32Array(cap);
    next.set(this.data.subarray(0, this.length));
    this.data = next;
  }
}

class UintList {
  data = new Uint32Array(4096);
  length = 0;
  reserve(n: number): void {
    if (this.length + n <= this.data.length) return;
    let cap = this.data.length * 2;
    while (cap < this.length + n) cap *= 2;
    const next = new Uint32Array(cap);
    next.set(this.data.subarray(0, this.length));
    this.data = next;
  }
}

/** Vertex/index data for one merged mesh. */
class Bucket {
  readonly pos = new FloatList();
  readonly nrm = new FloatList();
  readonly uv = new FloatList();
  readonly idx = new UintList();
  vertices = 0;

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number {
    const p = this.pos;
    const n = this.nrm;
    const t = this.uv;
    p.reserve(3);
    n.reserve(3);
    t.reserve(2);
    p.data[p.length++] = x;
    p.data[p.length++] = y;
    p.data[p.length++] = z;
    n.data[n.length++] = nx;
    n.data[n.length++] = ny;
    n.data[n.length++] = nz;
    t.data[t.length++] = u;
    t.data[t.length++] = v;
    return this.vertices++;
  }

  tri(a: number, b: number, c: number): void {
    const i = this.idx;
    i.reserve(3);
    i.data[i.length++] = a;
    i.data[i.length++] = b;
    i.data[i.length++] = c;
  }

  /**
   * Quad from four corners given counter-clockwise as seen from outside
   * (bottom-left, bottom-right, top-right, top-left) with per-corner UVs.
   */
  quad(
    x0: number, y0: number, z0: number, u0: number, v0: number,
    x1: number, y1: number, z1: number, u1: number, v1: number,
    x2: number, y2: number, z2: number, u2: number, v2: number,
    x3: number, y3: number, z3: number, u3: number, v3: number,
    nx: number, ny: number, nz: number,
  ): void {
    const a = this.vertex(x0, y0, z0, nx, ny, nz, u0, v0);
    const b = this.vertex(x1, y1, z1, nx, ny, nz, u1, v1);
    const c = this.vertex(x2, y2, z2, nx, ny, nz, u2, v2);
    const d = this.vertex(x3, y3, z3, nx, ny, nz, u3, v3);
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  toGeometry(withUv = true): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.data.slice(0, this.pos.length), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm.data.slice(0, this.nrm.length), 3));
    if (withUv) g.setAttribute('uv', new THREE.BufferAttribute(this.uv.data.slice(0, this.uv.length), 2));
    const indices = this.idx.data.subarray(0, this.idx.length);
    g.setIndex(new THREE.BufferAttribute(this.vertices > 65535 ? indices.slice() : Uint16Array.from(indices), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

// Face flags for boxes.
const PX = 1;
const NX = 2;
const PY = 4;
const NY = 8;
const PZ = 16;
const NZ = 32;
const SIDES = PX | NX | PZ | NZ;
const NO_BOTTOM = SIDES | PY;

/**
 * Axis-aligned box with world-metre UVs. Vertical faces: u runs left→right as seen from
 * outside starting at u0 at the face's left corner, v = world Y. Top/bottom: u = X, v = Z.
 * A top face above CAMERA_CEILING is never emitted.
 */
function box(b: Bucket, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, faces = NO_BOTTOM, u0 = 0): void {
  if (y1 > CAMERA_CEILING) faces &= ~PY;
  const w = u0 + x1 - x0;
  const d = u0 + z1 - z0;
  if (faces & PZ) b.quad(x0, y0, z1, u0, y0, x1, y0, z1, w, y0, x1, y1, z1, w, y1, x0, y1, z1, u0, y1, 0, 0, 1);
  if (faces & NZ) b.quad(x1, y0, z0, u0, y0, x0, y0, z0, w, y0, x0, y1, z0, w, y1, x1, y1, z0, u0, y1, 0, 0, -1);
  if (faces & PX) b.quad(x1, y0, z1, u0, y0, x1, y0, z0, d, y0, x1, y1, z0, d, y1, x1, y1, z1, u0, y1, 1, 0, 0);
  if (faces & NX) b.quad(x0, y0, z0, u0, y0, x0, y0, z1, d, y0, x0, y1, z1, d, y1, x0, y1, z0, u0, y1, -1, 0, 0);
  if (faces & PY) b.quad(x0, y1, z1, x0, z1, x1, y1, z1, x1, z1, x1, y1, z0, x1, z0, x0, y1, z0, x0, z0, 0, 1, 0);
  if (faces & NY) b.quad(x0, y0, z0, x0, z0, x1, y0, z0, x1, z0, x1, y0, z1, x1, z1, x0, y0, z1, x0, z1, 0, -1, 0);
}

/** Vertical cylinder (smooth sides, optional top cap) with world-metre UVs. */
function cylinder(b: Bucket, cx: number, cz: number, r: number, y0: number, y1: number, segments: number, top = true): void {
  const circumference = Math.PI * 2 * r;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);
    const u0 = circumference - r * a0;
    const u1 = circumference - r * a1;
    // angle grows towards the viewer's left, so the corner at a1 is "bottom-left"
    const bl = b.vertex(cx + c1 * r, y0, cz + s1 * r, c1, 0, s1, u1, y0);
    const br = b.vertex(cx + c0 * r, y0, cz + s0 * r, c0, 0, s0, u0, y0);
    const tr = b.vertex(cx + c0 * r, y1, cz + s0 * r, c0, 0, s0, u0, y1);
    const tl = b.vertex(cx + c1 * r, y1, cz + s1 * r, c1, 0, s1, u1, y1);
    b.tri(bl, br, tr);
    b.tri(bl, tr, tl);
  }
  if (!top) return;
  const centre = b.vertex(cx, y1, cz, 0, 1, 0, cx, cz);
  let prev = -1;
  let first = -1;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const v = i === segments ? first : b.vertex(x, y1, z, 0, 1, 0, x, z);
    if (i === 0) first = v;
    if (prev >= 0) b.tri(centre, v, prev);
    prev = v;
  }
}

// ---------------------------------------------------------------------------------------------
// Instanced props
// ---------------------------------------------------------------------------------------------

/**
 * Shared unit primitives of the instanced props, standing on y = 0: a box spanning
 * [-0.5, 0.5] × [0, 1] × [-0.5, 0.5] without its bottom face (props stand on roofs; floating
 * parts get a separate bottom plate) and a capped cylinder of radius 1 and height 1. The
 * 'prop' material has no textures, so neither needs UVs.
 */
function unitPropGeometry(shape: PropShape): THREE.BufferGeometry {
  const b = new Bucket();
  if (shape === 'box') box(b, -0.5, 0, -0.5, 0.5, 1, 0.5, NO_BOTTOM);
  else cylinder(b, 0, 0, 1, 0, 1, PROP_CYLINDER_SEGMENTS, true);
  return b.toGeometry(false);
}

/** Transforms (axis-aligned scale + translation) and colours of the instances of one InstancedMesh. */
class PropBatch {
  readonly matrices = new FloatList();
  readonly colours = new FloatList();
  count = 0;

  /** Column-major matrix diag(sx, sy, sz) + translation; negative sy *and* sz = upside down (a rotation). */
  add(tx: number, ty: number, tz: number, sx: number, sy: number, sz: number, c: THREE.Color): void {
    const m = this.matrices;
    m.reserve(16);
    const a = m.data;
    let i = m.length;
    a[i++] = sx;
    a[i++] = 0;
    a[i++] = 0;
    a[i++] = 0;
    a[i++] = 0;
    a[i++] = sy;
    a[i++] = 0;
    a[i++] = 0;
    a[i++] = 0;
    a[i++] = 0;
    a[i++] = sz;
    a[i++] = 0;
    a[i++] = tx;
    a[i++] = ty;
    a[i++] = tz;
    a[i++] = 1;
    m.length = i;
    const k = this.colours;
    k.reserve(3);
    k.data[k.length++] = c.r;
    k.data[k.length++] = c.g;
    k.data[k.length++] = c.b;
    this.count++;
  }
}

/** Deterministic 0..1 hash of a position (keeps the layout's random streams untouched). */
function hash01(x: number, z: number): number {
  let h = Math.imul(Math.round(x * 8) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(z * 8) | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------------------------
// Rect helpers
// ---------------------------------------------------------------------------------------------

function rectDistance(a: Rect, b: Rect): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
}

function expand(r: Rect, m: number): Rect {
  return { minX: r.minX - m, maxX: r.maxX + m, minZ: r.minZ - m, maxZ: r.maxZ + m };
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Largest axis-aligned piece of `lot` outside `block`, or null if nothing usable is left. */
function clipOutside(lot: Rect, block: Rect): Rect | null {
  if (!overlaps(lot, block)) return lot;
  const pieces: Rect[] = [
    { ...lot, maxX: Math.min(lot.maxX, block.minX) },
    { ...lot, minX: Math.max(lot.minX, block.maxX) },
    { ...lot, maxZ: Math.min(lot.maxZ, block.minZ) },
    { ...lot, minZ: Math.max(lot.minZ, block.maxZ) },
  ];
  let best: Rect | null = null;
  let bestArea = 0;
  for (const p of pieces) {
    const w = p.maxX - p.minX;
    const d = p.maxZ - p.minZ;
    if (w <= 0 || d <= 0) continue;
    // prefer pieces that keep a reasonable aspect ratio
    const area = w * d * Math.min(1, Math.min(w, d) / 10);
    if (area > bestArea) {
      bestArea = area;
      best = p;
    }
  }
  return best;
}

/** Floors-based height: whole storeys plus the lower spandrel, so roofs sit on a white band. */
function snapHeight(h: number): number {
  return Math.max(1, Math.round((h - 0.9) / FLOOR_HEIGHT)) * FLOOR_HEIGHT + 0.9;
}

/** Rounds a coordinate to the 10 cm grid that building footprints are placed on. */
function onGrid(v: number): number {
  return Math.round(v * 10) / 10;
}

/** Largest multiple of `module` that fits in `len` (at least `minModules` modules). */
function snapLength(len: number, module: number, minModules = 2): number {
  return Math.max(minModules, Math.floor(len / module)) * module;
}

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Seed of an independent random sub-stream (integer hash of the layout seed, a stream id and
 * two indices). Giving every block and lot its own stream keeps their content identical no
 * matter how many random numbers other blocks consumed, e.g. at a different quality.
 */
function subSeed(seed: number, stream: number, i = 0, j = 0): number {
  let h = Math.imul(seed ^ 0x5bd1e995, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13) ^ Math.imul(stream + 1, 0x9e3779b1), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16) ^ Math.imul(i + 0x632be5ab, 0x27d4eb2f), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13) ^ Math.imul(j + 0x1b873593, 0x165667b1), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

// ---------------------------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------------------------

interface Lot extends Rect {
  /** Distance to the nearest exclusion (≈ distance to the route). */
  dRoute: number;
  /** Distance to the play area rectangle. */
  dPlay: number;
  /** Distance to the nearest open space (long gap such as the zipline plaza); Infinity if none. */
  dOpen: number;
  /** Height (m) of the local playable roof this lot is sized against (see referenceRoof). */
  roofRef: number;
  /** Seed of this lot's own random stream (see subSeed). */
  seed: number;
}

interface Cluster {
  x: number;
  z: number;
  r: number;
}

class CityBuilder {
  private readonly buckets = new Map<string, { layer: Layer; key: MaterialKey; bucket: Bucket }>();
  private readonly props: Record<PropLayer, Record<PropShape, PropBatch>> = {
    near: { box: new PropBatch(), cylinder: new PropBatch() },
    far: { box: new PropBatch(), cylinder: new PropBatch() },
  };
  private readonly paintColour = new THREE.Color();
  private readonly seed: number;
  /** Current random stream: switched per grid axis, block and lot (see subSeed). */
  private rand: () => number;
  /** u offset of the current building's facades (a multiple of FACADE_PHASE_STEP). */
  private facadePhase = 0;
  private readonly profile: QualityProfile;
  private readonly roofH: number;
  private readonly cx: number;
  private readonly cz: number;
  private readonly clusters: Cluster[] = [];
  private readonly exclusions: Rect[];
  private readonly blocked: Rect[];
  /** Playable building footprints with a known roof height. */
  private readonly roofs: Rect[];
  /** Gaps long enough to be open spaces (zipline plaza). */
  private readonly openSpaces: Rect[];
  private cranes = 0;
  private billboards = 0;

  constructor(private readonly options: CityOptions) {
    this.seed = (options.seed ?? 20250917) >>> 0;
    this.rand = rng(this.seed);
    this.profile = QUALITY[options.quality] ?? QUALITY.high;
    this.roofH = options.roofHeight > 0 ? options.roofHeight : 38;
    const pa = options.playArea;
    this.cx = (pa.minX + pa.maxX) / 2;
    this.cz = (pa.minZ + pa.maxZ) / 2;
    this.exclusions = options.exclusions.slice();
    this.blocked = this.exclusions.map((e) => expand(e, CLEARANCE));
    this.roofs = this.exclusions.filter((e) => typeof e.top === 'number' && Number.isFinite(e.top) && e.top > 0);
    this.openSpaces = this.exclusions.filter(
      (e) => e.top === undefined && Math.max(e.maxX - e.minX, e.maxZ - e.minZ) >= OPEN_SPACE_LENGTH,
    );
    // Downtown clusters of the tallest towers, placed where the route looks: ahead (-Z),
    // along the second leg (-X), and a couple behind/aside so turning around is rewarding.
    const dirs: Array<[number, number, number, number]> = [
      [0.1, -1, 820, 330],
      [-1, -0.25, 760, 300],
      [0.78, 0.62, 900, 280],
      [-0.72, 0.7, 980, 260],
      [0.95, -0.55, 1000, 240],
    ];
    for (const [dx, dz, dist, r] of dirs) {
      const len = Math.hypot(dx, dz);
      this.clusters.push({ x: this.cx + (dx / len) * dist, z: this.cz + (dz / len) * dist, r });
    }
  }

  private bucket(layer: Layer, key: MaterialKey): Bucket {
    const id = `${layer}:${key}`;
    let entry = this.buckets.get(id);
    if (!entry) {
      entry = { layer, key, bucket: new Bucket() };
      this.buckets.set(id, entry);
    }
    return entry.bucket;
  }

  private range(a: number, b: number): number {
    return a + (b - a) * this.rand();
  }

  private chance(p: number): boolean {
    return this.rand() < p;
  }

  // -------------------------------------------------------------------------------------------
  // Props (instanced)
  // -------------------------------------------------------------------------------------------

  /** Shadow class of the props on a lot. */
  private propLayer(lot: Lot): PropLayer {
    return lot.dRoute < PROP_SHADOW_DISTANCE ? 'near' : 'far';
  }

  /** Linear colour of a paint, with a ±4 % per-instance tone so repeated props never look cloned. */
  private paint(paint: PropPaint, x: number, z: number): THREE.Color {
    return this.paintColour.setHex(PROP_PAINT[paint]).multiplyScalar(0.96 + 0.08 * hash01(x, z));
  }

  /**
   * Axis-aligned prop box from (x0, y0, z0) to (x1, y1, z1). `floating` parts (seen from
   * below) also get an upside-down plate as their bottom face.
   */
  private propBox(
    layer: PropLayer,
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    paint: PropPaint,
    floating = false,
  ): void {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const colour = this.paint(paint, cx + y0, cz);
    const batch = this.props[layer].box;
    batch.add(cx, y0, cz, x1 - x0, y1 - y0, z1 - z0, colour);
    // rotated half a turn about X: its top face becomes a downward-facing bottom face
    if (floating) batch.add(cx, y0, cz, x1 - x0, -PROP_BOTTOM_PLATE, -(z1 - z0), colour);
  }

  /** Vertical prop cylinder with a top cap (water tanks). */
  private propCylinder(layer: PropLayer, cx: number, cz: number, r: number, y0: number, y1: number, paint: PropPaint): void {
    this.props[layer].cylinder.add(cx, y0, cz, r, y1 - y0, r, this.paint(paint, cx + y0, cz));
  }

  // -------------------------------------------------------------------------------------------
  // Street grid and lots
  // -------------------------------------------------------------------------------------------

  /** Block intervals along one axis: [start, end] pairs separated by streets. */
  private axisBlocks(min: number, max: number): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    let x = min;
    let k = Math.floor(this.rand() * 5);
    while (x < max) {
      const avenue = k % 5 === 0;
      x += avenue ? this.range(20, 25) : this.range(12, 17);
      const len = this.range(30, 70);
      out.push([x, x + len]);
      x += len;
      k++;
    }
    return out;
  }

  /** Splits a block into lots (single, row of 2–3, or 2×2) with small gaps between them. */
  private splitBlock(b: Rect): Rect[] {
    const inset = this.range(1.5, 3.5); // sidewalk in front of the facades
    const r: Rect = { minX: b.minX + inset, maxX: b.maxX - inset, minZ: b.minZ + inset, maxZ: b.maxZ - inset };
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const roll = this.rand();
    const gap = (): number => (this.chance(0.5) ? 0 : this.range(1.5, 4));
    const lots: Rect[] = [];
    if (roll < 0.22 || (w < 26 && d < 26)) {
      lots.push(r);
    } else if (roll < 0.68) {
      const alongX = w >= d;
      const n = (alongX ? w : d) > 52 && this.chance(0.6) ? 3 : 2;
      let start = alongX ? r.minX : r.minZ;
      const end = alongX ? r.maxX : r.maxZ;
      for (let i = 0; i < n; i++) {
        const remaining = end - start;
        const size = i === n - 1 ? remaining : remaining * this.range(0.35, 0.65) * (n === 3 && i === 0 ? 0.7 : 1);
        const g = i === n - 1 ? 0 : gap();
        const a = start;
        const bnd = start + size - g;
        if (alongX) lots.push({ minX: a, maxX: bnd, minZ: r.minZ, maxZ: r.maxZ });
        else lots.push({ minX: r.minX, maxX: r.maxX, minZ: a, maxZ: bnd });
        start += size;
      }
    } else {
      const sx = r.minX + w * this.range(0.38, 0.62);
      const sz = r.minZ + d * this.range(0.38, 0.62);
      const gx = gap() / 2;
      const gz = gap() / 2;
      lots.push({ minX: r.minX, maxX: sx - gx, minZ: r.minZ, maxZ: sz - gz });
      lots.push({ minX: sx + gx, maxX: r.maxX, minZ: r.minZ, maxZ: sz - gz });
      lots.push({ minX: r.minX, maxX: sx - gx, minZ: sz + gz, maxZ: r.maxZ });
      lots.push({ minX: sx + gx, maxX: r.maxX, minZ: sz + gz, maxZ: r.maxZ });
    }
    return lots;
  }

  /**
   * Reference roof height for a lot: the lowest of the playable roofs around it (the nearest
   * one plus any within ROOF_NEIGHBOURHOOD of its distance), so a building between a high and
   * a low roof is sized for the low one and the player always looks across it. Tops far above
   * the typical roof (wall-run towers) are capped; without roof data this is `roofHeight`.
   */
  private referenceRoof(r: Rect): number {
    let nearest = Infinity;
    for (const roof of this.roofs) nearest = Math.min(nearest, rectDistance(r, roof));
    if (!Number.isFinite(nearest)) return this.roofH;
    let ref = Infinity;
    for (const roof of this.roofs) {
      if (rectDistance(r, roof) <= nearest + ROOF_NEIGHBOURHOOD) ref = Math.min(ref, roof.top as number);
    }
    return Math.min(ref, this.roofH + ROOF_REFERENCE_MAX_ABOVE);
  }

  private makeLots(): { lots: Lot[]; blocks: Rect[] } {
    const pa = this.options.playArea;
    const R = this.profile.radius;
    // Same grid at every quality: fixed extent, one stream per axis.
    this.rand = rng(subSeed(this.seed, 1));
    const xs = this.axisBlocks(pa.minX - GRID_RADIUS, pa.maxX + GRID_RADIUS);
    this.rand = rng(subSeed(this.seed, 2));
    const zs = this.axisBlocks(pa.minZ - GRID_RADIUS, pa.maxZ + GRID_RADIUS);
    const lots: Lot[] = [];
    const blocks: Rect[] = [];
    for (let i = 0; i < xs.length; i++) {
      const [x0, x1] = xs[i];
      for (let j = 0; j < zs.length; j++) {
        const [z0, z1] = zs[j];
        const block: Rect = { minX: x0, maxX: x1, minZ: z0, maxZ: z1 };
        const dPlay = rectDistance(block, pa);
        if (dPlay > R) continue;
        this.rand = rng(subSeed(this.seed, 3, i, j));
        // soften the outer boundary so the city does not end in a perfect rounded rectangle
        if (dPlay > R * this.range(0.85, 1.0)) continue;
        blocks.push(block);
        // both rolls are always drawn, so the split below never depends on the quality
        const densityRoll = this.rand();
        const plazaRoll = this.rand();
        if (dPlay > 450 && densityRoll >= this.profile.farDensity) continue;
        if (plazaRoll < 0.035) continue; // the odd plaza
        const split = this.splitBlock(block);
        for (let k = 0; k < split.length; k++) {
          let lot = split[k];
          let ok = true;
          for (const ex of this.blocked) {
            const clipped = clipOutside(lot, ex);
            if (!clipped) {
              ok = false;
              break;
            }
            lot = clipped;
          }
          if (!ok) continue;
          if (lot.maxX - lot.minX < 9 || lot.maxZ - lot.minZ < 9) continue;
          let dRoute = Infinity;
          for (const ex of this.exclusions) dRoute = Math.min(dRoute, rectDistance(lot, ex));
          if (!Number.isFinite(dRoute)) dRoute = rectDistance(lot, pa) + 40;
          let dOpen = Infinity;
          for (const os of this.openSpaces) dOpen = Math.min(dOpen, rectDistance(lot, os));
          lots.push({
            ...lot,
            dRoute,
            dPlay: rectDistance(lot, pa),
            dOpen,
            roofRef: dRoute < NEAR_LAYER_DISTANCE ? this.referenceRoof(lot) : this.roofH,
            seed: subSeed(this.seed, 4 + k, i, j),
          });
        }
      }
    }
    // nearest first: merged buffers then draw roughly front to back
    lots.sort((a, b) => a.dRoute + a.dPlay * 0.5 - (b.dRoute + b.dPlay * 0.5));
    return { lots, blocks };
  }

  // -------------------------------------------------------------------------------------------
  // Heights and styles
  // -------------------------------------------------------------------------------------------

  private clusterWeight(x: number, z: number): number {
    let w = 0;
    for (const c of this.clusters) {
      const d = Math.hypot(x - c.x, z - c.z) / c.r;
      w = Math.max(w, Math.exp(-d * d * 1.6));
    }
    return w;
  }

  private pickHeight(lot: Lot): number {
    const d = lot.dRoute;
    const x = (lot.minX + lot.maxX) / 2;
    const z = (lot.minZ + lot.maxZ) / 2;
    // Near the route every band is relative to the local playable roof (lot.roofRef), so
    // the city steps down with the level and the player always looks across its roofs.
    const R = lot.roofRef;
    // right next to the route: well below the roofs (≈9–18 m beside the 39 m roofs), so a
    // fall never lands on a background roof before the respawn height
    if (d < ROUTE_LOW_ZONE) return this.range(0.24, 0.46) * Math.min(R, this.roofH);
    if (lot.dOpen < OPEN_SPACE_ZONE) {
      // open space (zipline plaza): low surroundings so it reads as a clear drop
      return this.range(0.24, 0.55) * Math.min(R, this.roofH);
    }
    if (d < ROUTE_NEAR_ZONE) {
      if (d > 25 && this.chance(0.08)) return this.range(1.25, 1.6) * R;
      return this.range(0.45, 0.9) * R;
    }
    if (d < NEAR_LAYER_DISTANCE) {
      // the reference blends back to the typical roof height towards the outer city; the odd
      // tower scales with it (60–110 m beside the 39 m roofs, ≈40–70 m beside the 25 m finish)
      const ref = R + (this.roofH - R) * smoothstep(ROUTE_NEAR_ZONE, NEAR_LAYER_DISTANCE, d);
      if (this.chance(0.12)) return this.range(60, 110) * (ref / this.roofH);
      return this.range(0.55, 1.15) * ref;
    }
    const cluster = this.clusterWeight(x, z);
    if (d < 450) {
      const t = smoothstep(NEAR_LAYER_DISTANCE, 450, d);
      if (this.chance(0.4 + 0.25 * t + cluster * 0.3)) return this.range(60, 100 + 60 * t) * (1 + cluster * 0.6);
      return this.range(24, 60);
    }
    // far ring: skyline
    if (cluster > 0.25 && this.chance(0.35 + cluster * 0.6)) return this.range(170, 230) + cluster * this.range(40, 100);
    if (this.chance(0.55)) return this.range(110, 200);
    return this.range(45, 110);
  }

  private pickFacade(lot: Lot, h: number): Facade {
    const r = this.rand();
    if (lot.dRoute < NEAR_LAYER_DISTANCE) {
      if (h > 58) return r < 0.6 ? 'facadeGlass' : 'facadeWhite';
      return r < 0.47 ? 'facadeWhite' : r < 0.82 ? 'facadeConcrete' : 'facadeGlass';
    }
    if (h > 140) return r < 0.82 ? 'facadeGlass' : 'facadeWhite';
    if (h > 60) return r < 0.6 ? 'facadeGlass' : r < 0.92 ? 'facadeWhite' : 'facadeConcrete';
    return r < 0.5 ? 'facadeWhite' : r < 0.8 ? 'facadeConcrete' : 'facadeGlass';
  }

  // -------------------------------------------------------------------------------------------
  // Buildings
  // -------------------------------------------------------------------------------------------

  build(): void {
    const { lots, blocks } = this.makeLots();
    for (const lot of lots) {
      // Each lot draws from its own stream: the building's height, footprint and facade are
      // the same at every quality (only quality-dependent detail comes after them).
      this.rand = rng(lot.seed);
      this.building(lot);
    }
    this.ground(blocks);
  }

  private building(lot: Lot): void {
    const layer: Layer = lot.dRoute < NEAR_LAYER_DISTANCE ? 'near' : 'distant';
    // Coplanar neighbours would otherwise show identical blinds and curtains (the facade
    // shader picks them per pane from u, which starts at every face's corner).
    this.facadePhase = FACADE_PHASE_STEP * ((lot.seed >>> 11) & 31);
    let h = this.pickHeight(lot);
    const facade = this.pickFacade(lot, h);
    const module = FACADE_MODULE[facade];
    // footprint snapped to the facade module, centred in the lot (or pushed to a street edge)
    const lw = lot.maxX - lot.minX;
    const ld = lot.maxZ - lot.minZ;
    const w = Math.min(snapLength(lw, module), lw);
    const d = Math.min(snapLength(ld, module), ld);
    // Corners on a 10 cm grid (moves a building by <= 5 cm inside its clearance margin):
    // every facade plane then sits well clear of the rounding edges of the facade shader's
    // per-face pane hash (rfFaceId in Materials.ts), which would otherwise speckle.
    const x0 = onGrid(lot.minX + (lw - w) * (this.chance(0.5) ? 0.5 : this.rand()));
    const z0 = onGrid(lot.minZ + (ld - d) * (this.chance(0.5) ? 0.5 : this.rand()));
    const fp: Rect = { minX: x0, maxX: x0 + w, minZ: z0, maxZ: z0 + d };
    // slender lots cannot carry very tall towers
    const minSide = Math.min(w, d);
    h = Math.min(h, minSide * 7.5);
    h = snapHeight(Math.max(h, 8));

    const tall = h > 64;
    if (tall) this.tower(fp, h, facade, layer, lot);
    else this.lowRise(fp, h, facade, layer, lot);
  }

  /** Low/mid rise: one volume, optional recessed top floor, parapet and rooftop clutter. */
  private lowRise(fp: Rect, h: number, facade: Facade, layer: Layer, lot: Lot): void {
    const walls = this.bucket(layer, facade);
    const roof = this.bucket(layer, 'roof');
    const module = FACADE_MODULE[facade];
    box(walls, fp.minX, 0, fp.minZ, fp.maxX, h, fp.maxZ, SIDES, this.facadePhase);
    box(roof, fp.minX, h, fp.minZ, fp.maxX, h, fp.maxZ, PY);
    const seen = h < this.roofH + 12; // roofs the player can look down onto
    if (layer === 'near' || seen) this.parapet(layer, fp, h);
    let top = h;
    let topRect = fp;
    // recessed penthouse floor(s) on some buildings
    const w = fp.maxX - fp.minX;
    const d = fp.maxZ - fp.minZ;
    if (w > module * 7 && d > module * 7 && this.chance(0.3)) {
      const k = module * Math.round(this.range(1.6, 2.6));
      const inner: Rect = { minX: fp.minX + k, maxX: fp.maxX - k, minZ: fp.minZ + k, maxZ: fp.maxZ - k };
      const ph = h + FLOOR_HEIGHT * (this.chance(0.6) ? 1 : 2);
      const pf: Facade = this.chance(0.5) ? facade : 'facadeGlass';
      box(this.bucket(layer, pf), inner.minX, h, inner.minZ, inner.maxX, ph, inner.maxZ, SIDES, this.facadePhase);
      box(roof, inner.minX, ph, inner.minZ, inner.maxX, ph, inner.maxZ, PY);
      if (layer === 'near') this.parapet(layer, inner, ph, 0.6);
      top = ph;
      topRect = inner;
    }
    if (layer === 'near' && lot.dRoute < this.profile.detailRadius && h < this.roofH + 8) {
      this.rooftopClutter(fp, h, top > h ? topRect : null, lot);
    } else if (seen && lot.dPlay < this.profile.detailRadius * 1.6) {
      this.simpleClutter(lot, fp, h);
    }
  }

  /** Towers: optional podium, 1–3 stacked tiers with setbacks, crown and masts. */
  private tower(fp: Rect, h: number, facade: Facade, layer: Layer, lot: Lot): void {
    const module = FACADE_MODULE[facade];
    const roof = this.bucket(layer, 'roof');
    let base = 0;
    let rect = fp;
    const w = fp.maxX - fp.minX;
    const d = fp.maxZ - fp.minZ;
    // podium of a different, lower character
    if (Math.min(w, d) > 30 && this.chance(0.5)) {
      const ph = snapHeight(this.range(8, 20));
      const pf: Facade = this.chance(0.6) ? 'facadeConcrete' : 'facadeWhite';
      box(this.bucket(layer, pf), fp.minX, 0, fp.minZ, fp.maxX, ph, fp.maxZ, SIDES, this.facadePhase);
      box(roof, fp.minX, ph, fp.minZ, fp.maxX, ph, fp.maxZ, PY);
      if (layer === 'near') this.parapet(layer, fp, ph, 0.9);
      const k = module * Math.max(1, Math.round(Math.min(w, d) * 0.12 / module));
      rect = { minX: fp.minX + k, maxX: fp.maxX - k, minZ: fp.minZ + k, maxZ: fp.maxZ - k };
      base = ph;
    }
    // same roll at every quality; lower qualities just cap the number of stacked volumes
    const tiers = Math.min(this.profile.maxTiers, 1 + Math.floor(this.rand() * QUALITY.high.maxTiers));
    const walls = this.bucket(layer, facade);
    for (let t = 0; t < tiers; t++) {
      const last = t === tiers - 1;
      const frac = last ? 1 : 0.5 + (t + 1) * (0.45 / tiers) + this.range(-0.05, 0.05);
      const top = last ? h : snapHeight(base + (h - base) * frac);
      if (top <= base + FLOOR_HEIGHT) continue;
      box(walls, rect.minX, base, rect.minZ, rect.maxX, top, rect.maxZ, SIDES, this.facadePhase);
      box(roof, rect.minX, top, rect.minZ, rect.maxX, top, rect.maxZ, PY);
      if (layer === 'near' || top < this.roofH + 20) this.parapet(layer, rect, top, 0.8);
      base = top;
      if (!last) {
        const rw = rect.maxX - rect.minX;
        const rd = rect.maxZ - rect.minZ;
        const kx = module * Math.max(1, Math.round((rw * this.range(0.08, 0.16)) / module));
        const kz = module * Math.max(1, Math.round((rd * this.range(0.08, 0.16)) / module));
        if (rw - 2 * kx < module * 4 || rd - 2 * kz < module * 4) break;
        // Mix symmetric setbacks with one-sided (L-shaped) steps: reads more architectural
        // than a pure wedding cake. Insets stay whole modules so the window grid lines up.
        if (this.chance(0.5)) {
          rect = { minX: rect.minX + kx, maxX: rect.maxX - kx, minZ: rect.minZ + kz, maxZ: rect.maxZ - kz };
        } else {
          const sx = this.chance(0.5);
          const sz = this.chance(0.5);
          rect = {
            minX: rect.minX + (sx ? 2 * kx : 0),
            maxX: rect.maxX - (sx ? 0 : 2 * kx),
            minZ: rect.minZ + (sz ? 2 * kz : 0),
            maxZ: rect.maxZ - (sz ? 0 : 2 * kz),
          };
        }
      }
    }
    this.crown(layer, rect, base, h, lot);
  }

  /** Mechanical penthouse, louvres and antenna masts on top of a tower. */
  private crown(layer: Layer, rect: Rect, top: number, h: number, lot: Lot): void {
    const props = this.propLayer(lot);
    const w = rect.maxX - rect.minX;
    const d = rect.maxZ - rect.minZ;
    const cx = (rect.minX + rect.maxX) / 2;
    const cz = (rect.minZ + rect.maxZ) / 2;
    const style = this.rand();
    if (style < 0.55) {
      // plant room: louvred box (mostly light grey, sometimes graphite) with a white cap
      const kw = w * this.range(0.25, 0.4);
      const kd = d * this.range(0.25, 0.4);
      const ph = this.range(4, 8);
      this.propBox(props, cx - kw, top, cz - kd, cx + kw, top + ph, cz + kd, this.chance(0.3) ? 'dark' : 'metal');
      this.propBox(props, cx - kw - 0.3, top + ph, cz - kd - 0.3, cx + kw + 0.3, top + ph + 0.6, cz + kd + 0.3, 'white');
    } else if (style < 0.8) {
      // white crown frame: four slender corner blades rising above the roof (architecture)
      const t = 1.2;
      const ch = this.range(6, 14);
      const trim = this.bucket(layer, 'trim');
      box(trim, rect.minX, top, rect.minZ, rect.minX + t, top + ch, rect.minZ + t);
      box(trim, rect.maxX - t, top, rect.minZ, rect.maxX, top + ch, rect.minZ + t);
      box(trim, rect.minX, top, rect.maxZ - t, rect.minX + t, top + ch, rect.maxZ);
      box(trim, rect.maxX - t, top, rect.maxZ - t, rect.maxX, top + ch, rect.maxZ);
      box(trim, rect.minX, top + ch - 1, rect.minZ, rect.maxX, top + ch, rect.minZ + t, SIDES | PY | NY);
      box(trim, rect.minX, top + ch - 1, rect.maxZ - t, rect.maxX, top + ch, rect.maxZ, SIDES | PY | NY);
    }
    // antenna masts on the tallest towers, with a tiny red aviation light
    if (h > 120 && this.chance(0.55)) {
      const mh = this.range(14, 38) * (h > 220 ? 1.3 : 1);
      const mx = cx + this.range(-0.2, 0.2) * w;
      const mz = cz + this.range(-0.2, 0.2) * d;
      this.propBox(props, mx - 0.6, top, mz - 0.6, mx + 0.6, top + mh * 0.35, mz + 0.6, 'dark');
      this.propBox(props, mx - 0.25, top, mz - 0.25, mx + 0.25, top + mh, mz + 0.25, 'dark');
      // the 0.9 m light is below half a pixel beyond AVIATION_LIGHT_RADIUS: not emitted there
      if (lot.dPlay < AVIATION_LIGHT_RADIUS) {
        this.propBox(props, mx - 0.45, top + mh, mz - 0.45, mx + 0.45, top + mh + 0.8, mz + 0.45, 'light');
      }
    }
    // construction cranes on a couple of mid-ring towers (kept well away from the route)
    if (this.cranes < 2 && lot.dRoute > 190 && lot.dRoute < 520 && h > 70 && h < 170 && this.chance(0.12)) {
      this.crane(rect, top, this.cranes === 0 ? 'red' : 'accent');
      this.cranes++;
    }
  }

  /** Tower crane standing on a roof: mast, jib, counter-jib with ballast, cab and hook. */
  private crane(rect: Rect, top: number, colour: PropPaint): void {
    const layer: PropLayer = 'far';
    const x = rect.minX + (rect.maxX - rect.minX) * this.range(0.3, 0.7);
    const z = rect.minZ + (rect.maxZ - rect.minZ) * this.range(0.3, 0.7);
    const mast = this.range(28, 44);
    const y = top + mast;
    this.propBox(layer, x - 1.1, top, z - 1.1, x + 1.1, y, z + 1.1, colour);
    // lattice hint: dark bands on the mast
    for (let k = top + 3; k < y - 2; k += 4) this.propBox(layer, x - 1.15, k, z - 1.15, x + 1.15, k + 0.35, z + 1.15, 'dark');
    // Work in a local frame: `a` runs along the jib, `b` across it. alongX picks the world axis.
    const alongX = this.chance(0.5);
    const sign = this.chance(0.5) ? 1 : -1;
    const jib = this.range(38, 55);
    const counter = jib * 0.32;
    const local = (paint: PropPaint, a0: number, b0: number, y0: number, a1: number, b1: number, y1: number, floating: boolean): void => {
      const pa0 = Math.min(a0 * sign, a1 * sign);
      const pa1 = Math.max(a0 * sign, a1 * sign);
      if (alongX) this.propBox(layer, x + pa0, y0, z + b0, x + pa1, y1, z + b1, paint, floating);
      else this.propBox(layer, x + b0, y0, z + pa0, x + b1, y1, z + pa1, paint, floating);
    };
    local(colour, -counter, -0.8, y, jib, 0.8, y + 1.6, true); // jib + counter-jib
    local('concrete', -counter, -1.4, y - 2.5, -counter + 5, 1.4, y, true); // ballast
    const hook = jib * 0.62;
    local('dark', hook - 0.05, -0.05, y - 24, hook + 0.05, 0.05, y, false); // hoist line
    local('dark', hook - 0.5, -0.5, y - 25.5, hook + 0.5, 0.5, y - 24, true); // hook block
    local('white', 1.1, -1, y - 2.6, 3.1, 1, y - 0.2, true); // cab
    this.propBox(layer, x - 0.5, y + 1.6, z - 0.5, x + 0.5, y + 7, z + 0.5, colour); // apex
  }

  /** Parapet walls around a roof; the outer face stands slightly proud of the facade. */
  private parapet(layer: Layer, r: Rect, y: number, hScale = 1): void {
    const b = this.bucket(layer, 'trim');
    const h = PARAPET_H * hScale;
    const t = PARAPET_T;
    const o = 0.12; // overhang beyond the facade
    box(b, r.minX - o, y, r.minZ - o, r.maxX + o, y + h, r.minZ + t);
    box(b, r.minX - o, y, r.maxZ - t, r.maxX + o, y + h, r.maxZ + o);
    box(b, r.minX - o, y, r.minZ + t, r.minX + t, y + h, r.maxZ - t, NX | PX | PY);
    box(b, r.maxX - t, y, r.minZ + t, r.maxX + o, y + h, r.maxZ - t, NX | PX | PY);
  }

  /**
   * Rooftop clutter for roofs close to the route: AC units, a stair house, water tank,
   * ducts, antenna and very occasionally an orange billboard. `keepOut` is a penthouse.
   */
  private rooftopClutter(fp: Rect, y: number, keepOut: Rect | null, lot: Lot): void {
    const layer = this.propLayer(lot);
    const placed: Rect[] = keepOut ? [expand(keepOut, 1)] : [];
    const area: Rect = expand(fp, -(PARAPET_T + 1.2));
    if (area.maxX - area.minX < 4 || area.maxZ - area.minZ < 4) return;
    const tryPlace = (w: number, d: number): Rect | null => {
      for (let attempt = 0; attempt < 12; attempt++) {
        const x = this.range(area.minX, area.maxX - w);
        const z = this.range(area.minZ, area.maxZ - d);
        const r: Rect = { minX: x, maxX: x + w, minZ: z, maxZ: z + d };
        if (r.maxX > area.maxX || r.maxZ > area.maxZ) continue;
        if (placed.some((p) => overlaps(expand(p, 0.8), r))) continue;
        placed.push(r);
        return r;
      }
      return null;
    };
    const roofArea = (area.maxX - area.minX) * (area.maxZ - area.minZ);

    // stair / lift house with a dark door
    if (this.chance(0.7)) {
      const w = this.range(3, 5);
      const d = this.range(3.2, 4.5);
      const r = tryPlace(w, d);
      if (r) {
        const sh = this.range(2.8, 3.6);
        this.propBox(layer, r.minX, y, r.minZ, r.maxX, y + sh, r.maxZ, 'white');
        // the cap overhangs the walls, so it gets an underside (no sky through the overhang)
        this.propBox(layer, r.minX - 0.15, y + sh, r.minZ - 0.15, r.maxX + 0.15, y + sh + 0.2, r.maxZ + 0.15, 'roof', true);
        const doorZ = this.chance(0.5);
        if (doorZ) this.propBox(layer, r.minX + 0.6, y, r.maxZ, r.minX + 1.6, y + 2.1, r.maxZ + 0.06, 'dark');
        else this.propBox(layer, r.maxX, y, r.minZ + 0.6, r.maxX + 0.06, y + 2.1, r.minZ + 1.6, 'dark');
      }
    }
    // AC units: casing + dark fan grille on top
    const units = Math.min(7, 1 + Math.floor(roofArea / 160) + Math.floor(this.rand() * 3));
    for (let i = 0; i < units; i++) {
      const w = this.range(1.4, 2.8);
      const d = this.range(1.0, 1.6);
      const r = this.chance(0.5) ? tryPlace(w, d) : tryPlace(d, w);
      if (!r) continue;
      const uh = this.range(1.0, 1.9);
      this.propBox(layer, r.minX, y, r.minZ, r.maxX, y + uh, r.maxZ, 'metal');
      this.propBox(layer, r.minX + 0.15, y + uh, r.minZ + 0.15, r.maxX - 0.15, y + uh + 0.12, r.maxZ - 0.15, 'dark');
    }
    // long low duct run
    if (this.chance(0.3)) {
      const len = this.range(5, 11);
      const alongX = this.chance(0.5);
      const r = alongX ? tryPlace(len, 0.9) : tryPlace(0.9, len);
      if (r) this.propBox(layer, r.minX, y + 0.25, r.minZ, r.maxX, y + 1.05, r.maxZ, 'metal');
    }
    // water tank on legs
    if (this.chance(0.28)) {
      const rad = this.range(1.1, 1.7);
      const r = tryPlace(rad * 2 + 0.4, rad * 2 + 0.4);
      if (r) {
        const cx = (r.minX + r.maxX) / 2;
        const cz = (r.minZ + r.maxZ) / 2;
        const leg = 1.4;
        for (const [sx, sz] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const lx = cx + sx * rad * 0.6;
          const lz = cz + sz * rad * 0.6;
          this.propBox(layer, lx - 0.08, y, lz - 0.08, lx + 0.08, y + leg, lz + 0.08, 'dark');
        }
        this.propCylinder(layer, cx, cz, rad, y + leg, y + leg + this.range(2.2, 3.2), 'metal');
      }
    }
    // antenna mast
    if (this.chance(0.22)) {
      const r = tryPlace(0.6, 0.6);
      if (r) {
        const mh = this.range(4, 9);
        this.propBox(layer, r.minX + 0.2, y, r.minZ + 0.2, r.maxX - 0.2, y + mh, r.maxZ - 0.2, 'dark');
        this.propBox(layer, r.minX - 0.4, y + mh * 0.7, r.minZ + 0.25, r.maxX + 0.4, y + mh * 0.7 + 0.08, r.maxZ - 0.25, 'dark');
      }
    }
    // rare billboard frame with an orange panel, facing the route, away from it
    if (this.billboards < 3 && lot.dRoute > 45 && this.chance(0.05)) {
      const r = tryPlace(9, 1);
      if (r) {
        const by = y + 3;
        this.propBox(layer, r.minX + 0.8, y, r.minZ + 0.35, r.minX + 1.1, by, r.minZ + 0.65, 'dark');
        this.propBox(layer, r.maxX - 1.1, y, r.minZ + 0.35, r.maxX - 0.8, by, r.minZ + 0.65, 'dark');
        this.propBox(layer, r.minX, by, r.minZ + 0.3, r.maxX, by + 3.6, r.minZ + 0.7, 'accent');
        this.propBox(layer, r.minX - 0.1, by + 3.6, r.minZ + 0.25, r.maxX + 0.1, by + 3.8, r.minZ + 0.75, 'dark');
        this.billboards++;
      }
    }
  }

  /** Cheap roof dressing for roofs that are visible but further away. */
  private simpleClutter(lot: Lot, fp: Rect, y: number): void {
    const area = expand(fp, -2);
    if (area.maxX - area.minX < 6 || area.maxZ - area.minZ < 6) return;
    const layer = this.propLayer(lot);
    const n = 1 + Math.floor(this.rand() * 3);
    for (let i = 0; i < n; i++) {
      const w = this.range(2, 5);
      const d = this.range(2, 4);
      const x = this.range(area.minX, area.maxX - w);
      const z = this.range(area.minZ, area.maxZ - d);
      this.propBox(layer, x, y, z, x + w, y + this.range(1.2, 3.2), z + d, i === 0 ? 'white' : 'metal');
    }
  }

  /** Street-level plane, plus raised sidewalk slabs under the nearer blocks. */
  private ground(blocks: Rect[]): void {
    const street = this.bucket('ground', 'street');
    const x0 = this.cx - GROUND_HALF;
    const x1 = this.cx + GROUND_HALF;
    const z0 = this.cz - GROUND_HALF;
    const z1 = this.cz + GROUND_HALF;
    street.quad(x0, 0, z1, x0, z1, x1, 0, z1, x1, z1, x1, 0, z0, x1, z0, x0, 0, z0, x0, z0, 0, 1, 0);
    const kerb = this.bucket('ground', 'concrete');
    const pa = this.options.playArea;
    for (const b of blocks) {
      if (rectDistance(b, pa) > this.profile.sidewalkRadius) continue;
      box(kerb, b.minX, 0, b.minZ, b.maxX, 0.18, b.maxZ);
    }
  }

  // -------------------------------------------------------------------------------------------

  /** Meshes for the scene plus every geometry they use (freed by City.dispose). */
  toGroup(materials: Materials): { group: THREE.Group; geometries: THREE.BufferGeometry[] } {
    const group = new THREE.Group();
    group.name = 'city';
    const geometries: THREE.BufferGeometry[] = [];
    // stable order: ground, near, distant
    const order: Layer[] = ['ground', 'near', 'distant'];
    const entries = [...this.buckets.values()].sort((a, b) => order.indexOf(a.layer) - order.indexOf(b.layer));
    for (const { layer, key, bucket } of entries) {
      if (bucket.idx.length === 0) continue;
      const geometry = bucket.toGeometry();
      geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, materials.get(key));
      mesh.name = `city-${layer}-${key}`;
      mesh.castShadow = layer === 'near';
      mesh.receiveShadow = layer !== 'distant';
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      group.add(mesh);
    }
    // Instanced props: one InstancedMesh per (primitive, shadow class), all in the 'prop'
    // material with the paint as instance colour. Bounds are computed over all instances
    // AFTER the matrices are filled (the unit geometry's own bounds would cull everything).
    const shapes = new Map<PropShape, THREE.BufferGeometry>();
    const material = materials.get('prop');
    for (const layer of ['near', 'far'] as const) {
      for (const shape of ['box', 'cylinder'] as const) {
        const batch = this.props[layer][shape];
        if (batch.count === 0) continue;
        let geometry = shapes.get(shape);
        if (!geometry) {
          geometry = unitPropGeometry(shape);
          shapes.set(shape, geometry);
          geometries.push(geometry);
        }
        const mesh = new THREE.InstancedMesh(geometry, material, batch.count);
        mesh.name = `city-props-${layer}-${shape}`;
        mesh.instanceMatrix.array.set(batch.matrices.data.subarray(0, batch.count * 16));
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor = new THREE.InstancedBufferAttribute(batch.colours.data.slice(0, batch.count * 3), 3);
        mesh.computeBoundingBox();
        mesh.computeBoundingSphere();
        mesh.castShadow = layer === 'near';
        mesh.receiveShadow = layer === 'near';
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        group.add(mesh);
      }
    }
    group.matrixAutoUpdate = false;
    return { group, geometries };
  }
}

export function generateCity(materials: Materials, options: CityOptions): City {
  const builder = new CityBuilder(options);
  builder.build();
  const { group, geometries } = builder.toGroup(materials);
  return {
    group,
    dispose() {
      for (const child of group.children) {
        if (child instanceof THREE.InstancedMesh) child.dispose();
      }
      for (const g of geometries) g.dispose();
      group.clear();
      group.removeFromParent();
    },
  };
}
