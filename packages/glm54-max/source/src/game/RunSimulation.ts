/**
 * RunSimulation - the rules of a single run, independent of rendering.
 *
 * The game loop feeds it one InputState per fixed step; headless tests do the
 * same thing in Node. Because both use this class, a level that is proven
 * completable in the test harness is completable in the browser.
 */

import { PlayerController } from '../player/PlayerController.ts';
import { PlayerPhysics } from '../player/PlayerPhysics.ts';
import { CheckpointTracker } from '../world/Checkpoints.ts';
import type { Checkpoint } from '../world/Checkpoints.ts';
import type { InputState } from './Input.ts';
import type { LevelData } from '../world/Level.ts';
import type { SpawnPoint } from '../player/PlayerController.ts';

export type RunEvent =
  | { type: 'checkpoint'; checkpoint: Checkpoint }
  | { type: 'finish'; time: number }
  | { type: 'respawn'; checkpoint: Checkpoint | null }
  | { type: 'start' };

export class RunSimulation {
  readonly level: LevelData;
  readonly player: PlayerController;
  readonly checkpoints: CheckpointTracker;

  time = 0;
  started = false;
  finished = false;
  /** Events produced by the most recent step (consumed by the game each step). */
  events: RunEvent[] = [];
  respawnCount = 0;

  constructor(level: LevelData) {
    this.level = level;
    this.player = new PlayerController(new PlayerPhysics(level.collision));
    this.checkpoints = new CheckpointTracker(level.checkpoints);
    this.reset();
  }

  reset(): void {
    this.time = 0;
    this.started = false;
    this.finished = false;
    this.respawnCount = 0;
    this.events = [];
    this.checkpoints.reset();
    this.player.respawn(this.level.spawn);
  }

  get spawn(): SpawnPoint {
    return this.checkpoints.spawn(this.level.spawn);
  }

  /** Kills the player (fell off the rooftops, or pressed R) and respawns at the latest checkpoint. */
  respawn(manual: boolean): void {
    const cp = this.checkpoints.checkpoints[this.checkpoints.current] ?? null;
    this.player.respawn(this.spawn);
    if (!manual) this.respawnCount++;
    this.events.push({ type: 'respawn', checkpoint: cp });
  }

  /** Advances the run by one fixed step. */
  step(input: InputState, dt: number): void {
    this.events = [];
    if (this.finished) return;

    if (!this.started && (input.forward || input.back || input.left || input.right || input.jumpPressed)) {
      this.started = true;
      this.events.push({ type: 'start' });
    }
    if (this.started) this.time += dt;

    this.player.step(input, dt);

    const p = this.player.pos;
    const cp = this.checkpoints.update(p.x, p.y, p.z);
    if (cp) this.events.push({ type: 'checkpoint', checkpoint: cp });

    const f = this.level.finish;
    if (p.x > f.minX && p.x < f.maxX && p.y > f.minY && p.y < f.maxY && p.z > f.minZ && p.z < f.maxZ) {
      this.finished = true;
      this.events.push({ type: 'finish', time: this.time });
      return;
    }

    if (p.y < this.level.killY) this.respawn(false);
  }
}
