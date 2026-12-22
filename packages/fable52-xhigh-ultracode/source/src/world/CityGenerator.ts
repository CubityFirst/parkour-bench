/**
 * Background city: the non-playable skyline around and below the route (towers, mid-rise
 * blocks, rooftop clutter, the street far below). Deterministic and collision-free.
 *
 * The city is laid out on a street grid whose phase is chosen so that streets avoid the
 * playable buildings. Heights follow the distance to the route: a field of lower rooftops
 * next to it (the player looks down across them and into the street canyons), rising into
 * a skyline further out, with three composed landmarks. Everything snaps to the facade
 * module so window bays and storeys line up with building edges.
 *
 * It is composed rather than scattered: quarters are built mostly of one stone, the lots of a
 * block keep close to one cornice line and leave room for a single tower, and every building
 * takes one of a few massings in one of a few tones of its material.
 *
 * Draw calls: two merged groups (near = in reach of the sun's shadow map, far = no shadows)
 * with one mesh per material each, plus one instanced mesh per kind of small prop.
 *
 * The sun's shadow map only covers the roofs around the player; the dusk of the street canyons
 * is shaded by the materials from the height above the street (`setStreetCanyons`).
 */
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildMergedMeshes, disposeGroup } from './LevelMeshBuilder';
import { setStreetCanyons } from './Lighting';
import { DEFAULT_SUN_DIRECTION } from './Sky';
import type { BuildMergedMeshes, Footprint, LevelBlueprint, MaterialKey, MaterialLibrary, Part } from './types';

const CITY_SEED = 0x51a7e11d;

// --- zones, measured as horizontal distance from the nearest playable building (metres) ---
/** Nothing is built closer to a playable building than this. */
const CLEAR_MARGIN = 9;
/** A player who misses a jump can drift this far before the kill plane catches them. */
const FALL_REACH = 34;
/** Within this distance every roof is 10..40 m below the route. */
const NEAR_FIELD_RADIUS = 60;
/** Nothing rises above the route within this distance (clear sight lines along the path). */
const TOWER_FREE_RADIUS = 80;
/** Buildings within this distance cast and receive the sun's shadow map. */
const SHADOW_RADIUS = 130;
/** Roofs within this distance get parapets and rooftop equipment. */
const ROOF_DETAIL_RADIUS = 260;
/** Street furniture (vehicles, road markings) is only worth drawing this close. */
const STREET_DETAIL_RADIUS = 240;
const PAVEMENT_RADIUS = 700;
/** Beyond this the haze has swallowed everything. */
const CITY_RADIUS = 1300;
/** The ground reaches far past the last building so its edge is lost in the haze. */
const GROUND_MARGIN = 2600;

// --- street grid (metres; every value is a multiple of the 4 m facade module) ---
const BLOCKS_X = [52, 44, 56, 48];
const STREETS_X = [16, 16, 16, 24];
const BLOCKS_Z = [64, 56, 72];
const STREETS_Z = [16, 24, 16];
const SIDEWALK = 4;
const MIN_LOT_SIDE = 12;
const PAVEMENT_HEIGHT = 0.4;
const LANE_WIDTH = 3.5;

// --- roofs ---
const PARAPET_THICKNESS = 0.4;
const PARAPET_HEIGHT = 0.9;
const ROOF_SLAB = 0.4;
/** Beyond the shadowed zone a roof is one deck slab raised this far: the wall's own top shows around it as the coping. */
const FAR_DECK_RISE = 0.15;
/** Height of the tallest water tank above its roof deck (stand, drum and conical roof). */
const TALLEST_TANK = 8;

// --- towers ---
/** A crowned tower ends in a plant floor one storey high: set in this far, under a roof slab this thick. */
const CROWN_RECESS = 1.2;
const CROWN_SLAB = 0.8;
/** Past this distance a tower is a silhouette in the haze: no crown, fewer steps. */
const TOWER_DETAIL_RADIUS = 650;
/** How far above the route a tower must rise to be round, as a share of the hero tower's rise. */
const DRUM_MIN_RISE = 0.3;

// --- materials and tones ---
type Facade = 'facadeIvory' | 'facadeSand' | 'facadeConcrete';
/** Linear-light RGB multiplier on a material's colour (`Part.tint`). */
type Tone = readonly [number, number, number];

/**
 * What the three kinds of quarter are mostly built of (weights): old sandstone streets, the
 * rendered ivory city, the concrete office quarter. Neighbours relate, quarters differ.
 */
const QUARTERS: ReadonlyArray<ReadonlyArray<readonly [Facade, number]>> = [
  [
    ['facadeSand', 6],
    ['facadeIvory', 2.5],
    ['facadeConcrete', 1],
  ],
  [
    ['facadeIvory', 6],
    ['facadeSand', 2],
    ['facadeConcrete', 1.5],
  ],
  [
    ['facadeConcrete', 5],
    ['facadeIvory', 3],
    ['facadeSand', 1],
  ],
];

/** The tones each facade material comes in: one material, a street of different buildings. */
const FACADE_TONES: Record<Facade, readonly Tone[]> = {
  facadeIvory: [
    [1, 1, 1],
    [1, 1, 1],
    [0.88, 0.85, 0.8],
    [0.78, 0.78, 0.78],
    [0.94, 0.88, 0.76],
  ],
  facadeSand: [
    [1, 1, 1],
    [0.84, 0.82, 0.78],
    [1.1, 1.02, 0.9],
    [0.74, 0.71, 0.69],
  ],
  facadeConcrete: [
    [1, 1, 1],
    [0.8, 0.8, 0.82],
    [1.15, 1.12, 1.08],
    [0.68, 0.68, 0.7],
  ],
};
/** Curtain walls only vary a little: their look is the reflection. */
const GLASS_TONES: readonly Tone[] = [
  [1, 1, 1],
  [0.9, 0.9, 0.9],
  [0.8, 0.8, 0.8],
];

interface Deck {
  material: MaterialKey;
  tone: Tone;
}

/**
 * Roof decks, from fresh membrane to old bitumen (weights). Most are weathered: the bright,
 * clean roofs are the route's own, and they have to stand out from above.
 */
const DECKS: ReadonlyArray<readonly [Deck, number]> = [
  [{ material: 'roof', tone: [1, 1, 1] }, 0.6],
  [{ material: 'roof', tone: [0.76, 0.74, 0.7] }, 2.5],
  [{ material: 'roof', tone: [0.58, 0.57, 0.55] }, 2.2],
  [{ material: 'paver', tone: [0.85, 0.8, 0.72] }, 2],
  [{ material: 'concrete', tone: [1, 1, 1] }, 2],
  [{ material: 'concrete', tone: [0.62, 0.62, 0.64] }, 2.2],
  [{ material: 'concrete', tone: [0.4, 0.4, 0.43] }, 1.6],
];
/** The recessed plant floor of a crown lies in shadow behind its louvres; a plant room on the roof is merely grey. */
const PLANT_FLOOR_TONE: Tone = [0.34, 0.34, 0.36];
const PLANT_ROOM_TONE: Tone = [0.62, 0.62, 0.64];

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface Span {
  min: number;
  max: number;
}

interface StreetAxis {
  blocks: Span[];
  streets: Span[];
}

type Random = () => number;

