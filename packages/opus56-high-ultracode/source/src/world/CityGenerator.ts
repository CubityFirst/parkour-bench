import * as THREE from 'three';
import { addBuilding } from './Facades.ts';
import type { FacadeStyle } from './Facades.ts';
import { GeometryBatcher } from './GeometryBatcher.ts';
import type { MaterialSet } from './Materials.ts';
import { clearShadeMap, setShadeMap } from './SurfaceShader.ts';
import { Random } from './city/Random.ts';
import { addBillboard, addConstructionSite, addCrane, addSign, furnishRoof } from './city/Rooftops.ts';
import type { SignPalette } from './city/Rooftops.ts';
import { addSkyline } from './city/Skyline.ts';
import { BLOCKS, divideBlock, DOWNTOWN, gapBetween, ROADS, STREET_LEVEL } from './city/StreetPlan.ts';
import type { Rect, Road } from './city/StreetPlan.ts';
import { distanceTowardsSun, SUN_SLOPE, SunShade } from './city/SunShade.ts';
import type { Volume } from './city/SunShade.ts';
import { Traffic } from './city/Traffic.ts';

export interface CityOptions {
  materials: MaterialSet;
  /** The playable roofs; the city leaves them free and never shades them. */
  keepOut: readonly Volume[];
  seed?: number;
}

export interface City {
  object: THREE.Object3D;
  update(dt: number, time: number): void;
  dispose(): void;
}

/** Nothing is built closer than this to a roof of the route. */
const ROUTE_CLEARANCE = 9;
/** Beyond this distance from the route, façades drop their finest parts. */
const DETAIL_DISTANCE = 75;
/** Beyond this distance nothing is drawn into the real-time shadow map. */
const SHADOW_DISTANCE = 40;

/** The cable ride crosses the city here; roofs below it stay well clear. */
const ZIPLINE = { from: new THREE.Vector3(80, 1.7, -248), to: new THREE.Vector3(6, -14, -285), clearance: 10, maxTop: -34 };

/** Hand-placed buildings: whichever lot contains the point gets these values. */
interface Landmark {
  x: number;
  z: number;
  top?: number;
  style?: FacadeStyle;
  accent?: number;
  billboard?: { palette: SignPalette; yaw: number; width: number; height: number };
  wallSign?: { palette: SignPalette; face: 'south' | 'west'; width: number; height: number };
  wallColor?: number;
  construction?: { crane: 'yellow' | 'white'; yaw: number };
}

const ORANGE = 0xf27c10;
const SLATE = 0x788a9b;
const SOUTH = 0;
const WEST = -Math.PI / 2;
const EAST = Math.PI / 2;

