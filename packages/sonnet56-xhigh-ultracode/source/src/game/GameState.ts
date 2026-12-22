/**
 * One attempt at the course: the player, the clock, checkpoints, falls and the finish.
 * Has no rendering or DOM dependencies, so the tests can play the level headlessly.
 */
import { PlayerController } from '../player/PlayerController.ts';
import { horizontalSpeed } from '../player/PlayerPhysics.ts';
import type { SimEvent, SimInput } from '../player/types.ts';
import { playerInVolume } from '../world/Checkpoints.ts';
import { CollisionWorld } from '../world/CollisionWorld.ts';
import type { LevelData } from '../world/types.ts';

export class GameState {
  readonly level: LevelData;
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  /** Index of the latest checkpoint reached. */
  checkpoint = 0;
  /** Seconds on the clock. */
  time = 0;
  /** The clock starts with the first movement input. */
  running = false;
  finished = false;
  falls = 0;
  topSpeed = 0;
  /** Clock value when each checkpoint was first reached; index 0 is the start. */
  splits: number[] = [0];

  constructor(level: LevelData) {
    this.level = level;
    this.world = new CollisionWorld(level.boxes);
    this.player = new PlayerController(this.world, level.ziplines);
    this.restart();
  }

  /** Back to the start line with a fresh clock. */
  restart(): void {
    this.checkpoint = 0;
    this.time = 0;
    this.running = false;
    this.finished = false;
    this.falls = 0;
    this.topSpeed = 0;
    this.splits = [0];
    this.spawnAtCheckpoint();
  }

  /** Return to the latest checkpoint. The clock keeps running. */
  respawn(reason: 'fall' | 'manual', events: SimEvent[]): void {
    if (this.finished) return;
    if (reason === 'fall') this.falls++;
    this.spawnAtCheckpoint();
    events.push({ type: 'respawn', reason });
  }

  step(input: SimInput, dt: number, events: SimEvent[]): void {
    if (this.finished) {
      // Coast to a stop after the line: momentum, gravity and collision still apply.
      const idle = { ...input, moveX: 0, moveZ: 0, sprint: false, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, actionPressed: false };
      this.player.step(idle, dt, events);
      return;
    }

    if (!this.running && (input.moveX || input.moveZ || input.jumpPressed || input.slidePressed || input.actionPressed)) {
      this.running = true;
    }
    if (this.running) this.time += dt;

    const state = this.player.state;
    this.player.step(input, dt, events);
    this.topSpeed = Math.max(this.topSpeed, state.mode === 'zip' ? state.vel.length() : horizontalSpeed(state));

    const next = this.level.checkpoints;
    for (let i = next.length - 1; i > this.checkpoint; i--) {
      if (!playerInVolume(state, next[i].trigger)) continue;
      this.checkpoint = i;
      this.splits[i] = this.time;
      events.push({ type: 'checkpoint', index: i, name: next[i].name, time: this.time });
      break;
    }

    if (playerInVolume(state, this.level.finish)) {
      this.finished = true;
      this.running = false;
      events.push({ type: 'finish', time: this.time });
      return;
    }

    if (state.pos.y < this.level.checkpoints[this.checkpoint].killY) this.respawn('fall', events);
  }

  private spawnAtCheckpoint(): void {
    const c = this.level.checkpoints[this.checkpoint];
    this.player.spawn(c.spawn[0], c.spawn[1], c.spawn[2], c.yaw);
  }
}
