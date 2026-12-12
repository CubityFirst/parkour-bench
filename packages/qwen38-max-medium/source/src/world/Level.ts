import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

/**
 * The playable rooftop course: six sections (tutorial, jumps, slide challenge,
 * wall run, combination, final sprint) laid out along +Z.
 *
 * All gaps respect the movement tuning in PlayerPhysics (max plain jump ~6.6 m
 * at full sprint), and every traversal prop carries a red accent so the route
 * stays readable Mirror's-Edge style.
 */

export interface HintZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
  text: string;
}

export interface LevelData {
  group: THREE.Group;
  world: CollisionWorld;
  checkpoints: CheckpointSystem;
  hints: HintZone[];
  finishZone: { min: THREE.Vector3; max: THREE.Vector3 };
  spawn: THREE.Vector3;
  spawnYaw: number;
  fallY: number;
  dispose: () => void;
}

const MAT = {
  white: new THREE.MeshStandardMaterial({ color: 0xfbfcfd, roughness: 0.85 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xf1f5f8, roughness: 0.9 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xc3ccd3, roughness: 0.95 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x3c434a, roughness: 0.55, metalness: 0.35 }),
  red: new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: 0.55 }),
  redBright: new THREE.MeshStandardMaterial({ color: 0xe8301f, roughness: 0.5 }),
  redPad: new THREE.MeshStandardMaterial({ color: 0xe8301f, roughness: 0.5, transparent: true, opacity: 0.88 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fc8de, roughness: 0.12, metalness: 0.55, envMapIntensity: 1.1 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xe8722a, roughness: 0.7 })
};

