import * as THREE from 'three';
import { WorldMaterialLibrary } from './Materials';

export interface ClearanceZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface FlagInstance {
  mesh: THREE.Mesh;
  phase: number;
  baseRotY: number;
}

/**
 * Generates an expansive, low-draw-call Mirror's Edge cityscape using InstancedMesh:
 * white/gray banded office blocks, reflective blue glass skyscrapers, rooftop
 * penthouses, distant red lattice cranes, and fluttering orange rooftop flags.
 */
export class CityGenerator {
  public readonly group = new THREE.Group();
  private readonly flags: FlagInstance[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(materials: WorldMaterialLibrary, clearanceZones: ClearanceZone[]) {
    this.buildCity(materials, clearanceZones);
  }

  private mulberry32(seed: number): () => number {
    let s = seed | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private overlapsClearance(
    cx: number,
    cz: number,
    halfW: number,
    halfD: number,
    zones: ClearanceZone[]
  ): boolean {
    const minX = cx - halfW;
    const maxX = cx + halfW;
    const minZ = cz - halfD;
    const maxZ = cz + halfD;
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (maxX > z.minX && minX < z.maxX && maxZ > z.minZ && minZ < z.maxZ) {
        return true;
      }
    }
    return false;
  }

  private buildCity(materials: WorldMaterialLibrary, clearanceZones: ClearanceZone[]): void {
    const rand = this.mulberry32(20260419);

    // Bright minimalist street canyon base plane far below rooftops
    const streetGeo = new THREE.PlaneGeometry(1800, 1800);
    const streetMat = new THREE.MeshStandardMaterial({
      color: 0xd6e1ec,
      roughness: 0.92,
      metalness: 0.0,
    });
    const street = new THREE.Mesh(streetGeo, streetMat);
    street.rotation.x = -Math.PI * 0.5;
    street.position.set(100, -10, -240);
    this.group.add(street);
    this.disposables.push(streetGeo, streetMat);

    // Collect building transforms grouped by facade style for instanced rendering
    type Transform = { x: number; y: number; z: number; sx: number; sy: number; sz: number };
    const whiteTowers: Transform[] = [];
    const grayTowers: Transform[] = [];
    const glassTowers: Transform[] = [];
    const orangeTowers: Transform[] = [];
    const roofCaps: Transform[] = [];
    const penthouses: Transform[] = [];
    const cobaltAccents: Transform[] = [];

    // Grid around the entire course footprint: X in [-190, 420], Z in [-640, 160]
    const cellStep = 34;
    for (let gx = -190; gx <= 420; gx += cellStep) {
      for (let gz = -640; gz <= 160; gz += cellStep) {
        // Jitter position within city block
        const cx = gx + (rand() - 0.5) * 10;
        const cz = gz + (rand() - 0.5) * 10;

        // Distance from approximate course bounding path
        const nearStart = Math.hypot(cx - 0, cz - -90);
        const nearTurn = Math.hypot(cx - 110, cz - -180);
        const nearEnd = Math.hypot(cx - 198, cz - -350);
        const minCourseDist = Math.min(nearStart, nearTurn, nearEnd);

        // Keep density richer close to the course, taller landmark towers farther out
        if (minCourseDist > 260 && rand() > 0.52) continue;

        const w = 16 + rand() * 14;
        const d = 16 + rand() * 14;

        if (this.overlapsClearance(cx, cz, w * 0.5 + 4.5, d * 0.5 + 4.5, clearanceZones)) {
          continue;
        }

        // Height distribution: mid-rise office blocks flanking rooftops, soaring glass skyscrapers on skyline
        let height: number;
        const isSkyline = minCourseDist > 125;
        if (isSkyline) {
          height = 75 + rand() * 115;
        } else {
          height = 36 + rand() * 44;
        }

        const baseY = -10;
        const topY = baseY + height;
        const t: Transform = { x: cx, y: baseY + height * 0.5, z: cz, sx: w, sy: height, sz: d };

        const styleRoll = rand();
        if (isSkyline && styleRoll < 0.52) {
          glassTowers.push(t);
        } else if (styleRoll < 0.48) {
          whiteTowers.push(t);
        } else if (styleRoll < 0.74) {
          grayTowers.push(t);
        } else if (styleRoll < 0.88) {
          glassTowers.push(t);
        } else {
          orangeTowers.push(t);
        }

        // Bright white concrete roof cap on every non-spire building
        roofCaps.push({ x: cx, y: topY + 0.35, z: cz, sx: w + 0.3, sy: 0.7, sz: d + 0.3 });

        // Rooftop mechanical penthouse / elevator core
        if (rand() < 0.72) {
          const pw = w * (0.28 + rand() * 0.25);
          const pd = d * (0.28 + rand() * 0.25);
          const ph = 2.8 + rand() * 4.5;
          penthouses.push({
            x: cx + (rand() - 0.5) * (w - pw) * 0.5,
            y: topY + 0.7 + ph * 0.5,
            z: cz + (rand() - 0.5) * (d - pd) * 0.5,
            sx: pw,
            sy: ph,
            sz: pd,
          });
        }

        // Occasional Mirror's Edge cobalt-blue rooftop billboard housing (like ref-1-zipline.png!)
        if (!isSkyline && rand() < 0.14) {
          cobaltAccents.push({
            x: cx,
            y: topY + 2.4,
            z: cz + (rand() > 0.5 ? d * 0.25 : -d * 0.25),
            sx: w * 0.58,
            sy: 3.4,
            sz: 2.2,
          });
        }

        // Occasional fluttering orange flags on nearby rooftops (directly inspired by ref-1 & ref-2!)
        if (!isSkyline && topY > 24 && topY < 56 && this.flags.length < 22 && rand() < 0.24) {
          this.addRooftopFlag(cx + (rand() - 0.5) * w * 0.5, topY + 0.7, cz + (rand() - 0.5) * d * 0.5, materials, rand() * Math.PI * 2);
        }
      }
    }

    // Add a few iconic distant skyline landmarks framing the horizon beyond the finish & start
    const landmarks: Array<{ x: number; z: number; w: number; h: number; d: number; glass: boolean }> = [
      { x: 198, z: -645, w: 34, h: 170, d: 34, glass: true },
      { x: 136, z: -600, w: 28, h: 148, d: 26, glass: false },
      { x: 262, z: -595, w: 30, h: 162, d: 28, glass: true },
      { x: -72, z: -260, w: 32, h: 155, d: 30, glass: true },
      { x: 298, z: -245, w: 34, h: 168, d: 30, glass: true },
      { x: 65, z: -320, w: 28, h: 140, d: 28, glass: true },
    ];
    for (const lm of landmarks) {
      const t: Transform = { x: lm.x, y: -10 + lm.h * 0.5, z: lm.z, sx: lm.w, sy: lm.h, sz: lm.d };
      if (lm.glass) glassTowers.push(t);
      else whiteTowers.push(t);
      roofCaps.push({ x: lm.x, y: -10 + lm.h + 0.4, z: lm.z, sx: lm.w + 0.4, sy: 0.8, sz: lm.d + 0.4 });
    }

    // Build shared unit cube geometry for all instanced towers
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.disposables.push(boxGeo);

    const buildInstanced = (
      transforms: Transform[],
      mat: THREE.Material,
      castShadow = false,
      receiveShadow = false
    ): void => {
      if (transforms.length === 0) return;
      const inst = new THREE.InstancedMesh(boxGeo, mat, transforms.length);
      inst.castShadow = castShadow;
      inst.receiveShadow = receiveShadow;
      const dummy = new THREE.Object3D();
      for (let i = 0; i < transforms.length; i++) {
        const tr = transforms[i];
        dummy.position.set(tr.x, tr.y, tr.z);
        dummy.scale.set(tr.sx, tr.sy, tr.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.group.add(inst);
    };

    buildInstanced(whiteTowers, materials.facadeWhiteBanded, false, true);
    buildInstanced(grayTowers, materials.facadeGrayBanded, false, true);
    buildInstanced(glassTowers, materials.facadeGlassTower, false, false);
    buildInstanced(orangeTowers, materials.facadeOrangeAccent, false, true);
    buildInstanced(roofCaps, materials.rooftopConcreteWall, false, true);
    buildInstanced(penthouses, materials.hvacMetal, false, true);
    buildInstanced(cobaltAccents, materials.accentCobalt, false, false);

    // Distant iconic red lattice cranes on the skyline (as seen in both reference images!)
    this.addDistantCrane(-52, 42, -135, 58, 0.4, materials.runnerRed);
    this.addDistantCrane(252, 46, -345, 64, -0.8, materials.runnerRed);
    this.addDistantCrane(146, 44, -440, 56, 1.1, materials.runnerRed);
  }

  private addRooftopFlag(
    x: number,
    y: number,
    z: number,
    materials: WorldMaterialLibrary,
    phase: number
  ): void {
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6);
    const pole = new THREE.Mesh(poleGeo, materials.darkSteel);
    pole.position.set(x, y + 2.1, z);
    this.group.add(pole);

    const flagGeo = new THREE.PlaneGeometry(2.1, 1.15, 4, 1);
    flagGeo.translate(1.05, 0, 0);
    const flag = new THREE.Mesh(flagGeo, materials.accentOrange);
    flag.position.set(x, y + 3.55, z);
    this.group.add(flag);

    this.flags.push({ mesh: flag, phase, baseRotY: 0.4 });
    this.disposables.push(poleGeo, flagGeo);
  }

  private addDistantCrane(
    x: number,
    baseY: number,
    z: number,
    mastHeight: number,
    rotY: number,
    mat: THREE.Material
  ): void {
    const crane = new THREE.Group();
    crane.position.set(x, baseY, z);
    crane.rotation.y = rotY;

    const mastGeo = new THREE.BoxGeometry(2.2, mastHeight, 2.2);
    const mast = new THREE.Mesh(mastGeo, mat);
    mast.position.y = mastHeight * 0.5;
    crane.add(mast);

    const boomGeo = new THREE.BoxGeometry(38, 1.8, 1.8);
    const boom = new THREE.Mesh(boomGeo, mat);
    boom.position.set(11, mastHeight - 2, 0);
    crane.add(boom);

    const counterGeo = new THREE.BoxGeometry(8, 2.4, 2.4);
    const counter = new THREE.Mesh(counterGeo, mat);
    counter.position.set(-10, mastHeight - 2.2, 0);
    crane.add(counter);

    this.group.add(crane);
    this.disposables.push(mastGeo, boomGeo, counterGeo);
  }

  public update(elapsedTime: number): void {
    for (let i = 0; i < this.flags.length; i++) {
      const f = this.flags[i];
      f.mesh.rotation.y = f.baseRotY + Math.sin(elapsedTime * 3.4 + f.phase) * 0.28;
      f.mesh.rotation.z = Math.sin(elapsedTime * 5.2 + f.phase * 1.7) * 0.08;
    }
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables.length = 0;
  }
}
