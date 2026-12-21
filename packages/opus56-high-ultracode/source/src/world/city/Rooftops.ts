import * as THREE from 'three';
import type { GeometryBatcher } from '../GeometryBatcher.ts';
import type { Random } from './Random.ts';
import type { Rect } from './StreetPlan.ts';
import type { Volume } from './SunShade.ts';

/** Everything that stands on the roofs the player only looks at. */

/** Painted colours are tints of the white material, which saves draw calls. */
const PAINT = { white: 0xffffff, dark: 0x2b3138, blue: 0x1857c8, orange: 0xf27c10, yellow: 0xf3bd22 } as const;
type Paint = keyof typeof PAINT;

const DISC = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const PARAPET_THICKNESS = 0.32;

interface Roof {
  batcher: GeometryBatcher;
  random: Random;
  rect: Rect;
  top: number;
  /** Close to the route: contact shadows and small parts. */
  near: boolean;
  /** Larger objects are added here so that they cast baked sun shadows. */
  volumes: Volume[];
}

export function addParapet(batcher: GeometryBatcher, rect: Rect, top: number, height: number): void {
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  const centerX = (rect.minX + rect.maxX) / 2;
  const centerZ = (rect.minZ + rect.maxZ) / 2;
  const inner = depth - PARAPET_THICKNESS * 2;
  for (const side of [-1, 1]) {
    batcher.block('white', centerX, top, centerZ + side * (depth - PARAPET_THICKNESS) / 2, width, height, PARAPET_THICKNESS, { ao: 0.25, skip: ['ny'] });
    batcher.block('white', centerX + side * (width - PARAPET_THICKNESS) / 2, top, centerZ, PARAPET_THICKNESS, height, inner, { ao: 0.25, skip: ['ny'] });
  }
}

function acUnit(roof: Roof, x: number, z: number, width: number, depth: number, height: number): void {
  const { batcher, top, near } = roof;
  const lift = 0.3;
  batcher.block('metal', x, top + lift, z, width, height, depth, { ao: 0.3 });
  batcher.block('grille', x, top + lift + height * 0.18, z, width + 0.14, height * 0.62, depth * 0.86, { skip: ['py', 'ny'] });
  batcher.block('white', x, top, z, width * 0.86, lift, depth * 0.86, { tint: PAINT.dark, skip: ['py', 'ny'] });
  const fans = Math.max(1, Math.round(width / Math.max(depth, 1.4)));
  const radius = Math.min(depth, width / fans) * 0.38;
  for (let i = 0; i < fans; i++) {
    const fanX = x - width / 2 + (i + 0.5) * (width / fans);
    const y = top + lift + height;
    batcher.rod('metal', { x: fanX, y, z }, { x: fanX, y: y + 0.22, z }, radius * 1.12, { segments: 12, caps: false });
    batcher.add('white', DISC, new THREE.Matrix4().makeScale(radius * 1.12, 1, radius * 1.12).setPosition(fanX, y + 0.2, z), PAINT.dark);
  }
  if (near) batcher.contact(x, top, z, width, depth, { spread: 0.7 });
}

function penthouse(roof: Roof, rect: Rect, height: number): void {
  const { batcher, top, random, near, volumes } = roof;
  const x = (rect.minX + rect.maxX) / 2;
  const z = (rect.minZ + rect.maxZ) / 2;
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  const painted = random.chance(0.14);
  batcher.block(painted || random.chance(0.4) ? 'white' : 'panel', x, top, z, width, height, depth, {
    ao: 0.2, tint: painted ? random.pick([PAINT.orange, PAINT.blue]) : 0xffffff, skip: ['ny', 'py'],
  });
  batcher.block('roof', x, top + height, z, width + 0.3, 0.3, depth + 0.3);
  volumes.push({ ...rect, top: top + height + 0.3 });
  if (near) batcher.contact(x, top, z, width, depth, { spread: 1 });
  if (width > 5) {
    batcher.block('grille', x + width * 0.2, top + height * 0.35, z, Math.min(2.6, width * 0.3), height * 0.45, depth + 0.16, { skip: ['py', 'ny'] });
    batcher.block('white', x - width * 0.26, top, z, 1.1, 2.15, depth + 0.16, { tint: 0x5d6b79, skip: ['py', 'ny'] });
  }
  if (depth > 5) batcher.block('grille', x, top + height * 0.35, z - depth * 0.15, width + 0.16, height * 0.45, Math.min(3, depth * 0.35), { skip: ['py', 'ny'] });
  if (random.chance(0.6)) {
    const y = top + height + 0.3;
    const unit = Math.min(2.4, depth * 0.5, width * 0.5);
    acUnit({ ...roof, top: y, near: false }, x - width * 0.15, z, unit, unit * 0.9, 1);
  }
  if (random.chance(0.55)) mast(roof, x + width * 0.36, z + depth * 0.3, top + height, random.range(5, 11));
}

