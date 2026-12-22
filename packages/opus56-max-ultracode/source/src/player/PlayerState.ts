import { TUNING } from './tuning';
import type { Solid, SurfaceKind } from '../world/CollisionWorld';

/** What the runner is doing right now. Exactly one mode is active at a time. */
export type MoveMode =
  | 'ground'
  | 'air'
  | 'slide'
  | 'crouch'
  | 'wallrun'
  | 'vault'
  | 'mantle'
  | 'zipline';

/** One fixed step's worth of player input, already independent of any device. */
export interface PlayerIntent {
  /** Strafe, -1 (left) to 1 (right). */
  strafe: number;
  /** -1 (back) to 1 (forward). */
  forward: number;
  /** View yaw in radians. 0 faces -Z; positive turns left. */
  yaw: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  /** Edges: true only on the first step after the key went down. */
  jumpPressed: boolean;
  slidePressed: boolean;
  usePressed: boolean;
}

export function idleIntent(yaw = 0): PlayerIntent {
  return {
    strafe: 0,
    forward: 0,
    yaw,
    sprint: false,
    jumpHeld: false,
    slideHeld: false,
    jumpPressed: false,
    slidePressed: false,
    usePressed: false,
  };
}

/** Things that just happened, for the camera, body, audio and HUD to react to. */
export type PlayerEvent =
  | { type: 'footstep'; side: -1 | 1; speed: number; surface: SurfaceKind; onWall: boolean }
  | { type: 'jump'; kind: 'ground' | 'wall' | 'launch' | 'zipline' }
  | { type: 'land'; impact: number; hard: boolean; surface: SurfaceKind }
  | { type: 'slideStart'; speed: number }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: -1 | 1 }
  | { type: 'wallRunEnd' }
  | { type: 'vault'; duration: number; side: -1 | 1 }
  | { type: 'mantle'; duration: number; height: number; side: -1 | 1 }
  | { type: 'ziplineStart' }
  | { type: 'ziplineEnd' }
  | { type: 'bump'; impact: number };

/** A short scripted move (vault or mantle) along a precomputed, collision-checked path. */
export interface ScriptedMove {
  time: number;
  duration: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  /** Height the feet have to clear, and between which moments (0..1) they are up there. */
  peakY: number;
  peakStart: number;
  peakEnd: number;
  /** Metres covered on the ground plane by the time the feet are up. */
  peakTravel: number;
  /** Speeds in m/s that keep the motion free of jolts: going in, when the feet are up, and rising. */
  entrySpeed: number;
  peakSpeed: number;
  riseSpeed: number;
  /** Where the hands take hold: on top, just past the near edge. */
  gripX: number;
  gripY: number;
  gripZ: number;
  exitVx: number;
  exitVy: number;
  exitVz: number;
}

/** The simulated body. Position is at the feet. */
export class PlayerState {
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;

  mode: MoveMode = 'air';
  /** Current collision height. */
  height: number = TUNING.body.standHeight;
  ground: Solid | null = null;
  modeTime = 0;
  airTime = 0;

  /** 0..1, built by clean running and spent by stopping. Raises the sprint cap. */
  momentum = 0;

  /** Wall-run details. `wallSide` is -1 when the wall is on the left, 1 on the right. */
  wallSide: -1 | 0 | 1 = 0;
  wallNx = 0;
  wallNz = 0;
  /** Direction of travel along the wall. */
  wallTx = 0;
  wallTz = 0;
  /** From the middle of the body to the wall. */
  wallDistance = 0;

  ziplineIndex = -1;
  /** Distance travelled along the current zipline. */
  ziplineDistance = 0;
  /** How far the body still is from hanging straight below the cable. */
  readonly swing = { x: 0, y: 0, z: 0 };

  script: ScriptedMove | null = null;

  /**
   * Height the feet were just moved by faster than the head would follow (steps,
   * clipped edges, vaults and climbs). The camera takes it over and eases it out.
   */
  stepOffset = 0;

  /** Running cycle in radians; a foot lands each time it passes a multiple of pi. */
  stride = 0;

  get speed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  /** Back to a clean standing state, for spawning and respawning. */
  reset(x: number, y: number, z: number): void {
    this.x = x;
    this.y = y;
    this.z = z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.mode = 'air';
    this.height = TUNING.body.standHeight;
    this.ground = null;
    this.modeTime = 0;
    this.airTime = 0;
    this.momentum = 0;
    this.wallSide = 0;
    this.ziplineIndex = -1;
    this.ziplineDistance = 0;
    Object.assign(this.swing, { x: 0, y: 0, z: 0 });
    this.script = null;
    this.stepOffset = 0;
    this.stride = 0;
  }
}
