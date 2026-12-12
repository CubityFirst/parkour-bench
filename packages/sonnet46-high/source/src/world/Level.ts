import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { GameState } from '../game/GameState';

export interface LevelData {
  spawnPos: THREE.Vector3;
  checkpoints: Array<{ pos: THREE.Vector3; index: number }>;
  scene: THREE.Scene;
}

// Shared materials
const matWhite = new THREE.MeshLambertMaterial({ color: 0xf5f5f0 });
const matWhiteShiny = new THREE.MeshPhongMaterial({ color: 0xfafaf8, shininess: 30 });
const matGray = new THREE.MeshLambertMaterial({ color: 0xd0cfc8 });
const matRed = new THREE.MeshLambertMaterial({ color: 0xe63946 });
const matDarkGray = new THREE.MeshLambertMaterial({ color: 0x555550 });
function addBox(scene: THREE.Scene, world: CollisionWorld,
  x: number, y: number, z: number, w: number, h: number, d: number,
  mat: THREE.Material, opts: any = {}): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (!opts.noCollide) {
    world.addBox(
      new THREE.Vector3(x - w / 2, y, z - d / 2),
      new THREE.Vector3(x + w / 2, y + h, z + d / 2),
      opts
    );
  }
  return mesh;
}

function addTrigger(world: CollisionWorld, x: number, y: number, z: number, w: number, h: number, d: number, opts: any) {
  world.addBox(
    new THREE.Vector3(x - w / 2, y, z - d / 2),
    new THREE.Vector3(x + w / 2, y + h, z + d / 2),
    { ...opts, isTrigger: true }
  );
}

function addRailing(scene: THREE.Scene, _world: CollisionWorld, x1: number, z1: number, x2: number, z2: number, y: number) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.sqrt(dx * dx + dz * dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.05), matGray);
  mesh.position.set((x1 + x2) / 2, y + 0.45, (z1 + z2) / 2);
  mesh.rotation.y = Math.atan2(dx, dz);
  mesh.castShadow = true;
  scene.add(mesh);
}

function buildingDecor(scene: THREE.Scene, x: number, z: number, w: number, d: number, floors: number, mat: THREE.Material) {
  const h = floors * 3.5;
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = false;
  scene.add(mesh);
}

