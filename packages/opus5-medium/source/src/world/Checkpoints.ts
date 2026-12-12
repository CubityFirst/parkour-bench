import * as THREE from 'three';
import { MAT, UNIT_BOX, WorldBuilder } from './Materials';

export interface CheckpointDef {
  name: string;
  /** Centre of the trigger volume. */
  position: THREE.Vector3;
  /** Half-extents of the trigger volume. */
  size: THREE.Vector3;
  /** Where the player respawns, and which way they face (radians). */
  spawn: THREE.Vector3;
  yaw: number;
  section: number;
  finish?: boolean;
}

export interface CheckpointEvent {
  index: number;
  def: CheckpointDef;
  finish: boolean;
}

/**
 * Ordered checkpoints along the route. Passing one arms the respawn point; the last
 * one is the finish line. Triggers can only be taken in order, so shortcuts cannot
 * skip the finish condition.
 */
export class CheckpointSystem {
  readonly defs: CheckpointDef[] = [];
  reached = 0;
  private markers: THREE.Object3D[] = [];
  private bands: THREE.Mesh[] = [];

  add(def: CheckpointDef): number {
    this.defs.push(def);
    return this.defs.length - 1;
  }

  get currentSpawn(): { position: THREE.Vector3; yaw: number } {
    const def = this.defs[Math.max(0, this.reached - 1)];
    return { position: def.spawn.clone(), yaw: def.yaw };
  }

  reset() { this.reached = 1; }

  /** Checks the player's AABB against the next unreached trigger. */
  update(pos: THREE.Vector3, radius: number, height: number): CheckpointEvent | null {
    if (this.reached >= this.defs.length) return null;
    const def = this.defs[this.reached];
    const p = def.position, s = def.size;
    if (
      pos.x + radius > p.x - s.x && pos.x - radius < p.x + s.x &&
      pos.z + radius > p.z - s.z && pos.z - radius < p.z + s.z &&
      pos.y + height > p.y - s.y && pos.y < p.y + s.y
    ) {
      this.reached++;
      const marker = this.markers[this.reached - 1];
      if (marker) marker.userData.active = true;
      return { index: this.reached - 1, def, finish: !!def.finish };
    }
    return null;
  }

  /** Builds the physical gate the player runs through. */
  buildMarker(b: WorldBuilder, def: CheckpointDef, index: number) {
    const g = new THREE.Group();
    const span = THREE.MathUtils.clamp(def.size.z * 2, 4.6, 10);
    const h = def.finish ? 4.6 : 3.6;
    const postT = def.finish ? 0.42 : 0.26;

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(UNIT_BOX, def.finish ? MAT.red : MAT.white);
      post.position.set(side * span / 2, h / 2, 0);
      post.scale.set(postT, h, postT);
      post.castShadow = true;
      g.add(post);
    }
    const beam = new THREE.Mesh(UNIT_BOX, def.finish ? MAT.red : MAT.white);
    beam.position.set(0, h, 0);
    beam.scale.set(span + postT, postT, postT);
    beam.castShadow = true;
    g.add(beam);

    // Glowing band that lights up on activation.
    const bandMat = new THREE.MeshStandardMaterial({
      color: def.finish ? '#e2231a' : '#d6dde2',
      emissive: new THREE.Color(def.finish ? '#e2231a' : '#9fb0bb'),
      emissiveIntensity: def.finish ? 1.1 : 0.35,
      roughness: 0.4,
    });
    const band = new THREE.Mesh(UNIT_BOX, bandMat);
    band.position.set(0, h - 0.55, 0);
    band.scale.set(span, 0.3, postT * 0.6);
    g.add(band);
    this.bands.push(band);

    // Painted strip on the floor under the gate.
    const strip = new THREE.Mesh(UNIT_BOX, def.finish ? MAT.red : MAT.redDark);
    strip.position.set(0, 0.03, 0);
    strip.scale.set(span, 0.06, def.finish ? 1.6 : 0.5);
    strip.receiveShadow = true;
    g.add(strip);

    if (def.finish) {
      for (let i = 0; i < 6; i++) {
        const chev = new THREE.Mesh(UNIT_BOX, MAT.red);
        chev.position.set(-span / 2 + 0.7 + i * (span / 6), h - 1.5, 0);
        chev.scale.set(0.5, 0.5, 0.2);
        chev.rotation.z = Math.PI / 4;
        g.add(chev);
      }
    }

    g.position.set(def.position.x, def.position.y - def.size.y, def.position.z);
    g.rotation.y = def.yaw;
    g.userData.active = index === 0;
    b.group.add(g);
    this.markers[index] = g;
  }

  animate(time: number) {
    for (let i = 0; i < this.bands.length; i++) {
      const band = this.bands[i];
      const mat = band.material as THREE.MeshStandardMaterial;
      const def = this.defs[i];
      const active = i < this.reached;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3 + i);
      if (def.finish) {
        mat.emissiveIntensity = 0.9 + pulse * 0.8;
      } else if (active) {
        mat.color.set('#e2231a');
        mat.emissive.set('#e2231a');
        mat.emissiveIntensity = 0.7 + pulse * 0.3;
      } else {
        mat.emissiveIntensity = 0.25 + pulse * 0.2;
      }
    }
  }
}
