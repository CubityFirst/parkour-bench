import { Vector3 } from 'three';
import { BODY } from '../config';

export type MoveMode = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle' | 'zip';

/** One fixed step of player intent, already detached from any real device. */
export interface PlayerInput {
  /** -1 left .. 1 right */
  strafe: number;
  /** -1 back .. 1 forward */
  forward: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  crouchHeld: boolean;
  crouchPressed: boolean;
  interactPressed: boolean;
  /** Radians. 0 looks down -Z, positive turns left. */
  yaw: number;
  pitch: number;
}

export type PlayerEvent =
  | { type: 'step'; foot: -1 | 1; speed: number }
  | { type: 'jump'; from: 'ground' | 'slide' | 'wall' | 'zip' | 'ramp' }
  | { type: 'land'; impact: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallStart'; side: -1 | 1 }
  | { type: 'wallEnd' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'zipStart' }
  | { type: 'zipEnd' };

/** The full simulated state of the runner. Rendering only ever reads it. */
export class PlayerState {
  /** Centre of the feet. */
  readonly position = new Vector3();
  readonly previousPosition = new Vector3();
  readonly velocity = new Vector3();
  mode: MoveMode = 'air';
  height = BODY.standHeight;
  grounded = false;
  /** Rise per metre of the ramp underfoot along the current velocity. */
  groundSlope = 0;
  /** Seconds since the feet last touched something. */
  airTime = 0;
  /** Seconds spent in the current mode. */
  modeTime = 0;

  /** -1 when the wall is on the left, 1 on the right, 0 when not wall running. */
  wallSide: -1 | 0 | 1 = 0;
  readonly wallNormal = new Vector3();

  /** 0..1 through a vault or mantle. */
  actionProgress = 0;
  /** Distance based run cycle. One full cycle (two steps) is 2*PI. */
  stridePhase = 0;
  /** Vertical snap from steps, consumed by the camera so stairs feel smooth. */
  pendingStepOffset = 0;

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }
}