const LANDMARKS: readonly Landmark[] = [
  // Right of the first roofs.
  { x: 36, z: -8, top: -9, style: 'strips', accent: ORANGE },
  { x: 36, z: -50, top: -14, style: 'grid', billboard: { palette: 'blue', yaw: SOUTH, width: 13, height: 5.5 } },
  { x: 36, z: -90, top: -7, style: 'curtain' },
  { x: 36, z: -118, top: -17, style: 'strips', accent: ORANGE },
  { x: 85, z: -20, top: 9, style: 'curtain', wallSign: { palette: 'white', face: 'west', width: 15, height: 7 } },
  { x: 85, z: -90, top: -10, style: 'strips', billboard: { palette: 'yellow', yaw: SOUTH, width: 11, height: 5 } },
  // Left of the first roofs.
  { x: -50, z: 0, top: -11, style: 'grid', accent: ORANGE },
  { x: -50, z: -30, top: -8, style: 'strips' },
  { x: -50, z: -45, top: -8, style: 'curtain' },
  { x: -50, z: -80, top: -13, style: 'strips', billboard: { palette: 'orange', yaw: EAST, width: 14, height: 5.5 } },
  { x: -50, z: -115, top: -6, style: 'grid', wallColor: SLATE },
  { x: -92, z: -90, top: 13, style: 'panel' },
  { x: -92, z: -170, top: 16, style: 'strips', wallColor: 0xffffff },
  // Beyond the first turn, framed by the view along the opening roofs.
  { x: 0, z: -200, top: -8, style: 'grid', accent: ORANGE, billboard: { palette: 'orange', yaw: SOUTH, width: 12, height: 5 } },
  { x: 38, z: -200, top: -8, style: 'strips', billboard: { palette: 'blue', yaw: SOUTH, width: 14, height: 6 } },
  { x: -50, z: -230, top: -19, style: 'curtain' },
  { x: 0, z: -240, top: -36, style: 'strips', accent: ORANGE },
  { x: 35, z: -240, top: -40, style: 'grid' },
  // Around the high roofs in the east.
  { x: 140, z: -100, top: 4, style: 'strips', wallColor: SLATE },
  { x: 140, z: -170, top: -6, style: 'curtain', billboard: { palette: 'blue', yaw: WEST, width: 13, height: 6 } },
  { x: 140, z: -230, construction: { crane: 'yellow', yaw: 2.5 }, top: 2 },
  { x: 140, z: -290, top: -18, style: 'grid', accent: ORANGE },
  // Seen from the cable ride and the last roofs.
  { x: 85, z: -287, top: -14, style: 'strips' },
  { x: -50, z: -345, top: -30, style: 'strips', accent: ORANGE },
  { x: 0, z: -345, top: -8, style: 'curtain', wallSign: { palette: 'orange', face: 'south', width: 14, height: 7 } },
  { x: -95, z: -345, top: -4, style: 'strips', wallColor: SLATE },
  { x: -150, z: -345, construction: { crane: 'white', yaw: 0.6 }, top: -12 },
  { x: -150, z: -290, top: -33, style: 'strips', billboard: { palette: 'yellow', yaw: EAST, width: 13, height: 5.5 } },
  { x: -92, z: -235, top: -36, style: 'grid', accent: ORANGE },
];

/** Most of the city is white; a few greys give the eye something to rest on. */
const WALL_COLORS: readonly number[] = [0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xdde5ec, 0xc3cfda, 0x9fb0c0];

const STYLES: readonly FacadeStyle[] = ['strips', 'strips', 'strips', 'grid', 'grid', 'grid', 'curtain', 'curtain', 'panel'];

const contains = (rect: Rect, x: number, z: number) =>
  x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;

/** Highest roof allowed on a lot so that the route stays sunlit and flyable. */
function heightLimit(lot: Rect, keepOut: readonly Volume[]): number {
  let limit = Infinity;
  for (const roof of keepOut) {
    for (let i = 0; i <= 4; i++) {
      for (let k = 0; k <= 4; k++) {
        const x = roof.minX + (roof.maxX - roof.minX) * i / 4;
        const z = roof.minZ + (roof.maxZ - roof.minZ) * k / 4;
        const distance = distanceTowardsSun(x, z, { ...lot, top: 0 });
        // Leaves room for plant on the roof, which casts shadows as well.
        if (distance >= 0) limit = Math.min(limit, roof.top - 5 + distance * SUN_SLOPE);
      }
    }
  }
  for (let i = 0; i <= 24; i++) {
    const point = new THREE.Vector3().lerpVectors(ZIPLINE.from, ZIPLINE.to, i / 24);
    const spot = { minX: point.x, maxX: point.x, minZ: point.z, maxZ: point.z };
    if (gapBetween(lot, spot) < ZIPLINE.clearance) limit = Math.min(limit, ZIPLINE.maxTop);
  }
  return limit;
}

function preferredTop(lot: Rect, keepOut: readonly Volume[], random: Random): number {
  let gap = Infinity;
  let routeTop = 0;
  for (const roof of keepOut) {
    const distance = gapBetween(lot, roof);
    if (distance < gap) {
      gap = distance;
      routeTop = roof.top;
    }
  }
  if (gap < 110) {
    if (gap > 34 && random.chance(0.2)) return routeTop + random.range(8, 34);
    return routeTop - random.range(6, 30);
  }
  return random.chance(0.24) ? random.range(5, 62) : random.range(-48, 2);
}

