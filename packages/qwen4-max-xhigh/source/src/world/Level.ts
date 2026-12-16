import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export interface CheckpointDef {
  pos: THREE.Vector3;
  yaw: number;
}

export interface HintDef {
  pos: THREE.Vector3;
  radius: number;
  text: string;
}

export interface LevelData {
  group: THREE.Group;
  spawn: { pos: THREE.Vector3; yaw: number };
  checkpoints: CheckpointDef[];
  finish: { minX: number; maxX: number; minZ: number; maxZ: number; y: number };
  hints: HintDef[];
  /** Flags and other props the game loop animates. */
  animated: THREE.Object3D[];
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);

/**
 * One hand-designed rooftop route, ~180 m long, in six sections:
 * tutorial -> rooftop jumps -> slide chain -> wall run -> combination ->
 * final sprint. Red props mark every decisive move (runner vision).
 */
export function buildLevel(world: CollisionWorld, mats: {
  white: THREE.Material;
  roof: THREE.MeshStandardMaterial;
  concrete: THREE.Material;
  red: THREE.Material;
  redGlow: THREE.Material;
  gray: THREE.Material;
  dark: THREE.Material;
  grate: THREE.Material;
}): LevelData {
  const group = new THREE.Group();
  const animated: THREE.Object3D[] = [];
  const hints: HintDef[] = [];
  const checkpoints: CheckpointDef[] = [];

  const box = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material | THREE.Material[],
    collide = true,
    tag?: string,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collide) world.addCenterSize(cx, cy, cz, sx, sy, sz, tag);
    return mesh;
  };

  const hint = (x: number, y: number, z: number, radius: number, text: string) =>
    hints.push({ pos: new THREE.Vector3(x, y, z), radius, text });

  const checkpoint = (x: number, y: number, z: number) => {
    checkpoints.push({ pos: new THREE.Vector3(x, y, z), yaw: Math.PI });
    // Red pad + beacon flag: readable from a distance.
    box(x, y + 0.02, z, 2.4, 0.05, 2.4, mats.redGlow, false);
    box(x + 1.5, y + 1.4, z, 0.08, 2.8, 0.08, mats.red);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), mats.red);
    flag.position.set(x + 1.5 + 0.45, y + 2.5, z);
    flag.material = mats.red;
    (flag.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    flag.userData.phase = Math.random() * 6;
    group.add(flag);
    animated.push(flag);
  };

  /**
   * Playable building: one solid box from the city haze up to the roof,
   * white membrane on top, concrete bands on the sides.
   * `rails` lists edges that get a low parapet (route edges stay open).
   */
  const roof = (
    cx: number,
    cz: number,
    sx: number,
    sz: number,
    top: number,
    rails: Array<'x-' | 'x+' | 'z-' | 'z+'> = [],
  ) => {
    const roofMat = mats.roof.clone();
    roofMat.map = mats.roof.map!.clone();
    roofMat.map.repeat.set(sx / 6, sz / 6);
    roofMat.map.needsUpdate = true;
    const side = mats.concrete;
    box(cx, (top + 6) / 2, cz, sx, top - 6, sz, [side, side, roofMat, side, side, side], true, 'roof');
    const t = 0.18;
    const h = 0.55;
    if (rails.includes('x-')) box(cx - sx / 2 + t / 2, top + h / 2, cz, t, h, sz, mats.white);
    if (rails.includes('x+')) box(cx + sx / 2 - t / 2, top + h / 2, cz, t, h, sz, mats.white);
    if (rails.includes('z-')) box(cx, top + h / 2, cz - sz / 2 + t / 2, sx, h, t, mats.white);
    if (rails.includes('z+')) box(cx, top + h / 2, cz + sz / 2 - t / 2, sx, h, t, mats.white);
  };

  /** Red duct bridge with 1.0 m clearance: slide under it. */
  const slideDuct = (cz: number, top: number, halfWidth = 4.5) => {
    box(0, top + 1.4, cz, halfWidth * 2, 0.8, 1.1, mats.red, true, 'duct');
    box(-halfWidth - 0.3, top + 0.9, cz, 0.6, 1.8, 1.1, mats.white);
    box(halfWidth + 0.3, top + 0.9, cz, 0.6, 1.8, 1.1, mats.white);
    box(0, top + 1.82, cz, halfWidth * 2, 0.06, 1.14, mats.grate, false);
  };

  const vaultBox = (x: number, cz: number, top: number, h = 0.85) =>
    box(x, top + h / 2, cz, 1.5, h, 0.8, mats.red, true, 'vault');

  const acUnit = (x: number, cz: number, top: number) => {
    box(x, top + 0.5, cz, 1.6, 1.0, 1.2, mats.gray, true, 'vault');
    box(x, top + 1.02, cz, 1.4, 0.05, 1.0, mats.grate, false);
  };

  const pipeRun = (x: number, z0: number, z1: number, top: number) => {
    const len = z1 - z0;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, len, 10), mats.red);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, top + 0.22, (z0 + z1) / 2);
    pipe.castShadow = true;
    group.add(pipe);
    for (let z = z0 + 1; z < z1; z += 4) box(x, top + 0.1, z, 0.1, 0.2, 0.1, mats.dark, false);
  };

  const redPad = (cz: number, top: number, depth = 1.6, width = 3.2) =>
    box(0, top + 0.02, cz, width, 0.05, depth, mats.redGlow, false);

  // ------------------------------------------------ section 1: tutorial
  roof(0, 0, 24, 24, 30, ['x-', 'x+', 'z-']);
  slideDuct(2, 30);
  vaultBox(0, 7, 30);
  acUnit(-7, -4, 30);
  acUnit(7.5, 4, 30);
  pipeRun(-11.2, -11, 11, 30);
  redPad(11, 30);
  hint(0, 30, -7, 6, 'WASD MOVE · SHIFT SPRINT');
  hint(0, 30, 0.5, 3.5, 'CTRL / C — SLIDE UNDER THE RED DUCT');
  hint(0, 30, 6, 3, 'E — VAULT THE RED BOX');
  hint(0, 30, 10.5, 3.5, 'SPACE — JUMP THE GAP');

  // ------------------------------------------- section 2: rooftop jumps
  roof(0, 20.25, 16, 11.5, 30.5, ['x-', 'x+']);
  checkpoint(0, 30.5, 16.5);
  acUnit(5.5, 22, 30.5);
  redPad(25.2, 30.5);
  hint(0, 30.5, 24, 4, 'SHIFT + SPACE — SPRINT JUMP');

  roof(0, 35.25, 15, 9.5, 31, ['x-', 'x+']);
  checkpoint(0, 31, 32.5);
  pipeRun(6.8, 31, 40, 31);
  redPad(39.2, 31);

  // ------------------------------------------ section 3: slide challenge
  roof(0, 53.5, 18, 17, 31, ['x-', 'x+']);
  checkpoint(0, 31, 47);
  slideDuct(50, 31);
  slideDuct(54, 31);
  slideDuct(58, 31);
  acUnit(-7, 46, 31);
  acUnit(7, 60, 31);
  hint(0, 31, 48, 4.5, 'HOLD CTRL — CHAIN THE SLIDES, KEEP MOMENTUM');
  redPad(61.2, 31);
  hint(0, 31, 65.5, 3.5, 'SPRINT JUMP — 6 m GAP');

  // ---------------------------------------------- section 4: wall run
  roof(0, 74, 16, 12, 31, ['x-', 'x+']);
  checkpoint(0, 31, 70);
  redPad(79, 31, 2, 4);
  // The gap here is 11 m: too far to jump. Run the red-faced wall on the left.
  box(5.35, 21.25, 86, 0.7, 30.5, 14, mats.white, true, 'wallrun');
  box(4.97, 31.9, 86, 0.05, 1.2, 13, mats.redGlow, false);
  hint(0, 31, 77.5, 4.5, 'JUMP BESIDE THE RED WALL — RUN ALONG IT · SPACE KICKS OFF');

  // ------------------------------------------ section 5: combination
  roof(0, 98.5, 16, 15, 30, ['x-', 'x+']);
  checkpoint(0, 30, 93);
  vaultBox(0, 97, 30, 0.9);
  slideDuct(100.5, 30);
  acUnit(6, 104, 30);
  hint(0, 30, 95.5, 3.5, 'E VAULT · THEN CTRL SLIDE');
  redPad(105.2, 30);

  roof(0, 116.5, 14, 11, 30.5, ['x-', 'x+']);
  checkpoint(0, 30.5, 113);
  redPad(121, 30.5, 2, 4);
  // 9 m gap on the right-hand wall this time.
  box(-5.35, 20.75, 127, 0.7, 29.5, 12, mats.white, true, 'wallrun');
  box(-4.97, 31.5, 127, 0.05, 1.2, 11, mats.redGlow, false);
  hint(0, 30.5, 119, 4.5, 'WALL RUN ON THE LEFT — SAME TECHNIQUE');

  // ------------------------------------------- section 6: final sprint
  roof(0, 136, 16, 10, 30, ['x-', 'x+']);
  checkpoint(0, 30, 133);
  redPad(140.2, 30);
  roof(0, 148, 14, 8, 31, ['x-', 'x+']);
  redPad(151.2, 31);
  roof(0, 162.5, 16, 15, 30.5, ['x-', 'x+', 'z+']);
  hint(0, 30, 134, 5, 'FINAL SPRINT — CHAIN THE JUMPS TO THE RED GATE');
  // Finish gate + carpet.
  box(-4.2, 32.5, 165.5, 0.35, 4, 0.35, mats.red);
  box(4.2, 32.5, 165.5, 0.35, 4, 0.35, mats.red);
  box(0, 34.3, 165.5, 8.75, 1.1, 0.3, mats.redGlow);
  box(0, 34.3, 165.32, 8.75, 0.28, 0.05, mats.white, false);
  box(0, 30.52, 164, 6, 0.05, 8, mats.redGlow, false);
  const finishFlagL = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), mats.red);
  finishFlagL.position.set(-4.2, 35.2, 165.5);
  const finishFlagR = finishFlagL.clone();
  finishFlagR.position.x = 4.2;
  finishFlagL.userData.phase = 1;
  finishFlagR.userData.phase = 3;
  group.add(finishFlagL, finishFlagR);
  animated.push(finishFlagL, finishFlagR);

  return {
    group,
    spawn: { pos: new THREE.Vector3(0, 30, -8), yaw: Math.PI },
    checkpoints,
    finish: { minX: -4, maxX: 4, minZ: 163.5, maxZ: 167.5, y: 30.5 },
    hints,
    animated,
  };
}