function mast(roof: Roof, x: number, z: number, y: number, height: number): void {
  const { batcher, random } = roof;
  batcher.rod('metal', { x, y, z }, { x, y: y + height, z }, 0.09, { segments: 6, radiusTo: 0.04 });
  for (let i = 0; i < 3; i++) {
    const at = y + height * (0.5 + i * 0.16);
    const reach = random.range(0.4, 1);
    batcher.rod('metal', { x: x - reach, y: at, z }, { x: x + reach, y: at, z }, 0.035, { segments: 4 });
  }
}

function waterTank(roof: Roof, x: number, z: number, radius: number, height: number): void {
  const { batcher, top, near, volumes } = roof;
  const legs = 1.1;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    batcher.block('white', x + sx * radius * 0.62, top, z + sz * radius * 0.62, 0.16, legs, 0.16, { tint: PAINT.dark, skip: ['py', 'ny'] });
  }
  batcher.rod('white', { x, y: top + legs, z }, { x, y: top + legs + height, z }, radius, { segments: 18 });
  for (const share of [0.3, 0.68]) {
    batcher.rod('metal', { x, y: top + legs + height * share, z }, { x, y: top + legs + height * share + 0.1, z }, radius + 0.04, { segments: 18 });
  }
  batcher.rod('metal', { x, y: top + legs + height, z }, { x, y: top + legs + height + radius * 0.4, z }, radius, { segments: 18, radiusTo: 0.15 });
  volumes.push({ minX: x - radius * 0.85, maxX: x + radius * 0.85, minZ: z - radius * 0.85, maxZ: z + radius * 0.85, top: top + legs + height });
  if (near) batcher.contact(x, top, z, radius * 1.5, radius * 1.5, { spread: 0.9, strength: 0.3 });
}

function duct(roof: Roof, from: { x: number; z: number }, to: { x: number; z: number }): void {
  const { batcher, top } = roof;
  const alongX = Math.abs(to.x - from.x) > Math.abs(to.z - from.z);
  const length = alongX ? Math.abs(to.x - from.x) : Math.abs(to.z - from.z);
  const x = (from.x + to.x) / 2;
  const z = (from.z + to.z) / 2;
  const size = 0.8;
  batcher.block('metal', x, top + 0.45, z, alongX ? length : size, 0.65, alongX ? size : length);
  for (let along = -length / 2 + 0.6; along < length / 2; along += 2.6) {
    const px = alongX ? x + along : x;
    const pz = alongX ? z : z + along;
    batcher.block('metal', px, top + 0.41, pz, alongX ? 0.1 : size + 0.1, 0.73, alongX ? size + 0.1 : 0.1, { tint: 0xb6c0c8 });
    batcher.block('white', px, top, pz, alongX ? 0.12 : size, 0.45, alongX ? size : 0.12, { tint: PAINT.dark, skip: ['py', 'ny'] });
  }
}

function skylight(roof: Roof, x: number, z: number, width: number, depth: number): void {
  const { batcher, top, near } = roof;
  batcher.block('white', x, top, z, width, 0.5, depth, { ao: 0.2, skip: ['ny'] });
  batcher.block('glass', x, top + 0.5, z, width - 0.3, 0.22, depth - 0.3, { skip: ['ny'] });
  if (near) batcher.contact(x, top, z, width, depth, { spread: 0.6 });
}

