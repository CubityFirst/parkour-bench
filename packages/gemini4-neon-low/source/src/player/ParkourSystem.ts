import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import {
  COYOTE_TIME,
  GRAVITY,
  JUMP_BUFFER_TIME,
  JUMP_VELOCITY,
  moveAndCollide,
  PLAYER_RADIUS,
  PlayerState,
  SLIDING_HEIGHT,
  SPRINT_SPEED,
  STANDING_HEIGHT,
  WALK_SPEED,
} from './PlayerPhysics';

export interface PlayerInput {
  forward: number; // -1 to 1
  right: number; // -1 to 1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  jumpReleased: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface ParkourEvents {
  jumped: boolean;
  landedSpeed: number;
  slideStarted: boolean;
  vaultStarted: boolean;
  mantleStarted: boolean;
  wallRunStarted: boolean;
}

export class ParkourSystem {
  private forwardVec = new THREE.Vector3();
  private rightVec = new THREE.Vector3();
  private wishDir = new THREE.Vector3();

  public update(
    state: PlayerState,
    input: PlayerInput,
    world: CollisionWorld,
    dt: number
  ): ParkourEvents {
    const events: ParkourEvents = {
      jumped: false,
      landedSpeed: 0,
      slideStarted: false,
      vaultStarted: false,
      mantleStarted: false,
      wallRunStarted: false,
    };

    // Compute horizontal basis from yaw
    this.forwardVec.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
    this.rightVec.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw)).normalize();

    this.wishDir
      .set(0, 0, 0)
      .addScaledVector(this.forwardVec, input.forward)
      .addScaledVector(this.rightVec, input.right);
    if (this.wishDir.lengthSq() > 0) this.wishDir.normalize();

    // Update timers
    if (state.wallRunCooldown > 0) state.wallRunCooldown = Math.max(0, state.wallRunCooldown - dt);
    if (input.jumpPressed) {
      state.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else if (state.jumpBufferTimer > 0) {
      state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
    }

    // --- 1. Active Vault Interpolation ---
    if (state.vaulting) {
      state.vaultTimer += dt;
      const t = Math.min(1, state.vaultTimer / state.vaultDuration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      state.position.lerpVectors(state.vaultStart, state.vaultEnd, ease);
      // Slight upward arc over obstacle
      state.position.y += Math.sin(t * Math.PI) * 0.35;

      if (t >= 1) {
        state.vaulting = false;
        // Preserve forward momentum after vault
        const postSpeed = Math.max(state.horizontalSpeed, SPRINT_SPEED * 0.92);
        state.velocity.set(this.forwardVec.x * postSpeed, 1.2, this.forwardVec.z * postSpeed);
      }
      state.horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      return events;
    }

    // --- 2. Active Ledge Mantle Interpolation ---
    if (state.mantling) {
      state.mantleTimer += dt;
      const t = Math.min(1, state.mantleTimer / state.mantleDuration);
      const ease = 1 - Math.pow(1 - t, 3);
      state.position.lerpVectors(state.mantleStart, state.mantleEnd, ease);

      if (t >= 1) {
        state.mantling = false;
        state.grounded = true;
        state.velocity.set(this.forwardVec.x * 4.5, 0, this.forwardVec.z * 4.5);
      }
      state.horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      return events;
    }

    // --- 3. Trigger Vault (E key) ---
    if (input.vaultPressed && !state.sliding && !state.wallRunning) {
      const vault = world.findVaultTarget(state.position, this.forwardVec, PLAYER_RADIUS);
      if (vault) {
        state.vaulting = true;
        state.vaultTimer = 0;
        state.vaultStart.copy(state.position);
        state.vaultEnd.copy(vault.targetPos);
        state.grounded = false;
        events.vaultStarted = true;
        return events;
      }
    }

    // --- 4. Sliding ---
    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    if (
      !state.sliding &&
      state.grounded &&
      (input.slidePressed || (input.slideHeld && horizSpeed > 7.0)) &&
      horizSpeed > 4.5
    ) {
      state.sliding = true;
      state.slideTimer = 0.85;
      state.height = SLIDING_HEIGHT;
      // Boost initial slide momentum
      const dirX = state.velocity.x / (horizSpeed || 1);
      const dirZ = state.velocity.z / (horizSpeed || 1);
      const boostSpeed = Math.max(horizSpeed * 1.12, 11.8);
      state.velocity.x = dirX * boostSpeed;
      state.velocity.z = dirZ * boostSpeed;
      events.slideStarted = true;
    }

    if (state.sliding) {
      state.slideTimer -= dt;
      const canStand = !world.overlapsPlayer(
        state.position,
        PLAYER_RADIUS * 0.95,
        STANDING_HEIGHT
      );
      const wantsEnd = !input.slideHeld && state.slideTimer <= 0.45;
      const tooSlow = horizSpeed < 3.6;

      if ((state.slideTimer <= 0 || wantsEnd || tooSlow || !state.grounded) && canStand) {
        state.sliding = false;
        state.height = STANDING_HEIGHT;
      }
    }

    // --- 5. Wall Running ---
    if (state.grounded) {
      state.wallRunning = false;
      state.wallRunSide = null;
      state.lastWallId = null;
      state.coyoteTimer = COYOTE_TIME;
    } else {
      state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);

      if (!state.wallRunning && state.wallRunCooldown <= 0 && input.forward > 0.2 && horizSpeed >= 4.5) {
        const hit = world.findRunnableWall(
          state.position,
          this.rightVec,
          PLAYER_RADIUS,
          state.height,
          0.55,
          state.lastWallId
        );
        if (hit && state.velocity.y > -9.5) {
          state.wallRunning = true;
          state.wallRunSide = hit.side;
          state.wallRunNormal.copy(hit.normal);
          state.wallRunTimer = 1.45;
          state.lastWallId = hit.collider.id;
          // Gentle upward lift on attach so it feels athletic
          state.velocity.y = Math.max(state.velocity.y * 0.35, 1.4);
          events.wallRunStarted = true;
        }
      }
    }

    if (state.wallRunning) {
      state.wallRunTimer -= dt;
      const hit = world.findRunnableWall(
        state.position,
        this.rightVec,
        PLAYER_RADIUS,
        state.height,
        0.75,
        null
      );

      if (!hit || state.wallRunTimer <= 0 || input.forward <= 0) {
        state.wallRunning = false;
        state.wallRunSide = null;
        state.wallRunCooldown = 0.28;
      } else {
        // Compute tangent along the wall in the player's forward direction
        const tangent = new THREE.Vector3(-hit.normal.z, 0, hit.normal.x);
        if (tangent.dot(this.forwardVec) < 0) tangent.negate();

        const runSpeed = Math.max(horizSpeed, SPRINT_SPEED);
        state.velocity.x = tangent.x * runSpeed;
        state.velocity.z = tangent.z * runSpeed;
        // Reduced gravity on wall
        state.velocity.y -= 4.2 * dt;
        if (state.velocity.y < -1.8) state.velocity.y = -1.8;

        // Wall jump!
        if (state.jumpBufferTimer > 0) {
          state.wallRunning = false;
          state.wallRunSide = null;
          state.wallRunCooldown = 0.32;
          state.jumpBufferTimer = 0;

          state.velocity.x = tangent.x * (runSpeed * 0.95) + hit.normal.x * 6.2;
          state.velocity.z = tangent.z * (runSpeed * 0.95) + hit.normal.z * 6.2;
          state.velocity.y = JUMP_VELOCITY * 1.02;
          events.jumped = true;
        }
      }
    }

    // --- 6. Standard Ground & Air Acceleration ---
    if (!state.wallRunning) {
      if (state.sliding) {
        // Gradual slide friction + slight steering
        const friction = 5.2;
        const speed = Math.hypot(state.velocity.x, state.velocity.z);
        if (speed > 0.01) {
          const drop = friction * dt;
          const newSpeed = Math.max(3.2, speed - drop);
          state.velocity.x = (state.velocity.x / speed) * newSpeed;
          state.velocity.z = (state.velocity.z / speed) * newSpeed;
        }
        state.velocity.x += this.wishDir.x * 6.0 * dt;
        state.velocity.z += this.wishDir.z * 6.0 * dt;
      } else if (state.grounded) {
        state.sprinting = input.sprint && input.forward > 0.1;
        const targetSpeed = state.sprinting ? SPRINT_SPEED : WALK_SPEED;
        const targetVx = this.wishDir.x * targetSpeed;
        const targetVz = this.wishDir.z * targetSpeed;
        const accel = this.wishDir.lengthSq() > 0 ? 14.0 : 12.0;

        state.velocity.x = THREE.MathUtils.lerp(state.velocity.x, targetVx, Math.min(1, accel * dt));
        state.velocity.z = THREE.MathUtils.lerp(state.velocity.z, targetVz, Math.min(1, accel * dt));
      } else {
        // Air movement: preserve momentum, allow subtle air steering
        const airAccel = 16.0;
        const maxAirSpeed = Math.max(horizSpeed, SPRINT_SPEED);
        state.velocity.x += this.wishDir.x * airAccel * dt;
        state.velocity.z += this.wishDir.z * airAccel * dt;

        const newHoriz = Math.hypot(state.velocity.x, state.velocity.z);
        if (newHoriz > maxAirSpeed) {
          const scale = maxAirSpeed / newHoriz;
          state.velocity.x *= scale;
          state.velocity.z *= scale;
        }
      }

      // --- 7. Jumping (with Coyote Time & Jump Buffer) ---
      if (state.jumpBufferTimer > 0 && (state.grounded || state.coyoteTimer > 0)) {
        const canStand = !world.overlapsPlayer(
          state.position,
          PLAYER_RADIUS * 0.95,
          STANDING_HEIGHT
        );
        if (!state.sliding || canStand) {
          state.sliding = false;
          state.height = STANDING_HEIGHT;
          state.grounded = false;
          state.coyoteTimer = 0;
          state.jumpBufferTimer = 0;
          state.velocity.y = JUMP_VELOCITY;
          events.jumped = true;
        }
      }

      // Variable jump height when releasing Space early
      if (input.jumpReleased && state.velocity.y > 2.5) {
        state.velocity.y *= 0.55;
      }

      // Gravity
      state.velocity.y -= GRAVITY * dt;
      if (state.velocity.y < -38) state.velocity.y = -38;
    }

    // --- 8. Move & Resolve Collisions ---
    const { landedSpeed } = moveAndCollide(state, world, dt);
    events.landedSpeed = landedSpeed;
    if (landedSpeed > 3.0) {
      state.landingImpact = Math.min(1, landedSpeed / 14.0);
    }

    // --- 9. Ledge Recovery (Automatic Mantle when near rooftop edge while airborne) ---
    if (!state.grounded && !state.wallRunning && input.forward > 0.2 && state.velocity.y < 3.5) {
      const ledge = world.findLedgeTarget(
        state.position,
        this.forwardVec,
        PLAYER_RADIUS,
        STANDING_HEIGHT
      );
      if (ledge) {
        state.mantling = true;
        state.mantleTimer = 0;
        state.mantleStart.copy(state.position);
        state.mantleEnd.copy(ledge);
        state.velocity.set(0, 0, 0);
        events.mantleStarted = true;
      }
    }

    state.horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    return events;
  }
}
