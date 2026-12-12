import * as THREE from 'three';

/** Every solid blocks movement the same way; the kind only changes how the
 *  parkour system interprets a nearby surface (wall-run, vault, plain wall). */
export type ColliderKind = 'ground' | 'wall' | 'vault' | 'wallrun';
export type TriggerKind = 'checkpoint' | 'finish' | 'killzone';

export interface SolidCollider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  kind: ColliderKind;
}

export interface TriggerVolume {
  min: THREE.Vector3;
  max: THREE.Vector3;
  kind: TriggerKind;
  index: number;
}

export function boxesOverlap(aMin: THREE.Vector3, aMax: THREE.Vector3, bMin: THREE.Vector3, bMax: THREE.Vector3): boolean {
  return (
    aMin.x < bMax.x && aMax.x > bMin.x &&
    aMin.y < bMax.y && aMax.y > bMin.y &&
    aMin.z < bMax.z && aMax.z > bMin.z
  );
}

export class CollisionWorld {
  readonly solids: SolidCollider[] = [];
  readonly triggers: TriggerVolume[] = [];

  addSolid(min: THREE.Vector3, max: THREE.Vector3, kind: ColliderKind = 'ground'): SolidCollider {
    const c: SolidCollider = { min: min.clone(), max: max.clone(), kind };
    this.solids.push(c);
    return c;
  }

  addTrigger(min: THREE.Vector3, max: THREE.Vector3, kind: TriggerKind, index = 0): TriggerVolume {
    const t: TriggerVolume = { min: min.clone(), max: max.clone(), kind, index };
    this.triggers.push(t);
    return t;
  }

  /** Solids whose AABB lies within `radius` of `point` (cheap broad-phase; level is small). */
  solidsNear(point: THREE.Vector3, radius: number, kinds?: ColliderKind[]): SolidCollider[] {
    const out: SolidCollider[] = [];
    for (const s of this.solids) {
      if (kinds && !kinds.includes(s.kind)) continue;
      const dx = Math.max(s.min.x - point.x, 0, point.x - s.max.x);
      const dy = Math.max(s.min.y - point.y, 0, point.y - s.max.y);
      const dz = Math.max(s.min.z - point.z, 0, point.z - s.max.z);
      if (dx * dx + dy * dy + dz * dz <= radius * radius) out.push(s);
    }
    return out;
  }

  triggersOverlapping(min: THREE.Vector3, max: THREE.Vector3): TriggerVolume[] {
    const out: TriggerVolume[] = [];
    for (const t of this.triggers) {
      if (boxesOverlap(min, max, t.min, t.max)) out.push(t);
    }
    return out;
  }
}
