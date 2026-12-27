import * as THREE from 'three';
import { CollisionWorld, RampCollider, SurfaceType } from '../world/CollisionWorld';

export const PHYSICS = {
  FIXED_DT: 1 / 120,
  GRAVITY: 24.0,
  PLAYER_RADIUS: 0.36,
  STAND_HEIGHT: 1.78,
  STAND_EYE_HEIGHT: 1.62,
  SLIDE_HEIGHT: 0.86,
  SLIDE_EYE_HEIGHT: 0.72,
  STEP_UP_HEIGHT: 0.32,

  WALK_SPEED: 6.6,
  SPRINT_SPEED: 11.2,
  FLOW_MAX_SPEED: 12.8,
  CROUCH_SPEED: 3.4,

  GROUND_ACCEL: 56.0,
  GROUND_DECEL: 42.0,
  AIR_ACCEL: 17.5,
  AIR_DRAG: 0.25,

  JUMP_VELOCITY: 9.1,
  JUMP_CUT_GRAVITY_MULT: 1.68,
  COYOTE_TIME: 0.14,
  JUMP_BUFFER_TIME: 0.15,

  SLIDE_MIN_ENTRY_SPEED: 5.2,
  SLIDE_BOOST: 1.45,
  SLIDE_MAX_SPEED: 14.2,
  SLIDE_FRICTION: 6.4,
  SLIDE_EXIT_SPEED: 3.8,

  WALLRUN_MIN_SPEED: 5.2,
  WALLRUN_TARGET_SPEED: 11.6,
  WALLRUN_GRAVITY: 2.6,
  WALLRUN_MAX_TIME: 1.55,
  WALLRUN_COOLDOWN: 0.28,
  WALLRUN_JUMP_UP: 9.0,
  WALLRUN_JUMP_OUT: 7.4,
  WALLRUN_JUMP_FWD: 10.6,

  VAULT_DURATION: 0.32,
  VAULT_MIN_EXIT_SPEED: 11.0,
  VAULT_BUFFER_TIME: 0.2,

  MANTLE_DURATION: 0.27,
  MANTLE_EXIT_SPEED: 4.8,
} as const;

export interface PhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  height: number;
  grounded: boolean;
  wasGrounded: boolean;
  groundSurface: SurfaceType;
  onRamp: RampCollider | null;
  lastLaunchRamp: RampCollider | null;
  launchRampGraceTimer: number;
  coyoteTimer: number;
  airTime: number;
  landImpactSpeed: number;
}

export function createPhysicsState(spawn: THREE.Vector3): PhysicsState {
  return {
    position: spawn.clone(),
    velocity: new THREE.Vector3(),
    height: PHYSICS.STAND_HEIGHT,
    grounded: false,
    wasGrounded: false,
    groundSurface: 'concrete',
    onRamp: null,
    lastLaunchRamp: null,
    launchRampGraceTimer: 0,
    coyoteTimer: 0,
    airTime: 0,
    landImpactSpeed: 0,
  };
}

export class PlayerPhysics {
  public readonly state: PhysicsState;

  constructor(spawn: THREE.Vector3) {
    this.state = createPhysicsState(spawn);
  }

  public reset(spawn: THREE.Vector3): void {
    this.state.position.copy(spawn);
    this.state.velocity.set(0, 0, 0);
    this.state.height = PHYSICS.STAND_HEIGHT;
    this.state.grounded = false;
    this.state.wasGrounded = false;
    this.state.groundSurface = 'concrete';
    this.state.onRamp = null;
    this.state.lastLaunchRamp = null;
    this.state.launchRampGraceTimer = 0;
    this.state.coyoteTimer = 0;
    this.state.airTime = 0;
    this.state.landImpactSpeed = 0;
  }

  public getHorizontalSpeed(): number {
    return Math.hypot(this.state.velocity.x, this.state.velocity.z);
  }

