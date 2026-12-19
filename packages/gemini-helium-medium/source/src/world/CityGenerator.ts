import * as THREE from 'three';
import {
  createGlassFacadeTexture,
  createSkyTexture,
} from './ProceduralTextures';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface CityResult {
  group: THREE.Group;
  skyMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Generates a bright, atmospheric futuristic city skyline around the rooftop route
 * using InstancedMeshes to keep draw calls minimal.
 */
export function buildCitySkyline(): CityResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Sky dome
  const skyGeo = new THREE.SphereGeometry(520, 32, 20);
  const skyTex = createSkyTexture();
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.position.set(0, -10, -210);
  group.add(skyMesh);
  disposables.push(skyGeo, skyTex, skyMat);

  // Lower city mist plane so gaps feel vertiginous & clean
  const floorGeo = new THREE.PlaneGeometry(1400, 1400);
  const floorMat = new THREE.MeshBasicMaterial({
    color: 0xaad2ec,
    transparent: true,
    opacity: 0.72,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -95, -210);
  group.add(floorMesh);
  disposables.push(floorGeo, floorMat);

  // Building materials (blue glass, banded white/dark-blue office, cool concrete)
  const blueTex = createGlassFacadeTexture('blue');
  const bandedTex = createGlassFacadeTexture('banded');
  const officeTex = createGlassFacadeTexture('office');

  const blueMat = new THREE.MeshStandardMaterial({
    map: blueTex,
    roughness: 0.25,
    metalness: 0.35,
  });
  const bandedMat = new THREE.MeshStandardMaterial({
    map: bandedTex,
    roughness: 0.45,
    metalness: 0.15,
  });
  const officeMat = new THREE.MeshStandardMaterial({
    map: officeTex,
    roughness: 0.65,
    metalness: 0.08,
  });
  const accentOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xec6d28,
    roughness: 0.62,
    metalness: 0.05,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xecf1f6,
    roughness: 0.8,
    metalness: 0.04,
  });
  disposables.push(blueTex, bandedTex, officeTex, blueMat, bandedMat, officeMat, accentOrangeMat, capMat);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  disposables.push(boxGeo);

  const rand = seededRand(2026);

  type Transform = { x: number; y: number; z: number; sx: number; sy: number; sz: number };
  const blueList: Transform[] = [];
  const bandedList: Transform[] = [];
  const officeList: Transform[] = [];
  const capList: Transform[] = [];
  const accentList: Transform[] = [];

  // Dense flanking towers along the entire course (z = +80 to -560)
  for (let i = 0; i < 160; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const band = Math.floor(rand() * 3);
    const lateral =
      band === 0
        ? 24 + rand() * 34
        : band === 1
          ? 58 + rand() * 68
          : 120 + rand() * 110;
    const x = side * lateral;
    const z = 80 - rand() * 640;

    // Keep playable corridor clearly open
    if (Math.abs(x) < 20 && z > -460 && z < 30) continue;

    const sx = 12 + rand() * (band === 2 ? 32 : 20);
    const sz = 12 + rand() * (band === 2 ? 32 : 22);
    const base = -95;
    const topY =
      band === 0
        ? -24 + rand() * 44
        : band === 1
          ? -10 + rand() * 82
          : 10 + rand() * 125;
    const sy = Math.max(40, topY - base);
    const y = base + sy * 0.5;

    const entry = { x, y, z, sx, sy, sz };
    const pick = rand();
    if (pick < 0.42) blueList.push(entry);
    else if (pick < 0.76) bandedList.push(entry);
    else officeList.push(entry);

    // Bright white rooftop cap
    capList.push({ x, y: topY + 0.6, z, sx: sx + 0.4, sy: 1.2, sz: sz + 0.4 });

    // Occasional Mirror's Edge orange/white architectural band on mid towers
    if (band <= 1 && rand() > 0.72) {
      accentList.push({
        x,
        y: topY - 8 - rand() * 14,
        z,
        sx: sx + 0.35,
        sy: 2.8,
        sz: sz + 0.35,
      });
    }
  }

  // Hero skyline cluster directly behind the finish line (z = -480 to -600)
  for (let i = 0; i < 36; i++) {
    const x = (rand() - 0.5) * 320;
    const z = -475 - rand() * 140;
    const sx = 18 + rand() * 28;
    const sz = 18 + rand() * 26;
    const base = -95;
    const topY = 18 + rand() * 135;
    const sy = topY - base;
    const entry = { x, y: base + sy * 0.5, z, sx, sy, sz };
    if (rand() < 0.6) blueList.push(entry);
    else bandedList.push(entry);
    capList.push({ x, y: topY + 0.7, z, sx: sx + 0.5, sy: 1.4, sz: sz + 0.5 });
  }

  const makeInstanced = (list: Transform[], mat: THREE.Material, castShadow = false) => {
    if (list.length === 0) return;
    const mesh = new THREE.InstancedMesh(boxGeo, mat, list.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      dummy.position.set(t.x, t.y, t.z);
      dummy.scale.set(t.sx, t.sy, t.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = false;
    group.add(mesh);
    disposables.push(mesh);
  };

  makeInstanced(blueList, blueMat);
  makeInstanced(bandedList, bandedMat);
  makeInstanced(officeList, officeMat);
  makeInstanced(capList, capMat);
  makeInstanced(accentList, accentOrangeMat);

  return {
    group,
    skyMesh,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