const width = (rect: Rect): number => rect.maxX - rect.minX;
const depth = (rect: Rect): number => rect.maxZ - rect.minZ;
const area = (rect: Rect): number => width(rect) * depth(rect);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function inset(rect: Rect, amount: number): Rect {
  return { minX: rect.minX + amount, maxX: rect.maxX - amount, minZ: rect.minZ + amount, maxZ: rect.maxZ - amount };
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Deterministic random numbers (mulberry32). */
function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Well-mixed 32-bit hash of an integer grid cell. */
function hashCell(x: number, z: number): number {
  let hash = Math.imul(Math.round(x), 0x27d4eb2d) ^ Math.imul(Math.round(z), 0x165667b1) ^ CITY_SEED;
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/** Smooth value noise, 0..1, one lattice cell per unit. */
function smoothNoise(x: number, z: number): number {
  const cellX = Math.floor(x);
  const cellZ = Math.floor(z);
  const tx = smoothstep(0, 1, x - cellX);
  const tz = smoothstep(0, 1, z - cellZ);
  const corner = (dx: number, dz: number): number => hashCell(cellX + dx, cellZ + dz) / 4294967296;
  return lerp(lerp(corner(0, 0), corner(1, 0), tx), lerp(corner(0, 1), corner(1, 1), tx), tz);
}

function pickWeighted<T>(random: Random, options: ReadonlyArray<readonly [T, number]>): T {
  let total = 0;
  for (const option of options) total += option[1];
  let roll = random() * total;
  for (const option of options) {
    roll -= option[1];
    if (roll < 0) return option[0];
  }
  return options[options.length - 1][0];
}

function pick<T>(random: Random, options: readonly T[]): T {
  return options[Math.floor(random() * options.length)];
}

function boxPart(mat: MaterialKey, rect: Rect, minY: number, maxY: number, tint?: Tone): Part {
  const part: Part = {
    shape: 'box',
    x: (rect.minX + rect.maxX) / 2,
    y: (minY + maxY) / 2,
    z: (rect.minZ + rect.maxZ) / 2,
    sx: width(rect),
    sy: maxY - minY,
    sz: depth(rect),
    mat,
  };
  if (tint) part.tint = tint;
  return part;
}

/** An upright drum filling `rect`. */
function drumPart(mat: MaterialKey, rect: Rect, minY: number, maxY: number, tint?: Tone): Part {
  return { ...boxPart(mat, rect, minY, maxY, tint), shape: 'cylinder' };
}

/** The playable buildings, as the city sees them: something to keep clear of and to stay below. */
class Route {
  readonly footprints: readonly Footprint[];

  constructor(blueprint: LevelBlueprint) {
    const { bounds } = blueprint;
    this.footprints =
      blueprint.buildings.length > 0
        ? blueprint.buildings
        : [{ minX: bounds.minX, maxX: bounds.maxX, minZ: bounds.minZ, maxZ: bounds.maxZ, topY: blueprint.spawn.y }];
  }

  private static gap(rect: Rect, footprint: Footprint): number {
    const dx = Math.max(0, footprint.minX - rect.maxX, rect.minX - footprint.maxX);
    const dz = Math.max(0, footprint.minZ - rect.maxZ, rect.minZ - footprint.maxZ);
    return Math.hypot(dx, dz);
  }

  /** Horizontal distance from a rectangle to the nearest playable building. */
  distanceTo(rect: Rect): number {
    let nearest = Infinity;
    for (const footprint of this.footprints) nearest = Math.min(nearest, Route.gap(rect, footprint));
    return nearest;
  }

  distanceToPoint(x: number, z: number): number {
    return this.distanceTo({ minX: x, maxX: x, minZ: z, maxZ: z });
  }

  /**
   * Height of the route next to a rectangle: the lowest roof among the playable buildings that
   * are about as close as the closest one, so a city roof beside a step in the route stays
   * below both levels.
   */
  roofLineNear(rect: Rect): number {
    const reach = this.distanceTo(rect) + 45;
    let lowest = Infinity;
    for (const footprint of this.footprints) {
      if (Route.gap(rect, footprint) <= reach) lowest = Math.min(lowest, footprint.topY);
    }
    return lowest;
  }
}

type PropShape = 'box' | 'tank' | 'paint';
/** Roof props are in reach of the sun's shadow map; street props lie far below it and never cast. */
type PropLayer = 'roof' | 'street';

interface PropBatch {
  shape: PropShape;
  material: MaterialKey;
  layer: PropLayer;
  /** Sixteen matrix elements per instance. */
  matrices: number[];
}

/** Collects the transforms of small repeated props; each (shape, material, layer) becomes one instanced mesh. */
class PropBatches {
  private readonly batches = new Map<string, PropBatch>();
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();
  private readonly euler = new Euler();

  private add(shape: PropShape, material: MaterialKey, layer: PropLayer, tiltX: number, tiltZ: number): void {
    const key = `${layer}:${shape}:${material}`;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { shape, material, layer, matrices: [] };
      this.batches.set(key, batch);
    }
    this.rotation.setFromEuler(this.euler.set(tiltX, 0, tiltZ));
    this.matrix.compose(this.position, this.rotation, this.scale);
    for (const element of this.matrix.elements) batch.matrices.push(element);
  }

  /** A box given by its centre and full size, optionally leaning about the X or Z axis. */
  box(material: MaterialKey, x: number, y: number, z: number, sx: number, sy: number, sz: number, tiltX = 0, tiltZ = 0): void {
    this.position.set(x, y, z);
    this.scale.set(sx, sy, sz);
    this.add('box', material, 'roof', tiltX, tiltZ);
  }

  /** A box down at street level (vehicles): drawn without shadows. */
  streetBox(material: MaterialKey, x: number, y: number, z: number, sx: number, sy: number, sz: number): void {
    this.position.set(x, y, z);
    this.scale.set(sx, sy, sz);
    this.add('box', material, 'street', 0, 0);
  }

  /** Road paint: a flat rectangle lying at height `y`. There are thousands, so each is two triangles, not a box. */
  roadPaint(x: number, y: number, z: number, sx: number, sz: number): void {
    this.position.set(x, y, z);
    this.scale.set(sx, 1, sz);
    this.add('paint', 'plaster', 'street', 0, 0);
  }

  /** A timber water tank standing on `baseY`. */
  tank(x: number, baseY: number, z: number, diameter: number, height: number): void {
    this.position.set(x, baseY, z);
    this.scale.set(diameter, height, diameter);
    this.add('tank', 'wood', 'roof', 0, 0);
  }

  /**
   * The geometries carry no vertex colours: the library's materials then read white (no baked
   * occlusion), and the dusk of the street canyons is shaded per pixel like everywhere else.
   */
  build(materials: MaterialLibrary): InstancedMesh[] {
    const geometries: Record<PropShape, BufferGeometry> = {
      box: new BoxGeometry(1, 1, 1),
      tank: createTankGeometry(),
      paint: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    };
    const meshes: InstancedMesh[] = [];
    for (const batch of this.batches.values()) {
      const count = batch.matrices.length / 16;
      // A copy of its own: the shared material is on ordinary meshes, see `MaterialLibrary.copy`.
      const mesh = new InstancedMesh(geometries[batch.shape], materials.copy(batch.material), count);
      mesh.name = `city-props-${batch.layer}-${batch.shape}-${batch.material}`;
      mesh.instanceMatrix.array.set(batch.matrices);
      mesh.computeBoundingSphere();
      mesh.castShadow = batch.layer === 'roof';
      mesh.receiveShadow = batch.layer === 'roof';
      mesh.matrixAutoUpdate = false;
      meshes.push(mesh);
    }
    for (const geometry of Object.values(geometries)) {
      if (!meshes.some((mesh) => mesh.geometry === geometry)) geometry.dispose();
    }
    return meshes;
  }
}

/** Unit water tank: a drum from y = 0 to 1 under a shallow conical roof. */
function createTankGeometry(): BufferGeometry {
  const drum = new CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0);
  const roof = new ConeGeometry(0.56, 0.24, 14).translate(0, 1.12, 0);
  const tank = mergeGeometries([drum, roof]);
  drum.dispose();
  roof.dispose();
  return tank;
}

interface CityPlan {
  /** Close enough to the route to cast and receive the sun's shadow map. */
  near: Part[];
  /** Everything else: lit by the sun, but outside the shadow map's reach. */
  far: Part[];
  props: PropBatches;
}

/** The surroundings of a landmark, where the rest of the city stays low so the landmark stands clear. */
interface Precinct {
  x: number;
  z: number;
  radius: number;
  /** Highest roof allowed inside the precinct (world Y). */
  ceiling: number;
}

/** A strip of city kept low between a viewpoint on the route and a landmark, so it is seen from its base up. */
interface SightLine {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  halfWidth: number;
}

/** What the lots of one block have in common. */
interface BlockCharacter {
  /** The facade materials its buildings are drawn from (weights). */
  stones: ReadonlyArray<readonly [Facade, number]>;
  /** 0..1: how far below the top of the range of heights its surroundings allow the block's cornice line lies. */
  cornice: number;
}

/** What every volume of one low-rise building shares. */
interface LowRise {
  parts: Part[];
  /** Distance to the route: decides how much roof detail is worth building. */
  distance: number;
  facade: Facade;
  tone: Tone;
  deck: Deck;
  /** Height (world Y) the rooftop equipment has to stay under. */
  propCeiling: number;
  random: Random;
}

/** Nothing within this distance of the hero tower wears its bronze glass. */
const HERO_PRECINCT_RADIUS = 420;
/** Roofs inside a sight line may rise this far above the route. */
const SIGHT_LINE_RISE = 4;

class CityPlanner {
  private readonly near: Part[] = [];
  private readonly far: Part[] = [];
  private readonly props = new PropBatches();
  private readonly route: Route;
  private readonly streetY: number;
  private readonly killY: number;
  /** Ground reserved for the landmark towers. */
  private readonly sites: Rect[] = [];
  private readonly precincts: Precinct[] = [];
  private readonly sightLines: SightLine[] = [];
  /** Height of the landmark tower above the route; nothing else may come close to it. */
  private readonly heroRise: number;
  private heroX = 0;
  private heroZ = 0;

