/**
 * The city around the course: instanced towers that stay below the route up
 * close and rise further out, a few one-off landmarks, rooftop billboards and
 * the street grid far below. Nothing here collides.
 */

import * as THREE from 'three';
import { GeometryBatch } from '../render/GeometryBatch.ts';
import { createSurface, type Pattern } from '../render/materials.ts';
import { PALETTE } from '../render/palette.ts';
import { billboard, BILLBOARD_COUNT } from '../render/textures.ts';
import { STREET_Y, type LevelData } from './Level.ts';
import { random } from './LevelView.ts';

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface Instance {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  color: number;
}

type Style = 'office' | 'curtain' | 'grid' | 'white';
type Clutter = 'trim' | 'unit' | 'tank' | 'mast' | 'awning';

interface Block {
  x: number;
  z: number;
  width: number;
  depth: number;
  top: number;
  style: Style;
  board?: { face: number; art: number };
}

/** Hand-placed blocks that frame the views and carry the billboards. */
const SET_PIECES: Block[] = [
  { x: -48, z: -34, width: 30, depth: 26, top: -3, style: 'office', board: { face: Math.PI / 2, art: 0 } },
  { x: 40, z: -62, width: 26, depth: 30, top: -7, style: 'grid', board: { face: -Math.PI / 2, art: 1 } },
  { x: -36, z: -122, width: 28, depth: 34, top: 3, style: 'white' },
  { x: 4, z: -196, width: 40, depth: 28, top: -5, style: 'office', board: { face: 0, art: 2 } },
  { x: 52, z: -98, width: 30, depth: 26, top: -9, style: 'curtain', board: { face: 0, art: 3 } },
  { x: 124, z: -152, width: 30, depth: 36, top: 7, style: 'curtain' },
  { x: 56, z: -232, width: 24, depth: 34, top: -12, style: 'grid', board: { face: Math.PI / 2, art: 4 } },
  { x: 132, z: -236, width: 30, depth: 30, top: -8, style: 'office', board: { face: -Math.PI / 4, art: 5 } },
  { x: 150, z: -338, width: 40, depth: 30, top: -9, style: 'white', board: { face: 0, art: 0 } },
  { x: 256, z: -290, width: 34, depth: 46, top: 16, style: 'curtain' },
  { x: 62, z: -336, width: 30, depth: 30, top: -2, style: 'office' },
  { x: -14, z: 52, width: 44, depth: 26, top: 8, style: 'grid', board: { face: Math.PI, art: 3 } },
];

const distanceTo = (rect: Rect, x: number, z: number) =>
  Math.hypot(Math.max(rect.minX - x, 0, x - rect.maxX), Math.max(rect.minZ - z, 0, z - rect.maxZ));

const gapBetween = (a: Rect, b: Rect) =>
  Math.hypot(Math.max(a.minX - b.maxX, 0, b.minX - a.maxX), Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ));

export class City {
  readonly group = new THREE.Group();
  private readonly cars: THREE.InstancedMesh;
  private readonly traffic: { lane: number; offset: number; speed: number; alongX: boolean }[] = [];

