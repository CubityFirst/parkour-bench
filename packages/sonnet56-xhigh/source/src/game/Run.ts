/**
 * One attempt at the course: the player, the clock, checkpoints, falls and the
 * finish. The game drives it from the render loop and the tests drive it
 * directly, so both exercise exactly the same rules.
 */
import { PlayerController, type MoveInput } from '../player/PlayerController.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { inZone, type Level } from '../world/Level.ts';

export type RunEvent =
  | { type: 'checkpoint'; name: string; split: number }
  | { type: 'respawn'; fell: boolean }
  | { type: 'finish'; time: number };

export class Run {
  readonly player: PlayerController;
  readonly checkpoints: Checkpoints;
  time = 0;
  started = false;
  finished = false;
  falls = 0;
  events: RunEvent[] = [];
  private readonly level: Level;

  constructor(level: Level) {
    this.level = level;
    this.player = new PlayerController(level);
    this.checkpoints = new Checkpoints(level.checkpoints);
    this.restart();
  }

  restart(): void {
    this.checkpoints.reset();
    const first = this.checkpoints.current;
    this.player.reset(first.spawn, first.yaw);
    this.time = 0;
    this.started = false;
    this.finished = false;
    this.falls = 0;
    this.events.length = 0;
  }

  respawn(fell: boolean): void {
    const point = this.checkpoints.current;
    this.player.reset(point.spawn, point.yaw);
    if (fell) this.falls++;
    this.events.push({ type: 'respawn', fell });
  }

  step(input: MoveInput, dt: number): void {
    if (this.finished) return;
    if (!this.started && (input.moveX !== 0 || input.moveZ !== 0 || input.jumpPressed)) {
      this.started = true;
    }
    if (this.started) this.time += dt;

    const player = this.player;
    player.update(input, dt);

    if (player.pos.y < this.checkpoints.current.killY) {
      this.respawn(true);
      return;
    }
    const reached = this.checkpoints.update(player.pos, player.state === 'ground' || player.state === 'slide');
    if (reached) this.events.push({ type: 'checkpoint', name: reached.name, split: this.time });
    if (inZone(this.level.finish, player.pos)) {
      this.finished = true;
      this.events.push({ type: 'finish', time: this.time });
    }
  }
}
