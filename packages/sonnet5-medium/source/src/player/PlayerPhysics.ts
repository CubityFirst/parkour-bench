import * as THREE from 'three';
import { CollisionWorld, Collider } from '../world/CollisionWorld';
import { InputState } from './PlayerController';

export const PHYSICS_STEP = 1 / 60;

const WALK_SPEED = 5.5;
const SPRINT_SPEED = 9.5;
const ACCEL_GROUND = 55;
const ACCEL_AIR = 14;
const FRICTION_GROUND = 10;
const GRAVITY = -28;
const JUMP_SPEED = 9.6;
const JUMP_CUT_MULTIPLIER = 0.45; // variable jump height when released early
const COYOTE_TIME = 0.12;
const JUMP_BUFFER_TIME = 0.14;

const SLIDE_SPEED_BONUS = 1.35;
const SLIDE_FRICTION = 3.2;
const SLIDE_MIN_SPEED = 2.2;
const SLIDE_MIN_DURATION = 0.35;
const STAND_HALF_HEIGHT = 0.9;
const SLIDE_HALF_HEIGHT = 0.45;
const PLAYER_HALF_WIDTH = 0.35;

const WALL_RUN_MIN_SPEED = 4.5;
const WALL_RUN_GRAVITY_SCALE = 0.15;
const WALL_RUN_MAX_DURATION = 1.3;
const WALL_RUN_SPEED = 8.5;
const WALL_JUMP_SPEED = 9.2;
const WALL_RUN_REENTRY_LOCKOUT = 0.35;

const VAULT_DURATION = 0.32;
const VAULT_RANGE = 1.1;
const MANTLE_DURATION = 0.28;

export interface PhysicsEvents {
  jumped: boolean;
  landed: boolean;
  wallRunStarted: boolean;
  wallRunEnded: boolean;
  vaulted: boolean;
  slideStarted: boolean;
  slideEnded: boolean;
  mantled: boolean;
  fellOut: boolean;
}

export class PlayerPhysics {
  position = new THREE.Vector3(); // feet position
  velocity = new THREE.Vector3();
  halfHeight = STAND_HALF_HEIGHT;
  grounded = false;
  sliding = false;
  wallRunning: -1 | 0 | 1 = 0; // -1 left wall, 1 right wall, 0 none
  vaulting = false;
  mantling = false;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private wallRunTimer = 0;
  private wallRunLockout = 0;
  private vaultTimer = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();
  private mantleTimer = 0;
  private mantleStart = new THREE.Vector3();
  private mantleEnd = new THREE.Vector3();
  private jumpHeldLastFrame = false;
  private wasGrounded = true;

  constructor(private world: CollisionWorld) {}

  reset(spawn: THREE.Vector3) {
    this.position.copy(spawn);
    this.velocity.set(0, 0, 0);
    this.halfHeight = STAND_HALF_HEIGHT;
    this.grounded = false;
    this.sliding = false;
    this.wallRunning = 0;
    this.vaulting = false;
    this.mantling = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.wallRunTimer = 0;
    this.wallRunLockout = 0;
    this.vaultTimer = 0;
    this.mantleTimer = 0;
    this.wasGrounded = true;
  }

