import * as THREE from 'three';
import { GameMaterials } from './Materials';

/**
 * Generates an instanced futuristic city skyline surrounding the playable rooftop course.
 * Uses InstancedMesh to keep draw calls minimal (3 draw calls for hundreds of buildings).
 */
export function buildBackgroundCity(materials: GameMaterials): THREE.Group {
  const group = new THREE.Group();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  // Deterministic pseudo-random generator for consistent city composition
  let seed = 421337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  interface BuildingPlacement {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    type: 0 | 1 | 2; // 0 = white office, 1 = blue office, 2 = glass tower
  }

  const placements: BuildingPlacement[] = [];

  // Flanking mid-rise and high-rise buildings along both sides of the course (z: +80 to -520)
  for (let z = 70; z >= -520; z -= 24) {
    for (const side of [-1, 1]) {
      // Near row
      const nearDist = 24 + rand() * 14;
      const w1 = 14 + rand() * 16;
      const d1 = 14 + rand() * 16;
      const topY1 = -10 + rand() * 34;
      const h1 = topY1 + 95;
      placements.push({
        x: side * (nearDist + w1 * 0.5),
        y: topY1 - h1 * 0.5,
        z: z + (rand() - 0.5) * 10,
        w: w1,
        h: h1,
        d: d1,
        type: rand() < 0.55 ? 0 : rand() < 0.8 ? 1 : 2,
      });

      // Far skyline row (taller glass skyscrapers)
      const farDist = 68 + rand() * 85;
      const w2 = 18 + rand() * 26;
      const d2 = 18 + rand() * 26;
      const topY2 = 15 + rand() * 85;
      const h2 = topY2 + 110;
      placements.push({
        x: side * (farDist + w2 * 0.5),
        y: topY2 - h2 * 0.5,
        z: z + (rand() - 0.5) * 18,
        w: w2,
        h: h2,
        d: d2,
        type: rand() < 0.45 ? 2 : rand() < 0.75 ? 1 : 0,
      });
    }
  }

  // Distant horizon skyline beyond the finish line (z: -435 to -580)
  for (let x = -180; x <= 180; x += 28) {
    const w = 18 + rand() * 22;
    const d = 18 + rand() * 22;
    const topY = 18 + rand() * 90;
    const h = topY + 110;
    placements.push({
      x: x + (rand() - 0.5) * 10,
      y: topY - h * 0.5,
      z: -445 - rand() * 120,
      w,
      h,
      d,
      type: rand() < 0.5 ? 2 : 0,
    });
  }

  const byType: [BuildingPlacement[], BuildingPlacement[], BuildingPlacement[]] = [[], [], []];
  for (const p of placements) {
    byType[p.type].push(p);
  }

  const mats = [
    materials.buildingOfficeWhite,
    materials.buildingOfficeBlue,
    materials.glassFacade,
  ];

  const dummy = new THREE.Object3D();

  for (let t = 0; t < 3; t++) {
    const list = byType[t];
    if (list.length === 0) continue;
    const inst = new THREE.InstancedMesh(boxGeo, mats[t], list.length);
    inst.receiveShadow = false;
    inst.castShadow = false;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // Subtle ground haze plane far below the city
  const groundGeo = new THREE.PlaneGeometry(1400, 1400);
  const groundMat = new THREE.MeshBasicMaterial({ color: 0xc9dceb });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -85, -200);
  group.add(ground);

  return group;
}
