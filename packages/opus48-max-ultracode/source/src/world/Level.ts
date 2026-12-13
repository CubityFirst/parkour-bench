import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Materials } from './Materials';
import { CollisionWorld } from './CollisionWorld';
import { LEVEL } from './levelData';
import type { Checkpoint, LevelBox } from './levelTypes';
import { PHYS } from '../core/constants';

export interface AABB {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

/**
 * Builds the playable course: visible geometry (merged by material), decorative
 * props, and the solid collider set. Exposes spawn, checkpoints, the finish
 * trigger volume and the kill plane for the gameplay systems.
 */
export class Level {
  readonly group = new THREE.Group();
  readonly world = new CollisionWorld();
  readonly spawn = LEVEL.spawn;
  readonly checkpoints: Checkpoint[] = LEVEL.checkpoints;
  readonly killPlaneY = LEVEL.killPlaneY;
  readonly finish: AABB;

  private readonly disposables: Array<{ dispose(): void }> = [];

  constructor(private readonly materials: Materials) {
    this.group.name = 'level';

    // Solid colliders (skips non-solid decor automatically).
    this.world.build(LEVEL.boxes, PHYS.wallRunMinHeight);

    this.finish = {
      min: new THREE.Vector3(
        LEVEL.finish.x - LEVEL.finish.w / 2,
        LEVEL.finish.y - LEVEL.finish.h / 2,
        LEVEL.finish.z - LEVEL.finish.d / 2,
      ),
      max: new THREE.Vector3(
        LEVEL.finish.x + LEVEL.finish.w / 2,
        LEVEL.finish.y + LEVEL.finish.h / 2,
        LEVEL.finish.z + LEVEL.finish.d / 2,
      ),
    };

    this.buildMeshes();
    this.buildProps();
  }

  /** Merge every structural/decor box into one mesh per colour. */
  private buildMeshes(): void {
    const buckets = new Map<string, THREE.BufferGeometry[]>();
    const push = (color: string, geo: THREE.BufferGeometry) => {
      let arr = buckets.get(color);
      if (!arr) buckets.set(color, (arr = []));
      arr.push(geo);
    };

    for (const b of LEVEL.boxes) {
      // Finish gate and flags get bespoke props.
      if (b.role === 'finish' || b.role === 'flag') continue;
      const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
      geo.translate(b.x, b.y, b.z);
      push(b.color, geo);
    }

    // A red scaffold cluster + pipes (REF-2) on the staging roof, decor only.
    for (const g of makeScaffold(6.2, 20, 40)) push('red', g);
    for (const g of makeScaffold(-6.4, 20, 228)) push('red', g);

    for (const [color, geos] of buckets) {
      if (geos.length === 0) continue;
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.materials.byColorName(color));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.disposables.push(merged);
    }
  }

  /** Bespoke props: finish gate, flags, grate mats. */
  private buildProps(): void {
    // Finish gate frame (open middle so the player runs through it).
    const gate = LEVEL.boxes.find((b) => b.role === 'finish');
    if (gate) this.group.add(this.makeFinishGate(gate));

    // Flags on poles.
    const flagEdges: Array<[number, number, number, number]> = [];
    for (const b of LEVEL.boxes) {
      if (b.role === 'flag') flagEdges.push([b.x, b.y - b.h / 2, b.z, 0]);
    }
    // A few extra flags along rooftop edges for ambience (REF-2).
    flagEdges.push([7.6, 20, 18, -0.5], [-7.6, 20, 100, 0.4], [6.5, 20, 196, 0.2]);
    for (const [x, y, z, yaw] of flagEdges) this.group.add(this.makeFlag(x, y, z, yaw));

    // Black rubber grate mats on wide roofs (REF-2 foreground element).
    this.group.add(this.makeGrate(2.5, 20.01, 8, 2.4, 3.2));
    this.group.add(this.makeGrate(-3, 20.01, 110, 3, 3));
    this.group.add(this.makeGrate(0, 20.01, 250, 3.4, 3));
  }

  private makeFinishGate(b: LevelBox): THREE.Group {
    const g = new THREE.Group();
    const mat = this.materials.redRunner;
    const half = b.w / 2;
    const postGeoL = new THREE.BoxGeometry(0.6, b.h, 0.6);
    postGeoL.translate(b.x - half + 0.3, b.y, b.z);
    const postGeoR = new THREE.BoxGeometry(0.6, b.h, 0.6);
    postGeoR.translate(b.x + half - 0.3, b.y, b.z);
    const lintel = new THREE.BoxGeometry(b.w, 0.8, 0.6);
    lintel.translate(b.x, b.y + b.h / 2 - 0.4, b.z);
    const frame = mergeGeometries([postGeoL, postGeoR, lintel], false)!;
    postGeoL.dispose();
    postGeoR.dispose();
    lintel.dispose();
    const frameMesh = new THREE.Mesh(frame, mat);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    g.add(frameMesh);
    this.disposables.push(frame);

    // Translucent "FINISH" banner across the top.
    const bannerGeo = new THREE.PlaneGeometry(b.w - 1.4, 1.4);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: '#DE1E1E',
      emissive: new THREE.Color('#E01E1E'),
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      roughness: 0.6,
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(b.x, b.y + b.h / 2 - 1.5, b.z);
    g.add(banner);
    this.disposables.push(bannerGeo, bannerMat);
    return g;
  }

  private makeFlag(x: number, y: number, z: number, yaw: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6);
    poleGeo.translate(0, 1.2, 0);
    const pole = new THREE.Mesh(poleGeo, this.materials.scaffold);
    pole.castShadow = true;
    g.add(pole);
    const clothGeo = new THREE.PlaneGeometry(0.9, 0.5);
    clothGeo.translate(0.45, 0, 0);
    const cloth = new THREE.Mesh(clothGeo, this.materials.accentOrange);
    cloth.position.set(0, 2.05, 0);
    cloth.castShadow = true;
    g.add(cloth);
    this.disposables.push(poleGeo, clothGeo);
    return g;
  }

  private makeGrate(x: number, y: number, z: number, w: number, d: number): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.materials.blackGrate);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    this.disposables.push(geo);
    return mesh;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.clear();
  }
}

/** Returns geometries for a simple 4-leg red scaffold with cross braces (REF-2). */
function makeScaffold(x: number, baseY: number, z: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const h = 3.2;
  const legR = 0.07;
  const legOffsets: Array<[number, number]> = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ];
  for (const [dx, dz] of legOffsets) {
    const leg = new THREE.CylinderGeometry(legR, legR, h, 6);
    leg.translate(x + dx, baseY + h / 2, z + dz);
    out.push(leg);
  }
  // cross braces at two heights
  for (const hy of [1.0, 2.4]) {
    const bx = new THREE.BoxGeometry(1.0, 0.08, 0.08);
    bx.translate(x, baseY + hy, z - 0.5);
    const bx2 = new THREE.BoxGeometry(1.0, 0.08, 0.08);
    bx2.translate(x, baseY + hy, z + 0.5);
    const bz = new THREE.BoxGeometry(0.08, 0.08, 1.0);
    bz.translate(x - 0.5, baseY + hy, z);
    const bz2 = new THREE.BoxGeometry(0.08, 0.08, 1.0);
    bz2.translate(x + 0.5, baseY + hy, z);
    out.push(bx, bx2, bz, bz2);
  }
  return out;
}
