/**
 * Checkpoints and the finish line.
 *
 * Each checkpoint owns a red gate you run through. Passing one stores the
 * respawn transform; falling off the roofs (or pressing R) puts you back at
 * the last one with a clean movement state.
 */

import * as THREE from 'three';
import { clamp, damp } from '../core/Util';

export interface Zone {
  x0: number; x1: number;
  z0: number; z1: number;
  y0: number; y1: number;
}

export interface Checkpoint {
  index: number;
  position: THREE.Vector3;
  yaw: number;
  label: string;
  zone: Zone;
  gate: THREE.Group;
  glow: number;
}

export function zoneContains(z: Zone, p: THREE.Vector3): boolean {
  return p.x >= z.x0 && p.x <= z.x1 && p.z >= z.z0 && p.z <= z.z1 && p.y >= z.y0 && p.y <= z.y1;
}

const POST = new THREE.BoxGeometry(1, 1, 1);

export class Checkpoints {
  readonly group = new THREE.Group();
  readonly list: Checkpoint[] = [];
  current = 0;

  constructor() {
    this.group.name = 'checkpoints';
  }

  add(x: number, y: number, z: number, yaw: number, label: string, width = 7, depth = 4): Checkpoint {
    const index = this.list.length;
    const gate = new THREE.Group();
    gate.position.set(x, y, z);
    gate.rotation.y = yaw;

    const mat = new THREE.MeshStandardMaterial({
      color: 0xe8382b,
      roughness: 0.45,
      metalness: 0.1,
      emissive: new THREE.Color(0xe8382b),
      emissiveIntensity: 0,
    });

    const h = 3.0;
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(POST, mat);
      post.position.set(s * width * 0.5, h / 2, 0);
      post.scale.set(0.26, h, 0.26);
      post.castShadow = true;
      gate.add(post);
    }
    const beam = new THREE.Mesh(POST, mat);
    beam.position.set(0, h, 0);
    beam.scale.set(width + 0.26, 0.26, 0.26);
    beam.castShadow = true;
    gate.add(beam);

    // ground band, so the gate reads from a distance and from above
    const band = new THREE.Mesh(POST, mat);
    band.position.set(0, 0.035, 0);
    band.scale.set(width + 0.26, 0.07, 0.5);
    gate.add(band);

    this.group.add(gate);

    // The gate's posts run along its local X, so a gate yawed by +/-90 deg
    // spans world Z and is crossed along world X (and vice versa).
    const spansZ = Math.abs(Math.sin(yaw)) > 0.5;
    const cp: Checkpoint = {
      index,
      position: new THREE.Vector3(x, y, z),
      yaw,
      label,
      zone: spansZ
        ? { x0: x - depth, x1: x + depth, z0: z - width / 2 - 1.5, z1: z + width / 2 + 1.5, y0: y - 3, y1: y + 6 }
        : { x0: x - width / 2 - 1.5, x1: x + width / 2 + 1.5, z0: z - depth, z1: z + depth, y0: y - 3, y1: y + 6 },
      gate,
      glow: 0,
    };
    this.list.push(cp);
    (mat as THREE.MeshStandardMaterial & { _cp?: Checkpoint })._cp = cp;
    cpMaterials.set(cp.index, mat);
    return cp;
  }

  /** Returns the index of a newly reached checkpoint, or -1. */
  update(playerPos: THREE.Vector3, dt: number): number {
    let reached = -1;
    for (const cp of this.list) {
      if (cp.index > this.current && zoneContains(cp.zone, playerPos)) {
        this.current = cp.index;
        cp.glow = 1;
        reached = cp.index;
      }
      if (cp.glow > 0) {
        cp.glow = damp(cp.glow, 0, 2.2, dt);
        const mat = cpMaterials.get(cp.index);
        if (mat) mat.emissiveIntensity = clamp(cp.glow, 0, 1) * 1.6;
      }
    }
    return reached;
  }

  get active(): Checkpoint {
    return this.list[clamp(this.current, 0, this.list.length - 1)];
  }

  reset(): void {
    this.current = 0;
    for (const cp of this.list) {
      cp.glow = 0;
      const mat = cpMaterials.get(cp.index);
      if (mat) mat.emissiveIntensity = 0;
    }
  }
}

const cpMaterials = new Map<number, THREE.MeshStandardMaterial>();
