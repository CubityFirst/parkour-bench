import { Vector3 } from 'three';
import { PlayerController, type PlayerEvent, type PlayerInput } from '../src/player/PlayerController.ts';
import { TICK } from '../src/player/tuning.ts';
import { CollisionWorld, type ColliderSpec } from '../src/world/CollisionWorld.ts';
import { newInput } from './bot.ts';

/** A box given by its sides, which reads better in a test than a centre. */
export const box = (
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  [z0, z1]: [number, number],
  more: Partial<ColliderSpec> = {},
): ColliderSpec => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, width: x1 - x0, depth: z1 - z0, bottom: y0, top: y1, ...more });

/** A floor at height 0 that ends at `edge`, north of the start. */
export const floor = (edge = -400): ColliderSpec => box([-50, 50], [-5, 0], [edge, 50]);

type Press = 'jump' | 'slide' | 'vault';

/** A player on a small made-up stage. North (-Z) is straight ahead. */
export class Arena {
  readonly player: PlayerController;
  readonly input: PlayerInput = newInput();
  readonly events: PlayerEvent[] = [];
  time = 0;

  constructor(specs: readonly ColliderSpec[], start = new Vector3()) {
    const world = new CollisionWorld();
    for (const spec of specs) world.add(spec);
    this.player = new PlayerController(world, []);
    this.player.respawn(start);
    this.player.onEvent = (event) => this.events.push(event);
  }

  get at(): Vector3 {
    return this.player.body.position;
  }

  get speed(): number {
    return this.player.body.planarSpeed;
  }

  /** Taps a key; a jump or slide stays held until `release`. */
  press(key: Press): this {
    if (key === 'jump') this.input.jumpPressed = this.input.jumpHeld = true;
    if (key === 'slide') this.input.slidePressed = this.input.slideHeld = true;
    if (key === 'vault') this.input.vaultPressed = true;
    return this;
  }

  release(): this {
    this.input.jumpHeld = false;
    this.input.slideHeld = false;
    return this;
  }

  tick(): void {
    this.player.update(TICK, this.input);
    this.time += TICK;
    this.input.jumpPressed = false;
    this.input.slidePressed = false;
    this.input.vaultPressed = false;
  }

  run(seconds: number, each?: () => void): this {
    for (let i = 0; i < Math.round(seconds / TICK); i++) {
      this.tick();
      each?.();
    }
    return this;
  }

  /** Runs until something is true, and fails loudly if it never is. */
  until(condition: () => boolean, limit = 10): this {
    const end = this.time + limit;
    while (!condition()) {
      if (this.time > end) throw new Error(`Nothing happened within ${limit} s (z ${this.at.z.toFixed(2)}, ${this.player.state})`);
      this.tick();
    }
    return this;
  }
}
