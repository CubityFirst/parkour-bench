/* ============================================================================
   PlayerState / InputFrame / StepEvents — the data the simulation operates on.
   Deliberately plain so the physics can run headlessly in tests.
   ========================================================================== */

import { Vector3 } from 'three';
import { EYE_STAND, STAND_HEIGHT } from '../game/constants';

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'mantle';

export interface MantleState {
  from: Vector3;
  to: Vector3;
  t: number;
  dur: number;
  arc: number;          // extra vertical hop height mid-way (vaults only)
  exitVel: Vector3;
  kind: 'vault' | 'ledge';
}

export interface PlayerState {
  pos: Vector3;         // feet (bottom-centre)
  vel: Vector3;
  mode: MoveMode;
  grounded: boolean;

  height: number;       // current collision height (eased)
  eye: number;          // current eye height (eased)
  crouch: number;       // 0 = standing, 1 = fully crouched/sliding
  crouchTarget: number;

  /* timers (seconds) */
  coyote: number;
  jumpBuffer: number;
  slideTime: number;
  wallTime: number;
  wallCooldown: number;
  airTime: number;

  jumpCut: boolean;     // a variable-height jump cut is still available

  wallSide: -1 | 0 | 1; // -1 = wall on left, +1 = wall on right
  wallNormal: Vector3;  // outward (toward player)

  mantle: MantleState | null;

  /* feedback bookkeeping */
  landFallSpeed: number; // most-negative vy accumulated while airborne
  bobDist: number;       // distance walked (for head-bob / footsteps)
  lastStep: number;
}

export interface InputFrame {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  yaw: number;
}

export interface StepEvents {
  jumped: boolean;
  landed: boolean;
  landSpeed: number;
  footstep: boolean;
  slideStart: boolean;
  slideStop: boolean;
  wallAttach: 0 | -1 | 1;
  wallDetach: boolean;
  wallJump: boolean;
  vault: boolean;
  mantle: boolean;
}

export function freshEvents(): StepEvents {
  return {
    jumped: false, landed: false, landSpeed: 0, footstep: false,
    slideStart: false, slideStop: false,
    wallAttach: 0, wallDetach: false, wallJump: false, vault: false, mantle: false,
  };
}

export function createPlayerState(x: number, y: number, z: number): PlayerState {
  return {
    pos: new Vector3(x, y, z),
    vel: new Vector3(0, 0, 0),
    mode: 'air',
    grounded: false,
    height: STAND_HEIGHT,
    eye: EYE_STAND,
    crouch: 0,
    crouchTarget: 0,
    coyote: 0,
    jumpBuffer: 0,
    slideTime: 0,
    wallTime: 0,
    wallCooldown: 0,
    airTime: 0,
    jumpCut: false,
    wallSide: 0,
    wallNormal: new Vector3(),
    mantle: null,
    landFallSpeed: 0,
    bobDist: 0,
    lastStep: 0,
  };
}

/** Reset a state to a respawn pose, clearing all velocity and movement state. */
export function respawnState(s: PlayerState, x: number, y: number, z: number): void {
  s.pos.set(x, y, z);
  s.vel.set(0, 0, 0);
  s.mode = 'air';
  s.grounded = false;
  s.height = STAND_HEIGHT;
  s.eye = EYE_STAND;
  s.crouch = 0;
  s.crouchTarget = 0;
  s.coyote = 0;
  s.jumpBuffer = 0;
  s.slideTime = 0;
  s.wallTime = 0;
  s.wallCooldown = 0;
  s.airTime = 0;
  s.jumpCut = false;
  s.wallSide = 0;
  s.wallNormal.set(0, 0, 0);
  s.mantle = null;
  s.landFallSpeed = 0;
}
