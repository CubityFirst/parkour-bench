import * as THREE from 'three';
import { ColliderBox, CollisionWorld } from '../world/CollisionWorld';
import { PHYSICS, PlayerPhysics } from './PlayerPhysics';

export type ParkourAction = 'none' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export interface WallRunInfo {
  active: boolean;
  side: -1 | 1; // -1 = wall on left, +1 = wall on right
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  wallId: number;
  timer: number;
}

export interface TransitionMove {
  active: boolean;
  type: 'vault' | 'mantle';
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  elapsed: number;
  duration: number;
  exitVelocity: THREE.Vector3;
}

export class ParkourSystem {
  public sliding = false;
  public wallRun: WallRunInfo = {
    active: false,
    side: 1,
    normal: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    wallId: -1,
    timer: 0,
  };
  public transition: TransitionMove = {
    active: false,
    type: 'vault',
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    elapsed: 0,
    duration: 0.25,
    exitVelocity: new THREE.Vector3(),
  };

  private lastWallId = -1;
  private wallCooldown = 0;

  public reset(): void {
    this.sliding = false;
    this.wallRun.active = false;
    this.wallRun.wallId = -1;
    this.wallRun.timer = 0;
    this.transition.active = false;
    this.lastWallId = -1;
    this.wallCooldown = 0;
  }

  public onLanded(): void {
    this.wallRun.active = false;
    this.wallRun.wallId = -1;
    this.lastWallId = -1;
    this.wallCooldown = 0;
  }

  public tickTimers(dt: number): void {
    if (this.wallCooldown > 0) {
      this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    }
  }

  public tryStartSlide(velocity: THREE.Vector3, forward: THREE.Vector3, grounded: boolean): boolean {
    if (!grounded || this.sliding || this.transition.active) return false;
    const horizSpeed = Math.hypot(velocity.x, velocity.z);
    if (horizSpeed < PHYSICS.SLIDE_MIN_ENTRY_SPEED) return false;

    this.sliding = true;
    const dir = new THREE.Vector3(velocity.x, 0, velocity.z);
    if (dir.lengthSq() < 0.01) {
      dir.copy(forward).setY(0);
    }
    dir.normalize();
    const boostSpeed = Math.max(horizSpeed, PHYSICS.SLIDE_START_SPEED);
    velocity.x = dir.x * boostSpeed;
    velocity.z = dir.z * boostSpeed;
    return true;
  }

  public tryWallRun(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    forward: THREE.Vector3,
    right: THREE.Vector3,
    grounded: boolean,
    world: CollisionWorld
  ): boolean {
    if (grounded || this.transition.active || this.wallRun.active || this.wallCooldown > 0) {
      return false;
    }

    const horizSpeed = Math.hypot(velocity.x, velocity.z);
    if (horizSpeed < PHYSICS.WALLRUN_MIN_SPEED) return false;

    // Check left (-1) and right (+1)
    const probeDist = PHYSICS.RADIUS + 0.36;
    const midY = position.y + 1.0;

    for (const side of [-1, 1] as const) {
      const checkX = position.x + right.x * side * probeDist;
      const checkZ = position.z + right.z * side * probeDist;

      for (const box of world.boxes) {
        if (!box.wallRunnable) continue;
        if (box.id === this.lastWallId) continue;

        if (
          checkX >= box.min.x &&
          checkX <= box.max.x &&
          checkZ >= box.min.z &&
          checkZ <= box.max.z &&
          midY >= box.min.y + 0.2 &&
          midY <= box.max.y - 0.2
        ) {
          // Determine outward normal of the box face closest to the player
          const normal = this.computeWallNormal(position, box);
          // Tangent along the wall in the player's forward direction
          const tangent = new THREE.Vector3(-normal.z, 0, normal.x);
          if (tangent.dot(forward) < 0) {
            tangent.negate();
          }

          // Require player to be moving mostly along the wall, not head-on
          if (Math.abs(forward.dot(tangent)) < 0.45) continue;

          this.wallRun.active = true;
          this.wallRun.side = side;
          this.wallRun.normal.copy(normal);
          this.wallRun.tangent.copy(tangent);
          this.wallRun.wallId = box.id;
          this.wallRun.timer = 0;

          const speed = Math.max(horizSpeed, PHYSICS.WALLRUN_SPEED);
          velocity.x = tangent.x * speed;
          velocity.z = tangent.z * speed;
          velocity.y = Math.max(velocity.y, 1.4);
          return true;
        }
      }
    }

    return false;
  }