  constructor(
    private readonly blueprint: LevelBlueprint,
    /** Storey height and bay width of the facade materials: every edge snaps to it. */
    private readonly module: number,
  ) {
    this.route = new Route(blueprint);
    this.streetY = blueprint.streetY;
    this.killY = blueprint.killY;
    this.heroRise = clamp(1.8 * (blueprint.spawn.y - this.streetY), 110, 170);
  }

  plan(): CityPlan {
    const { bounds } = this.blueprint;
    const reach = CITY_RADIUS + 120;
    const gridX = this.layOutStreets(bounds.minX - reach, bounds.maxX + reach, BLOCKS_X, STREETS_X, 'x');
    const gridZ = this.layOutStreets(bounds.minZ - reach, bounds.maxZ + reach, BLOCKS_Z, STREETS_Z, 'z');

    this.addGround();
    this.addLandmarks();
    for (const blockX of gridX.blocks) {
      for (const blockZ of gridZ.blocks) {
        this.addBlock({ minX: blockX.min, maxX: blockX.max, minZ: blockZ.min, maxZ: blockZ.max });
      }
    }
    this.addStreetLife(gridX, gridZ);
    return { near: this.near, far: this.far, props: this.props };
  }

  // -------------------------------------------------------------------------------------------
  // Streets
  // -------------------------------------------------------------------------------------------

  private snap(value: number): number {
    return Math.round(value / this.module) * this.module;
  }

  private snapDown(value: number): number {
    return Math.floor(value / this.module) * this.module;
  }

  private snapUp(value: number): number {
    return Math.ceil(value / this.module) * this.module;
  }

  /**
   * Repeats the block / street pattern along one axis. The pattern is slid to the offset where
   * streets overlap the playable buildings least, so those stand on city blocks, not on roads.
   */
  private layOutStreets(from: number, to: number, blockSizes: number[], streetWidths: number[], axis: 'x' | 'z'): StreetAxis {
    let period = 0;
    for (let i = 0; i < blockSizes.length; i++) period += blockSizes[i] + streetWidths[i];

    const layOut = (phase: number, start: number, end: number): StreetAxis => {
      const result: StreetAxis = { blocks: [], streets: [] };
      let cursor = Math.floor(start / period) * period - period + phase;
      for (let i = 0; cursor < end; i++) {
        const blockEnd = cursor + blockSizes[i % blockSizes.length];
        const streetEnd = blockEnd + streetWidths[i % streetWidths.length];
        result.blocks.push({ min: cursor, max: blockEnd });
        result.streets.push({ min: blockEnd, max: streetEnd });
        cursor = streetEnd;
      }
      return result;
    };

    const { bounds } = this.blueprint;
    const low = axis === 'x' ? bounds.minX : bounds.minZ;
    const high = axis === 'x' ? bounds.maxX : bounds.maxZ;
    let bestPhase = 0;
    let bestCost = Infinity;
    for (let phase = 0; phase < period; phase += this.module) {
      let cost = 0;
      for (const street of layOut(phase, low - period, high + period).streets) {
        for (const footprint of this.route.footprints) {
          const min = (axis === 'x' ? footprint.minX : footprint.minZ) - SIDEWALK;
          const max = (axis === 'x' ? footprint.maxX : footprint.maxZ) + SIDEWALK;
          const across = axis === 'x' ? footprint.maxZ - footprint.minZ : footprint.maxX - footprint.minX;
          cost += Math.max(0, Math.min(max, street.max) - Math.max(min, street.min)) * across;
        }
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestPhase = phase;
      }
    }
    return layOut(bestPhase, from, to);
  }

  private addGround(): void {
    const { bounds } = this.blueprint;
    const ground: Rect = {
      minX: bounds.minX - GROUND_MARGIN,
      maxX: bounds.maxX + GROUND_MARGIN,
      minZ: bounds.minZ - GROUND_MARGIN,
      maxZ: bounds.maxZ + GROUND_MARGIN,
    };
    this.far.push(boxPart('street', ground, this.streetY - 2, this.streetY));
    // The playable buildings rise from paved plots of their own, wherever the grid put the roads.
    for (const footprint of this.route.footprints) {
      const plot = inset(footprint, -SIDEWALK);
      this.far.push(boxPart('paver', plot, this.streetY, this.streetY + PAVEMENT_HEIGHT + 0.1));
    }
  }

  private addStreetLife(gridX: StreetAxis, gridZ: StreetAxis): void {
    const { bounds } = this.blueprint;
    const random = createRandom(CITY_SEED ^ 0x7ac0);
    const detailed: Rect = {
      minX: bounds.minX - STREET_DETAIL_RADIUS,
      maxX: bounds.maxX + STREET_DETAIL_RADIUS,
      minZ: bounds.minZ - STREET_DETAIL_RADIUS,
      maxZ: bounds.maxZ + STREET_DETAIL_RADIUS,
    };
    // Streets run along one axis and are crossed by the streets of the other one.
    this.addStreetsAlong('z', gridX.streets, gridZ.streets, detailed, random);
    this.addStreetsAlong('x', gridZ.streets, gridX.streets, detailed, random);
  }

  /** Road markings and traffic for every street running along `axis`. */
  private addStreetsAlong(axis: 'x' | 'z', streets: Span[], crossings: Span[], detailed: Rect, random: Random): void {
    const alongMin = axis === 'z' ? detailed.minZ : detailed.minX;
    const alongMax = axis === 'z' ? detailed.maxZ : detailed.maxX;
    const acrossMin = axis === 'z' ? detailed.minX : detailed.minZ;
    const acrossMax = axis === 'z' ? detailed.maxX : detailed.maxZ;
    // Paint is a film, lifted just far enough off the asphalt for the depth buffer to tell the two apart from the roofs.
    const paintY = this.streetY + 0.18;

    /** Hands the world rectangle of something given in along / across street coordinates to `add`, unless it is too far away to be seen. */
    const place = (along: number, across: number, length: number, breadth: number, add: (x: number, z: number, sx: number, sz: number) => void): void => {
      const x = axis === 'z' ? across : along;
      const z = axis === 'z' ? along : across;
      const distance = this.route.distanceToPoint(x, z);
      // Not on the plots of the playable buildings, and not beyond the point where it would be a speck.
      if (distance < SIDEWALK + 2 || distance > STREET_DETAIL_RADIUS) return;
      add(x, z, axis === 'z' ? breadth : length, axis === 'z' ? length : breadth);
    };
    const paint = (x: number, z: number, sx: number, sz: number): void => this.props.roadPaint(x, paintY, z, sx, sz);
    const inCrossing = (along: number, margin: number): boolean =>
      crossings.some((crossing) => along > crossing.min - margin && along < crossing.max + margin);

    for (const street of streets) {
      if (street.max < acrossMin || street.min > acrossMax) continue;
      const centre = (street.min + street.max) / 2;
      const streetWidth = street.max - street.min;
      const lanes = Math.round((streetWidth - 2) / LANE_WIDTH);

      // Dashed lane dividers, stopping short of every junction.
      for (let divider = 1; divider < lanes; divider++) {
        const across = centre + (divider - lanes / 2) * LANE_WIDTH;
        for (let along = this.snap(alongMin); along < alongMax; along += 11) {
          if (!inCrossing(along, 7)) place(along, across, 4, 0.4, paint);
        }
      }

      // Zebra crossings on both sides of every junction.
      for (const crossing of crossings) {
        if (crossing.max < alongMin || crossing.min > alongMax) continue;
        for (const along of [crossing.min - 3, crossing.max + 3]) {
          for (let across = street.min + 2.2; across < street.max - 1.6; across += 1.3) {
            place(along, across, 3.2, 0.6, paint);
          }
        }
      }

      // Kerb lanes are lined with parked vehicles; the lanes between them carry sparse traffic.
      for (let lane = 0; lane < lanes; lane++) {
        const kerbLane = lane === 0 || lane === lanes - 1;
        const across = centre + (lane + 0.5 - lanes / 2) * LANE_WIDTH;
        let along = alongMin + random() * 30;
        while (along < alongMax) {
          const bus = random() < 0.08;
          const van = !bus && random() < 0.18;
          const length = bus ? 11.5 : van ? 5.6 : lerp(4.1, 4.9, random());
          const breadth = bus ? 2.6 : van ? 2.1 : 1.85;
          const height = bus ? 3.1 : van ? 2.3 : lerp(1.4, 1.7, random());
          // Light or dark paintwork: from the roofs a vehicle is a fleck of either.
          const body: MaterialKey = random() < 0.55 ? 'metal' : 'metalDark';
          if (!inCrossing(along, length / 2 + 5)) {
            place(along, across, length, breadth, (x, z, sx, sz) => this.props.streetBox(body, x, this.streetY + height / 2, z, sx, height, sz));
          }
          along += length + (kerbLane ? lerp(0.8, 16, random() ** 2) : lerp(7, 70, random()));
        }
      }
    }
  }

