import { Vector3 } from 'three';

export type Mode = 'ground' | 'air' | 'slide' | 'wall' | 'vault' | 'mantle' | 'zip';

/** Everything the simulation needs to know about the player's intent for one fixed step. */
export interface PlayerInput {
  /** -1..1, right positive. */
  strafe: number;
  /** -1..1, forward positive. */
  forward: number;
  yaw: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export type PlayerEvent =
  | { type: 'jump' | 'wallJump' | 'slide' | 'vault' | 'mantle' | 'wall' | 'zip' | 'zipEnd' }
  | { type: 'step'; speed: number }
  | { type: 'land'; impact: number };

/** Movement tuning, in metres and seconds. The level gaps are sized from these numbers. */
export const TUNING = {
  halfWidth: 0.35,
  standHeight: 1.8,
  lowHeight: 0.9,
  walkSpeed: 5.4,
  sprintSpeed: 9.6,
  crouchSpeed: 3.2,
  gravityUp: 22,
  gravityDown: 27,
  jumpSpeed: 8.4,
  maxFall: 45,
  coyoteTime: 0.13,
  jumpBuffer: 0.15,
  stepHeight: 0.4,
  airAccel: 13,
  slideBoost: 1.6,
  slideMaxBoost: 11.4,
  slideFriction: 3.4,
  slideMinSpeed: 3.4,
  wallMaxTime: 1.7,
  wallMinSpeed: 5.5,
  wallGravity: 4.1,
  wallJumpUp: 7.6,
  wallJumpOut: 5.4,
  mantleReach: 2.0,
  vaultMaxHeight: 1.4,
  zipSpeed: 17,
} as const;

export class PlayerState {
  /** Feet centre. */
  readonly pos = new Vector3();
  readonly prevPos = new Vector3();
  readonly vel = new Vector3();
  height: number = TUNING.standHeight;
  mode: Mode = 'air';
  grounded = false;
  /** Outward normal of the wall being run along (or last run along). */
  readonly wallNormal = new Vector3();
  /** 0..1 progress of the running vault or mantle. */
  actionProgress = 0;
  /** Vertical distance the body was snapped this step; the camera smooths it out. */
  stepSnap = 0;
  readonly events: PlayerEvent[] = [];

  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }
}
