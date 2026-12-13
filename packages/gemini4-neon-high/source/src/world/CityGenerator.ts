import * as THREE from 'three';
import { WorldMaterials } from './Materials';

interface KeepOutRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Deterministic pseudo-random generator so the city skyline looks carefully composed every run.
 */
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

/**
 * Generates a bright, dense minimalist futuristic skyline around the playable parkour corridor
 * using InstancedMesh batches for high FPS and low draw calls.
 */
export class CityGenerator {
  public readonly group = new THREE.Group();
  private readonly flags: THREE.Mesh[] = [];
  private readonly disposables: THREE.BufferGeometry[] = [];

  public build(materials: WorldMaterials, keepOutZones: KeepOutRect[]): THREE.Group {
    const rng = mulberry32(42071);

    // Lower sunlit urban haze ground plane far beneath the rooftops
    const streetGeo = new THREE.PlaneGeometry(1600, 1600);
    this.disposables.push(streetGeo);
    const streetMat = new THREE.MeshBasicMaterial({ color: 0xc2d9ec });
    const streetPlane = new THREE.Mesh(streetGeo, streetMat);
    streetPlane.rotation.x = -Math.PI / 2;
    streetPlane.position.set(60, -45, -210);
    this.group.add(streetPlane);

    // Collect candidate building transforms grouped by architectural style
    const ribbonMatrices: THREE.Matrix4[] = [];
    const ribbonOrangeMatrices: THREE.Matrix4[] = [];
    const ribbonBlueMatrices: THREE.Matrix4[] = [];
    const glassMatrices: THREE.Matrix4[] = [];
    const whiteTowerMatrices: THREE.Matrix4[] = [];
    const roofCapMatrices: THREE.Matrix4[] = [];
    const rooftopBoxMatrices: THREE.Matrix4[] = [];

    const isBlocked = (x: number, z: number, halfW: number, halfD: number): boolean => {
      for (let i = 0; i < keepOutZones.length; i++) {
        const k = keepOutZones[i];
        if (x + halfW > k.minX && x - halfW < k.maxX && z + halfD > k.minZ && z - halfD < k.maxZ) {
          return true;
        }
      }
      return false;
    };

    const dummy = new THREE.Object3D();

    // Structured city grid surrounding the entire ~460m x 220m parkour footprint
    for (let gx = -240; gx <= 360; gx += 32) {
      for (let gz = 140; gz >= -620; gz -= 34) {
        const x = gx + (rng() - 0.5) * 9;
        const z = gz + (rng() - 0.5) * 9;

        const w = 16 + rng() * 18;
        const d = 16 + rng() * 18;

        if (isBlocked(x, z, w * 0.5 + 5, d * 0.5 + 5)) {
          continue;
        }

        // Distance from central course spine determines height profile (tall glass skyscrapers further out)
        const distFromCourse = Math.min(
          Math.hypot(x - 0, z - -70),
          Math.hypot(x - 70, z - -155),
          Math.hypot(x - 130, z - -220),
          Math.hypot(x - 50, z - -280),
          Math.hypot(x - 0, z - -360)
        );

        const isDistant = distFromCourse > 95;
        const baseY = -45;
        const topY = isDistant
          ? 52 + rng() * 98 // Tall sleek skyline towers
          : 22 + rng() * 34; // Mid-rise office blocks flanking the rooftops

        const h = topY - baseY;
        const centerY = baseY + h * 0.5;

        dummy.position.set(x, centerY, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        const mat = dummy.matrix.clone();

        const styleRoll = rng();
        if (isDistant && styleRoll < 0.55) {
          glassMatrices.push(mat);
        } else if (styleRoll < 0.25) {
          whiteTowerMatrices.push(mat);
        } else if (styleRoll < 0.42) {
          ribbonOrangeMatrices.push(mat);
        } else if (styleRoll < 0.58) {
          ribbonBlueMatrices.push(mat);
        } else {
          ribbonMatrices.push(mat);
        }

        // Crisp white roof slab cap on mid-rise buildings
        if (!isDistant || rng() > 0.35) {
          dummy.position.set(x, topY + 0.4, z);
          dummy.scale.set(w + 0.4, 0.8, d + 0.4);
          dummy.updateMatrix();
          roofCapMatrices.push(dummy.matrix.clone());
        }

        // Small mechanical penthouses / HVAC boxes on nearby background rooftops
        if (!isDistant && rng() > 0.3) {
          const pw = w * (0.28 + rng() * 0.25);
          const pd = d * (0.28 + rng() * 0.25);
          const ph = 2.2 + rng() * 3.5;
          dummy.position.set(x + (rng() - 0.5) * w * 0.25, topY + 0.8 + ph * 0.5, z + (rng() - 0.5) * d * 0.25);
          dummy.scale.set(pw, ph, pd);
          dummy.updateMatrix();
          rooftopBoxMatrices.push(dummy.matrix.clone());
        }

        // Occasional orange rooftop flags on mid-rise neighbors (a signature Mirror's Edge detail from ref-1 & ref-2!)
        if (!isDistant && distFromCourse < 85 && rng() < 0.14) {
          this.addRooftopFlag(x + w * 0.32, topY + 0.8, z + d * 0.32, materials);
        }
      }
    }

    // Create instanced meshes
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.disposables.push(unitBox);

    const addInstanced = (
      matrices: THREE.Matrix4[],
      material: THREE.Material,
      receiveShadow = false
    ): void => {
      if (matrices.length === 0) return;
      const inst = new THREE.InstancedMesh(unitBox, material, matrices.length);
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = false;
      inst.receiveShadow = receiveShadow;
      this.group.add(inst);
    };

    addInstanced(ribbonMatrices, materials.ribbonFacade);
    addInstanced(ribbonOrangeMatrices, materials.ribbonFacadeOrange);
    addInstanced(ribbonBlueMatrices, materials.ribbonFacadeBlue);
    addInstanced(glassMatrices, materials.glassTower);
    addInstanced(whiteTowerMatrices, materials.whiteConcrete);
    addInstanced(roofCapMatrices, materials.whiteConcrete, true);
    addInstanced(rooftopBoxMatrices, materials.lightGrayConcrete);

    // Add 3 iconic distant skyline construction cranes (silhouetted against the blue sky as in ref-1 & ref-2)
    this.addSkylineCrane(-68, 56, -210, 0.4, materials);
    this.addSkylineCrane(195, 62, -165, -0.7, materials);
    this.addSkylineCrane(82, 72, -455, 0.9, materials);

    return this.group;
  }

  private addRooftopFlag(x: number, y: number, z: number, materials: WorldMaterials): void {
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.6, 6);
    const flagGeo = new THREE.PlaneGeometry(1.7, 1.0, 4, 1);
    this.disposables.push(poleGeo, flagGeo);

    const pole = new THREE.Mesh(poleGeo, materials.darkTrim);
    pole.position.set(x, y + 2.3, z);
    this.group.add(pole);

    const flagMat = materials.accentOrange.clone();
    flagMat.side = THREE.DoubleSide;
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(x + 0.85, y + 4.0, z);
    flag.userData.phase = (x * 0.13 + z * 0.07) % (Math.PI * 2);
    this.group.add(flag);
    this.flags.push(flag);
  }