  // -------------------------------------------------------------------------------------------
  // Blocks and lots
  // -------------------------------------------------------------------------------------------

  private addBlock(block: Rect): void {
    const distance = this.route.distanceTo(block);
    if (distance > CITY_RADIUS) return;
    const random = createRandom(hashCell(block.minX, block.minZ));
    if (distance < PAVEMENT_RADIUS) this.far.push(boxPart('paver', block, this.streetY, this.streetY + PAVEMENT_HEIGHT));
    // Gaps in the far rings keep the horizon from closing into a wall.
    if (distance > 800 && random() < 0.25) return;

    const lotCount = distance < 330 ? 2 + Math.floor(random() * 3) : distance < 650 ? 1 + Math.floor(random() * 2) : 1;
    const lots = this.subdivide(inset(block, SIDEWALK), lotCount, random);
    let largest = lots[0];
    for (const lot of lots) if (area(lot) > area(largest)) largest = lot;
    // A block is one piece of city: built mostly of its quarter's stone, its lots keeping close to
    // one cornice line, and with room for a single tower, on its largest lot.
    const character: BlockCharacter = {
      stones: QUARTERS[CityPlanner.quarterAt((block.minX + block.maxX) / 2, (block.minZ + block.maxZ) / 2)],
      cornice: random(),
    };
    for (const lot of lots) {
      if (this.sites.some((site) => overlaps(lot, site))) continue;
      const fitted = this.fitBesideRoute(lot);
      if (fitted) this.addBuilding(fitted, character, lot === largest, random);
    }
  }

  /** The kind of quarter (an index into `QUARTERS`) a place belongs to: patches a few blocks across. */
  private static quarterAt(x: number, z: number): number {
    const noise = smoothNoise(x / 340 + 31.7, z / 340 - 12.3);
    return noise < 0.43 ? 0 : noise < 0.6 ? 1 : 2;
  }

  /** Splits a block into lots by repeatedly cutting the largest one across its longer side. */
  private subdivide(block: Rect, count: number, random: Random): Rect[] {
    const lots: Rect[] = [block];
    while (lots.length < count) {
      let index = 0;
      for (let i = 1; i < lots.length; i++) if (area(lots[i]) > area(lots[index])) index = i;
      const lot = lots[index];
      const alongX = width(lot) >= depth(lot);
      const length = alongX ? width(lot) : depth(lot);
      // Most neighbours share a party wall; now and then an alley separates them.
      const alley = random() < 0.3 ? this.module : 0;
      if (length < 2 * MIN_LOT_SIDE + alley) break;
      const cut = clamp(this.snap(length * lerp(0.36, 0.64, random())), MIN_LOT_SIDE, length - MIN_LOT_SIDE - alley);
      const first = { ...lot };
      const second = { ...lot };
      if (alongX) {
        first.maxX = lot.minX + cut;
        second.minX = first.maxX + alley;
      } else {
        first.maxZ = lot.minZ + cut;
        second.minZ = first.maxZ + alley;
      }
      lots.splice(index, 1, first, second);
    }
    return lots;
  }

  /** Trims a lot so it keeps `CLEAR_MARGIN` to every playable building; null when too little is left. */
  private fitBesideRoute(lot: Rect): Rect | null {
    let rect = lot;
    for (const footprint of this.route.footprints) {
      const keepOut = inset(footprint, -CLEAR_MARGIN);
      if (!overlaps(rect, keepOut)) continue;
      // Keep the largest piece on one side of the keep-out zone (edges stay on the module).
      const pieces: Rect[] = [
        { ...rect, maxX: this.snapDown(keepOut.minX) },
        { ...rect, minX: this.snapUp(keepOut.maxX) },
        { ...rect, maxZ: this.snapDown(keepOut.minZ) },
        { ...rect, minZ: this.snapUp(keepOut.maxZ) },
      ];
      let best: Rect | null = null;
      for (const piece of pieces) {
        if (Math.min(width(piece), depth(piece)) < MIN_LOT_SIDE) continue;
        if (!best || area(piece) > area(best)) best = piece;
      }
      if (!best) return null;
      rect = best;
    }
    return rect;
  }

  // -------------------------------------------------------------------------------------------
  // Buildings
  // -------------------------------------------------------------------------------------------

  /** 0..1: how much of a high-rise district a place is. Peaks around the landmark tower. */
  private district(x: number, z: number): number {
    const downtown = Math.exp(-((x - this.heroX) ** 2 + (z - this.heroZ) ** 2) / (2 * 190 ** 2));
    return Math.min(1, smoothNoise(x / 300, z / 300) * 0.85 + downtown * 0.6);
  }

  /**
   * How far above the route a tower may rise. The limit climbs with distance at 1:2, which
   * keeps every tower under a 27 degree sight line from the route: below the sun, so the
   * skyline never stands between the player and the light, and it rises like an amphitheatre.
   */
  private towerAllowance(distance: number, x: number, z: number): number {
    const slope = 0.5 * (distance - TOWER_FREE_RADIUS) + 8;
    const ceiling = lerp(140, 200, smoothstep(450, 900, distance));
    return Math.min(slope, ceiling) * lerp(0.5, 1, this.district(x, z));
  }

  /**
   * Highest roof the composed skyline allows at a place (world Y): under the ceiling of every
   * landmark precinct around it, and about level with the route inside a sight line.
   */
  private skylineCeiling(x: number, z: number, roofLine: number): number {
    let ceiling = Infinity;
    for (const precinct of this.precincts) {
      if (Math.hypot(x - precinct.x, z - precinct.z) < precinct.radius) ceiling = Math.min(ceiling, precinct.ceiling);
    }
    for (const line of this.sightLines) {
      const alongX = line.toX - line.fromX;
      const alongZ = line.toZ - line.fromZ;
      const t = clamp(((x - line.fromX) * alongX + (z - line.fromZ) * alongZ) / (alongX * alongX + alongZ * alongZ), 0, 1);
      const offset = Math.hypot(x - (line.fromX + alongX * t), z - (line.fromZ + alongZ * t));
      if (offset < line.halfWidth) ceiling = Math.min(ceiling, roofLine + SIGHT_LINE_RISE);
    }
    return ceiling;
  }

  /** `mayTower`: this lot is the one in its block that a tower may stand on. */
  private addBuilding(lot: Rect, block: BlockCharacter, mayTower: boolean, random: Random): void {
    const distance = this.route.distanceTo(lot);
    const roofLine = this.route.roofLineNear(lot);
    const x = (lot.minX + lot.maxX) / 2;
    const z = (lot.minZ + lot.maxZ) / 2;
    // Neighbours in a block end within a storey or two of each other.
    const level = clamp(block.cornice + (random() - 0.5) * 0.4, 0, 1);

    let top: number;
    let tower = false;
    if (distance < NEAR_FIELD_RADIUS) {
      top = roofLine - lerp(10, 40, level);
    } else if (distance < TOWER_FREE_RADIUS) {
      top = roofLine - lerp(6, 30, level);
    } else {
      const allowance = this.towerAllowance(distance, x, z);
      const towerChance =
        distance > TOWER_DETAIL_RADIUS
          ? 0.55
          : clamp(0.14 + (distance - TOWER_FREE_RADIUS) / 520, 0, 0.7) * (0.35 + 1.5 * this.district(x, z));
      if (mayTower && allowance >= 16 && random() < towerChance) {
        tower = true;
        top = roofLine + Math.max(12, allowance * lerp(0.3, 1, random() ** 1.5));
      } else {
        // The ordinary fabric of the city: mostly below the route, deeper and more varied far out.
        top = roofLine - lerp(distance > 350 ? -18 : -6, distance > 350 ? 56 : 46, level);
      }
    }
    // Around a landmark and in the sight lines toward it, roofs stay under a ceiling (at varied
    // heights, not as a plateau).
    const ceiling = this.skylineCeiling(x, z, roofLine);
    if (top > ceiling) {
      top = ceiling - lerp(0, 22, random());
      tower = tower && top >= roofLine + 12;
    }
    // A player who falls next to the route must be caught by the kill plane before reaching a roof.
    if (distance < FALL_REACH) top = Math.min(top, this.killY - 6);
    top = this.snapDown(top);
    if (top - this.streetY < 12) return;

    const stone = pickWeighted(random, block.stones);
    if (tower) {
      this.addTower(lot, top, distance, x, z, stone, random);
      return;
    }
    // Rooftop equipment must not undo the height limits above: close to the route nothing pokes
    // above it, and where a falling player passes nothing reaches up to the kill plane.
    let propCeiling = Infinity;
    if (distance < TOWER_FREE_RADIUS) propCeiling = roofLine - 3;
    if (distance < FALL_REACH) propCeiling = Math.min(propCeiling, this.killY - 1);
    this.addLowRise(lot, top, {
      parts: distance < SHADOW_RADIUS ? this.near : this.far,
      distance,
      facade: stone,
      tone: pick(random, FACADE_TONES[stone]),
      deck: pickWeighted(random, DECKS),
      propCeiling,
      random,
    });
  }