/** Fills a flat roof with a believable amount of plant, always in tidy rows. */
export function furnishRoof(roof: Roof): void {
  const { batcher, random, rect, top, near } = roof;
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  addParapet(batcher, rect, top, random.pick([0.45, 0.6, 1.05]));
  if (width < 9 || depth < 9) {
    acUnit(roof, (rect.minX + rect.maxX) / 2, (rect.minZ + rect.maxZ) / 2, 2.2, 1.6, 1.2);
    return;
  }

  // The roof is divided into zones; each zone holds one kind of equipment.
  const margin = 1.6;
  const zonesX = Math.max(1, Math.round((width - margin * 2) / 10));
  const zonesZ = Math.max(1, Math.round((depth - margin * 2) / 10));
  const zoneWidth = (width - margin * 2) / zonesX;
  const zoneDepth = (depth - margin * 2) / zonesZ;
  const houseZone = random.int(0, zonesX * zonesZ - 1);
  for (let index = 0; index < zonesX * zonesZ; index++) {
    const minX = rect.minX + margin + (index % zonesX) * zoneWidth;
    const minZ = rect.minZ + margin + Math.floor(index / zonesX) * zoneDepth;
    const x = minX + zoneWidth / 2;
    const z = minZ + zoneDepth / 2;
    if (index === houseZone) {
      const w = zoneWidth * random.range(0.55, 0.9);
      const d = zoneDepth * random.range(0.5, 0.85);
      penthouse(roof, { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }, random.range(2.8, 5));
      continue;
    }
    const kind = random.next();
    if (kind < 0.42) {
      const rows = random.int(1, 2);
      const columns = random.int(1, 3);
      const unitWidth = Math.min(2.6, zoneWidth / columns - 0.8);
      const unitHeight = random.range(1, 1.7);
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          acUnit(roof, x + (column - (columns - 1) / 2) * (unitWidth + 0.7), z + (row - (rows - 1) / 2) * 2.7, unitWidth, 1.7, unitHeight);
        }
      }
    } else if (kind < 0.52) {
      const radius = Math.min(1.7, zoneWidth * 0.2);
      waterTank(roof, x - radius * 1.2, z, radius, random.range(2, 3.2));
      if (random.chance(0.6)) waterTank(roof, x + radius * 1.4, z, radius, 2.4);
    } else if (kind < 0.66) {
      duct(roof, { x: minX + 0.8, z }, { x: minX + zoneWidth - 0.8, z });
      if (near) acUnit(roof, x, z + 2, 2, 1.5, 1.2);
    } else if (kind < 0.8) {
      const count = random.int(1, 3);
      for (let i = 0; i < count; i++) skylight(roof, x, z + (i - (count - 1) / 2) * 2.6, Math.min(5, zoneWidth * 0.6), 1.7);
    } else if (kind < 0.88) {
      for (let i = 0; i < 4; i++) {
        const stackX = x + (i - 1.5) * 0.9;
        batcher.rod('metal', { x: stackX, y: top, z }, { x: stackX, y: top + random.range(1, 2.2), z }, 0.2, { segments: 8 });
      }
    }
  }
}

export type SignPalette = 'blue' | 'orange' | 'yellow' | 'white';

