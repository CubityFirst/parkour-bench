import * as THREE from 'three';
import { MaterialLibrary } from './Materials';

export interface AnimatedFlag {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  phase: number;
}

export class CityGenerator {
  public readonly group = new THREE.Group();
  public readonly flags: AnimatedFlag[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(mats: MaterialLibrary) {
    this.buildGroundMistPlane();
    this.buildSkyline(mats);
    this.buildHeroSkyscrapers(mats);
    this.buildCranesAndBillboards(mats);
    this.buildFlutteringFlags(mats);
  }

  private buildGroundMistPlane(): void {
    const geo = new THREE.PlaneGeometry(1800, 2200);
    geo.rotateX(-Math.PI * 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: '#c4d8e8' });
    const ground = new THREE.Mesh(geo, mat);
    ground.position.set(0, -18, -360);
    this.group.add(ground);
    this.geometries.push(geo);
  }

  private seededRandom(seedStart: number): () => number {
    let seed = seedStart;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  private buildSkyline(mats: MaterialLibrary): void {
    const rand = this.seededRandom(2026);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.geometries.push(unitBox);

    const officeTransforms: THREE.Matrix4[] = [];
    const officeOrangeTransforms: THREE.Matrix4[] = [];
    const glassTransforms: THREE.Matrix4[] = [];
    const hvacTransforms: THREE.Matrix4[] = [];
    const trimTransforms: THREE.Matrix4[] = [];

    const dummy = new THREE.Object3D();

    // Layer 1: Dense mid-rise white/grey office buildings flanking both sides of the course
    // (gives the exact Mirror's Edge rooftop-sea look from ref-1-zipline.png & ref-2-rooftop.png)
    for (let z = 75; z >= -860; z -= 26) {
      for (const side of [-1, 1]) {
        // Near-corridor lower rooftops
        const nearX = side * (22 + rand() * 14);
        const nearW = 16 + rand() * 14;
        const nearD = 16 + rand() * 15;
        // Keep below playable level slightly so sightlines stay wide open and dramatic
        const nearTop = 18 + rand() * 18;
        const nearH = nearTop + 18;

        dummy.position.set(nearX, nearTop - nearH * 0.5, z + (rand() - 0.5) * 10);
        dummy.scale.set(nearW, nearH, nearD);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        if (rand() < 0.34) {
          officeOrangeTransforms.push(dummy.matrix.clone());
        } else {
          officeTransforms.push(dummy.matrix.clone());
        }

        // Rooftop parapet trim cap
        dummy.position.set(nearX, nearTop + 0.35, dummy.position.z);
        dummy.scale.set(nearW + 0.5, 0.7, nearD + 0.5);
        dummy.updateMatrix();
        trimTransforms.push(dummy.matrix.clone());

        // Small rooftop penthouse / HVAC cluster
        const boxes = 1 + Math.floor(rand() * 3);
        for (let b = 0; b < boxes; b++) {
          const bw = 2 + rand() * 4.5;
          const bh = 1.4 + rand() * 2.8;
          const bd = 2 + rand() * 4.5;
          dummy.position.set(
            nearX + (rand() - 0.5) * (nearW - bw - 2),
            nearTop + bh * 0.5,
            dummy.position.z + (rand() - 0.5) * (nearD - bd - 2),
          );
          dummy.scale.set(bw, bh, bd);
          dummy.updateMatrix();
          hvacTransforms.push(dummy.matrix.clone());
        }

        // Mid-distance skyscrapers behind the office blocks
        if (rand() > 0.15) {
          const midX = side * (56 + rand() * 58);
          const midW = 18 + rand() * 22;
          const midD = 18 + rand() * 22;
          const midTop = 44 + rand() * 75;
          const midH = midTop + 18;
          const midZ = z + (rand() - 0.5) * 18;
          dummy.position.set(midX, midTop - midH * 0.5, midZ);
          dummy.scale.set(midW, midH, midD);
          dummy.updateMatrix();
          if (rand() < 0.62) {
            glassTransforms.push(dummy.matrix.clone());
          } else {
            officeTransforms.push(dummy.matrix.clone());
          }
        }
      }
    }

    // Layer 2: Far atmospheric skyline encircling the city (especially ahead of finish line!)
    for (let i = 0; i < 120; i++) {
      let x = (rand() - 0.5) * 620;
      let z = -340 + (rand() - 0.5) * 1180;
      // Keep central playable corridor completely clear
      if (Math.abs(x) < 42 && z > -790 && z < 80) {
        x = x >= 0 ? 48 + rand() * 220 : -(48 + rand() * 220);
      }
      // Also frame a dramatic backdrop behind the finish line
      if (i < 22) {
        x = (rand() - 0.5) * 280;
        z = -820 - rand() * 190;
      }
      const w = 22 + rand() * 34;
      const d = 22 + rand() * 34;
      const top = 55 + rand() * 135;
      const h = top + 18;
      dummy.position.set(x, top - h * 0.5, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      if (rand() < 0.68) {
        glassTransforms.push(dummy.matrix.clone());
      } else if (rand() < 0.5) {
        officeTransforms.push(dummy.matrix.clone());
      } else {
        officeOrangeTransforms.push(dummy.matrix.clone());
      }
    }

    const addInstanced = (matrices: THREE.Matrix4[], mat: THREE.Material) => {
      if (matrices.length === 0) return;
      const inst = new THREE.InstancedMesh(unitBox, mat, matrices.length);
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.receiveShadow = true;
      this.group.add(inst);
    };

    addInstanced(officeTransforms, mats.officeNeutral);
    addInstanced(officeOrangeTransforms, mats.officeOrangeBand);
    addInstanced(glassTransforms, mats.glassTower);
    addInstanced(hvacTransforms, mats.buildingConcrete);
    addInstanced(trimTransforms, mats.rooftopWhite);
  }

  private buildHeroSkyscrapers(mats: MaterialLibrary): void {
    // Sleek angled/stepped glass landmarks framing key sightlines (especially ziplines & finish)
    const landmarks: Array<{ x: number; z: number; w: number; h: number; d: number; glass: boolean; accent?: boolean }> = [
      { x: -34, z: -218, w: 22, h: 112, d: 24, glass: true },
      { x: 38, z: -242, w: 24, h: 128, d: 26, glass: true },
      { x: -42, z: -415, w: 26, h: 120, d: 24, glass: false, accent: true },
      { x: 40, z: -505, w: 24, h: 132, d: 26, glass: true },
      { x: -32, z: -618, w: 22, h: 138, d: 26, glass: true },
      { x: 33, z: -632, w: 22, h: 146, d: 24, glass: true },
      { x: -58, z: -765, w: 30, h: 170, d: 30, glass: true },
      { x: 56, z: -780, w: 32, h: 185, d: 32, glass: true },
      { x: 0, z: -835, w: 40, h: 205, d: 28, glass: true },
    ];

    const spireGeo = new THREE.CylinderGeometry(0.18, 0.55, 22, 6);
    this.geometries.push(spireGeo);

    for (const lm of landmarks) {
      const geo = new THREE.BoxGeometry(lm.w, lm.h, lm.d);
      this.geometries.push(geo);
      const mesh = new THREE.Mesh(
        geo,
        lm.glass ? mats.glassTower : lm.accent ? mats.officeOrangeBand : mats.officeNeutral,
      );
      mesh.position.set(lm.x, lm.h * 0.5 - 18, lm.z);
      this.group.add(mesh);

      // Clean white crown cap
      const capGeo = new THREE.BoxGeometry(lm.w + 1.2, 2.2, lm.d + 1.2);
      this.geometries.push(capGeo);
      const cap = new THREE.Mesh(capGeo, mats.rooftopWhite);
      cap.position.set(lm.x, lm.h - 17, lm.z);
      this.group.add(cap);

      // Subtle red beacon spire on tall glass towers
      if (lm.h >= 135) {
        const spire = new THREE.Mesh(spireGeo, mats.runnerRed);
        spire.position.set(lm.x, lm.h - 6, lm.z);
        this.group.add(spire);
      }
    }
  }

  private buildCranesAndBillboards(mats: MaterialLibrary): void {
    // Minimalist red tower cranes echoing ref-1-zipline.png and ref-2-rooftop.png
    const craneCoords: Array<[number, number, number]> = [
      [-50, 74, -145],
      [54, 86, -330],
      [-56, 82, -555],
      [52, 92, -685],
    ];
    const mastGeo = new THREE.BoxGeometry(2.0, 68, 2.0);
    const jibGeo = new THREE.BoxGeometry(36, 1.8, 1.8);
    this.geometries.push(mastGeo, jibGeo);

    for (const [cx, cy, cz] of craneCoords) {
      const mast = new THREE.Mesh(mastGeo, mats.runnerRed);
      mast.position.set(cx, cy - 34, cz);
      this.group.add(mast);

      const jib = new THREE.Mesh(jibGeo, mats.runnerRed);
      jib.position.set(cx + (cx < 0 ? 10 : -10), cy, cz);
      jib.rotation.y = cx < 0 ? 0.35 : -0.45;
      this.group.add(jib);
    }

    // Bright minimalist rooftop billboards on flanking buildings
    const boardGeo = new THREE.PlaneGeometry(18, 9);
    const frameGeo = new THREE.BoxGeometry(18.6, 9.6, 0.5);
    this.geometries.push(boardGeo, frameGeo);

    const boards: Array<{ x: number; y: number; z: number; ry: number; variant: 'orange' | 'blue' }> = [
      { x: 24, y: 41, z: -85, ry: -Math.PI * 0.45, variant: 'orange' },
      { x: -24, y: 42, z: -175, ry: Math.PI * 0.42, variant: 'blue' },
      { x: 25, y: 39, z: -262, ry: -Math.PI * 0.36, variant: 'orange' },
      { x: -23, y: 38, z: -348, ry: Math.PI * 0.48, variant: 'orange' },
      { x: 26, y: 40, z: -480, ry: -Math.PI * 0.4, variant: 'blue' },
      { x: -24, y: 39, z: -640, ry: Math.PI * 0.42, variant: 'orange' },
    ];

    for (const b of boards) {
      const g = new THREE.Group();
      g.position.set(b.x, b.y, b.z);
      g.rotation.y = b.ry;
      const frame = new THREE.Mesh(frameGeo, mats.metalDark);
      frame.position.z = -0.3;
      g.add(frame);
      const face = new THREE.Mesh(boardGeo, b.variant === 'orange' ? mats.billboardOrange : mats.billboardBlue);
      g.add(face);
      this.group.add(g);
    }
  }

  private buildFlutteringFlags(mats: MaterialLibrary): void {
    // Orange/red fluttering wind flags on nearby rooftops (signature detail from ref-1 & ref-2!)
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.4, 6);
    this.geometries.push(poleGeo);

    const flagSpecs: Array<[number, number, number, boolean]> = [
      [-10.5, 40, -28, true],
      [10.5, 40, -28, false],
      [12.5, 40.5, -104, true],
      [-12.5, 41.2, -148, true],
      [11.5, 41.2, -198, true],
      [-11.5, 41.2, -198, false],
      [20, 34, -225, true],
      [-21, 33, -238, true],
      [-11.0, 36.0, -252, true],
      [11.0, 36.0, -252, false],
      [10.5, 35.0, -342, true],
      [-11.5, 34.5, -460, true],
      [11.5, 36.5, -588, true],
      [-11.5, 36.5, -588, false],
      [-11.5, 30.0, -708, false],
      [11.5, 30.0, -708, false],
      [-11.5, 30.0, -722, true],
      [11.5, 30.0, -722, true],
    ];

    for (let i = 0; i < flagSpecs.length; i++) {
      const [fx, fy, fz, orange] = flagSpecs[i];
      const pole = new THREE.Mesh(poleGeo, mats.metalLight);
      pole.position.set(fx, fy + 2.2, fz);
      this.group.add(pole);

      const flagGeo = new THREE.PlaneGeometry(2.2, 1.15, 6, 2);
      flagGeo.translate(1.1, 0, 0); // pivot from pole edge
      this.geometries.push(flagGeo);
      const basePositions = new Float32Array((flagGeo.attributes.position as THREE.BufferAttribute).array);

      const flagMesh = new THREE.Mesh(flagGeo, orange ? mats.flagOrange : mats.flagRed);
      flagMesh.position.set(fx, fy + 3.7, fz);
      flagMesh.rotation.y = 0.35 + (i % 3) * 0.14;
      this.group.add(flagMesh);

      this.flags.push({
        mesh: flagMesh,
        basePositions,
        phase: i * 1.13,
      });
    }
  }

  public update(time: number): void {
    for (let i = 0; i < this.flags.length; i++) {
      const f = this.flags[i];
      const posAttr = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = f.basePositions;
      for (let v = 0; v < arr.length; v += 3) {
        const bx = base[v];
        const by = base[v + 1];
        const wave =
          Math.sin(time * 5.2 - bx * 2.4 + f.phase) * 0.18 +
          Math.sin(time * 8.4 - bx * 4.1 + by * 1.6 + f.phase) * 0.06;
        const influence = Math.min(1, bx / 1.8);
        arr[v + 2] = wave * influence;
      }
      posAttr.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
  }
}
