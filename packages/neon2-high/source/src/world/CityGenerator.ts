import * as THREE from 'three';
import { WorldMaterials } from './Materials';

export interface CitySkylineHandle {
  group: THREE.Group;
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

interface FlagInstance {
  mesh: THREE.Mesh;
  baseRotY: number;
  phase: number;
}

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates an expansive surrounding modern skyline using InstancedMesh batches
 * while preserving a clean clearance corridor around the playable rooftop course.
 */
export function generateCitySkyline(materials: WorldMaterials): CitySkylineHandle {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const flags: FlagInstance[] = [];
  const rand = createSeededRandom(202604);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Helper to check if a building footprint overlaps the playable parkour corridor
  const overlapsCourse = (cx: number, cz: number, hw: number, hd: number): boolean => {
    // Course runs roughly x=0 for z in [24..-425], transitions x=0..14 for z in [-415..-480],
    // then x=14 for z in [-470..-645]
    let routeX = 0;
    if (cz < -420 && cz > -478) {
      const t = (-420 - cz) / 58;
      routeX = t * 14;
    } else if (cz <= -478) {
      routeX = 14;
    }

    if (cz - hd > 28 || cz + hd < -655) {
      return false;
    }

    const clearanceX = 17.5;
    return Math.abs(cx - routeX) < hw + clearanceX;
  };

  interface BuildingSpec {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    style: 'office' | 'glass' | 'white';
    accent: 'none' | 'orange' | 'blue' | 'red';
  }

  const specs: BuildingSpec[] = [];

  // 1. Mid-rise surrounding urban blocks flanking the entire course
  for (let z = 65; z >= -720; z -= 26) {
    for (let side = -1; side <= 1; side += 2) {
      for (let ring = 0; ring < 3; ring++) {
        const routeX = z < -475 ? 14 : z < -420 ? ((z + 420) / -55) * 14 : 0;
        const w = 16 + rand() * 18;
        const d = 16 + rand() * 18;
        const baseOffset = 24 + ring * 30 + rand() * 10;
        const x = routeX + side * (baseOffset + w * 0.5);
        const cz = z + (rand() - 0.5) * 12;

        if (overlapsCourse(x, cz, w * 0.5, d * 0.5)) continue;

        const baseFloor = -35;
        let topY: number;
        if (ring === 0) {
          // Flanking mid-rises near rooftop level (gives crisp parallax & skyline framing)
          topY = 18 + rand() * 32 - (cz < -450 ? 12 : 0);
        } else if (ring === 1) {
          topY = 34 + rand() * 58;
        } else {
          // Tall distant skyline towers
          topY = 58 + rand() * 96;
        }
        const h = Math.max(24, topY - baseFloor);

        const roll = rand();
        const style: BuildingSpec['style'] =
          ring === 2
            ? roll < 0.7
              ? 'glass'
              : 'office'
            : roll < 0.56
              ? 'office'
              : roll < 0.84
                ? 'glass'
                : 'white';

        const accRoll = rand();
        const accent: BuildingSpec['accent'] =
          style === 'office' && accRoll < 0.32
            ? 'orange'
            : style === 'office' && accRoll < 0.56
              ? 'blue'
              : 'none';

        specs.push({ x, z: cz, w, h, d, style, accent });
      }
    }
  }

  // 2. Iconic distant backdrop skyscrapers behind the finish horizon & far sides
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const dist = 195 + rand() * 145;
    const cx = 7 + Math.cos(angle) * dist;
    const cz = -310 + Math.sin(angle) * 440;
    const w = 22 + rand() * 28;
    const d = 22 + rand() * 28;
    if (overlapsCourse(cx, cz, w * 0.5 + 14, d * 0.5 + 14)) continue;
    const h = 110 + rand() * 140;
    specs.push({
      x: cx,
      z: cz,
      w,
      h,
      d,
      style: rand() < 0.68 ? 'glass' : 'office',
      accent: 'none',
    });
  }

  // 3. Lower city canyon fill directly beneath the course (deep city blocks far below the rooftops)
  for (let z = 25; z >= -645; z -= 24) {
    const routeX = z < -475 ? 14 : z < -420 ? ((z + 420) / -55) * 14 : 0;
    const w = 20 + rand() * 16;
    const d = 18 + rand() * 14;
    const topY = -6 + rand() * 14; // safely well below playable decks (which are at y=19.5..40)
    const h = topY - -45;
    specs.push({
      x: routeX + (rand() - 0.5) * 18,
      z: z + (rand() - 0.5) * 8,
      w,
      h,
      d,
      style: rand() < 0.65 ? 'office' : 'glass',
      accent: rand() < 0.25 ? 'orange' : 'none',
    });
  }

  // Separate into instanced batches by material style
  const officeSpecs = specs.filter((s) => s.style === 'office');
  const glassSpecs = specs.filter((s) => s.style === 'glass');
  const whiteSpecs = specs.filter((s) => s.style === 'white');

  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const dummy = new THREE.Object3D();

