/**
 * The whole game rules without any rendering: player, checkpoints, timer,
 * falling and finishing. Stepped at a fixed rate so behaviour does not depend
 * on the display frame rate.
 */
import { PlayerController } from '../player/PlayerController';
import type { GameEvent, InputFrame, LevelData } from '../types';
import { Checkpoints, inside } from '../world/Checkpoints';
import { CollisionWorld, decorColliders } from '../world/CollisionWorld';

export const FIXED_DT = 1 / 120;

export class Simulation {
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  readonly checkpoints: Checkpoints;
  /** Events since the consumer last cleared the list. */
  readonly events: GameEvent[] = [];
  time = 0;
  falls = 0;
  finished = false;
  splits: { label: string; time: number }[] = [];
  private started = false;

  constructor(readonly level: LevelData) {
    this.world = new CollisionWorld([...level.boxes, ...decorColliders(level.decor)]);
    this.player = new PlayerController(this.world, level, (e) => this.events.push(e));
    this.checkpoints = new Checkpoints(level);
    this.restartRun();
  }

  restartRun(): void {
    this.time = 0;
    this.falls = 0;
    this.finished = false;
    this.started = false;
    this.splits = [];
    this.checkpoints.reset();
    this.events.length = 0;
    this.place();
  }

  /** Back to the last checkpoint; the clock keeps running. */
  respawn(fell: boolean): void {
    if (this.finished) return;
    if (fell) this.falls++;
    this.place();
    this.events.push({ type: 'respawn', fell });
  }

  private place(): void {
    const { pos, yaw } = this.checkpoints.spawn;
    this.player.reset(pos[0], pos[1], pos[2], yaw);
  }

  step(input: InputFrame): void {
    const s = this.player.state;
    // The clock starts with the first movement.
    if (!this.started && (input.forward || input.strafe || input.jumpPressed)) this.started = true;
    if (this.started && !this.finished) this.time += FIXED_DT;

    this.player.update(FIXED_DT, input);

    if (s.pos.y < this.level.killY) {
      this.respawn(true);
      return;
    }
    const cp = this.checkpoints.update(s.pos);
    if (cp) {
      this.splits.push({ label: cp.label, time: this.time });
      this.events.push({ type: 'checkpoint', label: cp.label, index: cp.id + 1 });
    }
    if (!this.finished && inside(s.pos, this.level.finish.min, this.level.finish.max)) {
      this.finished = true;
      this.splits.push({ label: 'FINISH', time: this.time });
      this.events.push({ type: 'finish', time: this.time });
    }
  }
}
