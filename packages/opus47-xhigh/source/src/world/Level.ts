import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

export interface LevelBuild {
  world: CollisionWorld;
  checkpoints: CheckpointSystem;
  spawn: THREE.Vector3;
  spawnYaw: number;
  finish: { position: THREE.Vector3; radius: number; indicator: THREE.Mesh };
  deathY: number;
}

// Movement envelope (must match PlayerPhysics):
//   sprint speed 9.4 m/s · gravity 28 m/s² · jump 9.4 m/s → max horizontal
//   sprint-jump ≈ 6.4 m at same level, ~1.5 m straight up. Wall-run adds
//   ~16 m of vertical-plane travel.
// All gaps below stay inside this budget unless explicitly requiring wall-run.

const matRoof = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.7, metalness: 0.02 });
const matFacade = new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.78 });
const matRed = new THREE.MeshStandardMaterial({ color: 0xff2a2a, roughness: 0.5, metalness: 0.1, emissive: 0x330000, emissiveIntensity: 0.4 });
const matRedBright = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
const matConcrete = new THREE.MeshStandardMaterial({ color: 0xcdd2d7, roughness: 0.85 });
const matMetal = new THREE.MeshStandardMaterial({ color: 0x8a949d, roughness: 0.4, metalness: 0.6 });
const matAC = new THREE.MeshStandardMaterial({ color: 0xa6adb4, roughness: 0.6, metalness: 0.2 });
const matDoor = new THREE.MeshStandardMaterial({ color: 0xff2a2a, roughness: 0.5, emissive: 0x220000 });
const matParapet = new THREE.MeshStandardMaterial({ color: 0xf6f7f8, roughness: 0.7 });

function addBuilding(
  scene: THREE.Scene, world: CollisionWorld,
  cx: number, cz: number, w: number, d: number, topY: number, buildingHeight = 50
): void {
  const bottomY = topY - buildingHeight;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, buildingHeight, d), matFacade);
  body.position.set(cx, (topY + bottomY) / 2, cz);
  body.castShadow = true; body.receiveShadow = true;
  scene.add(body);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), matRoof);
  slab.position.set(cx, topY + 0.06, cz);
  slab.receiveShadow = true;
  scene.add(slab);

  for (const side of [-1, 1]) {
    const n = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, 0.08), matParapet);
    n.position.set(cx, topY + 0.22, cz + side * (d / 2 - 0.04));
    scene.add(n);
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, d), matParapet);
    e.position.set(cx + side * (w / 2 - 0.04), topY + 0.22, cz);
    scene.add(e);
  }

  world.addBox(
    new THREE.Vector3(cx - w / 2, bottomY, cz - d / 2),
    new THREE.Vector3(cx + w / 2, topY, cz + d / 2)
  );
}

function addCrate(
  scene: THREE.Scene, world: CollisionWorld,
  cx: number, cy: number, cz: number, w: number, h: number, d: number,
  material: THREE.Material, vaultable = false, wallRunnable = false
): void {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, material);
  m.position.set(cx, cy + h / 2, cz);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  world.addBox(
    new THREE.Vector3(cx - w / 2, cy, cz - d / 2),
    new THREE.Vector3(cx + w / 2, cy + h, cz + d / 2),
    { vaultable, wallRunnable, kind: wallRunnable ? 'wallrun' : vaultable ? 'vault' : 'obstacle' }
  );
}

function addRedStripe(scene: THREE.Scene, cx: number, cy: number, cz: number, w: number, d: number): void {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), matRedBright);
  m.position.set(cx, cy + 0.03, cz);
  scene.add(m);
}

function addLowBeam(
  scene: THREE.Scene, world: CollisionWorld,
  cx: number, cy: number, cz: number, w: number, h: number, d: number,
  roofY: number
): void {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matConcrete);
  m.position.set(cx, cy + h / 2, cz);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);

  const legH = cy - roofY;
  if (legH > 0.1) {
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, legH, 0.15), matRed);
      leg.position.set(cx + sx * (w / 2 - 0.1), roofY + legH / 2, cz);
      scene.add(leg);
    }
  }

  world.addBox(
    new THREE.Vector3(cx - w / 2, cy, cz - d / 2),
    new THREE.Vector3(cx + w / 2, cy + h, cz + d / 2)
  );
}

