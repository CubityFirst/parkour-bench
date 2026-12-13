import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import {
  PHYSICS_CONFIG as CFG,
  PhysicsEvents,
  PlayerInputState,
  PlayerPhysicsState,
} from './PlayerPhysics';

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _wishDir = new THREE.Vector3();

/**
 * Executes one deterministic fixed-timestep physics & parkour update.
 * Handles running, sprinting, jumping (variable height, coyote time, jump buffer),
 * sliding, wall-running, vaulting, and automatic ledge recovery.
 */
export class ParkourSystem {
  public step(
    state: PlayerPhysicsState,
    input: PlayerInputState,
    world: CollisionWorld,
    dt: number,
    events: PhysicsEvents
  ): void {
    // Decrement timers
    if (state.coyoteTimer > 0) state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
    if (state.jumpBufferTimer > 0) state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
    if (state.vaultBufferTimer > 0) state.vaultBufferTimer = Math.max(0, state.vaultBufferTimer - dt);
    if (state.slideBoostCooldown > 0) state.slideBoostCooldown = Math.max(0, state.slideBoostCooldown - dt);
    if (state.wallRunCooldown > 0) state.wallRunCooldown = Math.max(0, state.wallRunCooldown - dt);

    if (input.jumpPressed) {
      state.jumpBufferTimer = CFG.JUMP_BUFFER_TIME;
    }
    if (input.vaultPressed) {
      state.vaultBufferTimer = CFG.VAULT_BUFFER_TIME;
    }

    state.getForwardVector(_fwd);
    state.getRightVector(_right);

    // -------------------------------------------------------------------------
    // 1. ACTIVE PARAMETRIC TRANSITIONS (VAULT OR LEDGE MANTLE)
    // -------------------------------------------------------------------------
    if (state.isVaulting || state.isMantling) {
      this.stepTransition(state, dt);
      return;
    }

    // Check vault availability for HUD & buffered E presses
    const vaultCandidate = !state.isSliding && !state.isWallRunning
      ? world.findVaultTarget(state.position, CFG.RADIUS, state.height, _fwd)
      : null;
    state.canVaultNow = vaultCandidate !== null;

    if (vaultCandidate && state.vaultBufferTimer > 0) {
      this.startVault(state, vaultCandidate, events);
      return;
    }

    // -------------------------------------------------------------------------
    // 2. WALL-RUNNING UPDATE
    // -------------------------------------------------------------------------
    if (state.isWallRunning) {
      this.stepWallRun(state, input, world, dt, events);
      this.updateHorizontalSpeed(state);
      return;
    }

    // Compute desired horizontal movement vector
    _wishDir.set(0, 0, 0);
    _wishDir.addScaledVector(_fwd, input.forward);
    _wishDir.addScaledVector(_right, input.right);
    const hasMoveInput = _wishDir.lengthSq() > 0.0001;
    if (hasMoveInput) _wishDir.normalize();

    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);

    // -------------------------------------------------------------------------
    // 3. SLIDING & CROUCHING STATE MANAGEMENT
    // -------------------------------------------------------------------------
    if (state.grounded) {
      if (input.slidePressed && !state.isSliding && horizSpeed >= CFG.SLIDE_MIN_SPEED) {
        this.startSlide(state, hasMoveInput ? _wishDir : _fwd, events);
      } else if (input.slideHeld && !state.isSliding && !state.isCrouching) {
        if (horizSpeed >= CFG.SLIDE_MIN_SPEED && input.sprint) {
          this.startSlide(state, hasMoveInput ? _wishDir : _fwd, events);
        } else {
          state.isCrouching = true;
          state.height = CFG.SLIDE_HEIGHT;
        }
      }
    }

