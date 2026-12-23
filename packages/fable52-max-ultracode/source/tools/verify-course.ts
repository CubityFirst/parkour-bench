/**
 * Course check. Proves the course can be completed from the first stop to the finish using only
 * the inputs a player has, and measures how forgiving it is.
 *
 *   npm run verify              baseline run + jitter sweep + static checks
 *   npm run verify -- --trace   also print every route node as the bot passes it
 *   npm run verify -- --runs 200
 *   npm run verify -- --course test               the short fixed line in tools/test-line.ts instead of
 *                                                 the real course (checks the movement, not the course)
 *   npm run verify -- --from 3 --to 5 [--trace]   only the stretch from stop 3 (at rest) to stop 5
 *                                                 (stops are numbered from 1; --to 0 means the finish)
 *   npm run verify -- --failures                  also list every failed run of the imprecise bots:
 *                                                 how it ended, and its last press with its errors
 *
 * The bot never teleports and never touches simulation state: it turns its view toward the next
 * route node at a limited rate, holds forward, and presses jump / slide / E where the route says
 * so, through the same PlayerController.step() the game uses.
 *
 * The baseline bot runs the intended line exactly. The imprecise bots are people (see IMPRECISION):
 * each of them runs at every node moved sideways by its own error, so its whole line is off by
 * that much; presses early or late by its own error; and has its eyes, and with them its heading,
 * on what comes after a press a little before the press is made.
 */
import { angleDelta, clamp, createRng, yawFromDirection } from '../src/core/math';
import { PlayerController } from '../src/player/PlayerController';
import { emptyInput, type MoveMode } from '../src/player/PlayerTypes';
import { TUNING } from '../src/player/Tuning';
import { CheckpointSystem } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { createLevel } from '../src/world/Level';
import type { LevelData, RouteNode } from '../src/world/LevelTypes';
import { createTestLine } from './test-line';

// ---------------------------------------------------------------------------------------------
// Bot
// ---------------------------------------------------------------------------------------------

interface BotOptions {
  dt: number;
  /** Maximum view turn rate in radians per second. */
  turnRate: number;
  /** Largest sideways error applied to each node, metres: the bot steers at the node moved that far off the line. */
  lateralJitter: number;
  /** Largest early / late error applied to each action (jump, slide, E), metres along the line. */
  timingJitter: number;
  /**
   * The view goes to the node after an action up to this far before the press, metres; each press
   * draws its own distance between LOOK_LEAST and this. 0: the view turns on the tick of the press.
   */
  lookAhead: number;
  seed: number;
  trace: boolean;
  /** Checkpoint to start from, at rest, as after a respawn (default 0: the start of the course). */
  from?: number;
  /** Stop as soon as this checkpoint (or a later one, or the finish) is reached. */
  until?: number;
}

interface BotResult {
  finished: boolean;
  time: number;
  /** Why the run ended when it did not finish. */
  failure: string | null;
  /** Route node the bot was heading for when the run ended. */
  failedNode: number;
  /** The last press the bot made (jump, slide or E): where, how fast, and this run's errors for it. */
  lastPress: string | null;
  splits: number[];
  checkpointsReached: number[];
  topSpeed: number;
  distance: number;
  modeTime: Partial<Record<MoveMode, number>>;
  sectionTime: Map<number, number>;
}

const MAX_RUN_SECONDS = 300;
const STUCK_SECONDS = 4;
/** A plain waypoint counts as reached this far before its plane, so corners are rounded. */
const DEFAULT_RADIUS = 1.0;
/**
 * The least a person's view leads a press, metres: 35 to 43 ms at a sprint. Measured against the
 * movement code, a view turned 0.1 m before a press leaves the take-off as it was, and one turned
 * 0.35 m before it has become the heading of the take-off. A bot that only turns on the tick of
 * the press therefore cannot tell whether a take-off depends on where the player is looking (a
 * wall run does: it needs the wall within reach and a heading that does not leave it).
 */
const LOOK_LEAST = 0.35;