  get eyeHeight(): number {
    return this.sliding ? 0.95 : 1.68;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  /** Runs one fixed-timestep physics update. Returns discrete events for camera/audio. */
  step(input: InputState, dt: number, yaw: number): PhysicsEvents {
    const events: PhysicsEvents = {
      jumped: false,
      landed: false,
      wallRunStarted: false,
      wallRunEnded: false,
      vaulted: false,
      slideStarted: false,
      slideEnded: false,
      mantled: false,
      fellOut: false,
    };

    if (this.mantling) {
      this.mantleTimer += dt;
      const t = Math.min(1, this.mantleTimer / MANTLE_DURATION);
      const eased = 1 - Math.pow(1 - t, 3);
      this.position.lerpVectors(this.mantleStart, this.mantleEnd, eased);
      if (t >= 1) {
        this.mantling = false;
        this.velocity.set(0, 0, 0);
        events.mantled = true;
      }
      return events;
    }

    if (this.vaulting) {
      this.vaultTimer += dt;
      const t = Math.min(1, this.vaultTimer / VAULT_DURATION);
      const eased = 1 - Math.pow(1 - t, 2);
      this.position.lerpVectors(this.vaultStart, this.vaultEnd, eased);
      if (t >= 1) {
        this.vaulting = false;
      }
      return events;
    }

    const forwardVec = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const rightVec = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    const wishDir = new THREE.Vector3();
    if (input.forward) wishDir.add(forwardVec);
    if (input.back) wishDir.sub(forwardVec);
    if (input.right) wishDir.add(rightVec);
    if (input.left) wishDir.sub(rightVec);
    if (wishDir.lengthSq() > 0) wishDir.normalize();

    const maxSpeed = input.sprint ? SPRINT_SPEED : WALK_SPEED;

    // --- Slide state transitions ---
    if (!this.sliding && this.grounded && input.slideHeld && this.horizontalSpeed > 3.0) {
      this.sliding = true;
      this.slideTimer = 0;
      this.halfHeight = SLIDE_HALF_HEIGHT;
      const boost = this.horizontalSpeed > 0.1 ? this.velocity.clone().setY(0).normalize() : forwardVec.clone();
      const newSpeed = Math.max(this.horizontalSpeed * SLIDE_SPEED_BONUS, WALK_SPEED * SLIDE_SPEED_BONUS);
      this.velocity.x = boost.x * newSpeed;
      this.velocity.z = boost.z * newSpeed;
      events.slideStarted = true;
    }

    if (this.sliding) {
      this.slideTimer += dt;
      const speed = this.horizontalSpeed;
      const canStand = this.canStandUp();
      const wantsToStop = (!input.slideHeld && this.slideTimer > SLIDE_MIN_DURATION) || speed < SLIDE_MIN_SPEED;
      if ((wantsToStop || input.jumpPressed) && canStand) {
        this.sliding = false;
        this.halfHeight = STAND_HALF_HEIGHT;
        events.slideEnded = true;
      } else {
        const decel = SLIDE_FRICTION * dt;
        const dir = this.velocity.clone().setY(0);
        const len = dir.length();
        if (len > 0.001) {
          const newLen = Math.max(0, len - decel);
          dir.normalize().multiplyScalar(newLen);
          this.velocity.x = dir.x;
          this.velocity.z = dir.z;
        }
      }
    }

    // --- Wall run detection & state ---
    this.wallRunLockout = Math.max(0, this.wallRunLockout - dt);
    if (this.wallRunning === 0 && !this.grounded && !this.sliding && this.wallRunLockout <= 0) {
      const speed = this.horizontalSpeed;
      if (speed > WALL_RUN_MIN_SPEED) {
        const leftWall = this.probeWallSide(rightVec.clone().negate());
        const rightWall = this.probeWallSide(rightVec);
        if (rightWall && (input.right || wishDir.dot(rightVec) > 0.2 || !input.left)) {
          this.wallRunning = 1;
          this.wallRunTimer = 0;
          events.wallRunStarted = true;
        } else if (leftWall) {
          this.wallRunning = -1;
          this.wallRunTimer = 0;
          events.wallRunStarted = true;
        }
      }
    }

    if (this.wallRunning !== 0) {
      this.wallRunTimer += dt;
      const side = this.wallRunning;
      const stillOnWall = this.probeWallSide(side > 0 ? rightVec : rightVec.clone().negate());
      const wantsOff = this.wallRunTimer > WALL_RUN_MAX_DURATION || !stillOnWall || this.grounded;
      if (wantsOff) {
        this.wallRunning = 0;
        this.wallRunLockout = WALL_RUN_REENTRY_LOCKOUT;
        events.wallRunEnded = true;
      } else {
        // Move along the wall, preserving forward speed.
        const alongDir = forwardVec.clone();
        const speed = Math.max(this.horizontalSpeed, WALL_RUN_SPEED * 0.7);
        this.velocity.x = alongDir.x * WALL_RUN_SPEED * 0.5 + this.velocity.x * 0.5;
        this.velocity.z = alongDir.z * WALL_RUN_SPEED * 0.5 + this.velocity.z * 0.5;
        if (this.horizontalSpeed < WALL_RUN_SPEED) {
          this.velocity.x = alongDir.x * speed;
          this.velocity.z = alongDir.z * speed;
        }
        if (input.jumpPressed) {
          const awayDir = side > 0 ? rightVec.clone().negate() : rightVec.clone();
          this.velocity.x = awayDir.x * 5 + alongDir.x * 4;
          this.velocity.z = awayDir.z * 5 + alongDir.z * 4;
          this.velocity.y = WALL_JUMP_SPEED;
          this.wallRunning = 0;
          this.wallRunLockout = WALL_RUN_REENTRY_LOCKOUT;
          events.wallRunEnded = true;
          events.jumped = true;
        }
      }
    }

    // --- Horizontal acceleration (skip if actively sliding or wall running — handled above) ---
    if (!this.sliding && this.wallRunning === 0) {
      const accel = this.grounded ? ACCEL_GROUND : ACCEL_AIR;
      const targetVel = wishDir.clone().multiplyScalar(maxSpeed);
      const current = new THREE.Vector2(this.velocity.x, this.velocity.z);
      const target = new THREE.Vector2(targetVel.x, targetVel.z);
      const diff = target.clone().sub(current);
      const maxDelta = accel * dt;
      if (diff.length() > maxDelta) {
        diff.normalize().multiplyScalar(maxDelta);
      }
      current.add(diff);

      if (this.grounded && wishDir.lengthSq() === 0) {
        const fric = FRICTION_GROUND * dt;
        const speed = current.length();
        const newSpeed = Math.max(0, speed - fric);
        if (speed > 0.0001) current.multiplyScalar(newSpeed / speed);
      }

      this.velocity.x = current.x;
      this.velocity.z = current.y;
    }

    // --- Gravity ---
    const gravityScale = this.wallRunning !== 0 ? WALL_RUN_GRAVITY_SCALE : 1;
    if (!this.grounded || this.wallRunning !== 0) {
      this.velocity.y += GRAVITY * gravityScale * dt;
    } else if (this.velocity.y < 0) {
      this.velocity.y = -2; // keep pinned to ground on slopes/steps
    }

    // --- Jump buffering & coyote time ---
    if (input.jumpPressed) this.jumpBufferTimer = JUMP_BUFFER_TIME;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.grounded) this.coyoteTimer = COYOTE_TIME;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && this.wallRunning === 0) {
      this.velocity.y = JUMP_SPEED;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.grounded = false;
      if (this.sliding) {
        this.sliding = false;
        this.halfHeight = STAND_HALF_HEIGHT;
        events.slideEnded = true;
      }
      events.jumped = true;
    }

