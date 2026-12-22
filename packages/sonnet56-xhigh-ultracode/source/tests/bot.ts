/**
 * A scripted runner for tests. It only produces input, exactly like a player at a keyboard,
 * so if it finishes, the course is completable with the shipped movement values.
 */
import { GameState } from '../src/game/GameState.ts';
import { FIXED_DT } from '../src/player/constants.ts';
import { emptyInput, type PlayerState, type SimEvent, type SimInput } from '../src/player/types.ts';
import { createLevel } from '../src/world/Level.ts';

export type Action = 'jump' | 'use' | 'slide' | 'release' | 'none';

export interface RouteStep {
  /** Steer toward this ground point [x, z] while waiting. */
  aim: [number, number];
  /** Advance to the next step once this is true. */
  when: (p: PlayerState) => boolean;
  act?: Action;
  label: string;
}

const north = (z: number) => (p: PlayerState) => p.pos.z < z;
const east = (x: number) => (p: PlayerState) => p.pos.x > x;

export const ROUTE: RouteStep[] = [
  { label: 'hurdle', aim: [0, -60], when: north(-16.2), act: 'jump' },
  { label: 'slide 1', aim: [0, -60], when: north(-29), act: 'slide' },
  { label: 'clear duct 1', aim: [0, -60], when: north(-37), act: 'release' },
  { label: 'gap 1', aim: [0, -75], when: north(-59.4), act: 'jump' },
  { label: 'gap 2', aim: [1, -100], when: north(-89.4), act: 'jump' },
  { label: 'line up bridge', aim: [2.2, -112], when: north(-110) },
  { label: 'cross bridge', aim: [2.2, -130], when: north(-128.5) },
  { label: 'springboard', aim: [2.2, -165], when: north(-150.6), act: 'jump' },
  { label: 'land corner', aim: [3, -168], when: (p) => p.pos.z < -160 && p.onGround },
  { label: 'turn east', aim: [20, -168], when: east(13.7), act: 'jump' },
  { label: 'duct A', aim: [70, -168], when: east(24.5), act: 'slide' },
  { label: 'clear A', aim: [70, -168], when: east(30.6), act: 'release' },
  { label: 'barrier', aim: [70, -168], when: east(38.4), act: 'jump' },
  { label: 'duct B', aim: [70, -168], when: east(46), act: 'slide' },
  { label: 'clear B', aim: [70, -168], when: east(55), act: 'release' },
  { label: 'duct C', aim: [78, -168], when: east(61.5), act: 'slide' },
  { label: 'clear C', aim: [78, -168], when: east(67.6), act: 'release' },
  { label: 'gap to wall roof', aim: [90, -168], when: east(73.6), act: 'jump' },
  { label: 'swing north', aim: [94.4, -171], when: (p) => p.pos.x > 90 && p.onGround },
  { label: 'approach wall', aim: [95.4, -178], when: north(-176) },
  { label: 'jump to wall', aim: [95.9, -185], when: north(-179), act: 'jump' },
  { label: 'run the wall', aim: [95.5, -215], when: north(-191), act: 'jump' },
  { label: 'land switchback', aim: [89, -202], when: (p) => p.onGround },
  { label: 'vault 1', aim: [89, -216], when: (p) => p.canVault && p.pos.z < -204.4, act: 'use' },
  { label: 'gap 3', aim: [89, -224], when: north(-213.5), act: 'jump' },
  { label: 'vault 2', aim: [88, -234], when: (p) => p.canVault && p.pos.z < -223, act: 'use' },
  { label: 'duct D', aim: [86, -234], when: north(-228), act: 'slide' },
  { label: 'clear D', aim: [84, -238], when: north(-233.6), act: 'release' },
  { label: 'approach left wall', aim: [82.5, -247], when: north(-242) },
  { label: 'jump to left wall', aim: [81.6, -252], when: north(-245.2), act: 'jump' },
  { label: 'run left wall', aim: [82.4, -285], when: north(-256.5), act: 'jump' },
  { label: 'land', aim: [88, -270], when: (p) => p.onGround },
  { label: 'climb ledge', aim: [89, -280], when: north(-266.3), act: 'jump' },
  { label: 'on the ledge', aim: [89, -289], when: (p) => p.onGround && p.pos.y > 41.5 },
  { label: 'grab cable', aim: [89, -300], when: north(-286.8), act: 'jump' },
  { label: 'ride', aim: [89, -360], when: (p) => p.mode !== 'zip' && p.pos.z < -340 && p.onGround },
  { label: 'turn for home', aim: [112, -352], when: east(103.4), act: 'jump' },
  { label: 'vault 3', aim: [135, -352], when: (p) => p.canVault && p.pos.x > 117.4, act: 'use' },
  { label: 'gap 4', aim: [140, -352], when: east(130.5), act: 'jump' },
  { label: 'duct E', aim: [158, -352], when: east(142), act: 'slide' },
  { label: 'clear E', aim: [160, -352], when: east(148.4), act: 'release' },
  { label: 'final leap', aim: [190, -352], when: east(158.3), act: 'jump' },
  { label: 'finish', aim: [200, -352], when: () => false },
];

