import { Vector3 } from 'three';
import { CFG } from './PlayerConfig';

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Everything the simulation needs from the outside world for one step. */
export interface InputState {
  /** -1 .. 1, +1 is forward. */
  forward: number;
  /** -1 .. 1, +1 is right. */
  right: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** Edge-triggered, cleared by the controller once consumed. */
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  /** Camera yaw in radians; movement is relative to where the player looks. */
  yaw: number;
}

export function createInput(): InputState {
  return {
    forward: 0,
    right: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    vaultPressed: false,
    yaw: 0,
  };
}

/** One-shot things the simulation wants the presentation layer to react to. */
export type PlayerEventType =
  | 'jump'
  | 'land'
  | 'footstep'
  | 'slideStart'
  | 'slideEnd'
  | 'wallrunStart'
  | 'wallJump'
  | 'vault'
  | 'mantle'
  | 'respawn';

export interface PlayerEvent {
  type: PlayerEventType;
  /** Generic magnitude: landing impact speed, launch speed, ... */
  strength: number;
  /** -1 for a left-side wall, +1 for a right-side wall. */
  side?: number;
}

export class PlayerState {
  /** Feet position. The collider spans [pos.y, pos.y + height]. */
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  /** Position at the start of the current fixed step, for render interpolation. */
  readonly prevPos = new Vector3();

  height: number = CFG.standHeight;
  mode: MoveMode = 'air';
  grounded = false;
  wasGrounded = false;

  // timers
  coyote = 0;
  jumpBuffered = 0;
  /** Same idea as jumpBuffered: a slide press stays live for a short while. */
  slideBuffered = 0;
  slideTime = 0;
  slideCooldown = 0;
  wallTime = 0;
  wallCooldown = 0;
  wallChain = 0;
  /** Seconds the wall run has been making no forward progress (blocked). */
  wallStall = 0;
  actionTime = 0;
  actionDuration = 0;
  airTime = 0;
  /** Distance travelled on foot, drives head-bob and footstep sounds. */
  stride = 0;

  /** Speed cap used while airborne so momentum is preserved but not farmed. */
  airSpeedCap: number = CFG.sprintSpeed;

  // wall-run bookkeeping
  wallNormal = new Vector3();
  wallTangent = new Vector3();
  /** -1 wall on the left, +1 wall on the right. */
  wallSide = 0;
  lastWallId = -1;

  // vault / mantle animation
  actionStart = new Vector3();
  actionEnd = new Vector3();
  actionLift = 0;
  actionExitSpeed = 0;
  actionDir = new Vector3();

  /** Speed used for FOV, head-bob and HUD. */
  horizontalSpeed = 0;
  /** Set for one step after a landing, carries the impact speed. */
  landImpact = 0;

  readonly events: PlayerEvent[] = [];

  emit(type: PlayerEventType, strength = 1, side?: number): void {
    this.events.push({ type, strength, side });
  }

  get eyeHeight(): number {
    // Eye height follows the collider height so sliding lowers the view.
    const t = (this.height - CFG.crouchHeight) / (CFG.standHeight - CFG.crouchHeight);
    return CFG.eyeCrouch + (CFG.eyeStand - CFG.eyeCrouch) * t;
  }

  get isAction(): boolean {
    return this.mode === 'vault' || this.mode === 'mantle';
  }

  reset(x: number, y: number, z: number): void {
    this.pos.set(x, y, z);
    this.prevPos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.height = CFG.standHeight;
    this.mode = 'air';
    this.grounded = false;
    this.wasGrounded = false;
    this.coyote = 0;
    this.jumpBuffered = 0;
    this.slideBuffered = 0;
    this.slideTime = 0;
    this.slideCooldown = 0;
    this.wallTime = 0;
    this.wallCooldown = 0;
    this.wallChain = 0;
    this.wallStall = 0;
    this.actionTime = 0;
    this.actionDuration = 0;
    this.airTime = 0;
    this.stride = 0;
    this.airSpeedCap = CFG.sprintSpeed;
    this.wallSide = 0;
    this.lastWallId = -1;
    this.horizontalSpeed = 0;
    this.landImpact = 0;
  }
}