function addStreets(batcher: GeometryBatcher): void {
  const paint = (road: Road, along: number, across: number, length: number, width: number) => {
    const y = STREET_LEVEL + 0.03;
    if (road.axis === 'x') batcher.box('marking', along, y, road.at + across, length, 0.02, width, { skip: ['px', 'nx', 'pz', 'nz', 'ny'] });
    else batcher.box('marking', road.at + across, y, along, width, 0.02, length, { skip: ['px', 'nx', 'pz', 'nz', 'ny'] });
  };
  for (const block of BLOCKS) {
    batcher.block('concrete', (block.minX + block.maxX) / 2, STREET_LEVEL, (block.minZ + block.maxZ) / 2,
      block.maxX - block.minX, 0.3, block.maxZ - block.minZ, { tint: 0xdfe5ea, skip: ['ny'] });
  }
  for (const road of ROADS) {
    const crossings = ROADS
      .filter((other) => other.axis !== road.axis && other.at >= road.from && other.at <= road.to
        && road.at >= other.from && road.at <= other.to)
      .map((other) => other.at);
    const blocked = (along: number, margin: number) => crossings.some((at) => Math.abs(at - along) < margin);
    for (let along = road.from + 4; along < road.to; along += 8) {
      if (blocked(along, 13)) continue;
      paint(road, along, 0, 8, 0.22);
      paint(road, along, -3.4, 3.4, 0.16);
      paint(road, along, 3.4, 3.4, 0.16);
    }
    for (const at of crossings) {
      for (const side of [-1, 1]) {
        const along = at + side * 9.2;
        if (along < road.from || along > road.to) continue;
        for (let stripe = -5.5; stripe <= 5.6; stripe += 1.1) paint(road, along, stripe, 2.8, 0.55);
        paint(road, along + side * 2.4, side * 3.4, 0.4, 6);
      }
    }
  }
}

function addLandmarkExtras(batcher: GeometryBatcher, lot: Rect, top: number, landmark: Landmark, random: Random): void {
  const centerX = (lot.minX + lot.maxX) / 2;
  const centerZ = (lot.minZ + lot.maxZ) / 2;
  const { billboard, wallSign } = landmark;
  if (billboard) {
    const edge = 1.6;
    const facesSide = billboard.yaw !== SOUTH;
    const side = billboard.yaw === EAST ? lot.maxX - edge : lot.minX + edge;
    const width = Math.min(billboard.width, (facesSide ? lot.maxZ - lot.minZ : lot.maxX - lot.minX) - 3);
    addBillboard(batcher, facesSide ? side : centerX, top, facesSide ? centerZ : lot.maxZ - edge, billboard.yaw, width, billboard.height, billboard.palette, random);
  }
  if (wallSign) {
    const south = wallSign.face === 'south';
    const width = Math.min(wallSign.width, (south ? lot.maxX - lot.minX : lot.maxZ - lot.minZ) - 3);
    batcher.at(south ? centerX : lot.minX - 0.35, top - wallSign.height - 3, south ? lot.maxZ + 0.35 : centerZ, south ? SOUTH : WEST,
      () => addSign(batcher, width, wallSign.height, wallSign.palette, random));
  }
}