    // Variable jump height: cut upward velocity if jump released early while ascending.
    if (this.jumpHeldLastFrame && !input.jumpHeld && this.velocity.y > 0) {
      this.velocity.y *= JUMP_CUT_MULTIPLIER;
    }
    this.jumpHeldLastFrame = input.jumpHeld;

    // --- Vault ---
    if (input.vaultPressed && !this.sliding) {
      const vaultCollider = this.world.probeVault(this.center(), forwardVec, VAULT_RANGE, this.halfHeight);
      if (vaultCollider) {
        this.vaulting = true;
        this.vaultTimer = 0;
        this.vaultStart.copy(this.position);
        const topY = vaultCollider.max.y + 0.05;
        const overPoint = this.position.clone();
        overPoint.y = topY;
        overPoint.addScaledVector(forwardVec, 1.4);
        this.vaultEnd.copy(overPoint);
        this.velocity.y = 0;
        events.vaulted = true;
      }
    }

    // --- Ledge mantle (auto, when moving up against a wall near a ledge) ---
    if (!this.grounded && this.velocity.y < 6 && !this.vaulting) {
      const ledge = this.world.probeLedge(this.center(), forwardVec, new THREE.Vector3(PLAYER_HALF_WIDTH, this.halfHeight, PLAYER_HALF_WIDTH));
      if (ledge) {
        this.mantling = true;
        this.mantleTimer = 0;
        this.mantleStart.copy(this.position);
        const target = this.position.clone();
        target.y = ledge.top + 0.02;
        target.addScaledVector(forwardVec, 0.9);
        this.mantleEnd.copy(target);
        this.velocity.set(0, 0, 0);
      }
    }

    // --- Integrate & collide ---
    const delta = this.velocity.clone().multiplyScalar(dt);
    const halfExtents = new THREE.Vector3(PLAYER_HALF_WIDTH, this.halfHeight, PLAYER_HALF_WIDTH);
    const center = this.center();
    const result = this.world.sweep(center, halfExtents, delta, this.velocity);
    this.position.set(result.position.x, result.position.y - this.halfHeight, result.position.z);
    this.velocity.copy(result.velocity);

    const wasGrounded = this.wasGrounded;
    this.grounded = result.grounded;
    if (this.grounded && this.wallRunning !== 0) {
      this.wallRunning = 0;
    }
    if (this.grounded && !wasGrounded) {
      events.landed = true;
    }
    this.wasGrounded = this.grounded;

    if (this.position.y < -25) {
      events.fellOut = true;
    }

    return events;
  }

  private center(): THREE.Vector3 {
    return new THREE.Vector3(this.position.x, this.position.y + this.halfHeight, this.position.z);
  }

  private canStandUp(): boolean {
    const center = this.center();
    const testHalf = new THREE.Vector3(PLAYER_HALF_WIDTH, STAND_HALF_HEIGHT, PLAYER_HALF_WIDTH);
    const standCenter = new THREE.Vector3(center.x, this.position.y + STAND_HALF_HEIGHT, center.z);
    const delta = new THREE.Vector3(0, 0, 0);
    const vel = new THREE.Vector3(0, 0, 0);
    const result = this.world.sweep(standCenter, testHalf, delta, vel);
    return !result.hitCeiling;
  }

  private probeWallSide(direction: THREE.Vector3): Collider | null {
    const center = this.center();
    return this.world.probeWall(center, new THREE.Vector3(PLAYER_HALF_WIDTH, this.halfHeight, PLAYER_HALF_WIDTH), direction, 0.5);
  }
}
