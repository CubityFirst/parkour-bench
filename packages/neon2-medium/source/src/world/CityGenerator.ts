import * as THREE from 'three';
import type { MaterialPalette } from './Materials';

export interface CityClearanceBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateCitySkyline(
  palette: MaterialPalette,
  clearanceZones: CityClearanceBox[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'CitySkyline';

  const rand = seededRandom(42071);

  const isInsideClearance = (x: number, z: number, halfW: number, halfD: number): boolean => {
    for (const c of clearanceZones) {
      if (
        x + halfW > c.minX &&
        x - halfW < c.maxX &&
        z + halfD > c.minZ &&
        z - halfD < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  };

  interface TowerData {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    topY: number;
    style: number;
  }

  const towers: TowerData[] = [];

  // Course runs roughly along -Z from z=20 to z=-380, x around -25..65
  // Build a dense urban grid around the playable corridor
  for (let gx = -240; gx <= 260; gx += 26) {
    for (let gz = -480; gz <= 100; gz += 26) {
      const x = gx + (rand() - 0.5) * 8;
      const z = gz + (rand() - 0.5) * 8;
      const w = 14 + rand() * 14;
      const d = 14 + rand() * 14;

      if (isInsideClearance(x, z, w * 0.5 + 3, d * 0.5 + 3)) {
        continue;
      }

      // Distance from playable spine (approx x=10, z=-180)
      const distX = Math.abs(x - 10);
      const isFar = distX > 95 || z < -390 || z > 50;

      // Nearby buildings rise to dramatic heights flanking the player; far towers form tall skyline peaks
      const baseFloor = -110;
      let topY: number;
      if (isFar) {
        topY = -10 + rand() * 115;
      } else {
        topY = -28 + rand() * 58;
      }
      const h = Math.max(30, topY - baseFloor);

      // Weighted style distribution: mostly crisp white/light office blocks & blue glass, occasional orange/blue accent bands
      const r = rand();
      let style = 0;
      if (r < 0.44) style = 0; // light facade
      else if (r < 0.78) style = 1; // blue glass
      else if (r < 0.90) style = 2; // orange band
      else style = 3; // blue band

      towers.push({ x, z, w, d, h, topY, style });
    }
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const styleMaterials = [
    palette.facadeLight,
    palette.facadeGlass,
    palette.facadeOrangeBand,
    palette.facadeBlueBand,
  ];

  const byStyle: TowerData[][] = [[], [], [], []];
  for (const t of towers) {
    byStyle[t.style].push(t);
  }

  const dummy = new THREE.Object3D();

  // Instanced building bodies
  for (let s = 0; s < styleMaterials.length; s++) {
    const list = byStyle[s];
    if (list.length === 0) continue;
    const inst = new THREE.InstancedMesh(unitBox, styleMaterials[s], list.length);
    inst.receiveShadow = false;
    inst.castShadow = false;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      dummy.position.set(t.x, t.topY - t.h * 0.5, t.z);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // White rooftop caps & mechanical penthouses on background buildings
  const capInst = new THREE.InstancedMesh(unitBox, palette.rooftopWhite, towers.length);
  const penthouseCount = Math.floor(towers.length * 0.6);
  const pentInst = new THREE.InstancedMesh(unitBox, palette.concreteTrim, penthouseCount);

  let pIdx = 0;
  for (let i = 0; i < towers.length; i++) {
    const t = towers[i];
    dummy.position.set(t.x, t.topY + 0.35, t.z);
    dummy.scale.set(t.w + 0.4, 0.7, t.d + 0.4);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);

    if (pIdx < penthouseCount && i % 5 !== 0) {
      const pw = t.w * (0.28 + (i % 3) * 0.09);
      const pd = t.d * (0.28 + ((i + 1) % 3) * 0.09);
      const ph = 2.4 + (i % 4) * 1.4;
      dummy.position.set(t.x + (i % 2 === 0 ? 1.5 : -1.5), t.topY + 0.7 + ph * 0.5, t.z);
      dummy.scale.set(pw, ph, pd);
      dummy.updateMatrix();
      pentInst.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  capInst.instanceMatrix.needsUpdate = true;
  pentInst.count = pIdx;
  pentInst.instanceMatrix.needsUpdate = true;
  group.add(capInst, pentInst);

  // Subtle distant crimson cranes / radio masts for skyline silhouettes (echoing the reference mood)
  const mastGeo = new THREE.BoxGeometry(0.9, 1, 0.9);
  const mastCoords = [
    [-55, 22, -90, 28],
    [68, 28, -165, 34],
    [-48, 20, -255, 32],
    [72, 32, -310, 38],
    [-25, 38, -420, 44],
  ];
  const mastInst = new THREE.InstancedMesh(mastGeo, palette.redAccent, mastCoords.length);
  for (let i = 0; i < mastCoords.length; i++) {
    const [mx, my, mz, mh] = mastCoords[i];
    dummy.position.set(mx, my + mh * 0.5, mz);
    dummy.scale.set(1, mh, 1);
    dummy.updateMatrix();
    mastInst.setMatrixAt(i, dummy.matrix);
  }
  mastInst.instanceMatrix.needsUpdate = true;
  group.add(mastInst);

  // Bright misty city floor far below so looking straight down feels like a sunlit chasm
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshBasicMaterial({ color: 0xc9dff0 })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.set(10, -110, -180);
  group.add(groundPlane);

  return group;
}
