import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from './FirstPersonCamera';
import { PlayerBody } from './PlayerBody';
import { ParkourSystem } from './ParkourSystem';
import {
  COYOTE_TIME,
  createInitialKinematics,
  EYE_SLIDE_OFFSET,
  EYE_STAND_OFFSET,
  GRAVITY,
  JUMP_BUFFER_TIME,
  JUMP_VELOCITY,
  moveAndCollide,
  PLAYER_RADIUS,
  PLAYER_SLIDE_HEIGHT,
  PLAYER_STAND_HEIGHT,
  PlayerKinematics,
  SLIDE_FRICTION,
  SLIDE_INITIAL_BOOST,
  SLIDE_MIN_DURATION,
  SPRINT_SPEED,
  WALK_SPEED,
  WALL_RUN_GRAVITY_SCALE,
  WALL_RUN_MAX_TIME,
} from './PlayerPhysics';

export interface PlayerHudSnapshot {
  speed: number;
  canVault: boolean;
  isVaultMantle: boolean;
  isSliding: boolean;
  isWallRunning: boolean;
  grounded: boolean;
}

export class PlayerController {
  readonly kinematics: PlayerKinematics;
  readonly parkour: ParkourSystem;
  readonly fpCamera: FirstPersonCamera;
  readonly body: PlayerBody;

  private readonly keys = new Set<string>();
  private jumpHeld = false;
  private slideHeld = false;
  private vaultQueued = false;
  private stepAccum = 0;

  constructor(
    aspect: number,
    private readonly audio: AudioManager
  ) {
    this.kinematics = createInitialKinematics(0, 0, 0);
    this.parkour = new ParkourSystem();
    this.fpCamera = new FirstPersonCamera(aspect);
    this.body = new PlayerBody(this.fpCamera.camera);
  }

  respawn(x: number, y: number, z: number, yaw = 0): void {
    this.kinematics.x = x;
    this.kinematics.y = y;
    this.kinematics.z = z;
    this.kinematics.vx = 0;
    this.kinematics.vy = 0;
    this.kinematics.vz = 0;
    this.kinematics.height = PLAYER_STAND_HEIGHT;
    this.kinematics.grounded = false;
    this.kinematics.wasGrounded = false;
    this.kinematics.coyoteTimer = 0;
    this.kinematics.jumpBufferTimer = 0;
    this.kinematics.lastLandingSpeed = 0;
    this.parkour.reset();
    this.fpCamera.resetLook(yaw, -0.05);
    this.vaultQueued = false;
    this.stepAccum = 0;
  }

  clearInput(): void {
    this.keys.clear();
    this.jumpHeld = false;
    this.slideHeld = false;
    this.vaultQueued = false;
  }

