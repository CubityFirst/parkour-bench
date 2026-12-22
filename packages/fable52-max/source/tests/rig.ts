/**
 * Tiny test rig: a hand-built collision world plus the real player controller.
 * Tests run towards -Z (yaw 0) unless they turn the camera themselves.
 */
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { PlayerController, createInput } from '../src/player/PlayerController.ts';
import type { PlayerEvent } from '../src/player/PlayerController.ts';
import { FIXED_DT, TUNING } from '../src/player/Tuning.ts';
import type { ZipLine } from '../src/world/LevelTypes.ts';

/** [minX, minY, minZ, maxX, maxY, maxZ, flags?] */
export type Box = [number, number, number, number, number, number, number?];

export const FLOOR: Box = [-60, -1, -200, 60, 0, 60];

export class Rig {
  readonly world = new CollisionWorld();
  readonly player: PlayerController;
  readonly input = createInput();
  readonly events: PlayerEvent[] = [];
  time = 0;
  penetrations = 0;

  constructor(boxes: Box[], ziplines: ZipLine[] = []) {
    for (const b of boxes) this.world.add(b[0], b[1], b[2], b[3], b[4], b[5], b[6] ?? 0);
    this.world.finalize();
    this.player = new PlayerController(this.world);
    this.player.setWorld(this.world, ziplines);
  }

  place(x: number, y: number, z: number, yaw = 0): this {
    this.player.teleport(x, y, z);
    this.input.yaw = yaw;
    return this;
  }

  step(): void {
    const p = this.player;
    p.update(this.input, FIXED_DT);
    this.input.jumpPressed = false;
    this.input.crouchPressed = false;
    this.input.interactPressed = false;
    this.time += FIXED_DT;
    for (const e of p.events) this.events.push(e);
    p.events.length = 0;
    const b = p.body;
    if (!Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz)) throw new Error(`NaN in body at t=${this.time}`);
    if (this.world.overlapCylinder(b.x, b.y, b.z, TUNING.radius, b.height, 0.004)) this.penetrations++;
  }

  /** Step for a number of seconds. The callback may return true to stop early. */
  run(seconds: number, each?: (rig: Rig) => boolean | void): void {
    const steps = Math.round(seconds / FIXED_DT);
    for (let i = 0; i < steps; i++) {
      this.step();
      if (each && each(this) === true) return;
    }
  }

  /** Step until the predicate holds; throws if it never does. */
  until(predicate: (rig: Rig) => boolean, maxSeconds: number, what: string): void {
    const steps = Math.round(maxSeconds / FIXED_DT);
    for (let i = 0; i < steps; i++) {
      this.step();
      if (predicate(this)) return;
    }
    throw new Error(`timed out waiting for: ${what}`);
  }

  count(type: PlayerEvent['type']): number {
    let n = 0;
    for (const e of this.events) if (e.type === type) n++;
    return n;
  }

  /** Hold forward + sprint. */
  forward(sprint = true): this {
    this.input.moveZ = 1;
    this.input.moveX = 0;
    this.input.sprint = sprint;
    return this;
  }

  release(): this {
    this.input.moveZ = 0;
    this.input.moveX = 0;
    this.input.sprint = false;
    this.input.jumpHeld = false;
    this.input.crouchHeld = false;
    return this;
  }

  jump(hold = true): void {
    this.input.jumpPressed = true;
    this.input.jumpHeld = hold;
  }

  get speed(): number {
    return Math.hypot(this.player.body.vx, this.player.body.vz);
  }
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function near(actual: number, expected: number, tolerance: number, what: string): void {
  if (!(Math.abs(actual - expected) <= tolerance)) {
    throw new Error(`${what}: expected ${expected} ± ${tolerance}, got ${actual.toFixed(4)}`);
  }
}

export function between(actual: number, lo: number, hi: number, what: string): void {
  if (!(actual >= lo && actual <= hi)) throw new Error(`${what}: expected ${lo}..${hi}, got ${actual.toFixed(4)}`);
}
