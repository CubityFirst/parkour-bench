import * as THREE from 'three';

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Tunable movement constants — the "feel" of the whole game lives here. */
export const TUNE = {
  gravity: 28,
  maxFallSpeed: 55,

  walkSpeed: 6.4,
  sprintSpeed: 11.6,
  crouchSpeed: 3.6,
  // Acceleration and friction are both proportional to the target speed
  // (Quake-style). `accel > friction` is what guarantees the player actually
  // reaches their top speed instead of settling at an equilibrium below it.
  groundAccel: 14,
  groundFriction: 7,
  airAccel: 3.4,
  airControl: 0.5, // how much of accel can redirect existing momentum
  airDrag: 0.25,

  jumpSpeed: 9.4,
  jumpCutMultiplier: 0.45, // releasing Space early shortens the hop
  coyoteTime: 0.13,
  jumpBuffer: 0.16,

  slideBoost: 13.0,
  slideCooldown: 0.12,
  slideMinSpeed: 5.0,
  slideFriction: 0.78,
  slideMaxTime: 1.65,
  slideMinTime: 0.22,
  slideSteer: 3.2,

  wallMinSpeed: 6.2,
  wallDetect: 1.5, // generous grab range, then we hug the wall
  wallRunSpeed: 11.2,
  wallGravity: 3.2,
  wallStickForce: 7.0,
  wallMaxTime: 1.55,
  wallJumpUp: 8.3,
  wallJumpOut: 6.4,
  wallJumpForward: 9.6,
  wallMinHeight: 1.1, // must be this far above the ground to wall run

  vaultTime: 0.3,
  vaultReach: 1.5,
  vaultMinHeight: 0.42,
  vaultMaxHeight: 1.45,
  vaultExitSpeed: 9.6,

  mantleTime: 0.34,
  mantleReach: 1.0,
  mantleMaxRise: 1.65,
  mantleExitSpeed: 5.5,

  standHeight: 1.82,
  slideHeight: 0.95,
  radius: 0.36,
  eyeOffset: -0.22, // eye sits this far below the top of the collider
  stepHeight: 0.56,
};

export class PlayerState {
  /** Feet position (bottom-centre of the collider). */
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();

  yaw = 0;
  pitch = 0;

  height = TUNE.standHeight;
  radius = TUNE.radius;

  mode: MoveMode = 'air';
  grounded = false;
  wasGrounded = false;
  coyote = 0;
  jumpBuffer = 0;
  airTime = 0;
  landTimer = 0;
  jumpCutAvailable = false;
  sprinting = false;
  wantsCrouch = false;

  // slide
  slideTime = 0;
  slideBuffer = 0;
  slideCooldown = 0;
  slideDir = new THREE.Vector3(1, 0, 0);

  // wall run
  wallTime = 0;
  wallNormal = new THREE.Vector3();
  wallDir = new THREE.Vector3();
  wallSide: -1 | 0 | 1 = 0; // -1 wall on the left, +1 wall on the right
  lastWallId = -1;
  wallCooldown = 0;

  // scripted moves (vault / mantle)
  actionCooldown = 0;
  actionTime = 0;
  actionDuration = 0;
  actionFrom = new THREE.Vector3();
  actionTo = new THREE.Vector3();
  actionExit = new THREE.Vector3();

  // feedback flags consumed by camera / audio each frame
  landImpact = 0;
  justJumped = false;
  justLanded = false;
  justVaulted = false;
  justMantled = false;
  justWallJumped = false;
  wallStarted = false;
  slideStarted = false;
  footstepPhase = 0;
  footstepTick = false;

  get speed(): number {
    const v = this.velocity;
    return Math.hypot(v.x, v.z);
  }

  get eyeHeight(): number {
    return this.height + TUNE.eyeOffset;
  }

  reset(x: number, y: number, z: number, yaw: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.height = TUNE.standHeight;
    this.mode = 'air';
    this.grounded = false;
    this.wasGrounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.airTime = 0;
    this.landTimer = 0;
    this.jumpCutAvailable = false;
    this.slideTime = 0;
    this.slideBuffer = 0;
    this.slideCooldown = 0;
    this.wallTime = 0;
    this.wallSide = 0;
    this.lastWallId = -1;
    this.wallCooldown = 0;
    this.actionCooldown = 0;
    this.actionTime = 0;
    this.actionDuration = 0;
    this.landImpact = 0;
    this.footstepPhase = 0;
    this.sprinting = false;
    this.wantsCrouch = false;
  }

  /** Unit vector the player is facing, flattened onto the ground plane. */
  forward(out: THREE.Vector3): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  right(out: THREE.Vector3): THREE.Vector3 {
    return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }
}