  public updateWallRun(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    right: THREE.Vector3,
    dt: number,
    world: CollisionWorld
  ): boolean {
    if (!this.wallRun.active) return false;

    this.wallRun.timer += dt;
    if (this.wallRun.timer >= PHYSICS.WALLRUN_MAX_TIME) {
      this.endWallRun();
      return false;
    }

    // Verify wall is still beside player
    const probeDist = PHYSICS.RADIUS + 0.48;
    const checkX = position.x + right.x * this.wallRun.side * probeDist;
    const checkZ = position.z + right.z * this.wallRun.side * probeDist;
    const midY = position.y + 1.0;

    let stillOnWall = false;
    for (const box of world.boxes) {
      if (box.id !== this.wallRun.wallId) continue;
      if (
        checkX >= box.min.x - 0.15 &&
        checkX <= box.max.x + 0.15 &&
        checkZ >= box.min.z - 0.15 &&
        checkZ <= box.max.z + 0.15 &&
        midY >= box.min.y &&
        midY <= box.max.y
      ) {
        stillOnWall = true;
        break;
      }
    }

    if (!stillOnWall) {
      this.endWallRun();
      return false;
    }

    // Maintain forward speed along wall & reduced gravity
    const speed = Math.max(Math.hypot(velocity.x, velocity.z), PHYSICS.WALLRUN_SPEED);
    velocity.x = this.wallRun.tangent.x * speed;
    velocity.z = this.wallRun.tangent.z * speed;
    velocity.y -= PHYSICS.WALLRUN_GRAVITY * dt;
    if (velocity.y < -1.8) velocity.y = -1.8;

    return true;
  }

  public wallJump(velocity: THREE.Vector3): void {
    const speed = Math.max(Math.hypot(velocity.x, velocity.z), PHYSICS.SPRINT_SPEED);
    velocity.x =
      this.wallRun.tangent.x * (speed + 1.0) +
      this.wallRun.normal.x * PHYSICS.WALLRUN_JUMP_AWAY;
    velocity.z =
      this.wallRun.tangent.z * (speed + 1.0) +
      this.wallRun.normal.z * PHYSICS.WALLRUN_JUMP_AWAY;
    velocity.y = PHYSICS.WALLRUN_JUMP_UP;
    this.endWallRun();
  }

  public endWallRun(): void {
    if (this.wallRun.active) {
      this.lastWallId = this.wallRun.wallId;
      this.wallCooldown = 0.22;
      this.wallRun.active = false;
    }
  }

  public tryVault(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    forward: THREE.Vector3,
    world: CollisionWorld
  ): boolean {
    if (this.transition.active || this.wallRun.active) return false;

    const flatFwd = new THREE.Vector3(forward.x, 0, forward.z).normalize();
    const probeDist = 1.45;
    const probeX = position.x + flatFwd.x * probeDist;
    const probeZ = position.z + flatFwd.z * probeDist;

    for (const box of world.boxes) {
      if (!box.vaultable) continue;
      const topY = box.max.y;
      const heightDiff = topY - position.y;
      if (heightDiff < 0.35 || heightDiff > 1.55) continue;

      if (
        probeX >= box.min.x - 0.35 &&
        probeX <= box.max.x + 0.35 &&
        probeZ >= box.min.z - 0.35 &&
        probeZ <= box.max.z + 0.35
      ) {
        // Compute landing point just past the obstacle
        const boxDepth =
          Math.abs(flatFwd.z) > Math.abs(flatFwd.x)
            ? box.max.z - box.min.z
            : box.max.x - box.min.x;

        if (boxDepth > 2.4) continue; // Don't vault through huge walls

        const endPos = new THREE.Vector3(
          position.x + flatFwd.x * (boxDepth + 1.15),
          topY + 0.08,
          position.z + flatFwd.z * (boxDepth + 1.15)
        );

        const exitSpeed = Math.max(Math.hypot(velocity.x, velocity.z), 9.6);
        this.sliding = false;
        this.transition = {
          active: true,
          type: 'vault',
          startPos: position.clone(),
          endPos,
          elapsed: 0,
          duration: PHYSICS.VAULT_DURATION,
          exitVelocity: new THREE.Vector3(flatFwd.x * exitSpeed, 1.8, flatFwd.z * exitSpeed),
        };
        return true;
      }
    }

    return false;
  }

