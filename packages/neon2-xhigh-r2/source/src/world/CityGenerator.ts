import * as THREE from 'three';
import { MaterialPalette } from './Materials';

export interface CorridorBound {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

interface BuildingInstance {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

/**
 * Generates an expansive, bright, geometric futuristic metropolis surrounding the
 * rooftop parkour corridor using lightweight InstancedMesh batches (~10 draw calls).
 */
export function buildBackgroundCity(
  materials: MaterialPalette,
  corridorBounds: CorridorBound[]
): CityBuildResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Deterministic PRNG so skyline vistas are consistently framed every session
  let seed = 42197;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const intersectsCorridor = (x: number, z: number, halfW: number, halfD: number): boolean => {
    for (let i = 0; i < corridorBounds.length; i++) {
      const c = corridorBounds[i];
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

  const officeLightList: BuildingInstance[] = [];
  const officeMidList: BuildingInstance[] = [];
  const glassTowerList: BuildingInstance[] = [];
  const whiteSlabList: BuildingInstance[] = [];
  const rooftopCapList: BuildingInstance[] = [];
  const rooftopHvacList: BuildingInstance[] = [];
  const accentCobaltList: BuildingInstance[] = [];
  const accentAmberList: BuildingInstance[] = [];

  const streetFloorY = -44;

  // 1. Mid-ground city canyon flanking the entire course (Z: +95 to -860, X: -260 to +260)
  for (let gx = -255; gx <= 260; gx += 26) {
    for (let gz = 88; gz >= -855; gz -= 28) {
      const jitterX = (rand() - 0.5) * 9;
      const jitterZ = (rand() - 0.5) * 9;
      const x = gx + jitterX;
      const z = gz + jitterZ;

      const w = 13 + rand() * 14;
      const d = 13 + rand() * 15;

      // Keep clear of the playable course + sightline canyon
      if (intersectsCorridor(x, z, w * 0.5 + 3.5, d * 0.5 + 3.5)) continue;

      // Occasional urban street avenues / plazas for breathing room
      if (rand() < 0.14) continue;

      const distFromSpine = Math.abs(x - 1.5);
      const isFarRing = distFromSpine > 92 || z < -745 || z > 52;

      // Dramatic skyline profile: mid-rise flanking buildings near course, soaring glass towers in background!
      let topY: number;
      if (isFarRing) {
        topY = 48 + rand() * 115;
      } else if (distFromSpine > 45) {
        topY = 26 + rand() * 68;
      } else {
        // Flanking neighbor buildings near course roof height (like reference screenshots!)
        topY = 14 + rand() * 32;
      }

      const h = topY - streetFloorY;
      const cy = streetFloorY + h * 0.5;
      const inst: BuildingInstance = { x, y: cy, z, w, h, d };

      const styleRoll = rand();
      if (isFarRing && styleRoll < 0.58) {
        glassTowerList.push(inst);
      } else if (styleRoll < 0.25) {
        glassTowerList.push(inst);
      } else if (styleRoll < 0.62) {
        officeLightList.push(inst);
      } else if (styleRoll < 0.88) {
        officeMidList.push(inst);
      } else {
        whiteSlabList.push(inst);
      }

      // Bright sunlit white concrete roof cap on mid-ground buildings
      if (topY < 82) {
        rooftopCapList.push({
          x,
          y: topY + 0.45,
          z,
          w: w + 0.35,
          h: 0.9,
          d: d + 0.35,
        });
      }

      // Architectural rooftop mechanical penthouse or bold color block (matching reference city pop!)
      if (!isFarRing && rand() < 0.55) {
        const pw = w * (0.28 + rand() * 0.26);
        const pd = d * (0.28 + rand() * 0.26);
        const ph = 2.4 + rand() * 3.8;
        const px = x + (rand() - 0.5) * (w - pw) * 0.5;
        const pz = z + (rand() - 0.5) * (d - pd) * 0.5;

        const accentRoll = rand();
        if (accentRoll < 0.14) {
          accentCobaltList.push({ x: px, y: topY + ph * 0.5 + 0.9, z: pz, w: pw, h: ph, d: pd });
        } else if (accentRoll < 0.28) {
          accentAmberList.push({ x: px, y: topY + ph * 0.5 + 0.9, z: pz, w: pw, h: ph, d: pd });
        } else {
          rooftopHvacList.push({ x: px, y: topY + ph * 0.5 + 0.9, z: pz, w: pw, h: ph, d: pd });
        }
      }

      // Occasional horizontal cobalt or amber facade accent band on mid-ground office blocks
      if (!isFarRing && styleRoll >= 0.25 && rand() < 0.16) {
        const bandList = rand() < 0.5 ? accentCobaltList : accentAmberList;
        bandList.push({
          x,
          y: topY - 4.2,
          z,
          w: w + 0.2,
          h: 2.8,
          d: d + 0.2,
        });
      }
    }
  }

  // 2. Hero Distant Glass Skyscraper Skyline Cluster beyond the Finish Spire (framing the horizon!)
  const heroTowers: Array<[number, number, number, number, number]> = [
    [-68, -815, 28, 175, 26],
    [-22, -850, 32, 210, 30],
    [35, -830, 30, 195, 28],
    [84, -805, 26, 165, 24],
    [-125, -770, 30, 160, 28],
    [130, -760, 32, 180, 28],
    [-150, -520, 34, 170, 30],
    [155, -540, 30, 185, 28],
    [-145, -240, 30, 155, 28],
    [150, -220, 32, 168, 30],
  ];
  for (const [x, z, w, topY, d] of heroTowers) {
    const h = topY - streetFloorY;
    glassTowerList.push({ x, y: streetFloorY + h * 0.5, z, w, h, d });
    // Sleek stepped upper crown
    glassTowerList.push({
      x,
      y: topY + 9,
      z,
      w: w * 0.68,
      h: 18,
      d: d * 0.68,
    });
  }

  // Helper to bake an InstancedMesh cleanly
  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const dummy = new THREE.Object3D();

  const buildBatch = (list: BuildingInstance[], material: THREE.Material) => {
    if (list.length === 0) return;
    const im = new THREE.InstancedMesh(unitBox, material, list.length);
    im.castShadow = false;
    im.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  };

  buildBatch(officeLightList, materials.officeFacadeLight);
  buildBatch(officeMidList, materials.officeFacadeMid);
  buildBatch(glassTowerList, materials.glassTowerBlue);
  buildBatch(whiteSlabList, materials.wallConcrete);
  buildBatch(rooftopCapList, materials.rooftopConcrete);
  buildBatch(rooftopHvacList, materials.brushedMetal);
  buildBatch(accentCobaltList, materials.accentCobalt);
  buildBatch(accentAmberList, materials.accentAmber);

  // 3. Distant Iconic Red Lattice Construction Cranes (nod to skyline atmosphere!)
  const addSkylineCrane = (x: number, baseY: number, z: number, boomYaw: number) => {
    const craneGroup = new THREE.Group();
    craneGroup.position.set(x, baseY, z);
    craneGroup.rotation.y = boomYaw;

    const mast = new THREE.Mesh(unitBox, materials.signalRed);
    mast.position.set(0, 26, 0);
    mast.scale.set(1.9, 52, 1.9);
    craneGroup.add(mast);

    const boom = new THREE.Mesh(unitBox, materials.signalRed);
    boom.position.set(12, 51, 0);
    boom.scale.set(42, 1.7, 1.7);
    craneGroup.add(boom);

    const counterWeight = new THREE.Mesh(unitBox, materials.wallConcrete);
    counterWeight.position.set(-10, 50.5, 0);
    counterWeight.scale.set(5.5, 3.2, 2.8);
    craneGroup.add(counterWeight);

    group.add(craneGroup);
  };

  addSkylineCrane(-46, 36, -155, 0.4);
  addSkylineCrane(52, 40, -455, -0.65);
  addSkylineCrane(-58, 34, -640, 0.25);

  // 4. Deep Sunlit Street-Level Haze Plane far below rooftops
  const groundGeo = trackGeo(new THREE.PlaneGeometry(1400, 1600));
  const groundMat = new THREE.MeshBasicMaterial({ color: 0xb6d6ec });
  localMaterials.push(groundMat);
  const groundPlane = new THREE.Mesh(groundGeo, groundMat);
  groundPlane.rotation.x = -Math.PI * 0.5;
  groundPlane.position.set(0, streetFloorY, -360);
  group.add(groundPlane);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
    },
  };
}
