import * as THREE from 'three';
import type { GeometryBatcher } from '../GeometryBatcher.ts';
import type { MaterialKey } from '../Materials.ts';
import type { Random } from './Random.ts';
import { DOWNTOWN, STREET_LEVEL } from './StreetPlan.ts';

/**
 * The hazy city beyond the modelled blocks: a carpet of low buildings with
 * towers gathered in a few districts, so the skyline has peaks and gaps.
 */

type DistantMaterial = Extract<MaterialKey, `distant${string}`>;

interface Tower {
  batcher: GeometryBatcher;
  random: Random;
  x: number;
  z: number;
  width: number;
  depth: number;
  top: number;
  material: DistantMaterial;
  tint: THREE.Color;
}

interface District {
  x: number;
  z: number;
  radius: number;
  /** Height above street level that the towers in the middle reach. */
  height: number;
}

const DISTRICTS: readonly District[] = [
  { x: 95, z: -760, radius: 190, height: 300 },   // straight ahead from the start, right of the axis
  { x: -190, z: -640, radius: 110, height: 215 }, // left of the axis
  { x: 640, z: -330, radius: 190, height: 260 },  // east, seen on the turn
  { x: -640, z: -400, radius: 190, height: 285 }, // west-north-west, end of the route
  { x: -560, z: 160, radius: 150, height: 215 },  // under the sun
  { x: 230, z: 480, radius: 170, height: 225 },   // behind the start
];

const TINTS: Record<DistantMaterial, readonly number[]> = {
  distantStrips: [0xf2f8ff, 0xc9dcec, 0x9dbdd6],
  distantGrid: [0xf2f8ff, 0xd0e1ef, 0x93b4cf],
  distantGlass: [0xe6f3ff, 0xa9cbe4, 0x6590b4],
};

const CELL = 58;
const OUTER_RADIUS = 1020;
const CENTER = { x: -5, z: -145 };

function prism(tower: Tower, bottom: number, top: number, width: number, depth: number, offsetX = 0, offsetZ = 0): void {
  const { batcher, material, tint } = tower;
  const x = tower.x + offsetX;
  const z = tower.z + offsetZ;
  const cap = Math.min(2.4, (top - bottom) * 0.2);
  batcher.box(material, x, (bottom + top - cap) / 2, z, width, top - cap - bottom, depth, { tint, skip: ['py', 'ny'] });
  batcher.box('white', x, top - cap / 2, z, width, cap, depth, { skip: ['ny'] });
}

function crown(tower: Tower, y: number, width: number, depth: number): void {
  const { batcher, random, x, z } = tower;
  const height = random.range(3, 8);
  batcher.block('white', x, y, z, width * 0.5, height, depth * 0.55, { tint: 0xd5dfe8, skip: ['ny'] });
  if (random.chance(0.45)) {
    batcher.rod('white', { x, y: y + height, z }, { x, y: y + height + random.range(14, 42), z }, 0.9, { segments: 5, radiusTo: 0.2 });
  }
}

/** Box whose roof slopes along x, for towers with a sliced-off top. */
function slicedTop(tower: Tower, y: number, width: number, height: number, depth: number): void {
  const w = width / 2;
  const d = depth / 2;
  const shape = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(-w, height)]);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -d);
  const turn = tower.random.pick([0, Math.PI]);
  tower.batcher.add('distantGlass', geometry, new THREE.Matrix4().makeRotationY(turn).setPosition(tower.x, y, tower.z), tower.tint);
  geometry.dispose();
}

function roundTower(tower: Tower): void {
  const { batcher, x, z, top, material, tint } = tower;
  const radius = Math.min(tower.width, tower.depth) / 2;
  batcher.rod(material, { x, y: STREET_LEVEL, z }, { x, y: top, z }, radius, { segments: 28, tint, caps: false });
  batcher.rod('white', { x, y: top, z }, { x, y: top + 3, z }, radius + 0.5, { segments: 28 });
  batcher.rod('white', { x, y: top + 3, z }, { x, y: top + 9, z }, radius * 0.6, { segments: 20, tint: 0xd5dfe8 });
}

