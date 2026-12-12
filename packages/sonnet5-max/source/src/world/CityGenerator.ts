import * as THREE from 'three';
import { Materials } from './Materials';

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Ring {
  count: number;
  innerRadius: number;
  outerRadius: number;
  minHeight: number;
  maxHeight: number;
  minFootprint: number;
  maxFootprint: number;
}

/**
 * Purely decorative background skyline: non-collidable InstancedMesh batches scattered
 * in rings around the playable route, far enough out that they never read as part of
 * the route. Shadows are skipped for these since they sit mostly in distance fog.
 */
export class CityGenerator {
  readonly group = new THREE.Group();

  constructor(private readonly materials: Materials) {}

  build(centerX: number, centerZ: number, baseY: number, seed = 1337): void {
    const rings: Ring[] = [
      { count: 46, innerRadius: 34, outerRadius: 85, minHeight: 20, maxHeight: 55, minFootprint: 8, maxFootprint: 16 },
      { count: 70, innerRadius: 85, outerRadius: 180, minHeight: 25, maxHeight: 90, minFootprint: 10, maxFootprint: 24 },
      { count: 60, innerRadius: 180, outerRadius: 320, minHeight: 30, maxHeight: 130, minFootprint: 14, maxFootprint: 30 },
    ];

    const rng = mulberry32(seed);
    const whiteCount = Math.ceil(rings.reduce((s, r) => s + r.count, 0) * 0.55);
    const glassCount = Math.ceil(rings.reduce((s, r) => s + r.count, 0) * 0.3);
    const grayCount = Math.ceil(rings.reduce((s, r) => s + r.count, 0) * 0.15);

    const whiteMesh = new THREE.InstancedMesh(this.materials.unitBox, this.materials.buildingBody, whiteCount);
    const glassMesh = new THREE.InstancedMesh(this.materials.unitBox, this.materials.glass, glassCount);
    const grayMesh = new THREE.InstancedMesh(this.materials.unitBox, this.materials.glassDark, grayCount);
    for (const mesh of [whiteMesh, glassMesh, grayMesh]) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }

    let wi = 0;
    let gi = 0;
    let ri = 0;
    const dummy = new THREE.Object3D();

    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const angle = rng() * Math.PI * 2;
        const radius = ring.innerRadius + rng() * (ring.outerRadius - ring.innerRadius);
        const x = centerX + Math.cos(angle) * radius;
        const z = centerZ + Math.sin(angle) * radius;
        const height = ring.minHeight + rng() * (ring.maxHeight - ring.minHeight);
        const footprint = ring.minFootprint + rng() * (ring.maxFootprint - ring.minFootprint);
        const depth = ring.minFootprint + rng() * (ring.maxFootprint - ring.minFootprint);

        dummy.position.set(x, baseY + height / 2, z);
        dummy.rotation.set(0, rng() * Math.PI, 0);
        dummy.scale.set(footprint, height, depth);
        dummy.updateMatrix();

        const roll = rng();
        if (roll < 0.55) {
          whiteMesh.setMatrixAt(wi++, dummy.matrix);
        } else if (roll < 0.85) {
          glassMesh.setMatrixAt(gi++, dummy.matrix);
        } else {
          grayMesh.setMatrixAt(ri++, dummy.matrix);
        }
      }
    }

    whiteMesh.count = wi;
    glassMesh.count = gi;
    grayMesh.count = ri;
    whiteMesh.instanceMatrix.needsUpdate = true;
    glassMesh.instanceMatrix.needsUpdate = true;
    grayMesh.instanceMatrix.needsUpdate = true;

    this.group.add(whiteMesh, glassMesh, grayMesh);
  }
}
