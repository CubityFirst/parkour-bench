import { PlayerController } from '../src/player/PlayerController';
import { idleIntent, type PlayerIntent } from '../src/player/PlayerState';
import type { CollisionWorld } from '../src/world/CollisionWorld';
import type { Zipline } from '../src/world/Zipline';
import { STEP } from './harness';

/**
 * Ways to operate a runner. Like `ScriptedRunner`, everything here only ever
 * produces input: what comes of it is up to the real controller.
 */

/** Steps a runner and looks at it after every step. Return true from `after` to stop early. */
export function simulate(
  player: PlayerController, seconds: number,
  control: (intent: PlayerIntent, step: number) => void,
  after: (step: number) => boolean | void = () => {},
): void {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const intent = idleIntent();
    control(intent, i);
    player.step(intent, STEP);
    const done = after(i);
    player.events.length = 0;
    if (done) return;
  }
}

/** Someone trying everything: keys held for a while and changed on a whim, the view swinging about. */
export class RestlessHands {
  private yaw: number;
  private turnRate = 0;
  private forward = 1;
  private strafe = 0;
  private sprint = true;
  private slide = false;
  private jump = false;

  constructor(private readonly next: () => number) {
    this.yaw = next() * 2 * Math.PI;
  }

  press(intent: PlayerIntent): void {
    const { next } = this;
    if (next() < 0.02) this.turnRate = next() < 0.5 ? 0 : (next() - 0.5) * 8;
    if (next() < 0.01) {
      this.forward = next() < 0.75 ? 1 : Math.floor(next() * 3) - 1;
      this.strafe = next() < 0.6 ? 0 : Math.floor(next() * 3) - 1;
      this.sprint = next() < 0.8;
    }
    if (next() < 0.02) {
      this.slide = !this.slide;
      intent.slidePressed = this.slide;
    }
    if (next() < 0.03) {
      this.jump = !this.jump;
      intent.jumpPressed = this.jump;
    }
    intent.usePressed = next() < 0.02;
    this.yaw += this.turnRate * STEP;
    intent.yaw = this.yaw;
    intent.forward = this.forward;
    intent.strafe = this.strafe;
    intent.sprint = this.sprint;
    intent.slideHeld = this.slide;
    intent.jumpHeld = this.jump;
  }
}

/** What the controller builds for itself. Everything else it holds is movement state. */
const OWN_PARTS = new Set(['body', 'events', 'physics', 'parkour', 'world', 'ziplines']);

/** An independent copy of a runner in the middle of whatever they are doing, so that one moment can be played on in many ways. */
export function fork(player: PlayerController, world: CollisionWorld, ziplines: readonly Zipline[] = []): PlayerController {
  const copy = new PlayerController(world, ziplines);
  for (const [key, value] of Object.entries(player)) {
    if (!OWN_PARTS.has(key)) Object.assign(copy, { [key]: duplicate(value) });
  }
  const { script, swing } = player.body;
  Object.assign(copy.body, player.body, { script: duplicate(script), swing: duplicate(swing) });
  return copy;
}

/** The same thing over again, sharing nothing with the original. */
function duplicate<T>(value: T): T {
  if (typeof value !== 'object' || value === null) return value;
  const parts = Object.entries(value).map(([key, part]) => [key, duplicate(part)]);
  return Object.assign(Object.create(Object.getPrototypeOf(value)), Object.fromEntries(parts));
}
