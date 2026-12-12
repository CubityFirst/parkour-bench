import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export interface PhysicsResult {
  onGround: boolean;
  justLanded: boolean;
  wallRunNormal?: THREE.Vector3;
  vaultable?: boolean;
  checkpointIndex?: number;
  isFinish?: boolean;
  landingSpeed: number;
}

export class PlayerPhysics {
  pos = new THREE.Vector3(0, 2, 0);
  vel = new THREE.Vector3();

  // Player capsule half-extents
  standingHalf = new THREE.Vector3(0.4, 0.9, 0.4);
  slidingHalf = new THREE.Vector3(0.4, 0.45, 0.4);

  gravity = 20;
  private wasOnGround = false;
  private coyoteTime = 0;
  private coyoteMax = 0.12;
  private jumpBuffer = 0;
  private jumpBufferMax = 0.12;

  private world: CollisionWorld;
  constructor(world: CollisionWorld) { this.world = world; }

  get halfExtents() {
    return this.isSliding ? this.slidingHalf : this.standingHalf;
  }

  isSliding = false;

  get eyeHeight(): number {
    return this.isSliding ? 0.3 : 0.8;
  }

  applyGravity(dt: number, gravMult = 1) {
    this.vel.y -= this.gravity * gravMult * dt;
  }

  integrate(dt: number): PhysicsResult {
    const prevOnGround = this.wasOnGround;
    const prevVelY = this.vel.y;

    const result = this.world.sweepPlayer(this.pos, this.vel, this.halfExtents, dt);
    this.pos.copy(result.pos);
    this.vel.copy(result.vel);

    const onGround = result.onGround || this.world.isOnGround(this.pos, this.halfExtents);

    if (onGround) {
      this.coyoteTime = this.coyoteMax;
    } else {
      this.coyoteTime = Math.max(0, this.coyoteTime - dt);
    }

    const justLanded = !prevOnGround && onGround && prevVelY < -1;
    const landingSpeed = justLanded ? Math.abs(prevVelY) : 0;

    this.wasOnGround = onGround;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    return {
      onGround,
      justLanded,
      wallRunNormal: result.wallRunNormal,
      vaultable: result.vaultable,
      checkpointIndex: result.checkpointIndex,
      isFinish: result.isFinish,
      landingSpeed
    };
  }

  canJump(): boolean {
    return this.coyoteTime > 0;
  }

  bufferJump() {
    this.jumpBuffer = this.jumpBufferMax;
  }

  consumeBufferedJump(): boolean {
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      return true;
    }
    return false;
  }

  doJump(power: number) {
    this.vel.y = power;
    this.coyoteTime = 0;
  }

  reset(spawnPos: THREE.Vector3) {
    this.pos.copy(spawnPos);
    this.vel.set(0, 0, 0);
    this.wasOnGround = false;
    this.coyoteTime = 0;
    this.jumpBuffer = 0;
    this.isSliding = false;
  }
}
