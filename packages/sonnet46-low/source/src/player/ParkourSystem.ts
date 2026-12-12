import * as THREE from 'three';
import type { CollisionWorld } from '../world/CollisionWorld.js';
import type { PlayerPhysics } from './PlayerPhysics.js';
import type { InputSnapshot } from './PlayerPhysics.js';

const WALL_RUN_RANGE = 2.0;
const WALL_RUN_MIN_SPEED = 3.5;
const WALL_RUN_MAX_TIME = 2.2;
const WALL_RUN_GRAVITY_FRAC = 0.12;
const WALL_JUMP_AWAY = 5.5;
const WALL_JUMP_UP = 6.5;
const VAULT_RANGE = 1.6;
const VAULT_MAX_HEIGHT = 1.45;  // max obstacle top above player feet
const VAULT_DURATION = 0.35;

export type WallSide = 'left' | 'right' | null;

export class ParkourSystem {
  isWallRunning = false;
  wallSide: WallSide = null;
  private wallRunTimer = 0;
  private wallUsed = false;  // prevent repeated same-wall runs
  private lastWallNormal = new THREE.Vector3();

  isVaulting = false;
  private vaultTimer = 0;
  private vaultTargetY = 0;

  // Modified gravity multiplier (0..1, applied externally)
  gravityMultiplier = 1.0;

  onWallJump: () => void = () => {};
  onVault: () => void = () => {};

  update(dt: number, physics: PlayerPhysics, world: CollisionWorld, input: InputSnapshot, cameraFwd?: THREE.Vector3) {
    this.updateVault(dt, physics, world, input, cameraFwd);
    this.updateWallRun(dt, physics, world, input);
  }

  private updateWallRun(dt: number, physics: PlayerPhysics, world: CollisionWorld, input: InputSnapshot) {
    if (physics.isGrounded) {
      this.isWallRunning = false;
      this.wallRunTimer = 0;
      this.wallUsed = false;
      this.gravityMultiplier = 1.0;
      return;
    }

    const speed = physics.getSpeed();

    if (this.isWallRunning) {
      this.wallRunTimer += dt;
      if (this.wallRunTimer > WALL_RUN_MAX_TIME) {
        this.endWallRun(physics);
        return;
      }

      // Check if still touching a wall-runnable surface
      const stillOnWall = this.detectWall(physics, world, this.wallSide!);
      if (!stillOnWall) {
        this.endWallRun(physics);
        return;
      }

      // Suppress gravity during wall run
      this.gravityMultiplier = WALL_RUN_GRAVITY_FRAC;

      // Allow wall jump
      if (input.jumpPressed) {
        this.doWallJump(physics);
        this.onWallJump();
        return;
      }

      // Zero sideways velocity during wall run so player doesn't drift off wall
      physics.velocity.x = 0;

      // Slight upward boost at start
      if (this.wallRunTimer < 0.2 && physics.velocity.y < 0) {
        physics.velocity.y *= 0.3;
      }

    } else {
      this.gravityMultiplier = 1.0;

      // Try to start wall run
      if (speed < WALL_RUN_MIN_SPEED || physics.velocity.y < -6) return;

      const rightHit = this.detectWall(physics, world, 'right');
      const leftHit = this.detectWall(physics, world, 'left');

      if (rightHit && !this.wallUsed) {
        this.startWallRun(physics, 'right');
      } else if (leftHit && !this.wallUsed) {
        this.startWallRun(physics, 'left');
      }
    }
  }

  private detectWall(physics: PlayerPhysics, world: CollisionWorld, side: 'left' | 'right'): boolean {
    const dir = new THREE.Vector3(side === 'right' ? 1 : -1, 0, 0);
    const origin = physics.position.clone();
    origin.y += 1.0; // mid-body height

    const hit = world.raycast(origin, dir, WALL_RUN_RANGE, { wallRunnable: true });
    if (!hit) return false;

    // Also check that this wall is roughly beside us (not in front/behind)
    const wallDir = new THREE.Vector3(0, 0, 0);
    if (side === 'right') wallDir.x = -1; else wallDir.x = 1;
    // The wall normal points away from wall, toward player
    return true;
  }

  private startWallRun(physics: PlayerPhysics, side: 'left' | 'right') {
    this.isWallRunning = true;
    this.wallSide = side;
    this.wallRunTimer = 0;
    this.wallUsed = true;
    this.gravityMultiplier = WALL_RUN_GRAVITY_FRAC;
    // Suppress any downward velocity at start
    if (physics.velocity.y < 0) physics.velocity.y *= 0.2;
  }

  private endWallRun(physics: PlayerPhysics) {
    this.isWallRunning = false;
    this.wallSide = null;
    this.gravityMultiplier = 1.0;
    // Don't set wallUsed = false here; reset on grounding
  }

  private doWallJump(physics: PlayerPhysics) {
    const away = this.wallSide === 'right' ? -1 : 1;
    physics.velocity.x = away * WALL_JUMP_AWAY;
    physics.velocity.y = WALL_JUMP_UP;
    physics.isGrounded = false;
    this.endWallRun(physics);
  }

  private updateVault(dt: number, physics: PlayerPhysics, world: CollisionWorld, input: InputSnapshot, cameraFwd?: THREE.Vector3) {
    if (this.isVaulting) {
      this.vaultTimer -= dt;
      const targetY = this.vaultTargetY;
      physics.position.y += (targetY - physics.position.y) * Math.min(1, dt * 15);
      if (this.vaultTimer <= 0) {
        this.isVaulting = false;
        physics.position.y = targetY;
      }
      return;
    }

    if (!input.vaultPressed) return;

    // Direction: prefer camera forward, fall back to velocity
    const velLen = physics.getSpeed();
    let velDir: THREE.Vector3;
    if (cameraFwd) {
      velDir = cameraFwd.clone();
      velDir.y = 0;
      velDir.normalize();
    } else if (velLen > 0.5) {
      velDir = new THREE.Vector3(physics.velocity.x, 0, physics.velocity.z).normalize();
    } else {
      return;
    }

    const origin = physics.position.clone();
    origin.y += 1.0;

    const hit = world.raycast(origin, velDir, VAULT_RANGE);
    if (!hit) return;

    // Check obstacle height
    const obstacleTop = hit.box.max.y;
    const relativeTop = obstacleTop - physics.position.y;
    if (relativeTop < 0 || relativeTop > VAULT_MAX_HEIGHT) return;

    // Vault!
    this.isVaulting = true;
    this.vaultTimer = VAULT_DURATION;
    this.vaultTargetY = obstacleTop;

    // Boost forward momentum
    physics.velocity.x *= 1.1;
    physics.velocity.z *= 1.1;
    physics.velocity.y = 2;

    this.onVault();
  }

  reset() {
    this.isWallRunning = false;
    this.wallSide = null;
    this.wallRunTimer = 0;
    this.wallUsed = false;
    this.gravityMultiplier = 1.0;
    this.isVaulting = false;
    this.vaultTimer = 0;
  }
}
