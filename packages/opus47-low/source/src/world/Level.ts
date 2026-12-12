import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export interface Checkpoint {
  pos: THREE.Vector3;
  radius: number;
  index: number;
}

export interface LevelData {
  group: THREE.Group;
  collision: CollisionWorld;
  checkpoints: Checkpoint[];
  finish: THREE.Vector3;
  finishRadius: number;
  spawn: THREE.Vector3;
  killY: number;
}

const WHITE = 0xf2f4f5;
const WHITE2 = 0xe6eaec;
const RED = 0xe01a1a;
const GREY = 0x9ba3a8;
const DARK = 0x33383c;
const GLASS = 0x9ac6e0;

function mat(color: number, roughness = 0.85, metalness = 0.02): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function buildLevel(): LevelData {
  const group = new THREE.Group();
  const collision = new CollisionWorld();
  const checkpoints: Checkpoint[] = [];

  const matWhite = mat(WHITE);
  const matWhite2 = mat(WHITE2);
  const matRed = mat(RED, 0.5);
  const matGrey = mat(GREY, 0.9);
  const matDark = mat(DARK, 0.8);
  const matGlass = new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.15, metalness: 0.4, envMapIntensity: 1 });

  // Helper: create a box platform and register collision.
  const addPlatform = (cx: number, cz: number, w: number, d: number, topY: number, thickness = 2, m: THREE.Material = matWhite) => {
    const geo = new THREE.BoxGeometry(w, thickness, d);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(cx, topY - thickness / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    collision.addBox(
      new THREE.Vector3(cx - w/2, topY - thickness, cz - d/2),
      new THREE.Vector3(cx + w/2, topY, cz + d/2),
    );
    return mesh;
  };

  // Tall building body (visual only, no collision beyond its top platform).
  const addBuildingBody = (cx: number, cz: number, w: number, d: number, topY: number, height: number, m: THREE.Material = matWhite2) => {
    const geo = new THREE.BoxGeometry(w, height, d);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(cx, topY - height / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Small solid obstacle (vaultable if thin low).
  const addBox = (cx: number, cy: number, cz: number, w: number, h: number, d: number, m: THREE.Material, opts: { wallrun?: boolean; vault?: boolean } = {}) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    collision.addBox(
      new THREE.Vector3(cx - w/2, cy - h/2, cz - d/2),
      new THREE.Vector3(cx + w/2, cy + h/2, cz + d/2),
      opts
    );
    return mesh;
  };

  // Rooftop railing (purely decorative, no collision — avoids snagging).
  const addRail = (cx: number, cy: number, cz: number, w: number, d: number) => {
    const g = new THREE.BoxGeometry(w, 0.05, d);
    const m = new THREE.Mesh(g, matGrey);
    m.position.set(cx, cy, cz);
    group.add(m);
  };

  // ================= Level layout =================
  // All coords in meters. +Z goes forward from spawn.

  // Section 1: start rooftop (large)
  addBuildingBody(0, 0, 30, 24, 10, 40, matWhite2);
  addPlatform(0, 0, 30, 24, 10, 2, matWhite);
  // A low vault obstacle and short gap tutorial
  addBox(3, 10.6, 6, 2.2, 1.2, 0.8, matRed, { vault: true });
  addBox(-4, 10.5, 10, 1.8, 1.0, 1.8, matGrey);
  // Small raised platform ahead
  addPlatform(0, 16, 12, 10, 10.6, 1.2, matWhite); // same level, small step
  // Checkpoint 0 at spawn
  checkpoints.push({ pos: new THREE.Vector3(0, 11.5, -10), radius: 2, index: 0 });

  // Section 2: rooftop jumps (lower->higher->farther)
  // Rooftop A at y=11
  addBuildingBody(0, 28, 11, 10, 11, 40, matWhite2);
  addPlatform(0, 28, 11, 10, 11, 1.4, matWhite);
  // Rooftop B at y=10.2 after gap of ~3.5m
  addBuildingBody(0, 41, 10.2, 11, 10.2, 40, matWhite2);
  addPlatform(0, 41, 10.2, 11, 10.2, 1.4, matWhite);
  // Rooftop C higher (y=12), bigger gap
  addBuildingBody(0, 56, 12, 12, 12, 40, matWhite2);
  addPlatform(0, 56, 12, 12, 12, 1.4, matWhite);
  // Red marker ramps on edges to communicate jumps
  addBox(0, 10.8, 44.5, 3, 0.1, 0.4, matRed);
  addBox(0, 10.8, 31.5, 3, 0.1, 0.4, matRed);
  checkpoints.push({ pos: new THREE.Vector3(0, 13, 56), radius: 2.5, index: 1 });

  // Section 3: slide challenge — a long rooftop with low bars.
  addBuildingBody(0, 74, 12, 14, 24, 40, matWhite2);
  addPlatform(0, 74, 12, 14, 24, 1.4, matWhite);
  // Three low ceilings to slide under (gap above floor ~1.0 m)
  for (let i = 0; i < 3; i++) {
    const z = 66 + i * 6;
    // supports (red pipes)
    addBox(-3, 13.8, z, 0.3, 3.6, 0.3, matRed);
    addBox( 3, 13.8, z, 0.3, 3.6, 0.3, matRed);
    // low ceiling bar (slide required)
    addBox(0, 13.8, z, 6.5, 0.3, 0.6, matRed);
  }
  checkpoints.push({ pos: new THREE.Vector3(0, 13, 84), radius: 2.5, index: 2 });

  // Section 4: wall-run gap
  // Launch rooftop at y=12, same as C's tail segment covers it (84->86).
  // Target rooftop across a gap of ~8m that can't be jumped. Wall on the +X side.
  addBuildingBody(4, 100, 12, 12, 10, 40, matWhite); // target rooftop
  addPlatform(4, 100, 12, 12, 10, 1.4, matWhite);
  // Long wall on the right side bridging the gap at z=88..104, x=8.5
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 16), matWhite2);
  wallMesh.position.set(8.5, 15, 96);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  group.add(wallMesh);
  collision.addBox(
    new THREE.Vector3(8.2, 12, 88),
    new THREE.Vector3(8.8, 18, 104),
    { wallrun: true }
  );
  // Red stripe to hint wall run
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 16), matRed);
  stripe.position.set(8.19, 15.5, 96);
  group.add(stripe);
  checkpoints.push({ pos: new THREE.Vector3(4, 13, 104), radius: 2.5, index: 3 });

  // Section 5: combination — vault, jump, slide, wall-run short
  addBuildingBody(4, 118, 12, 14, 12, 40, matWhite2);
  addPlatform(4, 118, 12, 14, 12, 1.4, matWhite);
  // Vault obstacle
  addBox(4, 13.0, 112, 3, 1.0, 0.8, matRed, { vault: true });
  // Mid obstacle to jump over
  addBox(4, 14, 118, 2.5, 2.0, 0.6, matGrey);
  // Slide bar
  addBox(1, 13.8, 123, 0.3, 3.6, 0.3, matRed);
  addBox(7, 13.8, 123, 0.3, 3.6, 0.3, matRed);
  addBox(4, 13.8, 123, 6.5, 0.3, 0.6, matRed);
  checkpoints.push({ pos: new THREE.Vector3(4, 13, 128), radius: 2.5, index: 4 });

  // Section 6: final sprint — descending rooftops with gaps, finish
  // Gap 1
  addBuildingBody(4, 140, 11.5, 10, 11.5, 40, matWhite2);
  addPlatform(4, 140, 11.5, 10, 11.5, 1.4, matWhite);
  // Gap 2
  addBuildingBody(4, 154, 11, 10, 11, 40, matWhite2);
  addPlatform(4, 154, 11, 10, 11, 1.4, matWhite);
  // Final rooftop with finish marker
  addBuildingBody(4, 170, 11, 14, 11, 40, matWhite2);
  addPlatform(4, 170, 11, 14, 11, 1.4, matWhite);
  // Red finish ring + pillars
  for (const dx of [-4, 4]) {
    addBox(4 + dx, 13.5, 173, 0.3, 5, 0.3, matRed);
  }
  const ring = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.3, 0.3), matRed);
  ring.position.set(4, 15.9, 173);
  group.add(ring);
  // Big red ground banner under finish
  const banner = new THREE.Mesh(new THREE.BoxGeometry(8, 0.05, 2), matRed);
  banner.position.set(4, 11.05, 173);
  group.add(banner);

  const finish = new THREE.Vector3(4, 12, 173);
  const finishRadius = 3.0;

  // ================ Background city (instanced) ================
  const bgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bgCount = 180;
  const bg = new THREE.InstancedMesh(bgGeo, matGlass, bgCount);
  const dummy = new THREE.Object3D();
  let i = 0;
  const rand = mulberry32(42);
  const place = (cx: number, cz: number, spread: number, count: number) => {
    for (let k = 0; k < count && i < bgCount; k++) {
      const x = cx + (rand() - 0.5) * spread;
      const z = cz + (rand() - 0.5) * spread;
      // keep away from the play area
      if (Math.abs(x - 2) < 25 && z > -40 && z < 200) continue;
      const w = 10 + rand() * 20;
      const d = 10 + rand() * 20;
      const h = 25 + rand() * 90;
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      bg.setMatrixAt(i++, dummy.matrix);
    }
  };
  place(-80, 50, 160, 80);
  place( 90, 60, 160, 80);
  place(   0, 220, 240, 60);
  place(   0, -80, 240, 40);
  bg.count = i;
  bg.instanceMatrix.needsUpdate = true;
  bg.castShadow = false;
  bg.receiveShadow = false;
  group.add(bg);

  return {
    group,
    collision,
    checkpoints,
    finish,
    finishRadius,
    spawn: new THREE.Vector3(0, 12.2, -10),
    killY: -20,
  };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