function addStairwellHousing(
  scene: THREE.Scene, world: CollisionWorld,
  cx: number, cy: number, cz: number, w: number, h: number, d: number
): void {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matConcrete);
  m.position.set(cx, cy + h / 2, cz);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  world.addBox(
    new THREE.Vector3(cx - w / 2, cy, cz - d / 2),
    new THREE.Vector3(cx + w / 2, cy + h, cz + d / 2),
    { wallRunnable: true, kind: 'wallrun' }
  );
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.04), matMetal);
  frame.position.set(cx, cy + 1.05, cz + d / 2 + 0.02);
  scene.add(frame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.05), matDoor);
  door.position.set(cx, cy + 0.95, cz + d / 2 + 0.04);
  scene.add(door);
}

// Wall-runnable thin slab aligned with the Z axis. The player runs with +Z
// velocity on either east (+X) or west (−X) side.
function addWallZ(
  scene: THREE.Scene, world: CollisionWorld,
  cx: number, cy: number, cz: number, h: number, length: number
): void {
  const g = new THREE.BoxGeometry(0.4, h, length);
  const m = new THREE.Mesh(g, matRed);
  m.position.set(cx, cy + h / 2, cz);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  world.addBox(
    new THREE.Vector3(cx - 0.2, cy, cz - length / 2),
    new THREE.Vector3(cx + 0.2, cy + h, cz + length / 2),
    { wallRunnable: true, kind: 'wallrun' }
  );
}

function addAntenna(scene: THREE.Scene, x: number, y: number, z: number): void {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.8), matMetal);
  base.position.set(x, y + 0.2, z);
  scene.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), matRed);
  pole.position.set(x, y + 2.4, z);
  scene.add(pole);
}

function decorate(
  scene: THREE.Scene, world: CollisionWorld,
  roofs: Array<{ cx: number; cy: number; cz: number; w: number; d: number }>
): void {
  let s = 7;
  const rand = () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
  for (const r of roofs) {
    const count = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const edgeMargin = 1.4;
      const lx = (rand() - 0.5) * (r.w - edgeMargin * 2);
      const lz = (rand() - 0.5) * (r.d - edgeMargin * 2);
      if (Math.abs(lx) < 1.5 && Math.abs(lz) < 1.5) continue;
      const kind = rand();
      if (kind < 0.4) {
        addCrate(scene, world, r.cx + lx, r.cy, r.cz + lz, 1.4, 0.9, 1.0, matAC);
      } else if (kind < 0.7) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 10), matRed);
        pipe.position.set(r.cx + lx, r.cy + 0.6, r.cz + lz);
        pipe.castShadow = true;
        scene.add(pipe);
        world.addBox(
          new THREE.Vector3(r.cx + lx - 0.22, r.cy, r.cz + lz - 0.22),
          new THREE.Vector3(r.cx + lx + 0.22, r.cy + 1.2, r.cz + lz + 0.22)
        );
      } else {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.2), matMetal);
        panel.position.set(r.cx + lx, r.cy + 0.35, r.cz + lz);
        scene.add(panel);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), matMetal);
          leg.position.set(r.cx + lx + sx * 0.8, r.cy + 0.15, r.cz + lz + sz * 0.5);
          scene.add(leg);
        }
      }
    }
  }
}

