/**
 * A scripted runner that plays the course through the same PlayerInput a human produces.
 * Used to prove the level can be finished (and from every checkpoint).
 */
import { PlayerController } from '../src/player/PlayerController';
import { idleInput, type PlayerEvent, type PlayerState } from '../src/player/types';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { createLevel } from '../src/world/Level';
import type { LevelData } from '../src/world/types';

export const DT = 1 / 120;

export interface Leg {
  name: string;
  /** Point on the ground to run toward; null keeps the current heading. */
  aim: [number, number] | null;
  until: (s: PlayerState) => boolean;
  /** Pressed once when the leg ends. */
  then?: 'jump' | 'interact';
  slide?: boolean;
}

const north = (z: number) => (s: PlayerState) => s.pos.z <= z;
const east = (x: number) => (s: PlayerState) => s.pos.x >= x;
const landed = (s: PlayerState) => s.mode === 'ground';

/** Legs grouped by the checkpoint they start from. */
export const ROUTE: Leg[][] = [
  [
    { name: 'run to barrier', aim: [0, -30], until: north(-16.9), then: 'interact' },
    { name: 'to duct', aim: [0, -40], until: north(-31) },
    { name: 'slide duct', aim: [0, -45], until: north(-36.5), slide: true },
    { name: 'gap 1', aim: [0, -70], until: north(-51.3), then: 'jump' },
    { name: 'roof 2', aim: [0, -90], until: north(-77.3), then: 'jump' },
    { name: 'roof 3', aim: [0, -110], until: north(-99.3), then: 'jump' },
    { name: 'to pad', aim: [0, -130], until: north(-121.9), then: 'jump' },
    { name: 'up to roof 5', aim: [0, -136], until: (s) => s.pos.z < -129 && landed(s) },
  ],
  [
    { name: 'turn east', aim: [7, -140], until: east(5) },
    { name: 'gap to vents', aim: [20, -140], until: east(9.3), then: 'jump' },
    { name: 'to duct 1', aim: [40, -140], until: east(25.5) },
    { name: 'slide 1', aim: [40, -140], until: east(31), slide: true },
    { name: 'to unit', aim: [50, -140], until: east(33.6), then: 'interact' },
    { name: 'to duct 2', aim: [60, -140], until: east(41) },
    { name: 'slide 2', aim: [60, -140], until: east(50), slide: true },
    { name: 'to block', aim: [70, -140], until: east(53.8), then: 'interact' },
    { name: 'to duct 3', aim: [75, -140], until: east(61) },
    { name: 'slide 3', aim: [75, -140], until: east(66.5), slide: true },
    { name: 'gap to wall roof', aim: [100, -140], until: east(79.3), then: 'jump' },
  ],
  [
    { name: 'line up', aim: [98.4, -143], until: (s) => s.pos.x > 97.9 || s.pos.z < -145 },
    { name: 'approach wall', aim: [98.45, -175], until: north(-156.3), then: 'jump' },
    { name: 'wall run', aim: null, until: (s) => s.pos.z < -171 && landed(s) },
  ],
  [
    { name: 'to barrier', aim: [95, -190], until: north(-182.9), then: 'interact' },
    { name: 'gap', aim: [95, -215], until: north(-199.3), then: 'jump' },
    { name: 'to duct', aim: [95, -220], until: north(-208.3) },
    { name: 'slide', aim: [93, -220], until: north(-213), slide: true },
    { name: 'climb', aim: [90, -228], until: north(-220.4), then: 'jump' },
    { name: 'onto ledge', aim: [89.6, -228], until: (s) => s.pos.y > 61.5 && landed(s) },
    { name: 'to edge', aim: [89.6, -240], until: north(-230.8), then: 'jump' },
    { name: 'wall run', aim: null, until: north(-240), then: 'jump' },
    { name: 'kick off', aim: null, until: (s) => s.pos.z < -244 && landed(s) },
  ],
  [
    { name: 'turn east', aim: [99, -256], until: east(96.5) },
    { name: 'to block', aim: [108, -256], until: east(100.8), then: 'interact' },
    { name: 'gap', aim: [120, -256], until: east(111.3), then: 'jump' },
    { name: 'to cable', aim: [145, -256], until: east(135.6), then: 'jump' },
    { name: 'ride', aim: null, until: (s) => s.pos.x > 193 && landed(s) },
  ],
  [
    { name: 'gap', aim: [225, -256], until: east(213.2), then: 'jump' },
    { name: 'to duct', aim: [235, -256], until: east(224.5) },
    { name: 'slide', aim: [235, -256], until: east(230.5), slide: true },
    { name: 'gap to plant deck', aim: [260, -256], until: east(239.3), then: 'jump' },
    { name: 'to block', aim: [260, -256], until: east(251.4), then: 'interact' },
    { name: 'to deck', aim: [270, -256], until: east(259.2), then: 'jump' },
    { name: 'onto deck', aim: [270, -256], until: (s) => s.pos.x > 262 && landed(s) },
    { name: 'drop', aim: [285, -256], until: east(271.3), then: 'jump' },
    { name: 'land', aim: [285, -256], until: (s) => s.pos.x > 279 && landed(s) },
  ],
  [
    { name: 'to duct 1', aim: [300, -256], until: east(288.5) },
    { name: 'slide 1', aim: [300, -256], until: east(294), slide: true },
    { name: 'around unit', aim: [303, -253.4], until: east(302) },
    { name: 'to duct 2', aim: [310, -256], until: east(303.5) },
    { name: 'slide 2', aim: [316, -256], until: east(308.5), slide: true },
    { name: 'line up bridge', aim: [313, -256], until: east(312.4) },
    { name: 'onto bridge', aim: [338, -256], until: east(330.2), then: 'jump' },
    { name: 'off bridge', aim: [356, -256], until: (s) => s.pos.x > 336 && landed(s) },
    { name: 'gap', aim: [371, -256], until: east(359.3), then: 'jump' },
    { name: 'to block', aim: [381, -256], until: east(372.4), then: 'interact' },
    { name: 'finish', aim: [400, -256], until: east(390) },
  ],
];