  /** The ordinary building of the city, in one of three massings: flat-topped, stepped back at the top, or two wings of unequal height. */
  private addLowRise(lot: Rect, top: number, building: LowRise): void {
    const { random } = building;
    const short = Math.min(width(lot), depth(lot));
    const long = Math.max(width(lot), depth(lot));
    const massing = pickWeighted(random, [
      ['flat', 5],
      ['steppedBack', short >= 5 * this.module ? 3 : 0],
      ['wings', long >= 2 * MIN_LOT_SIDE + this.module ? 3 : 0],
    ] as const);

    if (massing === 'steppedBack') {
      // The top storey or two stand back from the street behind a terrace; the plant goes on their roof.
      const storeys = random() < 0.6 ? 1 : 2;
      const recess = short >= 7 * this.module && random() < 0.5 ? 2 * this.module : this.module;
      const bodyTop = top - storeys * this.module;
      this.addVolume(building, lot, this.streetY, bodyTop, false);
      this.addVolume(building, inset(lot, recess), bodyTop, top, true);
    } else if (massing === 'wings') {
      // The lot is cut across its longer side and one wing stops a few storeys short of the other.
      const cut = clamp(this.snap(long * lerp(0.38, 0.62, random())), MIN_LOT_SIDE, long - MIN_LOT_SIDE);
      const first = { ...lot };
      const second = { ...lot };
      if (width(lot) >= depth(lot)) first.maxX = second.minX = lot.minX + cut;
      else first.maxZ = second.minZ = lot.minZ + cut;
      const storeys = Math.floor((top - this.streetY) / this.module);
      const drop = Math.min(1 + Math.floor(random() * 3), storeys - 2) * this.module;
      const firstIsLower = random() < 0.5;
      this.addVolume(building, first, this.streetY, firstIsLower ? top - drop : top, true);
      this.addVolume(building, second, this.streetY, firstIsLower ? top : top - drop, true);
    } else {
      this.addVolume(building, lot, this.streetY, top, true);
    }
  }

  /** One flat-roofed volume of a low-rise building: walls, roof edge, deck and (when `furnished`) rooftop equipment. */
  private addVolume(building: LowRise, rect: Rect, base: number, top: number, furnished: boolean): void {
    const { parts, distance, deck } = building;
    parts.push(boxPart(building.facade, rect, base, top, building.tone));
    if (distance > ROOF_DETAIL_RADIUS) return;

    const inner = inset(rect, PARAPET_THICKNESS);
    let deckY = top + FAR_DECK_RISE;
    if (distance < SHADOW_RADIUS) {
      // Parapet: a concrete coping around a recessed roof deck.
      const rimTop = top + PARAPET_HEIGHT;
      parts.push(
        boxPart('concrete', { ...rect, maxZ: inner.minZ }, top, rimTop),
        boxPart('concrete', { ...rect, minZ: inner.maxZ }, top, rimTop),
        boxPart('concrete', { ...inner, minX: rect.minX, maxX: inner.minX }, top, rimTop),
        boxPart('concrete', { ...inner, minX: inner.maxX, maxX: rect.maxX }, top, rimTop),
      );
      deckY = top + ROOF_SLAB;
    }
    parts.push(boxPart(deck.material, inner, top, deckY, deck.tone));
    if (!furnished) return;
    const density = distance < SHADOW_RADIUS ? 1 : 0.5;
    this.furnishRoof(inset(inner, 1.2), deckY, density, building.propCeiling - deckY, parts, building.random);
  }

  /**
   * A tower in one of four silhouettes: a shaft stepping in toward its top, a thin slab, a pair
   * of shafts of unequal height, or (rarely) a drum. `stone` is what its block is built of.
   */
  private addTower(lot: Rect, top: number, distance: number, x: number, z: number, stone: Facade, random: Random): void {
    const parts = distance < SHADOW_RADIUS ? this.near : this.far;
    const detailed = distance <= TOWER_DETAIL_RADIUS;
    // Glass is the exception in a city of stone, so the glass landmarks stay special. It only
    // appears outside the shadowed zone (which keeps that group to few materials), and bronze
    // glass keeps its distance from the hero tower.
    const nearHero = Math.hypot(x - this.heroX, z - this.heroZ) < HERO_PRECINCT_RADIUS;
    const material = pickWeighted<MaterialKey>(random, [
      [stone, 6.8],
      ['glassBronze', distance < SHADOW_RADIUS || nearHero ? 0 : 1.1],
      ['glassSmoke', distance < SHADOW_RADIUS ? 0 : 1.3],
    ]);
    const tone = pick(random, material === stone ? FACADE_TONES[stone] : GLASS_TONES);

    const short = Math.min(width(lot), depth(lot));
    const long = Math.max(width(lot), depth(lot));
    // A round tower is a minor landmark: only one that clears the skyline around it is built as a drum.
    const prominent = detailed && distance > ROOF_DETAIL_RADIUS && top > this.blueprint.spawn.y + DRUM_MIN_RISE * this.heroRise;
    const silhouette = pickWeighted(random, [
      ['shaft', 5],
      ['slab', long >= 9 * this.module ? 2.5 : 0],
      ['pair', long >= 8 * this.module && short >= 5 * this.module ? 2.5 : 0],
      ['drum', prominent && short >= 7 * this.module ? 1 : 0],
    ] as const);
    const solid = silhouette === 'drum' ? drumPart : boxPart;

    // The tower stands on part of the lot, optionally rising from a podium that fills it.
    let sizeX = Math.min(width(lot), this.snap(lerp(24, 40, random())));
    let sizeZ = Math.min(depth(lot), this.snap(lerp(24, 40, random())));
    if (silhouette === 'slab') {
      const thin = Math.min(short, this.snap(lerp(14, 20, random())));
      const broad = Math.min(long, this.snap(lerp(40, 56, random())));
      sizeX = width(lot) >= depth(lot) ? broad : thin;
      sizeZ = width(lot) >= depth(lot) ? thin : broad;
    } else if (silhouette === 'drum') {
      sizeX = sizeZ = Math.min(short, this.snap(lerp(28, 36, random())));
    } else if (silhouette === 'pair') {
      // Room for two shafts side by side along the longer side of the lot.
      if (width(lot) >= depth(lot)) sizeX = Math.min(width(lot), Math.max(sizeX, 8 * this.module));
      else sizeZ = Math.min(depth(lot), Math.max(sizeZ, 8 * this.module));
    }
    const offsetX = this.snap((width(lot) - sizeX) * random());
    const offsetZ = this.snap((depth(lot) - sizeZ) * random());
    let tier: Rect = {
      minX: lot.minX + offsetX,
      maxX: lot.minX + offsetX + sizeX,
      minZ: lot.minZ + offsetZ,
      maxZ: lot.minZ + offsetZ + sizeZ,
    };
    if (distance < 520 && area(lot) > area(tier) * 1.35) {
      const podiumTop = this.streetY + this.snap(lerp(10, 22, random()));
      parts.push(boxPart(stone, lot, this.streetY, podiumTop, pick(random, FACADE_TONES[stone])));
    }

    const height = top - this.streetY;
    if (silhouette === 'pair') {
      // The footprint is shared: the main shaft keeps the larger part, a slimmer companion stops lower beside it.
      const alongX = sizeX >= sizeZ;
      const share = this.snap((alongX ? sizeX : sizeZ) * lerp(0.56, 0.66, random()));
      const mainFirst = random() < 0.5;
      const main = { ...tier };
      let companion = { ...tier };
      if (alongX) {
        if (mainFirst) main.maxX = companion.minX = tier.minX + share;
        else main.minX = companion.maxX = tier.maxX - share;
        if (sizeZ >= 5 * this.module) companion = { ...companion, minZ: tier.minZ + this.module, maxZ: tier.maxZ - this.module };
      } else {
        if (mainFirst) main.maxZ = companion.minZ = tier.minZ + share;
        else main.minZ = companion.maxZ = tier.maxZ - share;
        if (sizeX >= 5 * this.module) companion = { ...companion, minX: tier.minX + this.module, maxX: tier.maxX - this.module };
      }
      parts.push(boxPart(material, companion, this.streetY, this.streetY + this.snap(height * lerp(0.6, 0.82, random())), tone));
      tier = main;
    }

    // The top storey of a crowned tower is its plant: a recessed floor in shadow under the roof
    // slab, or a plant room standing back from the edge.
    const crown = detailed
      ? pickWeighted(random, [
          ['slab', 4.5],
          ['plantRoom', 3],
          ['none', 2],
        ] as const)
      : 'none';
    const shaftTop = crown === 'none' ? top : top - this.module;

    // One to three tiers, each stepping in by one bay per side.
    const steps =
      silhouette === 'slab'
        ? 0
        : !detailed || silhouette !== 'shaft'
          ? random() < 0.5
            ? 0
            : 1
          : pickWeighted(random, [
              [0, 4],
              [1, 4],
              [2, 2],
            ]);
    let base = this.streetY;
    for (let step = 0; step <= steps; step++) {
      const last = step === steps || Math.min(width(tier), depth(tier)) < 4 * this.module;
      const tierTop = last ? shaftTop : this.snap(this.streetY + height * lerp(0.58, 0.8, (step + random() * 0.6) / steps));
      if (tierTop > base) parts.push(solid(material, tier, base, tierTop, tone));
      if (last) break;
      base = tierTop;
      tier = inset(tier, this.module);
    }
    if (crown === 'slab') {
      parts.push(
        solid('concrete', inset(tier, CROWN_RECESS), shaftTop, top - CROWN_SLAB, PLANT_FLOOR_TONE),
        solid('concrete', tier, top - CROWN_SLAB, top),
      );
    } else if (crown === 'plantRoom') {
      parts.push(solid('concrete', inset(tier, this.module), shaftTop, top, PLANT_ROOM_TONE));
    }

    if (distance > 200 && random() < 0.3) {
      const mast = lerp(12, 28, random());
      this.props.box('metalDark', (tier.minX + tier.maxX) / 2, top + mast / 2, (tier.minZ + tier.maxZ) / 2, 0.7, mast, 0.7);
    }
  }

