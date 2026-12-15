import * as THREE from 'three';
import {
  createFacadeTexture,
  createSignMaterial,
  mulberry32,
  type FacadeStyle,
  type SharedMaterials,
} from './Materials';

interface Proto {
  name: string;
  w: number;
  h: number;
  d: number;
  style: FacadeStyle;
  seed: number;
  roof: keyof Pick<SharedMaterials, 'whiteWarm' | 'offWhite' | 'lightGrey' | 'concrete' | 'dark' | 'metalLight'>;
  roughness: number;
  metalness: number;
}

const PROTOS: Proto[] = [
  { name: 'glassBlue', w: 18, h: 68, d: 18, style: 'glass', seed: 11, roof: 'lightGrey', roughness: 0.24, metalness: 0.42 },
  { name: 'glassSky', w: 14, h: 44, d: 14, style: 'glass', seed: 12, roof: 'offWhite', roughness: 0.26, metalness: 0.38 },
  { name: 'glassTeal', w: 20, h: 38, d: 16, style: 'glass', seed: 13, roof: 'lightGrey', roughness: 0.25, metalness: 0.4 },
  { name: 'whiteOffices', w: 22, h: 42, d: 18, style: 'offices', seed: 21, roof: 'whiteWarm', roughness: 0.72, metalness: 0.04 },
  { name: 'whiteLow', w: 24, h: 24, d: 18, style: 'offices', seed: 22, roof: 'offWhite', roughness: 0.76, metalness: 0.03 },
  { name: 'concreteMid', w: 18, h: 32, d: 18, style: 'concrete', seed: 31, roof: 'concrete', roughness: 0.9, metalness: 0.03 },
  { name: 'concreteLow', w: 26, h: 18, d: 20, style: 'concrete', seed: 32, roof: 'lightGrey', roughness: 0.92, metalness: 0.02 },
  { name: 'darkTower', w: 16, h: 58, d: 16, style: 'darkGlass', seed: 41, roof: 'dark', roughness: 0.3, metalness: 0.5 },
  { name: 'whiteSlim', w: 12, h: 82, d: 12, style: 'offices', seed: 51, roof: 'whiteWarm', roughness: 0.68, metalness: 0.05 },
];

const PROTO_INDEX = new Map(PROTOS.map((p, i) => [p.name, i]));

interface Placement {
  proto: number;
  x: number;
  z: number;
  rot: number;
  sx: number;
  sy: number;
  sz: number;
  halfX: number;
  halfZ: number;
  topY: number;
  side: number;
  col: number;
  row: number;
  key: string;
}

interface ProtoChoice {
  name: string;
  targetTop: number;
}

function pickProto(col: number, rand: number): ProtoChoice {
  const lerp = (a: number, b: number) => a + (b - a) * rand;
  if (col === 0) {
    if (rand < 0.28) return { name: 'concreteLow', targetTop: lerp(15, 22) };
    if (rand < 0.62) return { name: 'whiteLow', targetTop: lerp(20, 29) };
    if (rand < 0.86) return { name: 'concreteMid', targetTop: lerp(25, 34) };
    return { name: 'whiteOffices', targetTop: lerp(31, 38) };
  }
  if (col === 1) {
    if (rand < 0.2) return { name: 'concreteLow', targetTop: lerp(19, 28) };
    if (rand < 0.45) return { name: 'whiteOffices', targetTop: lerp(30, 46) };
    if (rand < 0.67) return { name: 'glassSky', targetTop: lerp(28, 46) };
    if (rand < 0.84) return { name: 'concreteMid', targetTop: lerp(28, 42) };
    return { name: 'darkTower', targetTop: lerp(34, 52) };
  }
  if (col === 2) {
    if (rand < 0.28) return { name: 'glassBlue', targetTop: lerp(42, 80) };
    if (rand < 0.48) return { name: 'darkTower', targetTop: lerp(40, 68) };
    if (rand < 0.7) return { name: 'whiteOffices', targetTop: lerp(36, 58) };
    if (rand < 0.88) return { name: 'glassTeal', targetTop: lerp(36, 62) };
    return { name: 'whiteSlim', targetTop: lerp(52, 90) };
  }
  if (rand < 0.3) return { name: 'whiteSlim', targetTop: lerp(62, 122) };
  if (rand < 0.56) return { name: 'glassBlue', targetTop: lerp(55, 104) };
  if (rand < 0.78) return { name: 'darkTower', targetTop: lerp(50, 94) };
  if (rand < 0.92) return { name: 'glassTeal', targetTop: lerp(45, 88) };
  return { name: 'glassSky', targetTop: lerp(38, 70) };
}