export function createCity(options: CityOptions): City {
  const { materials, keepOut } = options;
  const random = new Random(options.seed ?? 7);
  const object = new THREE.Group();
  object.name = 'city';

  const nearBatch = new GeometryBatcher(190);
  const farBatch = new GeometryBatcher(380);
  const skylineBatch = new GeometryBatcher(1200);
  const volumes: Volume[] = keepOut.map((roof) => ({ ...roof }));

  for (const block of BLOCKS) {
    for (const lot of divideBlock(block, keepOut, ROUTE_CLEARANCE, random)) {
      const seed = random.int(1, 1e6);
      const local = new Random(seed);
      const gap = Math.min(...keepOut.map((roof) => gapBetween(lot, roof)));
      const batcher = gap < SHADOW_DISTANCE ? nearBatch : farBatch;
      const landmark = LANDMARKS.find((candidate) => contains(lot, candidate.x, candidate.z));
      const wanted = landmark?.top ?? preferredTop(lot, keepOut, local);
      const top = Math.max(STREET_LEVEL + 9, Math.min(wanted, heightLimit(lot, keepOut)));
      volumes.push({ ...lot, top });

      if (landmark?.construction) {
        addConstructionSite(batcher, lot, top, STREET_LEVEL);
        addCrane(batcher, (lot.minX + lot.maxX) / 2, top, lot.maxZ - 3, landmark.construction.yaw, { height: 30, jib: 38 }, landmark.construction.crane);
        continue;
      }

      const style = landmark?.style ?? local.pick(STYLES);
      const accent = landmark?.accent ?? (local.chance(0.07) ? ORANGE : undefined);
      const wallColor = landmark?.wallColor ?? local.pick(WALL_COLORS);
      const detail = gap < DETAIL_DISTANCE ? 'near' : 'far';
      const width = lot.maxX - lot.minX;
      const depth = lot.maxZ - lot.minZ;
      // Taller buildings often step back above a podium.
      const podium = !landmark && Math.min(width, depth) > 22 && top > -30 && local.chance(0.4);
      if (podium) {
        const podiumTop = STREET_LEVEL + (top - STREET_LEVEL) * local.range(0.45, 0.75);
        const inset = local.range(3, 5.5);
        const upper: Rect = { minX: lot.minX + inset, maxX: lot.maxX - inset, minZ: lot.minZ + inset, maxZ: lot.maxZ - inset };
        volumes[volumes.length - 1].top = podiumTop;
        volumes.push({ ...upper, top });
        addBuilding(batcher, { ...lot, top: podiumTop, bottom: STREET_LEVEL, style: local.pick(STYLES), seed, detail, wallColor });
        addBuilding(batcher, { ...upper, top, bottom: podiumTop, style, seed: seed + 1, detail, accent, wallColor });
        furnishRoof({ batcher, random: local, rect: upper, top, near: detail === 'near', volumes });
      } else {
        addBuilding(batcher, { ...lot, top, bottom: STREET_LEVEL, style, seed, detail, accent, wallColor });
        furnishRoof({ batcher, random: local, rect: lot, top, near: detail === 'near', volumes });
      }
      if (landmark) addLandmarkExtras(batcher, lot, top, landmark, local);
    }
  }

  addStreets(farBatch);
  addSkyline(skylineBatch, random);

  for (const mesh of nearBatch.build(materials, object, { castShadow: true })) {
    // Glass always sits behind slabs that already cast the building's shadow.
    if (mesh.material === materials.window || mesh.material === materials.glass) mesh.castShadow = false;
  }
  farBatch.build(materials, object, { castShadow: false });
  skylineBatch.build(materials, object, { castShadow: false, receiveShadow: false });

  const groundGeometry = new THREE.CircleGeometry(2400, 48).rotateX(-Math.PI / 2);
  const uv = groundGeometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4800, uv.getY(i) * 4800);
  groundGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3));
  const ground = new THREE.Mesh(groundGeometry, materials.asphalt);
  ground.position.set((DOWNTOWN.minX + DOWNTOWN.maxX) / 2, STREET_LEVEL, (DOWNTOWN.minZ + DOWNTOWN.maxZ) / 2);
  ground.name = 'street-level';
  object.add(ground);

  const traffic = new Traffic(ROADS, materials, random);
  object.add(traffic.mesh);

  const shade = new SunShade(volumes, { centerX: -5, centerZ: -142, size: 768, resolution: 1536, ground: STREET_LEVEL - 5 });
  setShadeMap(shade.texture, shade.area);

  return {
    object,
    update(_dt, time) {
      traffic.update(time);
    },
    dispose() {
      clearShadeMap(shade.texture);
      shade.texture.dispose();
      traffic.dispose();
      object.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
    },
  };
}