export function buildLevel(scene: THREE.Scene): LevelBuild {
  const world = new CollisionWorld();
  const checkpoints = new CheckpointSystem(scene);

  // -----------------------------------------------------------------------
  // SECTION 1 — Tutorial rooftop. Spawn faces +Z (yaw = π).
  // Roof R1: x=[-15, 15], z=[-12, 12] at y=40.
  // -----------------------------------------------------------------------
  const Y1 = 40;
  addBuilding(scene, world, 0, 0, 30, 24, Y1, 46);
  addStairwellHousing(scene, world, -10, Y1, -8, 3.5, 2.6, 2.5);
  addCrate(scene, world, 2, Y1, -2, 2.0, 1.0, 1.2, matRed, true);
  addLowBeam(scene, world, 0, Y1 + 1.15, 7, 10, 0.4, 0.5, Y1);
  addRedStripe(scene, 0, Y1, 5.5, 2.0, 0.3);
  addCrate(scene, world, 9, Y1, 2, 2.6, 0.9, 1.8, matAC);

  // -----------------------------------------------------------------------
  // SECTION 2 — Rooftop jumps (northward, stacked buildings).
  // R2a: (0, 22), size 18×14, y=39. Gap R1→R2a: z 12→15 = 3 m.
  // R2b: (0, 42), size 16×14, y=41. Gap R2a→R2b: z 29→35 = 6 m.
  // R2c: (0, 62), size 18×14, y=40. Gap R2b→R2c: z 49→55 = 6 m.
  // -----------------------------------------------------------------------
  const Y2a = 39, Y2b = 41, Y2c = 40;
  addBuilding(scene, world, 0, 22, 18, 14, Y2a, 45);
  addRedStripe(scene, 0, Y2a, 15.3, 6, 0.3);
  addBuilding(scene, world, 0, 42, 16, 14, Y2b, 50);
  addRedStripe(scene, 0, Y2b, 35.3, 6, 0.3);
  addBuilding(scene, world, 0, 62, 18, 14, Y2c, 48);
  addRedStripe(scene, 0, Y2c, 55.3, 6, 0.3);
  addAntenna(scene, -6, Y2c, 62);

  // -----------------------------------------------------------------------
  // SECTION 3 — Sliding corridor.
  // R3: (0, 86), size 10×32, y=40. z=[70, 102]. Gap R2c→R3: 69→70 = 1 m.
  // 4 low beams at z=76, 82, 88, 94 — clearance 1.18 m (slide 0.95 only).
  // -----------------------------------------------------------------------
  const Y3 = 40;
  addBuilding(scene, world, 0, 86, 10, 32, Y3, 47);
  addRedStripe(scene, 0, Y3, 70.3, 4, 0.3);
  for (let i = 0; i < 4; i++) {
    const z = 76 + i * 6;
    addLowBeam(scene, world, 0, Y3 + 1.18, z, 8, 0.4, 0.5, Y3);
    addRedStripe(scene, 0, Y3, z - 1.5, 1.6, 0.2);
  }
  for (let i = 0; i < 4; i++) {
    const z = 76 + i * 6 + 2;
    addCrate(scene, world, -3.8, Y3, z, 1.0, 0.45, 1.0, matAC);
    addCrate(scene, world, 3.8, Y3, z, 1.0, 0.45, 1.0, matAC);
  }

  // -----------------------------------------------------------------------
  // SECTION 4 — Wall-run (required).
  // R4A: (0, 110), size 10×12, y=39. z=[104, 116]. Gap R3→R4A: 102→104 = 2 m.
  // Wall on east side: cx=5.4, cz=117, length=22, h=5.5. z=[106, 128].
  // R4B: (-3, 134), size 14×12, y=38. z=[128, 140], x=[-10, 4].
  // Direct gap R4A→R4B is 14 m north — too far. Wall-run extends it.
  // -----------------------------------------------------------------------
  const Y4A = 39, Y4B = 38;
  addBuilding(scene, world, 0, 110, 10, 12, Y4A, 46);
  addRedStripe(scene, 0, Y4A, 104.3, 4, 0.3);
  addWallZ(scene, world, 5.4, Y4A, 117, 5.5, 22);
  addBuilding(scene, world, -3, 134, 14, 12, Y4B, 48);
  addRedStripe(scene, -3, Y4B, 128.3, 6, 0.3);

  // -----------------------------------------------------------------------
  // SECTION 5 — Parkour combo (sprint + vault + wall-run + jump + slide).
  // R5A: (0, 154), size 12×12, y=39. z=[148, 160]. Gap R4B→R5A: 140→148 = 8 m.
  //   Too far without taking the wall-run jump momentum. Make smaller gap:
  //   move R5A to (-2, 152), size 14×12 → z=[146,158], x=[-9,5]. Gap 140→146 = 6 m. ✓
  // Vault crate at (-2, Y5A, 150).
  // Wall on west at cx=-9.4, cz=168, length=22 → z=[157, 179], h=5.5.
  // R5B: (-14, 180), size 14×12, y=40. z=[174, 186], x=[-21, -7].
  //   Direct gap R5A→R5B ≈ 16 m across void — wall-run needed.
  // R5C: (-18, 198), size 12×12, y=39. z=[192, 204]. Gap 186→192 = 6 m.
  // Low slide beam on R5C to teach slide-into-landing.
  // -----------------------------------------------------------------------
  const Y5A = 39, Y5B = 40, Y5C = 39;
  addBuilding(scene, world, -2, 152, 14, 12, Y5A, 46);
  addRedStripe(scene, -2, Y5A, 146.3, 6, 0.3);
  addCrate(scene, world, -2, Y5A, 150, 3.0, 1.1, 1.0, matRed, true);
  addWallZ(scene, world, -9.4, Y5A, 168, 5.5, 22);
  addBuilding(scene, world, -14, 180, 14, 12, Y5B, 48);
  addRedStripe(scene, -14, Y5B, 174.3, 6, 0.3);
  addBuilding(scene, world, -18, 198, 12, 12, Y5C, 46);
  addRedStripe(scene, -18, Y5C, 192.3, 4, 0.3);
  addLowBeam(scene, world, -18, Y5C + 1.18, 201, 8, 0.4, 0.5, Y5C);

  // -----------------------------------------------------------------------
  // SECTION 6 — Final sprint.
  // R6A: (-18, 214), size 10×10, y=40. z=[209, 219]. Gap 204→209 = 5 m.
  // R6B: (-18, 228), size 10×10, y=40. Gap 219→223 = 4 m.
  // R6C (finish): (-18, 248), size 18×18, y=40. Gap 233→239 = 6 m.
  // -----------------------------------------------------------------------
  const Y6A = 40, Y6B = 40, Y6C = 40;
  addBuilding(scene, world, -18, 214, 10, 10, Y6A, 46);
  addRedStripe(scene, -18, Y6A, 209.3, 4, 0.3);
  addBuilding(scene, world, -18, 228, 10, 10, Y6B, 46);
  addRedStripe(scene, -18, Y6B, 223.3, 4, 0.3);
  addBuilding(scene, world, -18, 248, 18, 18, Y6C, 46);
  addRedStripe(scene, -18, Y6C, 239.3, 6, 0.3);

  // Finish gate at north end of R6C.
  const finishPos = new THREE.Vector3(-18, Y6C + 0.01, 253);
  const pillarG = new THREE.BoxGeometry(0.45, 3.4, 0.45);
  const leftP = new THREE.Mesh(pillarG, matRed);
  leftP.position.set(finishPos.x - 2.8, Y6C + 1.7, finishPos.z);
  scene.add(leftP);
  const rightP = leftP.clone();
  rightP.position.x = finishPos.x + 2.8;
  scene.add(rightP);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 0.45), matRed);
  topBar.position.set(finishPos.x, Y6C + 3.4, finishPos.z);
  scene.add(topBar);
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 0.08), matRedBright);
  ribbon.position.set(finishPos.x, Y6C + 2.0, finishPos.z + 0.05);
  scene.add(ribbon);
  const finishMarker = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.55 })
  );
  finishMarker.rotation.x = -Math.PI / 2;
  finishMarker.position.set(finishPos.x, Y6C + 0.07, finishPos.z);
  scene.add(finishMarker);

  // -----------------------------------------------------------------------
  // Checkpoints at start of each section (after spawn).
  // -----------------------------------------------------------------------
  const cpStart = checkpoints.add(new THREE.Vector3(-10, Y1 + 0.5, -3), Math.PI);
  cpStart.activated = true;
  cpStart.group.visible = false;
  checkpoints.lastActive = 0;

  checkpoints.add(new THREE.Vector3(0, Y2a + 0.5, 20), Math.PI);
  checkpoints.add(new THREE.Vector3(0, Y3 + 0.5, 72), Math.PI);
  checkpoints.add(new THREE.Vector3(0, Y4A + 0.5, 107), Math.PI);
  checkpoints.add(new THREE.Vector3(-2, Y5A + 0.5, 148), Math.PI);
  checkpoints.add(new THREE.Vector3(-18, Y6A + 0.5, 211), Math.PI);

  decorate(scene, world, [
    { cx: 0, cy: Y1, cz: 0, w: 30, d: 24 },
    { cx: 0, cy: Y2a, cz: 22, w: 18, d: 14 },
    { cx: 0, cy: Y2b, cz: 42, w: 16, d: 14 },
    { cx: 0, cy: Y2c, cz: 62, w: 18, d: 14 },
    { cx: 0, cy: Y3, cz: 86, w: 10, d: 32 },
    { cx: 0, cy: Y4A, cz: 110, w: 10, d: 12 },
    { cx: -3, cy: Y4B, cz: 134, w: 14, d: 12 },
    { cx: -2, cy: Y5A, cz: 152, w: 14, d: 12 },
    { cx: -14, cy: Y5B, cz: 180, w: 14, d: 12 },
    { cx: -18, cy: Y5C, cz: 198, w: 12, d: 12 },
    { cx: -18, cy: Y6A, cz: 214, w: 10, d: 10 },
    { cx: -18, cy: Y6B, cz: 228, w: 10, d: 10 },
    { cx: -18, cy: Y6C, cz: 248, w: 18, d: 18 },
  ]);

  return {
    world,
    checkpoints,
    spawn: new THREE.Vector3(-10, Y1 + 0.5, -3),
    spawnYaw: Math.PI,
    finish: {
      position: finishPos,
      radius: 2.8,
      indicator: finishMarker,
    },
    deathY: Y1 - 55,
  };
}
