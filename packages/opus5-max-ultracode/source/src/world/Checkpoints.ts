/**
 * ROOFTOP FLOW - checkpoint, finish and hint triggers.
 *
 * Every test is an AABB containment test of the player's FEET position against a
 * trigger volume, tight in XZ and forgiving in Y: the trigger only has to
 * overlap the player's body column (feet .. feet + standing height) with a
 * step-height of slack at each end. That way a player who crosses a trigger
 * mid-jump, sliding, or stepping off a kerb still registers it, which matters
 * because the route crosses most triggers at 10 m/s.
 *
 * Progress is monotonic: `update()` only ever looks at checkpoints *ahead* of
 * the active one, so walking back through checkpoint 2 after reaching 4 can
 * never demote the respawn point, and a checkpoint is returned only on the step
 * it becomes active.
 */

import { PLAYER_HEIGHT_STAND, STEP_HEIGHT } from '../core/Constants.ts';
import type { CheckpointDef, HintDef, LevelDef, Vec3Tuple } from '../core/Types.ts';

/** Vertical slack added above and below every trigger volume. */
const TRIGGER_Y_PAD = STEP_HEIGHT;

/**
 * Is the player (feet at x,y,z) inside this volume?
 * XZ is a plain point-in-rectangle test; Y is the forgiving body-column overlap.
 */
function contains(
  center: Vec3Tuple,
  size: Vec3Tuple,
  x: number,
  y: number,
  z: number,
): boolean {
  const hx = Math.abs(size[0]) * 0.5;
  if (x < center[0] - hx || x > center[0] + hx) return false;

  const hz = Math.abs(size[2]) * 0.5;
  if (z < center[2] - hz || z > center[2] + hz) return false;

  const hy = Math.abs(size[1]) * 0.5;
  const bottom = center[1] - hy - TRIGGER_Y_PAD;
  const top = center[1] + hy + TRIGGER_Y_PAD;
  return y <= top && y + PLAYER_HEIGHT_STAND >= bottom;
}

export class CheckpointSystem {
  private readonly def: LevelDef;
  private activeIndex: number;
  /** Once-hints already shown since the last reset(), by hint index. */
  private readonly spentHints: boolean[];
  /** Hint volume the player is currently standing in, or -1. */
  private currentHint: number;

  constructor(def: LevelDef) {
    this.def = def;
    this.activeIndex = 0;
    this.spentHints = new Array<boolean>(def.hints.length).fill(false);
    this.currentHint = -1;
  }

  get active(): number {
    return this.activeIndex;
  }

  get total(): number {
    return this.def.checkpoints.length;
  }

  /** Returns the newly activated checkpoint, or null. Only ever moves forward. */
  update(x: number, y: number, z: number): CheckpointDef | null {
    const list = this.def.checkpoints;
    // Scan from the far end down: if two generous triggers overlap, the most
    // advanced one wins. Indices at or below the active one are never tested,
    // which is what makes re-entry silent and demotion impossible.
    for (let i = list.length - 1; i > this.activeIndex; i--) {
      const cp = list[i];
      if (contains(cp.trigger, cp.triggerSize, x, y, z)) {
        this.activeIndex = i;
        return cp;
      }
    }
    return null;
  }

  atFinish(x: number, y: number, z: number): boolean {
    const finish = this.def.finish;
    return contains(finish.trigger, finish.triggerSize, x, y, z);
  }

  /**
   * The hint volume the player is inside, or null.
   *
   * A hint whose `once` is not `false` is retired the moment the player leaves
   * its volume (or walks into a different hint), so it is shown for exactly one
   * visit per `reset()`. During that visit it keeps being returned, so the
   * caller can poll this once per frame and clear the HUD on null.
   */
  hintAt(x: number, y: number, z: number): HintDef | null {
    const hints = this.def.hints;
    for (let i = 0; i < hints.length; i++) {
      const hint = hints[i];
      if (hint.once !== false && this.spentHints[i]) continue;
      if (!contains(hint.pos, hint.size, x, y, z)) continue;
      if (this.currentHint !== i) {
        this.retireCurrentHint();
        this.currentHint = i;
      }
      return hint;
    }
    this.retireCurrentHint();
    return null;
  }

  spawn(): { x: number; y: number; z: number; yaw: number } {
    const list = this.def.checkpoints;
    if (list.length === 0) return { x: 0, y: 0, z: 0, yaw: 0 };
    const index = this.activeIndex < 0
      ? 0
      : this.activeIndex > list.length - 1
        ? list.length - 1
        : this.activeIndex;
    const cp = list[index];
    return { x: cp.spawn[0], y: cp.spawn[1], z: cp.spawn[2], yaw: cp.yaw };
  }

  /** Back to checkpoint 0 with every `once` hint re-armed. */
  reset(): void {
    this.activeIndex = 0;
    this.spentHints.fill(false);
    this.currentHint = -1;
  }

  private retireCurrentHint(): void {
    const i = this.currentHint;
    if (i < 0) return;
    this.currentHint = -1;
    if (this.def.hints[i].once !== false) this.spentHints[i] = true;
  }
}