  constructor(level: LevelData) {
    const rng = random(4711);
    const route: Rect[] = level.parts.filter((p) => p.kind === 'building' || p.kind === 'runWall').map((p) => p.box);

    const blocks = [...SET_PIECES];
    const reserved: Rect[] = SET_PIECES.map(footprint);
    const cell = 38;
    for (let gx = -12; gx <= 14; gx++) {
      for (let gz = -22; gz <= 9; gz++) {
        const width = 17 + rng() * 13;
        const depth = 17 + rng() * 13;
        const x = gx * cell + (rng() - 0.5) * (cell - width);
        const z = gz * cell + (rng() - 0.5) * (cell - depth);
        const roll = rng();
        const heightRoll = rng();
        const tall = rng();
        const rect = footprint({ x, z, width, depth, top: 0, style: 'office' });
        const distance = Math.min(...route.map((r) => distanceTo(r, x, z)));
        if (route.some((r) => gapBetween(r, rect) < 9) || reserved.some((r) => gapBetween(r, rect) < 4)) continue;
        let top: number;
        if (distance < 55) top = -42 + heightRoll * 27;
        else if (distance < 120) top = -36 + heightRoll * 44;
        else top = tall < 0.1 ? 34 + heightRoll * 70 : -30 + heightRoll * 52;
        const style: Style = roll < 0.3 ? 'office' : roll < 0.55 ? 'grid' : roll < 0.76 ? 'white' : 'curtain';
        blocks.push({ x, z, width, depth, top, style });
      }
    }

    const bodies: Record<Style, Instance[]> = { office: [], curtain: [], grid: [], white: [] };
    const clutter: Record<Clutter, Instance[]> = { trim: [], unit: [], tank: [], mast: [], awning: [] };
    const tints = [0xffffff, 0xf4f6f8, 0xe9eef5, 0xfbf7ef, 0xdfe6ee, 0xf1f0ec];

    for (const block of blocks) {
      const { x, z, width, depth, top } = block;
      const color = tints[Math.floor(rng() * tints.length)]!;
      bodies[block.style].push({ x, y: STREET_Y, z, sx: width, sy: top - STREET_Y, sz: depth, color });
      const distance = Math.min(...route.map((r) => distanceTo(r, x, z)));

      // A plant room or a setback gives the skyline a broken silhouette.
      if (rng() < 0.55) {
        const w = width * (0.3 + rng() * 0.3);
        const d = depth * (0.3 + rng() * 0.3);
        const h = 2 + rng() * (top > 20 ? 14 : 4);
        bodies[top > 20 ? block.style : 'white'].push({
          x: x + (rng() - 0.5) * (width - w) * 0.7,
          y: top,
          z: z + (rng() - 0.5) * (depth - d) * 0.7,
          sx: w,
          sy: h,
          sz: d,
          color,
        });
      }

      if (distance > 190) continue;
      for (const [ox, oz, sx, sz] of [
        [0, depth / 2 - 0.25, width, 0.5],
        [0, -depth / 2 + 0.25, width, 0.5],
        [width / 2 - 0.25, 0, 0.5, depth - 1],
        [-width / 2 + 0.25, 0, 0.5, depth - 1],
      ] as const) {
        clutter.trim.push({ x: x + ox, y: top, z: z + oz, sx, sy: 0.55, sz, color: 0xf4f3ef });
      }
      const spot = () => [x + (rng() - 0.5) * (width - 5), z + (rng() - 0.5) * (depth - 5)] as const;
      for (let i = 0; i < 2 + rng() * 5; i++) {
        const [px, pz] = spot();
        clutter.unit.push({ x: px, y: top, z: pz, sx: 1 + rng() * 2.6, sy: 0.6 + rng() * 1.4, sz: 1 + rng() * 2.6, color: rng() < 0.7 ? 0xd9dce0 : 0x8d96a1 });
      }
      if (rng() < 0.22) {
        const [px, pz] = spot();
        clutter.tank.push({ x: px, y: top + 1.2, z: pz, sx: 3.2, sy: 3.4, sz: 3.2, color: 0xe6e3dc });
        clutter.unit.push({ x: px, y: top, z: pz, sx: 2.4, sy: 1.2, sz: 2.4, color: 0x4d545e });
      }
      if (rng() < 0.3) {
        const [px, pz] = spot();
        clutter.mast.push({ x: px, y: top, z: pz, sx: 0.16, sy: 5 + rng() * 9, sz: 0.16, color: 0x59616c });
      }
      // Amber sun-shades on a few facades, as a second accent colour.
      if (rng() < 0.12) {
        for (let level = 1; level <= 3; level++) {
          clutter.awning.push({ x, y: top - level * 3.6 + 0.9, z: z + depth / 2 + 0.5, sx: width * 0.8, sy: 0.22, sz: 1.1, color: PALETTE.amber });
          clutter.awning.push({ x: x - width / 2 - 0.5, y: top - level * 3.6 + 0.9, z, sx: 1.1, sy: 0.22, sz: depth * 0.8, color: PALETTE.amber });
        }
      }
    }

    // Unit box standing on its base, so scale.y is the height.
    const cube = new THREE.BoxGeometry(1, 1, 1);
    cube.translate(0, 0.5, 0);
    const barrel = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
    barrel.translate(0, 0.5, 0);

    const glass: Record<Style, number> = { office: 0x4f7ea8, curtain: 0x6495c4, grid: 0x46698f, white: 0x5b87a8 };
    const frame: Record<Style, number> = { office: 0xdbdcda, curtain: 0xcdd8e4, grid: 0xd0cfca, white: 0xe6e5e1 };
    for (const style of Object.keys(bodies) as Style[]) {
      const material = createSurface(style as Pattern, { color: frame[style], glass: glass[style] });
      this.group.add(instanced(cube, material, bodies[style]));
    }
    const matte = (roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ roughness, metalness });
    this.group.add(instanced(cube, matte(0.85), clutter.trim));
    this.group.add(instanced(cube, matte(0.7, 0.15), clutter.unit));
    this.group.add(instanced(barrel, matte(0.6, 0.1), clutter.tank));
    this.group.add(instanced(cube, matte(0.6, 0.4), clutter.mast));
    this.group.add(instanced(cube, matte(0.55), clutter.awning));