/** Tower that narrows towards the top, with cut-off corners. */
function taperedTower(tower: Tower): void {
  const { batcher, x, z, width, top, tint } = tower;
  const height = top - STREET_LEVEL;
  const geometry = new THREE.CylinderGeometry(width * 0.4, width * 0.62, height, 8, 1, false, Math.PI / 8);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  const uv = flat.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width * 3.2, uv.getY(i) * height);
  batcher.add('distantGlass', flat, new THREE.Matrix4().makeTranslation(x, STREET_LEVEL + height / 2, z), tint);
  batcher.rod('white', { x, y: top, z }, { x, y: top + height * 0.16, z }, 1.2, { segments: 6, radiusTo: 0.2 });
  flat.dispose();
  geometry.dispose();
}

function addTower(tower: Tower): void {
  const { random, batcher, width, depth, top } = tower;
  const height = top - STREET_LEVEL;
  const kind = random.next();
  if (height < 110 || kind < 0.26) {
    prism(tower, STREET_LEVEL, top, width, depth);
    crown(tower, top, width, depth);
  } else if (kind < 0.5) {
    const tiers = random.int(2, 3);
    let bottom = STREET_LEVEL;
    for (let tier = 0; tier <= tiers; tier++) {
      const end = STREET_LEVEL + height * [0.55, 0.78, 0.92, 1][tier + 3 - tiers];
      const share = 1 - tier * 0.19;
      prism(tower, bottom, end, width * share, depth * share);
      bottom = end;
    }
    crown(tower, top, width * 0.4, depth * 0.4);
  } else if (kind < 0.64) {
    const slope = width * random.range(0.7, 1.3);
    batcher.box('distantGlass', tower.x, (STREET_LEVEL + top - slope) / 2, tower.z, width, height - slope, depth, { tint: tower.tint, skip: ['py', 'ny'] });
    slicedTop(tower, top - slope, width, slope, depth);
  } else if (kind < 0.78) {
    roundTower(tower);
  } else if (kind < 0.88) {
    taperedTower(tower);
  } else {
    // Two offset slabs around a taller core.
    prism(tower, STREET_LEVEL, top, width * 0.42, depth);
    prism(tower, STREET_LEVEL, top - height * 0.1, width * 0.3, depth * 0.8, -width * 0.36);
    prism(tower, STREET_LEVEL, top - height * 0.2, width * 0.3, depth * 0.8, width * 0.36);
    crown(tower, top, width * 0.42, depth);
  }
}

function districtHeight(x: number, z: number): number {
  let height = 0;
  for (const district of DISTRICTS) {
    const distance = Math.hypot(x - district.x, z - district.z) / district.radius;
    height = Math.max(height, district.height * Math.exp(-distance * distance * 0.9));
  }
  return height;
}

export function addSkyline(batcher: GeometryBatcher, random: Random): void {
  const materials: readonly DistantMaterial[] = ['distantStrips', 'distantGrid', 'distantGlass'];
  const steps = Math.ceil(OUTER_RADIUS / CELL);
  for (let column = -steps; column <= steps; column++) {
    for (let row = -steps; row <= steps; row++) {
      const x = CENTER.x + column * CELL + random.range(-9, 9);
      const z = CENTER.z + row * CELL + random.range(-9, 9);
      const inside = x > DOWNTOWN.minX - 32 && x < DOWNTOWN.maxX + 32 && z > DOWNTOWN.minZ - 32 && z < DOWNTOWN.maxZ + 32;
      if (inside || Math.hypot(x - CENTER.x, z - CENTER.z) > OUTER_RADIUS) continue;
      const reach = districtHeight(x, z);
      const material = random.pick(materials);
      const tower: Tower = {
        batcher, random, x, z, material,
        width: random.range(22, 38), depth: random.range(22, 38),
        top: STREET_LEVEL + Math.max(random.range(24, 72), reach * random.range(0.5, 1.02)),
        tint: new THREE.Color(random.pick(TINTS[material])),
      };
      addTower(tower);
      if (random.chance(0.75)) {
        const offset = random.pick([-1, 1]) * (tower.width / 2 + 9);
        const height = random.range(18, 62);
        prism({ ...tower, material: random.pick(materials) }, STREET_LEVEL, STREET_LEVEL + height, 15, random.range(20, 40), offset, 0);
      }
    }
  }
}