export function buildLevel(): LevelData {
  const group = new THREE.Group();
  const world = new CollisionWorld();
  const checkpoints = new CheckpointSystem();
  const hints: HintZone[] = [];
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const disposables: Array<{ dispose: () => void }> = [unit];

  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: THREE.Material,
    collide = true,
    tag?: string
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(unit, mat);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.scale.set(x1 - x0, y1 - y0, z1 - z0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collide) world.add(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1), tag);
    return mesh;
  };

  /** Building shell with a bright roof slab and a thin edge lip. */
  const building = (x0: number, x1: number, z0: number, z1: number, top: number, glass = false): void => {
    box(x0, x1, 0, top, z0, z1, MAT.wall, true, 'building');
    box(x0 + 0.03, x1 - 0.03, top - 0.35, top + 0.001, z0 + 0.03, z1 - 0.03, MAT.white, false);
    const t = 0.06;
    box(x0 - 0.06, x1 + 0.06, top - 0.02, top + t, z0 - 0.06, z0 + 0.22, MAT.concrete, false);
    box(x0 - 0.06, x1 + 0.06, top - 0.02, top + t, z1 - 0.22, z1 + 0.06, MAT.concrete, false);
    box(x0 - 0.06, x0 + 0.22, top - 0.02, top + t, z0 - 0.06, z1 + 0.06, MAT.concrete, false);
    box(x1 - 0.22, x1 + 0.06, top - 0.02, top + t, z0 - 0.06, z1 + 0.06, MAT.concrete, false);
    if (glass) box(x0 - 0.12, x1 + 0.12, 2, top - 1.4, z0 - 0.12, z1 + 0.12, MAT.glass, false);
  };

  const ac = (x: number, z: number, top: number, s = 1.7): void => {
    box(x - s / 2, x + s / 2, top, top + 0.95, z - s / 2, z + s / 2, MAT.concrete, true, 'prop');
    box(x - s * 0.3, x + s * 0.3, top + 0.95, top + 1.15, z - s * 0.3, z + s * 0.3, MAT.dark, false);
  };

  const vent = (x: number, z: number, top: number): void => {
    box(x - 0.6, x + 0.6, top, top + 0.5, z - 0.6, z + 0.6, MAT.concrete, true, 'prop');
  };

  const door = (x: number, z: number, top: number): void => {
    box(x - 1.2, x + 1.2, top, top + 2.5, z - 0.9, z + 0.9, MAT.white, true, 'prop');
    box(x - 0.55, x + 0.55, top + 0.05, top + 2.1, z + 0.9, z + 0.98, MAT.red, false);
  };

  /** Slide-under duct gate spanning the roof. */
  const gate = (z: number, top: number, x0: number, x1: number): void => {
    box(x0, x1, top + 1.0, top + 2.5, z - 0.5, z + 0.5, MAT.red, true, 'gate');
    box(x0, x1, top + 2.5, top + 3.7, z - 0.75, z + 0.75, MAT.concrete, false);
    box(x0 - 0.35, x0, top, top + 2.5, z - 0.5, z + 0.5, MAT.dark, false);
    box(x1, x1 + 0.35, top, top + 2.5, z - 0.5, z + 0.5, MAT.dark, false);
  };

  /** Flat red strip marking a take-off edge. */
  const takeoff = (x: number, z: number, top: number, width = 4, depth = 1.2): void => {
    box(x - width / 2, x + width / 2, top + 0.015, top + 0.075, z - depth, z, MAT.redBright, false);
  };

  /** Wall-run wall with a red runner-vision face. */
  const runWall = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, face: 'x+' | 'x-'): void => {
    box(x0, x1, y0, y1, z0, z1, MAT.wall, true, 'wallrun');
    if (face === 'x+') box(x1, x1 + 0.05, y0 + 0.25, y1 - 0.25, z0 + 0.25, z1 - 0.25, MAT.redBright, false);
    else box(x0 - 0.05, x0, y0 + 0.25, y1 - 0.25, z0 + 0.25, z1 - 0.25, MAT.redBright, false);
  };

  const rail = (x: number, z0: number, z1: number, top: number): void => {
    box(x - 0.06, x + 0.06, top + 0.94, top + 1.06, z0, z1, MAT.dark, false);
    for (let z = z0 + 0.5; z < z1; z += 3) {
      box(x - 0.05, x + 0.05, top, top + 1.0, z - 0.05, z + 0.05, MAT.dark, false);
    }
  };

  const pad = (x: number, z: number, top: number, half = 1.7): void => {
    box(x - half, x + half, top + 0.02, top + 0.055, z - half, z + half, MAT.redPad, false);
  };

  const hint = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, text: string): void => {
    hints.push({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), text });
  };

  const YAW = Math.PI; // face +Z

  // start checkpoint (index 0, never announced)
  checkpoints.add(new THREE.Vector3(0, 20, 0), YAW);

  // ======================================================================
  // Section 1 — tutorial roof
  // ======================================================================
  building(-13, 13, -6, 40, 20);
  pad(0, 0, 20, 1.6);
  box(-2, 2, 20, 20.9, 13.6, 14.4, MAT.red, true, 'vault'); // vault / jump block
  gate(24, 20, -4, 4); // slide gate
  takeoff(0, 40, 20);
  ac(-8.5, 10, 20);
  ac(9, 20, 20);
  door(-10, 32, 20);
  rail(-12.6, -5, 39, 20);
  rail(12.6, -5, 39, 20);
  hint(-13, 13, 19, 23, 1, 9, 'HOLD SHIFT TO SPRINT');
  hint(-13, 13, 19, 23, 10.5, 16.5, 'PRESS E TO VAULT — OR JUMP THE BLOCK');
  hint(-13, 13, 19, 23, 20, 27, 'HOLD CTRL / C TO SLIDE UNDER THE DUCT');
  hint(-13, 13, 19, 23, 33, 40, 'SPRINT AND JUMP THE GAP');

  // ======================================================================
  // Section 2 — rooftop jumps
  // ======================================================================
  building(-10, 10, 44, 74, 20);
  checkpoints.add(new THREE.Vector3(0, 20, 47), YAW);
  pad(0, 47, 20);
  // optional ledge-mantle platform
  box(5.5, 9.5, 20, 21.2, 56, 64, MAT.white, true, 'platform');
  box(7.2, 7.6, 21.2, 21.44, 57, 63, MAT.red, false); // red pipe on top
  ac(-7, 60, 20);
  door(-7.5, 50, 20);
  takeoff(0, 74, 20);

  building(-8, 8, 78.5, 104, 19);
  ac(5.5, 90, 19);
  vent(-5, 96, 19);
  rail(-7.6, 80, 103, 19);
  takeoff(0, 104, 19);

  building(-7, 7, 109, 134, 18, true);
  ac(-4.5, 120, 18);
  door(4.5, 126, 18);
  takeoff(0, 134, 18);

  // ======================================================================
  // Section 3 — sliding challenge
  // ======================================================================
  building(-7, 7, 138.5, 178, 19);
  checkpoints.add(new THREE.Vector3(0, 19, 141), YAW);
  pad(0, 141, 19);
  gate(150, 19, -7, 7);
  gate(160, 19, -7, 7);
  gate(170, 19, -7, 7);
  hint(-7, 7, 18, 22, 144, 153, 'SLIDE THROUGH — KEEP YOUR SPEED');
  takeoff(0, 178, 19);

  // ======================================================================
  // Section 4 — wall run
  // ======================================================================
  building(-8, 8, 182, 214, 18.5);
  checkpoints.add(new THREE.Vector3(0, 18.5, 199), YAW);
  pad(0, 199, 19);
  ac(6, 190, 18.5);
  door(6, 205, 18.5);
  runWall(-4.6, -4.1, 208, 225, 14, 21, 'x+');
  box(-4.0, -2.4, 18.515, 18.575, 206, 213.6, MAT.redBright, false); // keep-left marker
  hint(-8, 0, 17.5, 22, 200, 212, 'JUMP AT THE RED WALL AND WALL-RUN — KEEP RIGHT');

  building(-8, 8, 221, 246, 18.5);
  checkpoints.add(new THREE.Vector3(0, 18.5, 228), YAW);
  pad(0, 228, 18.5);
  ac(-6, 236, 18.5);
  takeoff(0, 246, 18.5);

  // ======================================================================
  // Section 5 — combination
  // ======================================================================
  building(-7, 7, 250.5, 272, 17.5);
  box(-2.5, 2.5, 17.5, 18.6, 257.6, 258.4, MAT.red, true, 'vault'); // vault barrier
  runWall(4.1, 4.6, 266, 280.5, 13.5, 20.5, 'x-');
  box(2.4, 4.0, 17.515, 17.575, 264, 271.6, MAT.redBright, false); // keep-right marker
  hint(0, 7, 16.5, 21, 258, 270, 'VAULT THE BLOCK, THEN WALL-RUN THE RED WALL — KEEP LEFT');

  building(-7, 7, 278.5, 300, 17.5);
  gate(288, 17.5, -7, 7);
  hint(-7, 7, 16.5, 21, 283, 291, 'SLIDE UNDER THE DUCT');
  takeoff(0, 300, 17.5);

  // ======================================================================
  // Section 6 — final sprint
  // ======================================================================
  building(-7, 7, 304, 322, 17);
  checkpoints.add(new THREE.Vector3(0, 17, 307), YAW);
  pad(0, 307, 17);
  takeoff(0, 322, 17);

  building(-6.5, 6.5, 326, 342, 16.5, true);
  vent(4, 334, 16.5);
  takeoff(0, 342, 16.5);

  building(-7, 7, 346.5, 370, 16);
  door(5, 352, 16);
  rail(-6.6, 348, 369, 16);
  rail(6.6, 348, 369, 16);
  hint(-7, 7, 15, 20, 352, 360, 'FINISH AHEAD — SPRINT!');

  // finish gate + trigger
  const FZ = 362;  box(-3.7, -3.4, 16, 19.2, FZ - 0.2, FZ + 0.2, MAT.red, true, 'finish');
  box(3.4, 3.7, 16, 19.2, FZ - 0.2, FZ + 0.2, MAT.red, true, 'finish');
  box(-3.7, 3.7, 18.9, 19.2, FZ - 0.2, FZ + 0.2, MAT.red, false);
  const bannerTex = makeBannerTexture();
  disposables.push(bannerTex);
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex.texture, side: THREE.DoubleSide });
  disposables.push(bannerMat);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.5), bannerMat);
  disposables.push(banner.geometry);
  banner.position.set(0, 17.9, FZ - 0.24);
  banner.rotation.y = Math.PI;
  group.add(banner);
  const finishZone = {
    min: new THREE.Vector3(-3.4, 15, FZ - 0.6),
    max: new THREE.Vector3(3.4, 19.5, FZ + 0.6)
  };

  const dispose = (): void => {
    disposables.forEach((d) => d.dispose());
    Object.values(MAT).forEach((m) => m.dispose());
  };

  return {
    group,
    world,
    checkpoints,
    hints,
    finishZone,
    spawn: new THREE.Vector3(0, 20, 0),
    spawnYaw: YAW,
    fallY: 6,
    dispose
  };
}

function makeBannerTexture(): { texture: THREE.CanvasTexture; dispose: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d8261c';
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('F I N I S H', 256, 60);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, dispose: () => texture.dispose() };
}
