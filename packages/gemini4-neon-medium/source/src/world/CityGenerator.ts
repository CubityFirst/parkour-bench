import * as THREE from 'three';
import { MaterialPalette } from './Materials';

export interface CityBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a bright, dense Mirror's Edge-inspired futuristic city skyline using InstancedMesh
 * for minimal draw calls and smooth 60 FPS performance.
 */
export function buildBackgroundCity(mats: MaterialPalette): CityBuildResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  geometries.push(boxGeo);

  // Deterministic pseudo-random generator so the skyline is always cleanly composed
  let seed = 421337;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  interface TowerSpec {
    x: number;
    y: number;
    z: number;
    sx: number;
    sy: number;
    sz: number;
    style: 'glassBlue' | 'glassDark' | 'white';
    accent: 'none' | 'orange' | 'blue' | 'red';
  }

  const towers: TowerSpec[] = [];

  // Place buildings flanking the entire 560m course plus distant horizon skyline
  for (let i = 0; i < 210; i++) {
    const z = 80 - rand() * 720;
    const side = rand() > 0.5 ? 1 : -1;

    // Keep a clear corridor around the playable rooftop path (X in [-22, +24])
    const isFarHorizon = z < -550 || z > 30;
    const x = isFarHorizon
      ? (rand() - 0.5) * 420
      : side * (28 + rand() * 195);

    const distFromCorridor = Math.abs(x);
    const sx = 14 + rand() * 26;
    const sz = 14 + rand() * 28;
    // Taller dramatic skyscrapers further out, mid-rise white/glass blocks closer in
    const baseHeight = distFromCorridor > 85 ? 90 + rand() * 130 : 52 + rand() * 68;
    const topY = -30 + baseHeight;

    const rStyle = rand();
    const style: TowerSpec['style'] =
      rStyle < 0.45 ? 'glassBlue' : rStyle < 0.72 ? 'white' : 'glassDark';

    const rAccent = rand();
    const accent: TowerSpec['accent'] =
      rAccent < 0.14 ? 'orange' : rAccent < 0.25 ? 'blue' : rAccent < 0.30 ? 'red' : 'none';

    towers.push({
      x,
      y: topY - baseHeight * 0.5,
      z,
      sx,
      sy: baseHeight,
      sz,
      style,
      accent,
    });
  }

  const byStyle = {
    glassBlue: towers.filter((t) => t.style === 'glassBlue'),
    glassDark: towers.filter((t) => t.style === 'glassDark'),
    white: towers.filter((t) => t.style === 'white'),
  };

  const dummy = new THREE.Object3D();

  const createInstanced = (list: TowerSpec[], mat: THREE.Material): void => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(boxGeo, mat, list.length);
    inst.receiveShadow = false;
    inst.castShadow = false;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      dummy.position.set(t.x, t.y, t.z);
      dummy.scale.set(t.sx, t.sy, t.sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  createInstanced(byStyle.glassBlue, mats.glassBlue);
  createInstanced(byStyle.glassDark, mats.glassDark);
  createInstanced(byStyle.white, mats.buildingWhite);

  // White rooftop caps & mechanical penthouses on background towers
  const roofCapInst = new THREE.InstancedMesh(boxGeo, mats.whiteConcrete, towers.length);
  for (let i = 0; i < towers.length; i++) {
    const t = towers[i];
    const topY = t.y + t.sy * 0.5;
    dummy.position.set(t.x, topY + 0.6, t.z);
    dummy.scale.set(t.sx * 1.01, 1.2, t.sz * 1.01);
    dummy.updateMatrix();
    roofCapInst.setMatrixAt(i, dummy.matrix);
  }
  roofCapInst.instanceMatrix.needsUpdate = true;
  group.add(roofCapInst);

  // Vibrant architectural accent bands (orange, blue, red — echoing the reference skyline)
  const makeAccents = (kind: 'orange' | 'blue' | 'red', mat: THREE.Material): void => {
    const filtered = towers.filter((t) => t.accent === kind);
    if (filtered.length === 0) return;
    const inst = new THREE.InstancedMesh(boxGeo, mat, filtered.length);
    for (let i = 0; i < filtered.length; i++) {
      const t = filtered[i];
      const topY = t.y + t.sy * 0.5;
      dummy.position.set(t.x, topY - 4.5, t.z);
      dummy.scale.set(t.sx * 1.03, 3.2, t.sz * 1.03);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  makeAccents('orange', mats.accentOrange);
  makeAccents('blue', mats.accentBlue);
  makeAccents('red', mats.runnerRed);

  // Subtle distant ground plane far below so there's never an empty void straight down
  const groundGeo = new THREE.PlaneGeometry(1400, 1400);
  geometries.push(groundGeo);
  const groundMesh = new THREE.Mesh(groundGeo, mats.buildingGray);
  groundMesh.rotation.x = -Math.PI * 0.5;
  groundMesh.position.set(0, -32, -260);
  group.add(groundMesh);

  return {
    group,
    dispose() {
      for (const g of geometries) g.dispose();
    },
  };
}
