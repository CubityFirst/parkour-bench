import * as THREE from 'three';
import type { MaterialLibrary } from './Materials';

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

export interface CityBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a rich sunlit Mirror's Edge city skyline around the playable corridor
 * using InstancedMesh batches for ultra-low draw calls and crisp 60 FPS performance.
 * Frames the signature Section 4 zipline canyon to echo ref-1 & ref-2 composition.
 */
export function buildSurroundingCity(mats: MaterialLibrary): CityBuildResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // --- 1. Deep hazy city street-grid floor ---
  const groundGeo = trackGeo(new THREE.PlaneGeometry(1800, 2200));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, mats.cityGround);
  ground.position.set(10, -60, -290);
  group.add(ground);

  // --- 2. Hand-framed Hero Flanking Buildings (matching ref-1 & ref-2 vibe!) ---
  const boxUnitGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const addBuilding = (
    cx: number,
    cz: number,
    sx: number,
    topY: number,
    sz: number,
    mat: THREE.Material,
    withCap = true
  ) => {
    const base = -60;
    const h = topY - base;
    const mesh = new THREE.Mesh(boxUnitGeo, mat);
    mesh.scale.set(sx, h, sz);
    mesh.position.set(cx, base + h * 0.5, cz);
    mesh.receiveShadow = true;
    group.add(mesh);

    if (withCap) {
      const cap = new THREE.Mesh(boxUnitGeo, mats.concreteWall);
      cap.scale.set(sx + 0.6, 1.3, sz + 0.6);
      cap.position.set(cx, topY + 0.65, cz);
      cap.receiveShadow = true;
      group.add(cap);
    }
  };

  const addBillboard = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    rotY: number,
    mat: THREE.Material
  ) => {
    const geo = trackGeo(new THREE.PlaneGeometry(w, h));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.rotation.y = rotY;
    group.add(mesh);
  };

  const addConstructionCrane = (x: number, baseY: number, z: number, height: number, boomLen: number, yaw: number) => {
    const crane = new THREE.Group();
    crane.position.set(x, baseY, z);
    crane.rotation.y = yaw;

    const mast = new THREE.Mesh(boxUnitGeo, mats.runnerRed);
    mast.scale.set(2.4, height, 2.4);
    mast.position.set(0, height * 0.5, 0);
    crane.add(mast);

    const boom = new THREE.Mesh(boxUnitGeo, mats.runnerRed);
    boom.scale.set(boomLen, 2.0, 2.0);
    boom.position.set(boomLen * 0.34, height - 1.2, 0);
    crane.add(boom);

    const counter = new THREE.Mesh(boxUnitGeo, mats.steelDark);
    counter.scale.set(6.5, 3.2, 3.0);
    counter.position.set(-boomLen * 0.16, height - 1.0, 0);
    crane.add(counter);

    const cab = new THREE.Mesh(boxUnitGeo, mats.steelLight);
    cab.scale.set(3.2, 3.4, 3.2);
    cab.position.set(1.2, height - 3.6, 0);
    crane.add(cab);

    group.add(crane);
  };

  // Right-flank dark reflective glass office tower along Section 4 zipline canyon (ref-1!)
  addBuilding(46, -365, 32, 46, 70, mats.glassTowerDark);
  addBillboard(29.8, 41.2, -360, 18, 8.2, -Math.PI / 2, mats.billboardOrange);

  // Left-flank white & blue mid-rise framing the zipline launch (ref-1!)
  addBuilding(-26, -365, 28, 39, 54, mats.ribbonBlue);
  addBillboard(-11.8, 41.2, -356, 15, 7.2, Math.PI / 2, mats.billboardBlue);

  // Distant orange-accented white office building beyond the zipline landing (ref-1 & ref-2!)
  addBuilding(22, -456, 36, 42, 26, mats.ribbonOrange);
  addBillboard(18, 45.8, -442.6, 14, 6.8, 0, mats.billboardOrange);

  // Flanking towers framing Section 1/2/3 while leaving generous open blue sky overhead!
  addBuilding(-38, -26, 26, 52, 44, mats.glassTowerCyan);
  addBuilding(42, -34, 28, 45, 48, mats.ribbonWhite);
  addBuilding(-40, -110, 30, 56, 42, mats.ribbonOrange);
  addBuilding(48, -126, 34, 62, 52, mats.glassTowerDark);
  addBuilding(-36, -210, 28, 49, 48, mats.ribbonBlue);
  addBuilding(48, -225, 32, 54, 54, mats.ribbonWhite);
  addBuilding(-36, -295, 26, 46, 44, mats.glassTowerDark);
  addBuilding(44, -298, 28, 50, 46, mats.ribbonWhite);
  addBuilding(-38, -520, 32, 60, 52, mats.glassTowerCyan);
  addBuilding(50, -535, 36, 66, 58, mats.glassTowerDark);
  // Flanking skyline towers framing an open bright blue-sky vista behind the Finish Arch!
  addBuilding(-48, -642, 42, 96, 44, mats.glassTowerCyan);
  addBuilding(64, -640, 46, 106, 42, mats.glassTowerDark);
  addBuilding(-96, -650, 40, 74, 42, mats.ribbonWhite);
  addBuilding(114, -648, 42, 82, 44, mats.ribbonBlue);

  // Grounded red construction cranes rising cleanly against the blue sky (no floating bases!)
  addConstructionCrane(-40, -60, -448, 146, 42, 0.35);
  addConstructionCrane(62, -60, -188, 156, 48, -0.55);
  addConstructionCrane(-62, -60, -578, 154, 44, 0.72);

  // --- 3. Instanced City Skyline (240+ buildings, only 5 draw calls!) ---
  const rng = mulberry32(2026);
  interface BuildingSpec {
    x: number;
    z: number;
    sx: number;
    topY: number;
    sz: number;
  }

  const buckets: BuildingSpec[][] = [[], [], [], [], []];
  const bucketMats: THREE.Material[] = [
    mats.ribbonWhite,
    mats.glassTowerDark,
    mats.glassTowerCyan,
    mats.ribbonOrange,
    mats.ribbonBlue,
  ];

  const isClearOfCourse = (x: number, z: number, sx: number, sz: number): boolean => {
    const padX = sx * 0.5 + 14;
    const padZ = sz * 0.5 + 14;
    // Playable course spans roughly X: -10..+20, Z: +15..-590
    if (z + padZ > -602 && z - padZ < 24 && x + padX > -18 && x - padX < 28) {
      return false;
    }
    // Keep hero zipline flanking slots clear
    if (z > -415 && z < -325 && Math.abs(x - 6) < 42) {
      return false;
    }
    return true;
  };

  for (let i = 0; i < 360; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    const distFromCorridor = 42 + Math.pow(rng(), 1.35) * 320;
    let x = 6 + side * distFromCorridor;
    let z = 90 - rng() * 880;

    // Also populate distant horizon bands behind spawn and beyond finish (leave sky corridor open behind finish arch!)
    if (i > 290) {
      x = -300 + rng() * 620;
      z = rng() < 0.35 ? 60 + rng() * 190 : -655 - rng() * 240;
      if (z < -600 && Math.abs(x - 6) < 28) continue;
    }

    const sx = 18 + rng() * 32;
    const sz = 18 + rng() * 32;
    if (!isClearOfCourse(x, z, sx, sz)) continue;

    // Taller glass skyscrapers further back for dramatic sweeping skyline silhouettes!
    const distNorm = Math.min(1, Math.abs(x - 6) / 280);
    const farBoost = z < -610 ? 45 + rng() * 65 : 0;
    const topY = 12 + rng() * 44 + distNorm * 78 + farBoost;

    // Pick architectural style weighted toward Mirror's Edge bright white + reflective glass
    const r = rng();
    let bIdx = 0;
    if (r < 0.34) bIdx = 0; // white ribbon mid-rise
    else if (r < 0.58) bIdx = 1; // dark reflective glass skyscraper
    else if (r < 0.78) bIdx = 2; // cyan-silver glass skyscraper
    else if (r < 0.89) bIdx = 3; // orange-accent office
    else bIdx = 4; // blue-accent office

    buckets[bIdx].push({ x, z, sx, topY, sz });
  }

  const dummy = new THREE.Object3D();
  const rooftopCapMatrices: THREE.Matrix4[] = [];
  const rooftopHvacMatrices: THREE.Matrix4[] = [];
  const antennaMatrices: THREE.Matrix4[] = [];

  for (let bi = 0; bi < buckets.length; bi++) {
    const list = buckets[bi];
    if (list.length === 0) continue;
    const inst = new THREE.InstancedMesh(boxUnitGeo, bucketMats[bi], list.length);
    inst.receiveShadow = false;
    inst.castShadow = false;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const base = -60;
      const h = b.topY - base;
      dummy.position.set(b.x, base + h * 0.5, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.sx, h, b.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      // Subtle white concrete roof cap
      dummy.position.set(b.x, b.topY + 0.55, b.z);
      dummy.scale.set(b.sx + 0.6, 1.1, b.sz + 0.6);
      dummy.updateMatrix();
      rooftopCapMatrices.push(dummy.matrix.clone());

      // Rooftop HVAC mechanical penthouse on ~65% of mid-rise buildings
      if (rng() < 0.65) {
        const px = 4 + rng() * (b.sx * 0.35);
        const pz = 4 + rng() * (b.sz * 0.35);
        const ph = 2.5 + rng() * 5.2;
        dummy.position.set(
          b.x + (rng() - 0.5) * b.sx * 0.32,
          b.topY + 1.1 + ph * 0.5,
          b.z + (rng() - 0.5) * b.sz * 0.32
        );
        dummy.scale.set(px, ph, pz);
        dummy.updateMatrix();
        rooftopHvacMatrices.push(dummy.matrix.clone());
      }

      // Slender spire / antenna mast on tall towers (~28%)
      if (b.topY > 65 && rng() < 0.32) {
        const ah = 14 + rng() * 24;
        dummy.position.set(b.x, b.topY + ah * 0.5, b.z);
        dummy.scale.set(0.75, ah, 0.75);
        dummy.updateMatrix();
        antennaMatrices.push(dummy.matrix.clone());
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // Batch all caps, HVAC boxes, and spires into 3 single draw calls!
  if (rooftopCapMatrices.length > 0) {
    const capInst = new THREE.InstancedMesh(boxUnitGeo, mats.concreteWall, rooftopCapMatrices.length);
    rooftopCapMatrices.forEach((m, i) => capInst.setMatrixAt(i, m));
    capInst.instanceMatrix.needsUpdate = true;
    group.add(capInst);
  }
  if (rooftopHvacMatrices.length > 0) {
    const hvacInst = new THREE.InstancedMesh(boxUnitGeo, mats.steelLight, rooftopHvacMatrices.length);
    rooftopHvacMatrices.forEach((m, i) => hvacInst.setMatrixAt(i, m));
    hvacInst.instanceMatrix.needsUpdate = true;
    group.add(hvacInst);
  }
  if (antennaMatrices.length > 0) {
    const antInst = new THREE.InstancedMesh(boxUnitGeo, mats.steelDark, antennaMatrices.length);
    antennaMatrices.forEach((m, i) => antInst.setMatrixAt(i, m));
    antInst.instanceMatrix.needsUpdate = true;
    group.add(antInst);
  }

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
