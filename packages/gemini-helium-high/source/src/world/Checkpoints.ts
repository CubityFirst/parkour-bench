import * as THREE from 'three';
import { CheckpointDef, CollisionWorld } from './CollisionWorld';
import { MaterialLibrary } from './Materials';

export interface CheckpointBeacon {
  def: CheckpointDef;
  group: THREE.Group;
  ring: THREE.Mesh;
  pillar: THREE.Mesh;
  activated: boolean;
}

export class CheckpointManager {
  public readonly beacons: CheckpointBeacon[] = [];
  public currentIndex = 0;

  private readonly startSpawn: THREE.Vector3;
  private readonly startYaw: number;
  private readonly mats: MaterialLibrary;

  constructor(
    scene: THREE.Scene,
    world: CollisionWorld,
    mats: MaterialLibrary,
    startSpawn: THREE.Vector3,
    startYaw = 0,
  ) {
    this.startSpawn = startSpawn.clone();
    this.startYaw = startYaw;
    this.mats = mats;

    const ringGeo = new THREE.TorusGeometry(1.15, 0.07, 10, 32);
    const pillarGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.6, 12);
    const capGeo = new THREE.BoxGeometry(0.38, 0.16, 0.38);

    for (const cp of world.checkpoints) {
      const group = new THREE.Group();
      group.position.copy(cp.position);

      const ring = new THREE.Mesh(ringGeo, mats.checkpointIdle);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.06;
      group.add(ring);

      // Subtle side beacon pylon so checkpoints are unmistakable without blocking the path
      const pillar = new THREE.Mesh(pillarGeo, mats.checkpointIdle);
      pillar.position.set(-2.6, 1.8, 0);
      pillar.castShadow = true;
      group.add(pillar);

      const base = new THREE.Mesh(capGeo, mats.metalDark);
      base.position.set(-2.6, 0.08, 0);
      group.add(base);

      const top = new THREE.Mesh(capGeo, mats.runnerRed);
      top.position.set(-2.6, 3.65, 0);
      group.add(top);

      scene.add(group);
      this.beacons.push({
        def: cp,
        group,
        ring,
        pillar,
        activated: false,
      });
    }
  }

  public reset(): void {
    this.currentIndex = 0;
    for (const b of this.beacons) {
      b.activated = false;
      b.ring.material = this.mats.checkpointIdle;
      b.pillar.material = this.mats.checkpointIdle;
    }
  }

  /** Checks if player entered a new checkpoint trigger. Returns newly reached checkpoint def or null. */
  public update(playerPos: THREE.Vector3, time: number): CheckpointDef | null {
    let triggered: CheckpointDef | null = null;
    for (const b of this.beacons) {
      const pulse = 1 + Math.sin(time * 3.2 + b.def.index) * 0.04;
      b.ring.scale.set(pulse, pulse, 1);

      if (b.def.index <= this.currentIndex) continue;
      const { triggerMin, triggerMax } = b.def;
      if (
        playerPos.x >= triggerMin.x &&
        playerPos.x <= triggerMax.x &&
        playerPos.y >= triggerMin.y &&
        playerPos.y <= triggerMax.y &&
        playerPos.z >= triggerMin.z &&
        playerPos.z <= triggerMax.z
      ) {
        this.currentIndex = b.def.index;
        b.activated = true;
        b.ring.material = this.mats.checkpointActive;
        b.pillar.material = this.mats.checkpointActive;
        triggered = b.def;
      }
    }
    return triggered;
  }

  public getRespawnPoint(): { position: THREE.Vector3; yaw: number } {
    if (this.currentIndex <= 0) {
      return { position: this.startSpawn.clone(), yaw: this.startYaw };
    }
    const beacon = this.beacons.find((b) => b.def.index === this.currentIndex);
    if (!beacon) {
      return { position: this.startSpawn.clone(), yaw: this.startYaw };
    }
    return { position: beacon.def.position.clone(), yaw: beacon.def.yaw };
  }

  public getCurrentSectionName(): string {
    if (this.currentIndex <= 0) return '01 // MOVEMENT TUTORIAL';
    const beacon = this.beacons.find((b) => b.def.index === this.currentIndex);
    return beacon ? beacon.def.name : '01 // MOVEMENT TUTORIAL';
  }
}
