/**
 * The background city: everything outside the playable bounds.
 *
 * The city is laid out on a regular street grid (the same grid the ground
 * texture draws), so buildings line up along streets instead of being
 * scattered. Its skyline is shaped like a bowl around the route:
 *
 *   near ring  - white office / concrete blocks whose roofs sit BELOW the
 *                route, so the player looks down on a field of rooftops,
 *   mid ring   - a mix of blocks and the first glass towers, rising with
 *                distance,
 *   far ring   - tall glass skyscrapers that dissolve into the haze, plus a
 *                few landmark towers.
 *
 * Every building is one or more instances of a unit box (podium, shaft,
 * crown), drawn with the instanced facade materials, so the whole city is a
 * handful of draw calls and costs nothing per frame.
 */
import * as THREE from 'three';
import type { FacadeKind, LevelLayout, Vec3Tuple } from '../core/types';
import { roofHeightRange } from './Level';
import { createRandom, FACADE, STREET_GRID } from './Materials';
import type { MaterialLibrary } from './Materials';
import { FOG_LIMIT } from './Sky';

export interface CityOptions {
  /** Lowest / highest walkable roof of the route. Defaults to what Level stored in the material library. */
  roofRange?: { low: number; high: number };
  /** Extra clearance kept free around the bounds (m). */
  margin?: number;
  /** How far the city extends from the bounds (m). Defaults to just inside the fog limit. */
  radius?: number;
}

/** Axis-aligned rectangle on the ground (XZ plane). */
interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Buildings closer than this to the bounds cast and receive shadows and get rooftop details. */
const NEAR_SHADOW_RANGE = 170;
const NEAR_RING = 120;
const MID_RING = 400;
/** Smallest lot side that still gets a building. */
const MIN_LOT = 10;

/** One instanced box, waiting to be written into an InstancedMesh. */
interface BoxInstance {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  rotation: number;
  color: THREE.Color;
}

