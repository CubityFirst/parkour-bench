import * as THREE from 'three';

// Tags used by the parkour system to identify special collision volumes.
export type BoxTag =
  | 'floor'
  | 'wall'
  | 'wallrun'
  | 'vault'
  | 'duct'
  | 'railing'
  | 'finish'
  | 'checkpoint'
  | 'killzone';

export interface WorldBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  tag: BoxTag;
  id: number;
  /** For wall-run surfaces: outward-facing normal (horizontal). */
  normal?: THREE.Vector3;
  /** Checkpoint / finish index, used for ordering. */
  index?: number;
}

let nextId = 1;

/**
 * Simple static AABB collision world. The level is small enough that a
 * brute-force loop over all boxes every physics step is both simple and
 * fast enough to hit 60+ FPS, which keeps collision handling easy to
 * reason about and robust against tunneling.
 */
export class CollisionWorld {
  boxes: WorldBox[] = [];

  addBox(min: THREE.Vector3, max: THREE.Vector3, tag: BoxTag, normal?: THREE.Vector3, index?: number): WorldBox {
    const box: WorldBox = { min: min.clone(), max: max.clone(), tag, id: nextId++, normal, index };
    this.boxes.push(box);
    return box;
  }

  /** Axis-aligned box/box overlap test. */
  static overlaps(aMin: THREE.Vector3, aMax: THREE.Vector3, bMin: THREE.Vector3, bMax: THREE.Vector3): boolean {
    return (
      aMin.x < bMax.x && aMax.x > bMin.x &&
      aMin.y < bMax.y && aMax.y > bMin.y &&
      aMin.z < bMax.z && aMax.z > bMin.z
    );
  }

  boxesOfTag(tag: BoxTag): WorldBox[] {
    return this.boxes.filter((b) => b.tag === tag);
  }
}
