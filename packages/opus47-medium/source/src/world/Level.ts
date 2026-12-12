import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export interface Checkpoint {
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Object3D;
  activated: boolean;
  index: number;
}

export interface LevelData {
  spawn: THREE.Vector3;
  spawnYaw: number;
  checkpoints: Checkpoint[];
  finish: { pos: THREE.Vector3; radius: number; mesh: THREE.Object3D };
  killY: number;
}

// Shared materials
const matWhite = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.82, metalness: 0.02 });
const matWhiteSoft = new THREE.MeshStandardMaterial({ color: 0xe6eaee, roughness: 0.9, metalness: 0.02 });
const matRed = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.55, metalness: 0.05, emissive: 0x3a0a0f, emissiveIntensity: 0.15 });
const matConcrete = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.95, metalness: 0.02 });
const matGlass = new THREE.MeshStandardMaterial({ color: 0x9ec5e2, roughness: 0.25, metalness: 0.8, envMapIntensity: 0.8 });
const matDark = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.6, metalness: 0.4 });

const unitBox = new THREE.BoxGeometry(1, 1, 1);

function addBox(parent: THREE.Object3D, world: CollisionWorld, center: THREE.Vector3, size: THREE.Vector3, mat: THREE.Material, opts: { wallRun?: boolean; vault?: boolean; collide?: boolean; cast?: boolean; receive?: boolean } = {}) {
  const mesh = new THREE.Mesh(unitBox, mat);
  mesh.position.copy(center);
  mesh.scale.copy(size);
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  parent.add(mesh);
  if (opts.collide !== false) world.addAABB(center, size, { wallRun: opts.wallRun, vault: opts.vault });
  return mesh;
}

