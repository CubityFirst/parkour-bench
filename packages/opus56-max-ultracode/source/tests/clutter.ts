import { PlayerController } from '../src/player/PlayerController';
import { idleIntent } from '../src/player/PlayerState';
import { TUNING } from '../src/player/tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { random, STEP } from './harness';
import {
  depthInto, describeBody, describeSolid, isFinite, isOnFoot, isScripted, isSqueezed, RADIUS, worstOverlap,
} from './measure';
import { fork, RestlessHands, simulate } from './play';

/**
 * Turns someone restless loose in rooms full of random junk and watches for
 * anything a body must never do. The suite runs a few hundred of these rooms;
 * the same search can be left running for as long as anyone likes.
 */

/** What the junk is made of. Square boxes only, turned ones, or everything there is. */
export type ClutterKind = 'square' | 'turned' | 'mixed';

export interface ClutterReport {
  rooms: number;
  steps: number;
  /** Moments at which the runner was asked to walk away from where they were. */
  exits: number;
  problems: string[];
}

const HALF_ROOM = 8;
/** Slack for things that become level with the body as it rises or falls: feet and head are a little slimmer than the body. */
const NUDGE = 0.055;

export function buildClutter(next: () => number, kind: ClutterKind): CollisionWorld {
  const world = new CollisionWorld();
  world.addBox(0, 0, 60, 60, -10, 0);
  const wall = HALF_ROOM + 1;
  for (const [x, z] of [[wall, 0], [-wall, 0]] as const) world.addBox(x, z, 0.1, 2 * wall, 0, 40, { mantle: false });
  for (const [x, z] of [[0, wall], [0, -wall]] as const) world.addBox(x, z, 2 * wall, 0.1, 0, 40, { mantle: false });

  const pieces = 6 + Math.floor(next() * 22);
  for (let i = 0; i < pieces; i++) {
    const x = (next() - 0.5) * 2 * HALF_ROOM;
    const z = (next() - 0.5) * 2 * HALF_ROOM;
    const yaw = kind === 'square' ? Math.floor(next() * 4) * Math.PI / 2 : next() * Math.PI;
    // Mostly slim things and now and then a big one; most stand on the floor, some hang.
    const width = 0.1 + next() ** 2 * 5;
    const depth = 0.1 + next() ** 2 * 5;
    const bottom = next() < 0.6 ? 0 : next() * 2.5;
    const top = bottom + 0.1 + next() ** 2 * 4;
    const shape = kind === 'mixed' ? next() : 1;
    if (shape < 0.2) {
      world.addCylinder(x, z, 0.1 + next() * 1.2, bottom, top);
    } else if (shape < 0.45) {
      const low = next() * 0.6;
      world.addRamp(x, z, 1 + next() * 4, 1.5 + next() * 5, -0.5, low, low + next() * 2.5, { yaw });
    } else {
      world.addBox(x, z, width, depth, bottom, top, { yaw });
    }
  }
  return world;
}

export function searchClutter(kind: ClutterKind, firstSeed: number, rooms: number, seconds: number): ClutterReport {
  const report: ClutterReport = { rooms: 0, steps: 0, exits: 0, problems: [] };
  for (let seed = firstSeed; seed < firstSeed + rooms; seed++) playInRoom(kind, seed, seconds, report);
  return report;
}

function playInRoom(kind: ClutterKind, seed: number, seconds: number, report: ClutterReport): void {
  const next = random(seed * 7919 + 13);
  const world = buildClutter(next, kind);
  const player = new PlayerController(world, []);
  const start = findRoom(world, next);
  if (!start) return;
  player.spawn(start.x, start.y, start.z);
  const { body } = player;
  const hands = new RestlessHands(next);
  report.rooms++;

  let { x, z, speed } = body;
  let wasScripted = false;
  /** Steps in a row spent too deep in something. Being pushed out over a few steps is fine. */
  let overlapping = 0;
  simulate(player, seconds, (intent) => hands.press(intent), (step) => {
    report.steps++;
    const complain = (what: string): true => {
      report.problems.push(`${kind} room ${seed}, step ${step}: ${what}, ${describeBody(body)}`);
      return true;
    };
    if (!isFinite(body)) return complain('position is no longer a number');
    if (body.y < -0.001) return complain('went through the floor');

    const scripted = isScripted(body);
    const shoved = Math.hypot(body.x - x, body.z - z) - Math.max(speed, body.speed) * STEP;
    if (!scripted && !wasScripted && shoved > NUDGE) return complain(`shoved ${shoved.toFixed(2)} m sideways`);
    ({ x, z, speed } = body);
    wasScripted = scripted;

    const { depth, solid } = worstOverlap(world, body);
    overlapping = !scripted && depth > 0.003 && !isSqueezed(world, body) ? overlapping + 1 : 0;
    if (overlapping > 3) return complain(`${depth.toFixed(3)} m inside ${describeSolid(solid)}`);

    if (step % 120 === 119 && isOnFoot(body)) {
      const exit = openDirection(world, player, next() * 2 * Math.PI);
      if (exit !== null) {
        report.exits++;
        if (!canWalk(player, world, exit)) return complain(`cannot walk off in the open direction ${exit.toFixed(2)}`);
      }
    }
    return false;
  });
}

function findRoom(world: CollisionWorld, next: () => number): { x: number; y: number; z: number } | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const x = (next() - 0.5) * 2 * HALF_ROOM;
    const z = (next() - 0.5) * 2 * HALF_ROOM;
    const y = next() < 0.5 ? 0 : next() * 5;
    if (!blocked(world, x, y, z, TUNING.body.standHeight)) return { x, y, z };
  }
  return null;
}

/** How far a body has to get to count as not stuck. */
const EXIT_DISTANCE = 0.4;

/** A heading in which nothing at all is in the way for a little while, or null when hemmed in. */
function openDirection(world: CollisionWorld, player: PlayerController, first: number): number | null {
  const { x, y, z, height } = player.body;
  for (let i = 0; i < 24; i++) {
    const yaw = first + (i / 24) * 2 * Math.PI;
    let open = true;
    for (let d = 0.04; open && d <= EXIT_DISTANCE + 0.04; d += 0.04) {
      open = !blocked(world, x - Math.sin(yaw) * d, y, z - Math.cos(yaw) * d, height);
    }
    if (open) return yaw;
  }
  return null;
}

function blocked(world: CollisionWorld, x: number, y: number, z: number, height: number): boolean {
  return world.solids.some((solid) => (
    solid.topAt(x, z) > y + 0.002 && solid.bottom < y + height && depthInto(solid, x, z, RADIUS) > 0
  ));
}

function canWalk(player: PlayerController, world: CollisionWorld, yaw: number): boolean {
  const walker = fork(player, world);
  const { x, z, height } = walker.body;
  let furthest = 0;
  for (let i = 0; i < 0.9 / STEP; i++) {
    const intent = idleIntent(yaw);
    intent.forward = 1;
    // Someone ducking stays down: the way may lead under something.
    intent.slideHeld = height < TUNING.body.standHeight;
    walker.step(intent, STEP);
    furthest = Math.max(furthest, Math.hypot(walker.body.x - x, walker.body.z - z));
  }
  return furthest > EXIT_DISTANCE * 0.8;
}
