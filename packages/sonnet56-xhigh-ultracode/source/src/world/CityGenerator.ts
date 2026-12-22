/**
 * The city around the course: instanced buildings, streets far below, traffic, birds and
 * steam. None of it collides, so nothing here is allowed to reach the playable space.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { createRandom } from '../core/math.ts';
import type { CityView } from '../render/contracts.ts';
import { facadeMaterial, FACADES } from '../render/materials.ts';
import { puffTexture, streetTexture } from '../render/textures.ts';
import type { LevelData } from './types.ts';

/** Distance between street centre lines. */
const PITCH = 42;
/** Buildings closer than this to the course must be far below it. */
const CLEARANCE = 15;
/** Tallest roof allowed inside the clearance zone. */
const LOW_ROOF = 9;

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

type Variant = 'white' | 'stone' | 'glass';

interface Block {
  x: number;
  z: number;
  y: number;
  w: number;
  h: number;
  d: number;
  tint: Color;
}

/** Plan-view footprints of everything the player can reach. */
function courseRects(level: LevelData): Rect[] {
  const rects: Rect[] = level.boxes.map((b) => ({ x0: b.min[0], x1: b.max[0], z0: b.min[2], z1: b.max[2] }));
  for (const zip of level.ziplines) {
    for (let t = 0; t <= 1.0001; t += 0.125) {
      const x = zip.a[0] + (zip.b[0] - zip.a[0]) * t;
      const z = zip.a[2] + (zip.b[2] - zip.a[2]) * t;
      rects.push({ x0: x - 2, x1: x + 2, z0: z - 5, z1: z + 5 });
    }
  }
  return rects;
}

const gap = (a: Rect, b: Rect): number =>
  Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));

