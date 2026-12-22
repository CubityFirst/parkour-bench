/**
 * The level is fair, and its walls are where they should be.
 *
 * Fair: every jump, climb, slide, vault and wall run is replayed with sloppy execution (the
 * key pressed early or late, a slow approach, a crooked heading) and must still succeed.
 * The measured window of every challenge is logged, so a later change to the level or to the
 * movement shows up as a number and not only as a red test.
 *
 * Walled: what is meant to be impossible is impossible. The wall-run gaps cannot be jumped,
 * the slide trunks cannot be passed standing, and no roof further down the route can be
 * reached by leaving the line.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import type { PlayerConfig } from '../../src/player/PlayerConfig';
import { createNeutralInput } from '../../src/player/PlayerTypes';
import type { InputFrame, PlayerState } from '../../src/player/PlayerTypes';
import { GALLERY_SLIDE, HEADING, ROOFS, TUTORIAL_SLIDE, VENT_SLIDES, WALL_LANE_WIDTH, WALL_RUN_1, WALL_RUN_2, buildLevel } from '../../src/world/Level';
import type { Roof } from '../../src/world/Level';
import { PARAPET_HEIGHT } from '../../src/world/LevelKit';
import type { SpawnPoint } from '../../src/world/types';
import { collectSolids } from '../level/levelGeometry';
import { ROUTE_LEGS } from '../support/RouteGuide';
import type { RouteLeg } from '../support/RouteGuide';
import { runRoute, worldOf } from '../support/RoutePilot';
import type { PilotOptions, RunResult, TimedEvent } from '../support/RoutePilot';
import { Sim, slab } from '../support/TestWorld';

const level = buildLevel();
const DEG = Math.PI / 180;
const DT = PLAYER.fixedDt;

// ------------------------------------------------------------------------ perturbed replays

interface Challenge {
  leg: RouteLeg;
  /** The leg after it: a replay counts once the pilot has completed this one too. */
  next: RouteLeg;
}

const CHALLENGES: Challenge[] = ROUTE_LEGS.flatMap((leg, index) =>
  leg.move === 'run' || leg.move === 'sprint' ? [] : [{ leg, next: ROUTE_LEGS[Math.min(index + 1, ROUTE_LEGS.length - 1)] }],
);

interface Condition {
  name: string;
  config: Partial<PlayerConfig>;
  /** Start at the checkpoint before the challenge instead of at the spawn. */
  fromCheckpoint: boolean;
}

/** The whole route up to the challenge, so the flow meter is as full as it is in a real run. */
const IN_FLOW: Condition = { name: 'in full flow, played from the spawn', config: {}, fromCheckpoint: false };
/** A retry after a fall by a player who never builds flow: the slowest, shortest-jumping case. */
const NO_FLOW: Condition = { name: 'without any flow, retried from the previous checkpoint', config: { flowBonusSpeed: 0 }, fromCheckpoint: true };
/** Full flow almost at once: the fastest case, without replaying the whole route for every sample. */
const QUICK_FLOW: Condition = { name: 'in full flow, from the previous checkpoint', config: { flowGainTime: 0.05 }, fromCheckpoint: true };

interface ExecutionError {
  name: string;
  pilot: PilotOptions;
}

/** The errors the brief asks every challenge to survive, one at a time. */
const SINGLE_ERRORS: ExecutionError[] = [
  { name: 'key 0.5 m early', pilot: { actionShift: -0.5 } },
  { name: 'key 0.25 m late', pilot: { actionShift: 0.25 } },
  { name: 'approach at 85 % speed', pilot: { throttle: 0.85 } },
  { name: 'heading 6 deg to the left', pilot: { headingError: 6 * DEG } },
  { name: 'heading 6 deg to the right', pilot: { headingError: -6 * DEG } },
  { name: 'key 80 ms late', pilot: { pressDelay: 0.08 } },
  { name: 'line 0.6 m to the left', pilot: { lineOffset: 0.6 } },
  { name: 'line 0.6 m to the right', pilot: { lineOffset: -0.6 } },
];

/** Stricter than the brief: the errors that pull the same way, all at once. */
const COMPOUND_ERRORS: ExecutionError[] = [
  { name: 'early, slow and 6 deg left', pilot: { actionShift: -0.5, throttle: 0.85, headingError: 6 * DEG } },
  { name: 'early, slow and 6 deg right', pilot: { actionShift: -0.5, throttle: 0.85, headingError: -6 * DEG } },
  { name: 'late twice over and 6 deg left', pilot: { actionShift: 0.25, pressDelay: 0.08, headingError: 6 * DEG } },
  { name: 'late twice over and 6 deg right', pilot: { actionShift: 0.25, pressDelay: 0.08, headingError: -6 * DEG } },
  { name: 'early, slow and 0.6 m left of the line', pilot: { actionShift: -0.5, throttle: 0.85, lineOffset: 0.6 } },
  { name: 'late twice over and 0.6 m right of the line', pilot: { actionShift: 0.25, pressDelay: 0.08, lineOffset: -0.6 } },
];

/** Plays up to the challenge cleanly, makes the given errors on it, and stops after the leg that follows. */
function replay(challenge: Challenge, condition: Condition, errors: PilotOptions): RunResult {
  return runRoute(level, {
    config: condition.config,
    // Section n starts at checkpoint n - 1, which has index n - 2.
    startCheckpoint: condition.fromCheckpoint ? challenge.leg.section - 2 : -1,
    pilot: { ...errors, only: challenge.leg.name },
    stopAfterLeg: challenge.next.name,
    stopOnRespawn: true,
    maxTime: 90,
    stuckTime: 5,
    sampleInterval: 1000,
  });
}

function survived(result: RunResult): boolean {
  return result.stopped === 'leg' || result.stopped === 'finished';
}

/** Metres past the leg's action point (its `from`), measured along the leg. */
function pastActionPoint(leg: RouteLeg, x: number, z: number): number {
  const dx = leg.to[0] - leg.from[0];
  const dz = leg.to[2] - leg.from[2];
  const length = Math.hypot(dx, dz);
  return ((x - leg.from[0]) * dx + (z - leg.from[2]) * dz) / length;
}

/** Slack along the leg within which an event still belongs to it (a key may go down 3 m early). */
const LEG_SLACK = 3.5;

/**
 * The event that shows a challenge was passed the intended way, not around it. Only events
 * that happened on this leg count: a replay from the spawn is full of earlier jumps and slides.
 */
function usedTheMechanic(result: RunResult, leg: RouteLeg): boolean {
  const length = Math.hypot(leg.to[0] - leg.from[0], leg.to[2] - leg.from[2]);
  const onLeg = (entry: TimedEvent): boolean => {
    const past = pastActionPoint(leg, entry.x, entry.z);
    return past > -LEG_SLACK && past < length + LEG_SLACK;
  };
  const seen = (type: string): boolean => result.events.some((entry) => entry.event.type === type && onLeg(entry));
  switch (leg.move) {
    case 'slide':
      return seen('slideStart');
    case 'vault':
      return seen('vaultStart');
    case 'climb':
      return seen('mantleStart');
    case 'wallrun-left':
      return result.events.some((entry) => entry.event.type === 'wallRunStart' && entry.event.side === -1 && onLeg(entry));
    case 'wallrun-right':
      return result.events.some((entry) => entry.event.type === 'wallRunStart' && entry.event.side === 1 && onLeg(entry));
    default:
      return seen('jump') || seen('mantleStart');
  }
}