    for (const block of blocks) if (block.board) this.billboard(block, block.board.face, block.board.art);
    this.landmarks();
    this.streets();

    this.cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), matte(0.4, 0.2), 260);
    const paint = [0xffffff, 0xdfe8f0, 0x2b8c96, 0xf0a52e, 0x26313f, 0x8fa8c4];
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < 260; i++) {
      this.traffic.push({
        lane: (Math.floor(rng() * 22) - 9) * cell - 19 + (rng() < 0.5 ? -2.2 : 2.2),
        offset: rng() * 1100,
        speed: (8 + rng() * 9) * (rng() < 0.5 ? -1 : 1),
        alongX: i % 2 === 0,
      });
      this.cars.setColorAt(i, new THREE.Color(paint[Math.floor(rng() * paint.length)]!));
      this.cars.setMatrixAt(i, matrix);
    }
    this.cars.frustumCulled = false;
    this.group.add(this.cars);
    this.update(0);
  }

  /** Keep the traffic moving far below. */
  update(time: number): void {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < this.traffic.length; i++) {
      const car = this.traffic[i]!;
      const along = ((((car.offset + time * car.speed) % 1100) + 1100) % 1100) - 500;
      if (car.alongX) matrix.makeScale(5.2, 1.6, 2.4).setPosition(along + 40, STREET_Y + 1, car.lane - 190);
      else matrix.makeScale(2.4, 1.6, 5.2).setPosition(car.lane, STREET_Y + 1, along - 230);
      this.cars.setMatrixAt(i, matrix);
    }
    this.cars.instanceMatrix.needsUpdate = true;
  }

  private billboard(block: Block, face: number, art: number): void {
    const width = Math.min(17, Math.min(block.width, block.depth) * 0.72);
    const height = width * 0.32;
    const board = new THREE.Group();
    const map = billboard(art % BILLBOARD_COUNT);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.18 }),
    );
    panel.position.y = 1.7 + height / 2;
    board.add(panel);
    const steel = new THREE.MeshStandardMaterial({ color: PALETTE.darkMetal, roughness: 0.6, metalness: 0.3 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, height + 0.3, 0.2), steel);
    back.position.set(0, 1.7 + height / 2, -0.12);
    board.add(back);
    for (const x of [-width * 0.36, 0, width * 0.36]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.8, 0.22), steel);
      post.position.set(x, 0.9, -0.12);
      board.add(post);
    }
    const reach = block.width / 2 - 1.5;
    const reachZ = block.depth / 2 - 1.5;
    board.position.set(block.x + Math.sin(face) * Math.min(reach, 12), block.top + 0.3, block.z + Math.cos(face) * Math.min(reachZ, 12));
    board.rotation.y = face;
    this.group.add(board);
  }

  /** One-off silhouettes that help the player keep their bearings. */
  private landmarks(): void {
    type Key = 'glass' | 'white' | 'crane' | 'metal';
    const batch = new GeometryBatch<Key>();
    const prism = (key: Key, x: number, z: number, y0: number, y1: number, r0: number, r1: number, sides: number, turn = 0) => {
      const geometry = new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, false).toNonIndexed();
      geometry.computeVertexNormals(); // flat faces, so window rows stay straight
      geometry.rotateY(turn);
      geometry.translate(x, (y0 + y1) / 2, z);
      batch.geometry(key, geometry);
    };

    // The Needle: a tapering octagonal tower with a spire.
    prism('glass', -170, -430, STREET_Y, 60, 26, 19, 8);
    prism('white', -170, -430, 60, 64, 21, 21, 8);
    prism('glass', -170, -430, 64, 118, 17, 10, 8);
    prism('white', -170, -430, 118, 122, 12, 12, 8);
    batch.tube('metal', [-170, 122, -430], [-170, 168, -430], 0.9, 8);

    // Twin slabs joined by a sky bridge.
    for (const x of [214, 252]) {
      prism('glass', x, -560, STREET_Y, 96, 17, 17, 4, Math.PI / 4);
      prism('white', x, -560, 96, 99, 18, 18, 4, Math.PI / 4);
    }
    batch.box('white', { minX: 222, maxX: 244, minY: 58, maxY: 66, minZ: -566, maxZ: -554 }, { bottom: true });

    // A drum tower with white floor plates.
    prism('glass', 390, -140, STREET_Y, 62, 21, 21, 16);
    for (let y = -20; y <= 62; y += 13.6) prism('white', 390, -140, y, y + 1.4, 23.5, 23.5, 16);
    prism('white', 390, -140, 63, 70, 9, 9, 16);

    // A stepped block to the north.
    prism('glass', 60, -620, STREET_Y, 24, 30, 30, 4, Math.PI / 4);
    prism('glass', 60, -620, 24, 56, 22, 22, 4, Math.PI / 4);
    prism('glass', 60, -620, 56, 84, 13, 13, 4, Math.PI / 4);

    // Construction crane.
    const cx = -84;
    const cz = -236;
    for (let y = STREET_Y; y < 30; y += 4) {
      for (const [ax, az, bx, bz] of [
        [-1.4, -1.4, 1.4, -1.4],
        [1.4, -1.4, 1.4, 1.4],
        [1.4, 1.4, -1.4, 1.4],
        [-1.4, 1.4, -1.4, -1.4],
      ] as const) {
        batch.tube('crane', [cx + ax, y, cz + az], [cx + bx, y + 4, cz + bz], 0.14, 5);
        batch.tube('crane', [cx + ax, y, cz + az], [cx + ax, y + 4, cz + az], 0.24, 5);
      }
    }
    for (const dz of [-0.9, 0.9]) {
      batch.tube('crane', [cx - 16, 31, cz + dz], [cx + 44, 31, cz + dz], 0.22, 6);
    }
    batch.tube('crane', [cx - 16, 31, cz], [cx, 40, cz], 0.14, 5);
    batch.tube('crane', [cx, 40, cz], [cx + 44, 31.4, cz], 0.14, 5);
    batch.tube('crane', [cx, 30, cz], [cx, 40, cz], 0.3, 6);
    for (let x = -16; x < 44; x += 4) batch.tube('crane', [cx + x, 31, cz - 0.9], [cx + x + 4, 31, cz + 0.9], 0.1, 4);
    batch.box('metal', { minX: cx - 16, maxX: cx - 9, minY: 28.6, maxY: 31, minZ: cz - 1.3, maxZ: cz + 1.3 }, { bottom: true });
    batch.tube('metal', [cx + 30, 31, cz], [cx + 30, 2, cz], 0.07, 4);
    batch.box('metal', { minX: cx + 28.4, maxX: cx + 31.6, minY: 0.4, maxY: 2, minZ: cz - 1.6, maxZ: cz + 1.6 }, { bottom: true });

    const meshes = batch.build(
      {
        glass: createSurface('curtain', { color: 0xcbd8e6, glass: 0x6a9ccb, vertexColors: true }),
        white: createSurface('concrete', { color: 0xe8e7e3, vertexColors: true }),
        crane: new THREE.MeshStandardMaterial({ color: PALETTE.amber, roughness: 0.6, vertexColors: true }),
        metal: new THREE.MeshStandardMaterial({ color: PALETTE.metal, roughness: 0.5, metalness: 0.4, vertexColors: true }),
      },
      { cast: false, receive: false },
    );
    this.group.add(...meshes);
  }

  private streets(): void {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), createSurface('street', { color: 0xb6bcc4, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(40, STREET_Y, -240);
    this.group.add(ground);
  }
}

function footprint(block: Block): Rect {
  return {
    minX: block.x - block.width / 2,
    maxX: block.x + block.width / 2,
    minZ: block.z - block.depth / 2,
    maxZ: block.z + block.depth / 2,
  };
}

function instanced(geometry: THREE.BufferGeometry, material: THREE.Material, list: Instance[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, list.length);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  list.forEach((item, i) => {
    matrix.makeScale(item.sx, item.sy, item.sz).setPosition(item.x, item.y, item.z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(item.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}
