/**
 * Course progress: which checkpoint is active, whether the player has fallen off the course,
 * whether the finish line has been crossed, and which control hint (if any) applies right now.
 * Pure logic over level data and player state.
 */
import type { AABB } from '../core/math';
import { TUNING } from '../player/Tuning';
import type { PlayerEvent, PlayerState } from '../player/PlayerTypes';
import type { Checkpoint, HintMove, HintZone, LevelData } from './LevelTypes';

export type CourseEvent =
  | { type: 'checkpoint'; checkpoint: Checkpoint }
  | { type: 'fell'; checkpoint: Checkpoint }
  | { type: 'finish' };

/** A wall run counts as learned once it has been held this long. */
const WALL_RUN_LEARNED_SECONDS = 0.5;
/** Walking pace that counts as having moved off the spot. */
const MOVE_LEARNED_SPEED = 1.5;
/** Share of sprint speed that counts as sprinting. */
const SPRINT_LEARNED_FACTOR = 0.95;

/** True if the player's hull touches the volume. */
function hullTouches(state: PlayerState, v: AABB): boolean {
  const half = TUNING.HULL_HALF_WIDTH;
  const p = state.pos;
  return (
    p.x + half >= v.minX && p.x - half <= v.maxX &&
    p.z + half >= v.minZ && p.z - half <= v.maxZ &&
    p.y + state.hullHeight >= v.minY && p.y <= v.maxY
  );
}

export class CheckpointSystem {
  private activeIndex = 0;
  private finished = false;

  /** Per hint zone: the player has been inside it during this run. */
  private readonly hintSeen: boolean[];
  /** Per hint zone: the move it teaches has been performed since it was first seen. */
  private readonly hintRetired: boolean[];
  /** Respawns since the active checkpoint was reached. */
  private fallsSinceStop = 0;
  /** Ticks counted by `update`, to time a wall run. */
  private ticks = 0;
  private wallRunStartTick = -1;

  constructor(private readonly level: LevelData) {
    this.hintSeen = level.hints.map(() => false);
    this.hintRetired = level.hints.map(() => false);
  }

  /** Back to the start of the course. */
  reset(): void {
    this.activeIndex = 0;
    this.finished = false;
    this.hintSeen.fill(false);
    this.hintRetired.fill(false);
    this.fallsSinceStop = 0;
    this.ticks = 0;
    this.wallRunStartTick = -1;
  }

  /** Make the given checkpoint the active one, as if the course had been run up to it. */
  activate(id: number): void {
    this.activeIndex = Math.max(0, Math.min(this.level.checkpoints.length - 1, Math.floor(id)));
    this.finished = false;
    this.fallsSinceStop = 0;
  }

  /** The checkpoint the player respawns at. */
  get active(): Checkpoint {
    return this.level.checkpoints[this.activeIndex]!;
  }

  get activeId(): number {
    return this.activeIndex;
  }

  get count(): number {
    return this.level.checkpoints.length;
  }

  /**
   * Call once per fixed tick. Returns at most one event; a fall takes priority so a player who
   * drops past a trigger on the way down is still sent back.
   */
  update(state: PlayerState): CourseEvent | null {
    if (this.finished) return null;
    this.ticks++;
    this.trackHints(state);

    if (state.pos.y < this.active.killY) {
      return { type: 'fell', checkpoint: this.active };
    }

    if (hullTouches(state, this.level.finish.trigger)) {
      this.finished = true;
      return { type: 'finish' };
    }

    // Later checkpoints win, so a racing line that skips one still registers the furthest reached.
    const checkpoints = this.level.checkpoints;
    for (let i = checkpoints.length - 1; i > this.activeIndex; i--) {
      const checkpoint = checkpoints[i]!;
      if (hullTouches(state, checkpoint.trigger)) {
        this.activeIndex = i;
        this.fallsSinceStop = 0;
        return { type: 'checkpoint', checkpoint };
      }
    }
    return null;
  }

  /** The player was sent back to the active checkpoint (by a fall or by choice). */
  noteRespawn(): void {
    this.fallsSinceStop++;
    this.wallRunStartTick = -1;
  }

  /** Feed of the player's moves, so hints can retire once their move has been performed. */
  notePlayerEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.retireHints('jump');
        break;
      case 'slideStart':
        this.retireHints('slide');
        break;
      case 'vault':
        this.retireHints('vault');
        break;
      case 'mantle':
        this.retireHints('climb');
        break;
      case 'wallRunStart':
        this.wallRunStartTick = this.ticks;
        break;
      case 'wallRunEnd':
      case 'wallJump':
        if (this.wallRunStartTick >= 0 && (this.ticks - this.wallRunStartTick) * TUNING.FIXED_DT >= WALL_RUN_LEARNED_SECONDS) {
          this.retireHints('wallrun');
        }
        this.wallRunStartTick = -1;
        break;
      default:
        break;
    }
  }

  /** The control hint for where the player is standing, if any (the last matching zone wins). */
  hintAt(state: PlayerState): HintZone | null {
    const hints = this.level.hints;
    for (let i = hints.length - 1; i >= 0; i--) {
      const zone = hints[i]!;
      if (this.hintRetired[i]) continue;
      if (zone.afterFalls !== undefined && this.fallsSinceStop < zone.afterFalls) continue;
      if (hullTouches(state, zone.trigger)) return zone;
    }
    return null;
  }

  /** Note which hint zones the player has entered, and retire the ones about moving and sprinting. */
  private trackHints(state: PlayerState): void {
    const hints = this.level.hints;
    for (let i = 0; i < hints.length; i++) {
      if (!this.hintSeen[i] && hullTouches(state, hints[i]!.trigger)) this.hintSeen[i] = true;
    }
    if (state.speed >= MOVE_LEARNED_SPEED) this.retireHints('move');
    if (state.grounded && state.speed >= TUNING.SPRINT_SPEED * SPRINT_LEARNED_FACTOR) this.retireHints('sprint');
  }

  /** Retire every hint teaching `move` that the player has already seen. */
  private retireHints(move: HintMove): void {
    const hints = this.level.hints;
    for (let i = 0; i < hints.length; i++) {
      if (this.hintSeen[i] && hints[i]!.until === move) this.hintRetired[i] = true;
    }
  }
}
