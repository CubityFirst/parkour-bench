/**
 * The rules of one run, free of any DOM or rendering: the controller, checkpoints, run timer,
 * fall/respawn handling and the finish line. The game and the headless tests share this.
 */
import type { PlayerEvent } from './events.ts';
import type { InputFrame } from '../input/InputFrame.ts';
import { PlayerController } from '../player/PlayerController.ts';
import { Checkpoints, insideVolume } from '../world/Checkpoints.ts';
import { CollisionWorld } from '../world/CollisionWorld.ts';
import type { LevelDefinition } from '../world/types.ts';

/** Time between falling off and reappearing (the screen fades during this). */
export const RESPAWN_DELAY = 0.6;

export class RunSession {
  readonly level: LevelDefinition;
  readonly world: CollisionWorld;
  readonly controller: PlayerController;
  readonly checkpoints: Checkpoints;

  /** Seconds on the run clock. Starts at the first movement input. */
  time = 0;
  running = false;
  finished = false;
  falls = 0;
  /** Run time at each checkpoint activation, by checkpoint index. */
  splits: (number | undefined)[] = [];
  /** Best finished time from earlier runs, if any. */
  best: number | null = null;

  private respawnIn = 0;
  private events: PlayerEvent[] = [];

  constructor(level: LevelDefinition) {
    this.level = level;
    this.world = new CollisionWorld(level.solids);
    this.controller = new PlayerController(this.world, level);
    this.checkpoints = new Checkpoints(level.checkpoints);
    this.restart();
  }

  /** Yaw the player should face after the latest (re)spawn. */
  get spawnYaw(): number {
    return this.checkpoints.current.yaw;
  }

  get respawning(): boolean {
    return this.respawnIn > 0;
  }

  /** Start the whole level again. */
  restart(): void {
    this.checkpoints.reset();
    this.time = 0;
    this.running = false;
    this.finished = false;
    this.falls = 0;
    this.splits = [];
    this.respawnIn = 0;
    this.controller.respawn(this.checkpoints.current.spawn);
    this.events = this.controller.drainEvents();
  }

  /** Go back to the latest checkpoint; the clock keeps running. */
  restartFromCheckpoint(): void {
    if (this.finished) return;
    this.respawnIn = 0;
    this.controller.respawn(this.checkpoints.current.spawn);
    this.events.push(...this.controller.drainEvents());
  }

  /** Advance one fixed step and return everything that happened. */
  step(input: InputFrame, yaw: number, dt: number): PlayerEvent[] {
    if (!this.finished) this.advance(input, yaw, dt);
    const out = this.events;
    this.events = [];
    return out;
  }

  private advance(input: InputFrame, yaw: number, dt: number): void {
    if (!this.running && (input.moveForward !== 0 || input.moveStrafe !== 0 || input.jumpPressed)) this.running = true;
    if (this.running) this.time += dt;

    if (this.respawnIn > 0) {
      this.respawnIn -= dt;
      if (this.respawnIn <= 0) this.restartFromCheckpoint();
      return;
    }

    this.controller.step(input, yaw, dt);
    for (const event of this.controller.drainEvents()) {
      this.events.push(event);
      if (event.type === 'fall') {
        this.falls += 1;
        this.respawnIn = RESPAWN_DELAY;
      }
    }
    if (this.controller.dead) return;

    // Banked on solid ground only: passing over a trigger on the way to a fall is not having got there.
    const reached = this.controller.physics.grounded ? this.checkpoints.update(this.controller.position) : null;
    if (reached) {
      const previous = this.splits.slice(0, reached.index).reduce<number>((last, t) => t ?? last, 0);
      this.splits[reached.index] = this.time;
      this.events.push({
        type: 'checkpoint',
        index: reached.index,
        name: reached.name,
        time: this.time,
        split: this.time - previous,
      });
    }

    if (insideVolume(this.level.finish, this.controller.position)) {
      this.finished = true;
      this.running = false;
      const isNewBest = this.best === null || this.time < this.best;
      this.events.push({ type: 'finish', time: this.time, best: this.best, isNewBest });
      if (isNewBest) this.best = this.time;
    }
  }
}
