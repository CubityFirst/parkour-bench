/* ============================================================================
   PlayerController — owns the player state + physics and tracks the previous
   fixed-step position so the renderer can interpolate for smooth motion at any
   frame rate.
   ========================================================================== */

import { Vector3 } from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import {
  PlayerState, InputFrame, StepEvents, createPlayerState, respawnState,
} from './PlayerState';
import { FIXED_DT } from '../game/constants';

export class PlayerController {
  readonly state: PlayerState;
  private physics = new PlayerPhysics();
  readonly prevPos = new Vector3();
  private readonly interp = new Vector3();

  constructor(x: number, y: number, z: number) {
    this.state = createPlayerState(x, y, z);
    this.prevPos.copy(this.state.pos);
  }

  fixedStep(input: InputFrame, world: CollisionWorld): StepEvents {
    this.prevPos.copy(this.state.pos);
    return this.physics.step(this.state, input, world, FIXED_DT);
  }

  /** Interpolated feet position for rendering. */
  interpolatedPos(alpha: number): Vector3 {
    return this.interp.lerpVectors(this.prevPos, this.state.pos, alpha);
  }

  respawn(x: number, y: number, z: number): void {
    respawnState(this.state, x, y + 0.05, z);
    this.prevPos.copy(this.state.pos);
  }

  get speed(): number {
    return Math.hypot(this.state.vel.x, this.state.vel.z);
  }
}