function describeNode(route: readonly RouteNode[], index: number): string {
  const node = route[index];
  if (!node) return `#${index}`;
  const where = `(${node.x.toFixed(1)}, ${node.y.toFixed(1)}, ${node.z.toFixed(1)})`;
  return `#${index}${node.label ? ` "${node.label}"` : ''} ${where}`;
}

/** Index of the route node that sits on a checkpoint's respawn point, or -1 if there is none. */
function routeNodeAtSpawn(level: LevelData, checkpointId: number): number {
  const spawn = level.checkpoints[checkpointId]!.spawn.pos;
  let best = -1;
  let bestDistance = 0.75;
  level.route.forEach((node, index) => {
    const distance = Math.hypot(node.x - spawn.x, node.z - spawn.z);
    if (distance <= bestDistance && Math.abs(node.y - spawn.y) <= 0.5) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

function runBot(level: LevelData, world: CollisionWorld, options: BotOptions): BotResult {
  const rng = createRng(options.seed);
  const jitter = (amount: number): number => (amount === 0 ? 0 : (rng() * 2 - 1) * amount);
  const route = level.route;
  const player = new PlayerController(world);
  const course = new CheckpointSystem(level);
  const from = options.from ?? 0;
  const start = level.checkpoints[from]!;
  course.activate(from);
  player.respawn(start.spawn.pos, start.spawn.yaw, 0);
  player.drainEvents();

  const result: BotResult = {
    finished: false,
    time: 0,
    failure: null,
    failedNode: 0,
    lastPress: null,
    splits: [],
    checkpointsReached: [from],
    topSpeed: 0,
    distance: 0,
    modeTime: {},
    sectionTime: new Map(),
  };

  // Per-node perturbation, fixed for the run.
  const lateral = route.map(() => jitter(options.lateralJitter));
  const timing = route.map(() => jitter(options.timingJitter));
  const look = route.map(() => (options.lookAhead > 0 ? LOOK_LEAST + rng() * Math.max(0, options.lookAhead - LOOK_LEAST) : 0));

  /**
   * Where the bot is in relation to node `index`: the point it aims at (the node moved sideways
   * by this run's error for it, across the direction the line arrives from) and how far it is
   * past the plane through the node across that direction, with this run's timing error for an
   * action. The sideways error moves the aim point along that plane, so it changes where the bot
   * runs and not when the node counts as reached.
   */
  const approach = (index: number): { aimX: number; aimZ: number; along: number; flat: number; lead: number; directed: boolean; hasAction: boolean } => {
    const node = route[index]!;
    // Approach direction: from the previous node to this one.
    const prev = route[index - 1];
    let dirX = 0;
    let dirZ = 0;
    if (prev) {
      dirX = node.x - prev.x;
      dirZ = node.z - prev.z;
    } else {
      dirX = node.x - state.pos.x;
      dirZ = node.z - state.pos.z;
    }
    const dirLength = Math.hypot(dirX, dirZ);
    if (dirLength > 1e-6) {
      dirX /= dirLength;
      dirZ /= dirLength;
    }
    const aimX = node.x + -dirZ * lateral[index]!;
    const aimZ = node.z + dirX * lateral[index]!;
    const hasAction = !!(node.jump || node.slide || node.interact);
    return {
      aimX,
      aimZ,
      // Signed distance past the node's plane, plus this run's timing error for actions.
      along: (state.pos.x - aimX) * dirX + (state.pos.z - aimZ) * dirZ + (hasAction ? timing[index]! : 0),
      flat: Math.hypot(state.pos.x - aimX, state.pos.z - aimZ),
      lead: node.radius ?? (hasAction ? 0 : DEFAULT_RADIUS),
      directed: dirLength > 1e-6,
      hasAction,
    };
  };

  result.splits[from] = 0;
  const input = emptyInput();
  const state = player.state;
  // After a respawn the line is picked up at the node that sits on the respawn point.
  let target = from === 0 ? 0 : Math.max(0, routeNodeAtSpawn(level, from)) + 1;
  let holdJumpUntil = -1;
  let holdJumpToApex = false;
  let slideHeld = false;
  let walk = false;
  let stuckTime = 0;
  let lastX = state.pos.x;
  let lastZ = state.pos.z;

  // The first node is where the bot starts; skip nodes already behind the spawn point.
  const totalTicks = Math.ceil(MAX_RUN_SECONDS / options.dt);
  for (let tick = 0; tick < totalTicks; tick++) {
    const node = route[target];
    input.jumpPressed = false;
    input.slidePressed = false;
    input.interactPressed = false;

    if (node) {
      const at = approach(target);
      const reached = at.directed ? at.along >= -at.lead : at.flat <= Math.max(at.lead, 0.4);

      if (reached) {
        if (options.trace) {
          console.log(
            `  t=${result.time.toFixed(2).padStart(6)}  ${describeNode(route, target).padEnd(46)} ` +
              `speed ${state.speed.toFixed(1).padStart(4)}  y ${state.pos.y.toFixed(2).padStart(6)}  ${state.mode}`,
          );
        }
        if (node.jump) {
          input.jumpPressed = true;
          if (node.hold !== undefined) {
            holdJumpUntil = result.time + node.hold;
            holdJumpToApex = false;
          } else {
            holdJumpToApex = true;
            holdJumpUntil = result.time + 0.08; // at least a few ticks so the press registers as held
          }
        }
        if (node.interact) input.interactPressed = true;
        if (node.slide && !slideHeld) input.slidePressed = true;
        if (at.hasAction) {
          const heading = Math.hypot(state.vel.x, state.vel.z) > 0.5 ? (yawFromDirection(state.vel.x, state.vel.z) * 180) / Math.PI : NaN;
          result.lastPress =
            `${describeNode(route, target)}: pressed at (${state.pos.x.toFixed(2)}, ${state.pos.z.toFixed(2)}) at ${state.speed.toFixed(1)} m/s, ` +
            `heading ${heading.toFixed(1)} deg, view ${((state.yaw * 180) / Math.PI).toFixed(1)} deg; ` +
            `errors: ${lateral[target]!.toFixed(2)} m sideways, ${timing[target]!.toFixed(2)} m timing, view ${look[target]!.toFixed(2)} m ahead`;
        }
        slideHeld = !!node.slide;
        walk = !!node.walk;
        target++;
      }
    }

    // Steer at the aim point of the current target (or keep heading once the route is exhausted).
    let steer = Math.min(target, route.length - 1);
    if (options.lookAhead > 0 && target < route.length - 1) {
      // A press is coming: from a little before it the eyes are on what comes after it.
      const at = approach(target);
      if (at.hasAction && at.directed && at.along >= -at.lead - look[target]!) steer = target + 1;
    }
    const aim = route[steer] ? approach(steer) : null;
    if (aim) {
      const dx = aim.aimX - state.pos.x;
      const dz = aim.aimZ - state.pos.z;
      if (Math.hypot(dx, dz) > 0.35) {
        const wanted = yawFromDirection(dx, dz);
        const maxTurn = options.turnRate * options.dt;
        player.addLook(clamp(angleDelta(state.yaw, wanted), -maxTurn, maxTurn), 0);
      }
    }

    input.moveX = 0;
    input.moveZ = 1;
    input.sprint = !walk;
    input.slide = slideHeld;
    const rising = state.vel.y > 0.05 || input.jumpPressed;
    input.jump = input.jumpPressed || result.time < holdJumpUntil || (holdJumpToApex && rising && !state.grounded);
    if (holdJumpToApex && !input.jump) holdJumpToApex = false;

    player.step(input, options.dt);
    player.drainEvents();
    result.time += options.dt;

    // Bookkeeping.
    const moved = Math.hypot(state.pos.x - lastX, state.pos.z - lastZ);
    result.distance += moved;
    lastX = state.pos.x;
    lastZ = state.pos.z;
    result.topSpeed = Math.max(result.topSpeed, state.speed);
    result.modeTime[state.mode] = (result.modeTime[state.mode] ?? 0) + options.dt;
    const section = route[Math.min(target, route.length - 1)]?.section ?? 0;
    result.sectionTime.set(section, (result.sectionTime.get(section) ?? 0) + options.dt);

    for (const v of [state.pos.x, state.pos.y, state.pos.z, state.vel.x, state.vel.y, state.vel.z]) {
      if (!Number.isFinite(v)) {
        result.failure = 'simulation produced a non-finite value';
        result.failedNode = target;
        return result;
      }
    }

    const scripted = state.mode === 'vault' || state.mode === 'mantle';
    stuckTime = moved < 0.2 * options.dt && !scripted ? stuckTime + options.dt : 0;
    if (stuckTime > STUCK_SECONDS) {
      result.failure = `stuck at (${state.pos.x.toFixed(1)}, ${state.pos.y.toFixed(1)}, ${state.pos.z.toFixed(1)}) in mode ${state.mode}`;
      result.failedNode = target;
      return result;
    }

    const event = course.update(state);
    if (event) {
      if (event.type === 'fell') {
        result.failure = `fell below ${event.checkpoint.killY} after "${event.checkpoint.name}" at (${state.pos.x.toFixed(1)}, ${state.pos.z.toFixed(1)})`;
        result.failedNode = target;
        return result;
      }
      if (event.type === 'checkpoint') {
        result.checkpointsReached.push(event.checkpoint.id);
        result.splits[event.checkpoint.id] = result.time;
        if (options.until !== undefined && event.checkpoint.id >= options.until) {
          result.finished = true;
          return result;
        }
      } else {
        result.finished = true;
        return result;
      }
    }
  }
  result.failure = `did not finish within ${MAX_RUN_SECONDS} s`;
  result.failedNode = target;
  return result;
}

// ---------------------------------------------------------------------------------------------
// Static checks
// ---------------------------------------------------------------------------------------------

interface Report {
  errors: string[];
  warnings: string[];
}

function staticChecks(level: LevelData, world: CollisionWorld, fullCourse: boolean): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const half = TUNING.HULL_HALF_WIDTH;

  const standsOnGround = (x: number, y: number, z: number): boolean =>
    world.solidAtPoint(x, y - 0.05, z) !== null || world.raycast(x, y + 0.2, z, 0, -1, 0, 0.3) !== null;
  const hullFree = (x: number, y: number, z: number): boolean =>
    world.isBoxFree({ minX: x - half, minY: y + 0.001, minZ: z - half, maxX: x + half, maxY: y + TUNING.HULL_HEIGHT, maxZ: z + half });

  if (fullCourse && level.checkpoints.length < 4) errors.push(`only ${level.checkpoints.length} checkpoints; the brief wants one after every major section`);
  if (fullCourse && level.sections.length !== 6) errors.push(`the course must have six sections, found ${level.sections.length}`);

  level.checkpoints.forEach((checkpoint, index) => {
    const p = checkpoint.spawn.pos;
    const label = `checkpoint ${index} "${checkpoint.name}"`;
    if (checkpoint.id !== index) errors.push(`${label} has id ${checkpoint.id}`);
    if (!standsOnGround(p.x, p.y, p.z)) errors.push(`${label}: spawn point is not on a surface`);
    if (!hullFree(p.x, p.y, p.z)) errors.push(`${label}: spawn point is inside geometry`);
    if (checkpoint.killY > p.y - 2.5) errors.push(`${label}: kill height ${checkpoint.killY} is too close to the spawn height ${p.y}`);
    if (checkpoint.killY < p.y - 40) warnings.push(`${label}: a fall lasts long before the respawn (kill height ${checkpoint.killY}, spawn ${p.y})`);
    const t = checkpoint.trigger;
    if (!(t.maxX > t.minX && t.maxY > t.minY && t.maxZ > t.minZ)) errors.push(`${label}: trigger has no volume`);
    // A respawn needs a few metres of clear floor ahead to get moving again.
    const fx = -Math.sin(checkpoint.spawn.yaw);
    const fz = -Math.cos(checkpoint.spawn.yaw);
    for (const d of [1, 2, 3]) {
      if (!standsOnGround(p.x + fx * d, p.y, p.z + fz * d) && !standsOnGround(p.x + fx * d, p.y - 0.4, p.z + fz * d)) {
        warnings.push(`${label}: no floor ${d} m in front of the spawn point`);
        break;
      }
    }
  });

  level.checkpoints.forEach((checkpoint, index) => {
    if (index > 0 && routeNodeAtSpawn(level, index) < 0) {
      errors.push(`checkpoint ${index} "${checkpoint.name}": no route node on its respawn point (the intended line must pass through every respawn point)`);
    }
  });

  const f = level.finish.trigger;
  if (!(f.maxX > f.minX && f.maxY > f.minY && f.maxZ > f.minZ)) errors.push('finish trigger has no volume');

  if (level.route.length < 10) errors.push('the intended line has too few nodes');
  if (fullCourse && (level.routeLength < 380 || level.routeLength > 620)) {
    warnings.push(`intended line is ${level.routeLength.toFixed(0)} m; 450-560 m gives a 60-120 s run`);
  }

  // Exact duplicates are always a mistake and cost draw time.
  const seen = new Set<string>();
  for (const s of level.solids) {
    const key = [s.minX, s.minY, s.minZ, s.maxX, s.maxY, s.maxZ].map((v) => v.toFixed(3)).join(',');
    if (seen.has(key)) warnings.push(`duplicate solid ${s.name ?? s.kind} at ${key}`);
    seen.add(key);
  }

  // The signal colour is reserved for the route: flag signal solids far from the intended line.
  const distanceToRoute = (x: number, z: number): number => {
    let best = Infinity;
    for (let i = 1; i < level.route.length; i++) {
      const a = level.route[i - 1]!;
      const b = level.route[i]!;
      const abx = b.x - a.x;
      const abz = b.z - a.z;
      const lengthSq = abx * abx + abz * abz;
      const t = lengthSq > 0 ? clamp(((x - a.x) * abx + (z - a.z) * abz) / lengthSq, 0, 1) : 0;
      best = Math.min(best, Math.hypot(x - (a.x + abx * t), z - (a.z + abz * t)));
    }
    return best;
  };
  for (const s of level.solids) {
    if (s.tone !== 'signal') continue;
    // Closest point of the solid's footprint to the line, sampled at its corners and centre.
    const xs = [s.minX, (s.minX + s.maxX) / 2, s.maxX];
    const zs = [s.minZ, (s.minZ + s.maxZ) / 2, s.maxZ];
    let nearest = Infinity;
    for (const x of xs) for (const z of zs) nearest = Math.min(nearest, distanceToRoute(x, z));
    if (nearest > 9) warnings.push(`signal-coloured solid "${s.name ?? s.kind}" is ${nearest.toFixed(1)} m from the intended line`);
  }

  if (fullCourse && level.hints.length < 4) warnings.push(`only ${level.hints.length} control hints; the tutorial should cover sprint, jump, slide and vault`);

  return { errors, warnings };
}

// ---------------------------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------------------------

/**
 * How far off the intended line an imperfect player runs, how early or late they press, and from
 * how far before a press their view is on what comes after it, all in metres; and the share of
 * runs that must still finish.
 */
const IMPRECISION = [
  { name: 'careful ', lateral: 0.25, timing: 0.2, look: 0.35, required: 0.95 },
  { name: 'average ', lateral: 0.5, timing: 0.35, look: 0.7, required: 0.8 },
  { name: 'sloppy  ', lateral: 0.8, timing: 0.55, look: 1.2, required: 0 },
] as const;
/** The level every stop is tried at from rest. */
const AVERAGE = IMPRECISION[1];

function formatSeconds(seconds: number): string {
  return `${seconds.toFixed(2)} s`;
}

/** Node process handle, typed locally so the project needs no Node type package. */
const nodeProcess = (globalThis as unknown as { process: { argv: string[]; exit(code: number): never } }).process;

function main(): void {
  const args = nodeProcess.argv.slice(2);
  const trace = args.includes('--trace');
  const listFailures = args.includes('--failures');
  const describeFailure = (result: BotResult, seed: number, turnRate: number): string =>
    `        seed ${seed}, turn rate ${turnRate.toFixed(1)} rad/s: ${result.failure} at t=${formatSeconds(result.time)}\n          last press ${result.lastPress ?? 'none'}`;
  const runsIndex = args.indexOf('--runs');
  const sweepRuns = runsIndex >= 0 ? Number(args[runsIndex + 1]) : 80;

  const numberArg = (name: string): number | null => {
    const index = args.indexOf(name);
    return index >= 0 ? Number(args[index + 1]) : null;
  };

  const courseIndex = args.indexOf('--course');
  const fullCourse = !(courseIndex >= 0 && args[courseIndex + 1] === 'test');
  const level = fullCourse ? createLevel() : createTestLine();
  const world = new CollisionWorld(level.solids);
  let failed = false;

  // ---- one stretch only: handy while building a single section
  const fromStop = numberArg('--from');
  const toStop = numberArg('--to');
  if (fromStop !== null || toStop !== null) {
    const from = Math.max(0, (fromStop ?? 1) - 1);
    const until = toStop === null || toStop <= 0 ? undefined : toStop - 1;
    const goal = until === undefined ? 'the finish' : `stop ${until + 1}`;
    if (from >= level.checkpoints.length || (until !== undefined && (until >= level.checkpoints.length || until <= from))) {
      console.log(`the course has ${level.checkpoints.length} stops; cannot run from stop ${from + 1} to ${goal}`);
      nodeProcess.exit(1);
    }
    const segment: BotOptions = { dt: TUNING.FIXED_DT, turnRate: 7, lateralJitter: 0, timingJitter: 0, lookAhead: 0, seed: 1, trace, from };
    if (until !== undefined) segment.until = until;
    console.log(`STRETCH from stop ${from + 1} "${level.checkpoints[from]!.name}" (at rest) to ${goal}`);
    const clean = runBot(level, world, segment);
    if (clean.finished) console.log(`  PASS  ${formatSeconds(clean.time)}, ${clean.distance.toFixed(0)} m, top speed ${clean.topSpeed.toFixed(1)} m/s`);
    else {
      failed = true;
      console.log(`  FAIL  ${clean.failure} while heading for node ${describeNode(level.route, clean.failedNode)} at t=${formatSeconds(clean.time)}`);
    }
    if (clean.finished && sweepRuns > 0) {
      for (const lvl of IMPRECISION) {
        let passed = 0;
        const failures = new Map<string, number>();
        const details: string[] = [];
        for (let i = 0; i < sweepRuns; i++) {
          const rng = createRng(1000 + i);
          const turnRate = 5 + rng() * 4;
          const seed = 17 + i * 7919;
          const result = runBot(level, world, { ...segment, trace: false, turnRate, lateralJitter: lvl.lateral, timingJitter: lvl.timing, lookAhead: lvl.look, seed });
          if (result.finished) passed++;
          else {
            const where = describeNode(level.route, result.failedNode);
            failures.set(where, (failures.get(where) ?? 0) + 1);
            if (listFailures) details.push(describeFailure(result, seed, turnRate));
          }
        }
        console.log(`  ${lvl.name} (+-${lvl.lateral} m sideways, +-${lvl.timing} m timing, view up to ${lvl.look} m ahead of a press): ${((passed / sweepRuns) * 100).toFixed(0)}% of ${sweepRuns}`);
        const worst = [...failures.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
        for (const [where, count] of worst) console.log(`      ${String(count).padStart(3)} x failed heading for node ${where}`);
        for (const line of details) console.log(line);
        if (passed / sweepRuns < lvl.required) failed = true;
      }
    }
    console.log(failed ? '\nSTRETCH FAILED' : '\nSTRETCH PASSED');
    nodeProcess.exit(failed ? 1 : 0);
  }

  console.log(`COURSE "${level.name}"`);
  console.log(
    `  ${level.solids.length} solids, ${level.decor.length} scenery items, ${level.checkpoints.length} checkpoints, ` +
      `${level.sections.length} sections, ${level.route.length} route nodes, intended line ${level.routeLength.toFixed(0)} m`,
  );

  // ---- static checks
  const report = staticChecks(level, world, fullCourse);
  for (const message of report.errors) console.log(`  ERROR   ${message}`);
  for (const message of report.warnings) console.log(`  warning ${message}`);
  if (report.errors.length) failed = true;

  // ---- baseline: the intended line, no error
  const base: BotOptions = { dt: TUNING.FIXED_DT, turnRate: 7, lateralJitter: 0, timingJitter: 0, lookAhead: 0, seed: 1, trace };
  if (trace) console.log('\nBASELINE TRACE');
  const baseline = runBot(level, world, base);
  console.log('\nBASELINE (intended line, perfect inputs)');
  if (baseline.finished) {
    console.log(`  PASS  finished in ${formatSeconds(baseline.time)}, ${baseline.distance.toFixed(0)} m travelled, top speed ${baseline.topSpeed.toFixed(1)} m/s`);
    const missed = level.checkpoints.filter((c) => !baseline.checkpointsReached.includes(c.id));
    if (missed.length) {
      failed = true;
      console.log(`  FAIL  the intended line misses checkpoints: ${missed.map((c) => `"${c.name}"`).join(', ')}`);
    }
    const sorted = [...baseline.checkpointsReached];
    if (sorted.some((id, i) => i > 0 && id < sorted[i - 1]!)) {
      failed = true;
      console.log('  FAIL  checkpoints were reached out of order');
    }
    console.log('  splits: ' + level.checkpoints.map((c) => `${c.name} ${(baseline.splits[c.id] ?? NaN).toFixed(1)}`).join(' | '));
    console.log(
      '  sections: ' +
        level.sections.map((s) => `${s.number} ${s.name} ${(baseline.sectionTime.get(s.number) ?? 0).toFixed(1)} s`).join(' | '),
    );
    console.log(
      '  time by mode: ' +
        Object.entries(baseline.modeTime)
          .map(([mode, seconds]) => `${mode} ${seconds.toFixed(1)}`)
          .join(', '),
    );
    if (fullCourse && (baseline.time < 40 || baseline.time > 100)) {
      console.log(`  warning a perfect run takes ${formatSeconds(baseline.time)}; aim for 50-80 s so a first clean run lands in 60-120 s`);
    }
    for (const mode of ['slide', 'wallrun', 'vault', 'mantle'] as const) {
      if (!baseline.modeTime[mode]) {
        failed = true;
        console.log(`  FAIL  the intended line never uses: ${mode}`);
      }
    }
  } else {
    failed = true;
    console.log(`  FAIL  ${baseline.failure} while heading for node ${describeNode(level.route, baseline.failedNode)} at t=${formatSeconds(baseline.time)}`);
  }

  // ---- tick-rate independence of the whole line
  for (const hz of [60, 144, 240]) {
    const result = runBot(level, world, { ...base, dt: 1 / hz, trace: false });
    if (result.finished) console.log(`  ${String(hz).padStart(3)} Hz tick: finished in ${formatSeconds(result.time)}`);
    else console.log(`  warning ${hz} Hz tick: ${result.failure} at node ${describeNode(level.route, result.failedNode)}`);
  }

  // ---- respawns: after a fall the player restarts at rest, so every stop must work from a standstill
  if (level.checkpoints.length > 1) {
    console.log('\nRESPAWNS (each stop from rest to the next one)');
    const respawnRuns = Math.min(30, Math.max(0, sweepRuns));
    for (let from = 1; from < level.checkpoints.length; from++) {
      const name = level.checkpoints[from]!.name;
      const clean = runBot(level, world, { ...base, trace: false, from, until: from + 1 });
      const details: string[] = [];
      let line = `  ${clean.finished ? 'PASS' : 'FAIL'}  ${name}: `;
      line += clean.finished ? `${formatSeconds(clean.time)} to the next stop` : `${clean.failure} heading for node ${describeNode(level.route, clean.failedNode)}`;
      if (!clean.finished) failed = true;
      if (clean.finished && respawnRuns > 0) {
        let passed = 0;
        for (let i = 0; i < respawnRuns; i++) {
          const rng = createRng(5000 + from * 131 + i);
          const turnRate = 5 + rng() * 4;
          const seed = 91 + from * 977 + i * 7919;
          const result = runBot(level, world, {
            dt: TUNING.FIXED_DT,
            turnRate,
            lateralJitter: AVERAGE.lateral,
            timingJitter: AVERAGE.timing,
            lookAhead: AVERAGE.look,
            seed,
            trace: false,
            from,
            until: from + 1,
          });
          if (result.finished) passed++;
          else if (listFailures) details.push(describeFailure(result, seed, turnRate));
        }
        const rate = (passed / respawnRuns) * 100;
        line += `; with average imprecision ${rate.toFixed(0)}%`;
        if (rate < 80) {
          failed = true;
          line += '  FAIL (needs 80%)';
        }
      }
      console.log(line);
      for (const detail of details) console.log(detail);
    }
    const stops = level.checkpoints.map((checkpoint) => baseline.splits[checkpoint.id]).filter((v): v is number => v !== undefined);
    let longest = 0;
    for (let i = 1; i < stops.length; i++) longest = Math.max(longest, stops[i]! - stops[i - 1]!);
    if (baseline.finished) longest = Math.max(longest, baseline.time - (stops[stops.length - 1] ?? 0));
    if (stops.length > 1) console.log(`  longest stretch between stops on the clean line: ${formatSeconds(longest)}`);
  }

  // ---- forgiveness: the same line with human-sized errors
  if (baseline.finished && sweepRuns > 0) {
    console.log(`\nFORGIVENESS (${sweepRuns} runs per level of imprecision)`);
    for (const lvl of IMPRECISION) {
      let passed = 0;
      let slowest = 0;
      const failures = new Map<string, number>();
      const details: string[] = [];
      for (let i = 0; i < sweepRuns; i++) {
        const rng = createRng(1000 + i);
        const turnRate = 5 + rng() * 4;
        const seed = 17 + i * 7919;
        const result = runBot(level, world, {
          dt: TUNING.FIXED_DT,
          turnRate,
          lateralJitter: lvl.lateral,
          timingJitter: lvl.timing,
          lookAhead: lvl.look,
          seed,
          trace: false,
        });
        if (result.finished) {
          passed++;
          slowest = Math.max(slowest, result.time);
        } else {
          const where = describeNode(level.route, result.failedNode);
          failures.set(where, (failures.get(where) ?? 0) + 1);
          if (listFailures) details.push(describeFailure(result, seed, turnRate));
        }
      }
      const rate = (passed / sweepRuns) * 100;
      console.log(
        `  ${lvl.name} (+-${lvl.lateral} m sideways, +-${lvl.timing} m timing, view up to ${lvl.look} m ahead of a press): ${rate.toFixed(0)}% finished` +
          (passed ? `, slowest ${formatSeconds(slowest)}` : ''),
      );
      const worst = [...failures.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
      for (const [where, count] of worst) console.log(`      ${String(count).padStart(3)} x failed heading for node ${where}`);
      for (const line of details) console.log(line);
      if (lvl.name.startsWith('careful') && rate < 95) {
        failed = true;
        console.log('  FAIL  a careful player must finish at least 95% of the time');
      }
      if (lvl.name.startsWith('average') && rate < 80) {
        failed = true;
        console.log('  FAIL  an average player must finish at least 80% of the time');
      }
    }
  }

  if (failed && fullCourse) {
    console.log('\nnote: the real course is under construction and changes often. To check the movement itself');
    console.log('      against a line that never changes, run: npm run verify -- --course test');
  }
  console.log(failed ? '\nCOURSE CHECK FAILED' : '\nCOURSE CHECK PASSED');
  nodeProcess.exit(failed ? 1 : 0);
}

main();