    if (state.isSliding) {
      state.slideTimer += dt;
      // Apply smooth sliding friction (less friction going downhill on a ramp!)
      const ramp = world.sampleRampUnderPlayer(state.position.x, state.position.y, state.position.z, CFG.RADIUS);
      let friction = CFG.SLIDE_FRICTION;
      if (ramp) {
        const slopeAlongVel = ramp.slopeX * state.slideDir.x + ramp.slopeZ * state.slideDir.z;
        if (slopeAlongVel < -0.05) {
          // Downhill slide accelerates slightly!
          friction = -5.5 * Math.abs(slopeAlongVel);
        }
      }

      const curSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      const nextSpeed = THREE.MathUtils.clamp(curSpeed - friction * dt, 0, CFG.MAX_MOMENTUM_SPEED);

      // Gentle steering while sliding
      if (hasMoveInput) {
        state.slideDir.lerp(_wishDir, Math.min(1, dt * 1.4)).normalize();
      }
      state.velocity.x = state.slideDir.x * nextSpeed;
      state.velocity.z = state.slideDir.z * nextSpeed;

      const canStand = world.hasHeadroom(
        state.position.x,
        state.position.y,
        state.position.z,
        CFG.RADIUS,
        CFG.SLIDE_HEIGHT,
        CFG.STAND_HEIGHT
      );

      const wantsExit =
        !state.grounded ||
        (state.slideTimer >= CFG.SLIDE_MIN_DURATION && !input.slideHeld) ||
        nextSpeed <= CFG.SLIDE_END_SPEED;

      if (wantsExit) {
        state.isSliding = false;
        if (canStand && !input.slideHeld) {
          state.isCrouching = false;
          state.height = CFG.STAND_HEIGHT;
        } else {
          state.isCrouching = true;
          state.height = CFG.SLIDE_HEIGHT;
        }
      }
    } else if (state.isCrouching) {
      const canStand = world.hasHeadroom(
        state.position.x,
        state.position.y,
        state.position.z,
        CFG.RADIUS,
        CFG.SLIDE_HEIGHT,
        CFG.STAND_HEIGHT
      );
      if (!input.slideHeld && canStand) {
        state.isCrouching = false;
        state.height = CFG.STAND_HEIGHT;
      }
    }

    // -------------------------------------------------------------------------
    // 4. HORIZONTAL ACCELERATION (GROUND & AIR)
    // -------------------------------------------------------------------------
    if (!state.isSliding) {
      if (state.grounded) {
        const isSprinting = input.sprint && !state.isCrouching && input.forward > 0.1;
        const targetSpeed = state.isCrouching
          ? CFG.CROUCH_SPEED
          : isSprinting
            ? CFG.SPRINT_SPEED
            : CFG.WALK_SPEED;

        if (hasMoveInput) {
          const currentSpeed = Math.hypot(state.velocity.x, state.velocity.z);
          // Preserve extra momentum smoothly above target speed when moving in the same direction
          let effectiveTarget: number = targetSpeed;
          if (currentSpeed > targetSpeed) {
            const aligned =
              (state.velocity.x * _wishDir.x + state.velocity.z * _wishDir.z) / Math.max(0.001, currentSpeed);
            if (aligned > 0.7) {
              effectiveTarget = Math.max(targetSpeed, currentSpeed - 9.0 * dt);
            }
          }

          const targetVx = _wishDir.x * effectiveTarget;
          const targetVz = _wishDir.z * effectiveTarget;
          const dvx = targetVx - state.velocity.x;
          const dvz = targetVz - state.velocity.z;
          const dvLen = Math.hypot(dvx, dvz);

          const accel =
            isSprinting && currentSpeed >= CFG.WALK_SPEED - 0.1
              ? CFG.SPRINT_RAMP_ACCEL
              : CFG.GROUND_ACCEL;
          const maxStep = accel * dt;

          if (dvLen <= maxStep || dvLen < 0.0001) {
            state.velocity.x = targetVx;
            state.velocity.z = targetVz;
          } else {
            state.velocity.x += (dvx / dvLen) * maxStep;
            state.velocity.z += (dvz / dvLen) * maxStep;
          }
        } else {
          // Crisp athletic stopping friction
          const speed = Math.hypot(state.velocity.x, state.velocity.z);
          const drop = CFG.GROUND_DECEL * dt;
          const next = Math.max(0, speed - drop);
          if (speed > 0.0001) {
            state.velocity.x *= next / speed;
            state.velocity.z *= next / speed;
          } else {
            state.velocity.x = 0;
            state.velocity.z = 0;
          }
        }
      } else if (hasMoveInput) {
        // Responsive but controlled air steering without violating momentum
        const curHoriz = Math.hypot(state.velocity.x, state.velocity.z);
        const capSpeed = Math.max(curHoriz, input.sprint ? CFG.SPRINT_SPEED : CFG.WALK_SPEED);
        state.velocity.x += _wishDir.x * CFG.AIR_ACCEL * dt;
        state.velocity.z += _wishDir.z * CFG.AIR_ACCEL * dt;
        const newHoriz = Math.hypot(state.velocity.x, state.velocity.z);
        if (newHoriz > capSpeed && newHoriz > 0.001) {
          const scale = capSpeed / newHoriz;
          state.velocity.x *= scale;
          state.velocity.z *= scale;
        }
      } else {
        // Minimal air drag
        const drag = Math.max(0, 1 - CFG.AIR_DRAG * dt);
        state.velocity.x *= drag;
        state.velocity.z *= drag;
      }
    }

