import { Vector3 } from 'three';
import { STAND_HEIGHT } from './constants.ts';

export type MoveMode = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle' | 'zip';

/** One fixed step worth of player intent. `*Pressed` flags are true for exactly one step. */
export interface SimInput {
  /** -1 left .. +1 right */
  moveX: number;
  /** -1 back .. +1 forward */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  actionPressed: boolean;
  yaw: number;
  pitch: number;
}

export const emptyInput = (): SimInput => ({
  moveX: 0,
  moveZ: 0,
  sprint: false,
  jumpHeld: false,
  jumpPressed: false,
  slideHeld: false,
  slidePressed: false,
  actionPressed: false,
  yaw: 0,
  pitch: 0,
});

/** Things that happened during a step. Audio, camera, body and HUD react to these. */
export type SimEvent =
  | { type: 'jump' }
  | { type: 'spring' }
  | { type: 'walljump'; side: -1 | 1 }
  | { type: 'land'; fallSpeed: number; hard: boolean; roll: boolean }
  | { type: 'step'; speed: number; onWall: boolean }
  | { type: 'slide-start' }
  | { type: 'slide-end' }
  | { type: 'wallrun-start'; side: -1 | 1 }
  | { type: 'wallrun-end' }
  | { type: 'vault'; duration: number }
  | { type: 'mantle'; duration: number }
  | { type: 'zip-start' }
  | { type: 'zip-end' }
  | { type: 'checkpoint'; index: number; name: string; time: number }
  | { type: 'respawn'; reason: 'fall' | 'manual' }
  | { type: 'finish'; time: number };

/** A vault or mantle in progress: a short authored curve whose clearance was checked up front. */
export interface ScriptedMove {
  elapsed: number;
  duration: number;
  from: Vector3;
  to: Vector3;
  /** Highest point of the arc (vault) or lip height (mantle). */
  apexY: number;
  exitVelocity: Vector3;
}

export interface PlayerState {
  /** Feet position (bottom centre of the collision box). */
  pos: Vector3;
  /** Feet position before the latest step, for render interpolation. */
  prevPos: Vector3;
  vel: Vector3;
  yaw: number;
  pitch: number;
  mode: MoveMode;
  /** Current collision height. */
  height: number;
  onGround: boolean;
  /** 0..1, built by sustained sprinting; raises top speed. */
  flow: number;
  coyote: number;
  jumpBuffer: number;
  slideBuffer: number;
  actionBuffer: number;
  /** True while a jump is still eligible for the early-release cut. */
  jumping: boolean;
  /** Did this time in the air start with a jump or parkour move (rather than running off)? */
  jumped: boolean;
  airTime: number;
  slideTime: number;
  boostCooldown: number;
  /** -1 wall on the left, +1 on the right, 0 none. */
  wallSide: -1 | 0 | 1;
  wallNormal: Vector3;
  wallTime: number;
  /** Identifier of the wall face last run, so it cannot be reused before touching ground. */
  wallKey: number;
  wallCount: number;
  wallCoyote: number;
  wallCooldown: number;
  /** Springboard multiplier of the surface currently stood on (0 = none). */
  groundSpring: number;
  move: ScriptedMove | null;
  zipIndex: number;
  zipDistance: number;
  zipSpeed: number;
  zipCooldown: number;
  zipBlend: number;
  zipOffset: Vector3;
  /** Footfall cycle in [0, 2): one unit per step, left then right. Drives sound and head bob. */
  stride: number;
  /** HUD prompts. */
  canVault: boolean;
  canZip: boolean;
}

export function createPlayerState(): PlayerState {
  return {
    pos: new Vector3(),
    prevPos: new Vector3(),
    vel: new Vector3(),
    yaw: 0,
    pitch: 0,
    mode: 'ground',
    height: STAND_HEIGHT,
    onGround: true,
    flow: 0,
    coyote: 0,
    jumpBuffer: 0,
    slideBuffer: 0,
    actionBuffer: 0,
    jumping: false,
    jumped: false,
    airTime: 0,
    slideTime: 0,
    boostCooldown: 0,
    wallSide: 0,
    wallNormal: new Vector3(),
    wallTime: 0,
    wallKey: -1,
    wallCount: 0,
    wallCoyote: 0,
    wallCooldown: 0,
    groundSpring: 0,
    move: null,
    zipIndex: -1,
    zipDistance: 0,
    zipSpeed: 0,
    zipCooldown: 0,
    zipBlend: 0,
    zipOffset: new Vector3(),
    stride: 0,
    canVault: false,
    canZip: false,
  };
}