/** Degrees the travel direction is to the left of the leg's direction. */
function headingOff(leg: RouteLeg, vx: number, vz: number): number {
  const legYaw = Math.atan2(-(leg.to[0] - leg.from[0]), -(leg.to[2] - leg.from[2]));
  const travelYaw = Math.atan2(-vx, -vz);
  return Math.atan2(Math.sin(travelYaw - legYaw), Math.cos(travelYaw - legYaw)) / DEG;
}

/** Metres the point lies to the left of the leg's line. */
function leftOfLine(leg: RouteLeg, x: number, z: number): number {
  const dx = leg.to[0] - leg.from[0];
  const dz = leg.to[2] - leg.from[2];
  const length = Math.hypot(dx, dz);
  return ((x - leg.from[0]) * dz - (z - leg.from[2]) * dx) / length;
}

/** The moment the challenge's move began: the jump, the start of the slide or of the vault. */
function moveStart(result: RunResult, leg: RouteLeg): TimedEvent {
  const wanted = leg.move === 'slide' ? 'slideStart' : leg.move === 'vault' ? 'vaultStart' : 'jump';
  const found = result.events.find(
    (entry) =>
      entry.event.type === wanted &&
      !(entry.event.type === 'jump' && entry.event.kind === 'wall') &&
      Math.hypot(entry.x - leg.from[0], entry.z - leg.from[2]) < 3,
  );
  if (!found) throw new Error(`${leg.name}: no ${wanted} near its action point`);
  return found;
}

describe('fairness: every challenge survives sloppy execution', () => {
  for (const condition of [IN_FLOW, NO_FLOW]) {
    describe(condition.name, () => {
      it.each(CHALLENGES.map((challenge) => [challenge.leg.name, challenge] as const))('%s', (_name, challenge) => {
        for (const error of [{ name: 'clean', pilot: {} }, ...SINGLE_ERRORS, ...COMPOUND_ERRORS]) {
          const result = replay(challenge, condition, error.pilot);
          const label = `${challenge.leg.name}, ${error.name}`;
          expect(survived(result), `${label}: ${result.stuck}`).toBe(true);
          expect(result.respawns, label).toBe(0);
          expect(usedTheMechanic(result, challenge.leg), `${label}: passed some other way`).toBe(true);
        }
      });
    });
  }

  it('really makes the errors it claims to make', () => {
    for (const challenge of CHALLENGES) {
      const { leg } = challenge;
      const start = (errors: PilotOptions): TimedEvent => moveStart(replay(challenge, IN_FLOW, errors), leg);
      const clean = start({});
      const cleanPast = pastActionPoint(leg, clean.x, clean.z);
      const cleanSpeed = Math.hypot(clean.vx, clean.vz);

      // A vault begins when the obstacle comes within reach, not when E goes down (the press is
      // buffered), so where the key was pressed only shows for the other moves.
      if (leg.move !== 'vault') {
        expect(Math.abs(cleanPast), `${leg.name}: clean`).toBeLessThan(0.1);
        const early = start({ actionShift: -0.5 });
        expect(pastActionPoint(leg, early.x, early.z), `${leg.name}: early`).toBeGreaterThan(-0.62);
        expect(pastActionPoint(leg, early.x, early.z), `${leg.name}: early`).toBeLessThan(-0.38);
        const late = start({ actionShift: 0.25 });
        expect(pastActionPoint(leg, late.x, late.z), `${leg.name}: late`).toBeGreaterThan(0.15);
        expect(pastActionPoint(leg, late.x, late.z), `${leg.name}: late`).toBeLessThan(0.37);
        const delayed = start({ pressDelay: 0.08 });
        expect(pastActionPoint(leg, delayed.x, delayed.z) - cleanPast, `${leg.name}: 80 ms late`).toBeGreaterThan(0.08 * cleanSpeed * 0.85);
      }

      const slow = start({ throttle: 0.85 });
      expect(Math.hypot(slow.vx, slow.vz) / cleanSpeed, `${leg.name}: slow`).toBeLessThan(0.9);

      // Beside a wall-run wall a heading into the wall only presses the body against it.
      const wallOnLeft = leg.move === 'wallrun-left';
      const wallOnRight = leg.move === 'wallrun-right';
      if (!wallOnLeft) {
        const left = start({ headingError: 6 * DEG });
        expect(headingOff(leg, left.vx, left.vz), `${leg.name}: left`).toBeGreaterThan(4);
      }
      if (!wallOnRight) {
        const right = start({ headingError: -6 * DEG });
        expect(headingOff(leg, right.vx, right.vz), `${leg.name}: right`).toBeLessThan(-4);
      }

      // A line off to the side is really run off to the side by the time the move begins, even after a
      // short approach (toward a wall-run wall there is no room for it).
      const cleanLine = leftOfLine(leg, clean.x, clean.z);
      if (!wallOnLeft) {
        const left = start({ lineOffset: 0.6 });
        expect(leftOfLine(leg, left.x, left.z) - cleanLine, `${leg.name}: line left`).toBeGreaterThan(0.3);
      }
      if (!wallOnRight) {
        const right = start({ lineOffset: -0.6 });
        expect(leftOfLine(leg, right.x, right.z) - cleanLine, `${leg.name}: line right`).toBeLessThan(-0.3);
      }
    }
  });
});

// ----------------------------------------------------------------------------------- margins

interface Window {
  /** Furthest before / past the action point the key may go down (metres). */
  early: number;
  late: number;
  /** Lowest forward input on the approach (1 = full speed). */
  slowest: number;
  /** Largest heading error to either side (degrees). */
  left: number;
  right: number;
  /** Latest key press (seconds). */
  delay: number;
  /** Furthest the line may be off to either side (metres). */
  lineLeft: number;
  lineRight: number;
}

/** How far each error is scanned: far enough to show the margin, not so far that it costs seconds. */
const SCAN = {
  early: { step: -0.25, limit: -3 },
  late: { step: 0.125, limit: 1.5 },
  slowest: { step: -0.1, limit: -0.6 },
  heading: { step: 2, limit: 20 },
  delay: { step: 0.02, limit: 0.24 },
  line: { step: 0.2, limit: 2 },
};

/** Walks outward from a clean execution in `step`s and returns the last value that still succeeds. */
function lastSuccess(challenge: Challenge, condition: Condition, scan: { step: number; limit: number }, errors: (value: number) => PilotOptions): number {
  let last = 0;
  for (let i = 1; Math.abs(i * scan.step) <= Math.abs(scan.limit) + 1e-9; i++) {
    const value = i * scan.step;
    if (!survived(replay(challenge, condition, errors(value)))) break;
    last = value;
  }
  return last;
}