export interface BotRun {
  game: GameState;
  events: SimEvent[];
  /** Label of the step that was active when the run ended. */
  step: string;
  log: string[];
}

export function yawToward(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(-(toX - fromX), -(toZ - fromZ));
}

/** Turns the route into one input per fixed step, the way a player's hands would. */
export function createDriver(route: RouteStep[] = ROUTE) {
  let index = 0;
  let slideHeld = false;
  let jumpHeldFor = 0;
  return {
    get label(): string {
      return route[index].label;
    },
    next(p: PlayerState, dt = FIXED_DT): { input: SimInput; reached: RouteStep | null } {
      const input: SimInput = emptyInput();
      const step = route[index];
      let reached: RouteStep | null = null;

      if (step.when(p)) {
        reached = step;
        if (step.act === 'jump') {
          input.jumpPressed = true;
          jumpHeldFor = 0.5;
        } else if (step.act === 'use') {
          input.actionPressed = true;
        } else if (step.act === 'slide') {
          input.slidePressed = true;
          slideHeld = true;
        } else if (step.act === 'release') {
          slideHeld = false;
        }
        index = Math.min(index + 1, route.length - 1);
      }

      const current = route[index];
      input.moveZ = 1;
      input.sprint = true;
      input.slideHeld = slideHeld;
      jumpHeldFor = Math.max(0, jumpHeldFor - dt);
      input.jumpHeld = jumpHeldFor > 0;
      // Steering at a point is also how the view lines up with a wall before running it.
      input.yaw = yawToward(p.pos.x, p.pos.z, current.aim[0], current.aim[1]);
      return { input, reached };
    },
  };
}

export function runRoute(route: RouteStep[] = ROUTE, maxSeconds = 240): BotRun {
  const game = new GameState(createLevel());
  const events: SimEvent[] = [];
  const log: string[] = [];
  const driver = createDriver(route);

  for (let tick = 0; tick < maxSeconds / FIXED_DT; tick++) {
    const p = game.player.state;
    const { input, reached } = driver.next(p);
    if (reached) {
      log.push(`${game.time.toFixed(2)}s ${reached.label} at (${p.pos.x.toFixed(1)}, ${p.pos.y.toFixed(1)}, ${p.pos.z.toFixed(1)}) ${p.mode}`);
    }
    game.step(input, FIXED_DT, events);

    if (game.finished) return { game, events, step: driver.label, log };
    if (game.falls > 0) {
      log.push(`fell during "${driver.label}"`);
      return { game, events, step: driver.label, log };
    }
  }
  return { game, events, step: driver.label, log };
}