    // -------------------------------------------------------------------------
    // 5. JUMPING (COYOTE TIME + JUMP BUFFER + SLIDE JUMP + LAUNCH RAMP BOOST)
    // -------------------------------------------------------------------------
    const canJump = state.grounded || state.coyoteTimer > 0;
    if (state.jumpBufferTimer > 0 && canJump) {
      const canStandForJump =
        state.height >= CFG.STAND_HEIGHT - 0.05 ||
        world.hasHeadroom(
          state.position.x,
          state.position.y,
          state.position.z,
          CFG.RADIUS,
          state.height,
          CFG.STAND_HEIGHT
        );

      if (canStandForJump) {
        const launchBoost = state.onLaunchPad;
        state.velocity.y = launchBoost ? CFG.LAUNCH_PAD_JUMP_VELOCITY : CFG.JUMP_VELOCITY;

        // Preserve and lightly boost forward momentum on launch ramps or slide-jumps
        const curSpeed = Math.hypot(state.velocity.x, state.velocity.z);
        if (launchBoost && curSpeed > 3.5) {
          const boosted = Math.max(curSpeed, CFG.LAUNCH_PAD_MIN_SPEED);
          state.velocity.x = (state.velocity.x / curSpeed) * boosted;
          state.velocity.z = (state.velocity.z / curSpeed) * boosted;
        } else if (state.isSliding && curSpeed > 5.0) {
          const boosted = Math.min(CFG.MAX_MOMENTUM_SPEED, curSpeed + 0.8);
          state.velocity.x = (state.velocity.x / curSpeed) * boosted;
          state.velocity.z = (state.velocity.z / curSpeed) * boosted;
        }

        state.grounded = false;
        state.onLaunchPad = false;
        state.coyoteTimer = 0;
        state.jumpBufferTimer = 0;
        state.isSliding = false;
        state.isCrouching = false;
        state.height = CFG.STAND_HEIGHT;
        events.jumped = true;
      }
    }

    // -------------------------------------------------------------------------
    // 6. GRAVITY (VARIABLE JUMP HEIGHT)
    // -------------------------------------------------------------------------
    if (!state.grounded) {
      let gravity = CFG.GRAVITY;
      // Releasing Space early while rising creates snappy variable jump height
      if (state.velocity.y > 3.2 && !input.jumpHeld) {
        gravity *= CFG.JUMP_CUT_GRAVITY_MULT;
      }
      state.velocity.y -= gravity * dt;
      state.velocity.y = Math.max(state.velocity.y, -48);
    } else {
      // Gentle downward stick force on flat/downhill ground
      state.velocity.y = Math.min(state.velocity.y, -0.15);
    }

    // -------------------------------------------------------------------------
    // 7. INTEGRATE & RESOLVE WORLD COLLISION
    // -------------------------------------------------------------------------
    const wasGrounded = state.grounded;
    const preLandVy = state.velocity.y;
    const prevX = state.position.x;
    const prevZ = state.position.z;