function measureWindow(challenge: Challenge, condition: Condition): Window {
  return {
    early: lastSuccess(challenge, condition, SCAN.early, (value) => ({ actionShift: value })),
    late: lastSuccess(challenge, condition, SCAN.late, (value) => ({ actionShift: value })),
    slowest: 1 + lastSuccess(challenge, condition, SCAN.slowest, (value) => ({ throttle: 1 + value })),
    left: lastSuccess(challenge, condition, SCAN.heading, (value) => ({ headingError: value * DEG })),
    right: lastSuccess(challenge, condition, SCAN.heading, (value) => ({ headingError: -value * DEG })),
    delay: lastSuccess(challenge, condition, SCAN.delay, (value) => ({ pressDelay: value })),
    lineLeft: lastSuccess(challenge, condition, SCAN.line, (value) => ({ lineOffset: value })),
    lineRight: lastSuccess(challenge, condition, SCAN.line, (value) => ({ lineOffset: -value })),
  };
}

/** The narrower of two windows, error by error. */
function narrower(a: Window, b: Window): Window {
  return {
    early: Math.max(a.early, b.early),
    late: Math.min(a.late, b.late),
    slowest: Math.max(a.slowest, b.slowest),
    left: Math.min(a.left, b.left),
    right: Math.min(a.right, b.right),
    delay: Math.min(a.delay, b.delay),
    lineLeft: Math.min(a.lineLeft, b.lineLeft),
    lineRight: Math.min(a.lineRight, b.lineRight),
  };
}

describe('fairness: measured margins', () => {
  it('leaves every challenge a window well beyond the errors of the brief', () => {
    /** A value that reached the end of its scan is a lower bound: marked with a plus. */
    const cell = (value: number, limit: number, digits: number, width: number): string =>
      `${value.toFixed(digits)}${Math.abs(value) >= Math.abs(limit) - 1e-9 ? '+' : ' '}`.padStart(width);
    const rows: string[] = [];
    for (const challenge of CHALLENGES) {
      const window = narrower(measureWindow(challenge, QUICK_FLOW), measureWindow(challenge, NO_FLOW));
      const name = challenge.leg.name;
      rows.push(
        `  ${name.padEnd(16)}${cell(window.early, SCAN.early.limit, 2, 8)}${cell(window.late, SCAN.late.limit, 2, 8)}` +
          `${cell(window.slowest * 100, 40, 0, 9)}${cell(window.left, SCAN.heading.limit, 0, 8)}${cell(window.right, SCAN.heading.limit, 0, 8)}` +
          `${cell(window.delay * 1000, SCAN.delay.limit * 1000, 0, 9)}${cell(window.lineLeft, SCAN.line.limit, 1, 8)}${cell(window.lineRight, SCAN.line.limit, 1, 8)}`,
      );

      // Brief: 0.5 m early, 0.25 m late, 85 % speed, 6 degrees, 80 ms. Each is met with room to spare.
      expect(window.early, `${name}: early`).toBeLessThanOrEqual(-0.75);
      expect(window.late, `${name}: late`).toBeGreaterThanOrEqual(0.375);
      expect(window.slowest, `${name}: slow`).toBeLessThanOrEqual(0.7 + 1e-9);
      expect(window.left, `${name}: heading left`).toBeGreaterThanOrEqual(8);
      expect(window.right, `${name}: heading right`).toBeGreaterThanOrEqual(8);
      expect(window.delay, `${name}: late press`).toBeGreaterThanOrEqual(0.1 - 1e-9);
      expect(window.lineLeft, `${name}: line to the left`).toBeGreaterThanOrEqual(0.8 - 1e-9);
      expect(window.lineRight, `${name}: line to the right`).toBeGreaterThanOrEqual(0.8 - 1e-9);
    }
    console.log(
      [
        'margin of every challenge (the narrower of full flow and no flow; + = at least, the scan ended there)',
        `  ${'challenge'.padEnd(16)}${'early m'.padStart(8)}${'late m'.padStart(8)}${'slow %'.padStart(9)}${'left deg'.padStart(9)}${'right'.padStart(7)}${'late ms'.padStart(9)}${'line L m'.padStart(9)}${'line R'.padStart(7)}`,
        ...rows,
      ].join('\n'),
    );
  });
});

// ------------------------------------------------------------------- scripted runs and reach

/** Full flow from the first sprinting step: the fastest a player can possibly be moving. */
const INSTANT_FLOW: Partial<PlayerConfig> = { flowGainTime: 0.02 };

/**
 * Runs a hand-written input script in the level, under the game's rules, from `start` until
 * the player falls or `seconds` have passed. The script fills in the keys for each tick.
 */
function runScript(
  start: SpawnPoint,
  seconds: number,
  script: (state: PlayerState, input: InputFrame, time: number) => void,
  config: Partial<PlayerConfig> = INSTANT_FLOW,
): RunResult {
  const input = createNeutralInput(start.yaw);
  return runRoute(level, {
    start,
    config,
    script: (state, time) => {
      input.jumpPressed = false;
      input.slidePressed = false;
      script(state, input, time);
      return input;
    },
    stopOnRespawn: true,
    maxTime: seconds,
    stuckTime: seconds + 1,
    sampleInterval: 1000,
  });
}

/**
 * Whether some timing of a sprint jump at full flow crosses `gap` metres onto a roof `drop`
 * metres lower, in an otherwise empty world: every press from well before the edge to after
 * the last moment of coyote time, optionally with a slide started just before for its boost,
 * optionally hammering the interact key all the way through the air.
 */
function crossable(gap: number, drop: number, boosted: boolean, hammerInteract = false): boolean {
  const parts = [slab(-6, 0, 6, 40, 0, 4), slab(-6, -gap - 30, 6, -gap, -drop, 4)];
  const flowSpeed = PLAYER.sprintSpeed + PLAYER.flowBonusSpeed;
  const slideTicks = boosted ? [-14, -12, -10, -8, -6, -4, -2, 0] : [Number.NaN];
  for (const slideTick of slideTicks) {
    for (let jumpTick = boosted ? 6 : -4; jumpTick <= 19; jumpTick++) {
      const sim = new Sim(parts, { spawn: { x: 0, z: 30 } });
      sim.state.flow = 1;
      sim.state.velocity.set(0, 0, -flowSpeed);
      sim.runUntil((s) => s.state.position.z <= 3, { moveZ: 1, sprint: true }, 5);
      // Tick 0 is the tick on which the feet centre crosses the edge.
      let tick = -Math.round(sim.state.position.z / (flowSpeed * DT));
      for (let i = 0; i < 120 * 3; i++, tick++) {
        const jump = tick >= jumpTick;
        // A fresh press every other tick: with the input buffer the key is live on every tick of the flight.
        const interact = hammerInteract && jump && i % 2 === 0;
        sim.step({ moveZ: 1, sprint: true, slide: boosted && tick >= slideTick && !jump, jump, interact });
        if (jump && sim.state.grounded && sim.state.position.z < -gap) return true;
        if (sim.state.position.y < -drop - 4) break;
      }
    }
  }
  return false;
}