export function buildLevel(scene: THREE.Scene, world: CollisionWorld, gameState: GameState): LevelData {
  const checkpoints: Array<{ pos: THREE.Vector3; index: number }> = [];
  const spawnPos = new THREE.Vector3(0, 3.5, 0);

  // ── Section 1: Tutorial rooftop (large flat area) ──────────────────────
  // Main starting roof
  addBox(scene, world, 0, 0, 0, 24, 3, 24, matWhite);

  // Small obstacles to learn sliding/vaulting
  addBox(scene, world, 4, 3, -4, 2, 0.6, 1.5, matRed, { isVaultable: true }); // vault box
  addBox(scene, world, -4, 3, -4, 1.5, 0.5, 4, matGray);                       // barrier
  addBox(scene, world, 0, 3, -8, 3, 0.8, 1, matDarkGray, { isVaultable: true }); // vault obstacle

  // Railings on tutorial roof edges
  addRailing(scene, world, -12, 12, 12, 12, 3);
  addRailing(scene, world, -12, -12, 12, -12, 3);
  addRailing(scene, world, -12, -12, -12, 12, 3);

  // Red direction marker
  addBox(scene, world, 0, 3, -10, 1.5, 0.08, 1, matRed, { noCollide: true });

  // Checkpoint 0 trigger at start
  addTrigger(world, 0, 3, 2, 8, 2, 4, { checkpointIndex: 0 });
  checkpoints.push({ pos: new THREE.Vector3(0, 3.5, 2), index: 0 });
  gameState.checkpoints.push({ position: { x: 0, y: 3.5, z: 2 }, index: 0 });

  // ── Bridge 1 ──────────────────────────────────────────────────────────
  addBox(scene, world, 0, 3, -16, 4, 0.5, 4, matWhite); // narrow bridge
  addBox(scene, world, 0, 3, -20, 3, 0.4, 2, matWhite);

  // ── Section 2: Rooftop Jumps ──────────────────────────────────────────
  // Roof B: slightly lower
  addBox(scene, world, 0, 1.5, -32, 16, 3, 20, matWhite);
  addBox(scene, world, 0, 4.5, -32, 2.5, 0.08, 1, matRed, { noCollide: true }); // red marker
  addBox(scene, world, -4, 4.5, -36, 1.5, 1.2, 1.5, matRed); // red HVAC unit
  addBox(scene, world, 4, 4.5, -36, 2, 1.0, 2, matGray);     // AC unit

  // Checkpoint 1
  addTrigger(world, 0, 4.5, -26, 10, 2, 4, { checkpointIndex: 1 });
  checkpoints.push({ pos: new THREE.Vector3(0, 4, -26), index: 1 });
  gameState.checkpoints.push({ position: { x: 0, y: 4, z: -26 }, index: 1 });

  // Gap then Roof C (higher)
  addBox(scene, world, 0, 3, -55, 14, 5, 16, matWhite);
  addBox(scene, world, 0, 8, -55, 2.5, 0.08, 1, matRed, { noCollide: true });
  addBox(scene, world, -3, 8, -59, 1.5, 1.5, 1.5, matRed); // red box
  addBox(scene, world, 5, 8, -57, 2, 1.2, 2, matGray);

  // ── Section 3: Sliding Challenge ──────────────────────────────────────
  // Roof D (same level as C with low duct obstacles)
  addBox(scene, world, 0, 3, -78, 14, 5, 16, matWhite);

  // Low ventilation ducts player must slide under (1.1m tall gaps above rooftop)
  for (let i = 0; i < 4; i++) {
    // Duct body
    addBox(scene, world, 0, 8, -72 - i * 3.5, 12, 1.1, 1, matDarkGray);
    // Red accent on duct
    addBox(scene, world, 0, 8.6, -72 - i * 3.5, 11, 0.08, 0.98, matRed, { noCollide: true });
  }

  // Checkpoint 2
  addTrigger(world, 0, 8, -68, 10, 2, 4, { checkpointIndex: 2 });
  checkpoints.push({ pos: new THREE.Vector3(0, 8.5, -68), index: 2 });
  gameState.checkpoints.push({ position: { x: 0, y: 8.5, z: -68 }, index: 2 });

  // ── Bridge 2 (narrow) ─────────────────────────────────────────────────
  addBox(scene, world, 0, 8, -88, 3, 0.5, 4, matWhite);
  addBox(scene, world, 0, 8, -92, 2, 0.4, 2, matWhite);

  // ── Section 4: Wall Run ───────────────────────────────────────────────
  // Platform before the wall-run section
  addBox(scene, world, 0, 6, -100, 10, 3, 10, matWhite);
  addBox(scene, world, 0, 9, -100, 2, 0.08, 1, matRed, { noCollide: true }); // direction arrow

  // The wall run wall (long wall on right side)
  // Gap: from z=-105 to z=-122 no floor
  // Wall on the right at x=5
  addBox(scene, world, 6, 7, -113, 1, 6, 20, matWhite, { isWallRunnable: true });
  addBox(scene, world, 6, 7, -113, 1.05, 6, 20, matRed, { noCollide: true }); // red wall-run surface

  // Platform after wall run
  addBox(scene, world, 0, 7, -122, 12, 3, 12, matWhite);

  // Checkpoint 3
  addTrigger(world, 0, 10, -105, 8, 2, 4, { checkpointIndex: 3 });
  checkpoints.push({ pos: new THREE.Vector3(0, 9.5, -100), index: 3 });
  gameState.checkpoints.push({ position: { x: 0, y: 9.5, z: -100 }, index: 3 });

  // ── Section 5: Parkour Combination ────────────────────────────────────
  // Multiple platforms at different heights
  // Roof E
  addBox(scene, world, 0, 7, -138, 12, 2, 10, matWhite);
  addBox(scene, world, -3, 9, -138, 2, 2, 2, matGray);  // obstacle to vault
  addBox(scene, world, 3, 9, -138, 1.5, 1.5, 1.5, matRed, { isVaultable: true }); // vault target

  // Stepping stones (varying heights)
  addBox(scene, world, -4, 10, -152, 5, 1.5, 5, matWhite);
  addBox(scene, world, 5, 8.5, -158, 5, 1.5, 5, matWhite);
  addBox(scene, world, -3, 11, -165, 5, 1.5, 5, matWhite);

  // Wall for wall-run in combo section
  addBox(scene, world, -8, 9, -165, 1, 5, 12, matWhite, { isWallRunnable: true });
  addBox(scene, world, -8.05, 9, -165, 1, 5, 12, matRed, { noCollide: true });

  addBox(scene, world, 4, 10, -172, 7, 1.5, 7, matWhite);

  // Low ceiling duct
  addBox(scene, world, 4, 11.5, -172, 6, 0.8, 1.5, matDarkGray);

  // Checkpoint 4
  addTrigger(world, 0, 10, -130, 8, 3, 4, { checkpointIndex: 4 });
  checkpoints.push({ pos: new THREE.Vector3(0, 10, -130), index: 4 });
  gameState.checkpoints.push({ position: { x: 0, y: 10, z: -130 }, index: 4 });

  // ── Section 6: Final Sprint ───────────────────────────────────────────
  // Long roof F
  addBox(scene, world, 2, 8, -185, 16, 2, 20, matWhiteShiny);

  // Jump gaps (smaller platforms)
  addBox(scene, world, -2, 8.5, -210, 7, 1, 7, matWhite);
  addBox(scene, world, 3, 9, -222, 7, 1, 7, matWhite);
  addBox(scene, world, -1, 9.5, -233, 10, 1, 7, matWhite);

  // Finish platform
  addBox(scene, world, 0, 9.5, -248, 14, 2, 10, matWhite);
  // Red finish stripe
  addBox(scene, world, 0, 11.5, -248, 12, 0.08, 0.5, matRed, { noCollide: true });
  // Large red "FINISH" arch poles
  addBox(scene, world, -6, 11.5, -248, 0.5, 4, 0.5, matRed);
  addBox(scene, world, 6, 11.5, -248, 0.5, 4, 0.5, matRed);
  // Horizontal bar
  addBox(scene, world, 0, 15, -248, 13, 0.4, 0.4, matRed, { noCollide: true });

  // Final checkpoint before finish
  addTrigger(world, 0, 11.5, -188, 12, 3, 8, { checkpointIndex: 5 });
  checkpoints.push({ pos: new THREE.Vector3(2, 10, -185), index: 5 });
  gameState.checkpoints.push({ position: { x: 2, y: 10, z: -185 }, index: 5 });

  // Finish trigger
  addTrigger(world, 0, 11.5, -248, 12, 3, 8, { isFinish: true });

  // ── Background city ───────────────────────────────────────────────────
  buildBackgroundCity(scene);

  return { spawnPos, checkpoints, scene };
}

