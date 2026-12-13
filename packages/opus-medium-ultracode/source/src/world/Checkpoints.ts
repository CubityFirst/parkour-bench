/**
 * Ordered checkpoints and the finish line. Checkpoints only activate forward (a higher
 * index than the current one) so walking back never moves your respawn point backwards.
 */
import * as THREE from 'three';
import type { AABB } from './CollisionWorld';
import type { Materials } from './Materials';

export interface CheckpointDef {
  name: string;
  /** Section index (1-based) the checkpoint starts. */
  section: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  trigger: AABB;
}

interface Marker {
  group: THREE.Group;
  beam: THREE.Mesh;
  flag: THREE.Mesh;
}

export class Checkpoints {
  current = 0;
  private markers: Marker[] = [];
  private time = 0;
  private finishBeam: THREE.Mesh | null = null;
  private geos: THREE.BufferGeometry[] = [];
  private activeFlagMat: THREE.MeshStandardMaterial;

  constructor(
    readonly defs: CheckpointDef[],
    readonly finish: AABB,
    scene: THREE.Scene,
    private readonly mats: Materials,
  ) {
    this.activeFlagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.25 });
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8);
    poleGeo.translate(0, 1.6, 0);
    const flagGeo = new THREE.BoxGeometry(0.04, 0.55, 0.9);
    flagGeo.translate(0, 0, 0.45);
    const beamGeo = new THREE.CylinderGeometry(0.9, 0.9, 40, 20, 1, true);
    beamGeo.translate(0, 20, 0);
    const baseGeo = new THREE.CylinderGeometry(0.5, 0.6, 0.12, 16);
    baseGeo.translate(0, 0.06, 0);
    this.geos.push(poleGeo, flagGeo, beamGeo, baseGeo);

    // Index 0 is the spawn point: no marker.
    for (let i = 1; i < defs.length; i++) {
      const d = defs[i];
      const g = new THREE.Group();
      // Marker stands at the side of the trigger so it never blocks the route.
      const side = d.trigger.maxX - 0.8;
      g.position.set(side, d.y, d.z);
      const pole = new THREE.Mesh(poleGeo, mats.metal);
      pole.castShadow = true;
      const flag = new THREE.Mesh(flagGeo, mats.red);
      flag.position.set(0, 2.85, 0);
      flag.rotation.y = Math.PI / 2;
      flag.castShadow = true;
      const base = new THREE.Mesh(baseGeo, mats.dark);
      const beam = new THREE.Mesh(beamGeo, mats.beam.clone());
      beam.renderOrder = 2;
      g.add(pole, flag, base, beam);
      scene.add(g);
      this.markers.push({ group: g, beam, flag });
    }

    // Finish beam (tall glowing column above the finish arch).
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 160, 24, 1, true), mats.beam.clone());
    (fb.material as THREE.MeshBasicMaterial).opacity = 0.14;
    fb.position.set((finish.minX + finish.maxX) / 2, finish.minY + 80, (finish.minZ + finish.maxZ) / 2);
    fb.renderOrder = 2;
    this.geos.push(fb.geometry);
    scene.add(fb);
    this.finishBeam = fb;
  }

  reset(): void {
    this.current = 0;
    for (const m of this.markers) {
      m.beam.visible = true;
      m.flag.material = this.mats.red;
    }
  }

  /** Returns the index of a newly activated checkpoint, or -1. */
  check(x: number, y: number, z: number): number {
    for (let i = this.current + 1; i < this.defs.length; i++) {
      if (inside(this.defs[i].trigger, x, y, z)) {
        this.current = i;
        const m = this.markers[i - 1];
        m.beam.visible = false;
        m.flag.material = this.activeFlagMat;
        // Earlier skipped markers are also consumed.
        for (let j = 0; j < i - 1; j++) {
          this.markers[j].beam.visible = false;
          this.markers[j].flag.material = this.activeFlagMat;
        }
        return i;
      }
    }
    return -1;
  }

  isFinish(x: number, y: number, z: number): boolean {
    return inside(this.finish, x, y + 0.5, z);
  }

  get active(): CheckpointDef {
    return this.defs[this.current];
  }

  update(dt: number): void {
    this.time += dt;
    const pulse = 0.12 + Math.sin(this.time * 2.4) * 0.05;
    for (const m of this.markers) {
      if (m.beam.visible) (m.beam.material as THREE.MeshBasicMaterial).opacity = pulse;
      m.flag.rotation.x = Math.sin(this.time * 3 + m.group.position.z) * 0.08;
    }
    if (this.finishBeam) (this.finishBeam.material as THREE.MeshBasicMaterial).opacity = 0.1 + Math.sin(this.time * 2) * 0.04;
  }

  dispose(): void {
    for (const g of this.geos) g.dispose();
    this.activeFlagMat.dispose();
  }
}

function inside(b: AABB, x: number, y: number, z: number): boolean {
  return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY && z >= b.minZ && z <= b.maxZ;
}