    const col = world.moveAndCollide(
      state.position,
      state.velocity,
      CFG.RADIUS,
      state.height,
      dt,
      wasGrounded
    );

    state.grounded = col.grounded;
    state.onLaunchPad = col.onLaunchPad;

    if (state.grounded) {
      state.coyoteTimer = CFG.COYOTE_TIME;
      state.lastWallId = null;
      if (!wasGrounded && state.airTime > 0.08) {
        events.landed = true;
        events.landingSpeed = Math.abs(preLandVy);
      }
      state.airTime = 0;

      // Footstep distance accumulator
      if (!state.isSliding) {
        const moved = Math.hypot(state.position.x - prevX, state.position.z - prevZ);
        state.stepDistanceAccum += moved;
        const stepStride = input.sprint ? 2.65 : 2.15;
        if (state.stepDistanceAccum >= stepStride) {
          state.stepDistanceAccum = 0;
          events.footstep = true;
        }
      }
    } else {
      state.airTime += dt;

      // -----------------------------------------------------------------------
      // 8. AIRBORNE WALL-RUN & LEDGE RECOVERY DETECTION
      // -----------------------------------------------------------------------
      const airHorizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      if (
        state.wallRunCooldown <= 0 &&
        input.forward > 0.1 &&
        airHorizSpeed >= CFG.WALLRUN_MIN_SPEED &&
        state.velocity.y > -10.5
      ) {
        const wallHit = world.findWallRunSurface(
          state.position,
          CFG.RADIUS,
          state.height,
          _fwd,
          state.lastWallId
        );
        if (wallHit) {
          this.startWallRun(state, wallHit, events);
          this.updateHorizontalSpeed(state);
          return;
        }
      }

      // Automatic Ledge Recovery (Mantle) when near rooftop lip & moving forward
      if (
        (input.forward > 0.1 || input.jumpHeld) &&
        state.velocity.y <= 3.6 &&
        state.velocity.y >= -18.0
      ) {
        const ledge = world.findLedgeTarget(state.position, CFG.RADIUS, state.height, _fwd);
        if (ledge) {
          this.startMantle(state, ledge, events);
          return;
        }
      }
    }