/** Sign face in the local xy plane, bottom centre at the origin, facing +z. */
export function addSign(batcher: GeometryBatcher, width: number, height: number, palette: SignPalette, random: Random): void {
  const base: Paint = palette;
  const ink: Paint = palette === 'white' ? random.pick(['orange', 'blue'] as const) : palette === 'yellow' ? 'dark' : 'white';
  batcher.block('white', 0, 0, 0, width, height, 0.3, { tint: PAINT[base] });
  const shape = (x: number, y: number, w: number, h: number) =>
    batcher.box('white', x * width, y * height, 0.17, w * width, h * height, 0.1, { tint: PAINT[ink], skip: ['nz'] });
  const disc = (x: number, y: number, radius: number, paint: Paint = ink, layer = 0) =>
    batcher.rod('white', { x: x * width, y: y * height, z: 0.12 }, { x: x * width, y: y * height, z: 0.24 + layer * 0.07 }, radius * height, { segments: 28, tint: PAINT[paint] });

  switch (random.int(0, 3)) {
    case 0:
      // Three stepped bars and a line of small type.
      shape(0.02, 0.56, 0.13, 0.46);
      shape(0.18, 0.62, 0.13, 0.34);
      shape(0.34, 0.68, 0.13, 0.22);
      shape(-0.27, 0.72, 0.3, 0.1);
      for (let i = 0; i < 7; i++) shape(-0.4 + i * 0.045, 0.24, 0.028, 0.09);
      break;
    case 1:
      disc(-0.28, 0.52, 0.32);
      disc(-0.28, 0.52, 0.19, base, 1);
      shape(0.17, 0.66, 0.44, 0.13);
      shape(0.11, 0.45, 0.32, 0.08);
      shape(0.07, 0.31, 0.24, 0.08);
      break;
    case 2:
      // A solid lower half with invented glyphs above.
      shape(0, 0.2, 0.94, 0.28);
      for (let i = 0; i < 5; i++) {
        const x = -0.36 + i * 0.18;
        shape(x, 0.8, 0.12, 0.05);
        shape(x + (i % 2 ? 0.035 : -0.035), 0.62, 0.03, 0.34);
        shape(x, 0.52, 0.12, 0.05);
      }
      break;
    default:
      disc(0.24, 0.5, 0.36);
      shape(-0.2, 0.7, 0.4, 0.16);
      shape(-0.26, 0.46, 0.28, 0.16);
      shape(-0.31, 0.22, 0.18, 0.16);
  }
}

/** Roof billboard on a steel frame. The face looks along `yaw` (0 = +z). */
export function addBillboard(
  batcher: GeometryBatcher, x: number, y: number, z: number, yaw: number,
  width: number, height: number, palette: SignPalette, random: Random,
): void {
  const lift = 1.4;
  batcher.at(x, y, z, yaw, () => {
    batcher.at(0, lift, 0, 0, () => addSign(batcher, width, height, palette, random));
    const frames = Math.max(2, Math.round(width / 4));
    for (let i = 0; i < frames; i++) {
      const legX = -width / 2 + 0.6 + i * (width - 1.2) / (frames - 1);
      batcher.block('white', legX, 0, -0.35, 0.16, lift + height * 0.95, 0.16, { tint: PAINT.dark });
      batcher.rod('white', { x: legX, y: 0, z: -2.6 }, { x: legX, y: lift + height * 0.75, z: -0.4 }, 0.07, { tint: PAINT.dark, segments: 5 });
    }
    batcher.block('white', 0, lift - 0.12, 0.3, width, 0.08, 0.7, { tint: PAINT.dark });
  });
}

/** Square lattice mast between two heights, centred on the local y axis. */
function lattice(batcher: GeometryBatcher, tint: number, from: number, to: number, size: number): void {
  const half = size / 2;
  const cornersXZ = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (const [x, z] of cornersXZ) batcher.box('white', x, (from + to) / 2, z, 0.2, to - from, 0.2, { tint, skip: ['py', 'ny'] });
  const bay = size * 1.25;
  const bays = Math.floor((to - from) / bay);
  for (let i = 0; i < bays; i++) {
    const y = from + i * bay;
    cornersXZ.forEach(([x, z], side) => {
      const [nextX, nextZ] = cornersXZ[(side + 1) % 4];
      const flip = (i + side) % 2 === 0;
      batcher.rod('white', { x: flip ? x : nextX, y, z: flip ? z : nextZ }, { x: flip ? nextX : x, y: y + bay, z: flip ? nextZ : z }, 0.06, { tint, segments: 4, caps: false });
    });
  }
}

