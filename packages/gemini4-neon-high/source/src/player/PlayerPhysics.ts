import * as THREE from 'three';

export type ParkourActionState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'air'
  | 'slide'
  | 'crouch'
  | 'wallrun'
  | 'vault'
  | 'mantle';

export interface PlayerInputState {
  forward: number; // -1..+1
  right: number; // -1..+1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface PhysicsEvents {
  jumped: boolean;
  wallJumped: boolean;
  landed: boolean;
  landingSpeed: number;
  slideStarted: boolean;
  vaultStarted: boolean;
  mantleStarted: boolean;
  wallRunStarted: boolean;
  footstep: boolean;
  isWallRunStep: boolean;
}

export const PHYSICS_CONFIG = {
  FIXED_DT: 1 / 120,
  RADIUS: 0.38,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.85,
  STAND_EYE_HEIGHT: 1.62,
  SLIDE_EYE_HEIGHT: 0.72,

  WALK_SPEED: 6.6,
  CROUCH_SPEED: 3.6,
  SPRINT_SPEED: 11.6,
  MAX_MOMENTUM_SPEED: 14.2,

  GROUND_ACCEL: 46.0,
  SPRINT_RAMP_ACCEL: 24.0,
  GROUND_DECEL: 38.0,
  AIR_ACCEL: 15.0,
  AIR_DRAG: 0.35,

  GRAVITY: 26.0,
  JUMP_CUT_GRAVITY_MULT: 1.85,
  JUMP_VELOCITY: 9.85,
  LAUNCH_PAD_JUMP_VELOCITY: 11.2,
  LAUNCH_PAD_MIN_SPEED: 12.6,

  COYOTE_TIME: 0.14,
  JUMP_BUFFER_TIME: 0.15,
  VAULT_BUFFER_TIME: 0.2,

  SLIDE_MIN_SPEED: 5.8,
  SLIDE_IMPULSE: 1.8,
  SLIDE_FRICTION: 3.4,
  SLIDE_MIN_DURATION: 0.38,
  SLIDE_END_SPEED: 4.1,
  SLIDE_BOOST_COOLDOWN: 0.65,

  WALLRUN_MIN_SPEED: 5.6,
  WALLRUN_SPEED: 11.8,
  WALLRUN_GRAVITY: 4.8,
  WALLRUN_MAX_DURATION: 1.65,
  WALLRUN_COOLDOWN: 0.28,
  WALLJUMP_UP: 9.6,
  WALLJUMP_AWAY: 7.2,
  WALLJUMP_FORWARD: 11.8,

  VAULT_DURATION: 0.3,
  MANTLE_DURATION: 0.28,
} as const;

export class PlayerPhysicsState {
  public readonly position = new THREE.Vector3(0, 48.02, 2);
  public readonly velocity = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0;

  public height: number = PHYSICS_CONFIG.STAND_HEIGHT;
  public grounded = false;
  public onLaunchPad = false;
  public actionState: ParkourActionState = 'idle';

  // Forgiving jump & vault timers
  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public vaultBufferTimer = 0;
  public airTime = 0;

  // Slide state
  public isSliding = false;
  public isCrouching = false;
  public slideTimer = 0;
  public slideBoostCooldown = 0;
  public readonly slideDir = new THREE.Vector3(0, 0, -1);

  // Wall-run state
  public isWallRunning = false;
  public wallRunSide: 'left' | 'right' = 'left';
  public wallRunTimer = 0;
  public wallRunCooldown = 0;
  public activeWallId: string | null = null;
  public lastWallId: string | null = null;
  public readonly wallNormal = new THREE.Vector3();
  public readonly wallTangent = new THREE.Vector3();

  // Vault / Mantle parametric transitions
  public isVaulting = false;
  public isMantling = false;
  public transitionTimer = 0;
  public transitionDuration = 0.3;
  public readonly transitionStart = new THREE.Vector3();
  public readonly transitionEnd = new THREE.Vector3();
  public transitionApexY = 0;
  public transitionExitSpeed = 10;
  public readonly transitionForward = new THREE.Vector3(0, 0, -1);

  // UI/Feedback helpers
  public canVaultNow = false;
  public horizontalSpeed = 0;
  public stepDistanceAccum = 0;

  public reset(pos: THREE.Vector3, yaw: number): void {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.height = PHYSICS_CONFIG.STAND_HEIGHT;
    this.grounded = false;
    this.onLaunchPad = false;
    this.actionState = 'idle';

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.vaultBufferTimer = 0;
    this.airTime = 0;

    this.isSliding = false;
    this.isCrouching = false;
    this.slideTimer = 0;
    this.slideBoostCooldown = 0;

    this.isWallRunning = false;
    this.wallRunTimer = 0;
    this.wallRunCooldown = 0;
    this.activeWallId = null;
    this.lastWallId = null;

    this.isVaulting = false;
    this.isMantling = false;
    this.transitionTimer = 0;

    this.canVaultNow = false;
    this.horizontalSpeed = 0;
    this.stepDistanceAccum = 0;
  }

  public getForwardVector(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  public getRightVector(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
  }
}

export function createEmptyEvents(): PhysicsEvents {
  return {
    jumped: false,
    wallJumped: false,
    landed: false,
    landingSpeed: 0,
    slideStarted: false,
    vaultStarted: false,
    mantleStarted: false,
    wallRunStarted: false,
    footstep: false,
    isWallRunStep: false,
  };
}
