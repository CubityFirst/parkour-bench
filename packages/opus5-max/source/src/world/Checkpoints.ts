/**
 * Checkpoints and the finish line.
 *
 * Each checkpoint is a pair of red posts with a light bar between them; running
 * through the trigger arms it, brightens the bar and becomes the respawn point.
 */

import * as THREE from 'three';
import { CheckpointSpec, LevelData } from './Level';

const IDLE = new THREE.Color(0x8d2020);
const LIVE = new THREE.Color(0xff3030);

interface Gate {
  spec: CheckpointSpec;
  bar: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  reached: boolean;
  pulse: number;
}

export class CheckpointSystem {
  readonly group = new THREE.Group();
  private readonly gates: Gate[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  /** -1 = the level spawn, otherwise the index of the last gate reached. */
  current = -1;
  onReached: ((spec: CheckpointSpec) => void) | null = null;

  private readonly finishMat: THREE.MeshStandardMaterial;
  private readonly finishRing: THREE.Mesh;
  private time = 0;

  constructor(private readonly level: LevelData) {
    this.group.name = 'checkpoints';

    const postGeo = new THREE.BoxGeometry(0.26, 2.3, 0.26);
    const barGeo = new THREE.BoxGeometry(0.16, 0.5, 1);
    const baseGeo = new THREE.BoxGeometry(0.9, 0.08, 0.9);
    this.geometries.push(postGeo, barGeo, baseGeo);

    const postMat = new THREE.MeshStandardMaterial({ color: 0xcf1b1b, roughness: 0.45, metalness: 0.1 });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x3a4049, roughness: 0.7, metalness: 0.5 });
    this.materials.push(postMat, baseMat);

    for (const spec of level.checkpoints) {
      const g = new THREE.Group();
      // Gates straddle the route, so their posts sit either side of the
      // direction of travel — which the checkpoint's facing yaw tells us.
      const acrossZ = Math.abs(Math.sin(spec.yaw)) > 0.5;
      const half = 3.4;

      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(acrossZ ? 0 : s * half, 1.15, acrossZ ? s * half : 0);
        post.castShadow = true;
        g.add(post);
        const base = new THREE.Mesh(baseGeo, baseMat);
        base.position.set(post.position.x, 0.04, post.position.z);
        g.add(base);
      }

      const material = new THREE.MeshStandardMaterial({
        color: 0xff4040, emissive: IDLE.clone(), emissiveIntensity: 1.1,
        roughness: 0.4, metalness: 0,
      });
      this.materials.push(material);
      const bar = new THREE.Mesh(barGeo, material);
      bar.position.set(0, 2.18, 0);
      bar.scale.set(1, 1, half * 2);
      if (!acrossZ) bar.rotation.y = Math.PI / 2;
      g.add(bar);

      g.position.copy(spec.position);
      this.group.add(g);
      this.gates.push({ spec, bar, material, reached: false, pulse: 0 });
    }

    // Finish line glow ring.
    const ringGeo = new THREE.TorusGeometry(2.2, 0.09, 8, 32);
    this.geometries.push(ringGeo);
    this.finishMat = new THREE.MeshStandardMaterial({
      color: 0xff2626, emissive: 0xff1818, emissiveIntensity: 2.2, roughness: 0.3, metalness: 0,
    });
    this.materials.push(this.finishMat);
    this.finishRing = new THREE.Mesh(ringGeo, this.finishMat);
    this.finishRing.position.copy(level.finishAnchor);
    this.finishRing.rotation.y = Math.PI / 2;
    this.group.add(this.finishRing);
  }

  /** Returns true the first time the player crosses the finish volume. */
  update(dt: number, playerPos: THREE.Vector3, playerHeight: number): boolean {
    this.time += dt;

    for (let i = 0; i < this.gates.length; i++) {
      const gate = this.gates[i];
      if (!gate.reached && this.inside(gate.spec.trigger, playerPos, playerHeight)) {
        gate.reached = true;
        gate.pulse = 1;
        this.current = Math.max(this.current, i);
        this.onReached?.(gate.spec);
      }
      if (gate.pulse > 0) gate.pulse = Math.max(0, gate.pulse - dt * 1.6);
      const live = gate.reached;
      const glow = (live ? 2.0 : 0.9) + gate.pulse * 5 + (live ? Math.sin(this.time * 3 + i) * 0.22 : 0);
      gate.material.emissive.copy(live ? LIVE : IDLE);
      gate.material.emissiveIntensity = glow;
      gate.bar.scale.y = 1 + gate.pulse * 1.4;
    }

    this.finishRing.rotation.z = this.time * 0.6;
    this.finishMat.emissiveIntensity = 2.0 + Math.sin(this.time * 2.4) * 0.6;

    return this.inside(this.level.finish, playerPos, playerHeight);
  }

  private inside(box: THREE.Box3, p: THREE.Vector3, height: number): boolean {
    return (
      p.x >= box.min.x && p.x <= box.max.x &&
      p.z >= box.min.z && p.z <= box.max.z &&
      p.y + height >= box.min.y && p.y <= box.max.y
    );
  }

  /** Spawn point to respawn at (level start until a gate is armed). */
  get respawn(): { position: THREE.Vector3; yaw: number } {
    if (this.current < 0) return this.level.spawn;
    const spec = this.level.checkpoints[this.current];
    return { position: spec.position, yaw: spec.yaw };
  }

  get label(): string {
    return this.current < 0 ? 'WARM UP' : this.level.checkpoints[this.current].label;
  }

  get reachedCount(): number { return this.current + 1; }
  get total(): number { return this.level.checkpoints.length; }

  reset(): void {
    this.current = -1;
    for (const g of this.gates) { g.reached = false; g.pulse = 0; }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.group.clear();
  }
}
