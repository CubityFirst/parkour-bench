/**
 * Checkpoints, trigger zones (hints, finish) and the respawn bookkeeping.
 */
import * as THREE from 'three';
import { AABB } from './CollisionWorld';

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface CheckpointDef {
  label: string;
  section: number;
  sectionName: string;
  zone: AABB;
  spawn: SpawnPoint;
  /** Where the beacon pole stands. */
  beacon: { x: number; y: number; z: number };
}

export interface HintZone {
  zone: AABB;
  text: string;
  /** Hide this hint once the player has performed the move this many times. */
  untilStat?: 'jumps' | 'slides' | 'wallruns' | 'vaults' | 'mantles';
  untilCount?: number;
}

export function inside(z: AABB, x: number, y: number, zz: number): boolean {
  return x >= z.minX && x <= z.maxX && y >= z.minY && y <= z.maxY && zz >= z.minZ && zz <= z.maxZ;
}

interface Beacon {
  group: THREE.Group;
  lamp: THREE.MeshStandardMaterial;
  ring: THREE.MeshStandardMaterial;
}

const RED = new THREE.Color('#ff2a2a');
const WHITE = new THREE.Color('#ffffff');

/**
 * Tracks which checkpoint is active and animates the beacons.
 */
export class Checkpoints {
  /** Index of the latest checkpoint reached. */
  current = 0;
  private beacons: Beacon[] = [];
  private poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8);
  private lampGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.36, 12);
  private ringGeo = new THREE.RingGeometry(0.9, 1.15, 40);
  private poleMat = new THREE.MeshStandardMaterial({ color: '#d9dee3', roughness: 0.5, metalness: 0.4 });

  constructor(readonly defs: CheckpointDef[], scene: THREE.Scene) {
    defs.forEach((d, i) => {
      if (i === 0) {
        this.beacons.push(null as unknown as Beacon);
        return;
      }
      const group = new THREE.Group();
      group.position.set(d.beacon.x, d.beacon.y, d.beacon.z);
      const pole = new THREE.Mesh(this.poleGeo, this.poleMat);
      pole.position.y = 1.2;
      pole.castShadow = true;
      const lamp = new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: RED.clone(), emissiveIntensity: 1.6, roughness: 0.3 });
      const lampMesh = new THREE.Mesh(this.lampGeo, lamp);
      lampMesh.position.y = 2.55;
      const ring = new THREE.MeshStandardMaterial({
        color: '#ff3b3b',
        emissive: RED.clone(),
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const ringMesh = new THREE.Mesh(this.ringGeo, ring);
      ringMesh.rotation.x = -Math.PI / 2;
      // Ring is centred on the spawn point, on the floor.
      ringMesh.position.set(d.spawn.x - d.beacon.x, d.spawn.y - d.beacon.y + 0.015, d.spawn.z - d.beacon.z);
      group.add(pole, lampMesh, ringMesh);
      scene.add(group);
      this.beacons.push({ group, lamp, ring });
    });
  }

  get spawn(): SpawnPoint {
    return this.defs[this.current].spawn;
  }

  reset(): void {
    this.current = 0;
    for (let i = 1; i < this.beacons.length; i++) this.setActiveLook(i, false);
  }

  /** Returns the index of a newly reached checkpoint, or -1. */
  check(x: number, y: number, z: number): number {
    for (let i = this.current + 1; i < this.defs.length; i++) {
      if (inside(this.defs[i].zone, x, y, z)) {
        this.current = i;
        this.setActiveLook(i, true);
        // Any skipped checkpoint is marked as reached too.
        for (let j = 1; j < i; j++) this.setActiveLook(j, true);
        return i;
      }
    }
    return -1;
  }

  private setActiveLook(i: number, active: boolean): void {
    const b = this.beacons[i];
    if (!b) return;
    b.lamp.emissive.copy(active ? WHITE : RED);
    b.lamp.color.copy(active ? WHITE : RED);
    b.ring.emissive.copy(active ? WHITE : RED);
    b.ring.color.copy(active ? WHITE : RED);
    b.ring.opacity = active ? 0.35 : 0.85;
    b.lamp.userData.active = active;
  }

  /** Pulses the upcoming checkpoint's beacon. */
  update(time: number): void {
    for (let i = 1; i < this.beacons.length; i++) {
      const b = this.beacons[i];
      if (!b) continue;
      const active = !!b.lamp.userData.active;
      const next = i === this.current + 1;
      b.lamp.emissiveIntensity = active ? 0.6 : next ? 1.4 + Math.sin(time * 5) * 0.8 : 0.9;
      b.ring.emissiveIntensity = active ? 0.2 : next ? 0.6 + Math.sin(time * 5) * 0.3 : 0.4;
    }
  }

  dispose(): void {
    this.poleGeo.dispose();
    this.lampGeo.dispose();
    this.ringGeo.dispose();
    this.poleMat.dispose();
    for (const b of this.beacons) {
      if (!b) continue;
      b.lamp.dispose();
      b.ring.dispose();
      b.group.removeFromParent();
    }
  }
}
