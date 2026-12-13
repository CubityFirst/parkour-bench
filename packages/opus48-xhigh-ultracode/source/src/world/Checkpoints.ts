/* ============================================================================
   Checkpoints — tracks the active checkpoint, detects falls (respawn) and the
   finish trigger. Pure logic over the player state.
   ========================================================================== */

import type { PlayerState } from '../player/PlayerState';
import { CHECKPOINTS, FINISH, Checkpoint } from './Level';
import { KILL_Y } from '../game/constants';

export interface CheckpointUpdate {
  reached: Checkpoint | null; // a newly activated checkpoint this frame
  fell: boolean;
  finished: boolean;
}

export class CheckpointSystem {
  current = 0;

  reset(): void {
    this.current = 0;
  }

  get respawn(): Checkpoint['respawn'] {
    return CHECKPOINTS[this.current].respawn;
  }

  update(state: PlayerState): CheckpointUpdate {
    const out: CheckpointUpdate = { reached: null, fell: false, finished: false };

    if (state.pos.y < KILL_Y) {
      out.fell = true;
      return out;
    }

    if (state.grounded) {
      for (const cp of CHECKPOINTS) {
        if (cp.index > this.current && cp.triggerZ !== Infinity && state.pos.z <= cp.triggerZ) {
          this.current = cp.index;
          out.reached = cp;
        }
      }
    }

    if (state.pos.z < FINISH.z && Math.abs(state.pos.x - FINISH.x) < FINISH.halfWidth) {
      out.finished = true;
    }

    return out;
  }
}