function buildBackgroundCity(scene: THREE.Scene) {
  const matBgWhite = new THREE.MeshLambertMaterial({ color: 0xeeeee8 });
  const matBgGlass = new THREE.MeshPhongMaterial({ color: 0x99ccee, transparent: true, opacity: 0.6 });
  const matBgGray = new THREE.MeshLambertMaterial({ color: 0xbbbbbb });

  // Define rings of buildings around the play area
  const buildings = [
    // Left cluster
    { x: -50, z: -60, w: 15, d: 15, f: 8, mat: matBgGlass },
    { x: -60, z: -100, w: 12, d: 20, f: 10, mat: matBgWhite },
    { x: -45, z: -130, w: 10, d: 10, f: 6, mat: matBgGray },
    { x: -55, z: -150, w: 20, d: 12, f: 12, mat: matBgGlass },
    { x: -50, z: -180, w: 14, d: 14, f: 7, mat: matBgWhite },
    { x: -65, z: -210, w: 18, d: 16, f: 15, mat: matBgGlass },
    // Right cluster
    { x: 55, z: -50, w: 14, d: 14, f: 9, mat: matBgWhite },
    { x: 65, z: -90, w: 10, d: 18, f: 11, mat: matBgGlass },
    { x: 50, z: -120, w: 12, d: 12, f: 7, mat: matBgGray },
    { x: 60, z: -155, w: 20, d: 10, f: 13, mat: matBgGlass },
    { x: 50, z: -185, w: 15, d: 15, f: 8, mat: matBgWhite },
    { x: 65, z: -220, w: 12, d: 20, f: 16, mat: matBgGlass },
    // Behind start
    { x: 30, z: 50, w: 20, d: 20, f: 10, mat: matBgGlass },
    { x: -30, z: 55, w: 18, d: 15, f: 8, mat: matBgWhite },
    { x: 0, z: 70, w: 25, d: 20, f: 12, mat: matBgGray },
    // Far background towers
    { x: -100, z: -100, w: 20, d: 20, f: 20, mat: matBgGlass },
    { x: 100, z: -100, w: 20, d: 20, f: 18, mat: matBgGlass },
    { x: -80, z: -200, w: 18, d: 18, f: 22, mat: matBgWhite },
    { x: 80, z: -200, w: 18, d: 18, f: 25, mat: matBgGlass },
    { x: -50, z: -280, w: 20, d: 20, f: 20, mat: matBgGray },
    { x: 50, z: -280, w: 22, d: 18, f: 18, mat: matBgGlass },
    { x: 0, z: -300, w: 25, d: 25, f: 30, mat: matBgGlass },
  ];

  for (const b of buildings) {
    buildingDecor(scene, b.x, b.z, b.w, b.d, b.f, b.mat);
  }

  // Ground plane far below (city streets)
  const groundGeo = new THREE.PlaneGeometry(600, 600);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x444444 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -30, -120);
  ground.receiveShadow = true;
  scene.add(ground);
}
