import * as THREE from 'three';
import { CollisionWorld, ColliderKind } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

export interface LevelData {
  group: THREE.Group;
  world: CollisionWorld;
  checkpoints: CheckpointSystem;
  spawnPoint: THREE.Vector3;
  spawnYaw: number;
  respawnPoints: THREE.Vector3[];
  killY: number;
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);

const matWhite = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.88, metalness: 0.02 });
const matWhiteAlt = new THREE.MeshStandardMaterial({ color: 0xe8e9ea, roughness: 0.92, metalness: 0.02 });
const matConcrete = new THREE.MeshStandardMaterial({ color: 0xb7bbbd, roughness: 0.95, metalness: 0.0 });
const matRed = new THREE.MeshStandardMaterial({ color: 0xdb2626, roughness: 0.45, metalness: 0.1, emissive: 0x7a0f0f, emissiveIntensity: 0.55 });
const matRedDark = new THREE.MeshStandardMaterial({ color: 0xb21f1f, roughness: 0.55, metalness: 0.15 });
const matGlass = new THREE.MeshStandardMaterial({ color: 0x8fb8d9, roughness: 0.1, metalness: 0.7 });
const matMetal = new THREE.MeshStandardMaterial({ color: 0x74797e, roughness: 0.4, metalness: 0.75 });
const matGrate = new THREE.MeshStandardMaterial({ color: 0x33383d, roughness: 0.75, metalness: 0.3 });
const matWallrun = new THREE.MeshStandardMaterial({ color: 0xd8dadb, roughness: 0.8, metalness: 0.05 });

function addBlock(
  group: THREE.Group,
  world: CollisionWorld | null,
  kind: ColliderKind,
  cx: number, cy: number, cz: number,
  sx: number, sy: number, sz: number,
  material: THREE.Material,
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(unitBox, material);
  mesh.position.set(cx, cy, cz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (world) {
    const min = new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2);
    const max = new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2);
    world.addSolid(min, max, kind);
  }
  return mesh;
}

function addPlatform(
  group: THREE.Group, world: CollisionWorld,
  xMin: number, xMax: number, zMin: number, zMax: number, topY: number,
  material: THREE.Material = matWhite, thickness = 1,
): THREE.Mesh {
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const sx = xMax - xMin;
  const sz = zMax - zMin;
  return addBlock(group, world, 'ground', cx, topY - thickness / 2, cz, sx, thickness, sz, material);
}

function addStripe(group: THREE.Group, cx: number, topY: number, cz: number, sx: number, sz: number): void {
  addBlock(group, null, 'ground', cx, topY + 0.015, cz, sx, 0.03, sz, matRed, false);
}

function addDuct(group: THREE.Group, world: CollisionWorld, cx: number, baseY: number, cz: number, width: number, bottom: number, top: number, depth = 0.5): void {
  addBlock(group, world, 'wall', cx, baseY + (bottom + top) / 2, cz, width, top - bottom, depth, matMetal);
}

function addWallRun(group: THREE.Group, world: CollisionWorld, cx: number, baseY: number, zMin: number, zMax: number, thickness: number, height: number): void {
  const cz = (zMin + zMax) / 2;
  const sz = zMax - zMin;
  addBlock(group, world, 'wallrun', cx, baseY + height / 2, cz, thickness, height, sz, matWallrun);
  // vertical red "runner vision" stripe on the inner face
  const inset = thickness / 2 + 0.03;
  addBlock(group, null, 'ground', cx, baseY + height * 0.5, cz, 0.06, height * 0.7, sz * 0.5, matRed, false);
  void inset;
}

function addVaultBox(group: THREE.Group, world: CollisionWorld, cx: number, baseY: number, cz: number, sx: number, h: number, sz: number): void {
  addBlock(group, world, 'vault', cx, baseY + h / 2, cz, sx, h, sz, matRedDark);
  addStripe(group, cx, baseY + h, cz, sx * 0.9, sz * 0.9);
}

function addRailing(group: THREE.Group, world: CollisionWorld, cx: number, baseY: number, zMin: number, zMax: number, height = 0.9): void {
  const cz = (zMin + zMax) / 2;
  addBlock(group, world, 'wall', cx, baseY + height / 2, cz, 0.12, height, zMax - zMin, matMetal);
}

function addAC(group: THREE.Group, cx: number, baseY: number, cz: number): void {
  addBlock(group, null, 'ground', cx, baseY + 0.3, cz, 0.9, 0.6, 0.7, matConcrete, true);
  addBlock(group, null, 'ground', cx, baseY + 0.62, cz, 0.95, 0.05, 0.75, matGrate, true);
}