  // -------------------------------------------------------------------------------------------
  // Rooftop equipment
  // -------------------------------------------------------------------------------------------

  /** Scatters plant and equipment over a roof deck, one item per cell of a coarse grid. */
  private furnishRoof(deck: Rect, deckY: number, density: number, headroom: number, parts: Part[], random: Random): void {
    if (width(deck) < 6 || depth(deck) < 6) return;
    const columns = width(deck) > 26 ? 3 : 2;
    const rows = depth(deck) > 26 ? 3 : 2;
    let stairHead = false;
    let tank = false;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        if (random() > density) continue;
        const cell = inset(
          {
            minX: lerp(deck.minX, deck.maxX, column / columns),
            maxX: lerp(deck.minX, deck.maxX, (column + 1) / columns),
            minZ: lerp(deck.minZ, deck.maxZ, row / rows),
            maxZ: lerp(deck.minZ, deck.maxZ, (row + 1) / rows),
          },
          0.8,
        );
        const kind = pickWeighted(random, [
          ['stairHead', stairHead ? 0 : 5],
          ['coolers', 4],
          ['chiller', 1.2],
          ['duct', 2],
          ['tank', tank || headroom < TALLEST_TANK || Math.min(width(cell), depth(cell)) < 5.5 ? 0 : 1.3],
          ['solar', 2],
          ['planter', 1.6],
          ['nothing', 2.4],
        ] as const);
        if (kind === 'stairHead') {
          stairHead = true;
          this.addStairHead(cell, deckY, headroom, parts, random);
        } else if (kind === 'coolers') {
          this.addCoolers(cell, deckY, random);
        } else if (kind === 'chiller') {
          this.addChiller(cell, deckY, random);
        } else if (kind === 'duct') {
          this.addDuct(cell, deckY, random);
        } else if (kind === 'tank') {
          tank = true;
          this.addWaterTank(cell, deckY, random);
        } else if (kind === 'solar') {
          this.addSolarArray(cell, deckY);
        } else if (kind === 'planter') {
          this.addPlanter(cell, deckY, random);
        }
      }
    }
  }

  /** A random position for something `sx` by `sz` inside a cell. */
  private static placeIn(cell: Rect, sx: number, sz: number, random: Random): { x: number; z: number } {
    return {
      x: lerp(cell.minX + sx / 2, cell.maxX - sx / 2, random()),
      z: lerp(cell.minZ + sz / 2, cell.maxZ - sz / 2, random()),
    };
  }

  /** Stair / lift head: a small concrete room, sometimes carrying an aerial. */
  private addStairHead(cell: Rect, deckY: number, headroom: number, parts: Part[], random: Random): void {
    const sx = Math.min(width(cell), lerp(3.2, 5.4, random()));
    const sz = Math.min(depth(cell), lerp(2.8, 4.6, random()));
    const height = Math.min(lerp(2.8, 4.2, random()), headroom);
    const { x, z } = CityPlanner.placeIn(cell, sx, sz, random);
    parts.push({ shape: 'box', x, y: deckY + height / 2, z, sx, sy: height, sz, mat: 'concrete' });
    if (random() < 0.4) {
      const mast = Math.min(lerp(5, 11, random()), headroom - height);
      // A stub of an aerial would look like a mistake: under tight headroom there is none.
      if (mast >= 3) this.props.box('metalDark', x + sx * 0.3, deckY + height + mast / 2, z - sz * 0.3, 0.16, mast, 0.16);
    }
  }

  /** A row of condenser units along the longer side of the cell. */
  private addCoolers(cell: Rect, deckY: number, random: Random): void {
    const alongX = width(cell) >= depth(cell);
    const length = alongX ? width(cell) : depth(cell);
    const count = Math.min(Math.floor(length / 2.9), 1 + Math.floor(random() * 4));
    if (count < 1 || Math.min(width(cell), depth(cell)) < 1.6) return;
    const across = lerp(0.25, 0.75, random());
    const start = (length - (count - 1) * 2.9) / 2;
    for (let i = 0; i < count; i++) {
      const along = start + i * 2.9;
      const x = alongX ? cell.minX + along : lerp(cell.minX, cell.maxX, across);
      const z = alongX ? lerp(cell.minZ, cell.maxZ, across) : cell.minZ + along;
      this.props.box('metal', x, deckY + 0.75, z, alongX ? 2.2 : 1.5, 1.3, alongX ? 1.5 : 2.2);
    }
  }

  /** One large chiller on a dark steel skid. */
  private addChiller(cell: Rect, deckY: number, random: Random): void {
    const sx = Math.min(width(cell), 4.6);
    const sz = Math.min(depth(cell), 2.6);
    const { x, z } = CityPlanner.placeIn(cell, sx, sz, random);
    this.props.box('metalDark', x, deckY + 0.15, z, sx + 0.3, 0.3, sz + 0.3);
    this.props.box('metal', x, deckY + 1.55, z, sx, 2.5, sz);
  }

  /** A duct run crossing the cell, with a riser at one end. */
  private addDuct(cell: Rect, deckY: number, random: Random): void {
    const alongX = width(cell) >= depth(cell);
    const length = (alongX ? width(cell) : depth(cell)) * lerp(0.7, 1, random());
    const { x, z } = CityPlanner.placeIn(cell, alongX ? length : 0.9, alongX ? 0.9 : length, random);
    this.props.box('metal', x, deckY + 0.75, z, alongX ? length : 0.9, 0.7, alongX ? 0.9 : length);
    const end = length / 2 - 0.45;
    this.props.box('metal', x + (alongX ? end : 0), deckY + 0.9, z + (alongX ? 0 : end), 0.9, 1.8, 0.9);
  }

  /** Timber water tank on a steel stand. */
  private addWaterTank(cell: Rect, deckY: number, random: Random): void {
    const diameter = lerp(3.2, 3.9, random());
    const { x, z } = CityPlanner.placeIn(cell, diameter, diameter, random);
    const stand = lerp(2, 2.8, random());
    const leg = diameter * 0.33;
    for (const dx of [-leg, leg]) {
      for (const dz of [-leg, leg]) this.props.box('metalDark', x + dx, deckY + stand / 2, z + dz, 0.22, stand, 0.22);
    }
    this.props.box('metalDark', x, deckY + stand, z, diameter * 0.86, 0.2, diameter * 0.86);
    this.props.tank(x, deckY + stand + 0.1, z, diameter, lerp(3.2, 4, random()));
  }

  /** Rows of photovoltaic panels, tilted toward the sun. */
  private addSolarArray(cell: Rect, deckY: number): void {
    // Rows run across the sun's bearing, so the whole array leans into the light.
    const rowsAlongX = Math.abs(DEFAULT_SUN_DIRECTION.z) >= Math.abs(DEFAULT_SUN_DIRECTION.x);
    const length = (rowsAlongX ? width(cell) : depth(cell)) - 0.6;
    const span = rowsAlongX ? depth(cell) : width(cell);
    const rows = Math.min(4, Math.floor(span / 2.2));
    if (length < 3 || rows < 1) return;
    const tilt = 0.42;
    const start = (span - (rows - 1) * 2.2) / 2;
    for (let row = 0; row < rows; row++) {
      const offset = start + row * 2.2;
      if (rowsAlongX) {
        const x = (cell.minX + cell.maxX) / 2;
        // Rotating about +X by a positive angle leans the panel's face toward +Z.
        this.props.box('solar', x, deckY + 0.75, cell.minZ + offset, length, 0.08, 1.5, tilt * Math.sign(DEFAULT_SUN_DIRECTION.z));
      } else {
        const z = (cell.minZ + cell.maxZ) / 2;
        // About +Z the sense is reversed: a positive angle leans the face toward -X.
        this.props.box('solar', cell.minX + offset, deckY + 0.75, z, 1.5, 0.08, length, 0, -tilt * Math.sign(DEFAULT_SUN_DIRECTION.x));
      }
    }
  }

  /** A raised bed of roof planting. */
  private addPlanter(cell: Rect, deckY: number, random: Random): void {
    const alongX = random() < 0.5;
    const sx = Math.min(width(cell), alongX ? lerp(4, 9, random()) : lerp(1.6, 3, random()));
    const sz = Math.min(depth(cell), alongX ? lerp(1.6, 3, random()) : lerp(4, 9, random()));
    const { x, z } = CityPlanner.placeIn(cell, sx, sz, random);
    this.props.box('foliage', x, deckY + 0.45, z, sx, 0.9, sz);
  }

  // -------------------------------------------------------------------------------------------
  // Landmarks
  // -------------------------------------------------------------------------------------------

  /**
   * Reserves a building site centred near (x, z), pushed away from the route until it is at
   * least `minDistance` from every playable building. Returns the site, edges on the module.
   */
  private claimSite(x: number, z: number, sizeX: number, sizeZ: number, minDistance: number): Rect {
    const { bounds } = this.blueprint;
    const centreX = (bounds.minX + bounds.maxX) / 2;
    const centreZ = (bounds.minZ + bounds.maxZ) / 2;
    let awayX = x - centreX;
    let awayZ = z - centreZ;
    const length = Math.hypot(awayX, awayZ) || 1;
    awayX /= length;
    awayZ /= length;

    let site: Rect = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
    for (let push = 0; push <= 600; push += 40) {
      const minX = this.snap(x + awayX * push - sizeX / 2);
      const minZ = this.snap(z + awayZ * push - sizeZ / 2);
      site = { minX, maxX: minX + sizeX, minZ, maxZ: minZ + sizeZ };
      if (this.route.distanceTo(site) >= minDistance) break;
    }
    // Neighbours keep a little air around a landmark.
    this.sites.push(inset(site, -3 * this.module));
    return site;
  }

  /**
   * The composed part of the skyline, placed for the views the route offers:
   *  - the bronze tower stands straight ahead of the spawn point (a touch off its axis), so the
   *    first thing the player sees is where the city peaks;
   *  - the stepped ziggurat is the backdrop of the finish, on the line of the final approach;
   *  - the smoked-glass pair stands off to the side the route ends on, where a route that turns
   *    runs toward it.
   * Each one gets a sight line: a strip of low roofs between its viewpoint and its base.
   */
  private addLandmarks(): void {
    const { spawn, finish, bounds, checkpoints } = this.blueprint;
    // Yaw 0 looks toward -Z and positive yaw turns left (three.js rotation.y).
    const forwardX = -Math.sin(spawn.yaw);
    const forwardZ = -Math.cos(spawn.yaw);
    const rightX = Math.cos(spawn.yaw);
    const rightZ = -Math.sin(spawn.yaw);
    const midX = (bounds.minX + bounds.maxX) / 2;
    const midZ = (bounds.minZ + bounds.maxZ) / 2;
    const halfX = (bounds.maxX - bounds.minX) / 2;
    const halfZ = (bounds.maxZ - bounds.minZ) / 2;
    // How far the playable area reaches from its centre along the spawn view and across it.
    const reachAhead = Math.abs(forwardX) * halfX + Math.abs(forwardZ) * halfZ;
    const reachAcross = Math.abs(rightX) * halfX + Math.abs(rightZ) * halfZ;
    const finishX = (finish.minX + finish.maxX) / 2;
    const finishZ = (finish.minZ + finish.maxZ) / 2;
    // The side of the spawn view the route ends on: +1 right, -1 left (right when it runs straight on).
    const side = (finishX - spawn.x) * rightX + (finishZ - spawn.z) * rightZ < -20 ? -1 : 1;

    // Heights are measured from the route, and each landmark keeps its neighbourhood well below
    // its own top (the second height), so all three stand clear of the skyline around them.
    const base = spawn.y;
    const rise = this.heroRise;

    const heroDistance = (midX - spawn.x) * forwardX + (midZ - spawn.z) * forwardZ + reachAhead + 300;
    const heroOffset = side * 0.07 * heroDistance;
    this.addHeroTower(
      spawn.x + forwardX * heroDistance + rightX * heroOffset,
      spawn.z + forwardZ * heroDistance + rightZ * heroOffset,
      base + rise,
      base + 0.5 * rise,
    );
    this.sightLines.push({ fromX: spawn.x, fromZ: spawn.z, toX: this.heroX, toZ: this.heroZ, halfWidth: 45 });

    // Beyond the finish, along the last stretch of the route. On a route that runs straight on
    // that is where the bronze tower already stands: the ziggurat then moves out to the far side.
    const approachFrom = checkpoints.length > 0 ? checkpoints[checkpoints.length - 1].respawn : spawn;
    const approachLength = Math.hypot(finishX - approachFrom.x, finishZ - approachFrom.z) || 1;
    let zigguratX = finishX + ((finishX - approachFrom.x) / approachLength) * 300;
    let zigguratZ = finishZ + ((finishZ - approachFrom.z) / approachLength) * 300;
    if (Math.hypot(zigguratX - this.heroX, zigguratZ - this.heroZ) < 400) {
      zigguratX = midX - rightX * side * (reachAcross + 210);
      zigguratZ = midZ - rightZ * side * (reachAcross + 210);
    }
    const ziggurat = this.addZiggurat(zigguratX, zigguratZ, base + 0.5 * rise, base + 0.08 * rise);
    this.sightLines.push({ fromX: approachFrom.x, fromZ: approachFrom.z, toX: ziggurat.x, toZ: ziggurat.z, halfWidth: 60 });

    // The pair goes to the finish side, unless the ziggurat took that side: then to the other one.
    let pairSide = side;
    if (Math.hypot(midX + rightX * side * (reachAcross + 250) - ziggurat.x, midZ + rightZ * side * (reachAcross + 250) - ziggurat.z) < 400) {
      pairSide = -side;
    }
    // Seen from the route the two towers must stand side by side: the pair lines up along the spawn view.
    const pair = this.addTwinTowers(
      midX + rightX * pairSide * (reachAcross + 250),
      midZ + rightZ * pairSide * (reachAcross + 250),
      Math.abs(forwardX) > Math.abs(forwardZ),
      base + 0.72 * rise,
      base + 0.34 * rise,
    );
    this.sightLines.push({ fromX: midX, fromZ: midZ, toX: pair.x, toZ: pair.z, halfWidth: 45 });
  }

  /** Slender bronze-glass tower: three stepped tiers, dark corner fins and a crown with a spire. */
  private addHeroTower(x: number, z: number, top: number, neighbourCeiling: number): void {
    const module = this.module;
    const site = this.claimSite(x, z, 14 * module, 14 * module, 220);
    const centreX = (site.minX + site.maxX) / 2;
    const centreZ = (site.minZ + site.maxZ) / 2;
    this.heroX = centreX;
    this.heroZ = centreZ;
    this.precincts.push({ x: centreX, z: centreZ, radius: HERO_PRECINCT_RADIUS, ceiling: neighbourCeiling });
    const height = this.snap(top - this.streetY);
    const tiers = [
      { half: 3.5 * module, from: 0, to: 0.68 },
      { half: 2.5 * module, from: 0.68, to: 0.88 },
      { half: 1.5 * module, from: 0.88, to: 1 },
    ];

    this.far.push(boxPart('facadeSand', site, this.streetY, this.streetY + 4 * module));
    for (const tier of tiers) {
      const rect: Rect = { minX: centreX - tier.half, maxX: centreX + tier.half, minZ: centreZ - tier.half, maxZ: centreZ + tier.half };
      const base = this.streetY + this.snap(height * tier.from);
      const tierTop = this.streetY + this.snap(height * tier.to);
      this.far.push(boxPart('glassBronze', rect, base, tierTop));
      // Dark fins stand proud of every corner and overshoot the tier, drawing the tower's lines.
      const finHeight = tierTop - base + 1.5 * module;
      for (const dx of [-tier.half, tier.half]) {
        for (const dz of [-tier.half, tier.half]) {
          this.props.box('metalDark', centreX + dx, base + finHeight / 2, centreZ + dz, 1.6, finHeight, 1.6);
        }
      }
    }

    // Crown: an open lantern of blades around a two-stage spire.
    const crownBase = this.streetY + height;
    const crownHalf = 1.5 * module;
    const bladeHeight = 4 * module;
    for (const offset of [-crownHalf / 3, crownHalf / 3]) {
      for (const side of [-crownHalf, crownHalf]) {
        this.props.box('metalDark', centreX + offset, crownBase + bladeHeight / 2, centreZ + side, 0.9, bladeHeight, 0.9);
        this.props.box('metalDark', centreX + side, crownBase + bladeHeight / 2, centreZ + offset, 0.9, bladeHeight, 0.9);
      }
    }
    this.props.box('metalDark', centreX, crownBase + bladeHeight, centreZ, 2 * crownHalf + 1.6, 0.9, 2 * crownHalf + 1.6);
    this.props.box('metalDark', centreX, crownBase + 3.5 * module, centreZ, 2.6, 7 * module, 2.6);
    this.props.box('metalDark', centreX, crownBase + 9.5 * module, centreZ, 1.1, 5 * module, 1.1);
  }

  /**
   * Two smoked-glass towers of slightly different height on a shared podium, linked by a sky
   * bridge. They line up along the X axis (`alongX`) or the Z axis. Returns the centre of the pair.
   */
  private addTwinTowers(x: number, z: number, alongX: boolean, top: number, neighbourCeiling: number): { x: number; z: number } {
    const module = this.module;
    const site = this.claimSite(x, z, (alongX ? 26 : 12) * module, (alongX ? 12 : 26) * module, 200);
    const centreX = (site.minX + site.maxX) / 2;
    const centreZ = (site.minZ + site.maxZ) / 2;
    this.precincts.push({ x: centreX, z: centreZ, radius: 230, ceiling: neighbourCeiling });
    const half = 4 * module;
    const spacing = 7 * module;
    const podiumTop = this.streetY + 3 * module;
    this.far.push(boxPart('facadeConcrete', site, this.streetY, podiumTop));

    const heights = [this.snap(top - this.streetY), this.snap((top - this.streetY) * 0.88)];
    [-1, 1].forEach((end, index) => {
      const towerX = centreX + (alongX ? end * spacing : 0);
      const towerZ = centreZ + (alongX ? 0 : end * spacing);
      const height = heights[index];
      const shaft: Rect = { minX: towerX - half, maxX: towerX + half, minZ: towerZ - half, maxZ: towerZ + half };
      const shoulder = this.streetY + height - 4 * module;
      this.far.push(boxPart('glassSmoke', shaft, podiumTop, shoulder));
      this.far.push(boxPart('glassSmoke', inset(shaft, module), shoulder, this.streetY + height));
      this.props.box('metalDark', towerX, this.streetY + height + 9, towerZ, 0.8, 18, 0.8);
    });

    // The bridge spans the gap between the two shafts.
    const bridgeY = this.streetY + this.snap(heights[1] * 0.56);
    const reach = spacing - half;
    const bridge: Rect = {
      minX: centreX - (alongX ? reach : module),
      maxX: centreX + (alongX ? reach : module),
      minZ: centreZ - (alongX ? module : reach),
      maxZ: centreZ + (alongX ? module : reach),
    };
    this.far.push(boxPart('glassSmoke', bridge, bridgeY, bridgeY + 2 * module));
    return { x: centreX, z: centreZ };
  }

  /** Stepped ivory ziggurat: six receding terraces with planted edges under a small pavilion. Returns its centre. */
  private addZiggurat(x: number, z: number, top: number, neighbourCeiling: number): { x: number; z: number } {
    const module = this.module;
    const tierCount = 6;
    const baseHalf = 14 * module;
    const site = this.claimSite(x, z, 2 * baseHalf, 2 * baseHalf, 150);
    const centreX = (site.minX + site.maxX) / 2;
    const centreZ = (site.minZ + site.maxZ) / 2;
    this.precincts.push({ x: centreX, z: centreZ, radius: 260, ceiling: neighbourCeiling });
    const pavilionHeight = 2 * module;
    const tierHeight = Math.max(module, this.snapDown((top - pavilionHeight - this.streetY) / tierCount));

    let base = this.streetY;
    for (let tier = 0; tier < tierCount; tier++) {
      const half = baseHalf - tier * 2 * module;
      const rect: Rect = { minX: centreX - half, maxX: centreX + half, minZ: centreZ - half, maxZ: centreZ + half };
      this.far.push(boxPart('facadeIvory', rect, base, base + tierHeight));
      base += tierHeight;
      // A planted strip along every edge of the terrace this tier leaves in front of the next one.
      const strip = half - 1.6;
      const run = 2 * half - 2 * module;
      for (const side of [-strip, strip]) {
        this.props.box('foliage', centreX, base + 0.5, centreZ + side, run, 1, 2);
        this.props.box('foliage', centreX + side, base + 0.5, centreZ, 2, 1, run);
      }
    }
    const pavilion: Rect = { minX: centreX - 2 * module, maxX: centreX + 2 * module, minZ: centreZ - 2 * module, maxZ: centreZ + 2 * module };
    this.far.push(boxPart('facadeIvory', pavilion, base, base + pavilionHeight));
    this.props.box('metalDark', centreX, base + pavilionHeight + 7, centreZ, 0.7, 14, 0.7);
    return { x: centreX, z: centreZ };
  }
}