const rectWidth = (r: Rect): number => r.maxX - r.minX;
const rectDepth = (r: Rect): number => r.maxZ - r.minZ;

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Shortest horizontal distance between two rectangles (0 when they touch or overlap). */
function rectDistance(a: Rect, b: Rect): number {
  const dx = Math.max(a.minX - b.maxX, 0, b.minX - a.maxX);
  const dz = Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * The part of `rect` that lies outside `hole`, as up to four disjoint
 * rectangles: full-depth strips left and right of the hole, and the pieces
 * in front of / behind it in between.
 */
function subtractRect(rect: Rect, hole: Rect): Rect[] {
  if (!rectsOverlap(rect, hole)) return [rect];
  const pieces: Rect[] = [];
  if (rect.minX < hole.minX) pieces.push({ minX: rect.minX, maxX: hole.minX, minZ: rect.minZ, maxZ: rect.maxZ });
  if (rect.maxX > hole.maxX) pieces.push({ minX: hole.maxX, maxX: rect.maxX, minZ: rect.minZ, maxZ: rect.maxZ });
  const midMinX = Math.max(rect.minX, hole.minX);
  const midMaxX = Math.min(rect.maxX, hole.maxX);
  if (rect.minZ < hole.minZ) pieces.push({ minX: midMinX, maxX: midMaxX, minZ: rect.minZ, maxZ: hole.minZ });
  if (rect.maxZ > hole.maxZ) pieces.push({ minX: midMinX, maxX: midMaxX, minZ: hole.maxZ, maxZ: rect.maxZ });
  return pieces;
}

export class CityGenerator {
  /** The whole background city (ground included). Add it to the scene. */
  readonly group = new THREE.Group();
  /** Number of buildings generated (for stats / tests). */
  readonly buildingCount: number;

  private readonly random: () => number;
  private readonly streetY: number;
  /** The playable bounds plus the safety margin: nothing is ever placed inside. */
  private readonly keepOut: Rect;
  private readonly roofLow: number;
  private readonly roofHigh: number;
  private readonly radius: number;

  private readonly facadeNear: Record<FacadeKind, BoxInstance[]> = { office: [], glass: [], concrete: [] };
  private readonly facadeFar: Record<FacadeKind, BoxInstance[]> = { office: [], glass: [], concrete: [] };
  private readonly detailNear: BoxInstance[] = [];
  private readonly detailFar: BoxInstance[] = [];

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly meshes: THREE.InstancedMesh[] = [];
  private count = 0;

  /** Convenience: a city sized for a level layout (works no matter whether the Level exists yet). */
  static forLayout(layout: LevelLayout, materials: MaterialLibrary, seed?: number): CityGenerator {
    return new CityGenerator(layout.bounds, layout.streetY, materials, seed, { roofRange: roofHeightRange(layout) });
  }

  constructor(
    bounds: { min: Vec3Tuple; max: Vec3Tuple },
    streetY: number,
    materials: MaterialLibrary,
    seed = 7919,
    options: CityOptions = {},
  ) {
    this.random = createRandom(seed);
    this.streetY = streetY;
    this.group.name = 'city';

    const margin = options.margin ?? 8;
    this.keepOut = {
      minX: bounds.min[0] - margin,
      maxX: bounds.max[0] + margin,
      minZ: bounds.min[2] - margin,
      maxZ: bounds.max[2] + margin,
    };
    this.radius = options.radius ?? FOG_LIMIT - 130;

    // Height of the route: from the level if known, otherwise guessed from the bounds
    // (their top is assumed to be some headroom above the highest roof).
    const range = options.roofRange ?? materials.routeRoofRange;
    if (range) {
      this.roofLow = range.low;
      this.roofHigh = Math.max(range.high, range.low);
    } else {
      this.roofHigh = Math.max(streetY + 30, bounds.max[1] - 12);
      this.roofLow = Math.max(streetY + 24, this.roofHigh - 16);
    }
    if (!materials.hasGroundHaze) materials.setGroundHaze(streetY, Math.max(this.roofLow - 5, streetY + 10));

    this.generate();
    this.buildingCount = this.count;
    this.createGround(materials);
    this.createMeshes(materials);
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const mesh of this.meshes) mesh.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    this.group.clear();
    this.meshes.length = 0;
    this.geometries.length = 0;
  }

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------

  private range(min: number, max: number): number {
    return min + (max - min) * this.random();
  }

  private chance(probability: number): boolean {
    return this.random() < probability;
  }

  /** Walks the street grid and fills every block that is outside the keep-out area. */
  private generate(): void {
    const { pitch, streetWidth } = STREET_GRID;
    const halfStreet = streetWidth / 2;
    const first = (value: number): number => Math.floor((value - this.radius) / pitch);
    const last = (value: number): number => Math.ceil((value + this.radius) / pitch);
    const landmarks = this.pickLandmarkCells(first(this.keepOut.minX), last(this.keepOut.maxX), first(this.keepOut.minZ), last(this.keepOut.maxZ));

    for (let cellZ = first(this.keepOut.minZ); cellZ < last(this.keepOut.maxZ); cellZ++) {
      for (let cellX = first(this.keepOut.minX); cellX < last(this.keepOut.maxX); cellX++) {
        // The buildable block inside its four streets.
        const block: Rect = {
          minX: cellX * pitch + halfStreet,
          maxX: (cellX + 1) * pitch - halfStreet,
          minZ: cellZ * pitch + halfStreet,
          maxZ: (cellZ + 1) * pitch - halfStreet,
        };
        const distance = rectDistance(block, this.keepOut);
        if (distance > this.radius) continue;
        if (landmarks.has(`${cellX},${cellZ}`)) {
          this.addLandmark(block, distance);
          continue;
        }
        // Blocks cut by the keep-out area are built on whatever is left of them.
        for (const piece of subtractRect(block, this.keepOut)) this.fillBlock(piece);
      }
    }
  }

  /** A few evenly spread grid cells in the far ring that get a landmark tower. */
  private pickLandmarkCells(minCellX: number, maxCellX: number, minCellZ: number, maxCellZ: number): Set<string> {
    const { pitch } = STREET_GRID;
    const cells = new Set<string>();
    const centerX = (this.keepOut.minX + this.keepOut.maxX) / 2;
    const centerZ = (this.keepOut.minZ + this.keepOut.maxZ) / 2;
    const halfX = (this.keepOut.maxX - this.keepOut.minX) / 2;
    const halfZ = (this.keepOut.maxZ - this.keepOut.minZ) / 2;
    const count = 7;
    const startAngle = this.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const angle = startAngle + ((i + this.range(-0.3, 0.3)) / count) * Math.PI * 2;
      const reach = this.range(430, 720);
      const x = centerX + Math.cos(angle) * (halfX + reach);
      const z = centerZ + Math.sin(angle) * (halfZ + reach);
      const cellX = Math.floor(x / pitch);
      const cellZ = Math.floor(z / pitch);
      if (cellX < minCellX || cellX >= maxCellX || cellZ < minCellZ || cellZ >= maxCellZ) continue;
      cells.add(`${cellX},${cellZ}`);
    }
    return cells;
  }

  /** Splits a block into one to four lots (with narrow alleys) and puts a building on each. */
  private fillBlock(block: Rect): void {
    if (rectWidth(block) < MIN_LOT || rectDepth(block) < MIN_LOT) return;
    const distance = rectDistance(block, this.keepOut);
    const splitChance = distance < NEAR_RING ? 0.62 : distance < MID_RING ? 0.5 : 0.3;
    const emptyChance = distance < NEAR_RING ? 0.05 : distance < MID_RING ? 0.1 : 0.34;

    const splitAxis = (min: number, max: number): Array<readonly [number, number]> => {
      const size = max - min;
      if (size < 34 || !this.chance(splitChance)) return [[min, max]];
      const alley = this.range(4, 7);
      const cut = min + size * this.range(0.42, 0.58);
      return [[min, cut - alley / 2], [cut + alley / 2, max]];
    };
    for (const [minX, maxX] of splitAxis(block.minX, block.maxX)) {
      for (const [minZ, maxZ] of splitAxis(block.minZ, block.maxZ)) {
        if (this.chance(emptyChance)) continue;
        this.addBuilding({ minX, maxX, minZ, maxZ });
      }
    }
  }

  /** Snaps a length to a whole number of facade modules (so windows are never cut). */
  private static snap(length: number, module: number, minimumModules = 1): number {
    return Math.max(minimumModules, Math.round(length / module)) * module;
  }

  /** One building on a lot. Its massing and facade depend on how far it is from the route. */
  private addBuilding(lot: Rect): void {
    const distance = rectDistance(lot, this.keepOut);
    // Footprint: the lot minus a small random setback, snapped to whole window bays.
    const width = CityGenerator.snap(rectWidth(lot) - this.range(0, 3), FACADE.bayWidth, 3);
    const depth = CityGenerator.snap(rectDepth(lot) - this.range(0, 3), FACADE.bayWidth, 3);
    if (width > rectWidth(lot) || depth > rectDepth(lot)) return;
    // Push the building against a random corner of its lot: street walls stay aligned.
    const x = this.chance(0.5) ? lot.minX + width / 2 : lot.maxX - width / 2;
    const z = this.chance(0.5) ? lot.minZ + depth / 2 : lot.maxZ - depth / 2;

    // The skyline is a bowl: the further from the route, the taller a roof may be.
    const ceiling = this.roofHigh + (distance - 30) * 1.05;
    let roofY: number;
    let kind: FacadeKind;
    let tower = false;

    if (distance < NEAR_RING) {
      // Rooftops below the route; now and then a slightly taller neighbour further out.
      const drop = 6 + Math.pow(this.random(), 1.4) * 28;
      roofY = this.roofLow - drop;
      if (distance > 45 && this.chance(0.16)) roofY = Math.min(ceiling, this.roofHigh + this.range(4, 36));
      kind = this.chance(0.52) ? 'office' : this.chance(0.6) ? 'concrete' : 'glass';
    } else if (distance < MID_RING) {
      const rise = (distance - NEAR_RING) / (MID_RING - NEAR_RING);
      if (this.chance(0.16 + rise * 0.2)) {
        tower = true;
        roofY = Math.min(ceiling * 0.5 + this.roofHigh * 0.5, this.roofHigh + this.range(30, 55 + rise * 60));
        kind = this.chance(0.75) ? 'glass' : 'office';
      } else {
        roofY = this.roofLow + this.range(-24, 6 + rise * 30);
        kind = this.chance(0.52) ? 'office' : this.chance(0.5) ? 'glass' : 'concrete';
      }
    } else {
      tower = this.chance(0.8);
      // Mostly medium towers, a few tall ones (squared random).
      const tall = this.random();
      roofY = tower ? Math.min(ceiling * 0.42 + this.roofHigh * 0.58, this.roofHigh + 30 + tall * tall * 150) : this.roofLow + this.range(-10, 36);
      kind = this.chance(0.7) ? 'glass' : this.chance(0.6) ? 'office' : 'concrete';
    }

    const minimumTop = this.streetY + FACADE.floorHeight * 4;
    const height = CityGenerator.snap(Math.max(roofY, minimumTop) - this.streetY, FACADE.floorHeight, 4);
    const tint = this.tint(kind);
    const near = distance < NEAR_SHADOW_RANGE;
    this.count++;

    if (tower && Math.min(width, depth) >= 18) {
      this.addTower(x, z, width, depth, height, kind, tint, near);
      return;
    }

    // A block, optionally with a lower wing stepped off one end.
    const facades = near ? this.facadeNear : this.facadeFar;
    if (Math.max(width, depth) >= 24 && height > FACADE.floorHeight * 8 && this.chance(0.38)) {
      const alongX = width >= depth;
      const long = alongX ? width : depth;
      const wingLength = CityGenerator.snap(long * this.range(0.28, 0.42), FACADE.bayWidth, 2);
      const mainLength = long - wingLength;
      const wingHeight = CityGenerator.snap(height * this.range(0.55, 0.8), FACADE.floorHeight, 3);
      const side = this.chance(0.5) ? 1 : -1;
      const mainOffset = (-side * wingLength) / 2;
      const wingOffset = (side * mainLength) / 2;
      const main: BoxInstance = this.box(x + (alongX ? mainOffset : 0), z + (alongX ? 0 : mainOffset), alongX ? mainLength : width, alongX ? depth : mainLength, this.streetY, height, tint);
      const wing: BoxInstance = this.box(x + (alongX ? wingOffset : 0), z + (alongX ? 0 : wingOffset), alongX ? wingLength : width, alongX ? depth : wingLength, this.streetY, wingHeight, tint);
      facades[kind].push(main, wing);
      if (near) {
        this.addRoofDetails(main);
        this.addRoofDetails(wing);
      }
      return;
    }
    const body = this.box(x, z, width, depth, this.streetY, height, tint);
    facades[kind].push(body);
    if (near) this.addRoofDetails(body);
  }

  /** A tower: optional podium, the shaft, and a narrower crown. */
  private addTower(x: number, z: number, width: number, depth: number, height: number, kind: FacadeKind, tint: THREE.Color, near: boolean): void {
    const facades = near ? this.facadeNear : this.facadeFar;
    const details = near ? this.detailNear : this.detailFar;
    let baseY = this.streetY;
    let shaftWidth = width;
    let shaftDepth = depth;

    if (Math.min(width, depth) >= 24 && this.chance(0.6)) {
      // Podium in a calmer facade; the shaft steps back from it.
      const podiumHeight = CityGenerator.snap(this.range(10, 20), FACADE.floorHeight);
      const podiumKind: FacadeKind = kind === 'glass' ? (this.chance(0.5) ? 'office' : 'glass') : kind;
      facades[podiumKind].push(this.box(x, z, width, depth, baseY, podiumHeight, this.tint(podiumKind)));
      baseY += podiumHeight;
      shaftWidth = CityGenerator.snap(width - this.range(5, 9), FACADE.bayWidth, 4);
      shaftDepth = CityGenerator.snap(depth - this.range(5, 9), FACADE.bayWidth, 4);
    }

    const total = Math.max(height - (baseY - this.streetY), FACADE.floorHeight * 8);
    const crown = Math.min(shaftWidth, shaftDepth) >= 18 && this.chance(0.55);
    const crownHeight = crown ? CityGenerator.snap(total * this.range(0.1, 0.2), FACADE.floorHeight, 2) : 0;
    const shaftHeight = total - crownHeight;
    const shaft = this.box(x, z, shaftWidth, shaftDepth, baseY, shaftHeight, tint);
    facades[kind].push(shaft);
    let top = shaft;
    if (crown) {
      const crownBox = this.box(
        x,
        z,
        CityGenerator.snap(shaftWidth - this.range(5, 8), FACADE.bayWidth, 2),
        CityGenerator.snap(shaftDepth - this.range(5, 8), FACADE.bayWidth, 2),
        baseY + shaftHeight,
        crownHeight,
        tint,
      );
      facades[kind].push(crownBox);
      top = crownBox;
    }

    // Roof plant and sometimes a mast: breaks the flat top against the sky.
    const plantColor = new THREE.Color(0.82, 0.85, 0.89);
    const roofY = top.y + top.height / 2;
    details.push(this.box(top.x, top.z, top.width * 0.55, top.depth * 0.55, roofY, this.range(2.5, 4.5), plantColor));
    if (this.chance(0.3)) {
      const mast = this.range(14, 34);
      details.push(this.box(top.x + this.range(-2, 2), top.z + this.range(-2, 2), 0.9, 0.9, roofY, mast, new THREE.Color(0.86, 0.88, 0.91)));
    }
  }

  /** A landmark: a very tall glass tower of stacked, narrowing tiers with a spire. */
  private addLandmark(block: Rect, distance: number): void {
    const x = (block.minX + block.maxX) / 2;
    const z = (block.minZ + block.maxZ) / 2;
    const footprint = CityGenerator.snap(Math.min(rectWidth(block), rectDepth(block)) * this.range(0.7, 0.9), FACADE.bayWidth);
    const near = distance < NEAR_SHADOW_RANGE;
    const facades = near ? this.facadeNear : this.facadeFar;
    const details = near ? this.detailNear : this.detailFar;
    const tint = this.tint('glass');
    const totalHeight = this.roofHigh - this.streetY + this.range(170, 250);
    // Every other landmark is turned 45 degrees: its facets catch the sky differently.
    const rotation = this.chance(0.5) ? Math.PI / 4 : 0;
    const size = rotation === 0 ? footprint : footprint * 0.72;

    const tiers = 3 + (this.chance(0.5) ? 1 : 0);
    const shares = tiers === 3 ? [0.5, 0.32, 0.18] : [0.42, 0.28, 0.19, 0.11];
    let baseY = this.streetY;
    let tierSize = size;
    for (let i = 0; i < tiers; i++) {
      const tierHeight = CityGenerator.snap(totalHeight * shares[i]!, FACADE.floorHeight, 2);
      const tier = this.box(x, z, tierSize, tierSize, baseY, tierHeight, tint);
      tier.rotation = rotation;
      facades.glass.push(tier);
      baseY += tierHeight;
      tierSize = CityGenerator.snap(tierSize * this.range(0.68, 0.8), FACADE.bayWidth, 2);
    }
    const spire = this.box(x, z, 1.6, 1.6, baseY, this.range(30, 55), new THREE.Color(0.88, 0.9, 0.93));
    spire.rotation = rotation;
    details.push(spire);
    this.count++;
  }

  /** Parapet, a plant room and a few units on the roof of a near building. */
  private addRoofDetails(building: BoxInstance): void {
    const roofY = building.y + building.height / 2;
    const { x, z, width, depth } = building;
    const white = new THREE.Color(0.9, 0.92, 0.94);

    // Parapet: four low walls flush with the facade.
    const wall = 0.4;
    const rise = 0.9;
    this.detailNear.push(
      this.box(x, z - depth / 2 + wall / 2, width, wall, roofY, rise, white),
      this.box(x, z + depth / 2 - wall / 2, width, wall, roofY, rise, white),
      this.box(x - width / 2 + wall / 2, z, wall, depth - wall * 2, roofY, rise, white),
      this.box(x + width / 2 - wall / 2, z, wall, depth - wall * 2, roofY, rise, white),
    );
    if (Math.min(width, depth) < 11) return;

    // Plant room / stair core, kept clear of the parapet.
    const roomWidth = Math.min(width - 4, this.range(4.5, 9));
    const roomDepth = Math.min(depth - 4, this.range(4, 7));
    const roomX = x + this.range(-1, 1) * (width / 2 - roomWidth / 2 - 1.6);
    const roomZ = z + this.range(-1, 1) * (depth / 2 - roomDepth / 2 - 1.6);
    this.detailNear.push(this.box(roomX, roomZ, roomWidth, roomDepth, roofY, this.range(2.6, 3.6), new THREE.Color(0.86, 0.88, 0.91)));

    // A tidy row of condenser units.
    const units = Math.floor(this.range(0, 4));
    if (units === 0 || width < 16) return;
    const gray = new THREE.Color(0.62, 0.66, 0.71);
    const rowZ = roomZ > z ? z - depth / 2 + 2.4 : z + depth / 2 - 2.4;
    const rowStart = x - (units - 1) * 1.6;
    for (let i = 0; i < units; i++) {
      const unitX = rowStart + i * 3.2;
      if (Math.abs(unitX - x) > width / 2 - 2.2) continue;
      this.detailNear.push(this.box(unitX, rowZ, 2.2, 1.3, roofY, 1.35, gray));
    }
  }

  /** Subtle per-building tint so neighbouring facades are not identical. */
  private tint(kind: FacadeKind): THREE.Color {
    const value = this.random();
    if (kind === 'glass') {
      // From clear sky blue to a slightly deeper, greener blue.
      return new THREE.Color(0.8 + value * 0.2, 0.9 + this.random() * 0.1, 1.0);
    }
    if (kind === 'concrete') return new THREE.Color(0.9 + value * 0.08, 0.91 + value * 0.07, 0.93 + value * 0.06);
    return new THREE.Color(0.93 + value * 0.07, 0.94 + value * 0.06, 0.96 + value * 0.04);
  }

  /** A box standing on `baseY` (x / z are its centre). */
  private box(x: number, z: number, width: number, depth: number, baseY: number, height: number, color: THREE.Color): BoxInstance {
    return { x, y: baseY + height / 2, z, width, height, depth, rotation: 0, color };
  }

  // -------------------------------------------------------------------------
  // Meshes
  // -------------------------------------------------------------------------

  /** One huge quad at street level. Its UVs are world XZ in street-grid units. */
  private createGround(materials: MaterialLibrary): void {
    const centerX = (this.keepOut.minX + this.keepOut.maxX) / 2;
    const centerZ = (this.keepOut.minZ + this.keepOut.maxZ) / 2;
    const halfX = (this.keepOut.maxX - this.keepOut.minX) / 2 + this.radius + 600;
    const halfZ = (this.keepOut.maxZ - this.keepOut.minZ) / 2 + this.radius + 600;
    const minX = centerX - halfX;
    const maxX = centerX + halfX;
    const minZ = centerZ - halfZ;
    const maxZ = centerZ + halfZ;
    const y = this.streetY;
    const pitch = STREET_GRID.pitch;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([minX, y, maxZ, maxX, y, maxZ, maxX, y, minZ, minX, y, minZ], 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([minX / pitch, -maxZ / pitch, maxX / pitch, -maxZ / pitch, maxX / pitch, -minZ / pitch, minX / pitch, -minZ / pitch], 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.geometries.push(geometry);

    const ground = new THREE.Mesh(geometry, materials.ground);
    ground.name = 'city-ground';
    ground.receiveShadow = true;
    ground.castShadow = false;
    ground.matrixAutoUpdate = false;
    ground.frustumCulled = false;
    this.group.add(ground);
  }

  private createMeshes(materials: MaterialLibrary): void {
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.geometries.push(unitBox);
    const kinds: readonly FacadeKind[] = ['office', 'glass', 'concrete'];
    for (const kind of kinds) {
      this.addInstancedMesh(`city-near-${kind}`, unitBox, materials.facadeInstanced(kind), this.facadeNear[kind], true);
      this.addInstancedMesh(`city-far-${kind}`, unitBox, materials.facadeInstanced(kind), this.facadeFar[kind], false);
    }
    this.addInstancedMesh('city-near-details', unitBox, materials.detailInstanced, this.detailNear, true);
    this.addInstancedMesh('city-far-details', unitBox, materials.detailInstanced, this.detailFar, false);
    // The instance lists are only needed while building.
    for (const kind of kinds) {
      this.facadeNear[kind].length = 0;
      this.facadeFar[kind].length = 0;
    }
    this.detailNear.length = 0;
    this.detailFar.length = 0;
  }

  private addInstancedMesh(name: string, geometry: THREE.BufferGeometry, material: THREE.Material, instances: readonly BoxInstance[], shadows: boolean): void {
    if (instances.length === 0) return;
    const mesh = new THREE.InstancedMesh(geometry, material, instances.length);
    mesh.name = name;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    instances.forEach((instance, index) => {
      position.set(instance.x, instance.y, instance.z);
      quaternion.setFromAxisAngle(up, instance.rotation);
      scale.set(instance.width, instance.height, instance.depth);
      mesh.setMatrixAt(index, matrix.compose(position, quaternion, scale));
      mesh.setColorAt(index, instance.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    mesh.matrixAutoUpdate = false;
    // The city surrounds the camera on all sides: culling the whole mesh would never succeed.
    mesh.frustumCulled = false;
    this.meshes.push(mesh);
    this.group.add(mesh);
  }
}