  onKeyDown(code: string): void {
    const firstPress = !this.keys.has(code);
    this.keys.add(code);

    if (code === 'Space' && firstPress) {
      this.jumpHeld = true;
      this.kinematics.jumpBufferTimer = JUMP_BUFFER_TIME;
    }
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
      this.slideHeld = true;
    }
    if (code === 'KeyE' && firstPress) {
      this.vaultQueued = true;
    }
  }

  onKeyUp(code: string): void {
    this.keys.delete(code);
    if (code === 'Space') {
      this.jumpHeld = false;
      // Variable jump height: release early to shorten jump arc
      if (this.kinematics.vy > 4.2 && !this.parkour.isWallRunning) {
        this.kinematics.vy *= 0.62;
      }
    }
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
      this.slideHeld = false;
    }
  }

  onMouseMove(dx: number, dy: number, sensitivity: number): void {
    this.fpCamera.applyMouseDelta(dx, dy, sensitivity);
  }

  fixedUpdate(
    world: CollisionWorld,
    dt: number,
    reduceMotion: boolean
  ): PlayerHudSnapshot {
    const k = this.kinematics;
    const p = this.parkour;

    if (p.wallJumpCooldown > 0) p.wallJumpCooldown -= dt;

    // Input axes
    const moveFwd = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const moveRight = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    const fwdX = -Math.sin(this.fpCamera.yaw);
    const fwdZ = -Math.cos(this.fpCamera.yaw);
    const rightX = Math.cos(this.fpCamera.yaw);
    const rightZ = -Math.sin(this.fpCamera.yaw);

    let wishX = fwdX * moveFwd + rightX * moveRight;
    let wishZ = fwdZ * moveFwd + rightZ * moveRight;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.001) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    // Active vault / mantle overrides normal physics
    if (p.activeVault) {
      p.updateVault(k, dt);
      this.audio.updateSlide(false);
      this.fpCamera.update(
        k.x,
        k.y,
        k.z,
        {
          speed: Math.hypot(k.vx, k.vz),
          maxSprintSpeed: SPRINT_SPEED,
          grounded: false,
          strafeInput: 0,
          isSliding: false,
          isWallRunning: false,
          wallRunSide: 1,
          isVaulting: true,
          vaultIsMantle: p.activeVault?.isMantle ?? false,
          eyeOffset: EYE_STAND_OFFSET,
          reduceMotion,
        },
        dt
      );
      this.body.update(dt, Math.hypot(k.vx, k.vz), false, false, true, false, this.fpCamera.pitch);
      return {
        speed: Math.hypot(k.vx, k.vz),
        canVault: false,
        isVaultMantle: false,
        isSliding: false,
        isWallRunning: false,
        grounded: false,
      };
    }

    // Timers
    if (k.grounded) {
      k.coyoteTimer = COYOTE_TIME;
      p.lastWallBox = null;
    } else {
      k.coyoteTimer = Math.max(0, k.coyoteTimer - dt);
    }
    if (k.jumpBufferTimer > 0) {
      k.jumpBufferTimer = Math.max(0, k.jumpBufferTimer - dt);
    }

    // Detect vaultable obstacle or mantle ledge ahead
    const vaultTarget = p.findVaultTarget(k, world, this.fpCamera.yaw, !k.grounded);
    p.availableVault = vaultTarget;

    if (this.vaultQueued) {
      this.vaultQueued = false;
      if (vaultTarget) {
        p.startVault(k, vaultTarget, this.fpCamera.yaw, Math.hypot(k.vx, k.vz));
        this.fpCamera.triggerVault();
        this.audio.playJump(1.15);
      }
    } else if (
      vaultTarget &&
      vaultTarget.isMantle &&
      !k.grounded &&
      !p.isWallRunning &&
      moveFwd > 0 &&
      k.vy < 3.5 &&
      k.vy > -10
    ) {
      // Forgiving automatic ledge recovery when moving straight into a rooftop lip
      p.startVault(k, vaultTarget, this.fpCamera.yaw, Math.hypot(k.vx, k.vz));
      this.fpCamera.triggerVault();
      this.audio.playJump(0.95);
    }

    // Sliding logic
    const horizSpeed = Math.hypot(k.vx, k.vz);
    if (this.slideHeld && k.grounded && !p.isSliding && horizSpeed > 5.0) {
      p.isSliding = true;
      p.slideTime = 0;
      const spd = Math.max(horizSpeed, sprinting ? SLIDE_INITIAL_BOOST : horizSpeed + 1.4);
      const dirLen = Math.max(0.001, horizSpeed);
      p.slideDirX = k.vx / dirLen;
      p.slideDirZ = k.vz / dirLen;
      k.vx = p.slideDirX * spd;
      k.vz = p.slideDirZ * spd;
      k.height = PLAYER_SLIDE_HEIGHT;
    }

    if (p.isSliding) {
      p.slideTime += dt;
      // Apply gradual slide friction
      const s = Math.hypot(k.vx, k.vz);
      const nextS = Math.max(0, s - SLIDE_FRICTION * dt);
      if (s > 0.001) {
        k.vx = (k.vx / s) * nextS;
        k.vz = (k.vz / s) * nextS;
      }

      const wantExit = (!this.slideHeld && p.slideTime >= SLIDE_MIN_DURATION) || nextS < 2.2;
      if (wantExit) {
        const hasHeadroom = !world.overlapsSolid(
          k.x,
          k.y,
          k.z,
          PLAYER_RADIUS * 0.9,
          PLAYER_STAND_HEIGHT
        );
        if (hasHeadroom) {
          p.isSliding = false;
          k.height = PLAYER_STAND_HEIGHT;
        }
      }
    }

    // Wall-running detection & physics
    if (!p.isWallRunning && !k.grounded && !p.isSliding) {
      const candidate = p.findWallRunCandidate(k, world, this.fpCamera.yaw);
      if (candidate && (moveFwd > 0 || Math.hypot(k.vx, k.vz) > 7.5)) {
        p.isWallRunning = true;
        p.wallRunSide = candidate.side;
        p.wallRunTimer = 0;
        p.wallRunNormalX = candidate.normalX;
        p.wallRunNormalZ = candidate.normalZ;
        p.lastWallBox = candidate.box;
        // Slight upward catch on entry
        if (k.vy < 1.2) k.vy = 1.6;
        // Project momentum along wall tangent for silky wall-run glide
        const dot = k.vx * candidate.normalX + k.vz * candidate.normalZ;
        k.vx -= dot * candidate.normalX;
        k.vz -= dot * candidate.normalZ;
        const wSpd = Math.hypot(k.vx, k.vz);
        if (wSpd < 11.4 && wSpd > 0.1) {
          const boost = 11.4 / wSpd;
          k.vx *= boost;
          k.vz *= boost;
        }
      }
    }

    if (p.isWallRunning) {
      p.wallRunTimer += dt;
      // Still near a wall-run panel?
      const stillNear = p.lastWallBox
        ? this.isStillNearWall(k, p.lastWallBox)
        : false;
      if (!stillNear || p.wallRunTimer >= WALL_RUN_MAX_TIME || k.grounded) {
        p.isWallRunning = false;
      } else {
        // Gravity drastically reduced while running on wall
        k.vy -= GRAVITY * WALL_RUN_GRAVITY_SCALE * dt;
        if (k.vy < -2.6) k.vy = -2.6;
      }
    }

    // Standard horizontal acceleration / steering
    if (!p.isSliding && !p.isWallRunning) {
      const targetSpeed = sprinting ? SPRINT_SPEED : WALK_SPEED;
      const accel = k.grounded ? 52 : 17;
      const decel = k.grounded ? 34 : 2.2;

      if (wishLen > 0.001) {
        const curDot = k.vx * wishX + k.vz * wishZ;
        // Preserve momentum above targetSpeed slightly in air (bhops/ramp boosts)
        const desiredMax = Math.max(targetSpeed, k.grounded ? targetSpeed : curDot);
        const targetVx = wishX * desiredMax;
        const targetVz = wishZ * desiredMax;
        const blend = 1 - Math.exp(-(accel / 10) * dt);
        k.vx += (targetVx - k.vx) * blend;
        k.vz += (targetVz - k.vz) * blend;
      } else {
        const spd = Math.hypot(k.vx, k.vz);
        if (spd > 0.001) {
          const next = Math.max(0, spd - decel * dt);
          k.vx = (k.vx / spd) * next;
          k.vz = (k.vz / spd) * next;
        }
      }
    }

    // Jump handling (ground/coyote jump, slide jump, wall jump)
    if (k.jumpBufferTimer > 0) {
      if (p.isWallRunning) {
        // Kick off away from wall + forward boost + upward lift
        k.vy = JUMP_VELOCITY * 0.96;
        k.vx += p.wallRunNormalX * 7.8 + fwdX * 2.4;
        k.vz += p.wallRunNormalZ * 7.8 + fwdZ * 2.4;
        p.isWallRunning = false;
        p.wallJumpCooldown = 0.22;
        k.jumpBufferTimer = 0;
        k.coyoteTimer = 0;
        this.audio.playJump(1.08);
      } else if (k.coyoteTimer > 0) {
        k.vy = JUMP_VELOCITY;
        if (p.isSliding) {
          const hasHeadroom = !world.overlapsSolid(
            k.x,
            k.y,
            k.z,
            PLAYER_RADIUS * 0.9,
            PLAYER_STAND_HEIGHT
          );
          if (hasHeadroom) {
            p.isSliding = false;
            k.height = PLAYER_STAND_HEIGHT;
          }
          // Preserve juicy slide-jump momentum
          k.vx *= 1.04;
          k.vz *= 1.04;
        }
        k.grounded = false;
        k.coyoteTimer = 0;
        k.jumpBufferTimer = 0;
        this.audio.playJump(1.0);
      }
    }

    // Gravity
    if (!p.isWallRunning) {
      k.vy -= GRAVITY * dt;
      if (k.vy < -48) k.vy = -48;
    }

    // Move & collide
    moveAndCollide(k, world, dt);

    // Landing feedback & sound
    if (k.lastLandingSpeed > 2.2) {
      this.fpCamera.triggerLanding(k.lastLandingSpeed);
      this.audio.playLanding(Math.min(1, k.lastLandingSpeed / 16));
    }

    // Footsteps & slide/wind audio
    const finalSpeed = Math.hypot(k.vx, k.vz);
    if ((k.grounded || p.isWallRunning) && !p.isSliding && finalSpeed > 2.4) {
      const interval = p.isWallRunning ? 0.22 : finalSpeed > 9.5 ? 0.26 : 0.36;
      this.stepAccum += dt;
      if (this.stepAccum >= interval) {
        this.stepAccum = 0;
        this.audio.playFootstep(finalSpeed / SPRINT_SPEED);
      }
    } else {
      this.stepAccum = 0.2;
    }

    this.audio.updateSlide(p.isSliding && k.grounded && finalSpeed > 2.5);
    this.audio.updateWind(finalSpeed, SPRINT_SPEED);

    // Camera update
    const eyeOffset = p.isSliding ? EYE_SLIDE_OFFSET : EYE_STAND_OFFSET;
    this.fpCamera.update(
      k.x,
      k.y,
      k.z,
      {
        speed: finalSpeed,
        maxSprintSpeed: SPRINT_SPEED,
        grounded: k.grounded,
        strafeInput: moveRight,
        isSliding: p.isSliding,
        isWallRunning: p.isWallRunning,
        wallRunSide: p.wallRunSide,
        isVaulting: false,
        vaultIsMantle: false,
        eyeOffset,
        reduceMotion,
      },
      dt
    );

    this.body.update(
      dt,
      finalSpeed,
      k.grounded,
      p.isSliding,
      false,
      p.isWallRunning,
      this.fpCamera.pitch
    );

    return {
      speed: finalSpeed,
      canVault: Boolean(vaultTarget),
      isVaultMantle: Boolean(vaultTarget?.isMantle),
      isSliding: p.isSliding,
      isWallRunning: p.isWallRunning,
      grounded: k.grounded,
    };
  }

  private isStillNearWall(k: PlayerKinematics, b: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }): boolean {
    if (k.y + k.height < b.minY + 0.1 || k.y > b.maxY - 0.2) return false;
    const cx = Math.max(b.minX, Math.min(k.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(k.z, b.maxZ));
    const dist = Math.hypot(k.x - cx, k.z - cz) - PLAYER_RADIUS;
    return dist <= 0.95;
  }

  isJumpHeld(): boolean {
    return this.jumpHeld;
  }
}