/** Tower crane standing at (x, y, z), its jib pointing along local +x. */
export function addCrane(
  batcher: GeometryBatcher, x: number, y: number, z: number, yaw: number,
  size: { height: number; jib: number }, paint: 'yellow' | 'white',
): void {
  const { height, jib } = size;
  const tint = PAINT[paint];
  batcher.at(x, y, z, yaw, () => {
    lattice(batcher, tint, 0, height, 1.9);
    batcher.block('white', 0, height, 0, 2.6, 0.7, 2.6, { tint: PAINT.dark });
    batcher.block('white', 1.9, height + 0.6, 1.5, 1.6, 2.1, 1.5);
    batcher.block('window', 2.1, height + 1.1, 1.5, 1.4, 1.1, 1.6, { skip: ['py', 'ny'] });
    const deck = height + 1.4;
    const apex = { x: 0, y: height + 8.5, z: 0 };
    lattice(batcher, tint, height + 0.7, height + 8, 1.4);
    const back = -jib * 0.32;
    // Triangular jib: two lower chords, one upper chord and zigzag bracing.
    const ridge = deck + 1.5;
    for (const side of [-0.7, 0.7]) {
      batcher.box('white', (jib + back) / 2, deck, side, jib - back, 0.18, 0.18, { tint });
    }
    batcher.box('white', (jib + back) / 2, ridge, 0, jib - back, 0.18, 0.18, { tint });
    for (let along = back; along < jib - 1; along += 2) {
      for (const side of [-0.7, 0.7]) {
        batcher.rod('white', { x: along, y: deck, z: side }, { x: along + 1, y: ridge, z: 0 }, 0.05, { tint, segments: 3, caps: false });
        batcher.rod('white', { x: along + 1, y: ridge, z: 0 }, { x: along + 2, y: deck, z: side }, 0.05, { tint, segments: 3, caps: false });
      }
    }
    batcher.rod('white', apex, { x: jib * 0.72, y: ridge, z: 0 }, 0.05, { tint: PAINT.dark, segments: 4, caps: false });
    batcher.rod('white', apex, { x: jib * 0.34, y: ridge, z: 0 }, 0.05, { tint: PAINT.dark, segments: 4, caps: false });
    batcher.rod('white', apex, { x: back * 0.9, y: ridge, z: 0 }, 0.05, { tint: PAINT.dark, segments: 4, caps: false });
    batcher.block('concrete', back + 1.6, deck - 2.6, 0, 2.8, 2.8, 1.5);
    const trolley = jib * 0.6;
    batcher.block('white', trolley, deck - 0.5, 0, 1.6, 0.4, 1.4, { tint: PAINT.dark });
    batcher.rod('white', { x: trolley, y: deck, z: 0 }, { x: trolley, y: deck - height * 0.35, z: 0 }, 0.04, { tint: PAINT.dark, segments: 4, caps: false });
    batcher.block('white', trolley, deck - height * 0.35 - 1, 0, 0.7, 1, 0.5, { tint: PAINT.yellow });
  });
}

/** Concrete frame of an unfinished building. */
export function addConstructionSite(batcher: GeometryBatcher, rect: Rect, top: number, bottom: number): void {
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  const x = (rect.minX + rect.maxX) / 2;
  const z = (rect.minZ + rect.maxZ) / 2;
  const storey = 3.6;
  const floors = Math.floor((top - bottom) / storey);
  batcher.box('concrete', x, (top + bottom) / 2 + 1.5, z, width * 0.3, top - bottom + 3, depth * 0.3, { skip: ['ny'] });
  for (let floor = 0; floor <= floors; floor++) {
    batcher.box('concrete', x, top - floor * storey - 0.2, z, width, 0.4, depth, { tint: 0xe4e9ee });
  }
  const columnsX = Math.max(2, Math.round(width / 6));
  const columnsZ = Math.max(2, Math.round(depth / 6));
  for (let i = 0; i <= columnsX; i++) {
    for (let k = 0; k <= columnsZ; k++) {
      if (i % columnsX !== 0 && k % columnsZ !== 0) continue;
      const px = rect.minX + 0.8 + i * (width - 1.6) / columnsX;
      const pz = rect.minZ + 0.8 + k * (depth - 1.6) / columnsZ;
      batcher.box('concrete', px, (top + bottom) / 2, pz, 0.6, top - bottom, 0.6, { skip: ['py', 'ny'] });
      batcher.block('white', px, top, pz, 0.08, 1.1, 0.08, { tint: PAINT.orange });
    }
  }
  // Safety netting around the two storeys being poured.
  batcher.box('white', x, top - storey, z, width + 0.3, storey * 1.5, depth + 0.3, { tint: 0x7fb2d8, skip: ['py', 'ny'] });
}