    this.updateHorizontalSpeed(state);
    this.updateActionState(state, input);
  }

  private startSlide(state: PlayerPhysicsState, dir: THREE.Vector3, events: PhysicsEvents): void {
    state.isSliding = true;
    state.isCrouching = true;
    state.slideTimer = 0;
    state.height = CFG.SLIDE_HEIGHT;

    const curSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    if (curSpeed > 0.5) {
      state.slideDir.set(state.velocity.x / curSpeed, 0, state.velocity.z / curSpeed);
    } else {
      state.slideDir.copy(dir).normalize();
    }

    if (state.slideBoostCooldown <= 0) {
      const boosted = Math.min(CFG.MAX_MOMENTUM_SPEED, Math.max(curSpeed + CFG.SLIDE_IMPULSE, 9.2));
      state.velocity.x = state.slideDir.x * boosted;
      state.velocity.z = state.slideDir.z * boosted;
      state.slideBoostCooldown = CFG.SLIDE_BOOST_COOLDOWN;
    }

    events.slideStarted = true;
  }

  private startWallRun(
    state: PlayerPhysicsState,
    hit: {
      wallId: string;
      side: 'left' | 'right';
      normal: THREE.Vector3;
      tangent: THREE.Vector3;
    },
    events: PhysicsEvents
  ): void {
    state.isWallRunning = true;
    state.wallRunSide = hit.side;
    state.wallRunTimer = 0;
    state.activeWallId = hit.wallId;
    state.wallNormal.copy(hit.normal);
    state.wallTangent.copy(hit.tangent);
    state.grounded = false;
    state.isSliding = false;
    state.isCrouching = false;
    state.height = CFG.STAND_HEIGHT;
    state.stepDistanceAccum = 0;

    // Smooth entry speed & gentle upward arc along wall
    const curHoriz = Math.hypot(state.velocity.x, state.velocity.z);
    const runSpeed = Math.max(curHoriz, CFG.WALLRUN_SPEED);
    state.velocity.x = state.wallTangent.x * runSpeed;
    state.velocity.z = state.wallTangent.z * runSpeed;
    state.velocity.y = Math.max(state.velocity.y * 0.35, 2.0);
    state.actionState = 'wallrun';
    events.wallRunStarted = true;
  }

  private stepWallRun(
    state: PlayerPhysicsState,
    input: PlayerInputState,
    world: CollisionWorld,
    dt: number,
    events: PhysicsEvents
  ): void {
    state.wallRunTimer += dt;
    state.actionState = 'wallrun';

    // Wall-jump on Space press (or buffered Space)
    if (state.jumpBufferTimer > 0) {
      state.jumpBufferTimer = 0;
      state.isWallRunning = false;
      state.lastWallId = state.activeWallId;
      state.activeWallId = null;
      state.wallRunCooldown = CFG.WALLRUN_COOLDOWN;

      state.velocity.set(
        state.wallTangent.x * CFG.WALLJUMP_FORWARD + state.wallNormal.x * CFG.WALLJUMP_AWAY,
        CFG.WALLJUMP_UP,
        state.wallTangent.z * CFG.WALLJUMP_FORWARD + state.wallNormal.z * CFG.WALLJUMP_AWAY
      );
      events.wallJumped = true;
      return;
    }

    // Check duration limit or player stopping forward input
    const expired = state.wallRunTimer >= CFG.WALLRUN_MAX_DURATION || input.forward < -0.1;

    // Re-check that the runnable wall is still beside the player
    const wallCheck = world.findWallRunSurface(
      state.position,
      CFG.RADIUS + 0.12,
      state.height,
      state.wallTangent,
      null
    );

    if (expired || !wallCheck || wallCheck.wallId !== state.activeWallId) {
      state.isWallRunning = false;
      state.lastWallId = state.activeWallId;
      state.activeWallId = null;
      state.wallRunCooldown = CFG.WALLRUN_COOLDOWN;
      // Give a tiny outward push so player clears the wall cleanly
      state.velocity.x += state.wallNormal.x * 1.4;
      state.velocity.z += state.wallNormal.z * 1.4;
      return;
    }

    // Apply reduced wall-run gravity & maintain crisp tangent speed
    state.velocity.y -= CFG.WALLRUN_GRAVITY * dt;
    state.velocity.y = Math.max(state.velocity.y, -2.2);

    const targetSpeed = Math.max(Math.hypot(state.velocity.x, state.velocity.z), CFG.WALLRUN_SPEED);
    state.velocity.x = state.wallTangent.x * targetSpeed - state.wallNormal.x * 0.6;
    state.velocity.z = state.wallTangent.z * targetSpeed - state.wallNormal.z * 0.6;

    const prevX = state.position.x;
    const prevZ = state.position.z;

    const col = world.moveAndCollide(state.position, state.velocity, CFG.RADIUS, state.height, dt, false);

    // Rapid rhythmic footsteps along wall
    const moved = Math.hypot(state.position.x - prevX, state.position.z - prevZ);
    state.stepDistanceAccum += moved;
    if (state.stepDistanceAccum >= 1.9) {
      state.stepDistanceAccum = 0;
      events.footstep = true;
      events.isWallRunStep = true;
    }

    if (col.grounded) {
      state.isWallRunning = false;
      state.activeWallId = null;
      state.lastWallId = null;
      state.grounded = true;
    }
  }

  private startVault(
    state: PlayerPhysicsState,
    candidate: { targetPos: THREE.Vector3; apexY: number; forward: THREE.Vector3 },
    events: PhysicsEvents
  ): void {
    state.isVaulting = true;
    state.isMantling = false;
    state.isSliding = false;
    state.isCrouching = false;
    state.height = CFG.STAND_HEIGHT;
    state.vaultBufferTimer = 0;
    state.jumpBufferTimer = 0;

    state.transitionTimer = 0;
    state.transitionDuration = CFG.VAULT_DURATION;
    state.transitionStart.copy(state.position);
    state.transitionEnd.copy(candidate.targetPos);
    state.transitionApexY = candidate.apexY;
    state.transitionForward.copy(candidate.forward);
    const curSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    state.transitionExitSpeed = Math.max(curSpeed, 10.4);
    state.actionState = 'vault';
    events.vaultStarted = true;
  }

  private startMantle(
    state: PlayerPhysicsState,
    candidate: { targetPos: THREE.Vector3; ledgeY: number; forward: THREE.Vector3 },
    events: PhysicsEvents
  ): void {
    state.isMantling = true;
    state.isVaulting = false;
    state.isSliding = false;
    state.isCrouching = false;
    state.isWallRunning = false;
    state.height = CFG.STAND_HEIGHT;
    state.jumpBufferTimer = 0;

    state.transitionTimer = 0;
    state.transitionDuration = CFG.MANTLE_DURATION;
    state.transitionStart.copy(state.position);
    state.transitionEnd.copy(candidate.targetPos);
    state.transitionApexY = candidate.ledgeY + 0.12;
    state.transitionForward.copy(candidate.forward);
    state.transitionExitSpeed = Math.max(5.5, Math.min(Math.hypot(state.velocity.x, state.velocity.z), 8.5));
    state.actionState = 'mantle';
    events.mantleStarted = true;
  }

  private stepTransition(state: PlayerPhysicsState, dt: number): void {
    state.transitionTimer += dt;
    const t = Math.min(1, state.transitionTimer / state.transitionDuration);
    // Smooth ease-out curve horizontally, crisp parabolic lift vertically
    const smoothT = t * t * (3 - 2 * t);

    if (state.isVaulting) {
      state.position.x = THREE.MathUtils.lerp(state.transitionStart.x, state.transitionEnd.x, smoothT);
      state.position.z = THREE.MathUtils.lerp(state.transitionStart.z, state.transitionEnd.z, smoothT);
      const baseY = THREE.MathUtils.lerp(state.transitionStart.y, state.transitionEnd.y, smoothT);
      const arcBoost = Math.sin(t * Math.PI) * Math.max(0.25, state.transitionApexY - baseY);
      state.position.y = baseY + arcBoost;
    } else {
      // Mantle: lift up vertically first, then step cleanly forward onto the ledge
      const yT = Math.min(1, t * 1.45);
      const xzT = Math.max(0, (t - 0.25) / 0.75);
      state.position.y = THREE.MathUtils.lerp(
        state.transitionStart.y,
        state.transitionEnd.y,
        1 - Math.pow(1 - yT, 3)
      );
      state.position.x = THREE.MathUtils.lerp(state.transitionStart.x, state.transitionEnd.x, xzT);
      state.position.z = THREE.MathUtils.lerp(state.transitionStart.z, state.transitionEnd.z, xzT);
    }

    state.horizontalSpeed = state.transitionExitSpeed;

    if (t >= 1) {
      const wasVault = state.isVaulting;
      state.isVaulting = false;
      state.isMantling = false;
      state.position.copy(state.transitionEnd);
      state.velocity.set(
        state.transitionForward.x * state.transitionExitSpeed,
        wasVault ? -0.5 : 0,
        state.transitionForward.z * state.transitionExitSpeed
      );
      state.grounded = true;
      state.coyoteTimer = CFG.COYOTE_TIME;
      state.lastWallId = null;
    }
  }

  private updateHorizontalSpeed(state: PlayerPhysicsState): void {
    state.horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
  }

  private updateActionState(state: PlayerPhysicsState, input: PlayerInputState): void {
    if (state.isVaulting) state.actionState = 'vault';
    else if (state.isMantling) state.actionState = 'mantle';
    else if (state.isWallRunning) state.actionState = 'wallrun';
    else if (state.isSliding) state.actionState = 'slide';
    else if (!state.grounded) state.actionState = 'air';
    else if (state.isCrouching) state.actionState = 'crouch';
    else if (state.horizontalSpeed > CFG.WALK_SPEED + 1.2 && input.sprint) state.actionState = 'sprint';
    else if (state.horizontalSpeed > 0.35) state.actionState = 'walk';
    else state.actionState = 'idle';
  }
}