/** The longest gap `crossable` allows, to 5 cm. */
function longestJump(drop: number, boosted: boolean, hammerInteract = false): number {
  let low = 8;
  let high = 17;
  while (high - low > 0.05) {
    const middle = (low + high) / 2;
    if (crossable(middle, drop, boosted, hammerInteract)) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * An upper bound for the same reach from the ballistics alone: run off the edge, jump at the
 * last moment of coyote time, and count the landing roof as reached while its edge is still
 * within the mantle's grasp.
 */
function reachBound(drop: number, speed: number): number {
  const fallenInCoyote = 0.5 * PLAYER.gravity * PLAYER.coyoteTime ** 2;
  const maxFall = PLAYER.mantleReach - fallenInCoyote + drop;
  const airTime = (PLAYER.jumpSpeed + Math.sqrt(PLAYER.jumpSpeed ** 2 + 2 * PLAYER.gravity * maxFall)) / PLAYER.gravity;
  return PLAYER.radius + speed * (PLAYER.coyoteTime + airTime) + PLAYER.radius + PLAYER.mantleForwardReach;
}

const FLOW_SPEED = PLAYER.sprintSpeed + PLAYER.flowBonusSpeed;
const BOOSTED_SPEED = Math.min(FLOW_SPEED + PLAYER.slideBoost, PLAYER.slideMaxSpeed);

// ------------------------------------------------------------- impossible: jumping the wall gaps

interface WallGap {
  name: string;
  /** Yaw of the run-up. */
  yaw: number;
  width: number;
  drop: number;
  /** Width of the take-off roof, measured away from the wall. */
  roofWidth: number;
  /** The strafe input that moves toward the wall. */
  towardWall: 1 | -1;
  /** A start point `runUp` metres before the take-off edge, `offset` metres from the wall. */
  startAt(offset: number, runUp: number): { x: number; y: number; z: number };
  /** Metres past the take-off edge. */
  past(x: number, z: number): number;
}

const WALL_GAPS: WallGap[] = [
  {
    name: 'wall-run-1',
    yaw: HEADING.east,
    width: ROOFS.catch.minX - ROOFS.glass.maxX,
    drop: ROOFS.glass.y - ROOFS.catch.y,
    roofWidth: ROOFS.glass.maxZ - ROOFS.glass.minZ,
    towardWall: -1,
    startAt: (offset, runUp) => ({ x: ROOFS.glass.maxX - runUp, y: ROOFS.glass.y, z: WALL_RUN_1.planeZ + offset }),
    past: (x) => x - ROOFS.glass.maxX,
  },
  {
    name: 'wall-run-2',
    yaw: HEADING.south,
    width: ROOFS.galleryLow.minZ - ROOFS.link.maxZ,
    drop: ROOFS.link.y - ROOFS.galleryLow.y,
    roofWidth: ROOFS.link.maxX - ROOFS.link.minX,
    towardWall: 1,
    startAt: (offset, runUp) => ({ x: WALL_RUN_2.planeX + offset, y: ROOFS.link.y, z: ROOFS.link.maxZ - runUp }),
    past: (_x, z) => z - ROOFS.link.maxZ,
  },
];

interface Leap {
  crossed: boolean;
  /** Speed when jump was pressed. */
  speed: number;
  touchedWall: boolean;
  /** Bumps into something solid, and climbs the controller started by itself. */
  bumps: number;
  climbs: number;
}

interface LeapOptions {
  /** Metres past the take-off edge at which a slide is started first, for its boost. */
  slideAt?: number;
  /** Jump again from the top of the parapet the first jump landed on. */
  offTheParapet?: boolean;
  /** Strafe held in the air: 1 toward the wall, -1 away from it. */
  steer?: 1 | -1;
  /** Seconds after the jump at which the key is pressed a second time. */
  again?: number;
  /** Movement tuning for the run (default: full flow from the first step). */
  config?: Partial<PlayerConfig>;
}

/** Sprints straight at the gap, `offset` metres from the wall, and jumps `pressAt` metres past the edge. */
function leap(gap: WallGap, offset: number, pressAt: number, options: LeapOptions = {}): Leap {
  const slideAt = options.slideAt ?? null;
  const parapetTop = gap.startAt(0, 0).y + PARAPET_HEIGHT;
  let pressed = false;
  let pressedAt = 0;
  let pressedAgain = false;
  let slid = false;
  let crossed = false;
  let speed = 0;
  const script = (state: PlayerState, input: InputFrame, time: number): void => {
    const past = gap.past(state.position.x, state.position.z);
    input.moveZ = crossed ? 0 : 1;
    input.moveX = options.steer !== undefined && !state.grounded ? options.steer * gap.towardWall : 0;
    input.sprint = true;
    if (slideAt !== null && !slid && past >= slideAt) {
      input.slidePressed = true;
      slid = true;
    }
    input.slideHeld = slid && !pressed;
    if (!pressed && past >= pressAt) {
      input.jumpPressed = true;
      pressed = true;
      pressedAt = time;
      speed = state.speed;
    } else if (options.offTheParapet && pressed && state.grounded && past < 0.5 && state.position.y > parapetTop - 0.2) {
      input.jumpPressed = true;
    } else if (options.again !== undefined && pressed && !pressedAgain && time - pressedAt >= options.again) {
      input.jumpPressed = true;
      pressedAgain = true;
    }
    input.jumpHeld = pressed;
    if (pressed && state.grounded && past > gap.width - 0.5) crossed = true;
  };
  const result = runScript({ ...gap.startAt(offset, 16), yaw: gap.yaw }, 5, script, options.config);
  return {
    crossed,
    speed,
    touchedWall: result.eventCounts.wallRunStart > 0,
    bumps: result.eventCounts.bump,
    climbs: result.eventCounts.mantleStart,
  };
}

/** Lines through the gate beside the wall: the body (0.6 m wide) fits between the glass and the parapet end. */
const GATE_LINES = [PLAYER.radius + 0.02, 0.6, 0.9, WALL_LANE_WIDTH - PLAYER.radius - 0.02];
/** A jump this far before the edge clears the parapet, or lands on top of it. */
const OVER_THE_PARAPET = { from: -3.4, to: -1.4, step: 0.1 };

describe('intended impossibilities: the wall-run gaps', () => {
  const plainReach = longestJump(0.4, false);
  const boostedReach = longestJump(0.4, true);

  it('are wider than the longest jump the movement allows', () => {
    console.log(
      `longest jump onto a roof 0.4 m lower: ${plainReach.toFixed(2)} m as a sprint jump at full flow, ` +
        `${boostedReach.toFixed(2)} m with a slide boost; the wall-run gaps are ${WALL_GAPS.map((gap) => gap.width.toFixed(1)).join(' and ')} m`,
    );
    // The measurement has teeth: these are long jumps, caught by a mantle at the far edge.
    expect(plainReach).toBeGreaterThan(10.5);
    expect(boostedReach).toBeGreaterThan(plainReach + 0.5);
    for (const gap of WALL_GAPS) {
      expect(gap.drop, gap.name).toBeCloseTo(0.4, 6);
      expect(gap.width - plainReach, `${gap.name}: sprint jump`).toBeGreaterThan(1.5);
      expect(gap.width - boostedReach, `${gap.name}: slide-boosted jump`).toBeGreaterThan(0.5);
    }
  });

  it('are no nearer with the interact key hammered through the air', () => {
    // A vault in flight reaches as far as a ledge grab and no further. With the reach of a
    // runner's vault the same key pulled the body 0.65 m further: to 2 cm short of these gaps.
    const hammeredReach = longestJump(0.4, true, true);
    expect(hammeredReach).toBeLessThanOrEqual(boostedReach + 0.05);
    for (const gap of WALL_GAPS) {
      expect(gap.width - hammeredReach, `${gap.name}: slide-boosted jump with the interact key`).toBeGreaterThan(0.5);
    }
  });

  it.each(WALL_GAPS.map((gap) => [gap.name, gap] as const))('%s: the gate puts every jump within reach of the wall', (_name, gap) => {
    // The lane is as wide as the parapet opening, so whoever gets to the edge is close enough to
    // the glass: no strafing into the wall, no hugging it on the run-up. Early or late, the wall takes the jump.
    for (const offset of GATE_LINES) {
      for (let pressAt = -1; pressAt <= 0.6 + 1e-9; pressAt += 0.1) {
        const attempt = leap(gap, offset, pressAt);
        const label = `${gap.name}: ${offset.toFixed(2)} m from the wall, jump ${pressAt.toFixed(1)} m past the edge`;
        expect(attempt.touchedWall, label).toBe(true);
        expect(attempt.crossed, label).toBe(true);
      }
    }
  });

  it.each(WALL_GAPS.map((gap) => [gap.name, gap] as const))('%s forgives a second press of the jump key, whenever it comes', (_name, gap) => {
    // A double tap at the take-off, a jump pressed early and again at the edge, a leap in the middle
    // of the run or at its very end: the wall still carries the player across, with flow and without.
    let leaps = 0;
    for (const config of [INSTANT_FLOW, NO_FLOW.config]) {
      for (const offset of GATE_LINES) {
        for (const pressAt of [-0.8, 0, 0.5]) {
          for (let again = 0.05; again <= 1.75 + 1e-9; again += 0.1) {
            const attempt = leap(gap, offset, pressAt, { again, config });
            const label = `${gap.name}: ${offset.toFixed(2)} m from the wall, jump ${pressAt} m past the edge and again ${again.toFixed(2)} s later`;
            expect(attempt.touchedWall, label).toBe(true);
            expect(attempt.crossed, label).toBe(true);
            leaps++;
          }
        }
      }
    }
    expect(leaps).toBeGreaterThan(400);
  });

  it.each(WALL_GAPS.map((gap) => [gap.name, gap] as const))('%s cannot be crossed by a sprint jump at full flow', (_name, gap) => {
    // Beside the gate the parapet is closed. Over it, or off its top, on lines across the rest of the roof.
    let leaps = 0;
    for (let offset = WALL_LANE_WIDTH + 0.5; offset <= gap.roofWidth - 0.4; offset += 0.8) {
      for (let pressAt = OVER_THE_PARAPET.from; pressAt <= OVER_THE_PARAPET.to + 1e-9; pressAt += OVER_THE_PARAPET.step) {
        for (const offTheParapet of [false, true]) {
          const attempt = leap(gap, offset, pressAt, { offTheParapet });
          const label = `${gap.name}: ${offset.toFixed(1)} m from the wall, jump ${pressAt.toFixed(1)} m past the edge${offTheParapet ? ' and again off the parapet' : ''}`;
          expect(attempt.touchedWall, label).toBe(false);
          expect(attempt.crossed, label).toBe(false);
          // A line that runs into the roof's furniture never gets up to speed; the others are the real test.
          if (attempt.speed > FLOW_SPEED - 0.1) leaps++;
        }
      }
    }
    expect(leaps, `${gap.name}: leaps at full flow`).toBeGreaterThan(200);
  });

  it.each(WALL_GAPS.map((gap) => [gap.name, gap] as const))('%s cannot be crossed by a slide-boosted jump either', (_name, gap) => {
    let fastest = 0;
    for (const offset of [WALL_LANE_WIDTH + 0.5, 3, 5]) {
      for (let pressAt = OVER_THE_PARAPET.from; pressAt <= OVER_THE_PARAPET.to + 1e-9; pressAt += 0.2) {
        for (const lead of [0.8, 1.2, 1.6]) {
          for (const offTheParapet of [false, true]) {
            const attempt = leap(gap, offset, pressAt, { slideAt: pressAt - lead, offTheParapet });
            fastest = Math.max(fastest, attempt.speed);
            const label = `${gap.name}: ${offset.toFixed(1)} m from the wall, slide ${lead} m before a jump ${pressAt.toFixed(1)} m past the edge`;
            expect(attempt.touchedWall, label).toBe(false);
            expect(attempt.crossed, label).toBe(false);
          }
        }
      }
    }
    // The attempts really carried the boost into the jump.
    expect(fastest).toBeGreaterThan(FLOW_SPEED + 0.4);
  });

  it.each(WALL_GAPS.map((gap) => [gap.name, gap] as const))('%s: a jump pressed too early beside the gate is never lifted over the parapet', (_name, gap) => {
    // The ledge grab is automatic. Onto a parapet with the street behind it, it carried the body
    // over the top and out into the gap: the jump that only met the railing became a fall.
    let stopped = 0;
    for (let offset = WALL_LANE_WIDTH + 0.1; offset <= gap.roofWidth - 0.4; offset += 0.3) {
      for (let pressAt = -1.7; pressAt <= -0.5 + 1e-9; pressAt += 0.2) {
        const attempt = leap(gap, offset, pressAt);
        const label = `${gap.name}: ${offset.toFixed(1)} m from the wall, jump ${(-pressAt).toFixed(1)} m before the edge`;
        expect(attempt.climbs, label).toBe(0);
        expect(attempt.crossed, label).toBe(false);
        if (attempt.bumps > 0) stopped++;
      }
    }
    // The jumps really met the parapet.
    expect(stopped, `${gap.name}: jumps into the parapet`).toBeGreaterThan(60);
  });

  it.each(WALL_GAPS.map((gap) => [gap.name, gap] as const))('%s is only ever crossed along the wall', (_name, gap) => {
    // Whatever the line, the jump and the steering: nobody stands on the far roof without having run the wall.
    let crossings = 0;
    for (let offset = PLAYER.radius + 0.05; offset <= gap.roofWidth - 0.4; offset += 0.45) {
      for (const steer of [undefined, 1, -1] as const) {
        for (let pressAt = OVER_THE_PARAPET.from; pressAt <= 1.8 + 1e-9; pressAt += 0.4) {
          for (const offTheParapet of [false, true]) {
            const attempt = leap(gap, offset, pressAt, { steer, offTheParapet });
            if (attempt.crossed) {
              crossings++;
              expect(attempt.touchedWall, `${gap.name}: ${offset.toFixed(2)} m from the wall, jump ${pressAt.toFixed(1)} m past the edge, steering ${steer}`).toBe(true);
            }
          }
        }
      }
    }
    expect(crossings).toBeGreaterThan(20);
  });

  it('are crossed by the wall run with distance to spare', () => {
    for (const challenge of CHALLENGES.filter(({ leg }) => leg.move === 'wallrun-left' || leg.move === 'wallrun-right')) {
      // Riding the run out (no leap off the wall), without any flow: the weakest crossing.
      const result = runRoute(level, {
        config: NO_FLOW.config,
        startCheckpoint: challenge.leg.section - 2,
        pilot: { wallJump: false },
        stopAfterLeg: challenge.next.name,
        stopOnRespawn: true,
        sampleInterval: 1000,
      });
      expect(survived(result), `${challenge.leg.name}: ${result.stuck}`).toBe(true);
      const landing = result.events.find((entry) => entry.event.type === 'land' && entry.leg === challenge.leg.name);
      expect(landing, challenge.leg.name).toBeDefined();
      if (landing) {
        const inside = pastActionPoint(challenge.leg, landing.x, landing.z) - Math.hypot(challenge.leg.to[0] - challenge.leg.from[0], challenge.leg.to[2] - challenge.leg.from[2]);
        console.log(`${challenge.leg.name}: ridden out without flow, the run touches down ${inside.toFixed(2)} m past the first safe landing point`);
        expect(inside, challenge.leg.name).toBeGreaterThan(1);
      }
    }
  });
});

// --------------------------------------------------------- impossible: passing a trunk standing

interface Trunk {
  name: string;
  roof: Roof;
  /** Axis the route travels along under the trunk, and the direction on it. */
  axis: 'x' | 'z';
  direction: 1 | -1;
  /** Near and far face of the trunk along that axis, in travel order. */
  near: number;
  far: number;

  /** Middle of the opening, across the travel axis. */
  opening: number;
}

type Gait = 'run' | 'hop' | 'jump-spam' | 'slide';

/**
 * Goes at the trunk on a line `across` the roof; true when it ends up beyond the trunk.
 * Every gait but 'slide' stays on its feet ('slide' is the control: it shows the test can pass).
 */
function passesTrunk(trunk: Trunk, across: number, height: number, gait: Gait): boolean {
  const yaw = trunk.axis === 'x' ? (trunk.direction > 0 ? HEADING.east : HEADING.west) : trunk.direction > 0 ? HEADING.south : HEADING.north;
  const back = trunk.near - trunk.direction * 6;
  const start = trunk.axis === 'x' ? { x: back, y: trunk.roof.y + height, z: across, yaw } : { x: across, y: trunk.roof.y + height, z: back, yaw };
  let passed = false;
  let tick = 0;
  runScript(start, 4, (state, input) => {
    const along = ((trunk.axis === 'x' ? state.position.x : state.position.z) - trunk.near) * trunk.direction;
    input.moveZ = 1;
    // On a parapet top a careful walk is the plausible way; on the floor, a full sprint.
    input.sprint = height === 0;
    const jump = gait === 'jump-spam' ? tick % 30 === 0 : gait === 'hop' && along > -2.2 && along < -2;
    input.jumpPressed = jump;
    input.jumpHeld = gait === 'hop' || gait === 'jump-spam';
    const sliding = gait === 'slide' && along > -1.7;
    input.slidePressed = sliding && !input.slideHeld;
    input.slideHeld = sliding;
    tick++;
    if (along > Math.abs(trunk.far - trunk.near) + 0.4 && state.position.y > trunk.roof.y - 0.5) passed = true;
  });
  return passed;
}

const TRUNKS: Trunk[] = [
  {
    name: 'tutorial-slide',
    roof: ROOFS.start,
    axis: 'z',
    direction: -1,
    near: TUTORIAL_SLIDE.maxZ,
    far: TUTORIAL_SLIDE.minZ,
    opening: (TUTORIAL_SLIDE.openMinX + TUTORIAL_SLIDE.openMaxX) / 2,
  },
  ...VENT_SLIDES.map(
    (trunk, index): Trunk => ({
      name: `vents-slide-${index + 1}`,
      roof: ROOFS.vents,
      axis: 'x',
      direction: 1,
      near: trunk.minX,
      far: trunk.maxX,
      opening: (trunk.openMinZ + trunk.openMaxZ) / 2,
    }),
  ),
  {
    name: 'gallery-slide',
    roof: ROOFS.galleryLow,
    axis: 'z',
    direction: 1,
    near: GALLERY_SLIDE.minZ,
    far: GALLERY_SLIDE.maxZ,
    opening: (GALLERY_SLIDE.openMinX + GALLERY_SLIDE.openMaxX) / 2,
  },
];

const ON_FOOT: Gait[] = ['run', 'hop', 'jump-spam'];

describe('intended impossibilities: the slide trunks', () => {
  it.each(TRUNKS.map((trunk) => [trunk.name, trunk] as const))('%s blocks a player who stays on their feet', (_name, trunk) => {
    const roof = trunk.roof;
    const acrossMin = trunk.axis === 'x' ? roof.minZ : roof.minX;
    const acrossMax = trunk.axis === 'x' ? roof.maxZ : roof.maxX;
    // A slide through the opening gets past: the check below is not vacuous.
    expect(passesTrunk(trunk, trunk.opening, 0, 'slide'), `${trunk.name}: sliding`).toBe(true);

    // Every line on the roof floor, running, hopping at the trunk and jumping all the way...
    for (let across = acrossMin + 0.6; across <= acrossMax - 0.6 + 1e-9; across += 0.25) {
      for (const gait of ON_FOOT) {
        expect(passesTrunk(trunk, across, 0, gait), `${trunk.name}: floor line ${across.toFixed(2)}, ${gait}`).toBe(false);
      }
    }
    // ...and along the tops of both parapets, where the trunk used to end.
    for (const edge of [acrossMin, acrossMax]) {
      for (const offset of [-0.25, -0.1, 0.05, 0.2, 0.35, 0.5]) {
        const across = edge === acrossMin ? edge + offset : edge - offset;
        for (const gait of ON_FOOT) {
          expect(passesTrunk(trunk, across, PARAPET_HEIGHT, gait), `${trunk.name}: parapet line ${across.toFixed(2)}, ${gait}`).toBe(false);
        }
      }
    }
  });

  it('cannot be got onto off the top of anything that stands before them', () => {
    // The best case, handed over for free: the player already stands on the machine, the casing
    // or the cap of the exhaust stack, already moves at the fastest the movement allows, and
    // jumps. (Off a stack cap 1.31 m up this landed on the trunk; a run-up jump onto the cap and
    // a second jump off it was all the trick took.)
    const world = worldOf(level);
    const solids = collectSolids(level);
    let launches = 0;
    for (const trunk of TRUNKS) {
      const floorY = trunk.roof.y;
      const alongX = trunk.axis === 'x';
      const depth = Math.abs(trunk.far - trunk.near);
      const yaw = alongX ? (trunk.direction > 0 ? HEADING.east : HEADING.west) : trunk.direction > 0 ? HEADING.south : HEADING.north;
      const roofMin = alongX ? trunk.roof.minZ : trunk.roof.minX;
      const roofMax = alongX ? trunk.roof.maxZ : trunk.roof.maxX;
      for (const solid of solids) {
        const top = solid.maxY - floorY;
        if (top < 0.4 || top > 2.2) continue;
        const from = alongX ? solid.minX : solid.minZ;
        const to = alongX ? solid.maxX : solid.maxZ;
        const acrossMin = alongX ? solid.minZ : solid.minX;
        const acrossMax = alongX ? solid.maxZ : solid.maxX;
        const short = trunk.direction > 0 ? trunk.near - to : from - trunk.near;
        // Free-standing things in the bay before the trunk (the parapets have their own lines above).
        if (short < 0.5 || short > 8 || to - from > 4 || acrossMax - acrossMin > 4 || acrossMin < roofMin || acrossMax > roofMax) continue;
        const across = (acrossMin + acrossMax) / 2;
        const edge = trunk.direction > 0 ? to : from;
        for (const back of [0, 0.3, 0.6]) {
          if (back > to - from) continue;
          for (const speed of [FLOW_SPEED, BOOSTED_SPEED]) {
            const along = edge - trunk.direction * back;
            const sim = new Sim(world, { spawn: alongX ? { x: along, y: solid.maxY, z: across, yaw } : { x: across, y: solid.maxY, z: along, yaw } });
            if (sim.penetration() > 1e-4) continue;
            sim.state.flow = 1;
            sim.state.velocity.set(alongX ? trunk.direction * speed : 0, 0, alongX ? 0 : trunk.direction * speed);
            launches++;
            let onTop = false;
            let beyond = false;
            for (let tick = 0; tick < 2 / DT; tick++) {
              sim.step({ yaw, moveZ: 1, sprint: true, jump: true });
              const past = ((alongX ? sim.state.position.x : sim.state.position.z) - trunk.near) * trunk.direction;
              if (sim.state.grounded && past > -PLAYER.radius - 0.01 && sim.state.position.y > floorY + 2.5) onTop = true;
              if (past > depth + 0.4 && sim.state.position.y > floorY - 0.5) beyond = true;
            }
            const label = `${trunk.name}: off the top ${top.toFixed(2)} m up, ${short.toFixed(1)} m before the trunk, at ${speed.toFixed(1)} m/s`;
            expect(onTop, label).toBe(false);
            expect(beyond, label).toBe(false);
          }
        }
      }
    }
    expect(launches).toBeGreaterThan(40);
  });

  it('stop a pilot that never presses slide at every trunk', () => {
    for (const challenge of CHALLENGES.filter(({ leg }) => leg.move === 'slide')) {
      const runUp = ROUTE_LEGS[ROUTE_LEGS.indexOf(challenge.leg) - 1];
      const yaw = Math.atan2(-(runUp.to[0] - runUp.from[0]), -(runUp.to[2] - runUp.from[2]));
      const result = runRoute(level, {
        start: { x: runUp.from[0], y: runUp.from[1], z: runUp.from[2], yaw },
        pilot: { noSlide: true },
        stopAfterLeg: challenge.leg.name,
        stopOnRespawn: true,
        stuckTime: 4,
        sampleInterval: 1000,
      });
      expect(result.stopped, challenge.leg.name).toBe('stuck');
      expect(result.end.leg, challenge.leg.name).toBe(challenge.leg.name);
      expect(result.eventCounts.slideStart, challenge.leg.name).toBe(0);
    }
  });
});

// ------------------------------------------------------------------- impossible: shortcuts

type RoofName = keyof typeof ROOFS;
/** The roofs in the order the route crosses them (`ROOFS` is declared in that order). */
const ROOF_ORDER = Object.keys(ROOFS) as RoofName[];

/** Horizontal distance between two roof footprints. */
function roofGap(a: Roof, b: Roof): number {
  return Math.hypot(Math.max(0, a.minX - b.maxX, b.minX - a.maxX), Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ));
}

function roofUnder(x: number, y: number, z: number): RoofName | null {
  for (const name of ROOF_ORDER) {
    const roof = ROOFS[name];
    if (x > roof.minX - 0.3 && x < roof.maxX + 0.3 && z > roof.minZ - 0.3 && z < roof.maxZ + 0.3 && y > roof.y - 0.1 && y < roof.y + 4) return name;
  }
  return null;
}

interface Beeline {
  /** The first roof other than the one it started on that the runner stood on, or null. */
  reached: RoofName | null;
  result: RunResult;
}

/**
 * Sprints from `start` straight at (targetX, targetZ) and jumps `jumpAt` metres before leaving
 * the roof it started on ('coyote': at the last moment after running off it), with a slide
 * first when `boosted`. It keeps steering at the target in the air and stops on the first
 * other roof it stands on.
 */
function beeline(from: Roof, start: { x: number; y: number; z: number }, targetX: number, targetZ: number, jumpAt: number | 'coyote', boosted: boolean): Beeline {
  const fromName = ROOF_ORDER.find((name) => ROOFS[name] === from);
  const turnPerTick = 2 * Math.PI * DT;
  let yaw = Math.atan2(-(targetX - start.x), -(targetZ - start.z));
  let jumped = false;
  let slid = false;
  let reached: RoofName | null = null;
  const result = runScript({ ...start, yaw }, 7, (state, input) => {
    const { x, y, z } = state.position;
    const wanted = Math.atan2(-(targetX - x), -(targetZ - z));
    const turn = Math.atan2(Math.sin(wanted - yaw), Math.cos(wanted - yaw));
    yaw += Math.max(-turnPerTick, Math.min(turnPerTick, turn));
    const dirX = -Math.sin(yaw);
    const dirZ = -Math.cos(yaw);
    // Metres left on the starting roof along the current heading.
    const exitX = dirX > 1e-6 ? (from.maxX - x) / dirX : dirX < -1e-6 ? (from.minX - x) / dirX : Infinity;
    const exitZ = dirZ > 1e-6 ? (from.maxZ - z) / dirZ : dirZ < -1e-6 ? (from.minZ - z) / dirZ : Infinity;
    const left = Math.min(exitX, exitZ);

    if (reached === null && jumped && state.grounded) {
      const under = roofUnder(x, y, z);
      if (under !== null && under !== fromName) reached = under;
    }
    input.yaw = yaw;
    input.moveZ = reached === null ? 1 : 0;
    input.sprint = true;
    const slideLead = jumpAt === 'coyote' ? 0.9 : jumpAt + 1.2;
    if (boosted && !slid && !jumped && state.grounded && left <= slideLead) {
      input.slidePressed = true;
      slid = true;
    }
    input.slideHeld = slid && !jumped;
    const now = jumpAt === 'coyote' ? !state.grounded && state.airTime >= 0.09 : state.grounded && left <= jumpAt;
    if (!jumped && now) {
      input.jumpPressed = true;
      jumped = true;
    }
    input.jumpHeld = jumped && reached === null;
  });
  return { reached, result };
}

/** A jump this far before the edge clears a parapet on the way out. */
const PARAPET_HOP = 2.2;
const JUMP_POINTS: Array<number | 'coyote'> = ['coyote', 0.25, PARAPET_HOP];

describe('intended impossibilities: shortcuts', () => {
  it('keeps the ballistic bound above what the controller can really do', () => {
    // Take-off from a parapet top is a drop 1.05 m larger; the bound must cover that case too.
    for (const drop of [0.4, 0.4 + PARAPET_HEIGHT, 2 + PARAPET_HEIGHT]) {
      const measured = longestJump(drop, true);
      const bound = reachBound(drop, BOOSTED_SPEED);
      expect(bound, `drop ${drop}`).toBeGreaterThan(measured);
      expect(bound - measured, `drop ${drop}: the bound is loose`).toBeLessThan(0.8);
    }
  });

  it('leaves every roof two or more steps down the route out of reach', () => {
    let tightest = { from: '', to: '', spare: Infinity };
    for (let i = 0; i < ROOF_ORDER.length; i++) {
      for (let j = i + 2; j < ROOF_ORDER.length; j++) {
        const from = ROOFS[ROOF_ORDER[i]];
        const to = ROOFS[ROOF_ORDER[j]];
        // The most a player could do: a slide-boosted jump at full flow from the top of a parapet,
        // pressed on the last moment of coyote time and caught by a mantle.
        const reach = reachBound(from.y + PARAPET_HEIGHT - to.y, BOOSTED_SPEED);
        const spare = roofGap(from, to) - reach;
        if (spare < tightest.spare) tightest = { from: ROOF_ORDER[i], to: ROOF_ORDER[j], spare };
        expect(spare, `${ROOF_ORDER[i]} -> ${ROOF_ORDER[j]}`).toBeGreaterThan(0);
      }
    }
    console.log(`nearest roof pair that is not consecutive on the route: ${tightest.from} -> ${tightest.to}, ${tightest.spare.toFixed(2)} m beyond the longest possible jump`);
  });

  it('cannot be found by running straight from a checkpoint at a later one or at the finish', () => {
    const finish = level.finish;
    const goals = [
      ...level.checkpoints.map((checkpoint, index) => ({
        name: checkpoint.id,
        index,
        x: (checkpoint.trigger.minX + checkpoint.trigger.maxX) / 2,
        z: (checkpoint.trigger.minZ + checkpoint.trigger.maxZ) / 2,
      })),
      { name: 'finish', index: level.checkpoints.length, x: (finish.minX + finish.maxX) / 2, z: (finish.minZ + finish.maxZ) / 2 },
    ];
    const starts = [{ name: 'spawn', index: -1, point: level.spawn }, ...level.checkpoints.map((checkpoint, index) => ({ name: checkpoint.id, index, point: checkpoint.respawn }))];
    const endings: string[] = [];
    for (const start of starts) {
      const from = roofUnder(start.point.x, start.point.y, start.point.z);
      expect(from, start.name).not.toBeNull();
      if (from === null) continue;
      // Aiming at the next goal is simply playing the route; a shortcut skips at least one.
      for (const goal of goals.filter((candidate) => candidate.index >= start.index + 2)) {
        for (const jumpAt of JUMP_POINTS) {
          const attempt = beeline(ROOFS[from], start.point, goal.x, goal.z, jumpAt, false);
          const label = `${start.name} -> ${goal.name} (jump ${jumpAt})`;
          expect(attempt.result.finished, label).toBe(false);
          expect(attempt.result.checkpointOrder.filter((reached) => reached > start.index + 1), label).toEqual([]);
          // It ends in the gap, on the next roof of the route, or against a parapet of its own roof.
          const end = attempt.result.end;
          const standing = roofUnder(end.x, end.y, end.z);
          if (attempt.result.stopped !== 'respawn') {
            expect(standing, `${label}: alive off the route`).not.toBeNull();
            if (standing !== null) expect(ROOF_ORDER.indexOf(standing) - ROOF_ORDER.indexOf(from), label).toBeLessThanOrEqual(1);
          }
          if (jumpAt === PARAPET_HOP) {
            endings.push(`${start.name} -> ${goal.name}: ${attempt.result.stopped === 'respawn' ? `fell after ${attempt.result.time.toFixed(1)} s` : `got no further than the ${standing} roof`}`);
          }
        }
      }
    }
    console.log(`straight-line shortcut attempts:\n  ${endings.join('\n  ')}`);
  });

  it('cannot be found by cutting the two corners where roofs come closest', () => {
    // The same attack does cross a gap that is meant to be crossed.
    const yard = ROOFS.yard;
    const control = beeline(yard, { x: 0, y: yard.y, z: yard.maxZ - 2 }, 0, ROOFS.corner.maxZ - 3, 0.25, false);
    expect(control.reached).toBe('corner');

    const cuts: Array<[RoofName, RoofName]> = [
      ['yard', 'ledgeLow'],
      ['courtHigh', 'step1'],
    ];
    for (const [fromName, toName] of cuts) {
      const from = ROOFS[fromName];
      const to = ROOFS[toName];
      const clampTo = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
      const starts: Array<{ x: number; y: number; z: number }> = [];
      // Run-ups from all over the floor, and along the tops of the parapets.
      for (let x = from.minX + 1; x <= from.maxX - 1 + 1e-9; x += 2.5) {
        for (let z = from.minZ + 1; z <= from.maxZ - 1 + 1e-9; z += 2.5) starts.push({ x, y: from.y, z });
      }
      for (let x = from.minX + 0.15; x <= from.maxX; x += 2) {
        starts.push({ x, y: from.y + PARAPET_HEIGHT, z: from.minZ + 0.15 }, { x, y: from.y + PARAPET_HEIGHT, z: from.maxZ - 0.15 });
      }
      for (let z = from.minZ + 0.15; z <= from.maxZ; z += 2) {
        starts.push({ x: from.minX + 0.15, y: from.y + PARAPET_HEIGHT, z }, { x: from.maxX - 0.15, y: from.y + PARAPET_HEIGHT, z });
      }
      let attempts = 0;
      for (const start of starts) {
        const targetX = clampTo(start.x, to.minX + 0.4, to.maxX - 0.4);
        const targetZ = clampTo(start.z, to.minZ + 0.4, to.maxZ - 0.4);
        for (const jumpAt of JUMP_POINTS) {
          for (const boosted of [false, true]) {
            attempts++;
            const attempt = beeline(from, start, targetX, targetZ, jumpAt, boosted);
            expect(attempt.reached === toName, `${fromName} -> ${toName} from (${start.x.toFixed(1)}, ${start.y.toFixed(2)}, ${start.z.toFixed(1)}), jump ${jumpAt}, boosted ${boosted}`).toBe(false);
          }
        }
      }
      expect(attempts).toBeGreaterThan(200);
    }
  });
});