  const buildBatch = (list: BuildingSpec[], mat: THREE.Material): void => {
    if (list.length === 0) return;
    const mesh = new THREE.InstancedMesh(unitBox, mat, list.length);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const baseY = -40;
      dummy.position.set(b.x, baseY + b.h * 0.5, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  };

  buildBatch(officeSpecs, materials.skylineOffice);
  buildBatch(glassSpecs, materials.skylineGlass);
  buildBatch(whiteSpecs, materials.whiteConcrete);

  // White rooftop caps & mechanical penthouses on nearby mid-rise buildings
  const roofCaps: Array<{ x: number; y: number; z: number; w: number; h: number; d: number }> = [];
  const accentBandsOrange: typeof roofCaps = [];
  const accentBandsBlue: typeof roofCaps = [];
  const accentBandsRed: typeof roofCaps = [];

  for (const b of specs) {
    const topY = -40 + b.h;
    // White rooftop parapet cap
    roofCaps.push({ x: b.x, y: topY + 0.35, z: b.z, w: b.w + 0.3, h: 0.7, d: b.d + 0.3 });

    // Rooftop mechanical shed on ~60% of buildings
    if (rand() < 0.6) {
      const mw = b.w * (0.28 + rand() * 0.25);
      const md = b.d * (0.28 + rand() * 0.25);
      const mh = 2.0 + rand() * 3.5;
      roofCaps.push({
        x: b.x + (rand() - 0.5) * b.w * 0.3,
        y: topY + 0.7 + mh * 0.5,
        z: b.z + (rand() - 0.5) * b.d * 0.3,
        w: mw,
        h: mh,
        d: md,
      });
    }

    // Architectural color bands / rooftop billboards (inspired by reference cityscape)
    if (b.accent !== 'none') {
      const band = {
        x: b.x,
        y: topY - 4.2,
        z: b.z,
        w: b.w + 0.35,
        h: 2.6,
        d: b.d + 0.35,
      };
      if (b.accent === 'orange') accentBandsOrange.push(band);
      else if (b.accent === 'blue') accentBandsBlue.push(band);
      else accentBandsRed.push(band);
    }
  }

  const buildCaps = (list: typeof roofCaps, mat: THREE.Material): void => {
    if (list.length === 0) return;
    const mesh = new THREE.InstancedMesh(unitBox, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      dummy.position.set(c.x, c.y, c.z);
      dummy.scale.set(c.w, c.h, c.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  };

  buildCaps(roofCaps, materials.whiteConcrete);
  buildCaps(accentBandsOrange, materials.skylineAccentOrange);
  buildCaps(accentBandsBlue, materials.skylineAccentBlue);
  buildCaps(accentBandsRed, materials.signalRed);

  // 4. Distant red tower cranes (adds architectural vertical interest like ref-2)
  const cranePositions = [
    { x: -48, y: 58, z: -135, yaw: 0.4 },
    { x: 52, y: 64, z: -290, yaw: -0.7 },
    { x: -40, y: 54, z: -455, yaw: 1.1 },
    { x: 64, y: 48, z: -580, yaw: -1.3 },
  ];
  const mastGeo = trackGeo(new THREE.BoxGeometry(1.4, 52, 1.4));
  const jibGeo = trackGeo(new THREE.BoxGeometry(36, 1.2, 1.2));
  for (const cp of cranePositions) {
    const crane = new THREE.Group();
    crane.position.set(cp.x, cp.y, cp.z);
    crane.rotation.y = cp.yaw;

    const mast = new THREE.Mesh(mastGeo, materials.signalRed);
    mast.position.y = 0;
    crane.add(mast);

    const jib = new THREE.Mesh(jibGeo, materials.signalRed);
    jib.position.set(8, 25, 0);
    crane.add(jib);

    group.add(crane);
  }

  // 5. Animated rooftop orange/red pennants on nearby neighboring towers (inspired by both references!)
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6));
  const flagGeo = trackGeo(new THREE.PlaneGeometry(2.1, 1.15, 4, 1));
  flagGeo.translate(1.05, 0, 0);

  let flagCount = 0;
  for (const b of officeSpecs) {
    if (flagCount >= 22) break;
    const topY = -40 + b.h;
    if (topY < 16 || topY > 56) continue;
    if (Math.abs(b.x) > 78 || b.z > 10 || b.z < -630) continue;

    const fx = b.x + (b.x > 0 ? -b.w * 0.4 : b.w * 0.4);
    const fz = b.z;
    const pole = new THREE.Mesh(poleGeo, materials.darkTrim);
    pole.position.set(fx, topY + 2.4, fz);
    group.add(pole);

    const flagMesh = new THREE.Mesh(
      flagGeo,
      flagCount % 3 === 0 ? materials.flagRed : materials.flagOrange,
    );
    flagMesh.position.set(fx, topY + 3.9, fz);
    const baseRotY = 0.25 + rand() * 0.5;
    flagMesh.rotation.y = baseRotY;
    group.add(flagMesh);

    flags.push({ mesh: flagMesh, baseRotY, phase: rand() * Math.PI * 2 });
    flagCount++;
  }

  // Deep sunlit misty city ground plane far below so there's never an empty void
  const groundGeo = trackGeo(new THREE.PlaneGeometry(1600, 1800));
  const groundMat = new THREE.MeshBasicMaterial({ color: 0xb7d1e6 });
  const groundPlane = new THREE.Mesh(groundGeo, groundMat);
  groundPlane.rotation.x = -Math.PI * 0.5;
  groundPlane.position.set(0, -40, -310);
  group.add(groundPlane);

  const update = (elapsedTime: number): void => {
    for (let i = 0; i < flags.length; i++) {
      const f = flags[i];
      f.mesh.rotation.y =
        f.baseRotY + Math.sin(elapsedTime * 3.8 + f.phase) * 0.22 + Math.sin(elapsedTime * 7.1 + f.phase) * 0.08;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      for (const g of geometries) g.dispose();
      groundMat.dispose();
    },
  };
}
