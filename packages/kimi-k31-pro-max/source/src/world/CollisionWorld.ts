import * as THREE from 'three';

export type ColliderKind = 'solid' | 'vault' | 'wallrun';

export interface Collider {
  id: number;
  box: THREE.Box3;
  kind: ColliderKind;
  label?: string;
}

export interface MoveResult {
  grounded: boolean;
  ceiling: boolean;
  hitX: boolean;
  hitZ: boolean;
  ground: Collider | null;
}

const EPSILON = 0.0001;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private nextId = 1;

  addBox(center: THREE.Vector3, size: THREE.Vector3, kind: ColliderKind = 'solid', label?: string): Collider {
    const half = size.clone().multiplyScalar(0.5);
    const collider = {
      id: this.nextId++,
      box: new THREE.Box3(center.clone().sub(half), center.clone().add(half)),
      kind,
      label,
    };
    this.colliders.push(collider);
    return collider;
  }

  addBounds(min: THREE.Vector3, max: THREE.Vector3, kind: ColliderKind = 'solid', label?: string): Collider {
    const collider = { id: this.nextId++, box: new THREE.Box3(min, max), kind, label };
    this.colliders.push(collider);
    return collider;
  }

  overlaps(position: THREE.Vector3, radius: number, height: number, ignored?: Collider): Collider[] {
    return this.colliders.filter((collider) => {
      if (collider === ignored) return false;
      const { min, max } = collider.box;
      return position.x + radius > min.x + EPSILON && position.x - radius < max.x - EPSILON
        && position.z + radius > min.z + EPSILON && position.z - radius < max.z - EPSILON
        && position.y + height > min.y + EPSILON && position.y < max.y - EPSILON;
    });
  }

  canOccupy(position: THREE.Vector3, radius: number, height: number): boolean {
    return this.overlaps(position, radius, height).length === 0;
  }

  move(position: THREE.Vector3, velocity: THREE.Vector3, dt: number, radius: number, height: number): MoveResult {
    const result: MoveResult = { grounded: false, ceiling: false, hitX: false, hitZ: false, ground: null };
    const delta = velocity.clone().multiplyScalar(dt);

    if (Math.abs(delta.x) > EPSILON) {
      position.x += delta.x;
      for (const collider of this.overlaps(position, radius, height)) {
        const { min, max } = collider.box;
        if (delta.x > 0) position.x = min.x - radius;
        else position.x = max.x + radius;
        velocity.x = 0;
        result.hitX = true;
      }
    }

    if (Math.abs(delta.z) > EPSILON) {
      position.z += delta.z;
      for (const collider of this.overlaps(position, radius, height)) {
        const { min, max } = collider.box;
        if (delta.z > 0) position.z = min.z - radius;
        else position.z = max.z + radius;
        velocity.z = 0;
        result.hitZ = true;
      }
    }

    if (Math.abs(delta.y) > EPSILON) {
      const oldY = position.y;
      const oldHead = oldY + height;
      position.y += delta.y;
      for (const collider of this.overlaps(position, radius, height)) {
        const { min, max } = collider.box;
        if (delta.y <= 0 && oldY >= max.y - 0.12) {
          position.y = max.y;
          velocity.y = 0;
          result.grounded = true;
          result.ground = collider;
        } else if (delta.y > 0 && oldHead <= min.y + 0.12) {
          position.y = min.y - height;
          velocity.y = Math.min(0, velocity.y);
          result.ceiling = true;
        } else {
          const downPenetration = max.y - position.y;
          const upPenetration = position.y + height - min.y;
          if (downPenetration < upPenetration) {
            position.y = max.y;
            velocity.y = 0;
            result.grounded = true;
            result.ground = collider;
          } else {
            position.y = min.y - height;
            velocity.y = Math.min(0, velocity.y);
            result.ceiling = true;
          }
        }
      }
    }

    if (velocity.y <= 0.01) {
      let highest = -Infinity;
      for (const collider of this.colliders) {
        const { min, max } = collider.box;
        const horizontal = position.x + radius > min.x && position.x - radius < max.x
          && position.z + radius > min.z && position.z - radius < max.z;
        if (!horizontal) continue;
        const distance = position.y - max.y;
        if (distance >= -0.015 && distance <= 0.075 && max.y > highest) {
          highest = max.y;
          result.ground = collider;
        }
      }
      if (result.ground) {
        position.y = highest;
        velocity.y = 0;
        result.grounded = true;
      }
    }

    return result;
  }

  groundHeight(x: number, z: number, nearY: number, radius = 0.2): number | null {
    let highest = -Infinity;
    for (const collider of this.colliders) {
      const { min, max } = collider.box;
      if (x + radius <= min.x || x - radius >= max.x || z + radius <= min.z || z - radius >= max.z) continue;
      if (max.y <= nearY + 0.3 && max.y > highest) highest = max.y;
    }
    return Number.isFinite(highest) ? highest : null;
  }
}
