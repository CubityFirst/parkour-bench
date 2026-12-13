import type { Collider, CollisionWorld } from '../world/CollisionWorld';

export interface MoveResult {
  grounded: boolean;
  ceiling: boolean;
  wall: Collider | null;
  wallNormalX: number;
  wallNormalZ: number;
  impactSpeed: number;
  ground: Collider | null;
}

const EPS = 0.0001;
const MAX_STEP_DISTANCE = 0.09;
const MAX_STEPS = 20;

/**
 * Axis-aligned character mover.
 *
 * The player is an AABB. Movement is split into tiny substeps and resolved
 * axis by axis (X, Z, then Y) which is both cheap and very difficult to tunnel
 * through, even at slide/wall-jump speeds.
 */
export class PlayerPhysics {
  private readonly queryBuffer: Collider[] = [];

  constructor(private readonly world: CollisionWorld) {}

  move(
    position: { x: number; y: number; z: number },
    velocity: { x: number; y: number; z: number },
    radius: number,
    height: number,
    dt: number,
    result: MoveResult,
  ): void {
    result.grounded = false;
    result.ceiling = false;
    result.wall = null;
    result.wallNormalX = 0;
    result.wallNormalZ = 0;
    result.impactSpeed = 0;
    result.ground = null;

    const dx = velocity.x * dt;
    const dy = velocity.y * dt;
    const dz = velocity.z * dt;
    const maxDistance = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    const steps = Math.max(1, Math.min(MAX_STEPS, Math.ceil(maxDistance / MAX_STEP_DISTANCE)));

    const stepX = dx / steps;
    const stepY = dy / steps;
    const stepZ = dz / steps;

    for (let i = 0; i < steps; i++) {
      if (velocity.x !== 0 && stepX !== 0) {
        this.moveX(position, velocity, radius, height, stepX, result);
      }
      if (velocity.z !== 0 && stepZ !== 0) {
        this.moveZ(position, velocity, radius, height, stepZ, result);
      }
      if (velocity.y !== 0 && stepY !== 0) {
        this.moveY(position, velocity, radius, height, stepY, result);
      }
    }

    // A short ground probe keeps the character glued to rooftops when standing
    // still or walking across seams between separate roof meshes.
    if (velocity.y <= 0.05) {
      this.probeGround(position, radius, height, result);
    }
  }

  private collect(position: { x: number; y: number; z: number }, radius: number, height: number): Collider[] {
    return this.world.query(
      position.x - radius + EPS,
      position.y + EPS,
      position.z - radius + EPS,
      position.x + radius - EPS,
      position.y + height - EPS,
      position.z + radius - EPS,
      this.queryBuffer,
    );
  }

  private recordWall(
    collider: Collider,
    position: { y: number },
    normalX: number,
    normalZ: number,
    result: MoveResult,
  ): void {
    if (collider.maxY < position.y + 0.7) return;
    result.wall = collider;
    result.wallNormalX = normalX;
    result.wallNormalZ = normalZ;
  }

  private moveX(
    position: { x: number; y: number; z: number },
    velocity: { x: number },
    radius: number,
    height: number,
    amount: number,
    result: MoveResult,
  ): void {
    position.x += amount;
    for (let iteration = 0; iteration < 3; iteration++) {
      const hits = this.collect(position, radius, height);
      if (!hits.length) break;

      let resolved = false;
      for (const b of hits) {
        if (amount > 0 && position.x + radius > b.minX && position.x < b.maxX) {
          position.x = b.minX - radius - EPS;
          resolved = true;
          this.recordWall(b, position, -1, 0, result);
        } else if (amount < 0 && position.x - radius < b.maxX && position.x > b.minX) {
          position.x = b.maxX + radius + EPS;
          resolved = true;
          this.recordWall(b, position, 1, 0, result);
        }
      }
      velocity.x = 0;
      if (!resolved) break;
    }
  }

  private moveZ(
    position: { x: number; y: number; z: number },
    velocity: { z: number },
    radius: number,
    height: number,
    amount: number,
    result: MoveResult,
  ): void {
    position.z += amount;
    for (let iteration = 0; iteration < 3; iteration++) {
      const hits = this.collect(position, radius, height);
      if (!hits.length) break;

      let resolved = false;
      for (const b of hits) {
        if (amount > 0 && position.z + radius > b.minZ && position.z < b.maxZ) {
          position.z = b.minZ - radius - EPS;
          resolved = true;
          this.recordWall(b, position, 0, -1, result);
        } else if (amount < 0 && position.z - radius < b.maxZ && position.z > b.minZ) {
          position.z = b.maxZ + radius + EPS;
          resolved = true;
          this.recordWall(b, position, 0, 1, result);
        }
      }
      velocity.z = 0;
      if (!resolved) break;
    }
  }

  private moveY(
    position: { x: number; y: number; z: number },
    velocity: { y: number },
    radius: number,
    height: number,
    amount: number,
    result: MoveResult,
  ): void {
    position.y += amount;
    for (let iteration = 0; iteration < 3; iteration++) {
      const hits = this.collect(position, radius, height);
      if (!hits.length) break;

      let resolved = false;
      for (const b of hits) {
        if (amount < 0 && position.y < b.maxY && position.y + height > b.minY) {
          result.impactSpeed = Math.max(result.impactSpeed, -velocity.y);
          position.y = b.maxY + EPS;
          result.grounded = true;
          result.ground = b;
          resolved = true;
        } else if (amount > 0 && position.y + height > b.minY && position.y < b.maxY) {
          position.y = b.minY - height - EPS;
          result.ceiling = true;
          resolved = true;
        }
      }
      velocity.y = 0;
      if (!resolved) break;
    }
  }

  private probeGround(
    position: { x: number; y: number; z: number },
    radius: number,
    height: number,
    result: MoveResult,
  ): void {
    if (result.grounded) return;
    const hits = this.world.query(
      position.x - radius + 0.01,
      position.y - 0.09,
      position.z - radius + 0.01,
      position.x + radius - 0.01,
      position.y + 0.02,
      position.z + radius - 0.01,
      this.queryBuffer,
    );
    for (const b of hits) {
      if (b.maxY <= position.y + 0.03 && b.maxY >= position.y - 0.09) {
        result.grounded = true;
        result.ground = b;
        return;
      }
    }
    void height;
  }
}