  private addSkylineCrane(x: number, baseY: number, z: number, rotY: number, materials: WorldMaterials): void {
    const crane = new THREE.Group();
    crane.position.set(x, baseY, z);
    crane.rotation.y = rotY;

    const mastGeo = new THREE.BoxGeometry(2.2, 52, 2.2);
    const boomGeo = new THREE.BoxGeometry(44, 1.8, 1.8);
    const counterGeo = new THREE.BoxGeometry(6, 3.2, 2.8);
    this.disposables.push(mastGeo, boomGeo, counterGeo);

    const mast = new THREE.Mesh(mastGeo, materials.accentOrange);
    mast.position.y = 26;
    crane.add(mast);

    const boom = new THREE.Mesh(boomGeo, materials.accentOrange);
    boom.position.set(12, 49, 0);
    crane.add(boom);

    const counter = new THREE.Mesh(counterGeo, materials.darkTrim);
    counter.position.set(-10, 49, 0);
    crane.add(counter);

    this.group.add(crane);
  }

  public update(elapsedTime: number): void {
    for (let i = 0; i < this.flags.length; i++) {
      const flag = this.flags[i];
      const phase = (flag.userData.phase as number) || 0;
      flag.rotation.y = Math.sin(elapsedTime * 3.8 + phase) * 0.22;
    }
  }

  public dispose(): void {
    for (const g of this.disposables) {
      g.dispose();
    }
  }
}