export function createCity(level: LevelData): CityView {
  const group = new Group();
  group.name = 'city';
  const random = createRandom(90210);
  const between = (lo: number, hi: number): number => lo + random() * (hi - lo);
  const course = courseRects(level);
  /** Scenery the course data already places; the generator keeps out of its way. */
  const reserved: Rect[] = level.decor
    .filter((d) => d.kind === 'crane')
    .map((d) => ({ x0: d.pos[0] - 6, x1: d.pos[0] + 6, z0: d.pos[2] - 6, z1: d.pos[2] + 6 }));

  const blocks: Record<Variant, Block[]> = { white: [], stone: [], glass: [] };
  const accents: Block[] = [];
  const clutter: Block[] = [];
  const masts: Block[] = [];

  const pickVariant = (): Variant => {
    const r = random();
    return r < 0.45 ? 'white' : r < 0.72 ? 'stone' : 'glass';
  };

  const tintFor = (variant: Variant): Color => {
    const shade = between(0.86, 1.04);
    if (variant === 'white' && random() < 0.05) return new Color(1.0, 0.62, 0.3);
    if (variant === 'glass') return new Color(shade * 0.9, shade * 0.98, shade * 1.05);
    return new Color(shade, shade, shade * between(0.98, 1.05));
  };

  const addBuilding = (x: number, z: number, w: number, d: number, height: number, distance: number): void => {
    const variant = pickVariant();
    const tint = tintFor(variant);
    const list = blocks[variant];
    const stepped = height > 38 && random() < 0.28;
    const baseHeight = stepped ? height * 0.74 : height;
    list.push({ x, z, y: 0, w, d, h: baseHeight, tint });
    let roof = baseHeight;
    let roofW = w;
    let roofD = d;
    if (stepped) {
      roofW = w * between(0.55, 0.75);
      roofD = d * between(0.55, 0.75);
      list.push({ x, z, y: baseHeight, w: roofW, d: roofD, h: height - baseHeight, tint });
      roof = height;
    }
    if (random() < 0.09 && height > 20) {
      const color = random() < 0.55 ? new Color(0xd8261d) : new Color(0xee7a22);
      accents.push({ x, z, y: baseHeight - between(2.6, 4.2), w: w + 0.35, d: d + 0.35, h: 1.1, tint: color });
    }
    // Plant on roofs close enough to be read.
    if (distance < 190 && roof < 90) {
      const count = 1 + Math.floor(random() * 4);
      for (let i = 0; i < count; i++) {
        const cw = between(1.5, Math.max(1.6, roofW * 0.28));
        const cd = between(1.5, Math.max(1.6, roofD * 0.28));
        clutter.push({
          x: x + between(-0.5, 0.5) * (roofW - cw - 1),
          z: z + between(-0.5, 0.5) * (roofD - cd - 1),
          y: roof,
          w: cw,
          d: cd,
          h: between(0.6, 2.4),
          tint: new Color().setScalar(between(0.55, 0.95)),
        });
      }
    }
    if (height > 62 && random() < 0.45) masts.push({ x, z, y: roof, w: 0.5, d: 0.5, h: between(7, 22), tint: new Color(random() < 0.3 ? 0xd8261d : 0x8e98a8) });
  };

  // The view from the start toward the finish stays open.
  const inSightline = (x: number, z: number): boolean => x > -20 && x < 215 && z > -390 && z < 10;

  for (let ix = -13; ix < 18; ix++) {
    for (let iz = -23; iz < 10; iz++) {
      const cx = ix * PITCH + PITCH / 2;
      const cz = iz * PITCH + PITCH / 2;
      // Lots inside the block: one large, two halves or four quarters.
      const layout = random();
      const lots: [number, number, number, number][] =
        layout < 0.35
          ? [[0, 0, 30, 30]]
          : layout < 0.7
            ? random() < 0.5
              ? [[-8, 0, 14, 30], [8, 0, 14, 30]]
              : [[0, -8, 30, 14], [0, 8, 30, 14]]
            : [[-8, -8, 14, 14], [8, -8, 14, 14], [-8, 8, 14, 14], [8, 8, 14, 14]];

      for (const [ox, oz, maxW, maxD] of lots) {
        const w = maxW * between(0.72, 1);
        const d = maxD * between(0.72, 1);
        const x = cx + ox;
        const z = cz + oz;
        const rect = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
        let distance = Infinity;
        for (const r of course) {
          distance = Math.min(distance, gap(rect, r));
          if (distance === 0) break;
        }
        if (reserved.some((r) => gap(rect, r) === 0)) continue;

        let height: number;
        if (distance < CLEARANCE) {
          if (random() < 0.3) continue;
          height = between(4, LOW_ROOF);
        } else if (distance < 75) {
          height = 9 + Math.pow(random(), 1.25) * 34;
          if (distance > 34 && random() < 0.16) height += between(8, 22);
        } else if (distance < 260) {
          height = 13 + Math.pow(random(), 1.7) * 62;
          if (random() < 0.06) height += between(30, 70);
        } else {
          height = 18 + Math.pow(random(), 2) * 100;
          if (random() < 0.08) height += between(50, 110);
        }
        if (inSightline(x, z)) height = Math.min(height, distance < 60 ? 38 : 46);
        addBuilding(x, z, w, d, height, distance);
      }
    }
  }

  // A far skyline: tall, slim towers that dissolve into the haze.
  for (let i = 0; i < 170; i++) {
    const angle = random() * Math.PI * 2;
    const radius = between(640, 980);
    const x = 90 + Math.cos(angle) * radius;
    const z = -180 + Math.sin(angle) * radius;
    const cluster = Math.max(0, -Math.sin(angle)); // taller to the north, ahead of the runner
    const height = between(60, 130) + cluster * between(20, 140);
    const variant: Variant = random() < 0.6 ? 'glass' : 'white';
    const tint = tintFor(variant);
    const w = between(16, 34);
    blocks[variant].push({ x, z, y: 0, w, d: between(16, 34), h: height, tint });
    if (random() < 0.4) blocks[variant].push({ x, z, y: height, w: w * 0.6, d: w * 0.6, h: between(10, 34), tint });
  }

  // ---------------------------------------------------------------------------------------
  // Instanced meshes
  // ---------------------------------------------------------------------------------------
  const unitBox = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const materials = {
    white: facadeMaterial(FACADES.white),
    stone: facadeMaterial(FACADES.stone),
    glass: facadeMaterial(FACADES.glass),
    accent: new MeshStandardMaterial({ roughness: 0.55, emissive: 0x1a0502 }),
    plant: new MeshStandardMaterial({ color: 0xc9d0da, roughness: 0.75 }),
    mast: new MeshBasicMaterial(),
  };

  const matrix = new Matrix4();
  const position = new Vector3();
  const scale = new Vector3();
  const rotation = new Quaternion();
  const instanced = (list: Block[], geometry: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial): InstancedMesh => {
    const mesh = new InstancedMesh(geometry, material, list.length);
    list.forEach((b, i) => {
      matrix.compose(position.set(b.x, b.y, b.z), rotation, scale.set(b.w, b.h, b.d));
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, b.tint);
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  };
  instanced(blocks.white, unitBox, materials.white);
  instanced(blocks.stone, unitBox, materials.stone);
  instanced(blocks.glass, unitBox, materials.glass);
  instanced(accents, unitBox, materials.accent);
  instanced(clutter, unitBox, materials.plant);
  instanced(masts, unitBox, materials.mast);

  // Streets.
  const streets = streetTexture();
  const span = PITCH * 70;
  streets.repeat.set(70, 70);
  const ground = new Mesh(new PlaneGeometry(span, span).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: streets, roughness: 0.95 }));
  ground.position.y = level.floorY + 0.02;
  group.add(ground);

  // ---------------------------------------------------------------------------------------
  // Life: traffic, birds, steam
  // ---------------------------------------------------------------------------------------
  interface Car {
    alongX: boolean;
    line: number;
    start: number;
    speed: number;
  }
  const cars: Car[] = [];
  for (let i = 0; i < 240; i++) {
    const alongX = random() < 0.5;
    const road = alongX ? Math.round(between(-12, 4)) : Math.round(between(-7, 11));
    const direction = random() < 0.5 ? 1 : -1;
    cars.push({ alongX, line: road * PITCH + direction * 2.3, start: between(-520, 620), speed: direction * between(6, 14) });
  }
  const carGeometry = new BoxGeometry(4.3, 1.5, 2).translate(0, 0.75, 0);
  const carMaterial = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.3 });
  const traffic = new InstancedMesh(carGeometry, carMaterial, cars.length);
  traffic.instanceMatrix.setUsage(DynamicDrawUsage);
  traffic.frustumCulled = false;
  const paints = [0xf2f4f8, 0xf2f4f8, 0xf2f4f8, 0x2a303b, 0xd8261d, 0xf0a11e, 0x3f78c8];
  cars.forEach((_, i) => traffic.setColorAt(i, new Color(paints[Math.floor(random() * paints.length)])));
  group.add(traffic);
  const quarter = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
  const straight = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const moveTraffic = (time: number): void => {
    cars.forEach((car, i) => {
      const along = ((((car.start + car.speed * time + 560) % 1200) + 1200) % 1200) - 560;
      if (car.alongX) position.set(along, level.floorY + 0.05, car.line);
      else position.set(car.line, level.floorY + 0.05, along - 200);
      matrix.compose(position, car.alongX ? straight : quarter, one);
      traffic.setMatrixAt(i, matrix);
    });
    traffic.instanceMatrix.needsUpdate = true;
  };
  moveTraffic(0);

  // Birds: two flapping triangles each.
  const wings = new BufferGeometry();
  wings.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.25, 0, 0, 0.25, -0.9, 0.18, 0.1, 0, 0, 0.25, 0, 0, -0.25, 0.9, 0.18, 0.1]), 3));
  const birdMaterial = new MeshBasicMaterial({ color: 0x3a4656, side: DoubleSide });
  const birds = new InstancedMesh(wings, birdMaterial, 36);
  birds.instanceMatrix.setUsage(DynamicDrawUsage);
  birds.frustumCulled = false;
  group.add(birds);
  const flocks = [
    { x: -30, y: 68, z: -120, r: 26 },
    { x: 130, y: 74, z: -250, r: 34 },
    { x: 60, y: 82, z: -420, r: 40 },
  ];
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const moveBirds = (time: number): void => {
    for (let i = 0; i < birds.count; i++) {
      const flock = flocks[i % flocks.length]!;
      const angle = time * 0.12 + (i * 0.11) % 1.6;
      const spread = (i % 6) * 1.7;
      position.set(flock.x + Math.cos(angle) * (flock.r + spread), flock.y + Math.sin(time * 0.7 + i) * 1.6 + (i % 4), flock.z + Math.sin(angle) * (flock.r + spread));
      turn.setFromAxisAngle(up, -angle);
      scale.set(1, 0.4 + Math.abs(Math.sin(time * 6 + i)) * 2.6, 1);
      matrix.compose(position, turn, scale);
      birds.setMatrixAt(i, matrix);
    }
    birds.instanceMatrix.needsUpdate = true;
  };
  moveBirds(0);

  // Steam from a few rooftops near the route.
  const vents = blocks.white
    .concat(blocks.stone)
    .filter((b) => b.y === 0 && b.h > 18 && b.h < 45 && Math.hypot(b.x - 80, b.z + 180) < 200)
    .filter((_, i) => i % 5 === 0)
    .slice(0, 14);
  const perVent = 9;
  const steamPositions = new Float32Array(vents.length * perVent * 3);
  const steamGeometry = new BufferGeometry();
  steamGeometry.setAttribute('position', new BufferAttribute(steamPositions, 3).setUsage(DynamicDrawUsage));
  const puff = puffTexture();
  const steamMaterial = new PointsMaterial({ map: puff, size: 5.5, transparent: true, opacity: 0.42, depthWrite: false, color: new Color(0xffffff) });
  const steam = new Points(steamGeometry, steamMaterial);
  steam.frustumCulled = false;
  group.add(steam);
  const moveSteam = (time: number): void => {
    let k = 0;
    vents.forEach((vent, j) => {
      for (let i = 0; i < perVent; i++) {
        const t = (time * 0.16 + i / perVent + j * 0.37) % 1;
        steamPositions[k++] = vent.x + t * 5 + Math.sin(i * 2.1) * 0.6;
        steamPositions[k++] = vent.h + 0.5 + t * 11;
        steamPositions[k++] = vent.z + t * 2 + Math.cos(i * 1.7) * 0.6;
      }
    });
    steamGeometry.getAttribute('position').needsUpdate = true;
  };
  moveSteam(0);

  // A few distant tower cranes to break up the skyline.
  const craneMaterial = new MeshBasicMaterial({ color: 0xc4463a });
  const stick = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const craneParts: Block[] = [];
  for (const [x, z, height, jib] of [[-190, -340, 108, 44], [300, -470, 132, -52], [330, 40, 96, -38], [-120, -620, 150, 56]] as const) {
    const tint = new Color(1, 1, 1);
    craneParts.push({ x, z, y: 0, w: 2.2, d: 2.2, h: height, tint });
    craneParts.push({ x: x + jib * 0.33, z, y: height, w: Math.abs(jib) * 1.3, d: 1.6, h: 1.4, tint });
    craneParts.push({ x, z, y: height, w: 1.4, d: 1.4, h: 9, tint });
    craneParts.push({ x: x - jib * 0.28, z, y: height - 2.4, w: 5, d: 3, h: 2.4, tint });
    craneParts.push({ x: x + jib * 0.8, z, y: height * 0.68, w: 0.3, d: 0.3, h: height * 0.32, tint });
  }
  instanced(craneParts, stick, craneMaterial);

  return {
    group,
    update(time) {
      moveTraffic(time);
      moveBirds(time);
      moveSteam(time);
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) object.geometry.dispose();
        if (object instanceof InstancedMesh) object.dispose();
      });
      for (const material of Object.values(materials)) material.dispose();
      (ground.material as MeshStandardMaterial).dispose();
      carMaterial.dispose();
      birdMaterial.dispose();
      steamMaterial.dispose();
      craneMaterial.dispose();
      streets.dispose();
      puff.dispose();
      group.clear();
    },
  };
}
