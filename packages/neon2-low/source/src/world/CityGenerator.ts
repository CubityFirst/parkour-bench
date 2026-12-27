import * as THREE from 'three';
import { MaterialPalette } from './Materials';

/**
 * Generates an instanced futuristic minimalist city skyline around the playable rooftop course.
 * Uses InstancedMesh for low draw calls and smooth 60 FPS performance.
 */
export function buildCitySkyline(scene: THREE.Scene, materials: MaterialPalette): THREE.Group {
  const cityGroup = new THREE.Group();
  const baseGeo = new THREE.BoxGeometry(1, 1, 1);

  // Deterministic PRNG for consistent, well-composed skyline
  let seed = 421337;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  interface TowerTransform {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
  }

  const glassTowers: TowerTransform[] = [];
  const whiteTowers: TowerTransform[] = [];
  const orangeBands: TowerTransform[] = [];

  // Place buildings in a wide corridor flanking and surrounding the course (z from +80 to -520)
  for (let i = 0; i < 165; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const distFromCenter = 24 + rand() * 190;
    const x = side * distFromCenter;
    const z = 80 - rand() * 620;

    // Keep playable corridor clear
    if (Math.abs(x) < 22 && z < 30 && z > -445) continue;

    const w = 14 + rand() * 26;
    const d = 14 + rand() * 26;
    const distFactor = Math.min(1, distFromCenter / 120);
    const h = 45 + rand() * (95 + distFactor * 85);
    const topY = -28 + rand() * (46 + distFactor * 55);
    const y = topY - h * 0.5;

    const tower: TowerTransform = { x, y, z, w, h, d };
    if (rand() < 0.58) {
      glassTowers.push(tower);
    } else {
      whiteTowers.push(tower);
      // Occasional vibrant orange/blue architectural accent band (inspired by crisp urban skyline)
      if (rand() < 0.28) {
        orangeBands.push({
          x,
          y: topY - 4.5,
          z,
          w: w + 0.5,
          h: 3.2,
          d: d + 0.5,
        });
      }
    }
  }

  // Distant horizon skyscrapers beyond the finish line
  for (let i = 0; i < 36; i++) {
    const x = -220 + rand() * 440;
    const z = -450 - rand() * 170;
    const w = 18 + rand() * 34;
    const d = 18 + rand() * 34;
    const h = 110 + rand() * 140;
    const topY = 10 + rand() * 95;
    glassTowers.push({ x, y: topY - h * 0.5, z, w, h, d });
  }

  const dummy = new THREE.Object3D();

  const createInstanced = (list: TowerTransform[], mat: THREE.Material, receiveShadow = false): void => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(baseGeo, mat, list.length);
    inst.receiveShadow = receiveShadow;
    inst.castShadow = false;
    list.forEach((t, idx) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    cityGroup.add(inst);
  };

  createInstanced(glassTowers, materials.glassFacade);
  createInstanced(whiteTowers, materials.concreteLight);
  createInstanced(orangeBands, materials.accentOrange);

  // Subtle hazy street-level floor plane far below so looking down feels high-altitude
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshBasicMaterial({ color: 0xc8dcf0 })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.set(0, -85, -210);
  cityGroup.add(groundPlane);

  scene.add(cityGroup);
  return cityGroup;
}