function addMarkerPylon(group: THREE.Group, cx: number, baseY: number, cz: number): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.22, 0.28, 1.4, 10);
  const mesh = new THREE.Mesh(geo, matRed);
  mesh.position.set(cx, baseY + 0.7, cz);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

function addFlag(group: THREE.Group, cx: number, baseY: number, cz: number): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), matMetal);
  pole.position.set(cx, baseY + 1.1, cz);
  group.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), matRed);
  flag.position.set(cx + 0.37, baseY + 1.95, cz);
  flag.rotation.y = Math.PI / 2;
  group.add(flag);
}

function addNearBuilding(group: THREE.Group, cx: number, cz: number, w: number, h: number, d: number, glass: boolean): void {
  const mesh = new THREE.Mesh(unitBox, glass ? matGlass : (Math.random() < 0.5 ? matWhiteAlt : matConcrete));
  mesh.position.set(cx, h / 2, cz);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function buildLevel(): LevelData {
  const group = new THREE.Group();
  const world = new CollisionWorld();
  const checkpoints = new CheckpointSystem();
  const respawnPoints: THREE.Vector3[] = [];

  // ============================================================ Section 1
  // Movement tutorial: a wide starting rooftop with a vault box and a short gap.
  addPlatform(group, world, -10, 10, -10, 14, 0, matWhite);
  addVaultBox(group, world, 0, 0, -2, 2.2, 0.6, 0.9);
  addAC(group, 6, 0, 6);
  addAC(group, -6, 0, 9);
  addRailing(group, world, -10, 0, -8, 12);
  addRailing(group, world, 10, 0, -8, 12);
  addStripe(group, 0, 0, -9, 6, 0.6);

  respawnPoints.push(new THREE.Vector3(0, 0.1, 10)); // index 0: spawn

  // gap1 (-10 -> -13.2)
  addPlatform(group, world, -9, 9, -27, -13.2, 0, matWhiteAlt);
  const cp1 = addMarkerPylon(group, 0, 0, -20);
  checkpoints.registerMarker(cp1);
  world.addTrigger(new THREE.Vector3(-4, 0, -21), new THREE.Vector3(4, 3, -19), 'checkpoint', 1);
  respawnPoints.push(new THREE.Vector3(0, 0.1, -20));

  // ============================================================ Section 2
  // Rooftop jumps across staggered heights.
  // gap2 (-27 -> -31.5)
  addPlatform(group, world, -6, 6, -38, -31.5, 0, matWhite);
  addStripe(group, 0, 0, -37, 5, 0.6);

  // gap3 (-38 -> -43.5)
  addPlatform(group, world, -5, 5, -50, -43.5, -1, matWhiteAlt);
  addStripe(group, 0, -1, -49, 4.5, 0.6);

  // gap4 (-50 -> -55)
  addPlatform(group, world, -5, 5, -61.5, -55, 0.5, matWhite);
  addStripe(group, 0, 0.5, -60.5, 4.5, 0.6);

  // gap5 (-61.5 -> -66)
  addPlatform(group, world, -8, 8, -78, -66, 0, matWhiteAlt);
  addAC(group, -5, 0, -70);
  const cp2 = addMarkerPylon(group, 0, 0, -72);
  checkpoints.registerMarker(cp2);
  world.addTrigger(new THREE.Vector3(-4, 0, -73), new THREE.Vector3(4, 3, -71), 'checkpoint', 2);
  respawnPoints.push(new THREE.Vector3(0, 0.1, -72));

  // ============================================================ Section 3
  // Sliding challenge: a long rooftop lined with low ventilation ducts.
  addPlatform(group, world, -7, 7, -112, -78, 0, matWhite);
  for (const z of [-84, -90, -96, -102, -106]) {
    addDuct(group, world, 0, 0, z, 14.8, 1.0, 2.6, 0.55);
  }
  addStripe(group, 0, 0, -79, 4, 0.5);
  const cp3 = addMarkerPylon(group, 0, 0, -110);
  checkpoints.registerMarker(cp3);
  world.addTrigger(new THREE.Vector3(-4, 0, -111), new THREE.Vector3(4, 3, -109), 'checkpoint', 3);
  respawnPoints.push(new THREE.Vector3(0, 0.1, -110));

  // ============================================================ Section 4
  // Wall run: the gap is too wide to clear with a normal jump.
  addStripe(group, 3, 0, -111, 3, 1.2);
  addWallRun(group, world, 8, 0, -122, -112, 1.0, 5);
  addPlatform(group, world, -7, 9, -133, -122, 0, matWhiteAlt);
  const cp4 = addMarkerPylon(group, 1, 0, -127);
  checkpoints.registerMarker(cp4);
  world.addTrigger(new THREE.Vector3(-2, 0, -128), new THREE.Vector3(4, 3, -126), 'checkpoint', 4);
  respawnPoints.push(new THREE.Vector3(1, 0.1, -127));

  // ============================================================ Section 5
  // Parkour combination: vault, jump, wall run, slide.
  addPlatform(group, world, -7, 9, -142, -133, 0, matWhite);
  addVaultBox(group, world, 1, 0, -138, 2.4, 0.6, 0.9);
  addStripe(group, 1, 0, -141, 4, 0.6);

  // gap7 (-142 -> -147)
  addPlatform(group, world, -6, 8, -154, -147, 0.3, matWhite);
  addStripe(group, -2, 0.3, -153, 3, 1.2);

  // gap8, wall run on the left side (-154 -> -161)
  addWallRun(group, world, -6.8, 0.3, -161, -154, 1.0, 5);

  addPlatform(group, world, -6, 8, -170, -161, 0.3, matWhiteAlt);
  addDuct(group, world, 1, 0.3, -166, 14.8, 1.0, 2.6, 0.55);

  // gap9 (-170 -> -174.5)
  addStripe(group, 0, 0.3, -169, 4, 0.5);
  addPlatform(group, world, -8, 8, -186, -174.5, 0, matWhite);
  const cp5 = addMarkerPylon(group, 0, 0, -180);
  checkpoints.registerMarker(cp5);
  world.addTrigger(new THREE.Vector3(-3, 0, -181), new THREE.Vector3(3, 3, -179), 'checkpoint', 5);
  respawnPoints.push(new THREE.Vector3(0, 0.1, -180));

  // ============================================================ Section 6
  // Final sprint toward the finish line.
  addPlatform(group, world, -9, 9, -200, -191, 0, matWhiteAlt);
  addStripe(group, 0, 0, -199, 6, 0.6);

  addPlatform(group, world, -9, 9, -214, -205, 0, matWhite);
  addStripe(group, 0, 0, -213, 6, 0.6);
  const cp6 = addMarkerPylon(group, 0, 0, -209);
  checkpoints.registerMarker(cp6);
  world.addTrigger(new THREE.Vector3(-3, 0, -210), new THREE.Vector3(3, 3, -208), 'checkpoint', 6);
  respawnPoints.push(new THREE.Vector3(0, 0.1, -209));

  addPlatform(group, world, -11, 11, -245, -219, 0, matWhiteAlt);
  addStripe(group, 0, 0, -220, 8, 0.6);
  addRailing(group, world, -11, 0, -244, -220);
  addRailing(group, world, 11, 0, -244, -220);

  // finish arch
  addBlock(group, world, 'wall', -8, 2, -238, 0.6, 4, 0.6, matRedDark);
  addBlock(group, world, 'wall', 8, 2, -238, 0.6, 4, 0.6, matRedDark);
  addBlock(group, null, 'ground', 0, 4, -238, 16.6, 0.5, 0.5, matRed, false);
  addStripe(group, 0, 0, -238, 16, 2);
  for (const x of [-8, -4, 0, 4, 8]) addFlag(group, x, 0, -244);

  world.addTrigger(new THREE.Vector3(-11, 0, -239), new THREE.Vector3(11, 4.2, -237), 'finish', 0);

  // ===================================================== Background dressing
  // Near-path skyscrapers flanking the playable corridor for close-range parallax.
  for (let z = 10; z > -250; z -= 17) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const dist = THREE.MathUtils.randFloat(22, 38);
    const w = THREE.MathUtils.randFloat(10, 20);
    const d = THREE.MathUtils.randFloat(12, 22);
    const h = THREE.MathUtils.randFloat(20, 60);
    addNearBuilding(group, side * dist, z + THREE.MathUtils.randFloat(-4, 4), w, h, d, Math.random() < 0.35);
    if (Math.random() < 0.3) {
      addNearBuilding(group, -side * THREE.MathUtils.randFloat(24, 40), z + THREE.MathUtils.randFloat(-4, 4), w * 0.8, h * 0.7, d * 0.8, Math.random() < 0.3);
    }
  }

  return {
    group,
    world,
    checkpoints,
    spawnPoint: new THREE.Vector3(0, 0.1, 10),
    spawnYaw: 0,
    respawnPoints,
    killY: -14,
  };
}
