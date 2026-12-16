/**
 * LevelMeshes - builds the renderable world from LevelData + CityData.
 *
 * All static props sharing a material are merged into a single geometry, and all
 * buildings are two InstancedMeshes, so the whole city renders in roughly two
 * dozen draw calls.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxGeometry, makeSignTexture, makeStreetTexture } from './Materials.ts';
import type { MaterialLibrary } from './Materials.ts';
import type { LevelData, MatKey, VisualBox, VisualCylinder } from './Level.ts';
import type { CityData } from './CityGenerator.ts';

interface Bucket {
  cast: THREE.BufferGeometry[];
  noCast: THREE.BufferGeometry[];
}

export class LevelMeshes {
  readonly group = new THREE.Group();
  private readonly materials: MaterialLibrary;
  private readonly buckets = new Map<MatKey, Bucket>();
  private readonly disposables: { dispose: () => void }[] = [];

  constructor(level: LevelData, city: CityData, materials: MaterialLibrary) {
    this.materials = materials;
    this.addBuildings(level, city);
    for (const b of level.boxes) this.addBox(b);
    for (const c of level.cylinders) this.addCylinder(c);
    for (const r of level.ramps) this.addRamp(r);
    for (const d of city.decorations) this.addBox(d);
    if (city.crane) for (const b of craneBoxes(city.crane)) this.addBox(b);
    this.addCheckpointMarks(level);
    this.addGround();
    this.addFinishSign(level);
    this.flush();
  }

  private bucket(mat: MatKey): Bucket {
    let b = this.buckets.get(mat);
    if (!b) {
      b = { cast: [], noCast: [] };
      this.buckets.set(mat, b);
    }
    return b;
  }

  private addBox(b: VisualBox): void {
    const g = boxGeometry(b.w, b.h, b.d);
    const m = new THREE.Matrix4();
    if (b.rotY) {
      m.makeRotationY(b.rotY);
      m.setPosition(b.x, b.y, b.z);
    } else {
      m.makeTranslation(b.x, b.y, b.z);
    }
    g.applyMatrix4(m);
    (b.cast === false ? this.bucket(b.mat).noCast : this.bucket(b.mat).cast).push(g);
  }

  private addCylinder(c: VisualCylinder): void {
    const g = new THREE.CylinderGeometry(c.r, c.r, c.h, 14, 1);
    if (c.axis === 'x') g.rotateZ(Math.PI / 2);
    else if (c.axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(c.x, c.y, c.z);
    this.bucket(c.mat).cast.push(g);
  }

  private addRamp(r: LevelData['ramps'][number]): void {
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const h = r.yHigh - r.yLow;
    const g = new THREE.BoxGeometry(w, h, d);
    const pos = g.attributes.position as THREE.BufferAttribute;
    // Collapse the top edge at the low end of the ramp to turn the box into a wedge.
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y <= 0) continue;
      const along = r.axis === 'x' ? pos.getX(i) : pos.getZ(i);
      const lowEnd = r.sign > 0 ? along < 0 : along > 0;
      if (lowEnd) pos.setY(i, -h / 2);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    g.translate((r.minX + r.maxX) / 2, (r.yLow + r.yHigh) / 2, (r.minZ + r.maxZ) / 2);
    this.bucket(r.mat).cast.push(g);
  }

  private addBuildings(level: LevelData, city: CityData): void {
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const concrete = [...city.concrete, ...level.buildings.filter((b) => b.type !== 'glass')];
    const glass = city.glass;
    const build = (specs: LevelData['buildings'], mat: THREE.Material, glassTint: boolean): void => {
      const mesh = new THREE.InstancedMesh(unit, mat, specs.length);
      const m = new THREE.Matrix4();
      const color = new THREE.Color();
      specs.forEach((b, i) => {
        const h = b.top - b.base;
        m.makeScale(b.w, h, b.d);
        m.setPosition(b.x, b.base + h / 2, b.z);
        mesh.setMatrixAt(i, m);
        if (glassTint) {
          const k = 0.8 + b.tint * 0.25;
          color.setRGB(k, k, k);
        } else if (b.tint < 0.2) {
          color.setRGB(1, 1, 1); // playable roofs: pure white
        } else if (b.tint < 0.6) {
          const k = 0.9 + b.tint * 0.15;
          color.setRGB(k, k, k * 1.01);
        } else if (b.tint < 0.85) {
          color.setRGB(0.86, 0.9, 0.95);
        } else {
          color.setRGB(0.96, 0.94, 0.9);
        }
        mesh.setColorAt(i, color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.disposables.push(mesh);
    };
    build(concrete, this.materials.facade, false);
    build(glass, this.materials.facadeGlass, true);
  }

  private addCheckpointMarks(level: LevelData): void {
    for (const cp of level.checkpoints) {
      const t = cp.trigger;
      const y = cp.spawn.y;
      const width = t.maxX - t.minX - 0.6;
      const cx = (t.minX + t.maxX) / 2;
      this.bucket('red').noCast.push(boxGeometry(width, 0.03, 0.16, 1).translate(cx, y + 0.015, t.minZ + 0.25));
      this.bucket('red').noCast.push(boxGeometry(width, 0.03, 0.16, 1).translate(cx, y + 0.015, t.maxZ - 0.25));
      // Small red marker posts at both ends of the line.
      for (const x of [t.minX + 0.4, t.maxX - 0.4]) {
        this.bucket('red').cast.push(boxGeometry(0.14, 1.6, 0.14, 1).translate(x, y + 0.8, (t.minZ + t.maxZ) / 2));
      }
    }
  }

  private addGround(): void {
    const tex = makeStreetTexture();
    tex.repeat.set(70, 70);
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xdfe4ea, roughness: 1 });
    const geo = new THREE.PlaneGeometry(3600, 3600);
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -95, -350);
    this.group.add(ground);
    this.disposables.push(geo, mat, tex);
  }

  private addFinishSign(level: LevelData): void {
    const tex = makeSignTexture('FINISH', '#e3262a', '#ffffff', 1024, 256);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0x3a0a0a, emissiveIntensity: 0.4 });
    const w = 10.4;
    const h = 1.3;
    const geo = new THREE.PlaneGeometry(w, h);
    const c = level.finishCenter;
    for (const dir of [1, -1]) {
      const sign = new THREE.Mesh(geo, mat);
      sign.position.set(c.x, c.y + 4.9, c.z + dir * 0.75);
      sign.rotation.y = dir > 0 ? 0 : Math.PI;
      this.group.add(sign);
    }
    this.disposables.push(geo, mat, tex);
  }

  private flush(): void {
    for (const [key, bucket] of this.buckets) {
      const mat = this.materials.get(key);
      for (const [list, cast] of [
        [bucket.cast, true],
        [bucket.noCast, false],
      ] as Array<[THREE.BufferGeometry[], boolean]>) {
        if (list.length === 0) continue;
        const merged = mergeGeometries(list, false);
        for (const g of list) g.dispose();
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = cast;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        this.group.add(mesh);
        this.disposables.push(merged);
      }
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.clear();
  }
}

/** Lattice construction crane built from axis-aligned boxes (visual only). */
function craneBoxes(c: NonNullable<CityData['crane']>): VisualBox[] {
  const out: VisualBox[] = [];
  const cos = Math.cos(c.rotY);
  const sin = Math.sin(c.rotY);
  const place = (lx: number, y: number, lz: number, w: number, h: number, d: number, mat: MatKey = 'red'): void => {
    out.push({ x: c.x + lx * cos - lz * sin, y, z: c.z + lx * sin + lz * cos, w, h, d, mat, rotY: c.rotY });
  };
  const half = 1.5;
  const legSize = 0.5;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    place(sx * half, c.height / 2, sz * half, legSize, c.height, legSize);
  }
  for (let y = 4; y < c.height; y += 6) {
    place(0, y, -half, half * 2, 0.35, 0.35);
    place(0, y, half, half * 2, 0.35, 0.35);
    place(-half, y, 0, 0.35, 0.35, half * 2);
    place(half, y, 0, 0.35, 0.35, half * 2);
  }
  // Operator cab
  place(0, c.height + 2, 0, 4.2, 3.6, 4.2, 'white');
  // Jib (toward local +x) and counter-jib
  const top = c.height + 4.2;
  place(c.jib / 2, top, -half, c.jib, 0.4, 0.4);
  place(c.jib / 2, top, half, c.jib, 0.4, 0.4);
  place(c.jib / 2, top + 2.6, 0, c.jib, 0.4, 0.4);
  for (let x = 4; x < c.jib; x += 5) {
    place(x, top + 1.3, 0, 0.3, 2.6, 0.3);
  }
  place(-7, top, -half, 14, 0.4, 0.4);
  place(-7, top, half, 14, 0.4, 0.4);
  place(-12, top + 1.5, 0, 3, 3, 4, 'concrete');
  // Hoist cable
  place(c.jib - 4, top - 14, 0, 0.12, 28, 0.12, 'darkMetal');
  return out;
}
