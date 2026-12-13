import * as THREE from 'three';
import { PALETTE } from '../core/constants';

const UP = new THREE.Vector3(0, 1, 0);

/** Deterministic PRNG so the skyline looks identical every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface BackgroundCity {
  group: THREE.Group;
  dispose(): void;
}

/**
 * A full hazy metropolis in ~2 draw calls: one InstancedMesh for matte white/gray
 * towers and one for reflective blue glass, scattered on a wide annulus around
 * the course but never inside the play corridor. No shadows; fog hides the far
 * rings. The glass batch reflects the sky via scene.environment.
 */
export function createBackgroundCity(): BackgroundCity {
  const group = new THREE.Group();
  group.name = 'city';

  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0); // base at origin so scale.y = building height

  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.9,
    metalness: 0.0,
    fog: true,
    envMapIntensity: 0.25,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.12,
    metalness: 0.85,
    fog: true,
    envMapIntensity: 1.0,
  });

  const WHITE = 340;
  const GLASS = 90;
  const whiteMesh = new THREE.InstancedMesh(box, whiteMat, WHITE);
  const glassMesh = new THREE.InstancedMesh(box, glassMat, GLASS);

  const rng = mulberry32(0x9e3779b9);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  const centerZ = 150;

  const inCorridor = (x: number, z: number) => Math.abs(x) < 40 && z > -40 && z < 360;

  const place = (
    mesh: THREE.InstancedMesh,
    i: number,
    rMin: number,
    rMax: number,
    hMin: number,
    hMax: number,
    palette: readonly string[],
  ) => {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 12; tries++) {
      const ang = rng() * Math.PI * 2;
      const r = rMin + Math.pow(rng(), 1.4) * (rMax - rMin);
      x = Math.cos(ang) * r;
      z = centerZ + Math.sin(ang) * r * 0.75;
      if (!inCorridor(x, z)) break;
    }
    const w = 12 + rng() * 33;
    const d = 12 + rng() * 33;
    const h = hMin + Math.pow(rng(), 1.3) * (hMax - hMin);
    pos.set(x, 0, z);
    scl.set(w, h, d);
    q.setFromAxisAngle(UP, (rng() - 0.5) * 0.5);
    m.compose(pos, q, scl);
    mesh.setMatrixAt(i, m);
    col.set(palette[(rng() * palette.length) | 0]);
    mesh.setColorAt(i, col);
  };

  for (let i = 0; i < WHITE; i++) place(whiteMesh, i, 150, 1100, 24, 165, PALETTE.cityWhite);
  for (let i = 0; i < GLASS; i++) place(glassMesh, i, 160, 720, 40, 150, PALETTE.cityGlass);

  for (const mesh of [whiteMesh, glassMesh]) {
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return {
    group,
    dispose() {
      box.dispose();
      whiteMat.dispose();
      glassMat.dispose();
      whiteMesh.dispose();
      glassMesh.dispose();
    },
  };
}