  public tryLedgeMantle(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    forward: THREE.Vector3,
    grounded: boolean,
    world: CollisionWorld
  ): boolean {
    if (grounded || this.transition.active || this.wallRun.active) return false;
    if (velocity.y > 4.5) return false; // Still rising fast from a jump

    const flatFwd = new THREE.Vector3(forward.x, 0, forward.z).normalize();
    const probeDist = PHYSICS.RADIUS + 0.55;
    const probeX = position.x + flatFwd.x * probeDist;
    const probeZ = position.z + flatFwd.z * probeDist;

    for (const box of world.boxes) {
      if (!box.climbable) continue;
      const topY = box.max.y;
      const dy = topY - position.y;
      // Ledge is between waist and just above head
      if (dy < 0.65 || dy > 1.95) continue;

      if (
        probeX >= box.min.x &&
        probeX <= box.max.x &&
        probeZ >= box.min.z &&
        probeZ <= box.max.z
      ) {
        const endPos = new THREE.Vector3(
          position.x + flatFwd.x * 0.9,
          topY + 0.02,
          position.z + flatFwd.z * 0.9
        );

        if (!PlayerPhysics.hasStandingHeadroom(endPos, world)) continue;

        const exitSpeed = Math.max(Math.hypot(velocity.x, velocity.z) * 0.75, 5.5);
        this.sliding = false;
        this.transition = {
          active: true,
          type: 'mantle',
          startPos: position.clone(),
          endPos,
          elapsed: 0,
          duration: PHYSICS.MANTLE_DURATION,
          exitVelocity: new THREE.Vector3(flatFwd.x * exitSpeed, 0, flatFwd.z * exitSpeed),
        };
        return true;
      }
    }

    return false;
  }

  public updateTransition(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    dt: number
  ): boolean {
    if (!this.transition.active) return false;

    this.transition.elapsed += dt;
    const t = Math.min(1, this.transition.elapsed / this.transition.duration);
    // Smooth ease-out curve with slight arc
    const ease = 1 - Math.pow(1 - t, 3);
    position.lerpVectors(this.transition.startPos, this.transition.endPos, ease);
    if (this.transition.type === 'vault') {
      position.y += Math.sin(t * Math.PI) * 0.35;
    }

    if (t >= 1) {
      position.copy(this.transition.endPos);
      velocity.copy(this.transition.exitVelocity);
      this.transition.active = false;
      return false;
    }

    return true;
  }

  private computeWallNormal(pos: THREE.Vector3, box: ColliderBox): THREE.Vector3 {
    const dxMin = Math.abs(pos.x - box.min.x);
    const dxMax = Math.abs(pos.x - box.max.x);
    const dzMin = Math.abs(pos.z - box.min.z);
    const dzMax = Math.abs(pos.z - box.max.z);
    const minD = Math.min(dxMin, dxMax, dzMin, dzMax);

    if (minD === dxMin) return new THREE.Vector3(-1, 0, 0);
    if (minD === dxMax) return new THREE.Vector3(1, 0, 0);
    if (minD === dzMin) return new THREE.Vector3(0, 0, -1);
    return new THREE.Vector3(0, 0, 1);
  }
}