export function buildLevel(scene: THREE.Scene, world: CollisionWorld): LevelData {
  const root = new THREE.Group();
  root.name = 'Level';
  scene.add(root);

  const checkpoints: Checkpoint[] = [];

  // --- Lighting / Sky ---
  scene.background = new THREE.Color(0x9fd2ec);
  scene.fog = new THREE.Fog(0xcfe6f4, 120, 420);

  const hemi = new THREE.HemisphereLight(0xcfe6f4, 0xe5e8ec, 0.75);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4e0, 1.4);
  sun.position.set(80, 140, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 320;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // ---- Ground reference (deep below, visible on falls) ----
  const streetMat = new THREE.MeshStandardMaterial({ color: 0x4e5560, roughness: 1 });
  const street = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), streetMat);
  street.rotation.x = -Math.PI / 2;
  street.position.y = -80;
  street.receiveShadow = true;
  scene.add(street);

  // =========================================================
  // LEVEL LAYOUT  (positive Z is forward along the course)
  // =========================================================
  // All rooftops have top at specified Y.
  const roofThickness = 2;

  function rooftop(cx: number, cz: number, w: number, d: number, topY: number, mat = matWhite) {
    const center = new THREE.Vector3(cx, topY - roofThickness * 0.5, cz);
    const size = new THREE.Vector3(w, roofThickness, d);
    addBox(root, world, center, size, mat);
    return { cx, cz, w, d, topY };
  }

  function railing(cx: number, cz: number, len: number, axis: 'x' | 'z', topY: number) {
    const h = 1.1;
    if (axis === 'x') {
      addBox(root, world, new THREE.Vector3(cx, topY + h / 2, cz), new THREE.Vector3(len, h, 0.1), matWhiteSoft, { collide: false });
      addBox(root, world, new THREE.Vector3(cx - len / 2, topY + 0.5, cz), new THREE.Vector3(0.1, 1, 0.1), matRed, { collide: false });
      addBox(root, world, new THREE.Vector3(cx + len / 2, topY + 0.5, cz), new THREE.Vector3(0.1, 1, 0.1), matRed, { collide: false });
    } else {
      addBox(root, world, new THREE.Vector3(cx, topY + h / 2, cz), new THREE.Vector3(0.1, h, len), matWhiteSoft, { collide: false });
    }
  }

  // ---- Section 1: Tutorial rooftop ----
  const s1 = rooftop(0, 0, 22, 24, 40);
  // Low vault crate
  addBox(root, world, new THREE.Vector3(0, s1.topY + 0.5, 4), new THREE.Vector3(2.5, 1, 1.2), matRed, { vault: true });
  // AC unit decoration (vault)
  addBox(root, world, new THREE.Vector3(-6, s1.topY + 0.45, -2), new THREE.Vector3(2, 0.9, 2), matWhiteSoft, { vault: true });
  // Red arrow marker (decorative)
  addBox(root, world, new THREE.Vector3(0, s1.topY + 0.02, 10), new THREE.Vector3(1.4, 0.04, 2), matRed, { collide: false });

  // ---- Gap 1 → Section 2 ----
  // Jump across ~4.5m to next rooftop
  const s2a = rooftop(0, 22, 14, 14, 40);
  addBox(root, world, new THREE.Vector3(0, s2a.topY + 0.02, 15), new THREE.Vector3(1.2, 0.04, 1.6), matRed, { collide: false });

  // Rooftop stepping stones at varying heights
  const s2b = rooftop(10, 34, 10, 10, 41);
  const s2c = rooftop(22, 44, 12, 10, 39.5);
  const s2d = rooftop(10, 56, 14, 12, 42);

  // Red landing indicators
  addBox(root, world, new THREE.Vector3(10, s2b.topY + 0.02, 34), new THREE.Vector3(2, 0.04, 2), matRed, { collide: false });
  addBox(root, world, new THREE.Vector3(22, s2c.topY + 0.02, 44), new THREE.Vector3(2, 0.04, 2), matRed, { collide: false });
  addBox(root, world, new THREE.Vector3(10, s2d.topY + 0.02, 56), new THREE.Vector3(2, 0.04, 2), matRed, { collide: false });

  // ---- Section 3: Sliding challenge ----
  // Long rooftop with low horizontal bars to slide under
  const s3 = rooftop(10, 78, 10, 24, 42);
  addBox(root, world, new THREE.Vector3(10, s3.topY + 0.02, 68), new THREE.Vector3(8, 0.04, 1.6), matRed, { collide: false });

  // Three low "ventilation" bars: top at ~1.3 above roof (slide under; too low to vault)
  for (let i = 0; i < 3; i++) {
    const zAt = 72 + i * 6;
    // low horizontal bar (below the 'headroom' — you MUST slide)
    addBox(root, world, new THREE.Vector3(10, s3.topY + 1.3, zAt), new THREE.Vector3(8, 0.15, 0.5), matRed);
    // supports
    addBox(root, world, new THREE.Vector3(6, s3.topY + 0.65, zAt), new THREE.Vector3(0.3, 1.3, 0.3), matDark, { collide: false });
    addBox(root, world, new THREE.Vector3(14, s3.topY + 0.65, zAt), new THREE.Vector3(0.3, 1.3, 0.3), matDark, { collide: false });
  }

  // ---- Section 4: Wall run ----
  // Big gap with a long wall-runnable surface on the right
  const s4Start = rooftop(10, 96, 10, 10, 42);
  const s4End = rooftop(10, 118, 10, 10, 42);
  // Wall on the right side (from z=96 to z=118) — runnable
  addBox(root, world, new THREE.Vector3(18, 44, 107), new THREE.Vector3(1.5, 8, 22), matRed, { wallRun: true });
  // Blocker in the middle (gap too wide to jump without wall run)
  // (just empty space between s4Start and s4End — 12m gap center-to-center)
  addBox(root, world, new THREE.Vector3(10, s4End.topY + 0.02, 115), new THREE.Vector3(6, 0.04, 2), matRed, { collide: false });

  // ---- Section 5: Parkour combination ----
  const s5a = rooftop(10, 132, 14, 12, 41);
  // Vault obstacle
  addBox(root, world, new THREE.Vector3(10, s5a.topY + 0.6, 130), new THREE.Vector3(3, 1.2, 1.5), matRed, { vault: true });

  // Gap → wall run on the LEFT this time
  const s5b = rooftop(10, 154, 10, 10, 43);
  addBox(root, world, new THREE.Vector3(2, 45.5, 145), new THREE.Vector3(1.5, 9, 14), matRed, { wallRun: true });

  // Then a slide-under gate
  const s5c = rooftop(10, 170, 10, 12, 43);
  addBox(root, world, new THREE.Vector3(10, s5c.topY + 1.3, 168), new THREE.Vector3(8, 0.15, 0.5), matRed);
  addBox(root, world, new THREE.Vector3(6, s5c.topY + 0.65, 168), new THREE.Vector3(0.3, 1.3, 0.3), matDark, { collide: false });
  addBox(root, world, new THREE.Vector3(14, s5c.topY + 0.65, 168), new THREE.Vector3(0.3, 1.3, 0.3), matDark, { collide: false });

  // Mantle-up ledge: a slightly lower rooftop beyond big drop, then a ledge to mantle onto a higher one
  const s5d = rooftop(10, 184, 10, 10, 42);
  // Taller rooftop beyond, top at 44 — player needs to jump + mantle
  const s5e = rooftop(10, 196, 12, 10, 44);
  addBox(root, world, new THREE.Vector3(10, s5e.topY + 0.02, 198), new THREE.Vector3(2, 0.04, 2), matRed, { collide: false });

  // ---- Section 6: Final sprint ----
  const s6a = rooftop(10, 212, 14, 14, 43);
  const s6b = rooftop(10, 232, 14, 14, 43);
  const s6c = rooftop(10, 252, 18, 18, 43);

  // Finish marker: tall red pillar with floating bar
  const finishX = 10, finishZ = 258, finishY = s6c.topY;
  addBox(root, world, new THREE.Vector3(finishX - 7, finishY + 3, finishZ), new THREE.Vector3(0.6, 6, 0.6), matRed, { collide: false });
  addBox(root, world, new THREE.Vector3(finishX + 7, finishY + 3, finishZ), new THREE.Vector3(0.6, 6, 0.6), matRed, { collide: false });
  addBox(root, world, new THREE.Vector3(finishX, finishY + 5.5, finishZ), new THREE.Vector3(14, 0.4, 0.6), matRed, { collide: false });
  // Finish floor pad
  addBox(root, world, new THREE.Vector3(finishX, finishY + 0.02, finishZ), new THREE.Vector3(8, 0.04, 2.5), matRed, { collide: false });

  const finishMesh = new THREE.Group();
  scene.add(finishMesh); // visual-only reference (already in root via addBox)
  const finish = {
    pos: new THREE.Vector3(finishX, finishY, finishZ),
    radius: 3.5,
    mesh: finishMesh
  };

  // ---- Checkpoints: visible red pillars with flags ----
  function makeCheckpoint(cp: THREE.Vector3, index: number): Checkpoint {
    const group = new THREE.Group();
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 10), matRed);
    pillar.position.set(cp.x, cp.y + 2.5, cp.z);
    pillar.castShadow = true;
    group.add(pillar);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.05), matRed);
    flag.position.set(cp.x + 0.75, cp.y + 4.5, cp.z);
    flag.castShadow = true;
    group.add(flag);
    scene.add(group);
    return { pos: cp.clone(), radius: 3, mesh: group, activated: false, index };
  }

  checkpoints.push(makeCheckpoint(new THREE.Vector3(0, s2a.topY, 22), 0));
  checkpoints.push(makeCheckpoint(new THREE.Vector3(10, s2d.topY, 56), 1));
  checkpoints.push(makeCheckpoint(new THREE.Vector3(10, s4End.topY, 118), 2));
  checkpoints.push(makeCheckpoint(new THREE.Vector3(10, s5c.topY, 172), 3));
  checkpoints.push(makeCheckpoint(new THREE.Vector3(10, s6a.topY, 212), 4));

  // ---- Background city ----
  buildBackgroundCity(scene);

  return {
    spawn: new THREE.Vector3(0, s1.topY + 0.1, -8),
    spawnYaw: Math.PI, // face +Z (down the course)
    checkpoints,
    finish,
    killY: 10
  };
}

