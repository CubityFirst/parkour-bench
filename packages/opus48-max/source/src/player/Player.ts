import * as THREE from 'three';
import { PLAYER } from '../config';

export type PlayerMode = 'stand' | 'crouch' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/**
 * The complete, authoritative state of the player. Physics, the parkour
 * system and the camera all read from and write to this single object, which
 * keeps the data flow easy to follow.
 */
export class Player {
  /** Feet position (bottom-centre of the collider). */
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  /** Feet position at the start of the current render frame (interpolation). */
  readonly renderPrev = new THREE.Vector3();
  readonly renderCurr = new THREE.Vector3();

  mode: PlayerMode = 'stand';
  grounded = false;
  /** Current collider height (standing vs crouched). */
  height = PLAYER.STAND_HEIGHT;
  /** Smoothly animated 0 (standing) .. 1 (crouched) for the camera eye. */
  crouchT = 0;

  // --- timers (seconds) ---
  coyote = 0; // time since leaving ground during which a jump is still allowed
  jumpBuffer = 0; // remaining time a buffered jump press is valid
  jumpHeldSince = 0; // for variable jump height
  slideTime = 0;
  wallTime = 0;
  wallCooldown = 0;

  // --- wall-run ---
  wallSide = 0; // -1 wall on the left, +1 on the right, 0 none
  readonly wallNormal = new THREE.Vector3(); // points away from the wall
  readonly lastWallNormal = new THREE.Vector3();

  // --- scripted actions (vault / mantle) ---
  actionTime = 0;
  actionDuration = 0;
  readonly actionStart = new THREE.Vector3();
  readonly actionEnd = new THREE.Vector3();
  actionArmReach = 0; // 0..1 drives the arm/camera animation

  // --- one-frame feedback flags (consumed by audio & camera) ---
  justJumped = false;
  justLanded = false;
  landingImpact = 0; // vertical speed at the moment of landing
  justVaulted = false;
  justWallJump = false;
  footstep = false; // pulses once per footfall

  private bobDistance = 0; // accumulated horizontal distance for footstep timing

  reset(position: THREE.Vector3, _yaw: number): void {
    this.position.copy(position);
    this.renderPrev.copy(position);
    this.renderCurr.copy(position);
    this.velocity.set(0, 0, 0);
    this.mode = 'stand';
    this.grounded = false;
    this.height = PLAYER.STAND_HEIGHT;
    this.crouchT = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideTime = 0;
    this.wallTime = 0;
    this.wallCooldown = 0;
    this.wallSide = 0;
    this.wallNormal.set(0, 0, 0);
    this.lastWallNormal.set(0, 0, 0);
    this.actionTime = 0;
    this.actionDuration = 0;
    this.actionArmReach = 0;
    this.bobDistance = 0;
    this.clearFeedback();
  }

  clearFeedback(): void {
    this.justJumped = false;
    this.justLanded = false;
    this.landingImpact = 0;
    this.justVaulted = false;
    this.justWallJump = false;
    this.footstep = false;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  get isCrouched(): boolean {
    return this.mode === 'crouch' || this.mode === 'slide';
  }

  get isScripted(): boolean {
    return this.mode === 'vault' || this.mode === 'mantle';
  }

  /** Accumulate footstep distance; pulses `footstep` once per stride. */
  advanceFootsteps(dt: number): void {
    if (!this.grounded || this.isCrouched || this.horizontalSpeed < 1) {
      this.bobDistance = 0;
      return;
    }
    this.bobDistance += this.horizontalSpeed * dt;
    const stride = this.horizontalSpeed > PLAYER.WALK_SPEED + 1 ? 2.1 : 1.7;
    if (this.bobDistance >= stride) {
      this.bobDistance -= stride;
      this.footstep = true;
    }
  }

  boxMin(out: THREE.Vector3): THREE.Vector3 {
    return out.set(
      this.position.x - PLAYER.RADIUS,
      this.position.y,
      this.position.z - PLAYER.RADIUS,
    );
  }

  boxMax(out: THREE.Vector3, height = this.height): THREE.Vector3 {
    return out.set(
      this.position.x + PLAYER.RADIUS,
      this.position.y + height,
      this.position.z + PLAYER.RADIUS,
    );
  }
}