export interface CityResult {
  group: THREE.Group;
  buildingCount: number;
}

const COLUMN_X = [29, 54, 81, 110, 141, 175, 212, 252];
const ROW_START_Z = 58;
const ROW_STEP = 27;
const ROW_COUNT = 19;

/**
 * Builds a layered backdrop city entirely from shared geometry, instanced
 * meshes and procedural facade textures. Nothing here has collision: the
 * playable rooftops live in Level.ts and are clearly separated from this grid.
 */
export function createCity(scene: THREE.Scene, mats: SharedMaterials): CityResult {
  const group = new THREE.Group();
  group.name = 'BackdropCity';
  scene.add(group);

  const rnd = mulberry32(20260707);

  // ---------------------------------------------------------------------------
  // Materials & prototype instanced meshes
  // ---------------------------------------------------------------------------
  const protoMaterials: THREE.Material[][] = PROTOS.map((p) => {
    const tex = createFacadeTexture(p.style, p.seed);
    tex.repeat.set(Math.max(1, Math.round(p.w / 8)), Math.max(1, Math.round(p.h / 8)));
    const side = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: p.roughness,
      metalness: p.metalness,
      envMapIntensity: p.style === 'glass' || p.style === 'darkGlass' ? 1.35 : 0.5,
      color: p.name === 'glassSky' ? 0xe3f3ff : 0xffffff,
    });
    const roof = mats[p.roof];
    return [side, side, roof, roof, side, side];
  });

  // ---------------------------------------------------------------------------
  // Placement grid on both sides of the course
  // ---------------------------------------------------------------------------
  const placements: Placement[][] = PROTOS.map(() => []);
  const lookup = new Map<string, Placement>();

  for (const side of [-1, 1]) {
    for (let col = 0; col < COLUMN_X.length; col++) {
      for (let row = 0; row < ROW_COUNT; row++) {
        const skipChance = col === 0 ? 0.07 : col === 1 ? 0.1 : col === 2 ? 0.15 : 0.24;
        if (rnd() < skipChance) continue;
        // Keep a couple of long avenues open through the grid.
        if ((row === 7 || row === 15) && col >= 2) continue;

        const choice = pickProto(col, rnd());
        const protoIndex = PROTO_INDEX.get(choice.name);
        if (protoIndex === undefined) continue;
        const proto = PROTOS[protoIndex];

        const sx = 0.84 + rnd() * 0.28;
        const sz = 0.84 + rnd() * 0.28;
        const sy = Math.max(0.55, Math.min(1.45, choice.targetTop / proto.h));
        const rot = col === 0 ? 0 : Math.floor(rnd() * 4) * (Math.PI / 2);
        const swapped = Math.abs(Math.sin(rot)) > 0.5;
        const halfX = (swapped ? proto.d * sz : proto.w * sx) * 0.5;
        const halfZ = (swapped ? proto.w * sx : proto.d * sz) * 0.5;

        const baseX = COLUMN_X[col] + (rnd() * 2 - 1) * 3.2;
        const z = ROW_START_Z - row * ROW_STEP + (rnd() * 2 - 1) * 4.2;
        const placement: Placement = {
          proto: protoIndex,
          x: side * baseX,
          z,
          rot,
          sx,
          sy,
          sz,
          halfX,
          halfZ,
          topY: proto.h * sy,
          side,
          col,
          row,
          key: `${side}:${col}:${row}`,
        };
        placements[protoIndex].push(placement);
        lookup.set(placement.key, placement);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Realize instanced meshes
  // ---------------------------------------------------------------------------
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let buildingCount = 0;

  PROTOS.forEach((proto, protoIndex) => {
    const list = placements[protoIndex];
    if (list.length === 0) return;
    const geometry = new THREE.BoxGeometry(proto.w, proto.h, proto.d);
    const mesh = new THREE.InstancedMesh(geometry, protoMaterials[protoIndex], list.length);
    mesh.name = `City_${proto.name}`;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    list.forEach((p, i) => {
      dummy.position.set(p.x, p.topY * 0.5, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Subtle brightness variation keeps repeated prototypes from looking cloned.
      const brightness = 0.88 + rnd() * 0.12;
      color.setRGB(brightness, brightness * (0.985 + rnd() * 0.015), brightness * (0.97 + rnd() * 0.03));
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    buildingCount += list.length;
  });

  // ---------------------------------------------------------------------------
  // Ground far below (mostly hidden by haze and lower roofs)
  // ---------------------------------------------------------------------------
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshStandardMaterial({ color: 0x536574, roughness: 1, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.35, -160);
  ground.receiveShadow = false;
  group.add(ground);

  // A couple of avenue strips break up the ground plane when glimpsed from roofs.
  const avenueMat = new THREE.MeshStandardMaterial({ color: 0x3f4e5b, roughness: 0.95 });
  for (const x of [-14, 15]) {
    const avenue = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1100), avenueMat);
    avenue.rotation.x = -Math.PI / 2;
    avenue.position.set(x, -0.28, -150);
    group.add(avenue);
  }

  // ---------------------------------------------------------------------------
  // Distant hazy skyline silhouettes
  // ---------------------------------------------------------------------------
  const farCount = 74;
  const farGeo = new THREE.BoxGeometry(1, 1, 1);
  const farMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const farMesh = new THREE.InstancedMesh(farGeo, farMat, farCount);
  farMesh.name = 'FarSkyline';
  for (let i = 0; i < farCount; i++) {
    let x: number;
    let z: number;
    let w: number;
    let d: number;
    let h: number;
    if (i < 34) {
      // Wall of towers beyond the finish.
      x = (rnd() * 2 - 1) * 520;
      z = -540 - rnd() * 360;
      w = 26 + rnd() * 34;
      d = 26 + rnd() * 34;
      h = 80 + rnd() * 150;
    } else {
      // Flanks left/right and behind the start.
      const side = rnd() > 0.5 ? 1 : -1;
      x = side * (320 + rnd() * 260);
      z = 160 - rnd() * 760;
      w = 28 + rnd() * 36;
      d = 28 + rnd() * 36;
      h = 70 + rnd() * 140;
    }
    dummy.position.set(x, h * 0.5, z);
    dummy.rotation.set(0, rnd() * Math.PI, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    farMesh.setMatrixAt(i, dummy.matrix);
    const shade = 0.72 + rnd() * 0.2;
    color.setRGB(shade * 0.7, shade * 0.86, shade);
    farMesh.setColorAt(i, color);
  }
  farMesh.instanceMatrix.needsUpdate = true;
  if (farMesh.instanceColor) farMesh.instanceColor.needsUpdate = true;
  farMesh.computeBoundingSphere();
  group.add(farMesh);
  buildingCount += farCount;

  // ---------------------------------------------------------------------------
  // Rooftop antennas and red signal beacons on the near rows
  // ---------------------------------------------------------------------------
  const antennaSpots: Placement[] = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < ROW_COUNT; row++) {
      const p = lookup.get(`${side}:0:${row}`) ?? lookup.get(`${side}:1:${row}`);
      if (p && p.topY > 24 && row % 2 === (side > 0 ? 0 : 1)) antennaSpots.push(p);
    }
  }
  if (antennaSpots.length > 0) {
    const mastGeo = new THREE.BoxGeometry(0.38, 1, 0.38);
    const mastMat = new THREE.MeshStandardMaterial({ color: 0xcf1f2b, roughness: 0.5, metalness: 0.2 });
    const masts = new THREE.InstancedMesh(mastGeo, mastMat, antennaSpots.length);
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.22, 0.22), mastMat, antennaSpots.length * 2);
    antennaSpots.forEach((p, i) => {
      const height = 7 + ((i * 37) % 9);
      dummy.position.set(p.x, p.topY + height * 0.5, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      masts.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.topY + height - 0.8, p.z);
      dummy.scale.set(3.4, 1, 1);
      dummy.updateMatrix();
      bars.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(p.x, p.topY + height - 2.4, p.z);
      dummy.scale.set(2.2, 1, 1);
      dummy.updateMatrix();
      bars.setMatrixAt(i * 2 + 1, dummy.matrix);
    });
    masts.instanceMatrix.needsUpdate = true;
    bars.instanceMatrix.needsUpdate = true;
    masts.computeBoundingSphere();
    bars.computeBoundingSphere();
    group.add(masts, bars);
  }

  // ---------------------------------------------------------------------------
  // A few narrow skybridges between the first two building rows
  // ---------------------------------------------------------------------------
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xe7edf2, roughness: 0.55, metalness: 0.15 });
  let bridgeCount = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < ROW_COUNT && bridgeCount < 5; row++) {
      if (row % 3 !== 1) continue;
      const near = lookup.get(`${side}:0:${row}`);
      const far = lookup.get(`${side}:1:${row}`);
      if (!near || !far) continue;
      const nearOuter = near.x + side * near.halfX;
      const farInner = far.x - side * far.halfX;
      const gap = Math.abs(farInner - nearOuter);
      const y = Math.min(near.topY, far.topY) - 5.5;
      if (gap < 2 || gap > 20 || y < 7) continue;
      const midX = (nearOuter + farInner) * 0.5;
      const midZ = (near.z + far.z) * 0.5;
      const bridge = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(gap + 2.2, 0.65, 2.6), bridgeMat);
      bridge.add(slab);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(gap + 2.0, 2.05, 2.3), mats.glass);
      glass.position.y = 1.32;
      bridge.add(glass);
      for (const yy of [0.36, 2.38]) {
        for (const zz of [-1.2, 1.2]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(gap + 2.3, 0.16, 0.16), mats.red);
          rail.position.set(0, yy, zz);
          bridge.add(rail);
        }
      }
      bridge.position.set(midX, y, midZ);
      group.add(bridge);
      bridgeCount++;
    }
  }

  // ---------------------------------------------------------------------------
  // Large, sparse rooftop billboards facing the course
  // ---------------------------------------------------------------------------
  const billboardSpecs: Array<{ side: number; row: number; col: number; text: string; sub: string; bg: string; fg: string }> = [
    { side: 1, row: 3, col: 0, text: 'MERIDIAN', sub: 'HEIGHTS · 07', bg: '#f4f6f8', fg: '#122030' },
    { side: -1, row: 6, col: 0, text: 'HALCYON', sub: 'URBAN SYSTEMS', bg: '#e51f2d', fg: '#ffffff' },
    { side: 1, row: 10, col: 0, text: 'VECTOR', sub: 'RUN THE CITY', bg: '#122030', fg: '#ffffff' },
    { side: -1, row: 13, col: 0, text: 'SECTOR 07', sub: 'NO BRAKES', bg: '#f4f6f8', fg: '#122030' },
  ];
  for (const spec of billboardSpecs) {
    const p = lookup.get(`${spec.side}:${spec.col}:${spec.row}`);
    if (!p) continue;
    const width = Math.min(11.5, p.halfX * 1.45);
    const height = width * 0.31;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      createSignMaterial({
        text: spec.text,
        subtext: spec.sub,
        bg: spec.bg,
        fg: spec.fg,
        width: 640,
        height: 200,
        accent: spec.bg === '#f4f6f8' ? 'rgba(229,31,45,0.95)' : 'rgba(0,0,0,0.22)',
      }),
    );
    // Sits on the inner facade, facing the playable corridor.
    plane.position.set(p.x - p.side * (p.halfX + 0.12), Math.max(13, Math.min(p.topY - 5.5, 25)), p.z);
    plane.rotation.y = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(plane);

    // Slim dark frame behind each billboard.
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.35, height + 0.5, width + 0.6), mats.dark);
    frame.position.copy(plane.position);
    frame.position.x += p.side * 0.24;
    group.add(frame);
  }

  return { group, buildingCount };
}