function buildBackgroundCity(scene: THREE.Scene) {
  // Instanced skyscrapers around the course for scale.
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const matBuildings = new THREE.MeshStandardMaterial({ color: 0xdfe6ec, roughness: 0.9 });
  const matGlassBg = new THREE.MeshStandardMaterial({ color: 0x8fb8d6, roughness: 0.3, metalness: 0.7 });

  const count = 110;
  const whiteMesh = new THREE.InstancedMesh(geo, matBuildings, count);
  const glassMesh = new THREE.InstancedMesh(geo, matGlassBg, count);
  const dummy = new THREE.Object3D();

  let rng = 1;
  const rand = () => (rng = (rng * 9301 + 49297) % 233280) / 233280;

  for (let i = 0; i < count; i++) {
    // Place in a ring around the playable corridor, avoiding center
    const angle = rand() * Math.PI * 2;
    const r = 140 + rand() * 260;
    const x = Math.cos(angle) * r;
    const z = 120 + Math.sin(angle) * r * 0.9;
    const h = 40 + rand() * 120;
    const w = 15 + rand() * 25;
    const d = 15 + rand() * 25;

    dummy.position.set(x, h / 2 - 30, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = rand() * Math.PI;
    dummy.updateMatrix();
    whiteMesh.setMatrixAt(i, dummy.matrix);

    // Glass tower nearby
    const x2 = Math.cos(angle + 0.3) * (r + 15);
    const z2 = 120 + Math.sin(angle + 0.3) * (r + 15) * 0.9;
    const h2 = 60 + rand() * 180;
    dummy.position.set(x2, h2 / 2 - 30, z2);
    dummy.scale.set(10 + rand() * 18, h2, 10 + rand() * 18);
    dummy.rotation.y = rand() * Math.PI;
    dummy.updateMatrix();
    glassMesh.setMatrixAt(i, dummy.matrix);
  }
  whiteMesh.castShadow = false;
  whiteMesh.receiveShadow = false;
  glassMesh.castShadow = false;
  glassMesh.receiveShadow = false;
  scene.add(whiteMesh);
  scene.add(glassMesh);

  // Scattered red accents on a few distant rooftops
  const redMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 });
  const redMesh = new THREE.InstancedMesh(geo, redMat, 30);
  for (let i = 0; i < 30; i++) {
    const angle = rand() * Math.PI * 2;
    const r = 160 + rand() * 180;
    const x = Math.cos(angle) * r;
    const z = 120 + Math.sin(angle) * r * 0.9;
    dummy.position.set(x, 30 + rand() * 60, z);
    dummy.scale.set(4 + rand() * 6, 1 + rand() * 3, 4 + rand() * 6);
    dummy.rotation.y = 0;
    dummy.updateMatrix();
    redMesh.setMatrixAt(i, dummy.matrix);
  }
  scene.add(redMesh);
}