  /**
   * Integrates velocity into position with robust axis-separated AABB + ramp collision.
   * Uses automatic substepping so high speeds never tunnel through thin surfaces.
   */
  public moveAndCollide(world: CollisionWorld, dt: number): void {
    const s = this.state;
    s.wasGrounded = s.grounded;
    s.landImpactSpeed = 0;

    if (s.launchRampGraceTimer > 0) {
      s.launchRampGraceTimer = Math.max(0, s.launchRampGraceTimer - dt);
      if (s.launchRampGraceTimer === 0) {
        s.lastLaunchRamp = null;
      }
    }

    const totalMove = Math.hypot(s.velocity.x * dt, s.velocity.y * dt, s.velocity.z * dt);
    const steps = totalMove > 0.22 ? Math.min(4, Math.ceil(totalMove / 0.2)) : 1;
    const subDt = dt / steps;

    for (let step = 0; step < steps; step++) {
      this.substep(world, subDt);
    }

    // Update coyote & air timers
    if (s.grounded) {
      s.coyoteTimer = PHYSICS.COYOTE_TIME;
      s.airTime = 0;
    } else {
      s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);
      s.airTime += dt;
    }
  }

  private substep(world: CollisionWorld, dt: number): void {
    const s = this.state;
    const r = PHYSICS.PLAYER_RADIUS;
    const h = s.height;
    const pos = s.position;
    const vel = s.velocity;

    // 1. Horizontal X resolution with gentle step-up for small rooftop parapet lips
    const targetX = pos.x + vel.x * dt;
    pos.x = this.resolveHorizontalAxis(world, pos, targetX, true, r, h);

    // 2. Horizontal Z resolution
    const targetZ = pos.z + vel.z * dt;
    pos.z = this.resolveHorizontalAxis(world, pos, targetZ, false, r, h);

    // 3. Vertical Y resolution against solid boxes
    const prevY = pos.y;
    pos.y += vel.y * dt;

    let landed = false;
    let landedSurface: SurfaceType = s.groundSurface;

    const minX = pos.x - r + 0.004;
    const maxX = pos.x + r - 0.004;
    const minZ = pos.z - r + 0.004;
    const maxZ = pos.z + r - 0.004;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (maxX <= b.minX || minX >= b.maxX || maxZ <= b.minZ || minZ >= b.maxZ) {
        continue;
      }

      if (vel.y <= 0) {
        // Falling or walking on top surface
        if (prevY >= b.maxY - 0.14 && pos.y <= b.maxY) {
          const impact = -vel.y;
          pos.y = b.maxY;
          vel.y = 0;
          landed = true;
          landedSurface = b.surface;
          if (!s.wasGrounded && impact > s.landImpactSpeed) {
            s.landImpactSpeed = impact;
          }
        }
      } else {
        // Rising into ceiling
        if (prevY + h <= b.minY + 0.14 && pos.y + h >= b.minY) {
          pos.y = b.minY - h;
          vel.y = 0;
        }
      }
    }

    // 4. Ramp surface resolution (walk/sprint up & down slopes, plus launch ramp tracking)
    let activeRamp: RampCollider | null = null;
    for (let i = 0; i < world.ramps.length; i++) {
      const ramp = world.ramps[i];
      if (pos.x + r * 0.5 < ramp.minX || pos.x - r * 0.5 > ramp.maxX) continue;
      if (pos.z + r * 0.5 < ramp.minZ || pos.z - r * 0.5 > ramp.maxZ) continue;

      const rampY = world.getRampHeightAt(ramp, pos.x, pos.z);
      // Stick to ramp when descending onto it or running smoothly along it
      if (vel.y <= 1.2 && pos.y <= rampY + 0.28 && prevY >= rampY - 0.45) {
        const impact = -vel.y;
        pos.y = rampY;
        vel.y = 0;
        landed = true;
        landedSurface = ramp.surface;
        activeRamp = ramp;
        if (!s.wasGrounded && impact > s.landImpactSpeed) {
          s.landImpactSpeed = impact;
        }
        break;
      }
    }

    // 5. Ground contact probe when running flat (keeps grounded steady at vel.y == 0)
    if (!landed && vel.y <= 0.05) {
      const probeY = pos.y - 0.05;
      for (let i = 0; i < world.boxes.length; i++) {
        const b = world.boxes[i];
        if (maxX <= b.minX || minX >= b.maxX || maxZ <= b.minZ || minZ >= b.maxZ) {
          continue;
        }
        if (probeY <= b.maxY && pos.y >= b.maxY - 0.09) {
          pos.y = b.maxY;
          vel.y = 0;
          landed = true;
          landedSurface = b.surface;
          break;
        }
      }
    }

    // Check if player just ran off the top edge of a springboard launch ramp at high speed
    if (!activeRamp && s.onRamp && s.onRamp.isLaunchRamp && !landed) {
      const horizSpeed = Math.hypot(vel.x, vel.z);
      if (horizSpeed >= 7.5 && vel.y <= 2.0) {
        const boostRamp = s.onRamp;
        vel.y = Math.max(vel.y, boostRamp.launchBoostY * 0.88);
        if (horizSpeed < boostRamp.launchMinSpeed) {
          const scale = boostRamp.launchMinSpeed / Math.max(0.01, horizSpeed);
          vel.x *= scale;
          vel.z *= scale;
        }
      }
    }

    s.grounded = landed;
    s.groundSurface = landedSurface;
    s.onRamp = activeRamp;
    if (activeRamp && activeRamp.isLaunchRamp) {
      s.lastLaunchRamp = activeRamp;
      s.launchRampGraceTimer = 0.2;
    }
  }

  private resolveHorizontalAxis(
    world: CollisionWorld,
    pos: THREE.Vector3,
    targetCoord: number,
    isX: boolean,
    r: number,
    h: number
  ): number {
    const testX = isX ? targetCoord : pos.x;
    const testZ = isX ? pos.z : targetCoord;
    const minY = pos.y + 0.03;
    const maxY = pos.y + h - 0.02;

    let resolved = targetCoord;
    const movingPos = isX ? targetCoord > pos.x : targetCoord > pos.z;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (maxY <= b.minY || minY >= b.maxY) continue;

      const minX = (isX ? resolved : testX) - r;
      const maxX = (isX ? resolved : testX) + r;
      const minZ = (isX ? testZ : resolved) - r;
      const maxZ = (isX ? testZ : resolved) + r;

      if (maxX <= b.minX || minX >= b.maxX || maxZ <= b.minZ || minZ >= b.maxZ) {
        continue;
      }

      // Auto step-up over tiny rooftop curbs/lips when grounded
      const stepDelta = b.maxY - pos.y;
      if (
        this.state.grounded &&
        stepDelta > 0 &&
        stepDelta <= PHYSICS.STEP_UP_HEIGHT &&
        !world.overlapsSolid(testX, b.maxY + 0.02, testZ, r - 0.02, h, b.id)
      ) {
        pos.y = b.maxY;
        continue;
      }

      // Push cleanly outside collided face & zero velocity along blocked axis
      if (isX) {
        if (movingPos) {
          resolved = Math.min(resolved, b.minX - r - 0.0005);
        } else {
          resolved = Math.max(resolved, b.maxX + r + 0.0005);
        }
        this.state.velocity.x = 0;
      } else {
        if (movingPos) {
          resolved = Math.min(resolved, b.minZ - r - 0.0005);
        } else {
          resolved = Math.max(resolved, b.maxZ + r + 0.0005);
        }
        this.state.velocity.z = 0;
      }
    }

    return resolved;
  }
}