export interface CityOptions {
  /** Replaces `buildMergedMeshes`, so the layout can be built and inspected without the level mesh builder. */
  mergeParts?: BuildMergedMeshes;
}

/**
 * The mesh builder may split a material into spatial chunks so the level can be frustum culled.
 * The city surrounds the camera on all sides, where that saves next to nothing, so every group
 * is collapsed back to one draw call per material.
 */
function collapseChunks(group: Group): Group {
  const chunksByLook = new Map<string, Mesh[]>();
  for (const child of group.children) {
    if (!(child instanceof Mesh)) continue;
    const look = `${(child.material as Material).uuid}:${child.castShadow}`;
    const chunks = chunksByLook.get(look);
    if (chunks) chunks.push(child);
    else chunksByLook.set(look, [child]);
  }
  for (const chunks of chunksByLook.values()) {
    if (chunks.length < 2) continue;
    const [first, ...rest] = chunks;
    const merged = mergeGeometries(chunks.map((chunk) => chunk.geometry));
    merged.computeBoundingSphere();
    for (const chunk of chunks) chunk.geometry.dispose();
    first.geometry = merged;
    first.name = first.name.replace(/#\d+$/, '');
    group.remove(...rest);
  }
  return group;
}

/**
 * Builds the skyline around the playable level. Keeps clear of `blueprint.buildings` and of
 * the route's sight lines, and uses instancing / merged geometry (about 23 draw calls).
 * The streets it lays out are what the materials shade as canyons, for the level as well.
 */
export function buildCity(blueprint: LevelBlueprint, materials: MaterialLibrary, options: CityOptions = {}): Group {
  const mergeParts = options.mergeParts ?? buildMergedMeshes;
  const plan = new CityPlanner(blueprint, materials.tileSize('facadeIvory')).plan();
  setStreetCanyons(blueprint.streetY, blueprint.spawn.y);
  const near = collapseChunks(mergeParts(plan.near, materials, { name: 'city-near' }));
  const far = collapseChunks(mergeParts(plan.far, materials, { name: 'city-far', castShadow: false, receiveShadow: false }));
  const city = new Group();
  city.name = 'city';
  city.add(near, far, ...plan.props.build(materials));
  return city;
}

/** Frees the geometry of a group returned by `buildCity` (the materials belong to the library). */
export function disposeCity(city: Group): void {
  for (const child of city.children) {
    if (child instanceof InstancedMesh) {
      child.geometry.dispose();
      child.dispose();
    } else {
      disposeGroup(child as Group);
    }
  }
  city.clear();
}
