import { Vector3 } from 'three';
import { FIXED_DT } from '../src/config';
import { PlayerController } from '../src/player/PlayerController';
import type { PlayerEvent, PlayerInput } from '../src/player/PlayerState';
import { type Box, CollisionWorld, type RampShape } from '../src/world/CollisionWorld';
import type { ZipLine } from '../src/player/ParkourSystem';

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/** A controller plus held keys, stepped by hand. */
export class Runner {
  readonly player: PlayerController;
  readonly log: PlayerEvent[] = [];
  time = 0;
  input: PlayerInput = {
    strafe: 0, forward: 0, sprint: false, jumpHeld: false, jumpPressed: false,
    crouchHeld: false, crouchPressed: false, interactPressed: false, yaw: 0, pitch: 0,
  };

  constructor(readonly world: CollisionWorld, zips: ZipLine[] = [], start = new Vector3()) {
    this.player = new PlayerController(world, zips);
    this.player.respawn(start);
  }

  static box(solids: Array<[number, number, number, number, number, number]>, ramps: RampShape[] = [], zips: ZipLine[] = [], start?: Vector3): Runner {
    const boxes: Box[] = solids.map(([minX, maxX, minY, maxY, minZ, maxZ]) => ({ minX, maxX, minY, maxY, minZ, maxZ }));
    return new Runner(new CollisionWorld(boxes, ramps), zips, start);
  }

  get state() { return this.player.state; }

  jump(): void { this.input.jumpHeld = true; this.input.jumpPressed = true; }
  crouch(): void { this.input.crouchHeld = true; this.input.crouchPressed = true; }
  vault(): void { this.input.interactPressed = true; }

  step(dt = FIXED_DT): void {
    this.player.step(this.input, dt);
    this.input.jumpPressed = this.input.crouchPressed = this.input.interactPressed = false;
    this.time += dt;
    this.log.push(...this.player.events.splice(0));
    const { x, y, z } = this.state.position;
    assert(Number.isFinite(x + y + z), 'position became NaN');
    if (!this.world.isFree({ minX: x - 0.34, maxX: x + 0.34, minY: y + 0.01, maxY: y + this.state.height - 0.02, minZ: z - 0.34, maxZ: z + 0.34 })
      && this.state.mode !== 'vault' && this.state.mode !== 'mantle') {
      throw new Error(`inside a solid at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)} (${this.state.mode})`);
    }
  }

  run(seconds: number, each?: (r: Runner) => void): void {
    for (let t = 0; t < seconds; t += FIXED_DT) { each?.(this); this.step(); }
  }

  until(done: (r: Runner) => boolean, limit: number, each?: (r: Runner) => void): boolean {
    for (let t = 0; t < limit; t += FIXED_DT) {
      if (done(this)) return true;
      each?.(this);
      this.step();
    }
    return done(this);
  }

  has(type: PlayerEvent['type']): boolean { return this.log.some((event) => event.type === type); }
}