export interface RunResult {
  ok: boolean;
  seconds: number;
  failedAt: string | null;
  events: PlayerEvent[];
  trace: string[];
}

export function createRun(level: LevelData = createLevel()) {
  const world = new CollisionWorld(level.solids);
  const player = new PlayerController(world, level.ziplines);
  return { level, world, player };
}

/** Runs legs from checkpoint `fromSection` (0 = level start) to the end of `toSection`. */
export function runRoute(fromSection = 0, toSection = ROUTE.length - 1, dt = DT): RunResult {
  const { level, player } = createRun();
  const start =
    fromSection === 0
      ? level.start
      : { pos: level.checkpoints[fromSection - 1].spawn, yaw: level.checkpoints[fromSection - 1].yaw };
  player.reset(start.pos, start.yaw);

  const events: PlayerEvent[] = [];
  const trace: string[] = [];
  const legs = ROUTE.slice(fromSection, toSection + 1).flat();
  let elapsed = 0;
  let press: Leg['then'];

  for (const leg of legs) {
    let inLeg = 0;
    while (!leg.until(player.state)) {
      const s = player.state;
      const input = idleInput();
      input.moveZ = 1;
      input.sprint = true;
      input.jumpHeld = s.mode === 'air';
      input.slideHeld = !!leg.slide;
      if (press === 'jump') input.jumpPressed = input.jumpHeld = true;
      if (press === 'interact') input.interactPressed = true;
      press = undefined;
      if (leg.aim && (s.mode === 'ground' || s.mode === 'slide')) {
        s.yaw = Math.atan2(-(leg.aim[0] - s.pos.x), -(leg.aim[1] - s.pos.z));
      }
      player.step(input, dt);
      events.push(...player.drainEvents());
      elapsed += dt;
      inLeg += dt;
      const { pos, mode } = player.state;
      if (inLeg > 14 || pos.y < level.killHeight(pos.x, pos.z)) {
        return {
          ok: false,
          seconds: elapsed,
          failedAt: `${leg.name} at (${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}) ${mode}`,
          events,
          trace,
        };
      }
    }
    const { pos, vel, mode } = player.state;
    trace.push(
      `${elapsed.toFixed(2)}s ${leg.name}: (${pos.x.toFixed(1)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(1)}) ${mode} v=${Math.hypot(vel.x, vel.z).toFixed(1)}`,
    );
    press = leg.then;
  }
  return { ok: true, seconds: elapsed, failedAt: null, events, trace };
}
