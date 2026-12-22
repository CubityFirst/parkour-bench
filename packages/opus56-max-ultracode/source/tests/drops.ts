import { PlayerController } from '../src/player/PlayerController';
import { idleIntent, type PlayerIntent } from '../src/player/PlayerState';
import { TUNING } from '../src/player/tuning';
import type { Solid } from '../src/world/CollisionWorld';
import type { Level } from '../src/world/Level';
import { STEP } from './harness';
import { depthInto, RADIUS } from './measure';
import { fork } from './play';

/**
 * Puts runners into every nook of the course and finds out whether a player
 * could get them out again.
 */

/** Getting this far from where they were, or falling off, counts as having got away. */
const AWAY = 3;
const FALLEN = 6;

/** A runner somewhere at rest, however cramped: standing if there is room, otherwise ducking. Null where nobody could be. */
export function dropAt(level: Level, x: number, y: number, z: number): PlayerController | null {
  const { standHeight, lowHeight } = TUNING.body;
  const low = !fits(level, x, y, z, standHeight);
  if (low && !fits(level, x, y, z, lowHeight)) return null;
  const player = new PlayerController(level.collision, level.ziplines);
  player.spawn(x, y, z);
  if (low) {
    player.body.height = lowHeight;
    if (player.body.mode === 'ground') player.body.mode = 'crouch';
  }
  // Let them come to rest first.
  for (let i = 0; i < 1.2 / STEP; i++) player.step(idleIntent(), STEP);
  player.events.length = 0;
  return player;
}

/** Whether a body of this height standing here would touch nothing. */
export function fits(level: Level, x: number, y: number, z: number, height: number): boolean {
  const { solids } = level.collision;
  return !solids.some((solid) => (
    solid.maxX > x - RADIUS && solid.minX < x + RADIUS && solid.maxZ > z - RADIUS && solid.minZ < z + RADIUS
    && solid.bottom < y + height && solid.topAt(x, z) > y + 0.001 && depthInto(solid, x, z) > 0
  ));
}

type Plan = (intent: PlayerIntent, step: number) => void;

/** What people do when they feel stuck, simplest first. Each is tried in every direction. */
const PLANS: readonly Plan[] = [
  () => {},
  (intent, step) => {
    intent.jumpPressed = step % 60 === 0;
    intent.jumpHeld = true;
  },
  (intent, step) => {
    intent.slidePressed = step === 0;
    intent.slideHeld = true;
  },
  (intent, step) => { intent.usePressed = step % 30 === 0; },
  (intent, step) => {
    intent.jumpPressed = step % 90 === 0;
    intent.jumpHeld = true;
    intent.usePressed = step % 90 === 40;
  },
];

/** Whether anything a player would think of gets them away from here. */
export function getsAway(level: Level, player: PlayerController): boolean {
  return PLANS.some((plan) => {
    for (let i = 0; i < 12; i++) {
      const yaw = (i / 12) * 2 * Math.PI + 0.1;
      if (tryPlan(level, player, yaw, plan)) return true;
    }
    return false;
  });
}

function tryPlan(level: Level, player: PlayerController, yaw: number, plan: Plan): boolean {
  const trial = fork(player, level.collision, level.ziplines);
  const { body } = trial;
  const { x, y, z } = body;
  for (let step = 0; step < 2.5 / STEP; step++) {
    const intent = idleIntent(yaw);
    intent.forward = 1;
    intent.sprint = true;
    plan(intent, step);
    trial.step(intent, STEP);
    if (Math.hypot(body.x - x, body.z - z) > AWAY || body.y < y - FALLEN) return true;
  }
  return false;
}

/** Spots around and on top of one solid: hard against each side, a little off it, over its edges and in the middle. */
export function spotsAround(solid: Solid, next: () => number): { x: number; y: number; z: number }[] {
  const spots: { x: number; y: number; z: number }[] = [];
  const add = (localX: number, localZ: number, y: number): void => {
    spots.push({
      x: solid.x + localX * solid.cos + localZ * solid.sin,
      z: solid.z - localX * solid.sin + localZ * solid.cos,
      y,
    });
  };
  for (const [side, hx, hz] of [[0, solid.hx, solid.hz], [1, solid.hz, solid.hx]] as const) {
    for (const sign of [-1, 1]) {
      const along = (next() * 2 - 1) * (hz + RADIUS);
      const off = sign * (hx + RADIUS + 0.005 + (next() < 0.5 ? 0 : next() * 0.8));
      const y = solid.top + (next() < 0.5 ? 0.3 : -next() * Math.min(3, solid.top - solid.bottom));
      if (side === 0) add(off, along, y);
      else add(along, off, y);
    }
  }
  add((next() * 2 - 1) * solid.hx, (next() * 2 - 1) * solid.hz, solid.top + 0.3);
  // Underneath, for anything that hangs.
  add((next() * 2 - 1) * solid.hx, (next() * 2 - 1) * solid.hz, solid.bottom - TUNING.body.lowHeight - next() * 0.2);
  return spots;
}
