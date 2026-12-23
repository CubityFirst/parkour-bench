/**
 * Mechanics tests for the simulation core: the collision world and the player movement model.
 * One regression (28.4) also poses the first-person body, which needs a camera but no renderer.
 *
 *   npm test                         every test, then the measured envelope table (after tools/watch-test.ts)
 *   npm test -- --only wall          only the tests whose name contains "wall"
 *   npm test -- --fuzz-minutes 5     a shorter fuzz run while iterating (default 60)
 *
 * Every test builds a small synthetic arena from Solid literals and drives PlayerController.step
 * with scripted input, exactly as the game does. The simulation is deterministic, so every number
 * printed here is reproducible. The process exits with code 1 if anything fails.
 *
 * Arenas are laid out in course coordinates (right, up, forward) and mapped onto one of the four
 * world headings by a Frame, optionally mirrored, so that a mechanic can be proven for both world
 * axes and both sides without repeating its layout.
 */
import * as THREE from 'three';
import { DEG2RAD, createRng, type AABB } from '../src/core/math';
import { ANKLE_RADIUS, HIP_RADIUS, KNEE_RADIUS, LEG } from '../src/player/BodyParts';
import { PlayerBody } from '../src/player/PlayerBody';
import { PlayerController } from '../src/player/PlayerController';
import {
  emptyInput,
  type InputFrame,
  type MoveMode,
  type PlayerEvent,
  type PlayerState,
  type SurfaceType,
} from '../src/player/PlayerTypes';
import { TUNING, jumpAirTime, jumpApex, jumpReach } from '../src/player/Tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import type { Solid } from '../src/world/LevelTypes';

/** Node process handle, typed locally so the project needs no Node type package. */
const nodeProcess = (globalThis as unknown as { process: { argv: string[]; exit(code: number): never } }).process;

const T = TUNING;
const HW = T.HULL_HALF_WIDTH;
const DT = T.FIXED_DT;
/** Largest gap the hull may keep to a wall it is pressed against (the collision skin, generously). */
const MAX_WALL_GAP = 1.5e-3;

// ---------------------------------------------------------------------------------------------
// Arena building
// ---------------------------------------------------------------------------------------------

interface SolidFlags {
  wallRun?: boolean;
  climbable?: boolean;
  surface?: SurfaceType;
  name?: string;
}

/** A solid from two opposite corners in world coordinates. Ids are assigned by the Sim. */
function solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags: SolidFlags = {}): Solid {
  const made: Solid = {
    id: 0,
    kind: 'building',
    tone: 'base',
    surface: flags.surface ?? 'concrete',
    wallRun: flags.wallRun ?? true,
    climbable: flags.climbable ?? true,
    visible: true,
    minX: Math.min(x0, x1),
    minY: Math.min(y0, y1),
    minZ: Math.min(z0, z1),
    maxX: Math.max(x0, x1),
    maxY: Math.max(y0, y1),
    maxZ: Math.max(z0, z1),
  };
  if (flags.name !== undefined) made.name = flags.name;
  return made;
}

const QUARTER_COS = [1, 0, -1, 0] as const;
const QUARTER_SIN = [0, 1, 0, -1] as const;

/**
 * Maps course coordinates (right, up, forward) onto the world. `turns` quarter turns to the left
 * pick the world heading of "forward" (0: -Z, 1: -X, 2: +Z, 3: +X); `mirrored` swaps left and right.
 */
class Frame {
  readonly yaw: number;
  /** +1, or -1 when mirrored: multiplies everything that has a left / right sense. */
  readonly flip: number;
  readonly label: string;
  private readonly cos: number;
  private readonly sin: number;

  constructor(turns: number, mirrored = false) {
    this.cos = QUARTER_COS[turns & 3];
    this.sin = QUARTER_SIN[turns & 3];
    this.yaw = (turns & 3) * (Math.PI / 2);
    this.flip = mirrored ? -1 : 1;
    this.label = `heading ${['-Z', '-X', '+Z', '+X'][turns & 3]}${mirrored ? ' mirrored' : ''}`;
  }

  worldX(right: number, forward: number): number {
    return right * this.flip * this.cos - forward * this.sin;
  }

  worldZ(right: number, forward: number): number {
    return -right * this.flip * this.sin - forward * this.cos;
  }

  right(worldX: number, worldZ: number): number {
    return (worldX * this.cos - worldZ * this.sin) * this.flip;
  }

  forward(worldX: number, worldZ: number): number {
    return -(worldX * this.sin + worldZ * this.cos);
  }

  /** A solid from two opposite corners in course coordinates. */
  solid(r0: number, y0: number, f0: number, r1: number, y1: number, f1: number, flags: SolidFlags = {}): Solid {
    return solid(this.worldX(r0, f0), y0, this.worldZ(r0, f0), this.worldX(r1, f1), y1, this.worldZ(r1, f1), flags);
  }
}

const NORTH = new Frame(0);
const HEADINGS = [NORTH, new Frame(1), new Frame(2), new Frame(3)] as const;
const HEADINGS_AND_MIRRORS = [...HEADINGS, new Frame(0, true), new Frame(1, true), new Frame(2, true), new Frame(3, true)] as const;

// ---------------------------------------------------------------------------------------------
// Scripted player
// ---------------------------------------------------------------------------------------------

/** Keys held during a tick. Press edges (jump, slide, E) are derived from the previous tick. */
interface Keys {
  forward?: number;
  /** +1 strafes right in course coordinates (a mirrored frame flips the key). */
  strafe?: number;
  sprint?: boolean;
  jump?: boolean;
  slide?: boolean;
  interact?: boolean;
}

const IDLE: Keys = {};
const RUN: Keys = { forward: 1 };
const SPRINT: Keys = { forward: 1, sprint: true };
const SPRINT_JUMP: Keys = { forward: 1, sprint: true, jump: true };

interface LoggedEvent {
  tick: number;
  time: number;
  event: PlayerEvent;
}

type EventOf<K extends PlayerEvent['type']> = Extract<PlayerEvent, { type: K }>;

interface CoursePoint {
  r: number;
  y: number;
  f: number;
}

/**
 * A PlayerController in an arena, stepped with held keys. After every tick it checks the
 * invariants that must hold whatever the player does (see `checkInvariants`); the first few
 * violations are kept in `problems` and fail whichever test is running.
 */
class Sim {
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  readonly state: PlayerState;
  readonly log: LoggedEvent[] = [];
  readonly problems: string[] = [];
  time = 0;
  ticks = 0;
  /** When set, flow is forced back to this value after every tick (isolates one speed tier). */
  pinnedFlow: number | null = null;
  /** Highest horizontal speed seen. */
  topSpeed = 0;

  private readonly input: InputFrame = emptyInput();
  private readonly hull: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  private heldJump = false;
  private heldSlide = false;
  private heldInteract = false;

  constructor(
    solids: readonly Solid[],
    spawn: CoursePoint,
    readonly frame: Frame = NORTH,
    readonly dt: number = DT,
  ) {
    solids.forEach((s, index) => (s.id = index));
    this.world = new CollisionWorld(solids);
    this.player = new PlayerController(this.world);
    this.state = this.player.state;
    this.respawn(spawn);
  }

  respawn(spawn: CoursePoint, lookRightDeg = 0): void {
    const position = { x: this.frame.worldX(spawn.r, spawn.f), y: spawn.y, z: this.frame.worldZ(spawn.r, spawn.f) };
    this.player.respawn(position, this.frame.yaw - lookRightDeg * DEG2RAD * this.frame.flip, 0);
    this.heldJump = false;
    this.heldSlide = false;
    this.heldInteract = false;
  }

  // ---- course-space views of the state
  get right(): number {
    return this.frame.right(this.state.pos.x, this.state.pos.z);
  }
  get forward(): number {
    return this.frame.forward(this.state.pos.x, this.state.pos.z);
  }
  get y(): number {
    return this.state.pos.y;
  }
  get velRight(): number {
    return this.frame.right(this.state.vel.x, this.state.vel.z);
  }
  get velForward(): number {
    return this.frame.forward(this.state.vel.x, this.state.vel.z);
  }
  get speed(): number {
    return this.state.speed;
  }
  get mode(): MoveMode {
    return this.state.mode;
  }

  /** Points the view `degrees` to the right of the course's forward direction. */
  look(degrees: number): void {
    const yaw = this.frame.yaw - degrees * DEG2RAD * this.frame.flip;
    this.player.addLook(yaw - this.state.yaw, 0);
  }

  /** Overrides the velocity (course coordinates). Only for conditions no input can produce. */
  setVelocity(right: number, up: number, forward: number): void {
    this.state.vel.x = this.frame.worldX(right, forward);
    this.state.vel.y = up;
    this.state.vel.z = this.frame.worldZ(right, forward);
  }

  step(keys: Keys = IDLE): void {
    const input = this.input;
    const jump = keys.jump ?? false;
    const slide = keys.slide ?? false;
    const interact = keys.interact ?? false;
    input.moveX = (keys.strafe ?? 0) * this.frame.flip;
    input.moveZ = keys.forward ?? 0;
    input.sprint = keys.sprint ?? false;
    input.jump = jump;
    input.slide = slide;
    input.jumpPressed = jump && !this.heldJump;
    input.slidePressed = slide && !this.heldSlide;
    input.interactPressed = interact && !this.heldInteract;
    this.heldJump = jump;
    this.heldSlide = slide;
    this.heldInteract = interact;

    const state = this.state;
    const startX = state.pos.x;
    const startY = state.pos.y;
    const startZ = state.pos.z;
    const modeBefore = state.mode;
    this.player.step(input, this.dt);
    this.ticks++;
    this.time += this.dt;
    if (this.pinnedFlow !== null) state.flow = this.pinnedFlow;
    if (state.speed > this.topSpeed) this.topSpeed = state.speed;
    for (const event of this.player.drainEvents()) this.log.push({ tick: this.ticks, time: this.time, event });
    if (state.prevPos.x !== startX || state.prevPos.y !== startY || state.prevPos.z !== startZ) {
      this.problem('prevPos is not the position at the start of the tick');
    }
    // No hitches: outside the scripted moves, a body that ends the tick with speed has moved
    // during it. (Walls take the speed away with the movement, so they do not trip this.)
    const scripted = (mode: MoveMode): boolean => mode === 'vault' || mode === 'mantle';
    if (!scripted(modeBefore) && !scripted(state.mode)) {
      const moved = Math.hypot(state.pos.x - startX, state.pos.z - startZ);
      if (moved < 0.5 * state.speed * this.dt - 1e-9) {
        this.problem(`moved ${moved.toFixed(4)} m in a tick that ends at ${state.speed.toFixed(2)} m/s (${modeBefore} -> ${state.mode})`);
      }
    }
    this.checkInvariants();
  }

  /** Steps for a duration with constant keys. */
  run(seconds: number, keys: Keys = IDLE): void {
    const count = Math.round(seconds / this.dt);
    for (let i = 0; i < count; i++) this.step(keys);
  }

  /** Steps until the condition holds (checked after each tick). False if it never did. */
  runUntil(condition: () => boolean, maxSeconds: number, keys: Keys = IDLE): boolean {
    const count = Math.round(maxSeconds / this.dt);
    for (let i = 0; i < count; i++) {
      this.step(keys);
      if (condition()) return true;
    }
    return false;
  }

  // ---- events
  events<K extends PlayerEvent['type']>(type: K, fromTick = 0): EventOf<K>[] {
    const found: EventOf<K>[] = [];
    for (const entry of this.log) {
      if (entry.tick > fromTick && entry.event.type === type) found.push(entry.event as EventOf<K>);
    }
    return found;
  }
  count(type: PlayerEvent['type'], fromTick = 0): number {
    return this.events(type, fromTick).length;
  }
  first<K extends PlayerEvent['type']>(type: K, fromTick = 0): EventOf<K> | undefined {
    return this.events(type, fromTick)[0];
  }
  /** Time of the first event of a type after `fromTick`, or NaN. */
  timeOf(type: PlayerEvent['type'], fromTick = 0): number {
    for (const entry of this.log) if (entry.tick > fromTick && entry.event.type === type) return entry.time;
    return NaN;
  }
  /** Tick of the first event of a type after `fromTick`, or -1. */
  tickOf(type: PlayerEvent['type'], fromTick = 0): number {
    for (const entry of this.log) if (entry.tick > fromTick && entry.event.type === type) return entry.tick;
    return -1;
  }

  /** True if the hull overlaps no solid right now (strict overlap). */
  hullIsFree(): boolean {
    const state = this.state;
    const hull = this.hull;
    hull.minX = state.pos.x - HW;
    hull.maxX = state.pos.x + HW;
    hull.minY = state.pos.y;
    hull.maxY = state.pos.y + state.hullHeight;
    hull.minZ = state.pos.z - HW;
    hull.maxZ = state.pos.z + HW;
    return this.world.isBoxFree(hull);
  }

  private problem(message: string): void {
    if (this.problems.length < 4) this.problems.push(`t=${this.time.toFixed(3)} ${message}`);
  }

  /** What must hold at the end of every tick, in every mode. */
  private checkInvariants(): void {
    const s = this.state;
    const where = `(${s.pos.x.toFixed(3)}, ${s.pos.y.toFixed(3)}, ${s.pos.z.toFixed(3)}) in ${s.mode}`;
    if (
      !Number.isFinite(s.pos.x + s.pos.y + s.pos.z + s.vel.x + s.vel.y + s.vel.z + s.yaw + s.pitch + s.stepOffset + s.flow)
    ) {
      this.problem(`non-finite state at ${where}`);
      return;
    }
    if (!this.hullIsFree()) this.problem(`hull overlaps a solid at ${where}`);
    if (s.hullHeight !== T.HULL_HEIGHT && s.hullHeight !== T.HULL_HEIGHT_LOW) this.problem(`hull height ${s.hullHeight}`);
    if (s.eyeHeightTarget !== (s.hullHeight < T.HULL_HEIGHT ? T.EYE_HEIGHT_LOW : T.EYE_HEIGHT)) {
      this.problem(`eye height target ${s.eyeHeightTarget} with hull ${s.hullHeight} in ${s.mode}`);
    }
    if (s.flow < 0 || s.flow > 1) this.problem(`flow ${s.flow}`);
    if (Math.abs(s.speed - Math.hypot(s.vel.x, s.vel.z)) > 1e-9) this.problem('state.speed is not the horizontal speed');
    const onFeet = s.mode === 'ground' || s.mode === 'slide' || s.mode === 'crouch';
    if (s.grounded !== onFeet) this.problem(`grounded=${s.grounded} in mode ${s.mode}`);
    if (s.grounded && s.airTime !== 0) this.problem(`airTime ${s.airTime} while grounded`);
    if ((s.mode === 'slide' || s.mode === 'crouch') && s.hullHeight !== T.HULL_HEIGHT_LOW) this.problem(`standing hull in ${s.mode}`);
    if (s.mode === 'ground' && s.hullHeight !== T.HULL_HEIGHT) this.problem('low hull in ground mode');
    if ((s.mode === 'wallrun') !== (s.wallSide !== 0)) this.problem(`wallSide ${s.wallSide} in mode ${s.mode}`);
    if (s.vel.y < -T.TERMINAL_SPEED - 1e-9) this.problem(`falling at ${s.vel.y}`);
    if (Math.abs(s.pitch) > T.PITCH_LIMIT) this.problem(`pitch ${s.pitch}`);
    if (s.tick !== this.ticksSinceRespawn()) this.problem(`state.tick ${s.tick}`);
  }

  private respawnTick = 0;
  private ticksSinceRespawn(): number {
    // state.tick restarts at every respawn; follow it instead of duplicating the bookkeeping.
    if (this.state.tick === 1) this.respawnTick = this.ticks - 1;
    return this.ticks - this.respawnTick;
  }
}

// ---------------------------------------------------------------------------------------------
// Test registry
// ---------------------------------------------------------------------------------------------

class Check {
  readonly failures: string[] = [];
  readonly notes: string[] = [];

  expect(condition: boolean, failure: string): boolean {
    if (!condition && this.failures.length < 6) this.failures.push(failure);
    return condition;
  }

  /** Fails unless lo <= value <= hi. */
  within(value: number, lo: number, hi: number, what: string): boolean {
    return this.expect(value >= lo && value <= hi, `${what} = ${num(value)}, expected ${num(lo)} .. ${num(hi)}`);
  }

  /** Folds the invariant violations a Sim collected into this test. */
  clean(sim: Sim, context = ''): void {
    for (const problem of sim.problems) this.expect(false, context ? `${context}: ${problem}` : problem);
  }

  note(text: string): void {
    this.notes.push(text);
  }
}

function num(value: number, digits = 3): string {
  return Number.isFinite(value) ? value.toFixed(digits) : String(value);
}

const args = nodeProcess.argv.slice(2);
function argValue(name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}
const onlyFilter = argValue('--only');
const fuzzMinutes = Number(argValue('--fuzz-minutes') ?? 60);

let passed = 0;
let failed = 0;

function test(name: string, body: (c: Check) => void): void {
  if (onlyFilter !== undefined && !name.toLowerCase().includes(onlyFilter.toLowerCase())) return;
  const c = new Check();
  try {
    body(c);
  } catch (error) {
    c.failures.push(`threw ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
  }
  const ok = c.failures.length === 0;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${c.notes.length ? `: ${c.notes.join('; ')}` : ''}`);
  for (const failure of c.failures) console.log(`        - ${failure}`);
}

/** Measurements gathered along the way for the envelope table at the end. */
const envelope: Array<[string, string]> = [];
function measured(label: string, value: string): void {
  envelope.push([label, value]);
}

// ---------------------------------------------------------------------------------------------
// Common arenas and scripts
// ---------------------------------------------------------------------------------------------

/** A flat roof with its top at `top`, spanning the given course-space rectangle. */
function roof(frame: Frame, r0: number, f0: number, r1: number, f1: number, top = 0, flags: SolidFlags = {}): Solid {
  return frame.solid(r0, top - 20, f0, r1, top, f1, flags);
}

/** A player at sprint speed with zero flow on a long flat roof, heading forward from (0, 0, 0). */
function sprinter(frame: Frame = NORTH, dt: number = DT, extra: Solid[] = []): Sim {
  const sim = new Sim([roof(frame, -30, -30, 30, 400), ...extra], { r: 0, y: 0, f: 0 }, frame, dt);
  sim.pinnedFlow = 0;
  return sim;
}

// ---------------------------------------------------------------------------------------------
// 1. Rest
// ---------------------------------------------------------------------------------------------

test('1 rest: a dropped player lands exactly on the floor and stays put', (c) => {
  let worstDrift = 0;
  let landTime = 0;
  for (const top of [0, 3.7, -12.345, 1 / 3]) {
    const sim = new Sim([solid(-10, top - 1, -10, 10, top, 10)], { r: 0.37, y: top + 2, f: -0.21 });
    c.expect(sim.runUntil(() => sim.state.grounded, 2), `never landed on the floor at ${top}`);
    landTime = sim.time;
    c.expect(sim.count('land') === 1, `${sim.count('land')} land events`);
    c.expect(sim.y === top, `pos.y ${sim.y} is not exactly the floor top ${top}`);
    c.expect(sim.state.vel.y === 0, `vy ${sim.state.vel.y} after landing`);
    const x = sim.state.pos.x;
    const z = sim.state.pos.z;
    const eventsAtRest = sim.log.length;
    for (let i = 0; i < 2 / sim.dt; i++) {
      sim.step();
      const s = sim.state;
      worstDrift = Math.max(
        worstDrift,
        Math.abs(s.pos.x - x),
        Math.abs(s.pos.y - top),
        Math.abs(s.pos.z - z),
        Math.abs(s.vel.x),
        Math.abs(s.vel.y),
        Math.abs(s.vel.z),
      );
      if (!c.expect(s.grounded && s.mode === 'ground', `left the ground at rest (mode ${s.mode})`)) break;
    }
    c.expect(sim.log.length === eventsAtRest, 'events were emitted while standing still');
    c.expect(Math.abs(sim.state.stepOffset) < 1e-9, `stepOffset ${sim.state.stepOffset} at rest`);
    c.clean(sim);
  }
  c.expect(worstDrift === 0, `position or velocity drifted by ${worstDrift} while at rest`);
  c.note(`2 m drop lands after ${num(landTime)} s with pos.y exactly the floor top; drift over 2 s = ${worstDrift}`);
});

// ---------------------------------------------------------------------------------------------
// 2. Ground movement
// ---------------------------------------------------------------------------------------------

test('2.1 acceleration: forward + sprint from rest', (c) => {
  const sim = sprinter();
  let reached = NaN;
  let previous = 0;
  for (let i = 0; i < 1.5 / DT; i++) {
    sim.step(SPRINT);
    if (Number.isNaN(reached) && sim.speed >= 0.98 * T.SPRINT_SPEED) reached = sim.time;
    c.expect(sim.speed >= previous - 1e-9, `speed fell from ${num(previous)} to ${num(sim.speed)} while accelerating`);
    previous = sim.speed;
  }
  c.within(reached, 0.3, 0.65, 'time to 98 % of SPRINT_SPEED');
  c.within(sim.speed, T.SPRINT_SPEED - 1e-9, T.SPRINT_SPEED + 1e-9, 'sprint top speed without flow');
  c.within(sim.topSpeed, 0, T.SPRINT_SPEED + 1e-9, 'highest speed (no overshoot)');
  c.expect(Math.abs(sim.right) < 1e-9, `drifted sideways by ${sim.right}`);
  c.clean(sim);
  c.note(`98 % of sprint speed after ${num(reached)} s; top speed ${num(sim.speed)} m/s`);
  measured('time to 98 % of sprint speed', `${num(reached)} s`);
});

test('2.2 top speeds: run, backward, strafe, diagonal, sprint with full flow', (c) => {
  const settle = (keys: Keys, flow: number | null): number => {
    const sim = sprinter();
    sim.pinnedFlow = flow;
    sim.run(5, keys);
    c.clean(sim);
    return sim.speed;
  };
  const run = settle(RUN, 0);
  const back = settle({ forward: -1, sprint: true }, 0);
  const strafe = settle({ strafe: 1, sprint: true }, 0);
  const diagonal = settle({ forward: 1, strafe: 1, sprint: true }, 0);
  const backDiagonal = settle({ forward: -1, strafe: -1 }, 0);
  const fullFlow = settle(SPRINT, 1);
  const earnedFlow = settle(SPRINT, null);
  const eps = 1e-6;
  c.within(run, T.RUN_SPEED - eps, T.RUN_SPEED + eps, 'run speed');
  c.within(back, T.RUN_SPEED * T.BACKWARD_FACTOR - eps, T.RUN_SPEED * T.BACKWARD_FACTOR + eps, 'backward speed (sprint ignored)');
  c.within(strafe, T.RUN_SPEED * T.STRAFE_FACTOR - eps, T.RUN_SPEED * T.STRAFE_FACTOR + eps, 'strafe speed (sprint ignored)');
  c.within(diagonal, T.SPRINT_SPEED - eps, T.SPRINT_SPEED + eps, 'forward-diagonal sprint speed (normalised)');
  c.within(backDiagonal, T.RUN_SPEED * T.BACKWARD_FACTOR - eps, T.RUN_SPEED * T.BACKWARD_FACTOR + eps, 'backward-diagonal speed');
  const flowTop = T.SPRINT_SPEED + T.FLOW_BONUS_SPEED;
  c.within(fullFlow, flowTop - eps, flowTop + eps, 'sprint speed at full flow');
  c.within(earnedFlow, flowTop - eps, flowTop + eps, 'sprint speed after 5 s of sprinting (flow earned)');
  c.note(
    `run ${num(run, 2)}, back ${num(back, 2)}, strafe ${num(strafe, 2)}, diagonal sprint ${num(diagonal, 2)}, full flow ${num(fullFlow, 2)} m/s`,
  );
});

test('2.3 stopping: all keys released at sprint speed', (c) => {
  const sim = sprinter();
  sim.run(1.5, SPRINT);
  const from = sim.forward;
  const start = sim.time;
  c.expect(sim.runUntil(() => sim.speed === 0, 2), 'never came to rest');
  const stopTime = sim.time - start;
  const stopDistance = sim.forward - from;
  c.within(stopTime, 0.15, 0.45, 'stop time');
  c.within(stopDistance, 0.3, 2.0, 'stop distance');
  sim.run(0.5);
  c.expect(sim.speed === 0 && sim.forward - from === stopDistance, 'kept creeping after the stop');
  c.clean(sim);
  c.note(`stops in ${num(stopTime)} s over ${num(stopDistance, 2)} m`);
  measured('stop from sprint speed', `${num(stopTime)} s, ${num(stopDistance, 2)} m`);
});

test('2.4 a sudden 90 degree turn at sprint speed', (c) => {
  let worstKept = 1;
  let slowestRecovery = 0;
  for (const degrees of [90, -90]) {
    const sim = sprinter();
    sim.run(1.5, SPRINT);
    const before = sim.speed;
    sim.look(degrees);
    let lowest = before;
    let recovered = NaN;
    for (let i = 0; i < 0.6 / DT; i++) {
      sim.step(SPRINT);
      lowest = Math.min(lowest, sim.speed);
      if (Number.isNaN(recovered) && sim.speed >= 0.99 * before && sim.time > 1.5 + 0.05) recovered = sim.time - 1.5;
    }
    worstKept = Math.min(worstKept, lowest / before);
    slowestRecovery = Math.max(slowestRecovery, recovered);
    c.expect(lowest / before > 0.55, `turn ${degrees}: speed dropped to ${num((lowest / before) * 100, 1)} % (must keep more than 55 %)`);
    c.expect(sim.speed >= 0.99 * before, `turn ${degrees}: only ${num(sim.speed)} of ${num(before)} m/s back after 0.6 s`);
    // After the turn the player must be travelling along the new heading, not still drifting.
    const heading = Math.atan2(sim.velRight, sim.velForward) / DEG2RAD;
    c.within(heading, degrees - 0.5, degrees + 0.5, `turn ${degrees}: travel heading after 0.6 s`);
    c.clean(sim);
  }
  c.note(`worst moment keeps ${num(worstKept * 100, 1)} % of the speed; back to 99 % after ${num(slowestRecovery)} s`);
  measured('90 degree turn at sprint speed', `keeps ${num(worstKept * 100, 0)} %, recovered in ${num(slowestRecovery, 2)} s`);
});

// ---------------------------------------------------------------------------------------------
// 3. Walls
// ---------------------------------------------------------------------------------------------

test('3.1 walls: sprinting straight into a wall stops without penetration', (c) => {
  let gap = 0;
  let bonk = 0;
  for (const frame of HEADINGS) {
    const sim = sprinter(frame, DT, [frame.solid(-30, 0, 10, 30, 4, 11)]);
    sim.pinnedFlow = null;
    sim.run(3, SPRINT);
    gap = 10 - (sim.forward + HW);
    c.within(gap, 1e-5, MAX_WALL_GAP, `${frame.label}: gap between hull and wall`);
    c.expect(sim.speed === 0, `${frame.label}: still moving at ${sim.speed} against the wall`);
    const bonks = sim.events('bonk');
    c.expect(bonks.length === 1, `${frame.label}: ${bonks.length} bonk events`);
    bonk = bonks[0]?.speed ?? 0;
    c.within(bonk, T.SPRINT_SPEED - 0.5, T.SPRINT_SPEED + T.FLOW_BONUS_SPEED, `${frame.label}: bonk speed`);
    c.expect(sim.state.flow === 0, `${frame.label}: flow ${sim.state.flow} after losing all speed to the wall`);
    c.expect(sim.state.grounded, `${frame.label}: not grounded at the wall`);
    c.clean(sim, frame.label);
  }
  c.note(`rests ${num(gap * 1000, 2)} mm from the wall in all four headings; bonk ${num(bonk, 2)} m/s`);
});

test('3.2 walls: running diagonally into a wall slides along it', (c) => {
  const kept: string[] = [];
  for (const frame of HEADINGS_AND_MIRRORS) {
    for (const degrees of [20, 45, 70]) {
      // The wall lies ahead; the view is turned so the player meets it at `degrees` from head-on.
      const sim = sprinter(frame, DT, [frame.solid(-30, 0, 6, 200, 4, 7)]);
      sim.look(degrees);
      sim.runUntil(() => sim.forward + HW > 6 - MAX_WALL_GAP, 4, SPRINT);
      sim.run(0.3, SPRINT);
      const expected = T.SPRINT_SPEED * Math.sin(degrees * DEG2RAD);
      c.expect(sim.forward + HW <= 6, `${frame.label} ${degrees} deg: inside the wall`);
      c.within(6 - (sim.forward + HW), 1e-5, MAX_WALL_GAP, `${frame.label} ${degrees} deg: gap to the wall`);
      const along = sim.right;
      sim.run(1, SPRINT);
      const tangential = sim.velRight;
      c.within(tangential, expected * 0.98, expected * 1.02, `${frame.label} ${degrees} deg: speed along the wall`);
      c.within(sim.right - along, expected * 0.98, expected * 1.02, `${frame.label} ${degrees} deg: distance along the wall in 1 s`);
      c.expect(Math.abs(sim.velForward) < 1e-9, `${frame.label} ${degrees} deg: still pushing into the wall`);
      c.clean(sim, `${frame.label} ${degrees} deg`);
      if (frame === NORTH) kept.push(`${degrees} deg -> ${num(tangential, 2)} m/s`);
    }
  }
  c.note(`speed along the wall, by angle from head-on: ${kept.join(', ')} (the full tangential part of sprint speed)`);
});

test('3.3 walls: an airborne player keeps the speed along the wall', (c) => {
  const frame = NORTH;
  const sim = new Sim(
    [roof(frame, -30, -30, 200, 6), frame.solid(-30, -30, 6, 200, 30, 7, { wallRun: false })],
    { r: 0, y: 0, f: 0 },
    frame,
  );
  sim.pinnedFlow = 0;
  sim.look(45);
  sim.run(0.55, SPRINT);
  const tangentialBefore = sim.velRight;
  sim.step(SPRINT_JUMP);
  sim.runUntil(() => sim.forward + HW > 6 - MAX_WALL_GAP, 1, SPRINT_JUMP);
  c.expect(!sim.state.grounded, 'did not reach the wall in the air');
  sim.run(0.15, SPRINT_JUMP);
  c.within(sim.velRight, tangentialBefore - 0.05, tangentialBefore + 0.05, 'speed along the wall while airborne');
  c.expect(Math.abs(sim.velForward) < 0.1, `velocity into the wall is ${num(sim.velForward)}`);
  c.clean(sim);
  c.note(`${num(tangentialBefore, 2)} m/s along the wall before contact, ${num(sim.velRight, 2)} m/s after`);
});

test('3.4 walls: inside and outside corners', (c) => {
  for (const frame of HEADINGS_AND_MIRRORS) {
    // Inside corner: a wall ahead and a wall to the right. Run into the corner, then back out.
    const inside = sprinter(frame, DT, [frame.solid(-30, 0, 6, 30, 4, 7), frame.solid(4, 0, -30, 5, 4, 7)]);
    inside.look(40);
    inside.run(2.5, SPRINT);
    c.within(6 - (inside.forward + HW), 1e-5, MAX_WALL_GAP, `${frame.label}: inside corner, gap ahead`);
    c.within(4 - (inside.right + HW), 1e-5, MAX_WALL_GAP, `${frame.label}: inside corner, gap to the right`);
    c.expect(inside.speed < 1e-9, `${frame.label}: moving at ${inside.speed} in the corner`);
    inside.look(-140);
    inside.run(1, SPRINT);
    c.expect(Math.hypot(inside.forward - 5.7, inside.right - 3.7) > 4, `${frame.label}: could not run back out of the corner`);
    c.clean(inside, `${frame.label} inside corner`);

    // Outside corner: a pillar whose corner clips the hull by 5 cm. Running at a slight angle
    // away from it, the hull must slide along the face and round the corner without stopping.
    const outside = sprinter(frame, DT, [frame.solid(-3, 0, 5, 0.25, 4, 7)]);
    outside.look(8);
    outside.run(2.5, SPRINT);
    c.expect(outside.forward > 12, `${frame.label}: did not get past the outside corner (forward ${num(outside.forward, 2)})`);
    c.within(outside.speed, T.SPRINT_SPEED - 0.01, T.SPRINT_SPEED + 0.01, `${frame.label}: speed after rounding the corner`);
    c.clean(outside, `${frame.label} outside corner`);
  }
  c.note('corner reached, held without overlap and left again; pillar corner rounded back to sprint speed (8 frames)');
});

// ---------------------------------------------------------------------------------------------
// 4. No tunnelling
// ---------------------------------------------------------------------------------------------

test('4.1 no tunnelling: a 0.2 m wall at 40 m/s and beyond', (c) => {
  let cases = 0;
  for (const frame of HEADINGS) {
    for (const dt of [1 / 30, 1 / 60, 1 / 120, 1 / 240]) {
      for (const speed of [40, 150]) {
        for (const airborne of [false, true]) {
          for (const sideways of [0, 0.75]) {
            const sim = new Sim(
              [roof(frame, -60, -30, 60, 60), frame.solid(-60, -5, 10, 60, 30, 10.2)],
              { r: 0, y: airborne ? 3 : 0, f: 0.013 * cases },
              frame,
              dt,
            );
            sim.setVelocity(speed * sideways, 0, speed);
            let deepest = -Infinity;
            for (let i = 0; i < 0.6 / dt; i++) {
              sim.step();
              deepest = Math.max(deepest, sim.forward + HW);
            }
            const label = `${frame.label} dt 1/${Math.round(1 / dt)} ${speed} m/s${airborne ? ' airborne' : ''}${sideways ? ' diagonal' : ''}`;
            c.expect(deepest <= 10, `${label}: hull front reached ${num(deepest, 4)}, the wall starts at 10`);
            c.within(10 - deepest, 1e-5, MAX_WALL_GAP, `${label}: closest approach`);
            c.expect(sim.count('bonk') === 1, `${label}: ${sim.count('bonk')} bonk events`);
            c.clean(sim, label);
            cases++;
          }
        }
      }
    }
  }
  c.note(`${cases} cases (4 headings, 30-240 Hz, 40 and 150 m/s, ground and air, straight and diagonal): none passed the wall`);
});

test('4.2 no tunnelling: a 0.2 m floor at terminal speed', (c) => {
  let impact = 0;
  for (const dt of [1 / 30, 1 / 60, 1 / 120, 1 / 240]) {
    for (let phase = 0; phase < 5; phase++) {
      const sim = new Sim([solid(-10, -0.2, -10, 10, 0, 10)], { r: 0, y: 20 + phase * 0.0931, f: 0 }, NORTH, dt);
      sim.setVelocity(0, -T.TERMINAL_SPEED, 0);
      let lowest = Infinity;
      for (let i = 0; i < 1 / dt; i++) {
        sim.step();
        lowest = Math.min(lowest, sim.y);
      }
      c.expect(lowest === 0 && sim.y === 0, `dt 1/${Math.round(1 / dt)}: lowest feet height ${lowest}, the floor top is 0`);
      const land = sim.first('land');
      impact = land?.impact ?? 0;
      c.expect(land?.severity === 'hard', `dt 1/${Math.round(1 / dt)}: landing severity ${land?.severity}`);
      c.within(impact, T.TERMINAL_SPEED - 1e-6, T.TERMINAL_SPEED + 1e-6, `dt 1/${Math.round(1 / dt)}: impact speed`);
      c.clean(sim);
    }
  }
  // A natural fall: gravity alone reaches terminal speed after about 47 m.
  const sim = new Sim([solid(-10, -0.2, -10, 10, 0, 10)], { r: 0, y: 120, f: 0 });
  let fastest = 0;
  c.expect(sim.runUntil(() => {
    fastest = Math.max(fastest, -sim.state.vel.y);
    return sim.state.grounded;
  }, 10), 'never landed after a 120 m fall');
  c.within(fastest, T.TERMINAL_SPEED - 1e-9, T.TERMINAL_SPEED + 1e-9, 'fall speed cap');
  c.expect(sim.y === 0, `rests at ${sim.y} after a 120 m fall`);
  c.clean(sim);
  c.note(`lands exactly on the slab at every tick rate; impact ${num(impact, 1)} m/s, fall speed capped at ${num(fastest, 1)} m/s`);
});

// ---------------------------------------------------------------------------------------------
// 5. Seams
// ---------------------------------------------------------------------------------------------

test('5 seams: sprinting across one hundred flush 1 m tiles', (c) => {
  for (const frame of HEADINGS) {
    for (const degrees of [0, 27]) {
      // One hundred rows of tiles, wide enough that the diagonal run crosses seams on both axes.
      const columns = degrees === 0 ? 4 : 56;
      const tiles: Solid[] = [];
      for (let row = 0; row < 100; row++) {
        for (let column = -2; column < columns - 2; column++) tiles.push(frame.solid(column, -1, row - 1, column + 1, 0, row));
      }
      const sim = new Sim(tiles, { r: 0.13, y: 0, f: 0 }, frame);
      sim.look(degrees);
      let previous = 0;
      let ticks = 0;
      while (sim.forward < 97 && ticks++ < 4000) {
        sim.step(SPRINT);
        const s = sim.state;
        if (!c.expect(s.grounded && s.pos.y === 0 && s.vel.y === 0, `${frame.label}: lost the ground at forward ${num(sim.forward, 2)}`)) break;
        if (!c.expect(sim.speed >= previous - 1e-9, `${frame.label}: speed fell from ${num(previous)} to ${num(sim.speed)} at forward ${num(sim.forward, 2)}`)) break;
        if (!c.expect(s.stepOffset === 0, `${frame.label}: stepOffset ${s.stepOffset} on a flat floor`)) break;
        previous = sim.speed;
      }
      c.expect(sim.forward >= 97, `${frame.label} ${degrees} deg: only got ${num(sim.forward, 1)} m`);
      c.expect(sim.count('bonk') + sim.count('airStep') + sim.count('land') + sim.count('jump') === 0, `${frame.label}: unexpected events`);
      c.clean(sim, frame.label);
    }
  }
  // The same along a wall built from flush 1 m segments: sliding along it must not catch.
  const segments: Solid[] = [roof(NORTH, -30, -30, 200, 30)];
  for (let i = -5; i < 120; i++) segments.push(NORTH.solid(i, 0, 6, i + 1, 4, 7));
  const wall = new Sim(segments, { r: 0, y: 0, f: 0 });
  wall.pinnedFlow = 0;
  wall.look(45);
  wall.run(1.2, SPRINT);
  let slowest = Infinity;
  for (let i = 0; i < 8 / DT; i++) {
    wall.step(SPRINT);
    slowest = Math.min(slowest, wall.velRight);
  }
  const expected = T.SPRINT_SPEED * Math.SQRT1_2;
  c.within(slowest, expected * 0.999, expected * 1.001, 'slowest speed along a wall of flush segments');
  c.clean(wall, 'segmented wall');
  c.note(`no speed loss, no lost ground contact, no events (4 headings, straight and diagonal); segmented wall keeps ${num(slowest, 2)} m/s`);
});

// ---------------------------------------------------------------------------------------------
// 6. Steps
// ---------------------------------------------------------------------------------------------

/** Walks over a platform of the given height lying across the path. Returns what happened. */
function walkOverStep(frame: Frame, height: number, keys: Keys, dt: number = DT) {
  const sim = new Sim(
    [roof(frame, -10, -10, 10, 40), frame.solid(-10, 0, 6, 10, height, 12)],
    { r: 0.1, y: 0, f: 0 },
    frame,
    dt,
  );
  sim.pinnedFlow = 0;
  let airborneTicks = 0;
  let highest = 0;
  let largestEyeJump = 0;
  let slowestOnTop = Infinity;
  let previousEye = sim.y + sim.state.stepOffset;
  let offsetAfterUp = 0;
  let offsetAfterDown = 0;
  let wasOnTop = false;
  for (let i = 0; i < 4 / dt && sim.forward < 16; i++) {
    sim.step(keys);
    if (!sim.state.grounded) airborneTicks++;
    highest = Math.max(highest, sim.y);
    const eye = sim.y + sim.state.stepOffset;
    largestEyeJump = Math.max(largestEyeJump, Math.abs(eye - previousEye));
    previousEye = eye;
    const onTop = sim.y === height;
    if (onTop && !wasOnTop) offsetAfterUp = sim.state.stepOffset;
    if (!onTop && wasOnTop) offsetAfterDown = sim.state.stepOffset;
    if (onTop && sim.forward > 7 && sim.forward < 11) slowestOnTop = Math.min(slowestOnTop, sim.speed);
    wasOnTop = onTop;
  }
  return { sim, airborneTicks, highest, largestEyeJump, slowestOnTop, offsetAfterUp, offsetAfterDown };
}

test('6.1 steps: 0.2 m and 0.4 m are walked up and down without jumping', (c) => {
  const notes: string[] = [];
  for (const height of [0.2, 0.4]) {
    for (const frame of HEADINGS) {
      for (const keys of [RUN, SPRINT]) {
        for (const dt of [1 / 60, DT]) {
          const label = `${height} m step, ${frame.label}, ${keys.sprint ? 'sprint' : 'run'}, dt 1/${Math.round(1 / dt)}`;
          const result = walkOverStep(frame, height, keys, dt);
          const { sim } = result;
          c.expect(sim.forward >= 16, `${label}: stopped at forward ${num(sim.forward, 2)}`);
          c.expect(result.highest === height, `${label}: highest feet position ${result.highest}`);
          c.expect(sim.y === 0, `${label}: ends at height ${sim.y}`);
          c.expect(result.airborneTicks === 0, `${label}: airborne for ${result.airborneTicks} ticks`);
          c.expect(sim.count('jump') + sim.count('land') + sim.count('bonk') === 0, `${label}: unexpected jump / land / bonk`);
          const target = keys.sprint ? T.SPRINT_SPEED : T.RUN_SPEED;
          c.within(result.slowestOnTop, target - 1e-6, target + 1e-6, `${label}: slowest speed on the step`);
          // The camera hides the instant correction: the offset cancels it, then eases out.
          c.within(result.offsetAfterUp, -height - 1e-9, -height + 0.02, `${label}: stepOffset right after stepping up`);
          c.within(result.offsetAfterDown, height - 0.02, height + 1e-9, `${label}: stepOffset right after stepping down`);
          c.within(result.largestEyeJump, 0, height * T.STEP_OFFSET_DECAY * dt * 1.6 + 0.004, `${label}: largest camera move in one tick`);
          c.clean(sim, label);
          if (frame === NORTH && keys === SPRINT && dt === DT) {
            notes.push(`${height} m: camera moves at most ${num(result.largestEyeJump * 1000, 1)} mm per tick`);
          }
        }
      }
    }
  }
  // The offset must be gone again shortly after a step.
  const settle = walkOverStep(NORTH, 0.4, RUN);
  settle.sim.run(0.5, IDLE);
  c.within(Math.abs(settle.sim.state.stepOffset), 0, 2e-3, 'stepOffset 0.5 s after the last step');
  c.note(`${notes.join('; ')}; grounded throughout at run and sprint speed`);
});

test('6.2 steps: a 0.5 m step blocks, a flight of stairs is walked', (c) => {
  for (const frame of HEADINGS) {
    const blocked = walkOverStep(frame, 0.5, SPRINT);
    c.expect(blocked.highest === 0, `${frame.label}: climbed to ${blocked.highest} on a 0.5 m step`);
    c.within(6 - (blocked.sim.forward + HW), 1e-5, MAX_WALL_GAP, `${frame.label}: gap to the 0.5 m step`);
    c.expect(blocked.sim.count('bonk') === 1, `${frame.label}: ${blocked.sim.count('bonk')} bonks at the 0.5 m step`);
    c.clean(blocked.sim, `${frame.label} 0.5 m step`);

    // Ten treads of 0.2 m rise and 0.3 m run up to a landing, and the same flight down again.
    const solids: Solid[] = [roof(frame, -10, -10, 10, 6)];
    for (let i = 0; i < 10; i++) solids.push(frame.solid(-10, -20, 6 + i * 0.3, 10, (i + 1) * 0.2, 6 + (i + 1) * 0.3));
    solids.push(frame.solid(-10, -20, 9, 10, 2, 14));
    for (let i = 0; i < 10; i++) solids.push(frame.solid(-10, -20, 14 + i * 0.3, 10, 2 - (i + 1) * 0.2, 14 + (i + 1) * 0.3));
    solids.push(roof(frame, -10, 17, 10, 40));
    for (const keys of [RUN, SPRINT]) {
      const sim = new Sim(solids, { r: 0, y: 0, f: 0 }, frame);
      let airborne = 0;
      let highest = 0;
      for (let i = 0; i < 6 / DT && sim.forward < 22; i++) {
        sim.step(keys);
        if (!sim.state.grounded) airborne++;
        highest = Math.max(highest, sim.y);
      }
      const label = `${frame.label} stairs at ${keys.sprint ? 'sprint' : 'run'}`;
      c.expect(sim.forward >= 22 && sim.y === 0, `${label}: ended at forward ${num(sim.forward, 2)}, height ${sim.y}`);
      c.expect(highest === 2, `${label}: highest point ${highest}`);
      c.expect(airborne === 0, `${label}: airborne for ${airborne} ticks`);
      c.expect(sim.count('bonk') === 0, `${label}: bonked on the stairs`);
      c.clean(sim, label);
    }
  }
  c.note('0.5 m step stops the player with a bonk; 2 m of stairs climbed and descended with the feet on the treads throughout');
});

// ---------------------------------------------------------------------------------------------
// 7. Jump
// ---------------------------------------------------------------------------------------------

/** Jumps on the spot from a flat roof, holding the key for `holdTicks`. */
function standingJump(holdTicks: number, dt: number = DT) {
  const sim = new Sim([solid(-10, -1, -10, 10, 0, 10)], { r: 0, y: 0, f: 0 }, NORTH, dt);
  let apex = 0;
  let ticks = 0;
  do {
    sim.step({ jump: ticks < holdTicks });
    ticks++;
    apex = Math.max(apex, sim.y);
  } while (!sim.state.grounded && ticks < 5 / dt);
  return { sim, apex, airTime: ticks * dt };
}

test('7 jump: apex, tap height, air time, no auto-repeat', (c) => {
  const full = standingJump(Infinity);
  c.within(full.apex, jumpApex() - 0.03, jumpApex() + 0.03, 'full jump apex');
  c.within(full.airTime, jumpAirTime() - 2 * DT, jumpAirTime() + 2 * DT, 'full jump air time');
  c.expect(full.sim.y === 0, `landed at ${full.sim.y}`);
  c.clean(full.sim);

  const tap = standingJump(1);
  c.expect(tap.apex < 0.55 * jumpApex(), `one-tick tap reaches ${num(tap.apex)} m, 55 % of a full jump is ${num(0.55 * jumpApex())} m`);
  c.expect(tap.apex > 0.1, `one-tick tap only reaches ${num(tap.apex)} m`);
  // Height grows with the time the key is held.
  let previous = tap.apex;
  for (const hold of [5, 10, 20, 30]) {
    const partial = standingJump(hold);
    c.expect(partial.apex > previous, `holding ${hold} ticks reaches ${num(partial.apex)} m, not higher than a shorter hold (${num(previous)} m)`);
    previous = partial.apex;
  }
  c.clean(tap.sim);

  // Holding the key through the landing must not jump again; a jump leaves horizontal speed alone.
  const held = sprinter();
  held.run(1, SPRINT);
  const before = held.speed;
  held.step(SPRINT_JUMP);
  c.expect(Math.abs(held.speed - before) < 1e-9, `jumping changed the horizontal speed from ${before} to ${held.speed}`);
  held.run(3, SPRINT_JUMP);
  c.expect(held.count('jump') === 1, `${held.count('jump')} jumps while the key stayed down`);
  const jumpEvent = held.first('jump');
  c.expect(jumpEvent !== undefined && !jumpEvent.fromSlide && !jumpEvent.fromCoyote, 'jump event flags');
  c.clean(held);

  c.note(
    `apex ${num(full.apex)} m (formula ${num(jumpApex())}), air time ${num(full.airTime)} s (formula ${num(jumpAirTime())}), ` +
      `one-tick tap ${num(tap.apex)} m = ${num((tap.apex / full.apex) * 100, 0)} %`,
  );
  measured('jump apex / air time', `${num(full.apex)} m / ${num(full.airTime)} s`);
  measured('one-tick tap jump', `${num(tap.apex)} m`);
});

// ---------------------------------------------------------------------------------------------
// 8. Reach
// ---------------------------------------------------------------------------------------------

interface CrossingOptions {
  keys?: Keys;
  flow?: number;
  /** Flags of the far roof (a roof that cannot be grabbed isolates the plain jump). */
  farFlags?: SolidFlags;
  /** Shifts the start of the run-up, which shifts where the ticks fall relative to the edge. */
  startOffset?: number;
  /** How far the far roof lies below the near one. */
  drop?: number;
  frame?: Frame;
  dt?: number;
}

interface Crossing {
  sim: Sim;
  /** Standing on the far roof at the end. */
  landed: boolean;
  /** Position of the hull centre relative to the near edge when jump was pressed. */
  takeoff: number;
  /** Got there by the jump alone: no ledge grab, no air step, no coyote time. */
  clean: boolean;
}

/**
 * Runs up along a roof that ends at forward 0, jumps, and reports whether the player ends up on
 * the roof that starts `gap` metres further on. `jumpAt` is the position of the hull centre at
 * which jump is pressed; 'last' presses it on the last tick the feet are still on the roof.
 */
function crossGap(gap: number, jumpAt: number | 'last', options: CrossingOptions = {}): Crossing {
  const frame = options.frame ?? NORTH;
  const keys = options.keys ?? SPRINT;
  const jumpKeys: Keys = { ...keys, jump: true };
  const farTop = -(options.drop ?? 0);
  const sim = new Sim(
    [roof(frame, -8, -60, 8, 0), roof(frame, -8, gap, 8, gap + 60, farTop, options.farFlags)],
    { r: 0, y: 0, f: -16 - (options.startOffset ?? 0) },
    frame,
    options.dt ?? DT,
  );
  sim.pinnedFlow = options.flow ?? 0;
  let takeoff = NaN;
  let jumping = false;
  for (let i = 0; i < 12 / sim.dt; i++) {
    if (!jumping) {
      const leavesRoofNextTick = sim.forward + sim.speed * sim.dt >= HW;
      if (jumpAt === 'last' ? leavesRoofNextTick : sim.forward >= jumpAt) {
        jumping = true;
        takeoff = sim.forward;
      }
    }
    sim.step(jumping ? jumpKeys : keys);
    if ((jumping && sim.state.grounded) || sim.y < farTop - 30) break;
  }
  const landed = sim.state.grounded && sim.y === farTop && sim.forward >= gap - HW;
  const jump = sim.first('jump');
  const clean = landed && sim.count('mantle') === 0 && sim.count('airStep') === 0 && jump !== undefined && !jump.fromCoyote;
  return { sim, landed, takeoff, clean };
}

/** Largest gap (to 1 cm) for which `clears` holds, assuming it holds for every smaller gap. */
function largestGap(clears: (gap: number) => boolean): number {
  let lo = 1;
  let hi = 12;
  while (hi - lo > 0.005) {
    const mid = (lo + hi) / 2;
    if (clears(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** True if any alignment of the ticks relative to the edge satisfies `accept` for this gap. */
function anyPhase(gap: number, options: CrossingOptions, accept: (crossing: Crossing) => boolean): boolean {
  for (let phase = 0; phase < 12; phase++) {
    if (accept(crossGap(gap, 'last', { ...options, startOffset: phase * 0.0061 }))) return true;
  }
  return false;
}

test('8.1 reach: the largest gap a jump clears matches jumpReach()', (c) => {
  const tiers: Array<[string, Keys, number, number]> = [
    ['run', RUN, 0, T.RUN_SPEED],
    ['sprint', SPRINT, 0, T.SPRINT_SPEED],
    ['full flow', SPRINT, 1, T.SPRINT_SPEED + T.FLOW_BONUS_SPEED],
  ];
  const notes: string[] = [];
  for (const [name, keys, flow, speed] of tiers) {
    const options: CrossingOptions = { keys, flow, farFlags: { climbable: false } };
    const clean = largestGap((gap) => anyPhase(gap, options, (crossing) => crossing.clean));
    const formula = jumpReach(speed);
    c.within(clean, formula - 0.2, formula + 0.2, `largest gap cleared at ${name} speed (formula ${num(formula)})`);
    // What the forgiveness adds on top: an edge missed by a little, and a ledge that is grabbed.
    const withAirStep = largestGap((gap) => anyPhase(gap, options, (crossing) => crossing.landed));
    const withLedgeGrab = largestGap((gap) => anyPhase(gap, { keys, flow }, (crossing) => crossing.landed));
    c.expect(withAirStep >= clean && withLedgeGrab >= withAirStep, `${name}: forgiveness shortens the reach`);
    notes.push(`${name} ${num(clean, 2)} m (formula ${num(formula, 2)})`);
    measured(
      `max gap at ${name} speed`,
      `${num(clean, 2)} m jump alone (formula ${num(formula, 2)}), ${num(withAirStep, 2)} m with air step, ${num(withLedgeGrab, 2)} m with ledge grab`,
    );
  }
  // The same in every heading: the envelope must not depend on the world axis.
  for (const frame of HEADINGS) {
    const options: CrossingOptions = { frame, farFlags: { climbable: false } };
    const clean = largestGap((gap) => anyPhase(gap, options, (crossing) => crossing.clean));
    c.within(clean, jumpReach(T.SPRINT_SPEED) - 0.2, jumpReach(T.SPRINT_SPEED) + 0.2, `${frame.label}: largest gap at sprint speed`);
  }
  c.note(notes.join(', '));
});

test('8.2 reach: 5.0 m and 4.0 m gaps forgive an early jump', (c) => {
  const cases: Array<[number, number]> = [
    [5.0, 0.5],
    [4.0, 1.5],
  ];
  for (const [gap, window] of cases) {
    let runs = 0;
    let assisted = 0;
    let earliest = Infinity;
    for (let jumpAt = -window; jumpAt <= HW; jumpAt += 0.01) {
      const crossing = crossGap(gap, jumpAt, { startOffset: runs * 0.0037 });
      runs++;
      if (!crossing.clean) assisted++;
      earliest = Math.min(earliest, crossing.takeoff);
      if (!c.expect(crossing.landed, `${gap} m gap: jumping ${num(-crossing.takeoff, 2)} m before the edge did not reach the far roof`)) break;
      c.clean(crossing.sim, `${gap} m gap`);
      c.expect(crossing.sim.count('bonk') === 0, `${gap} m gap: bonked when jumping ${num(-crossing.takeoff, 2)} m before the edge`);
    }
    c.note(`${gap} m: cleared from every take-off between ${num(-earliest, 2)} m before the edge and the edge (${runs} runs, ${assisted} needed the air step or a ledge grab)`);
  }
});

// ---------------------------------------------------------------------------------------------
// 9. Coyote time and jump buffering
// ---------------------------------------------------------------------------------------------

test('9.1 coyote time: a late jump works shortly after running off an edge, not later', (c) => {
  let latestWorking = 0;
  let earliestFailing = Infinity;
  for (let delay = 1; delay <= 30; delay++) {
    const sim = new Sim([roof(NORTH, -8, -60, 8, 0), roof(NORTH, -8, -60, 60, 60, -12)], { r: 0, y: 0, f: -8 });
    sim.pinnedFlow = 0;
    c.expect(sim.runUntil(() => !sim.state.grounded, 3, SPRINT), 'never ran off the edge');
    // `delay` ticks after the first airborne tick.
    for (let i = 1; i < delay; i++) sim.step(SPRINT);
    const heightBefore = sim.y;
    sim.step(SPRINT_JUMP);
    const jump = sim.first('jump');
    const seconds = delay * DT;
    if (jump) {
      latestWorking = Math.max(latestWorking, seconds);
      c.expect(jump.fromCoyote, `jump ${num(seconds)} s after the edge is not flagged fromCoyote`);
      c.expect(sim.state.vel.y > T.JUMP_SPEED - 0.5 && sim.y > heightBefore, `coyote jump did not launch upward (vy ${num(sim.state.vel.y)})`);
    } else {
      earliestFailing = Math.min(earliestFailing, seconds);
    }
    c.clean(sim);
  }
  c.within(latestWorking, T.COYOTE_TIME - 2 * DT, T.COYOTE_TIME + DT, 'latest working coyote jump');
  c.expect(earliestFailing > latestWorking, `a jump failed at ${num(earliestFailing)} s although one at ${num(latestWorking)} s worked`);
  c.within(earliestFailing, T.COYOTE_TIME - DT, T.COYOTE_TIME + 2 * DT, 'earliest refused jump');

  // No coyote jump after a real jump (that would be a double jump).
  const jumped = sprinter();
  jumped.run(1, SPRINT);
  jumped.run(0.05, SPRINT_JUMP);
  jumped.step(SPRINT);
  jumped.run(0.05, SPRINT_JUMP);
  c.expect(jumped.count('jump') === 1, `${jumped.count('jump')} jumps from two presses 50 ms apart`);
  c.note(`works up to ${num(latestWorking)} s after leaving the edge, refused from ${num(earliestFailing)} s (COYOTE_TIME ${T.COYOTE_TIME})`);
});

test('9.2 jump buffering: a press shortly before landing jumps on touchdown, an early one does not', (c) => {
  /** Jumps, then presses jump again `early` ticks before the landing tick (0 = never). */
  const hop = (early: number, landingTick: number): Sim => {
    const sim = sprinter();
    sim.run(1, SPRINT);
    sim.run(0.2, SPRINT_JUMP);
    for (let i = 0; i < 2 / DT; i++) {
      const press = early > 0 && sim.ticks >= landingTick - early && sim.ticks < landingTick - early + 2;
      sim.step(press ? SPRINT_JUMP : SPRINT);
      if (sim.count('land') > 0 && sim.ticks > sim.tickOf('land') + 5) break;
    }
    return sim;
  };
  const landingTick = hop(0, 0).tickOf('land');
  c.expect(landingTick > 0, 'reference jump never landed');
  let longestWorking = 0;
  let shortestFailing = Infinity;
  for (let early = 1; early <= 40; early++) {
    const sim = hop(early, landingTick);
    const seconds = early * DT;
    const jumps = sim.count('jump');
    c.expect(sim.tickOf('land') === landingTick, `a press ${num(seconds)} s before landing changed the landing itself`);
    if (jumps === 2) {
      longestWorking = Math.max(longestWorking, seconds);
      const delay = sim.log.filter((entry) => entry.event.type === 'jump')[1]!.tick - landingTick;
      c.expect(delay >= 0 && delay <= 1, `buffered jump fired ${delay} ticks after touchdown`);
    } else {
      shortestFailing = Math.min(shortestFailing, seconds);
      c.expect(jumps === 1, `${jumps} jumps`);
    }
    c.clean(sim);
  }
  c.within(longestWorking, T.JUMP_BUFFER - 2 * DT, T.JUMP_BUFFER + DT, 'longest working buffer');
  c.expect(shortestFailing > longestWorking, `a press ${num(shortestFailing)} s early failed although ${num(longestWorking)} s worked`);
  c.within(shortestFailing, T.JUMP_BUFFER - DT, T.JUMP_BUFFER + 2 * DT, 'shortest refused buffer');
  c.note(`a press up to ${num(longestWorking)} s before touchdown jumps on landing, refused from ${num(shortestFailing)} s (JUMP_BUFFER ${T.JUMP_BUFFER})`);
});

// ---------------------------------------------------------------------------------------------
// 10. Tick-rate independence
// ---------------------------------------------------------------------------------------------

test('10 tick rate: the same scripted sprint jump at 60, 120 and 240 Hz', (c) => {
  const results: Array<{ hz: number; takeoff: number; landing: number; apex: number; airTime: number }> = [];
  for (const hz of [60, 120, 240]) {
    const sim = sprinter(NORTH, 1 / hz);
    sim.pinnedFlow = null;
    sim.run(1, SPRINT);
    const takeoff = sim.forward;
    const start = sim.time;
    let apex = 0;
    do {
      sim.step(SPRINT_JUMP);
      apex = Math.max(apex, sim.y);
    } while (!sim.state.grounded && sim.time < 5);
    results.push({ hz, takeoff, landing: sim.forward, apex, airTime: sim.time - start });
    c.clean(sim, `${hz} Hz`);
  }
  const spread = (values: number[]): number => (Math.max(...values) - Math.min(...values)) / Math.min(...values);
  const jumpSpread = spread(results.map((r) => r.landing - r.takeoff));
  const landingSpread = spread(results.map((r) => r.landing));
  const apexSpread = Math.max(...results.map((r) => r.apex)) - Math.min(...results.map((r) => r.apex));
  c.within(jumpSpread, 0, 0.03, 'spread of the jump length across tick rates');
  c.within(landingSpread, 0, 0.03, 'spread of the landing position across tick rates');
  c.within(apexSpread, 0, 0.02, 'spread of the apex height across tick rates (m)');
  c.note(
    results.map((r) => `${r.hz} Hz: jump ${num(r.landing - r.takeoff)} m, lands at ${num(r.landing)} m, apex ${num(r.apex)} m`).join('; ') +
      `; spread ${num(jumpSpread * 100, 2)} %`,
  );
});

// ---------------------------------------------------------------------------------------------
// 11. Slide and crouch
// ---------------------------------------------------------------------------------------------

/** A roof with something low across the path from `from` to `to`, its underside `clearance` up. */
function lowCeilingArena(frame: Frame, from: number, to: number, clearance: number): Solid[] {
  return [roof(frame, -10, -30, 10, 120), frame.solid(-10, clearance, from, 10, clearance + 1, to)];
}

test('11.1 slide: passes under a 3 m deep beam with 1.0 m clearance and comes out standing', (c) => {
  for (const frame of HEADINGS) {
    // Without sliding the beam stops the player.
    const upright = new Sim(lowCeilingArena(frame, 10, 13, 1.0), { r: 0, y: 0, f: 0 }, frame);
    upright.run(3, SPRINT);
    c.expect(upright.forward + HW <= 10 && upright.count('bonk') === 1, `${frame.label}: the beam did not stop an upright player`);

    // Holding slide until it has run its course.
    const held = new Sim(lowCeilingArena(frame, 10, 13, 1.0), { r: 0, y: 0, f: 0 }, frame);
    held.pinnedFlow = 0;
    held.runUntil(() => held.forward >= 7.5, 3, SPRINT);
    const slideFrom = held.forward;
    let slowestUnderBeam = Infinity;
    held.runUntil(() => {
      if (held.forward > 10 - HW && held.forward < 13 + HW) {
        slowestUnderBeam = Math.min(slowestUnderBeam, held.speed);
        c.expect(held.mode === 'slide' && held.state.hullHeight === T.HULL_HEIGHT_LOW, `${frame.label}: ${held.mode} under the beam`);
      }
      return held.mode !== 'slide';
    }, 4, { forward: 1, sprint: true, slide: true });
    c.expect(held.forward > 13 + HW, `${frame.label}: the slide ended under the beam at ${num(held.forward, 2)}`);
    // The key is still down, so the body stays low (28.2); it stands as soon as the key is let go.
    c.expect(held.mode === 'crouch' && held.state.hullHeight === T.HULL_HEIGHT_LOW, `${frame.label}: the slide ended in ${held.mode} with the key held, hull ${held.state.hullHeight}`);
    held.run(2 * DT, SPRINT);
    c.expect(held.mode === 'ground' && held.state.hullHeight === T.HULL_HEIGHT, `${frame.label}: came out in ${held.mode}, hull ${held.state.hullHeight}`);
    // Only the slide's own friction may slow it down: nothing under the beam drags on the hull.
    const boosted = T.SPRINT_SPEED + T.SLIDE_BOOST;
    const frictionOnly = Math.sqrt(boosted * boosted - 2 * T.SLIDE_FRICTION * (13 + HW - slideFrom));
    c.within(slowestUnderBeam, frictionOnly - 0.1, boosted, `${frame.label}: slowest speed under the beam`);
    c.expect(held.count('bonk') === 0 && held.count('slideStart') === 1 && held.count('slideEnd') === 1, `${frame.label}: unexpected events`);
    c.clean(held, frame.label);

    // Letting go of the key under the beam: stay low, crawl out, stand up.
    const released = new Sim(lowCeilingArena(frame, 10, 13, 1.0), { r: 0, y: 0, f: 0 }, frame);
    released.runUntil(() => released.forward >= 7.5, 3, SPRINT);
    released.runUntil(() => released.forward >= 11, 3, { forward: 1, sprint: true, slide: true });
    released.runUntil(() => released.forward >= 12.5, 3, SPRINT);
    c.expect(released.state.hullHeight === T.HULL_HEIGHT_LOW, `${frame.label}: stood up under the beam`);
    released.run(1.5, SPRINT);
    c.expect(released.mode === 'ground' && released.forward > 14, `${frame.label}: did not come out standing after releasing slide under the beam`);
    c.clean(released, frame.label);
  }
  c.note('beam blocks an upright sprint; a held slide passes at speed, stays low while the key is down and stands when it is let go; a released slide stays low until clear');
});

test('11.2 slide: under a 12 m low ceiling it ends crouched, crawls out and stands', (c) => {
  let slideEnd = 0;
  let crawlTime = 0;
  for (const frame of HEADINGS) {
    const sim = new Sim(lowCeilingArena(frame, 10, 22, 1.0), { r: 0, y: 0, f: 0 }, frame);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= 8, 3, SPRINT);
    c.expect(sim.runUntil(() => sim.mode !== 'slide', 4, { forward: 1, sprint: true, slide: true }), `${frame.label}: the slide never ended`);
    slideEnd = sim.forward;
    c.expect(sim.mode === 'crouch', `${frame.label}: slide ended in ${sim.mode} under the ceiling`);
    c.expect(slideEnd > 10 + HW && slideEnd < 22 - HW, `${frame.label}: slide ended at ${num(slideEnd, 2)}, not under the ceiling`);

    // A jump is refused here (no headroom) and must not disturb anything.
    sim.run(0.1, { forward: 1, jump: true });
    c.expect(sim.count('jump') === 0 && sim.state.grounded, `${frame.label}: jumped under the low ceiling`);
    // Standing still under the ceiling and setting off again works.
    sim.run(0.5, IDLE);
    c.expect(sim.mode === 'crouch' && sim.speed === 0, `${frame.label}: ${sim.mode} at ${sim.speed} m/s after stopping under the ceiling`);

    const crawlStart = sim.time;
    let previous = sim.forward;
    let stalled = 0;
    const out = sim.runUntil(() => {
      if (sim.forward <= previous) stalled++;
      previous = sim.forward;
      if (sim.forward < 22 - HW && sim.time - crawlStart > 0.5) {
        c.within(sim.speed, T.CROUCH_SPEED - 1e-6, T.CROUCH_SPEED + 1e-6, `${frame.label}: crawl speed`);
      }
      return sim.mode === 'ground';
    }, 6, SPRINT);
    crawlTime = sim.time - crawlStart;
    c.expect(out, `${frame.label}: never stood up again`);
    c.expect(stalled === 0, `${frame.label}: stalled for ${stalled} ticks while crawling`);
    c.within(sim.forward, 22 + HW, 22 + HW + 0.1, `${frame.label}: position where the player stood up`);
    c.expect(sim.state.hullHeight === T.HULL_HEIGHT, `${frame.label}: hull ${sim.state.hullHeight} after standing up`);
    c.clean(sim, frame.label);

    // Never letting go of slide: still crouched past the ceiling, standing as soon as it is released.
    const stubborn = new Sim(lowCeilingArena(frame, 10, 22, 1.0), { r: 0, y: 0, f: 0 }, frame);
    stubborn.runUntil(() => stubborn.forward >= 8, 3, SPRINT);
    stubborn.runUntil(() => stubborn.forward >= 23, 12, { forward: 1, sprint: true, slide: true });
    c.expect(stubborn.forward >= 23, `${frame.label}: stuck at ${num(stubborn.forward, 2)} holding slide under the ceiling`);
    stubborn.run(0.1, SPRINT);
    c.expect(stubborn.mode === 'ground', `${frame.label}: ${stubborn.mode} after releasing slide in the open`);
    c.clean(stubborn, frame.label);
  }
  c.note(`slide ends crouched ${num(slideEnd - 10, 1)} m in, crawls at ${T.CROUCH_SPEED} m/s and stands ${num(crawlTime, 1)} s later just past the ceiling`);
});

test('11.3 slide: entry boost respects its cap and cooldown', (c) => {
  /** Sprint to top speed with the given flow, then slide; returns the speed just before and at slide start. */
  const slideFrom = (flow: number): [number, number, Sim] => {
    const sim = sprinter();
    sim.pinnedFlow = flow;
    sim.run(2, SPRINT);
    const before = sim.speed;
    sim.step({ forward: 1, sprint: true, slide: true });
    return [before, sim.first('slideStart')?.speed ?? NaN, sim];
  };
  const [before, boosted, sim] = slideFrom(0);
  c.within(boosted - before, T.SLIDE_BOOST - 1e-6, T.SLIDE_BOOST + 1e-6, 'boost at sprint speed');
  c.expect(sim.mode === 'slide' && sim.state.hullHeight === T.HULL_HEIGHT_LOW && sim.state.eyeHeightTarget === T.EYE_HEIGHT_LOW, 'slide stance');

  // A second slide inside the cooldown gets nothing; one after it is boosted again.
  sim.run(0.4, { forward: 1, sprint: true, slide: true });
  sim.run(0.5, SPRINT);
  const secondBefore = sim.speed;
  sim.step({ forward: 1, sprint: true, slide: true });
  const second = sim.events('slideStart')[1]?.speed ?? NaN;
  c.within(second - secondBefore, -1e-6, 1e-6, `boost of a slide ${num(sim.time - 2 - DT, 2)} s after the first one`);
  sim.run(0.35, { forward: 1, sprint: true, slide: true });
  sim.run(T.SLIDE_BOOST_COOLDOWN, SPRINT);
  const thirdBefore = sim.speed;
  sim.step({ forward: 1, sprint: true, slide: true });
  const third = sim.events('slideStart')[2]?.speed ?? NaN;
  c.within(third - thirdBefore, T.SLIDE_BOOST - 1e-6, T.SLIDE_BOOST + 1e-6, 'boost after the cooldown');
  c.clean(sim);

  const [flowBefore, flowBoosted] = slideFrom(1);
  c.within(flowBoosted, T.SLIDE_BOOST_MAX_SPEED - 1e-6, T.SLIDE_BOOST_MAX_SPEED + 1e-6, `slide speed from ${num(flowBefore, 2)} m/s (capped)`);

  // Already faster than the cap: no boost at all, and no slowdown either.
  const fast = sprinter();
  fast.run(1, SPRINT);
  fast.setVelocity(0, 0, 11.5);
  fast.step({ forward: 1, sprint: true, slide: true });
  c.within(fast.first('slideStart')?.speed ?? NaN, 11.5 - 0.1, 11.5, 'slide speed when entering above the cap');

  // Too slow to slide: the key crouches instead, for as long as it is held.
  const slow = sprinter();
  slow.run(0.5, { forward: 0.6 });
  slow.run(0.5, { forward: 0.6, slide: true });
  c.expect(slow.mode === 'crouch' && slow.count('slideStart') === 0, `slide pressed at ${num(slow.speed)} m/s gives ${slow.mode}`);
  slow.run(0.1, { forward: 0.6 });
  c.expect(slow.mode === 'ground', `still ${slow.mode} after releasing the key`);
  c.note(`${num(before, 2)} -> ${num(boosted, 2)} m/s; no boost ${num(T.SLIDE_BOOST_COOLDOWN, 1)} s cooldown; ${num(flowBefore, 2)} -> ${num(flowBoosted, 2)} m/s (cap); none above the cap`);
});

test('11.4 slide: distance, and a jump out of a slide keeps the speed', (c) => {
  // Slide from sprint speed on open ground, key held.
  const slide = sprinter();
  slide.run(2, SPRINT);
  const from = slide.forward;
  const start = slide.time;
  slide.runUntil(() => slide.mode !== 'slide', 4, { forward: 1, sprint: true, slide: true });
  const distance = slide.forward - from;
  const duration = slide.time - start;
  c.within(distance, 5, 11, 'slide distance from sprint speed');
  c.within(duration, T.SLIDE_MIN_TIME, T.SLIDE_MAX_TIME + DT, 'slide duration');
  // The key is still down, so the body stays low; it stands when the key is let go (28.2).
  c.expect(slide.mode === 'crouch', `slide in the open, key held, ended in ${slide.mode}`);
  slide.run(2 * DT, SPRINT);
  c.expect(slide.mode === 'ground', `${slide.mode} after letting go of slide in the open`);
  c.clean(slide);
  measured('slide from sprint speed', `${num(distance, 2)} m in ${num(duration, 2)} s`);

  // A tapped slide lasts at least SLIDE_MIN_TIME.
  const tap = sprinter();
  tap.run(2, SPRINT);
  tap.step({ forward: 1, sprint: true, slide: true });
  const tapStart = tap.time;
  tap.runUntil(() => tap.mode !== 'slide', 4, SPRINT);
  c.within(tap.time - tapStart, T.SLIDE_MIN_TIME - 1e-9, T.SLIDE_MIN_TIME + 1e-9, 'duration of a tapped slide');

  const sim = sprinter();
  sim.run(2, SPRINT);
  sim.run(0.2, { forward: 1, sprint: true, slide: true });
  const before = sim.speed;
  sim.step({ forward: 1, sprint: true, jump: true });
  const jump = sim.first('jump');
  c.expect(jump !== undefined && jump.fromSlide, 'no jump flagged fromSlide');
  c.expect(sim.count('slideEnd') === 1, `${sim.count('slideEnd')} slideEnd events`);
  c.within(sim.speed, before - 0.05, before + 1e-9, 'speed right after jumping out of the slide');
  const inAir = sim.speed;
  c.expect(sim.state.hullHeight === T.HULL_HEIGHT, 'still low after jumping out of a slide in the open');
  sim.runUntil(() => sim.state.grounded, 2, { forward: 1, sprint: true, jump: true });
  c.within(sim.speed, inAir - 1e-6, inAir + 1e-6, 'speed on landing (no air drag, soft landing)');
  c.clean(sim);
  c.note(`slides ${num(distance, 2)} m in ${num(duration, 2)} s; slide-jump ${num(before, 2)} -> ${num(inAir, 2)} m/s, ${num(sim.speed, 2)} m/s on landing`);
});

test('11.5 slide: chained slide-jumps never build speed without bound', (c) => {
  const limit = T.SLIDE_BOOST_MAX_SPEED + T.FLOW_BONUS_SPEED;
  let fastest = 0;
  const notes: string[] = [];
  // Different rhythms: how long to stay in the slide before each jump, slide held or re-pressed.
  for (const groundTicks of [1, 3, 8, 20, 45]) {
    for (const holdSlide of [true, false]) {
      const sim = new Sim([roof(NORTH, -10, -30, 10, 2000)], { r: 0, y: 0, f: 0 });
      let onGround = 0;
      let recovering = true;
      for (let i = 0; i < 90 / DT; i++) {
        onGround = sim.state.grounded ? onGround + 1 : 0;
        // A chain that has run out of speed is abandoned for a plain sprint until it can restart.
        if (sim.state.grounded && sim.speed < T.SLIDE_MIN_ENTRY_SPEED + 0.5) recovering = true;
        else if (recovering && sim.speed >= T.SPRINT_SPEED - 0.1) recovering = false;
        // Re-pressing: release the key for a tick on the ground so the next press is a fresh edge.
        const slide = !recovering && (holdSlide || !(sim.state.grounded && onGround === 1));
        sim.step({ forward: 1, sprint: true, slide, jump: !recovering && onGround >= groundTicks });
      }
      fastest = Math.max(fastest, sim.topSpeed);
      c.expect(sim.count('jump') > 40 && sim.count('slideStart') > 40, `rhythm ${groundTicks}: only ${sim.count('jump')} jumps and ${sim.count('slideStart')} slides`);
      c.expect(sim.topSpeed <= limit, `rhythm ${groundTicks}${holdSlide ? ' held' : ''}: reached ${num(sim.topSpeed)} m/s, limit ${num(limit, 1)}`);
      c.clean(sim);
      if (holdSlide) notes.push(`${groundTicks} ticks: ${num(sim.topSpeed, 2)} m/s, ${num(sim.forward / 90, 2)} m/s average`);
    }
  }
  c.note(`top speed ${num(fastest, 2)} m/s over 90 s chains (limit ${num(limit, 1)}); by time on the ground per hop: ${notes.join('; ')}`);
});

// ---------------------------------------------------------------------------------------------
// 12. Wall run
// ---------------------------------------------------------------------------------------------

interface WallRunTrace {
  sim: Sim;
  started: boolean;
  /** Seconds spent in wall-run mode: from the wallRunStart event to the wallRunEnd event. */
  duration: number;
  /** Feet height at the end of the run minus at its start, and the highest point in between. */
  heightChange: number;
  peakRise: number;
  /** Distance travelled along the wall during the run. */
  distance: number;
  reason: string;
}

/**
 * Sprints along a wall on the right of the course line (its face at right = 1), jumps at
 * `jumpAt`, and follows the wall run that results until the player is back on the ground or has
 * fallen away. `gapToWall` is the distance between hull side and wall during the run-up.
 */
function runAlongWall(
  solids: Solid[],
  frame: Frame,
  options: { jumpAt?: number; gapToWall?: number; keys?: Keys; airKeys?: Keys; lookRight?: number; startForward?: number; flow?: number } = {},
): WallRunTrace {
  const keys = options.keys ?? SPRINT;
  const airKeys = options.airKeys ?? keys;
  const sim = new Sim(solids, { r: 1 - HW - (options.gapToWall ?? 0.15), y: 0, f: options.startForward ?? -12 }, frame);
  sim.pinnedFlow = options.flow ?? 0;
  if (options.lookRight) sim.look(options.lookRight);
  const jumpAt = options.jumpAt ?? -0.4;
  sim.runUntil(() => sim.forward >= jumpAt, 6, keys);
  let startY = NaN;
  let startForward = NaN;
  let endY = NaN;
  let endForward = NaN;
  let peak = -Infinity;
  let jumpTicks = Math.round(0.25 / sim.dt);
  for (let i = 0; i < 8 / sim.dt; i++) {
    const wasRunning = sim.mode === 'wallrun';
    sim.step(jumpTicks-- > 0 ? { ...airKeys, jump: true } : airKeys);
    if (sim.mode === 'wallrun') {
      if (Number.isNaN(startY)) {
        startY = sim.state.prevPos.y;
        startForward = sim.forward;
      }
      peak = Math.max(peak, sim.y);
      endY = sim.y;
      endForward = sim.forward;
    } else if (wasRunning) {
      endY = sim.y;
      endForward = sim.forward;
    }
    if (sim.state.grounded || sim.y < -30) break;
  }
  const start = sim.timeOf('wallRunStart');
  const end = sim.timeOf('wallRunEnd');
  return {
    sim,
    started: sim.count('wallRunStart') > 0,
    duration: end - start,
    heightChange: endY - startY,
    peakRise: peak - startY,
    distance: endForward - startForward,
    reason: sim.first('wallRunEnd')?.reason ?? 'none',
  };
}

/** Two roofs 10 m apart with a wall along the right side of the gap. */
function wallGapArena(frame: Frame, wallFlags: SolidFlags = {}): Solid[] {
  return [
    roof(frame, -8, -40, 8, 0),
    roof(frame, -8, 10, 8, 50),
    frame.solid(1, -6, -6, 1.6, 5, 14, wallFlags),
  ];
}

/** A roof that ends at forward 0 and a long wall on the right continuing over the void. */
function wallOverVoidArena(frame: Frame, wallFlags: SolidFlags = {}): Solid[] {
  return [
    roof(frame, -30, -60, 8, 0),
    roof(frame, -60, -60, 60, 200, -40),
    frame.solid(1, -38, -30, 1.6, 12, 120, wallFlags),
  ];
}

test('12.1 wall run: crosses a 10 m gap, wall on either side, in both world axes', (c) => {
  const notes: string[] = [];
  for (const frame of HEADINGS_AND_MIRRORS) {
    const trace = runAlongWall(wallGapArena(frame), frame);
    const { sim } = trace;
    const label = frame.label;
    if (!c.expect(trace.started, `${label}: no wall run started`)) continue;
    // In course coordinates the wall is on the right; a mirrored frame puts it on the left.
    const side = frame.flip;
    c.expect(sim.first('wallRunStart')?.side === side, `${label}: wallRunStart side ${sim.first('wallRunStart')?.side}, expected ${side}`);
    c.expect(sim.state.grounded && sim.y === 0 && sim.forward >= 10 - HW, `${label}: ended at forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}, ${sim.mode}`);
    c.expect(trace.reason === 'landed' || trace.reason === 'wallEnd', `${label}: wall run ended by ${trace.reason}`);
    c.expect(sim.events('footstep').filter((step) => step.onWall).length >= 4, `${label}: too few wall footsteps`);
    c.expect(sim.count('bonk') === 0, `${label}: bonked`);
    c.clean(sim, label);
    if (frame.flip === 1 && frame === NORTH) notes.push(`${num(trace.distance, 1)} m along the wall in ${num(trace.duration, 2)} s`);
  }

  // The state the camera and the body read during the run.
  for (const frame of HEADINGS_AND_MIRRORS) {
    const sim = new Sim(wallGapArena(frame), { r: 1 - HW - 0.3, y: 0, f: -12 }, frame);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
    sim.run(0.5, SPRINT_JUMP);
    const s = sim.state;
    c.expect(s.mode === 'wallrun' && s.wallSide === frame.flip, `${frame.label}: mode ${s.mode}, wallSide ${s.wallSide}`);
    // The normal points away from the wall: toward course-left.
    c.expect(
      Math.abs(s.wallNormalX - frame.worldX(-1, 0)) < 1e-12 && Math.abs(s.wallNormalZ - frame.worldZ(-1, 0)) < 1e-12,
      `${frame.label}: wall normal (${s.wallNormalX}, ${s.wallNormalZ})`,
    );
    c.within(1 - (sim.right + HW), 1e-5, MAX_WALL_GAP, `${frame.label}: gap between hull and wall during the run`);
    c.expect(Math.abs(sim.velRight) < 1e-9, `${frame.label}: velocity into the wall ${sim.velRight}`);
    c.within(sim.velForward, T.WALLRUN_MIN_KEEP_SPEED, T.WALLRUN_SPEED + 1e-6, `${frame.label}: speed along the wall`);
    c.clean(sim, frame.label);
  }
  c.note(`lands on the far roof in all 8 frames (${notes.join('')}); wallSide, normal and contact correct`);
});

test('12.2 wall run: duration and height change', (c) => {
  const notes: string[] = [];
  // Entering right after take-off (rising fast) and late in a jump (already falling).
  const entries: Array<[string, { jumpAt?: number; gapToWall?: number; lookRight?: number }]> = [
    ['rising entry', { jumpAt: -0.4, gapToWall: 0.15 }],
    ['falling entry', { jumpAt: -3, gapToWall: 3.05, lookRight: 11 }],
  ];
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[5]!]) {
    for (const [name, entry] of entries) {
      const trace = runAlongWall(wallOverVoidArena(frame), frame, entry);
      const label = `${frame.label}, ${name}`;
      if (!c.expect(trace.started, `${label}: no wall run`)) continue;
      c.expect(trace.reason === 'timeout', `${label}: ended by ${trace.reason}`);
      c.within(trace.duration, T.WALLRUN_MAX_TIME - DT - 1e-9, T.WALLRUN_MAX_TIME + 1e-9, `${label}: duration`);
      c.within(trace.heightChange, -1.2, 0.6, `${label}: net height change`);
      c.within(trace.peakRise, 0, 1.2, `${label}: highest point above the start`);
      c.within(trace.distance, 10.5, 16, `${label}: distance along the wall`);
      c.clean(trace.sim, label);
      if (frame === NORTH) {
        notes.push(`${name}: ${num(trace.distance, 1)} m in ${num(trace.duration, 2)} s, height ${num(trace.heightChange, 2)} m (peak +${num(trace.peakRise, 2)})`);
        measured(`wall run, ${name}`, `${num(trace.distance, 1)} m in ${num(trace.duration, 2)} s, net height ${num(trace.heightChange, 2)} m, peak +${num(trace.peakRise, 2)} m`);
      }
    }
  }
  // The timeout pushes the player off the wall a little.
  const timeout = runAlongWall(wallOverVoidArena(NORTH), NORTH);
  const endTick = timeout.sim.tickOf('wallRunEnd');
  c.expect(endTick > 0, 'no wallRunEnd');
  const after = new Sim(wallOverVoidArena(NORTH), { r: 1 - HW - 0.15, y: 0, f: -12 });
  after.pinnedFlow = 0;
  after.runUntil(() => after.forward >= -0.4, 6, SPRINT);
  let jumpTicks = Math.round(0.25 / DT);
  while (after.ticks < endTick) after.step(jumpTicks-- > 0 ? SPRINT_JUMP : SPRINT);
  c.within(after.velRight, -T.WALLRUN_TIMEOUT_PUSH - 0.05, -T.WALLRUN_TIMEOUT_PUSH + 0.25, 'sideways speed away from the wall after the timeout');
  c.note(notes.join('; '));
});

test('12.3 wall run: refused when too slow, on a non-wallRun solid, too steep, too far, or without forward', (c) => {
  const frame = NORTH;
  const control = runAlongWall(wallOverVoidArena(frame), frame);
  c.expect(control.started, 'control: the wall run that the refusals are compared with did not start');

  // Too slow: a gentle push on the stick stays under WALLRUN_MIN_SPEED.
  const slow = runAlongWall(wallOverVoidArena(frame), frame, { keys: { forward: 0.85 } });
  c.expect(slow.sim.topSpeed < T.WALLRUN_MIN_SPEED, `slow approach reached ${num(slow.sim.topSpeed)} m/s`);
  c.expect(!slow.started, `attached at ${num(slow.sim.topSpeed)} m/s, below WALLRUN_MIN_SPEED`);
  // Just fast enough: run speed.
  const running = runAlongWall(wallOverVoidArena(frame), frame, { keys: RUN });
  c.expect(running.started, `did not attach at run speed (${num(running.sim.topSpeed)} m/s)`);

  const notRunnable = runAlongWall(wallOverVoidArena(frame, { wallRun: false }), frame);
  c.expect(!notRunnable.started, 'attached to a solid that is not flagged wallRun');

  const tooFar = runAlongWall(wallOverVoidArena(frame), frame, { gapToWall: T.WALLRUN_DETECT_DIST + 0.1 });
  c.expect(!tooFar.started, 'attached to a wall beyond the detection distance');
  const near = runAlongWall(wallOverVoidArena(frame), frame, { gapToWall: T.WALLRUN_DETECT_DIST - 0.05 });
  c.expect(near.started, 'did not attach to a wall just inside the detection distance');

  const coasting = runAlongWall(wallOverVoidArena(frame), frame, { airKeys: IDLE });
  c.expect(!coasting.started, 'attached without forward held');

  // Entry angle: run at the wall at an angle and jump shortly before touching it.
  const angles: string[] = [];
  for (const degrees of [15, 30, 45, 50, 60, 75]) {
    for (const mirrored of [false, true]) {
      const angled = new Frame(0, mirrored);
      const solids = [roof(angled, -60, -60, 8, 200), angled.solid(1, 0, -60, 1.6, 12, 200)];
      const radians = degrees * DEG2RAD;
      const sim = new Sim(solids, { r: 1 - HW - 12 * Math.sin(radians), y: 0, f: -12 * Math.cos(radians) }, angled);
      sim.pinnedFlow = 0;
      sim.look(degrees);
      // Jump 0.12 s before the hull side reaches the wall.
      const lead = T.SPRINT_SPEED * Math.sin(radians) * 0.12;
      sim.runUntil(() => sim.right + HW >= 1 - lead, 6, SPRINT);
      sim.run(1.2, SPRINT_JUMP);
      const attached = sim.count('wallRunStart') > 0;
      if (degrees <= 50) c.expect(attached, `${angled.label}: did not attach at ${degrees} degrees to the wall`);
      else c.expect(!attached, `${angled.label}: attached at ${degrees} degrees to the wall (limit ${T.WALLRUN_MAX_ENTRY_ANGLE_DEG})`);
      c.clean(sim, `${degrees} degrees`);
      if (!mirrored) angles.push(`${degrees}: ${attached ? 'yes' : 'no'}`);
    }
  }

  // Falling too fast: the wall only begins far below the roof the player runs off.
  const deep = [roof(frame, -30, -60, 8, 0), frame.solid(1, -60, 0.5, 1.6, -12, 120)];
  const falling = runAlongWall(deep, frame, { jumpAt: 5 });
  c.expect(!falling.started, 'attached while falling faster than WALLRUN_MAX_FALL_SPEED');

  // Ducked: sliding off the roof under a deck keeps the hull low until there is headroom. The
  // wall is read at the heights of a standing body, so the run starts once the body is upright.
  const ducked = new Sim([...wallOverVoidArena(frame), frame.solid(-2, 1.0, -3, 1, 1.6, 4)], { r: 1 - HW - 0.15, y: 0, f: -14 }, frame);
  ducked.pinnedFlow = 0;
  ducked.runUntil(() => ducked.forward >= -4.5, 4, SPRINT);
  let duckedAirTicks = 0;
  for (let i = 0; i < 1.5 / DT && ducked.count('wallRunStart') === 0; i++) {
    ducked.step({ forward: 1, sprint: true, slide: true });
    if (ducked.mode === 'air' && ducked.state.hullHeight < T.HULL_HEIGHT) duckedAirTicks++;
  }
  c.expect(duckedAirTicks >= 10, `setup: only ${duckedAirTicks} airborne ticks with the low hull`);
  c.expect(ducked.mode === 'wallrun' && ducked.state.hullHeight === T.HULL_HEIGHT, `after sliding off under a deck: ${ducked.mode} with hull ${ducked.state.hullHeight}`);
  c.clean(ducked, 'ducked');
  c.note(`attaches at run speed and at 15-50 degrees; refused below ${T.WALLRUN_MIN_SPEED} m/s, on a plain solid, beyond ${T.WALLRUN_DETECT_DIST} m, without forward, when plummeting, while ducked (${duckedAirTicks} ticks); by entry angle: ${angles.join(', ')}`);
});

// ---------------------------------------------------------------------------------------------
// 13. Wall jump
// ---------------------------------------------------------------------------------------------

/** A long roof with a tall wall along the right of the course line (face at right = 1). */
function wallOverRoofArena(frame: Frame): Solid[] {
  return [roof(frame, -60, -60, 8, 300), frame.solid(1, 0, -60, 1.6, 30, 300)];
}

/** Starts a wall run on the right-hand wall and returns once it has lasted `seconds`. */
function startWallRun(solids: Solid[], frame: Frame, seconds: number): Sim {
  const sim = new Sim(solids, { r: 1 - HW - 0.15, y: 0, f: -12 }, frame);
  sim.pinnedFlow = 0;
  sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
  sim.runUntil(() => sim.mode === 'wallrun', 1, SPRINT_JUMP);
  sim.run(seconds, SPRINT);
  return sim;
}

test('13.1 wall jump: pushes away from the wall, steered by the view', (c) => {
  const notes: string[] = [];
  for (const frame of HEADINGS_AND_MIRRORS) {
    // Looking along the wall, 60 degrees away from it, toward it, and back over the shoulder.
    for (const lookLeft of [0, 60, -40, 170]) {
      const sim = startWallRun(wallOverVoidArena(frame), frame, 0.3);
      const label = `${frame.label}, looking ${lookLeft} deg away from the wall`;
      if (!c.expect(sim.mode === 'wallrun', `${label}: not wall running`)) continue;
      const along = sim.velForward;
      sim.look(-lookLeft);
      const eventsBefore = sim.log.length;
      sim.step({ jump: true });
      const fresh = sim.log.slice(eventsBefore).map((entry) => entry.event);
      c.expect(fresh.some((e) => e.type === 'wallRunEnd' && e.reason === 'jump'), `${label}: no wallRunEnd(jump)`);
      c.expect(fresh.some((e) => e.type === 'wallJump' && e.side === frame.flip), `${label}: no wallJump event with side ${frame.flip}`);
      c.expect(sim.mode === 'air' && sim.state.wallSide === 0, `${label}: mode ${sim.mode}`);

      const expectedSpeed = Math.hypot(Math.max(along, T.WALLRUN_MIN_KEEP_SPEED), T.WALLJUMP_PUSH);
      const defaultAngle = Math.atan2(T.WALLJUMP_PUSH, Math.max(along, T.WALLRUN_MIN_KEEP_SPEED)) / DEG2RAD;
      const expectedAngle = Math.min(Math.max(lookLeft, defaultAngle), 180 - defaultAngle);
      const angle = Math.atan2(-sim.velRight, sim.velForward) / DEG2RAD;
      c.within(sim.speed, expectedSpeed - 1e-6, expectedSpeed + 1e-6, `${label}: horizontal speed after the jump`);
      c.within(angle, expectedAngle - 0.01, expectedAngle + 0.01, `${label}: jump direction (degrees away from the wall)`);
      c.expect(-sim.velRight >= T.WALLJUMP_PUSH - 1e-6, `${label}: only ${num(-sim.velRight)} m/s away from the wall`);
      c.within(sim.state.vel.y, T.WALLJUMP_UP - 0.4, T.WALLJUMP_UP, `${label}: vertical speed`);
      const gapBefore = 1 - (sim.right + HW);
      sim.run(0.2, IDLE);
      c.expect(1 - (sim.right + HW) > gapBefore + 0.5, `${label}: did not move away from the wall`);
      c.clean(sim, label);
      if (frame === NORTH) notes.push(`look ${lookLeft} -> ${num(angle, 0)} deg`);
    }
  }
  c.note(`direction relative to the wall: ${notes.join(', ')}; speed kept, ${T.WALLJUMP_PUSH} m/s or more away from the wall`);
});

test('13.2 wall jump: the same wall cannot be used again before landing', (c) => {
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[6]!]) {
    // (a) Let go of forward, then hold it again: everything but the wall memory allows a new run.
    const released = startWallRun(wallOverVoidArena(frame), frame, 0.3);
    released.run(T.WALLRUN_RELEASE_TIME + 0.05, IDLE);
    c.expect(released.first('wallRunEnd')?.reason === 'released', `${frame.label}: run ended by ${released.first('wallRunEnd')?.reason}`);
    const gap = 1 - (released.right + HW);
    c.within(gap, 0, T.WALLRUN_DETECT_DIST, `${frame.label}: distance to the wall after letting go`);
    released.runUntil(() => released.state.vel.y < -T.WALLRUN_MAX_FALL_SPEED, 2, SPRINT);
    c.expect(released.count('wallRunStart') === 1, `${frame.label}: re-attached to the same wall after letting go`);
    c.clean(released, frame.label);

    // (b) Wall jump with the push taken away: still next to the wall, moving along it.
    const jumped = startWallRun(wallOverVoidArena(frame), frame, 0.3);
    jumped.step({ forward: 1, sprint: true, jump: true });
    c.expect(jumped.count('wallJump') === 1, `${frame.label}: no wall jump`);
    jumped.setVelocity(0, jumped.state.vel.y, jumped.velForward);
    jumped.runUntil(() => jumped.state.vel.y < -T.WALLRUN_MAX_FALL_SPEED, 2, SPRINT);
    c.expect(jumped.count('wallRunStart') === 1, `${frame.label}: re-attached to the wall just jumped from`);
    c.clean(jumped, frame.label);

    // (c) After touching the ground the wall is available again.
    const again = startWallRun(wallOverRoofArena(frame), frame, 0.2);
    again.step({ forward: 1, sprint: true, jump: true });
    again.look(8);
    c.expect(again.runUntil(() => again.state.grounded, 4, SPRINT), `${frame.label}: never landed after the wall jump`);
    c.expect(again.count('wallRunStart') === 1, `${frame.label}: a second wall run started before landing`);
    again.look(0);
    again.runUntil(() => 1 - (again.right + HW) < 0.3 && again.speed > T.SPRINT_SPEED - 0.5, 4, { forward: 1, sprint: true, strafe: 0.4 });
    again.run(0.6, SPRINT_JUMP);
    c.expect(again.count('wallRunStart') === 2, `${frame.label}: the wall could not be used again after landing`);
    c.clean(again, frame.label);
  }
  c.note('no re-attach after letting go or after a wall jump (even with the push removed); available again after landing');
});

/** A jump key that can be pressed afresh while it is still down: it lets go for one tick first. */
class JumpKey {
  private down = false;
  private holdTicks = 0;
  private queued = 0;

  /** Asks for a fresh press that is then held for `ticks` ticks. */
  press(ticks: number): void {
    this.queued = ticks;
  }

  /** The state of the key for the coming tick. */
  sample(): boolean {
    if (this.queued > 0) {
      if (this.down) {
        this.down = false;
        return false;
      }
      this.holdTicks = this.queued;
      this.queued = 0;
    }
    this.down = this.holdTicks > 0;
    if (this.down) this.holdTicks--;
    return this.down;
  }
}

/** A corridor: a floor between two tall walls whose faces are 3 m apart. */
function corridorArena(frame: Frame): Solid[] {
  return [roof(frame, -1.5, -60, 1.5, 900), frame.solid(1.5, -5, -20, 2.1, 80, 900), frame.solid(-1.5, -5, -20, -2.1, 80, 900)];
}

test('13.3 wall jump: a chain between two facing walls 3 m apart is capped', (c) => {
  let highest = 0;
  let longestChain = 0;
  let bestStrategy = '';
  // How long to stay on each wall before jumping, and how far to look toward the other wall.
  for (const hold of [0.02, 0.15, 0.4, 0.7]) {
    for (const lookAcross of [0, 35, 50]) {
      const frame = hold === 0.15 ? HEADINGS_AND_MIRRORS[5]! : NORTH;
      const sim = new Sim(corridorArena(frame), { r: 1.5 - HW - 0.15, y: 0, f: -12 }, frame);
      const key = new JumpKey();
      let chain = 0;
      let peak = 0;
      let landings = 0;
      let wallTime = 0;
      let kicked = false;
      for (let i = 0; i < 40 / DT; i++) {
        const s = sim.state;
        const wasGrounded = s.grounded;
        const wasRunning = s.mode === 'wallrun';
        wallTime = wasRunning ? wallTime + DT : 0;
        if (!wasRunning) kicked = false;
        if (wasGrounded) {
          // Back to the right-hand wall, then jump along it.
          sim.look(0);
          if (sim.speed > T.SPRINT_SPEED - 0.3 && sim.right > 1.5 - HW - 0.3) key.press(Math.round(0.3 / DT));
        } else if (wasRunning) {
          sim.look(s.wallSide * frame.flip > 0 ? -lookAcross : lookAcross);
          // One kick per run, after `hold` on the wall. On the first wall of a chain the kick also
          // waits until the double-tap guard that follows a jump off the floor is over (28.3).
          if (!kicked && wallTime >= hold && s.airTime >= T.WALLJUMP_DOUBLE_TAP_GUARD - 1e-9) {
            key.press(Math.round(0.3 / DT));
            kicked = true;
          }
        }
        const strafe = wasGrounded && sim.right < 1.5 - HW - 0.2 ? 0.5 : 0;
        const startsBefore = sim.count('wallRunStart');
        sim.step({ forward: 1, sprint: true, strafe, jump: key.sample() });
        if (sim.count('wallRunStart') > startsBefore) chain++;
        longestChain = Math.max(longestChain, chain);
        peak = Math.max(peak, sim.y);
        if (s.grounded) {
          if (!wasGrounded) landings++;
          chain = 0;
        }
      }
      if (peak > highest) {
        highest = peak;
        bestStrategy = `jumping after ${hold} s on each wall, looking ${lookAcross} deg across`;
      }
      const label = `hold ${hold} s, look ${lookAcross} deg`;
      c.expect(landings >= 3, `${label}: only ${landings} landings in 40 s (peak ${num(peak, 1)} m)`);
      c.expect(sim.count('wallRunStart') >= 6 && sim.count('wallJump') >= 4, `${label}: only ${sim.count('wallRunStart')} wall runs, ${sim.count('wallJump')} wall jumps`);
      c.clean(sim, label);
    }
  }
  c.expect(longestChain === T.WALLRUN_CHAIN_MAX, `longest chain ${longestChain} runs, the cap is ${T.WALLRUN_CHAIN_MAX}`);
  c.within(highest, 1.5, 7, 'highest point reached above the floor');
  c.note(`never more than ${longestChain} runs without touching the ground; highest point ${num(highest, 2)} m (${bestStrategy})`);
  measured('wall-jump chain between facing walls', `${longestChain} runs at most, highest point ${num(highest, 2)} m above the floor`);
});

test('13.4 wall jump: wall coyote time, and each run of a chain is shorter', (c) => {
  /** Rides every wall run to its timeout, then jumps `delay` seconds later. */
  const ride = (delay: number): { sim: Sim; durations: number[] } => {
    const frame = NORTH;
    // No floor: the chain is followed until the player has dropped out of the corridor.
    const solids = corridorArena(frame).slice(1);
    solids.push(roof(frame, -1.5, -60, 1.5, 0));
    const sim = new Sim(solids, { r: 1.5 - HW - 0.15, y: 0, f: -12 }, frame);
    sim.pinnedFlow = 0;
    const key = new JumpKey();
    const durations: number[] = [];
    let runStart = 0;
    let sinceTimeout = Infinity;
    sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
    key.press(Math.round(0.25 / DT));
    for (let i = 0; i < 8 / DT && sim.y > -25; i++) {
      const eventsBefore = sim.log.length;
      if (sinceTimeout >= delay && sinceTimeout < delay + DT) key.press(Math.round(0.3 / DT));
      sim.step({ forward: 1, sprint: true, jump: key.sample() });
      sinceTimeout += DT;
      for (const entry of sim.log.slice(eventsBefore)) {
        if (entry.event.type === 'wallRunStart') runStart = sim.time;
        if (entry.event.type === 'wallRunEnd') {
          durations.push(sim.time - runStart);
          if (entry.event.reason === 'timeout') sinceTimeout = 0;
        }
      }
    }
    return { sim, durations };
  };

  const prompt = ride(DT);
  c.expect(prompt.durations.length === T.WALLRUN_CHAIN_MAX, `${prompt.durations.length} wall runs in the chain, expected ${T.WALLRUN_CHAIN_MAX}`);
  for (let k = 0; k < prompt.durations.length; k++) {
    const expected = T.WALLRUN_MAX_TIME * Math.pow(T.WALLRUN_CHAIN_TIME_FACTOR, k);
    c.within(prompt.durations[k]!, expected - DT - 1e-9, expected + 1e-9, `duration of run ${k + 1} of the chain`);
  }
  c.expect(prompt.sim.count('wallJump') === T.WALLRUN_CHAIN_MAX, `${prompt.sim.count('wallJump')} wall jumps from ${T.WALLRUN_CHAIN_MAX} presses just after a timeout`);
  c.clean(prompt.sim);

  const inTime = ride(T.WALL_COYOTE_TIME - 2 * DT);
  c.expect(inTime.sim.count('wallJump') >= 1, `no wall jump ${num(T.WALL_COYOTE_TIME - 2 * DT)} s after the timeout`);
  const late = ride(T.WALL_COYOTE_TIME + 3 * DT);
  c.expect(late.sim.count('wallJump') === 0 && late.sim.count('jump') === 1, `a jump ${num(T.WALL_COYOTE_TIME + 3 * DT)} s after the timeout still worked`);
  c.note(`run durations ${prompt.durations.map((d) => num(d, 2)).join(' / ')} s; a jump just after a timeout is a wall jump, ${num(T.WALL_COYOTE_TIME + 3 * DT)} s after it is too late`);
});

// ---------------------------------------------------------------------------------------------
// 14. Vault (E)
// ---------------------------------------------------------------------------------------------

interface MoveSnapshot {
  forward: number;
  right: number;
  y: number;
  speed: number;
  velForward: number;
  velRight: number;
  mode: MoveMode;
  time: number;
}

interface ScriptedTrace {
  sim: Sim;
  /** Horizontal speed on the tick before the scripted move began (or before E, if none began). */
  entrySpeed: number;
  /** Where the player was when the move began, and on the tick it handed back to normal movement. */
  entry: MoveSnapshot | null;
  exit: MoveSnapshot | null;
  /** moveProgress only ever went up, from above 0 to 1. */
  progressOk: boolean;
  /** interactHint on the tick before E was pressed. */
  hint: string;
}

function snapshot(sim: Sim): MoveSnapshot {
  return {
    forward: sim.forward,
    right: sim.right,
    y: sim.y,
    speed: sim.speed,
    velForward: sim.velForward,
    velRight: sim.velRight,
    mode: sim.mode,
    time: sim.time,
  };
}

/**
 * Steps with `keys` until a vault or mantle has started and finished (or `seconds` have passed),
 * recording the hand-over points, then keeps going for `settle` seconds.
 */
function followScriptedMove(sim: Sim, keys: Keys | (() => Keys), seconds: number, settle = 0.6): ScriptedTrace {
  const trace: ScriptedTrace = { sim, entrySpeed: sim.speed, entry: null, exit: null, progressOk: true, hint: sim.state.interactHint };
  let lastProgress = 0;
  let settleTicks = -1;
  for (let i = 0; i < seconds / sim.dt; i++) {
    const before = snapshot(sim);
    const wasScripted = sim.mode === 'vault' || sim.mode === 'mantle';
    sim.step(typeof keys === 'function' ? keys() : keys);
    const scripted = sim.mode === 'vault' || sim.mode === 'mantle';
    if (scripted) {
      if (!trace.entry) {
        trace.entry = before;
        trace.entrySpeed = before.speed;
      }
      const progress = sim.state.moveProgress;
      if (!(progress > lastProgress && progress <= 1)) trace.progressOk = false;
      lastProgress = progress;
    }
    if (wasScripted && !scripted && !trace.exit) {
      trace.exit = snapshot(sim);
      if (sim.state.moveProgress !== 1) trace.progressOk = false;
      settleTicks = Math.round(settle / sim.dt);
    }
    if (settleTicks >= 0 && settleTicks-- === 0) break;
  }
  return trace;
}

interface ApproachOptions {
  keys?: Keys;
  /** Angle of the approach, degrees to the right of straight at the obstacle. */
  lookRight?: number;
  /** Where along the obstacle (course right) the player arrives. */
  arriveRight?: number;
  flow?: number | null;
  startForward?: number;
  /** Seconds to keep running after the scripted move has finished. */
  settle?: number;
}

/**
 * Runs at an obstacle whose near face is at `face` and taps E when the hull front is `distance`
 * short of it, then follows whatever happens.
 */
function interactAt(solids: Solid[], frame: Frame, face: number, distance: number, options: ApproachOptions = {}): ScriptedTrace {
  const keys = options.keys ?? SPRINT;
  const angle = (options.lookRight ?? 0) * DEG2RAD;
  const startForward = options.startForward ?? 0;
  const startRight = (options.arriveRight ?? 0) - (face - HW - startForward) * Math.tan(angle);
  const sim = new Sim(solids, { r: startRight, y: 0, f: startForward }, frame);
  sim.pinnedFlow = options.flow === undefined ? 0 : options.flow;
  sim.look(options.lookRight ?? 0);
  sim.runUntil(() => face - (sim.forward + HW) <= distance, 8, keys);
  let pressed = false;
  return followScriptedMove(
    sim,
    () => {
      if (pressed) return keys;
      pressed = true;
      return { ...keys, interact: true };
    },
    3,
    options.settle,
  );
}

/** A flat roof with a box across the path: near face at forward 10, given height and depth. */
function obstacleArena(frame: Frame, height: number, depth: number, flags: SolidFlags = {}, halfLength = 3): Solid[] {
  return [roof(frame, -40, -30, 40, 120), frame.solid(-halfLength, 0, 10, halfLength, height, 10 + depth, flags)];
}

test('14.1 vault: a 1.0 m high, 0.6 m deep block at sprint speed', (c) => {
  let duration = 0;
  let exitSpeed = 0;
  for (const frame of HEADINGS) {
    const trace = interactAt(obstacleArena(frame, 1.0, 0.6), frame, 10, 1.2, { flow: null });
    const { sim, exit } = trace;
    const label = frame.label;
    c.expect(trace.hint === 'vault', `${label}: interactHint was '${trace.hint}' in reach of the block`);
    const vault = sim.first('vault');
    if (!c.expect(vault !== undefined && exit !== null, `${label}: no vault (events: ${sim.log.map((e) => e.event.type).join(',')})`)) continue;
    c.expect(sim.count('vault') === 1 && sim.count('mantle') === 0, `${label}: ${sim.count('vault')} vaults, ${sim.count('mantle')} mantles`);
    c.within(vault!.height, 1.0 - 1e-9, 1.0 + 1e-9, `${label}: vault height`);
    c.within(vault!.duration, T.VAULT_MIN_TIME, T.VAULT_MAX_TIME, `${label}: vault duration`);
    c.expect(trace.progressOk, `${label}: moveProgress did not run monotonically to 1`);
    c.expect(exit!.forward > 10.6 + HW, `${label}: came out at forward ${num(exit!.forward, 2)}, the block ends at 10.6`);
    c.expect(exit!.speed >= T.VAULT_EXIT_MIN_SPEED && exit!.speed >= trace.entrySpeed - 1e-6, `${label}: exit speed ${num(exit!.speed)} after entering at ${num(trace.entrySpeed)}`);
    c.expect(Math.abs(exit!.velRight) < 1e-9, `${label}: sideways exit velocity ${exit!.velRight}`);
    c.expect(sim.state.grounded && sim.y === 0 && sim.mode === 'ground', `${label}: ${sim.mode} at height ${sim.y} after the vault`);
    c.expect(sim.count('bonk') === 0, `${label}: bonked`);
    c.expect(sim.state.flow > 0, `${label}: no flow after a vault`);
    c.clean(sim, label);
    duration = vault!.duration;
    exitSpeed = exit!.speed;
  }
  // Flow is paid out on completion.
  const flowing = interactAt(obstacleArena(NORTH, 1.0, 0.6), NORTH, 10, 1.2, { flow: null });
  const flowBefore = new Sim(obstacleArena(NORTH, 1.0, 0.6), { r: 0, y: 0, f: 0 });
  flowBefore.runUntil(() => 10 - (flowBefore.forward + HW) <= 1.2, 8, SPRINT);
  c.expect(flowing.sim.state.flow >= flowBefore.state.flow + T.FLOW_GAIN_VAULT - 0.05, `flow went from ${num(flowBefore.state.flow)} to ${num(flowing.sim.state.flow)}`);
  c.note(`over in ${num(duration, 2)} s, exit speed ${num(exitSpeed, 2)} m/s (entry speed kept), lands on the far side, hull never overlaps (4 headings)`);
  measured('vault over a 1.0 x 0.6 m block at sprint speed', `${num(duration, 2)} s`);
});

test('14.2 vault: any approach angle up to 35 degrees, anywhere along the obstacle', (c) => {
  let runs = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[1]!, HEADINGS_AND_MIRRORS[6]!]) {
    for (const degrees of [0, 15, 30, 35]) {
      // In the middle, near both ends, and with the hull only half overlapping the end of the block.
      for (const arriveRight of [-2.6, -1, 0.37, 2.6, 2.9]) {
        for (const distance of [0.15, 0.8, 1.4]) {
          const trace = interactAt(obstacleArena(frame, 1.0, 0.6), frame, 10, distance, { lookRight: degrees, arriveRight });
          const { sim, exit } = trace;
          const label = `${frame.label}, ${degrees} deg, at ${arriveRight}, E ${distance} m before`;
          runs++;
          if (!c.expect(sim.count('vault') === 1 && exit !== null, `${label}: no vault (hint '${trace.hint}')`)) continue;
          c.expect(exit!.forward > 10.6 + HW, `${label}: came out at forward ${num(exit!.forward, 2)}`);
          c.expect(exit!.speed >= trace.entrySpeed - 1e-6, `${label}: exit speed ${num(exit!.speed)} after ${num(trace.entrySpeed)}`);
          const heading = Math.atan2(exit!.velRight, exit!.velForward) / DEG2RAD;
          c.within(heading, degrees - 0.5, degrees + 0.5, `${label}: exit heading`);
          c.expect(sim.state.grounded && sim.y === 0, `${label}: not back on the floor`);
          c.expect(sim.count('bonk') === 0, `${label}: bonked`);
          c.clean(sim, label);
        }
      }
    }
  }
  c.note(`${runs} vaults at 0-35 degrees, at 5 positions along the block and 3 press distances: all over, heading and speed kept`);
});

test('14.3 vault: a 1.1 m railing, 0.1 m thick, with a drop behind it', (c) => {
  let fall = 0;
  for (const frame of HEADINGS) {
    for (const lower of [6, 300]) {
      // The roof ends at the railing; the next surface is `lower` metres down (or nothing in reach).
      const solids = [roof(frame, -40, -30, 40, 10), frame.solid(-5, 0, 9.9, 5, 1.1, 10), roof(frame, -40, 10, 40, 120, -lower)];
      const trace = interactAt(solids, frame, 9.9, 1.0);
      const { sim, exit } = trace;
      const label = `${frame.label}, ${lower} m drop`;
      if (!c.expect(sim.count('vault') === 1 && exit !== null, `${label}: no vault over the railing (hint '${trace.hint}')`)) continue;
      c.expect(exit!.forward > 10 + HW, `${label}: came out at forward ${num(exit!.forward, 2)}`);
      c.expect(exit!.speed >= trace.entrySpeed - 1e-6, `${label}: exit speed ${num(exit!.speed)}`);
      if (lower < 100) {
        sim.runUntil(() => sim.state.grounded, 3, SPRINT);
        c.expect(sim.state.grounded && sim.y === -lower, `${label}: did not land on the lower roof (height ${num(sim.y, 2)})`);
        fall = sim.first('land')?.impact ?? 0;
      } else {
        c.expect(!sim.state.grounded && sim.y < 0, `${label}: not falling after the vault`);
      }
      c.clean(sim, label);
    }
  }
  c.note(`vaulted into the drop in all headings; lands 6 m below at ${num(fall, 1)} m/s`);
});

test('14.4 vault: E pressed early is buffered', (c) => {
  // Reference: the tick at which the block comes into reach of a sprinting player.
  const reference = new Sim(obstacleArena(NORTH, 1.0, 0.6), { r: 0, y: 0, f: 0 });
  reference.pinnedFlow = 0;
  reference.runUntil(() => reference.state.interactHint === 'vault', 8, SPRINT);
  const reachTick = reference.ticks;
  const reachDistance = 10 - (reference.forward + HW);
  const nominalReach = T.VAULT_REACH_BASE + T.VAULT_REACH_PER_SPEED * T.SPRINT_SPEED;
  c.within(reachDistance, nominalReach - 0.35, nominalReach + 0.05, 'distance at which the hint turns to vault');

  let longest = 0;
  let shortestRefused = Infinity;
  for (let early = 0; early <= 60; early += 2) {
    const sim = new Sim(obstacleArena(NORTH, 1.0, 0.6), { r: 0, y: 0, f: 0 });
    sim.pinnedFlow = 0;
    while (sim.ticks < reachTick - early) sim.step(SPRINT);
    sim.step({ forward: 1, sprint: true, interact: true });
    sim.run(1.5, SPRINT);
    const seconds = early * DT;
    if (sim.count('vault') === 1) {
      longest = Math.max(longest, seconds);
      c.expect(sim.forward > 10.6 + HW && sim.count('bonk') === 0, `E ${num(seconds)} s early: vault did not carry the player over`);
    } else {
      shortestRefused = Math.min(shortestRefused, seconds);
      c.expect(sim.count('bonk') === 1 && sim.forward + HW <= 10, `E ${num(seconds)} s early: neither vaulted nor stopped by the block`);
    }
    c.clean(sim);
  }
  c.within(longest, T.VAULT_BUFFER - 5 * DT, T.VAULT_BUFFER + DT, 'earliest E that still vaults');
  c.expect(shortestRefused > longest, `E ${num(shortestRefused)} s early was refused although ${num(longest)} s worked`);
  c.note(`hint appears ${num(reachDistance, 2)} m out; E up to ${num(longest)} s before that still vaults, ${num(shortestRefused)} s is too early (VAULT_BUFFER ${T.VAULT_BUFFER})`);
});

test('14.5 vault: refused for walls, low steps, non-climbable solids and blocked paths', (c) => {
  const frame = NORTH;
  const outcomes: string[] = [];
  const attempt = (name: string, solids: Solid[], face: number, expected: 'vault' | 'climb' | 'none', distance = 0.6): ScriptedTrace => {
    const trace = interactAt(solids, frame, face, distance);
    const { sim } = trace;
    const did = sim.count('vault') > 0 ? 'vault' : sim.count('mantle') > 0 ? 'climb' : 'none';
    c.expect(did === expected, `${name}: E did '${did}', expected '${expected}'`);
    c.expect(trace.hint === expected, `${name}: hint was '${trace.hint}', expected '${expected}'`);
    c.clean(sim, name);
    outcomes.push(`${name}: ${did}`);
    return trace;
  };
  attempt('1.6 m wall', obstacleArena(frame, 1.6, 0.3), 10, 'climb');
  attempt('3 m wall', obstacleArena(frame, 3, 0.3), 10, 'none');
  attempt('1.25 m block', obstacleArena(frame, 1.25, 0.6), 10, 'vault');
  attempt('1.35 m block', obstacleArena(frame, 1.35, 0.6), 10, 'climb');
  attempt('0.45 m block', obstacleArena(frame, 0.45, 0.6), 10, 'vault');
  attempt('0.35 m kerb', obstacleArena(frame, 0.35, 0.6), 10, 'none');
  attempt('non-climbable block', obstacleArena(frame, 1.0, 0.6, { climbable: false }), 10, 'none');
  // A beam 0.6 m above the block leaves no room for a body to pass over it.
  attempt('block under a beam', [...obstacleArena(frame, 1.0, 0.6), frame.solid(-3, 1.6, 9.5, 3, 3, 11.2)], 10, 'none');
  // A wall right behind the 0.6 m deep block: nowhere to come down, and no room to stand on top.
  attempt('block against a wall', [...obstacleArena(frame, 1.0, 0.6), frame.solid(-3, 0, 10.6, 3, 5, 11)], 10, 'none');
  // Out of reach: nothing happens and the hint says so.
  attempt('block 4 m away', obstacleArena(frame, 1.0, 0.6), 10, 'none', 4);
  c.note(outcomes.join(', '));
});

test('14.6 vault: a 4 m deep block is climbed onto instead', (c) => {
  let duration = 0;
  for (const frame of HEADINGS) {
    for (const degrees of [0, 25]) {
      const trace = interactAt(obstacleArena(frame, 1.0, 4), frame, 10, 0.8, { lookRight: degrees, settle: 0.25 });
      const { sim, exit } = trace;
      const label = `${frame.label}, ${degrees} deg`;
      c.expect(trace.hint === 'climb', `${label}: hint '${trace.hint}'`);
      if (!c.expect(sim.count('mantle') === 1 && sim.count('vault') === 0 && exit !== null, `${label}: E did not climb the deep block`)) continue;
      c.expect(exit!.y === 1.0 && exit!.mode === 'ground', `${label}: ended at height ${exit!.y} in ${exit!.mode}`);
      c.within(exit!.forward, 10 + HW + T.MANTLE_LEDGE_INSET - 1e-9, 10 + HW + T.MANTLE_LEDGE_INSET + 1e-9, `${label}: position on top`);
      c.expect(sim.y === 1.0 && sim.state.grounded && sim.forward > exit!.forward + 1, `${label}: did not run on along the top`);
      c.clean(sim, label);
      duration = sim.first('mantle')!.duration;
    }
  }
  c.note(`E climbs onto the top in ${num(duration, 2)} s and the run continues there`);
});

test('14.7 vault: from a standstill, from a slide, and just after leaving the ground', (c) => {
  const frame = NORTH;
  // Standing still, facing the block: E acts along the view.
  const still = new Sim(obstacleArena(frame, 1.0, 0.6), { r: 0, y: 0, f: 10 - HW - 0.4 }, frame);
  still.run(0.1);
  c.expect(still.state.interactHint === 'vault', `standing hint '${still.state.interactHint}'`);
  const standing = followScriptedMove(still, (() => {
    let pressed = false;
    return () => {
      const keys: Keys = pressed ? IDLE : { interact: true };
      pressed = true;
      return keys;
    };
  })(), 3, 0.05);
  c.expect(still.count('vault') === 1 && standing.exit !== null, 'no vault from a standstill');
  c.within(standing.exit?.speed ?? NaN, T.VAULT_EXIT_MIN_SPEED - 1e-9, T.VAULT_EXIT_MIN_SPEED + 1e-9, 'exit speed of a standing vault');
  c.expect((standing.exit?.forward ?? 0) > 10.6 + HW, 'standing vault did not cross the block');
  c.clean(still, 'standing');
  const standingDuration = still.first('vault')?.duration ?? NaN;

  // Looking away from the block while standing: nothing to vault.
  const away = new Sim(obstacleArena(frame, 1.0, 0.6), { r: 0, y: 0, f: 10 - HW - 0.4 }, frame);
  away.look(120);
  away.run(0.1);
  away.step({ interact: true });
  away.run(0.5);
  c.expect(away.count('vault') === 0 && away.state.interactHint === 'none', 'vaulted a block behind the player');

  // Out of a slide.
  const sliding = new Sim(obstacleArena(frame, 1.0, 0.6), { r: 0, y: 0, f: 0 }, frame);
  sliding.pinnedFlow = 0;
  sliding.runUntil(() => sliding.forward >= 6, 4, SPRINT);
  sliding.runUntil(() => 10 - (sliding.forward + HW) <= 1.0, 2, { forward: 1, sprint: true, slide: true });
  c.expect(sliding.mode === 'slide', `expected to be sliding, mode ${sliding.mode}`);
  const fromSlide = followScriptedMove(sliding, (() => {
    let pressed = false;
    return () => {
      const keys: Keys = { forward: 1, sprint: true, interact: !pressed };
      pressed = true;
      return keys;
    };
  })(), 3);
  c.expect(sliding.count('vault') === 1 && sliding.count('slideEnd') === 1, `from a slide: ${sliding.count('vault')} vaults, ${sliding.count('slideEnd')} slideEnd`);
  c.expect((fromSlide.exit?.forward ?? 0) > 10.6 + HW && (fromSlide.exit?.speed ?? 0) >= fromSlide.entrySpeed - 1e-6, 'slide vault did not keep its speed over the block');
  c.clean(sliding, 'slide');

  // A block right at a roof edge one step down: E within coyote time of leaving the ground.
  const coyoteSolids = [roof(frame, -40, -30, 40, 8.6), roof(frame, -40, 8.6, 40, 120, -0.6), frame.solid(-3, -0.6, 10, 3, 0.5, 10.6)];
  const coyote = new Sim(coyoteSolids, { r: 0, y: 0, f: 0 }, frame);
  coyote.pinnedFlow = 0;
  coyote.runUntil(() => !coyote.state.grounded, 4, SPRINT);
  coyote.run(0.04, SPRINT);
  const late = followScriptedMove(coyote, (() => {
    let pressed = false;
    return () => {
      const keys: Keys = { forward: 1, sprint: true, interact: !pressed };
      pressed = true;
      return keys;
    };
  })(), 3);
  c.expect(coyote.count('vault') === 1 && (late.exit?.forward ?? 0) > 10.6 + HW, 'E just after leaving the ground did not vault');
  c.clean(coyote, 'coyote');
  c.note(`standing vault takes ${num(standingDuration, 2)} s and exits at ${num(standing.exit?.speed ?? NaN, 1)} m/s; works out of a slide and within coyote time`);
  measured('vault from a standstill', `${num(standingDuration, 2)} s, exit ${num(standing.exit?.speed ?? NaN, 1)} m/s`);
});

test('14.8 vault: a jump does not bring a taller wall into vault range', (c) => {
  const frame = NORTH;
  // A 1.9 m wall cannot be vaulted. A jump lifts the feet to within vault height of its top, but
  // E is for a body on the ground (or one that has just run off an edge), not for one in flight.
  let closest = Infinity;
  for (const delay of [0.03, 0.06, 0.09, 0.1, 0.15, 0.2]) {
    const sim = new Sim(obstacleArena(frame, 1.9, 0.3), { r: 0, y: 0, f: 0 }, frame);
    sim.pinnedFlow = 0;
    sim.runUntil(() => 10 - (sim.forward + HW) <= 1.5, 4, SPRINT);
    sim.step(SPRINT_JUMP);
    sim.run(delay, { jump: true });
    const topAboveFeet = 1.9 - sim.y;
    closest = Math.min(closest, topAboveFeet);
    const hint = sim.state.interactHint;
    sim.step({ jump: true, interact: true });
    sim.run(1.2, { jump: true });
    const label = `E ${delay} s after a jump (wall top ${num(topAboveFeet, 2)} m above the feet)`;
    c.expect(sim.count('vault') === 0 && sim.count('mantle') === 0, `${label}: ${sim.count('vault')} vaults, ${sim.count('mantle')} mantles`);
    c.expect(hint === 'none', `${label}: hint '${hint}' in mid-air`);
    c.expect(sim.forward < 10, `${label}: ended beyond the wall at forward ${num(sim.forward, 2)}`);
    c.clean(sim, label);
  }
  c.expect(closest < T.VAULT_MAX_HEIGHT, `setup: the wall top never came within vault height of the feet (${num(closest, 2)} m)`);
  c.note(`E up to 0.2 s after a jump does nothing, although the top of the 1.9 m wall comes within ${num(closest, 2)} m of the feet`);
});

// ---------------------------------------------------------------------------------------------
// 15. Mantle
// ---------------------------------------------------------------------------------------------

/** A flat roof with a tall platform across the path: near face at forward 10, top at `height`. */
function ledgeArena(frame: Frame, height: number, flags: SolidFlags = {}, extra: Solid[] = []): Solid[] {
  return [roof(frame, -40, -40, 40, 10), frame.solid(-40, -20, 10, 40, height, 60, flags), ...extra];
}

/**
 * Runs at the ledge and jumps when the hull front is `distance` short of its face, holding
 * forward and jump. `standing` starts from rest at that distance instead of sprinting in.
 */
function jumpAtLedge(solids: Solid[], frame: Frame, distance: number, options: { standing?: boolean; lookRight?: number; keys?: Keys; arriveRight?: number } = {}): ScriptedTrace {
  const keys = options.keys ?? SPRINT;
  const angle = (options.lookRight ?? 0) * DEG2RAD;
  const startForward = options.standing ? 10 - HW - distance : -6;
  const sim = new Sim(solids, { r: (options.arriveRight ?? 0) - (10 - HW - startForward) * Math.tan(angle), y: 0, f: startForward }, frame);
  sim.pinnedFlow = 0;
  sim.look(options.lookRight ?? 0);
  if (!options.standing) sim.runUntil(() => 10 - (sim.forward + HW) <= distance, 8, keys);
  return followScriptedMove(sim, { ...keys, jump: true }, 2.5, 0.4);
}

test('15.1 mantle: jumping at a 2.4 m ledge and holding forward ends standing on top', (c) => {
  let runs = 0;
  let duration = 0;
  let longest = 0;
  for (const frame of HEADINGS_AND_MIRRORS) {
    const variants: Array<[string, number, boolean]> = [
      ['standing at the face', 0.01, true],
      ['standing 0.6 m away', 0.6, true],
      ['sprinting, jump 0.5 m away', 0.5, false],
      ['sprinting, jump 1.5 m away', 1.5, false],
      ['sprinting, jump 2.8 m away', 2.8, false],
    ];
    for (const [name, distance, standing] of variants) {
      const trace = jumpAtLedge(ledgeArena(frame, 2.4), frame, distance, { standing });
      const { sim, exit } = trace;
      const label = `${frame.label}, ${name}`;
      runs++;
      const mantle = sim.first('mantle');
      if (!c.expect(mantle !== undefined && exit !== null, `${label}: no mantle (ended ${sim.mode} at height ${num(sim.y, 2)})`)) continue;
      c.expect(sim.count('mantle') === 1 && sim.count('vault') === 0, `${label}: ${sim.count('mantle')} mantles`);
      c.within(mantle!.height, T.MANTLE_MIN_HEIGHT, T.MANTLE_MAX_HEIGHT, `${label}: mantle height`);
      c.within(mantle!.duration, T.MANTLE_MIN_TIME, T.MANTLE_MAX_TIME, `${label}: mantle duration`);
      c.expect(trace.progressOk, `${label}: moveProgress did not run monotonically to 1`);
      c.expect(exit!.y === 2.4 && exit!.mode === 'ground', `${label}: ended at height ${exit!.y} in ${exit!.mode}`);
      c.within(exit!.forward, 10 + HW + T.MANTLE_LEDGE_INSET - 1e-9, 10 + HW + T.MANTLE_LEDGE_INSET + 1e-9, `${label}: position on the ledge`);
      const exitSpeed = Math.min(T.RUN_SPEED, 2 + 0.6 * trace.entrySpeed);
      c.within(exit!.velForward, exitSpeed - 1e-9, exitSpeed + 1e-9, `${label}: speed onto the ledge (entered at ${num(trace.entrySpeed)})`);
      c.expect(Math.abs(exit!.velRight) < 1e-9, `${label}: sideways velocity ${exit!.velRight}`);
      c.expect(sim.state.hullHeight === T.HULL_HEIGHT && sim.state.grounded && sim.y === 2.4, `${label}: not standing on the ledge afterwards`);
      c.expect(sim.forward > exit!.forward + 0.5, `${label}: did not keep moving on the ledge`);
      c.clean(sim, label);
      if (frame === NORTH && standing && distance < 0.1) duration = mantle!.duration;
      longest = Math.max(longest, mantle!.duration);
    }
  }
  c.note(`${runs} approaches (8 frames) all end standing on the ledge; pull-up from the foot of the wall takes ${num(duration, 2)} s, the longest ${num(longest, 2)} s`);
  measured('mantle onto a 2.4 m ledge (jump from its foot)', `${num(duration, 2)} s`);
});

test('15.2 mantle: a 3.6 m wall cannot be climbed', (c) => {
  for (const frame of HEADINGS) {
    for (const [distance, standing] of [[0.01, true], [0.6, true], [0.5, false], [1.5, false], [2.8, false]] as Array<[number, boolean]>) {
      const trace = jumpAtLedge(ledgeArena(frame, 3.6), frame, distance, { standing });
      const { sim } = trace;
      sim.run(1.5, SPRINT);
      c.expect(sim.count('mantle') === 0, `${frame.label}: mantled a 3.6 m wall (jump ${distance} m away)`);
      c.expect(sim.state.grounded && sim.y === 0, `${frame.label}: ended at height ${num(sim.y, 2)}`);
      c.clean(sim, frame.label);
    }
  }
  // Where the limit is: the highest ledge a jump from flat ground gets onto.
  const reaches = (height: number): boolean => {
    for (const distance of [0.01, 0.3, 0.6]) {
      const trace = jumpAtLedge(ledgeArena(NORTH, height), NORTH, distance, { standing: true });
      if (trace.exit !== null && trace.exit.y === height) return true;
    }
    return false;
  };
  let lo = 2.4;
  let hi = 3.6;
  while (hi - lo > 0.005) {
    const mid = (lo + hi) / 2;
    if (reaches(mid)) lo = mid;
    else hi = mid;
  }
  c.within(lo, jumpApex() + T.MANTLE_MAX_HEIGHT - 0.1, jumpApex() + T.MANTLE_MAX_HEIGHT + 0.01, 'highest ledge climbed from flat ground');
  c.note(`never grabbed; the highest ledge that can be climbed from flat ground is ${num(lo, 2)} m (apex ${num(jumpApex(), 2)} + reach ${T.MANTLE_MAX_HEIGHT})`);
  measured('highest ledge climbed from flat ground', `${num(lo, 2)} m`);
});

test('15.3 mantle: refused under a low ceiling, crouched under a medium one, never through an overhang', (c) => {
  const frame = NORTH;
  // A slab 0.5 m above the ledge: not even the low hull fits.
  const tight = jumpAtLedge(ledgeArena(frame, 2.0, {}, [frame.solid(-40, 2.5, 10, 40, 3.5, 60)]), frame, 0.3, { standing: true });
  tight.sim.run(1, SPRINT);
  c.expect(tight.sim.count('mantle') === 0 && tight.sim.y === 0, `mantled into a 0.5 m slot (height ${num(tight.sim.y, 2)})`);
  c.clean(tight.sim, '0.5 m slot');

  // A slab 1.0 m above the ledge: only the low hull fits, so the mantle ends crouched.
  const low = jumpAtLedge(ledgeArena(frame, 2.0, {}, [frame.solid(-40, 3.0, 10, 40, 4, 60)]), frame, 0.3, { standing: true });
  c.expect(low.sim.count('mantle') === 1 && low.exit !== null, 'no mantle into a 1.0 m slot');
  c.expect(low.exit?.mode === 'crouch' && low.exit?.y === 2.0, `mantle into a 1.0 m slot ended in ${low.exit?.mode} at ${low.exit?.y}`);
  c.expect(low.sim.state.hullHeight === T.HULL_HEIGHT_LOW && low.sim.forward > (low.exit?.forward ?? Infinity) + 0.3, 'did not crawl on under the slab');
  c.clean(low.sim, '1.0 m slot');

  // An overhang above the player's head: the way up is blocked, even though the ledge is in reach.
  const overhang = ledgeArena(frame, 2.4, {}, [frame.solid(-40, 2.0, 8.6, 40, 2.3, 10, { climbable: false })]);
  const under = jumpAtLedge(overhang, frame, 0.2, { standing: true });
  under.sim.run(1, SPRINT);
  c.expect(under.sim.count('mantle') === 0 && under.sim.y === 0, `climbed through an overhang (height ${num(under.sim.y, 2)})`);
  c.clean(under.sim, 'overhang');
  // Hitting the overhang with the head stops the rise without bouncing or sticking.
  const bump = new Sim(overhang, { r: 0, y: 0, f: 9.3 }, frame);
  let peak = 0;
  let stuckTicks = 0;
  bump.step({ jump: true });
  while (!bump.state.grounded && bump.time < 2) {
    bump.step({ jump: true });
    peak = Math.max(peak, bump.y);
    if (bump.state.vel.y === 0 && !bump.state.grounded) stuckTicks++;
  }
  c.within(peak, 0.19, 0.2, 'feet height when the head meets a 2.0 m ceiling');
  c.expect(stuckTicks <= 1, `hung under the ceiling for ${stuckTicks} ticks`);
  c.within(bump.time, 0.1, 0.25, 'air time of a jump cut short by the ceiling');
  c.clean(bump, 'ceiling bump');
  c.note(`0.5 m slot refused; 1.0 m slot entered crouched; overhang not climbed; a head bump ends the rise at ${num(peak, 3)} m and falls straight back (${num(bump.time, 2)} s)`);
});

test('15.4 mantle: non-climbable ledges, aim, and E from the ground', (c) => {
  const frame = NORTH;
  const refused = jumpAtLedge(ledgeArena(frame, 2.4, { climbable: false }), frame, 0.5);
  refused.sim.run(1, SPRINT);
  c.expect(refused.sim.count('mantle') === 0 && refused.sim.y === 0, 'grabbed a non-climbable ledge');
  c.clean(refused.sim, 'non-climbable');

  // The mantle always goes straight over the edge, whatever the approach angle.
  for (const mirrored of [false, true]) {
    const angled = new Frame(1, mirrored);
    for (const degrees of [20, 40, 55]) {
      const trace = jumpAtLedge(ledgeArena(angled, 2.4), angled, 0.6, { lookRight: degrees });
      const label = `${angled.label}, ${degrees} deg off`;
      if (!c.expect(trace.exit !== null && trace.entry !== null, `${label}: no mantle`)) continue;
      c.expect(Math.abs(trace.exit!.right - trace.entry!.right) < 0.08, `${label}: moved ${num(trace.exit!.right - trace.entry!.right)} m sideways during the mantle`);
      c.expect(trace.exit!.y === 2.4 && Math.abs(trace.exit!.velRight) < 1e-9, `${label}: exit height ${trace.exit!.y}, sideways velocity ${trace.exit!.velRight}`);
      c.clean(trace.sim, label);
    }
    // Sliding along the face rather than going at it: no grab.
    const grazing = jumpAtLedge(ledgeArena(angled, 2.4), angled, 0.3, { lookRight: 72 });
    grazing.sim.run(0.5, SPRINT);
    c.expect(grazing.sim.count('mantle') === 0, `${angled.label}: grabbed the ledge while travelling 72 degrees off`);
    // Moving into the face by strafing while looking along it: the view is not on the ledge.
    const strafing = jumpAtLedge(ledgeArena(angled, 2.4), angled, 0.3, { lookRight: 75, keys: { forward: 1, strafe: -1 }, standing: true });
    strafing.sim.run(0.5, { forward: 1, strafe: -1 });
    c.expect(strafing.sim.count('mantle') === 0, `${angled.label}: grabbed the ledge while looking 75 degrees away from it`);
  }

  // E from the ground climbs any ledge in range that cannot be vaulted.
  const outcomes: string[] = [];
  for (const [height, expected] of [[1.6, 'climb'], [2.0, 'climb'], [2.2, 'none']] as Array<[number, string]>) {
    const trace = interactAt(ledgeArena(frame, height), frame, 10, 0.3, { startForward: 2 });
    const did = trace.sim.count('mantle') > 0 ? 'climb' : trace.sim.count('vault') > 0 ? 'vault' : 'none';
    c.expect(did === expected && trace.hint === expected, `E at a ${height} m ledge: did '${did}', hint '${trace.hint}', expected '${expected}'`);
    if (expected === 'climb') c.expect(trace.exit?.y === height && trace.exit?.mode === 'ground', `E at a ${height} m ledge ended at ${trace.exit?.y}`);
    c.clean(trace.sim, `E at ${height} m`);
    outcomes.push(`${height} m: ${did}`);
  }
  c.note(`non-climbable refused; straight over the edge at 20-55 degrees, refused at 72 or when looking away; E from the ground: ${outcomes.join(', ')}`);
});

// ---------------------------------------------------------------------------------------------
// 16. Ledge recovery
// ---------------------------------------------------------------------------------------------

test('16 ledge recovery: a sprint jump at a 6.3 m gap catches the far edge', (c) => {
  let runs = 0;
  let duration = 0;
  for (const frame of HEADINGS) {
    for (let jumpAt = -0.6; jumpAt <= HW; jumpAt += 0.05) {
      const crossing = crossGap(6.3, jumpAt, { frame, startOffset: runs * 0.0043 });
      const { sim } = crossing;
      const label = `${frame.label}, jump ${num(-crossing.takeoff, 2)} m before the edge`;
      runs++;
      c.expect(sim.count('mantle') === 1, `${label}: ${sim.count('mantle')} mantles (ended ${sim.mode} at height ${num(sim.y, 2)})`);
      c.expect(crossing.landed && sim.forward >= 6.3 + HW + T.MANTLE_LEDGE_INSET - 1e-9, `${label}: not on the far roof (forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)})`);
      c.within(sim.velForward, T.RUN_SPEED - 1e-9, T.RUN_SPEED + 1e-9, `${label}: speed after the recovery`);
      c.clean(sim, label);
      duration = Math.max(duration, sim.first('mantle')?.duration ?? 0);
    }
  }
  // Far out of reach there is nothing to catch.
  const hopeless = crossGap(9.5, 'last');
  c.expect(!hopeless.landed && hopeless.sim.count('mantle') === 0, 'crossed a 9.5 m gap');

  // The same recovery at the end of a wall run, and after a wall jump.
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[7]!]) {
    const raised = [roof(frame, -8, -40, 8, 0), roof(frame, -8, 10, 8, 50, 1.6), frame.solid(1, -6, -6, 1.6, 8, 10)];
    const wallRun = runAlongWall(raised, frame);
    c.expect(wallRun.started && wallRun.sim.count('mantle') === 1, `${frame.label}: no ledge grab at the end of a wall run`);
    c.expect(wallRun.sim.state.grounded && wallRun.sim.y === 1.6, `${frame.label}: not on the raised roof after the wall run (height ${num(wallRun.sim.y, 2)})`);
    c.clean(wallRun.sim, `${frame.label} wall run`);

    // A wall on the right, a 3 m high platform 3 m to the left of it: wall jump across and grab it.
    const across = [roof(frame, -8, -40, 8, 0), frame.solid(1, -20, -6, 1.6, 12, 60), frame.solid(-2, -20, 0, -12, 3, 60)];
    // 0.3 s on the wall: by then the double-tap guard that follows the jump off the floor is over (28.3).
    const sim = startWallRun(across, frame, 0.3);
    sim.look(-62);
    sim.step({ forward: 1, sprint: true, jump: true });
    const trace = followScriptedMove(sim, { forward: 1, sprint: true, jump: true }, 2.5, 0.3);
    c.expect(sim.count('wallJump') === 1 && sim.count('mantle') === 1, `${frame.label}: ${sim.count('wallJump')} wall jumps, ${sim.count('mantle')} mantles`);
    c.expect(trace.exit?.y === 3 && sim.state.grounded, `${frame.label}: not on the platform after the wall jump (height ${num(sim.y, 2)})`);
    c.clean(sim, `${frame.label} wall jump`);
  }
  c.note(`${runs} jumps from up to 0.6 m before the edge all caught (pull-up up to ${num(duration, 2)} s) and carried on at ${num(T.RUN_SPEED, 1)} m/s; also after a wall run and a wall jump`);
  measured('ledge recovery at a 6.3 m gap', `pull-up ${num(duration, 2)} s, exits at ${num(T.RUN_SPEED, 1)} m/s`);
});

// ---------------------------------------------------------------------------------------------
// 17. Respawn
// ---------------------------------------------------------------------------------------------

/** Names the first field in which two player states differ, or null if they are identical. */
function firstDifference(a: PlayerState, b: PlayerState): string | null {
  const flatten = (state: PlayerState): Record<string, unknown> => {
    const { pos, prevPos, vel, ...rest } = state;
    return { ...rest, 'pos.x': pos.x, 'pos.y': pos.y, 'pos.z': pos.z, 'prevPos.x': prevPos.x, 'prevPos.y': prevPos.y, 'prevPos.z': prevPos.z, 'vel.x': vel.x, 'vel.y': vel.y, 'vel.z': vel.z };
  };
  const left = flatten(a);
  const right = flatten(b);
  for (const key of Object.keys(left)) {
    if (left[key] !== right[key]) return `${key} is ${String(left[key])} instead of ${String(right[key])}`;
  }
  return null;
}

/**
 * Respawns `sim` in the middle of whatever it is doing and proves that nothing is left over:
 * the visible state is reset, and from then on the controller behaves tick for tick like a
 * brand-new one given the same input (which also covers the hidden timers, buffers and cooldowns).
 */
function expectCleanRespawn(c: Check, label: string, sim: Sim, solids: Solid[], spawn: CoursePoint, script: (tick: number) => Keys, seconds: number): void {
  const frame = sim.frame;
  // Arm every buffer on the way out, and leave the view pitched.
  sim.pinnedFlow = null;
  sim.player.addLook(0.3, -0.4);
  sim.step({ forward: 1, sprint: true, jump: true, slide: true, interact: true });
  sim.respawn(spawn, 20);
  const s = sim.state;
  const expectedX = frame.worldX(spawn.r, spawn.f);
  const expectedZ = frame.worldZ(spawn.r, spawn.f);
  c.expect(sim.player.drainEvents().length === 0, `${label}: events survived the respawn`);
  c.expect(s.pos.x === expectedX && s.pos.y === spawn.y && s.pos.z === expectedZ, `${label}: position after respawn`);
  c.expect(s.prevPos.x === s.pos.x && s.prevPos.y === s.pos.y && s.prevPos.z === s.pos.z, `${label}: prevPos differs from pos`);
  c.expect(s.vel.x === 0 && s.vel.y === 0 && s.vel.z === 0 && s.speed === 0, `${label}: velocity (${s.vel.x}, ${s.vel.y}, ${s.vel.z})`);
  c.expect(s.mode === 'ground' && s.grounded, `${label}: mode ${s.mode}, grounded ${s.grounded}`);
  c.expect(s.hullHeight === T.HULL_HEIGHT && s.eyeHeightTarget === T.EYE_HEIGHT, `${label}: hull ${s.hullHeight}, eye ${s.eyeHeightTarget}`);
  c.expect(s.flow === 0 && s.stepOffset === 0 && s.stridePhase === 0, `${label}: flow ${s.flow}, stepOffset ${s.stepOffset}, stride ${s.stridePhase}`);
  c.expect(s.wallSide === 0 && s.wallNormalX === 0 && s.wallNormalZ === 0, `${label}: wall state`);
  c.expect(s.moveProgress === 0 && s.moveDuration === 0 && s.moveHeight === 0, `${label}: scripted move state`);
  c.expect(s.airTime === 0 && s.modeTime === 0 && s.tick === 0 && s.interactHint === 'none', `${label}: timers / hint`);
  c.expect(Math.abs(s.yaw - (frame.yaw - 20 * DEG2RAD * frame.flip)) < 1e-12 && s.pitch === 0, `${label}: view (${s.yaw}, ${s.pitch})`);

  const fresh = new Sim(solids, spawn, frame);
  fresh.look(20);
  const ticks = Math.round(seconds / DT);
  for (let tick = 0; tick < ticks; tick++) {
    const keys = script(tick);
    const logged = sim.log.length;
    const freshLogged = fresh.log.length;
    sim.step(keys);
    fresh.step(keys);
    const events = JSON.stringify(sim.log.slice(logged).map((entry) => entry.event));
    const freshEvents = JSON.stringify(fresh.log.slice(freshLogged).map((entry) => entry.event));
    const difference = firstDifference(sim.state, fresh.state);
    if (!c.expect(difference === null, `${label}: ${tick} ticks after the respawn the state differs from a fresh controller's: ${difference}`)) break;
    if (!c.expect(events === freshEvents, `${label}: events diverged ${tick} ticks after the respawn: ${events} vs ${freshEvents}`)) break;
  }
  c.clean(sim, label);
}

test('17 respawn: leaves no residue after an interrupted wall run, slide, mantle, vault or jump', (c) => {
  const frame = NORTH;
  // A script that leans on every timer: an immediate slide (boost cooldown), jumps, E, a wall run.
  const busy = (tick: number): Keys => ({
    forward: 1,
    sprint: true,
    slide: tick > 40 && tick < 90,
    jump: (tick > 100 && tick < 130) || (tick > 260 && tick < 300) || tick === 420,
    interact: tick === 180 || tick === 330,
    strafe: tick > 200 && tick < 240 ? 0.6 : 0,
  });
  const done: string[] = [];

  // Wall run.
  const wallSolids = wallOverRoofArena(frame);
  const wallRun = startWallRun(wallSolids, frame, 0.4);
  c.expect(wallRun.mode === 'wallrun', 'setup: not wall running');
  expectCleanRespawn(c, 'wall run', wallRun, wallSolids, { r: 1 - HW - 0.2, y: 0, f: -20 }, busy, 5);
  c.expect(wallRun.count('wallRunStart') >= 2, 'the script after the wall-run respawn did not wall run again');
  done.push('wall run');

  // Wall jump with the chain used up (three runs) and the wall coyote window open.
  const corridor = corridorArena(frame);
  const chained = new Sim(corridor, { r: 1.5 - HW - 0.15, y: 0, f: -12 }, frame);
  const key = new JumpKey();
  let previousStarts = 0;
  for (let i = 0; i < 6 / DT && chained.count('wallRunStart') < T.WALLRUN_CHAIN_MAX; i++) {
    if (chained.state.grounded && chained.speed > 7.5) key.press(30);
    if (chained.count('wallRunStart') > previousStarts) {
      previousStarts = chained.count('wallRunStart');
    } else if (chained.mode === 'wallrun' && chained.state.modeTime > 0.2) key.press(30);
    chained.step({ forward: 1, sprint: true, jump: key.sample() });
  }
  c.expect(chained.count('wallRunStart') === T.WALLRUN_CHAIN_MAX, 'setup: chain not used up');
  expectCleanRespawn(c, 'wall-run chain', chained, corridor, { r: 1.5 - HW - 0.15, y: 0, f: -12 }, busy, 5);
  done.push('exhausted wall chain');

  // Slide, with the boost cooldown just started.
  const slideSolids = lowCeilingArena(frame, 30, 33, 1.0);
  const slide = new Sim(slideSolids, { r: 0, y: 0, f: 0 }, frame);
  slide.run(1, SPRINT);
  slide.run(0.2, { forward: 1, sprint: true, slide: true });
  c.expect(slide.mode === 'slide', 'setup: not sliding');
  expectCleanRespawn(c, 'slide', slide, slideSolids, { r: 0.4, y: 0, f: 3 }, busy, 5);
  const boosted = slide.events('slideStart').pop();
  c.expect(boosted !== undefined && boosted.speed > T.SPRINT_SPEED - 0.5, 'no boosted slide right after the respawn');
  done.push('slide');

  // Crouched under a ceiling (low hull), respawned in the open.
  const crouch = new Sim(lowCeilingArena(frame, 10, 22, 1.0), { r: 0, y: 0, f: 0 }, frame);
  crouch.runUntil(() => crouch.forward >= 8, 3, SPRINT);
  crouch.runUntil(() => crouch.mode === 'crouch', 4, { forward: 1, sprint: true, slide: true });
  c.expect(crouch.mode === 'crouch', 'setup: not crouched');
  expectCleanRespawn(c, 'crouch', crouch, lowCeilingArena(frame, 10, 22, 1.0), { r: 0, y: 0, f: 0 }, busy, 4);
  done.push('crouch');

  // Mantle: in the middle of it, and on the tick after it finished (cooldown running).
  const ledgeSolids = ledgeArena(frame, 1.9);
  const foot: CoursePoint = { r: 0, y: 0, f: 10 - HW - 0.05 };
  const climb = (tick: number): Keys => ({ forward: 1, sprint: true, jump: tick < 20 || (tick > 200 && tick < 220) });
  const midMantle = new Sim(ledgeSolids, foot, frame);
  midMantle.runUntil(() => midMantle.mode === 'mantle' && midMantle.state.moveProgress > 0.4, 2, { forward: 1, jump: true });
  c.expect(midMantle.mode === 'mantle', 'setup: not mantling');
  expectCleanRespawn(c, 'mantle', midMantle, ledgeSolids, foot, climb, 3);
  c.expect(midMantle.count('mantle') === 2, `${midMantle.count('mantle')} mantles around the respawn, expected one before and one after`);
  const afterMantle = new Sim(ledgeSolids, foot, frame);
  afterMantle.runUntil(() => afterMantle.count('mantle') === 1 && afterMantle.mode !== 'mantle', 2, { forward: 1, jump: true });
  expectCleanRespawn(c, 'mantle cooldown', afterMantle, ledgeSolids, foot, climb, 3);
  done.push('mantle');

  // Vault in progress.
  const vaultSolids = obstacleArena(frame, 1.0, 0.6);
  const vault = new Sim(vaultSolids, { r: 0, y: 0, f: 0 }, frame);
  vault.runUntil(() => vault.state.interactHint === 'vault', 4, SPRINT);
  vault.runUntil(() => vault.mode === 'vault' && vault.state.moveProgress > 0.3, 1, { forward: 1, sprint: true, interact: true });
  c.expect(vault.mode === 'vault', 'setup: not vaulting');
  expectCleanRespawn(c, 'vault', vault, vaultSolids, { r: 0, y: 0, f: 2 }, busy, 4);
  done.push('vault');

  // A respawn point in mid-air starts airborne and falls.
  const airborne = new Sim(vaultSolids, { r: 0, y: 3, f: 0 }, frame);
  c.expect(airborne.mode === 'air' && !airborne.state.grounded, `spawned 3 m up in mode ${airborne.mode}`);
  airborne.run(1);
  c.expect(airborne.state.grounded && airborne.y === 0 && airborne.count('land') === 1, 'did not fall to the roof after an airborne spawn');

  // The view: pitch is clamped on respawn and when looking.
  airborne.player.respawn({ x: 0, y: 0, z: 0 }, 1, 9);
  c.expect(airborne.state.pitch === T.PITCH_LIMIT && airborne.state.yaw === 1, `respawn pitch ${airborne.state.pitch}`);
  airborne.player.addLook(0.5, -30);
  c.expect(airborne.state.pitch === -T.PITCH_LIMIT && airborne.state.yaw === 1.5, `pitch ${airborne.state.pitch} after looking far down`);
  c.note(`state reset and then tick-for-tick identical to a fresh controller after: ${done.join(', ')}`);
});

// ---------------------------------------------------------------------------------------------
// 18. Fuzz
// ---------------------------------------------------------------------------------------------

/** Top of the lowest floor of the fuzz arena, which extends under everything else. */
const FUZZ_FLOOR = -8;
const FUZZ_HALF_SIZE = 46;

/**
 * A cluttered arena in world coordinates: two roofs with a gap and a bridge, a raised roof, wall
 * run walls, a corridor of facing walls, low beams and ceilings, blocks, plinths, steps, railings,
 * pillars, narrow slots and dead ends. Everything stands above one big floor, so "below that floor while
 * still inside its footprint" can only mean a hole in the collision.
 */
function fuzzArena(): { solids: Solid[]; spawns: Array<[number, number, number]>; targets: Array<[number, number]> } {
  const solids: Solid[] = [];
  const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags: SolidFlags = {}): void => {
    solids.push(solid(x0, y0, z0, x1, y1, z1, flags));
  };
  add(-FUZZ_HALF_SIZE, -60, -FUZZ_HALF_SIZE, FUZZ_HALF_SIZE, FUZZ_FLOOR, FUZZ_HALF_SIZE, { name: 'lowest floor' });

  // Roofs: west and east of a 5 m gap, joined by a narrow bridge; a raised roof to the north.
  add(-30, -30, -30, -2, 0, 30, { name: 'west roof' });
  add(3, -30, -30, 30, 0, 30, { name: 'east roof' });
  add(-2, -0.3, 10, 3, 0, 12, { name: 'bridge', surface: 'metal' });
  add(-1, -0.5, -4, 0, 0, -1, { name: 'stepping stone', surface: 'metal' });
  add(1, -0.5, -4, 2, 0, -1, { name: 'stepping stone', surface: 'metal' });
  add(6, -30, -42, 22, 1.5, -33, { name: 'raised roof' });
  add(-30, -30, 33.5, -10, -1.2, 44, { name: 'lower roof' });

  // Wall-run surfaces: one spanning the gap, one free-standing, a corridor of two facing walls.
  add(-9, -6, -10.3, 10, 5, -10, { name: 'gap wall' });
  add(15, 0, -22, 15.4, 6, 4, { name: 'long wall' });
  add(22, 0, -26, 22.4, 8, 0, { name: 'corridor west' });
  add(25.4, 0, -26, 25.8, 8, 0, { name: 'corridor east' });
  add(-30.4, -10, -30, -30, 7, 30, { name: 'boundary wall', climbable: false });
  add(-24, 0, 22, -12, 2.6, 22.4, { name: 'climbable wall' });
  add(-18, 0, 26, -12, 3, 26.3, { name: 'smooth wall', wallRun: false, climbable: false });

  // Low things: beams to slide under, a long low ceiling, one a hair lower than a slide, a dead end.
  add(-20, 1.0, 0, -8, 1.6, 0.8, { name: 'beam 1.0', surface: 'metal' });
  add(-28, 1.0, -25, -22, 1.3, -13, { name: 'low ceiling' });
  add(-20, T.HULL_HEIGHT_LOW, 6, -14, 1.5, 6.6, { name: 'beam at hull height' });
  add(-14, 0.85, 10, -8, 1.4, 10.5, { name: 'beam too low' });
  add(4, 1.85, 14, 9, 2.1, 20, { name: 'deck overhead' });
  add(10, 1.2, 14, 14, 1.45, 20, { name: 'deck at chest height' });
  add(26, 1.0, 20, 30, 1.2, 30, { name: 'dead-end ceiling' });
  add(26, 0, 29.6, 30, 1.0, 30, { name: 'dead-end back', climbable: false });

  // Vault obstacles and things that look like them.
  add(-12, 0, -18, -6, 1.0, -17.4, { name: 'hurdle' });
  add(6, 0, 3, 12, 0.5, 3.5, { name: 'low hurdle' });
  add(18, 0, 8, 24, 1.25, 8.4, { name: 'tall hurdle' });
  add(-26, 0, 8, -22, 1.0, 12, { name: 'deep block' });
  add(6, 0, -6, 9, 1.0, -5.4, { name: 'no-grip hurdle', climbable: false });
  add(18, 0, 14, 19, 0.9, 15, { name: 'crate' });
  add(18.6, 0, 15, 19.6, 1.8, 16, { name: 'tall crate' });
  // Platforms that cannot be grabbed: getting onto them takes a clean jump or the air step.
  add(-8, 0, 14, -4, 1.45, 18, { name: 'no-grip platform', climbable: false });
  add(10, 0, -24, 13, 0.55, -20, { name: 'no-grip kerb', climbable: false });
  add(-22, 0, -4, -19, 1.2, -1, { name: 'no-grip plinth', climbable: false });
  add(10.5, 0, -7.5, 13.5, 0.9, -3, { name: 'no-grip table', climbable: false });
  add(-11.5, 0, -9, -11, 0.45, -1.5, { name: 'no-grip kerb line', climbable: false });
  for (let i = 0; i < 4; i++) add(-7.6 + i * 1.2, 0, 2, -6.4 + i * 1.2, 0.55 * (i + 1), 6, { name: 'no-grip giant stair', climbable: false });

  // A terrace of plinths of every height a jump does and does not reach, with and without grip:
  // vaulted, climbed, jumped onto, caught by the air step, or run into. The terrace is three
  // slabs with cracks about a metre wide between them and the west roof: a runner crosses those
  // without jumping (the far edge is caught by the air step), a walker falls in.
  add(-30, -30, -44, -4, 0, -40, { name: 'terrace slab a' });
  add(-30, -30, -38.8, -4, 0, -35.6, { name: 'terrace slab b' });
  add(-30, -30, -34.5, -4, 0, -31, { name: 'terrace slab c' });
  const plinthHeights = [0.5, 1.3, 0.9, 1.45, 0.7, 1.1, 0.6, 1.4, 1.0, 1.25, 0.8, 1.35, 0.55, 1.15, 1.5];
  plinthHeights.forEach((height, index) => {
    const x = -28.5 + (index % 5) * 4.8;
    const z = -42.6 + Math.floor(index / 5) * 4.3;
    add(x, 0, z, x + 2.2, height, z + 2.2, { name: 'plinth', climbable: index % 2 === 0 });
  });

  // Steps and stairs.
  for (let i = 0; i < 6; i++) add(-6 - i * 0.35, -1, -28, -6 - (i + 1) * 0.35, (i + 1) * 0.2, -24, { name: 'stair' });
  add(-12, -1, -28, -8.1, 1.2, -24, { name: 'stair landing' });
  add(5, 0, 24, 9, 0.4, 27, { name: 'step 0.4' });
  add(9, 0, 24, 12, 0.8, 27, { name: 'step 0.8' });
  add(12, 0, 24, 15, 0.5, 27, { name: 'step 0.5' });

  // Railings along roof edges, pillars, a slot barely wider than the hull and one exactly as wide.
  add(-2.08, 0, -30, -2, 1.1, -14, { name: 'rail west', surface: 'metal' });
  add(3, 0, 14, 3.08, 1.1, 30, { name: 'rail east', surface: 'metal' });
  add(3, 0, 29.92, 20, 1.1, 30, { name: 'rail south', surface: 'metal' });
  add(-16, 0, -6, -15.5, 3, -5.5, { name: 'pillar' });
  add(-13, 0, -6, -12.5, 3, -5.5, { name: 'pillar' });
  add(20, 0, -30, 20.5, 2.5, -28, { name: 'slot wall a' });
  add(21.16, 0, -30, 21.6, 2.5, -28, { name: 'slot wall b' });
  add(27, 0, 5, 27.4, 2.5, 8, { name: 'tight slot a' });
  add(28, 0, 5, 28.4, 2.5, 8, { name: 'tight slot b' });
  add(-29, 0, 16, -28.6, 2.2, 19, { name: 'nook side' });
  add(-29, 0, 19, -26, 2.2, 19.4, { name: 'nook back' });

  const spawns: Array<[number, number, number]> = [
    [-16, 0, 16], [-10, 0, -4], [-24, 0, -8], [-6, 0, 20], [8, 0, 8], [12, 0, -14], [24, 0, 12],
    [18.5, 0, -8], [23.9, 0, 4], [14, 1.5, -37], [-20, -1.2, 38], [0.5, 0, 11], [-18, 0, -22], [8, 0, 22],
    [-20.2, 0, -37.2], [-15.4, 0, -33], [-10.6, 0, -41.5],
  ];
  const targets: Array<[number, number]> = [
    [-9, -17.7], [9, 3.2], [21, 8.2], [-24, 10], [7.5, -5.7], [-14, 0.4], [-25, -19], [-17, 6.3], [0.5, -9.5],
    [15.6, -9], [23.9, -13], [-9, -26], [7, 25.5], [0.5, 11], [14, -31], [-18, 21.8], [6.5, 17], [28, 25],
    [-28.5, 17.5], [20.8, -29], [27.7, 6.5], [0.5, 0], [-20, 32], [12, 17], [-6, 16], [11.5, -22], [-20.5, -2.5],
    [15.6, 2], [15.6, -20], [22.6, -24], [25.2, -2], [-9, -9.6], [9, -9.6], [14, -35],
    [-5, 4], [-7, 4], [-3.4, 4], [12, -5.2], [-11.2, -5], [11.5, -22],
    [-27.4, -41.5], [-22.6, -37.2], [-17.8, -32.9], [-13, -41.5], [-8.2, -37.2], [-20.2, -39.3], [-15.4, -35], [-10.6, -31],
    [-22.6, -41.5], [-17.8, -37.2], [-13, -32.9], [-25, -35], [-5.5, -39],
    [-5, -2.5], [6, -2.5], [0.5, -2.5],
  ];
  return { solids, spawns, targets };
}

interface FuzzStats {
  ticks: number;
  seconds: number;
  events: Record<string, number>;
  modeSeconds: Record<string, number>;
  respawns: number;
  topSpeed: number;
  highest: number;
  failures: string[];
}

function fuzzRun(seed: number, seconds: number, dt: number, stats: FuzzStats): void {
  const rng = createRng(seed);
  const arena = fuzzArena();
  const pick = <V>(items: readonly V[]): V => items[Math.floor(rng() * items.length)]!;
  const [startX, startY, startZ] = pick(arena.spawns);
  const sim = new Sim(arena.solids, { r: startX, y: startY, f: -startZ }, NORTH, dt);
  const fail = (message: string): void => {
    if (stats.failures.length < 8) stats.failures.push(`seed ${seed}, dt 1/${Math.round(1 / dt)}, t=${sim.time.toFixed(2)}: ${message}`);
  };
  const s = sim.state;
  const keys: Keys = {};
  let planTicks = 0;
  let jumpTicks = 0;
  let slideTicks = 0;
  let turnLeft = 0;
  let turnRate = 0;
  let pitchRate = 0;
  let anchorX = s.pos.x;
  let anchorZ = s.pos.z;
  let immobile = 0;
  let sinceRespawn = 0;
  let runsSinceGround = 0;
  let lastMantleEnd = -Infinity;
  let slideOpen = false;
  let wallRunOpen = false;
  let wasGrounded = s.grounded;
  let logged = 0;
  const totalTicks = Math.round(seconds / dt);

  for (let tick = 0; tick < totalTicks; tick++) {
    // ---- a new intent every now and then
    if (planTicks-- <= 0) {
      planTicks = Math.round((0.15 + rng() * rng() * 7) / dt);
      const move = rng();
      keys.forward = move < 0.72 ? 1 : move < 0.8 ? 0 : move < 0.9 ? -1 : rng();
      const side = rng();
      keys.strafe = side < 0.62 ? 0 : side < 0.81 ? -1 : 1;
      keys.sprint = rng() < 0.8;
      const turn = rng();
      if (turn < 0.45) {
        // Head for something interesting.
        const [targetX, targetZ] = pick(arena.targets);
        const wanted = Math.atan2(-(targetX - s.pos.x), -(targetZ - s.pos.z));
        let delta = (wanted - s.yaw) % (2 * Math.PI);
        if (delta > Math.PI) delta -= 2 * Math.PI;
        if (delta < -Math.PI) delta += 2 * Math.PI;
        turnLeft = delta;
      } else if (turn < 0.8) {
        turnLeft = (rng() * 2 - 1) * Math.PI;
      }
      turnRate = 2 + rng() * 14;
      pitchRate = (rng() * 2 - 1) * 0.8;
    }
    // ---- look: finish the current turn, plus a little hand jitter
    const stepTurn = Math.max(-turnRate * dt, Math.min(turnRate * dt, turnLeft));
    turnLeft -= stepTurn;
    sim.player.addLook(stepTurn + (rng() - 0.5) * 0.01, pitchRate * dt);
    // ---- keys with their own rhythm
    if (jumpTicks > 0) jumpTicks--;
    else if (rng() < 1.1 * dt) jumpTicks = 1 + Math.floor(rng() * rng() * 0.6 / dt);
    else if (s.grounded && s.speed > 3) {
      // Like a player: more inclined to jump with something of jumpable height straight ahead.
      const ahead = sim.world.raycast(s.pos.x, s.pos.y + 0.3, s.pos.z, s.vel.x, 0, s.vel.z, 4);
      const rise = ahead ? ahead.solid.maxY - s.pos.y : 0;
      if (rise > 0.45 && rise < 1.7 && rng() < 2.5 * dt) jumpTicks = 1 + Math.floor((0.15 + rng() * 0.5) / dt);
    }
    if (slideTicks > 0) slideTicks--;
    else if (rng() < 0.45 * dt) slideTicks = 1 + Math.floor(rng() * 1.6 / dt);
    keys.jump = jumpTicks > 0;
    keys.slide = slideTicks > 0;
    // E at random, and usually (after a human delay) when the hint says it would do something.
    keys.interact = rng() < (s.interactHint === 'none' ? 2 : 12) * dt;
    sim.step(keys);
    sinceRespawn += dt;

    // ---- bookkeeping from this tick's events
    for (; logged < sim.log.length; logged++) {
      const event = sim.log[logged]!.event;
      stats.events[event.type] = (stats.events[event.type] ?? 0) + 1;
      if (event.type === 'wallRunStart') {
        runsSinceGround++;
        if (runsSinceGround > T.WALLRUN_CHAIN_MAX) fail(`${runsSinceGround} wall runs without touching the ground`);
      }
      if (event.type === 'mantle' && sim.time - lastMantleEnd < T.MANTLE_COOLDOWN - 1.5 * dt) {
        fail(`mantle ${num(sim.time - lastMantleEnd)} s after the previous one ended`);
      }
      // Start and end events come in pairs, and one-off events fit the state they report.
      if (event.type === 'slideStart' || event.type === 'slideEnd') {
        if (slideOpen !== (event.type === 'slideEnd')) fail(`${event.type} out of turn`);
        slideOpen = event.type === 'slideStart';
      }
      if (event.type === 'wallRunStart' || event.type === 'wallRunEnd') {
        if (wallRunOpen !== (event.type === 'wallRunEnd')) fail(`${event.type} out of turn`);
        wallRunOpen = event.type === 'wallRunStart';
      }
      if (event.type === 'land' && (wasGrounded || !s.grounded)) fail(`land event with grounded ${wasGrounded} -> ${s.grounded}`);
      if (event.type === 'land' && !(event.impact >= 0 && event.impact <= T.TERMINAL_SPEED)) fail(`land impact ${event.impact}`);
      if ((event.type === 'vault' || event.type === 'mantle') && s.mode !== event.type) fail(`${event.type} event but mode ${s.mode}`);
      if (event.type === 'vault' && !(event.height >= T.VAULT_MIN_HEIGHT - 1e-9 && event.height <= T.VAULT_MAX_HEIGHT + 1e-9)) fail(`vault height ${event.height}`);
      if (event.type === 'mantle' && !(event.height > 0 && event.height <= T.MANTLE_MAX_HEIGHT + 1e-9)) fail(`mantle height ${event.height}`);
      if ((event.type === 'vault' || event.type === 'mantle') && !(event.duration >= 0.2 && event.duration <= 0.62 + 1e-9)) fail(`${event.type} duration ${event.duration}`);
      if (event.type === 'footstep' && event.onWall !== (s.mode === 'wallrun') && !wallRunOpen && event.onWall) fail('wall footstep outside a wall run');
      if (event.type === 'bonk' && !(event.speed >= T.BONK_MIN_SPEED)) fail(`bonk of ${event.speed} m/s`);
    }
    if (slideOpen !== (s.mode === 'slide')) fail(`slide events say ${slideOpen ? 'sliding' : 'not sliding'} in mode ${s.mode}`);
    if (wallRunOpen !== (s.mode === 'wallrun')) fail(`wall-run events say ${wallRunOpen ? 'running' : 'not running'} in mode ${s.mode}`);
    wasGrounded = s.grounded;
    if (s.grounded) runsSinceGround = 0;
    if (s.mode === 'mantle') lastMantleEnd = sim.time + dt;
    stats.modeSeconds[s.mode] = (stats.modeSeconds[s.mode] ?? 0) + dt;
    stats.topSpeed = Math.max(stats.topSpeed, s.speed);
    stats.highest = Math.max(stats.highest, s.pos.y);
    if (sim.problems.length > 0) {
      for (const problem of sim.problems) fail(problem);
      sim.problems.length = 0;
    }
    if (s.speed > 40) fail(`horizontal speed ${num(s.speed)} m/s`);
    if (Math.abs(s.stepOffset) > 1.2) fail(`stepOffset ${num(s.stepOffset)}`);

    // ---- below the lowest floor while still inside its footprint: a hole in the collision
    const inside = Math.abs(s.pos.x) < FUZZ_HALF_SIZE && Math.abs(s.pos.z) < FUZZ_HALF_SIZE;
    if (s.pos.y < FUZZ_FLOOR && inside) fail(`below the lowest floor at (${num(s.pos.x, 2)}, ${num(s.pos.y, 2)}, ${num(s.pos.z, 2)})`);

    // ---- stuck: holding forward, not moving for 3 s, with open space ahead
    const scripted = s.mode === 'vault' || s.mode === 'mantle';
    const moved = Math.hypot(s.pos.x - anchorX, s.pos.z - anchorZ);
    if ((keys.forward ?? 0) <= 0 || scripted || moved > 0.05) {
      anchorX = s.pos.x;
      anchorZ = s.pos.z;
      immobile = 0;
    } else {
      immobile += dt;
      if (immobile > 3) {
        const length = Math.hypot(keys.strafe ?? 0, keys.forward ?? 0);
        const wishX = (Math.cos(s.yaw) * (keys.strafe ?? 0) - Math.sin(s.yaw) * (keys.forward ?? 0)) / length;
        const wishZ = (-Math.sin(s.yaw) * (keys.strafe ?? 0) - Math.cos(s.yaw) * (keys.forward ?? 0)) / length;
        let open = true;
        for (const distance of [0.15, 0.3, 0.5]) {
          const x = s.pos.x + wishX * distance;
          const z = s.pos.z + wishZ * distance;
          open &&= sim.world.isBoxFree({ minX: x - HW, minY: s.pos.y, minZ: z - HW, maxX: x + HW, maxY: s.pos.y + s.hullHeight, maxZ: z + HW });
        }
        if (open) fail(`stuck for 3 s in ${s.mode} at (${num(s.pos.x, 3)}, ${num(s.pos.y, 3)}, ${num(s.pos.z, 3)}) with open space ahead`);
        immobile = 0;
      }
    }

    // ---- fell out of the world, or time for a change of scene
    if (s.pos.y < FUZZ_FLOOR - 25 || sinceRespawn > 45) {
      const [x, y, z] = pick(arena.spawns);
      sim.player.respawn({ x, y, z }, rng() * 2 * Math.PI);
      stats.respawns++;
      sinceRespawn = 0;
      runsSinceGround = 0;
      slideOpen = false;
      wallRunOpen = false;
      wasGrounded = s.grounded;
      lastMantleEnd = -Infinity;
      logged = sim.log.length;
      anchorX = x;
      anchorZ = z;
      immobile = 0;
    }
  }
  stats.ticks += totalTicks;
  stats.seconds += totalTicks * dt;
}

test('18 fuzz: random input in a cluttered arena', (c) => {
  const stats: FuzzStats = { ticks: 0, seconds: 0, events: {}, modeSeconds: {}, respawns: 0, topSpeed: 0, highest: 0, failures: [] };
  // Most of the time at the game's tick rate, a share at 60 and 240 Hz.
  const plan: Array<[number, number]> = [];
  for (let seed = 1; seed <= 10; seed++) plan.push([seed, DT]);
  plan.push([101, 1 / 60], [102, 1 / 60], [201, 1 / 240], [301, 1 / 144]);
  const secondsEach = (fuzzMinutes * 60) / plan.length;
  for (const [seed, dt] of plan) fuzzRun(seed, secondsEach, dt, stats);
  for (const failure of stats.failures) c.expect(false, failure);

  // The run only proves something if it actually went through every mechanic.
  if (fuzzMinutes >= 20) {
    for (const type of ['jump', 'land', 'slideStart', 'wallRunStart', 'wallJump', 'vault', 'mantle', 'airStep', 'bonk', 'footstep'] as const) {
      c.expect((stats.events[type] ?? 0) >= 25, `only ${stats.events[type] ?? 0} ${type} events in the whole run`);
    }
    for (const mode of ['ground', 'air', 'slide', 'crouch', 'wallrun', 'vault', 'mantle'] as const) {
      c.expect((stats.modeSeconds[mode] ?? 0) > 5, `only ${num(stats.modeSeconds[mode] ?? 0, 1)} s spent in ${mode}`);
    }
  }
  c.expect(stats.seconds >= fuzzMinutes * 60 - 1, `simulated only ${num(stats.seconds / 60, 1)} minutes`);
  const count = (type: string): number => stats.events[type] ?? 0;
  c.note(
    `${num(stats.seconds / 60, 1)} simulated minutes (${stats.ticks} ticks, ${plan.length} seeds, 60-240 Hz): no overlap, no hole, never stuck; ` +
      `${count('jump')} jumps, ${count('slideStart')} slides, ${count('wallRunStart')} wall runs, ${count('wallJump')} wall jumps, ${count('vault')} vaults, ` +
      `${count('mantle')} mantles, ${count('airStep')} air steps, ${count('bonk')} bonks, ${stats.respawns} respawns; top speed ${num(stats.topSpeed, 1)} m/s; ` +
      `time by mode: ${Object.entries(stats.modeSeconds).map(([mode, seconds]) => `${mode} ${num(seconds / 60, 1)} min`).join(', ')}`,
  );
});

// ---------------------------------------------------------------------------------------------
// 19. Lips and corners: thin cladding on a wall must not stop a run
// ---------------------------------------------------------------------------------------------

test('19.1 lips: a 5 cm panel on a wall does not stop a runner brushing along it', (c) => {
  for (const frame of HEADINGS_AND_MIRRORS) {
    for (const airborne of [false, true]) {
      // A wall on the right; from forward 8 to 16 a panel stands 5 cm proud of it.
      const solids = [roof(frame, -30, -30, 8, 200), frame.solid(1, 0, -30, 1.6, 6, 200, { wallRun: false }), frame.solid(0.95, 0, 8, 1, 6, 16, { wallRun: false })];
      const sim = new Sim(solids, { r: 1 - HW - 0.4, y: 0, f: 0 }, frame);
      sim.pinnedFlow = 0;
      sim.look(6);
      const key = new JumpKey();
      let slowest = Infinity;
      for (let i = 0; i < 3.2 / DT; i++) {
        if (airborne && sim.state.grounded && sim.forward > 4) key.press(20);
        sim.step({ forward: 1, sprint: true, jump: key.sample() });
        if (sim.forward > 5) slowest = Math.min(slowest, sim.velForward);
      }
      const label = `${frame.label}${airborne ? ', hopping' : ''}`;
      c.expect(sim.forward > 20, `${label}: stopped at forward ${num(sim.forward, 2)} (panel from 8 to 16)`);
      c.expect(slowest > T.SPRINT_SPEED * 0.95, `${label}: slowed to ${num(slowest)} m/s`);
      c.expect(sim.count('bonk') === 0, `${label}: bonked on the panel edge`);
      c.clean(sim, label);
    }
    // Leaning on the wall, from a light touch to mostly into it: the edge where the panel starts
    // costs nothing. (Where it ends the wall steps back, and a runner pushing into the wall
    // turns into that step, as at any recess.)
    for (const degrees of [20, 40, 50, 65, 80]) {
      const solids = [roof(frame, -30, -30, 8, 200), frame.solid(1, 0, -30, 1.6, 6, 200), frame.solid(0.95, 0, 8, 1, 6, 16)];
      const sim = new Sim(solids, { r: 1 - HW - 0.4, y: 0, f: 0 }, frame);
      sim.pinnedFlow = 0;
      sim.look(degrees);
      const along = T.SPRINT_SPEED * Math.cos(degrees * DEG2RAD);
      let slowest = Infinity;
      let contactTick = 0;
      sim.runUntil(() => {
        if (sim.forward > 5 && contactTick === 0) contactTick = sim.ticks;
        if (sim.forward > 5 && sim.forward < 12) slowest = Math.min(slowest, sim.velForward);
        return sim.forward > 20;
      }, 30 / along, SPRINT);
      const label = `${frame.label}, leaning ${degrees} degrees into the wall`;
      c.expect(sim.forward > 20, `${label}: stopped at forward ${num(sim.forward, 2)} (panel from 8 to 16)`);
      // At worst one tick of grip, when the step out leaves the hull a hair short of the panel.
      c.within(slowest, along - T.GROUND_GRIP * DT - 1e-6, along + 1e-6, `${label}: lowest speed along the wall around the start of the panel`);
      c.expect(sim.count('bonk', contactTick) === 0, `${label}: bonked on the panel`);
      c.clean(sim, label);
    }
  }

  // The start of a wall, met at an angle. Arriving a little wide, the hull clips the end face and
  // is nudged out in front of the wall. Arriving a little late, it meets the face just past the
  // corner, and must stay in front of it rather than be pushed back around the end.
  const approachWallStart = (frame: Frame, hz: number, degrees: number, clip: number) => {
    const solids = [roof(frame, -30, -30, 30, 200), frame.solid(1, 0, 6, 1.6, 6, 14)];
    // The hull side is `clip` beyond the face plane when the hull front reaches the wall.
    const startRight = 1 + clip - HW - (6 - HW) * Math.tan(degrees * DEG2RAD);
    const sim = new Sim(solids, { r: startRight, y: 0, f: 0 }, frame, 1 / hz);
    sim.pinnedFlow = 0;
    sim.look(degrees);
    const along = T.SPRINT_SPEED * Math.cos(degrees * DEG2RAD);
    let previous = sim.forward;
    let backward = 0;
    let lowest = Infinity;
    let touched = false;
    for (let i = 0; i < (30 / along) * hz && sim.forward <= 16; i++) {
      sim.step(SPRINT);
      backward = Math.max(backward, previous - sim.forward);
      previous = sim.forward;
      if (sim.forward > 3.5 && sim.forward < 13) lowest = Math.min(lowest, sim.velForward);
      if (sim.forward > 7 && sim.forward < 13 && 1 - (sim.right + HW) < MAX_WALL_GAP) touched = true;
    }
    return { sim, along, backward, lowest, touched };
  };
  let wallStarts = 0;
  for (const hz of [60, 120, 240]) {
    for (const frame of hz === 120 ? HEADINGS_AND_MIRRORS : HEADINGS) {
      for (const degrees of [10, 25, 40]) {
        for (let clip = -0.05; clip < T.CORNER_SLIP - 0.005; clip += 0.01) {
          const run = approachWallStart(frame, hz, degrees, clip);
          const label = `${frame.label}, ${hz} Hz, ${degrees} degrees, ${clip > 0 ? 'clipping the wall end by' : 'meeting the face after'} ${num(Math.abs(clip), 2)} m`;
          c.expect(run.backward < 1e-9, `${label}: moved backward by ${num(run.backward, 4)} m`);
          c.expect(run.touched && run.sim.forward > 16, `${label}: ended at forward ${num(run.sim.forward, 2)}${run.touched ? '' : ' without sliding along the face'}`);
          c.within(run.lowest, run.along - (T.GROUND_GRIP / hz) - 1e-6, T.SPRINT_SPEED + 1e-6, `${label}: lowest speed along the course`);
          c.expect(run.sim.count('bonk') === 0, `${label}: bonked`);
          c.clean(run.sim, label);
          wallStarts++;
        }
      }
    }
  }
  // What is forgiven is the overlap at the moment of contact, so the limit sits where it says
  // whatever the tick rate and the angle: just under it the hull slips past, just over it the
  // end of the wall stops the run.
  for (const hz of [60, 120, 240]) {
    for (const degrees of [10, 25, 40]) {
      const under = approachWallStart(NORTH, hz, degrees, T.CORNER_SLIP - 0.002);
      const over = approachWallStart(NORTH, hz, degrees, T.CORNER_SLIP + 0.002);
      const label = `${hz} Hz, ${degrees} degrees`;
      c.expect(under.lowest > under.along - (T.GROUND_GRIP / hz) - 1e-6, `${label}: stopped by a wall end clipped by 2 mm less than the corner slip (${num(under.lowest)} m/s)`);
      c.expect(over.lowest < 1e-9, `${label}: not stopped by a wall end clipped by 2 mm more than the corner slip (${num(over.lowest)} m/s)`);
      c.clean(under.sim, `${label}, under the limit`);
      c.clean(over.sim, `${label}, over the limit`);
    }
  }

  // A doorway: clipping the jamb by 5 cm slips through, clipping it by 20 cm stops.
  for (const [clip, passes] of [[0.05, true], [0.2, false]] as Array<[number, boolean]>) {
    const solids = [roof(NORTH, -30, -30, 30, 200), NORTH.solid(HW - clip, 0, 10, 6, 4, 10.4), NORTH.solid(-6, 0, 10, -HW - 0.4, 4, 10.4)];
    const sim = new Sim(solids, { r: 0, y: 0, f: 0 });
    sim.run(2.5, SPRINT);
    c.expect(sim.forward > 12 === passes, `doorway clipped by ${clip} m: ended at forward ${num(sim.forward, 2)}`);
    c.clean(sim, `doorway ${clip}`);
  }
  c.note(`ground and air, 8 frames, brushing past or leaning up to 80 degrees into the wall: no stop and no bonk where the panel starts or ends; ${wallStarts} approaches to the start of a wall at 10 to 40 degrees and 60 to 240 Hz (clipping its end by up to 7 cm, or meeting its face just behind the corner) all slide on along the face, and the forgiveness ends at ${num(T.CORNER_SLIP, 2)} m at every angle and tick rate; a jamb clipped by 5 cm is slipped past, by 20 cm it blocks`);
});

test('19.2 lips: a wall run carries on across a panel edge, and a ledge with a panel on its face can be climbed', (c) => {
  for (const frame of HEADINGS_AND_MIRRORS) {
    for (const panelRunnable of [true, false]) {
      // The run starts on the bare wall, crosses onto the panel (5 cm out) and off it again.
      const solids = [
        roof(frame, -30, -60, 8, 0),
        roof(frame, -60, -60, 60, 200, -40),
        frame.solid(1, -38, -30, 1.6, 12, 120),
        frame.solid(0.95, -2, 4, 1, 6, 9, { wallRun: panelRunnable }),
      ];
      const trace = runAlongWall(solids, frame);
      const label = `${frame.label}${panelRunnable ? '' : ', panel not runnable'}`;
      if (panelRunnable) {
        c.expect(trace.sim.count('wallRunStart') === 1 && trace.reason === 'timeout', `${label}: ${trace.sim.count('wallRunStart')} wall runs, first ended by ${trace.reason}`);
        c.within(trace.duration, T.WALLRUN_MAX_TIME - DT - 1e-9, T.WALLRUN_MAX_TIME + 1e-9, `${label}: duration`);
        c.expect(trace.sim.count('bonk') === 0, `${label}: bonked`);
      } else {
        // A surface that does not take a wall run ends it, but still without a crash.
        c.expect(trace.reason === 'wallEnd' && trace.sim.count('bonk') === 0, `${label}: ended by ${trace.reason}, ${trace.sim.count('bonk')} bonks`);
      }
      c.clean(trace.sim, label);
    }
  }
  // A run board: cladding over part of the wall's height. Shin, hip and chest may each be on the
  // board or on the wall behind it, and that changes as the run rises and sinks.
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[5]!]) {
    const solids = [...wallOverVoidArena(frame), frame.solid(0.95, 0.8, -4, 1, 2.6, 40, { surface: 'panel' })];
    const trace = runAlongWall(solids, frame);
    const surfaces = new Set(trace.sim.events('footstep').filter((step) => step.onWall).map((step) => step.surface));
    c.expect(trace.sim.count('wallRunStart') === 1 && trace.reason === 'timeout', `${frame.label}, run board: ${trace.sim.count('wallRunStart')} wall runs, ended by ${trace.reason}`);
    c.within(trace.duration, T.WALLRUN_MAX_TIME - DT - 1e-9, T.WALLRUN_MAX_TIME + 1e-9, `${frame.label}, run board: duration`);
    c.expect(surfaces.has('panel') && surfaces.has('concrete') && surfaces.size === 2, `${frame.label}, run board: footstep surfaces ${[...surfaces].join('/')}`);
    c.clean(trace.sim, `${frame.label}, run board`);
  }

  // Contact follows the face: on the panel the hull rides 5 cm further out.
  const frame = NORTH;
  const solids = [roof(frame, -30, -60, 8, 0), frame.solid(1, -38, -30, 1.6, 12, 120), frame.solid(0.95, -2, 4, 1, 6, 9)];
  const sim = new Sim(solids, { r: 1 - HW - 0.15, y: 0, f: -12 });
  sim.pinnedFlow = 0;
  sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
  sim.run(0.25, SPRINT_JUMP);
  sim.runUntil(() => sim.forward >= 6.5, 2, SPRINT);
  c.within(0.95 - (sim.right + HW), 1e-5, MAX_WALL_GAP, 'gap to the panel face while running on it');
  sim.runUntil(() => sim.forward >= 11, 2, SPRINT);
  c.within(1 - (sim.right + HW), 1e-5, MAX_WALL_GAP, 'gap to the wall face after the panel');
  c.expect(sim.mode === 'wallrun', `mode ${sim.mode} after the panel`);

  // A ledge whose face carries a panel: the hands go over the panel to the edge behind it.
  const clad = ledgeArena(frame, 2.4, {}, [frame.solid(-40, 0, 9.95, 40, 1.7, 10)]);
  for (const [distance, standing] of [[0.01, true], [0.5, false], [1.5, false]] as Array<[number, boolean]>) {
    const trace = jumpAtLedge(clad, frame, distance + 0.05, { standing });
    c.expect(trace.exit !== null && trace.exit.y === 2.4 && trace.exit.mode === 'ground', `clad ledge, jump ${distance} m away: no mantle (height ${num(trace.sim.y, 2)})`);
    c.clean(trace.sim, 'clad ledge');
  }
  c.note('one uninterrupted wall run across a 5 cm panel (8 frames) and along a board covering part of the height; ends cleanly where the panel is not runnable; clad ledge climbed');
});

// ---------------------------------------------------------------------------------------------
// 20. Collision world queries
// ---------------------------------------------------------------------------------------------

test('20 collision world: queries agree with brute force', (c) => {
  const rng = createRng(4242);
  const range = (lo: number, hi: number): number => lo + rng() * (hi - lo);
  const solids: Solid[] = [];
  for (let i = 0; i < 400; i++) {
    const big = rng() < 0.08;
    const sx = big ? range(10, 60) : range(0.05, 5);
    const sy = range(0.05, 8);
    const sz = big ? range(10, 60) : range(0.05, 5);
    // Coordinates snapped to a coarse lattice now and then, so faces coincide and touch.
    const snap = (v: number): number => (rng() < 0.4 ? Math.round(v) : v);
    const x = snap(range(-120, 120));
    const y = snap(range(-10, 10));
    const z = snap(range(-90, 150));
    solids.push(solid(x, y, z, x + snap(sx) + 0.05, y + sy, z + snap(sz) + 0.05));
  }
  solids.forEach((s, index) => (s.id = index));
  const world = new CollisionWorld(solids);
  const overlaps = (s: Solid, b: AABB): boolean => b.minX < s.maxX && b.maxX > s.minX && b.minY < s.maxY && b.maxY > s.minY && b.minZ < s.maxZ && b.maxZ > s.minZ;

  // ---- isBoxFree / queryBox
  const out: Solid[] = [];
  let boxes = 0;
  for (let i = 0; i < 4000; i++) {
    let box: AABB;
    if (i % 4 === 0) {
      // Flush against a face of some solid: touching is not overlapping.
      const s = solids[Math.floor(rng() * solids.length)]!;
      const w = range(0.1, 2);
      box = { minX: s.maxX, maxX: s.maxX + w, minY: s.minY, maxY: s.maxY, minZ: s.minZ, maxZ: s.maxZ };
      if (i % 8 === 0) box = { minX: s.minX, maxX: s.maxX, minY: s.maxY, maxY: s.maxY + w, minZ: s.minZ, maxZ: s.maxZ };
    } else {
      const x = range(-140, 140);
      const y = range(-14, 20);
      const z = range(-110, 170);
      box = { minX: x, minY: y, minZ: z, maxX: x + range(0.01, i % 50 === 1 ? 80 : 4), maxY: y + range(0.01, 4), maxZ: z + range(0.01, i % 50 === 2 ? 80 : 4) };
    }
    const expected = solids.filter((s) => overlaps(s, box)).map((s) => s.id).sort((a, b) => a - b);
    const result = world.queryBox(box, out);
    const got = result.map((s) => s.id).sort((a, b) => a - b);
    if (!c.expect(result === out, 'queryBox did not return the array it was given')) break;
    if (!c.expect(JSON.stringify(got) === JSON.stringify(expected), `queryBox returned [${got.join(',')}], expected [${expected.join(',')}]`)) break;
    if (!c.expect(world.isBoxFree(box) === (expected.length === 0), `isBoxFree disagrees with brute force for a box overlapping ${expected.length} solids`)) break;
    boxes++;
  }
  // Without an output array every call hands back its own result.
  const big: AABB = { minX: -200, minY: -50, minZ: -200, maxX: 200, maxY: 50, maxZ: 200 };
  const all = world.queryBox(big);
  const none = world.queryBox({ minX: 500, minY: 0, minZ: 500, maxX: 501, maxY: 1, maxZ: 501 });
  c.expect(all.length === solids.length && none.length === 0 && all !== none, `queryBox without an output array: ${all.length} and ${none.length} solids`);

  // ---- solidAtPoint
  let points = 0;
  for (let i = 0; i < 6000; i++) {
    let x = range(-140, 140);
    let y = range(-14, 20);
    let z = range(-110, 170);
    if (i % 3 === 0) {
      // On a face, an edge or inside a solid.
      const s = solids[Math.floor(rng() * solids.length)]!;
      x = i % 2 ? s.minX : range(s.minX, s.maxX);
      y = i % 5 ? range(s.minY, s.maxY) : s.maxY;
      z = i % 7 ? range(s.minZ, s.maxZ) : s.maxZ;
    }
    const containing = solids.filter((s) => x >= s.minX && x <= s.maxX && y >= s.minY && y <= s.maxY && z >= s.minZ && z <= s.maxZ);
    const found = world.solidAtPoint(x, y, z);
    if (!c.expect((found === null) === (containing.length === 0), `solidAtPoint(${x}, ${y}, ${z}) found ${found ? 'a solid' : 'nothing'}, brute force ${containing.length}`)) break;
    if (found && !c.expect(containing.includes(found), 'solidAtPoint returned a solid that does not contain the point')) break;
    points++;
  }

  // ---- raycast
  let rays = 0;
  let hits = 0;
  for (let i = 0; i < 6000; i++) {
    const ox = range(-150, 150);
    const oy = range(-14, 24);
    const oz = range(-120, 180);
    let dx = range(-1, 1);
    let dy = range(-1, 1);
    let dz = range(-1, 1);
    if (i % 6 === 0) dx = 0;
    if (i % 6 === 1) dz = 0;
    if (i % 6 === 2) dx = dz = 0;
    if (i % 6 === 3) dy = 0;
    const scale = range(0.1, 30);
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-3) continue;
    const maxDistance = range(0.5, i % 9 === 0 ? 400 : 60);
    // Brute force: slab test against every solid, in metres along the normalised ray.
    const ux = dx / length;
    const uy = dy / length;
    const uz = dz / length;
    let best = Infinity;
    for (const s of solids) {
      let enter = -Infinity;
      let exit = Infinity;
      let miss = false;
      for (const [o, u, lo, hi] of [[ox, ux, s.minX, s.maxX], [oy, uy, s.minY, s.maxY], [oz, uz, s.minZ, s.maxZ]] as Array<[number, number, number, number]>) {
        if (u === 0) {
          if (o < lo || o > hi) miss = true;
        } else {
          const a = (lo - o) / u;
          const b = (hi - o) / u;
          enter = Math.max(enter, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
      }
      if (miss || enter > exit || exit < 0) continue;
      const distance = Math.max(0, enter);
      if (distance <= maxDistance && distance < best) best = distance;
    }
    const hit = world.raycast(ox, oy, oz, dx * scale, dy * scale, dz * scale, maxDistance);
    rays++;
    if (!c.expect((hit === null) === (best === Infinity), `raycast ${hit ? `hit at ${hit.distance}` : 'missed'}, brute force says ${best}`)) break;
    if (!hit) continue;
    hits++;
    if (!c.expect(Math.abs(hit.distance - best) < 1e-9, `raycast distance ${hit.distance}, brute force ${best}`)) break;
    const normalLength = Math.abs(hit.normalX) + Math.abs(hit.normalY) + Math.abs(hit.normalZ);
    const facing = hit.normalX * ux + hit.normalY * uy + hit.normalZ * uz;
    if (!c.expect(normalLength === 1 && facing <= 0, `raycast normal (${hit.normalX}, ${hit.normalY}, ${hit.normalZ}) for direction (${ux}, ${uy}, ${uz})`)) break;
    // The hit point lies on (or, for a ray starting inside, in) the reported solid.
    const px = ox + ux * hit.distance;
    const py = oy + uy * hit.distance;
    const pz = oz + uz * hit.distance;
    const s = hit.solid;
    const eps = 1e-7;
    if (!c.expect(px >= s.minX - eps && px <= s.maxX + eps && py >= s.minY - eps && py <= s.maxY + eps && pz >= s.minZ - eps && pz <= s.maxZ + eps, 'raycast hit point is not on the reported solid')) break;
  }
  c.expect(world.raycast(0, 0, 0, 0, 0, 0, 10) === null, 'a ray without direction hit something');
  c.expect(world.raycast(0, 100, 0, 0, -1, 0, 0) === null, 'a ray of zero length hit something');
  // A ray straight down onto a known floor reports the top face.
  const floorWorld = new CollisionWorld([solid(-5, -1, -5, 5, 0, 5)]);
  const down = floorWorld.raycast(1, 3, 1, 0, -2, 0, 10);
  c.expect(down !== null && Math.abs(down.distance - 3) < 1e-12 && down.normalY === 1 && down.normalX === 0 && down.normalZ === 0, 'ray onto a floor');
  c.expect(floorWorld.raycast(1, 3, 1, 0, -1, 0, 2.5) === null, 'ray shorter than the distance to the floor hit it');
  const side = floorWorld.raycast(-9, -0.5, 0, 4, 0, 0, 10);
  c.expect(side !== null && Math.abs(side.distance - 4) < 1e-12 && side.normalX === -1, 'ray onto a side face');
  // An empty world answers everything with "nothing there".
  const empty = new CollisionWorld([]);
  c.expect(empty.isBoxFree(big) && empty.queryBox(big).length === 0 && empty.solidAtPoint(0, 0, 0) === null && empty.raycast(0, 5, 0, 0, -1, 0, 100) === null, 'empty world');
  c.note(`${boxes} boxes, ${points} points and ${rays} rays (${hits} hits) against 400 random solids match brute force`);
});

// ---------------------------------------------------------------------------------------------
// 21. Flow
// ---------------------------------------------------------------------------------------------

test('21 flow: builds with speed, decays when slow, pays for moves, punishes crashes', (c) => {
  // Build: only above FLOW_KEEP_SPEED on the ground.
  const build = sprinter();
  build.pinnedFlow = null;
  let above = 0;
  for (let i = 0; i < 2 / DT; i++) {
    build.step(SPRINT);
    if (build.speed >= T.FLOW_KEEP_SPEED) above += DT;
  }
  c.within(build.state.flow, T.FLOW_BUILD_RATE * above - 1e-6, T.FLOW_BUILD_RATE * above + 1e-6, 'flow after 2 s of sprinting');
  // Air time neither builds nor decays.
  build.step(SPRINT_JUMP);
  const atTakeoff = build.state.flow;
  build.runUntil(() => build.state.vel.y < -3, 1, SPRINT_JUMP);
  c.expect(build.state.flow === atTakeoff, `flow changed in the air from ${atTakeoff} to ${build.state.flow}`);
  // Decay: below the keep speed on the ground.
  build.runUntil(() => build.state.grounded, 1, SPRINT);
  build.run(0.3, SPRINT);
  const before = build.state.flow;
  build.runUntil(() => build.speed < T.FLOW_KEEP_SPEED, 1, IDLE);
  const decayStart = build.state.flow;
  build.run(0.1, IDLE);
  c.within(decayStart - build.state.flow, T.FLOW_DECAY_RATE * 0.1 - 1e-6, T.FLOW_DECAY_RATE * 0.1 + 1e-6, 'flow lost in 0.1 s below the keep speed');
  build.run(1, IDLE);
  c.expect(build.state.flow === 0 && before > 0.3, `flow ${build.state.flow} after standing still`);
  build.run(6, SPRINT);
  c.expect(build.state.flow === 1, `flow ${build.state.flow} after 6 s of sprinting (capped at 1)`);
  // Running (not sprinting) is below the keep speed: no flow.
  const jog = sprinter();
  jog.pinnedFlow = null;
  jog.run(3, RUN);
  c.expect(jog.state.flow === 0, `flow ${jog.state.flow} at run speed`);

  // Gains. Each is measured as the jump in flow on the tick the move starts (or completes).
  const gainOn = (sim: Sim, type: PlayerEvent['type'], keys: Keys, seconds: number): number => {
    let previous = sim.state.flow;
    for (let i = 0; i < seconds / DT; i++) {
      const logged = sim.log.length;
      sim.step(keys);
      if (sim.log.slice(logged).some((entry) => entry.event.type === type)) return sim.state.flow - previous;
      previous = sim.state.flow;
    }
    return NaN;
  };
  const sliding = sprinter();
  sliding.pinnedFlow = null;
  sliding.run(1, SPRINT);
  const slideGain = gainOn(sliding, 'slideStart', { forward: 1, sprint: true, slide: true }, 1);
  c.within(slideGain, T.FLOW_GAIN_SLIDE, T.FLOW_GAIN_SLIDE + T.FLOW_BUILD_RATE * DT + 1e-9, 'flow gained on slide start');
  const wall = new Sim(wallOverVoidArena(NORTH), { r: 1 - HW - 0.15, y: 0, f: -12 });
  wall.runUntil(() => wall.forward >= -0.4, 6, SPRINT);
  const wallGain = gainOn(wall, 'wallRunStart', SPRINT_JUMP, 1);
  c.within(wallGain, T.FLOW_GAIN_WALLRUN, T.FLOW_GAIN_WALLRUN + T.FLOW_BUILD_RATE * DT + 1e-9, 'flow gained on wall run start');
  const vaulting = new Sim(obstacleArena(NORTH, 1.0, 0.6), { r: 0, y: 0, f: 4 });
  vaulting.runUntil(() => vaulting.state.interactHint === 'vault', 4, SPRINT);
  vaulting.step({ forward: 1, sprint: true, interact: true });
  const duringVault = vaulting.state.flow;
  vaulting.runUntil(() => vaulting.mode !== 'vault', 2, SPRINT);
  c.within(vaulting.state.flow - duringVault, T.FLOW_GAIN_VAULT - 1e-9, T.FLOW_GAIN_VAULT + 1e-9, 'flow gained when a vault completes');
  // A mantle pays on the tick it completes; it ends below the keep speed, so that tick also decays.
  const mantling = new Sim(ledgeArena(NORTH, 1.9), { r: 0, y: 0, f: 10 - HW - 0.05 });
  mantling.step({ forward: 1, jump: true });
  c.expect(mantling.mode === 'mantle' && mantling.state.flow === 0, `setup: ${mantling.mode} with flow ${mantling.state.flow}`);
  let duringMantle = 0;
  mantling.runUntil(() => {
    if (mantling.mode === 'mantle') duringMantle = mantling.state.flow;
    return mantling.mode !== 'mantle';
  }, 2, { forward: 1 });
  const mantleGain = T.FLOW_GAIN_MANTLE - T.FLOW_DECAY_RATE * DT;
  c.expect(duringMantle === 0, `flow ${duringMantle} during the mantle`);
  c.within(mantling.state.flow, mantleGain - 1e-9, mantleGain + 1e-9, 'flow on the tick a mantle completes');

  // Bonk: flow shrinks in proportion to the speed the wall took. A wall met 25 degrees off
  // head-on takes a little over half of it; one met head-on takes everything.
  const bonkNotes: string[] = [];
  for (const degrees of [25, 0]) {
    const crash = sprinter(NORTH, DT, [NORTH.solid(-200, 0, 30, 200, 4, 31)]);
    crash.pinnedFlow = null;
    crash.look(degrees);
    let flowBefore = 0;
    let speedBefore = 0;
    crash.runUntil(() => {
      if (crash.count('bonk') > 0) return true;
      flowBefore = crash.state.flow;
      speedBefore = crash.speed;
      return false;
    }, 8, SPRINT);
    const bonk = crash.first('bonk');
    if (!c.expect(bonk !== undefined, `no bonk when sprinting into a wall ${degrees} degrees off head-on`)) continue;
    const taken = speedBefore * (1 - Math.sin(degrees * DEG2RAD));
    c.within(bonk!.speed, taken - 0.05, taken + 0.05, `${degrees} degrees: speed taken by the wall`);
    // The same tick ends below the keep speed on the ground, so the usual decay applies as well.
    const expected = Math.max(0, flowBefore * (1 - bonk!.speed / speedBefore) - T.FLOW_DECAY_RATE * DT);
    c.within(crash.state.flow, expected - 0.01, expected + 0.01, `${degrees} degrees: flow after the bonk (was ${num(flowBefore)})`);
    c.expect(flowBefore > 0.5, `${degrees} degrees: setup had only ${num(flowBefore)} flow`);
    bonkNotes.push(`${num(bonk!.speed, 1)} of ${num(speedBefore, 1)} m/s taken: flow ${num(flowBefore, 2)} -> ${num(crash.state.flow, 2)}`);
  }

  // Hard landing: half the meter.
  const drop = new Sim([roof(NORTH, -8, -30, 8, 0), roof(NORTH, -8, 0, 8, 80, -8)], { r: 0, y: 0, f: -29 });
  drop.runUntil(() => !drop.state.grounded, 8, SPRINT);
  const falling = drop.state.flow;
  drop.runUntil(() => drop.state.grounded, 4, SPRINT);
  c.expect(drop.first('land')?.severity === 'hard', `landing severity ${drop.first('land')?.severity}`);
  c.within(falling - drop.state.flow, T.FLOW_LOSS_HARD_LANDING - 1e-9, T.FLOW_LOSS_HARD_LANDING + T.FLOW_DECAY_RATE * DT + 1e-9, 'flow lost on a hard landing');
  c.note(
    `+${T.FLOW_BUILD_RATE}/s above ${T.FLOW_KEEP_SPEED} m/s, -${T.FLOW_DECAY_RATE}/s below, frozen in the air; slide +${num(slideGain, 2)}, wall run +${num(wallGain, 2)}, ` +
      `vault +${T.FLOW_GAIN_VAULT}, mantle +${T.FLOW_GAIN_MANTLE}; bonk: ${bonkNotes.join(', ')}; hard landing -${T.FLOW_LOSS_HARD_LANDING}`,
  );
});

// ---------------------------------------------------------------------------------------------
// 22. Landing
// ---------------------------------------------------------------------------------------------

test('22 landing: severity, speed kept, landing roll', (c) => {
  const notes: string[] = [];
  /** Sprints off a roof `height` above the next one and returns the landing. */
  const dropFrom = (height: number, airKeys: Keys) => {
    const sim = new Sim([roof(NORTH, -8, -30, 8, 0), roof(NORTH, -8, 0, 8, 200, -height, { surface: 'metal' })], { r: 0, y: 0, f: -12 });
    sim.pinnedFlow = 0;
    sim.runUntil(() => !sim.state.grounded, 8, SPRINT);
    let before = sim.speed;
    sim.runUntil(() => {
      if (!sim.state.grounded) before = sim.speed;
      return sim.state.grounded;
    }, 6, airKeys);
    return { sim, before, land: sim.first('land') };
  };
  const cases: Array<[number, 'soft' | 'medium' | 'hard', number]> = [
    [1.5, 'soft', 1],
    [4, 'medium', T.LAND_MEDIUM_KEEP],
    [8, 'hard', T.LAND_HARD_KEEP],
  ];
  for (const [height, severity, keep] of cases) {
    const { sim, before, land } = dropFrom(height, SPRINT);
    const impact = Math.sqrt(2 * T.GRAVITY_FALL * height);
    c.expect(land !== undefined && land.severity === severity && !land.intoSlide, `${height} m drop: severity ${land?.severity}, expected ${severity}`);
    c.within(land?.impact ?? NaN, impact - 0.3, impact + 0.3, `${height} m drop: impact speed`);
    c.expect(land?.surface === 'metal' && sim.state.surface === 'metal', `${height} m drop: surface ${land?.surface}`);
    c.within(sim.speed / before, keep - 0.01, keep + 0.01, `${height} m drop: fraction of horizontal speed kept`);
    c.expect(sim.y === -height && sim.state.vel.y === 0, `${height} m drop: rests at ${sim.y}`);
    c.clean(sim, `${height} m drop`);
    notes.push(`${height} m: ${severity}, ${num(land?.impact ?? NaN, 1)} m/s, keeps ${num((sim.speed / before) * 100, 0)} %`);

    // Holding slide at touchdown rolls it out: straight into a slide, nothing lost.
    const roll = dropFrom(height, { forward: 1, sprint: true, slide: true });
    c.expect(roll.land !== undefined && roll.land.intoSlide && roll.land.severity === severity, `${height} m drop with slide held: intoSlide ${roll.land?.intoSlide}`);
    c.expect(roll.sim.mode === 'slide' && roll.sim.speed >= roll.before - 0.05, `${height} m roll: ${roll.sim.mode} at ${num(roll.sim.speed)} m/s after ${num(roll.before)} m/s`);
    c.expect(roll.sim.count('slideStart') === 1, `${height} m roll: ${roll.sim.count('slideStart')} slideStart events`);
    c.clean(roll.sim, `${height} m roll`);
  }
  // Thresholds, by impact speed.
  const thresholdHeight = (speed: number): number => (speed * speed) / (2 * T.GRAVITY_FALL);
  c.expect(dropFrom(thresholdHeight(T.LAND_MEDIUM_SPEED) - 0.15, SPRINT).land?.severity === 'soft', 'just under LAND_MEDIUM_SPEED is not soft');
  c.expect(dropFrom(thresholdHeight(T.LAND_MEDIUM_SPEED) + 0.15, SPRINT).land?.severity === 'medium', 'just over LAND_MEDIUM_SPEED is not medium');
  c.expect(dropFrom(thresholdHeight(T.LAND_HARD_SPEED) + 0.15, SPRINT).land?.severity === 'hard', 'just over LAND_HARD_SPEED is not hard');
  // Slide held but too slow to slide: land crouched.
  const slow = new Sim([roof(NORTH, -8, -30, 8, 80)], { r: 0, y: 1, f: 0 });
  slow.runUntil(() => slow.state.grounded, 2, { slide: true });
  c.expect(slow.mode === 'crouch' && slow.first('land')?.intoSlide === false, `landing with slide held at rest: ${slow.mode}`);
  c.note(notes.join('; ') + '; with slide held every one of them rolls into a slide at full speed');
});

// ---------------------------------------------------------------------------------------------
// 23. Air control
// ---------------------------------------------------------------------------------------------

test('23 air control: steers and brakes, never adds speed', (c) => {
  // From a standing jump the player can drift up to AIR_BASE_SPEED.
  const drift = new Sim([roof(NORTH, -8, -30, 8, 0), roof(NORTH, -60, -60, 60, 60, -30)], { r: 0, y: 0, f: -0.5 });
  drift.step({ jump: true });
  let early = 0;
  drift.runUntil(() => {
    if (Math.abs(drift.time - 0.3) < DT / 2) early = drift.speed;
    return drift.state.grounded;
  }, 4, { forward: 1, sprint: true, jump: true });
  c.within(early, T.AIR_ACCEL * 0.3 - 0.2, T.AIR_ACCEL * 0.3 + 0.2, 'drift speed 0.3 s into a standing jump');
  c.within(drift.topSpeed, T.AIR_BASE_SPEED - 1e-9, T.AIR_BASE_SPEED + 1e-9, 'highest drift speed from a standing jump');

  /** A sprint jump with the given keys held in the air; returns speeds at take-off and at the apex of the fall. */
  const jumpWith = (airKeys: Keys, lookRight = 0) => {
    const sim = new Sim([roof(NORTH, -8, -30, 8, 0), roof(NORTH, -60, -60, 60, 60, -30)], { r: 0, y: 0, f: -12 });
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= -0.5, 6, SPRINT);
    const takeoff = sim.speed;
    sim.step(SPRINT_JUMP);
    sim.look(lookRight);
    let fastest = 0;
    for (let i = 0; i < 0.7 / DT; i++) {
      sim.step(airKeys);
      fastest = Math.max(fastest, sim.speed);
    }
    return { sim, takeoff, fastest };
  };
  const coast = jumpWith(IDLE);
  c.within(coast.sim.speed, coast.takeoff - 1e-9, coast.takeoff + 1e-9, 'speed after 0.7 s in the air without input (no drag)');
  const push = jumpWith(SPRINT);
  c.within(push.fastest, push.takeoff - 1e-9, push.takeoff + 1e-9, 'highest speed while holding forward in the air');
  const brake = jumpWith({ forward: -1 });
  c.within(brake.sim.speed, brake.takeoff - T.AIR_ACCEL * 0.7 - 0.2, brake.takeoff - T.AIR_ACCEL * 0.7 + 0.2, 'speed after braking for 0.7 s in the air');
  // An analog stick pushed half way brakes half as hard.
  const halfBrake = jumpWith({ forward: -0.5 });
  c.within(halfBrake.takeoff - halfBrake.sim.speed, 0.5 * T.AIR_ACCEL * 0.7 - 0.1, 0.5 * T.AIR_ACCEL * 0.7 + 0.1, 'speed taken off in 0.7 s with the stick half way back');
  const steer = jumpWith({ strafe: 1 });
  const turned = Math.atan2(steer.sim.velRight, steer.sim.velForward) / DEG2RAD;
  c.within(steer.fastest, 0, steer.takeoff + 1e-9, 'highest speed while steering in the air');
  c.within(turned, 15, 50, 'heading change after strafing for 0.7 s in the air (degrees)');
  const look = jumpWith(SPRINT, 90);
  const lookTurned = Math.atan2(look.sim.velRight, look.sim.velForward) / DEG2RAD;
  c.within(look.fastest, 0, look.takeoff + 1e-9, 'highest speed while turning the view in the air');
  c.within(lookTurned, 15, 50, 'heading change after looking 90 degrees aside for 0.7 s (degrees)');
  c.note(
    `standing jump drifts up to ${num(drift.topSpeed, 2)} m/s; sprint jump: no drag, forward adds nothing, back brakes to ${num(brake.sim.speed, 2)} m/s, ` +
      `strafe turns the path ${num(turned, 0)} degrees in 0.7 s`,
  );
});

// ---------------------------------------------------------------------------------------------
// 24. Air step
// ---------------------------------------------------------------------------------------------

test('24 air step: an edge missed by a little is stepped onto, not while rising fast, not onto a sill', (c) => {
  const frame = NORTH;
  // A platform that cannot be grabbed, a little higher than a jump reaches.
  let caught = 0;
  let cleanCatches = 0;
  let missed = 0;
  let highestCaught = 0;
  for (let height = 1.0; height <= 1.9; height += 0.05) {
    for (const distance of [0.4, 1.0, 1.6, 2.2, 2.8]) {
      const solids = [roof(frame, -8, -30, 8, 60), frame.solid(-8, 0, 10, 8, height, 30, { climbable: false })];
      const sim = new Sim(solids, { r: 0, y: 0, f: 0 });
      sim.pinnedFlow = 0;
      sim.runUntil(() => 10 - (sim.forward + HW) <= distance, 4, SPRINT);
      let offsetAtStep = 0;
      let speedBeforeStep = 0;
      let speedAtStep = 0;
      let riseSpeedAtStep = 0;
      let bonkedOnStep = false;
      for (let i = 0; i < 1.2 / DT; i++) {
        const vyBefore = sim.state.vel.y;
        const speedBefore = sim.speed;
        const steps = sim.count('airStep');
        const bonks = sim.count('bonk');
        sim.step(SPRINT_JUMP);
        if (sim.count('airStep') > steps) {
          offsetAtStep = sim.state.stepOffset;
          speedBeforeStep = speedBefore;
          speedAtStep = sim.speed;
          riseSpeedAtStep = vyBefore;
          bonkedOnStep = sim.count('bonk') > bonks;
        }
        if (sim.state.grounded && i > 5) break;
      }
      const onTop = sim.state.grounded && sim.y === height;
      const label = `${num(height, 2)} m platform, jump ${distance} m away`;
      if (sim.count('airStep') > 0) {
        caught++;
        highestCaught = Math.max(highestCaught, height);
        // A jump that met the face while still rising fast was stopped by it earlier (a bonk);
        // the step itself, whenever it comes, costs nothing.
        if (sim.count('bonk') === 0) cleanCatches++;
        c.expect(sim.count('airStep') === 1 && onTop, `${label}: ${sim.count('airStep')} air steps, ended at height ${num(sim.y, 2)}`);
        c.within(-offsetAtStep, 1e-6, T.AIR_STEP_HEIGHT + 1e-3, `${label}: height hidden by stepOffset`);
        c.expect(speedAtStep >= speedBeforeStep - 1e-6 && !bonkedOnStep, `${label}: air step lost speed (${num(speedBeforeStep)} -> ${num(speedAtStep)})`);
        c.expect(riseSpeedAtStep <= T.AIR_STEP_MAX_RISE_SPEED + 1e-9, `${label}: air step while rising at ${num(riseSpeedAtStep)} m/s`);
      } else if (!onTop) {
        missed++;
      }
      c.expect(height <= jumpApex() + T.AIR_STEP_HEIGHT + 0.01 || !onTop, `${label}: got onto a platform beyond jump apex + air step height`);
      c.clean(sim, label);
    }
  }
  c.expect(caught >= 8 && cleanCatches >= 4 && missed >= 5, `${caught} air steps (${cleanCatches} at full speed), ${missed} misses`);
  c.within(highestCaught, jumpApex() + T.AIR_STEP_HEIGHT - 0.1, jumpApex() + T.AIR_STEP_HEIGHT + 0.01, 'highest platform reached with the air step');

  // A sill 10 cm deep on a wall is not a foothold: sliding down past it never pops the player up.
  const sill = [roof(frame, -8, -30, 8, 60), frame.solid(-8, 0, 10, 8, 9, 11, { climbable: false, wallRun: false })];
  for (let y = 0.3; y < 3; y += 0.45) sill.push(frame.solid(-8, y, 9.9, 8, y + 0.1, 10, { climbable: false, wallRun: false }));
  const slider = new Sim(sill, { r: 0, y: 0, f: 6 });
  slider.run(0.4, SPRINT);
  slider.run(1.5, SPRINT_JUMP);
  c.expect(slider.count('airStep') === 0, `${slider.count('airStep')} air steps onto 10 cm sills`);
  c.expect(slider.state.grounded && slider.y === 0, `ended at height ${num(slider.y, 2)} instead of back on the roof`);
  c.clean(slider, 'sills');
  c.note(`${caught} catches (${cleanCatches} at full sprint speed; no speed lost by the step, at most ${T.AIR_STEP_HEIGHT} m, hidden by stepOffset), highest platform ${num(highestCaught, 2)} m; never while rising faster than ${T.AIR_STEP_MAX_RISE_SPEED} m/s; sills ignored`);
});

// ---------------------------------------------------------------------------------------------
// 25. Footsteps
// ---------------------------------------------------------------------------------------------

test('25 footsteps: alternate, stride follows speed, silent in the air and in a slide', (c) => {
  const notes: string[] = [];
  /** Distance between consecutive footsteps while moving steadily with the given keys. */
  const stride = (keys: Keys, lowCeiling: boolean): number => {
    const solids = lowCeiling ? lowCeilingArena(NORTH, -30, 400, 1.0) : [roof(NORTH, -10, -30, 10, 400, 0, { surface: 'gravel' })];
    const sim = new Sim(solids, { r: 0, y: 0, f: 0 });
    sim.pinnedFlow = 0;
    if (lowCeiling) sim.run(0.2, { slide: true });
    sim.run(2, keys);
    const from = sim.ticks;
    const positions: number[] = [];
    const feet: number[] = [];
    let logged = sim.log.length;
    for (let i = 0; i < 10 / DT; i++) {
      sim.step(keys);
      for (; logged < sim.log.length; logged++) {
        const event = sim.log[logged]!.event;
        if (event.type !== 'footstep') continue;
        positions.push(sim.forward);
        feet.push(event.foot);
        c.expect(!event.onWall && Math.abs(event.speed - sim.speed) < 1e-9, 'footstep fields on the ground');
        if (!lowCeiling) c.expect(event.surface === 'gravel', `footstep surface ${event.surface}`);
      }
    }
    c.expect(positions.length >= 8 && sim.ticks > from, `${positions.length} footsteps in 10 s`);
    for (let i = 1; i < feet.length; i++) c.expect(feet[i] === -feet[i - 1]!, 'footsteps do not alternate feet');
    const gaps = positions.slice(1).map((p, i) => p - positions[i]!);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    c.expect(Math.max(...gaps) - Math.min(...gaps) < 0.2, `uneven strides: ${num(Math.min(...gaps))} .. ${num(Math.max(...gaps))} m`);
    return mean;
  };
  const sprintStride = stride(SPRINT, false);
  const runStride = stride(RUN, false);
  const crouchStride = stride(RUN, true);
  c.within(sprintStride, T.STRIDE_LENGTH_SPRINT - 0.05, T.STRIDE_LENGTH_SPRINT + 0.05, 'stride at sprint speed');
  c.within(runStride, T.STRIDE_LENGTH_RUN - 0.05, T.STRIDE_LENGTH_RUN + 0.05, 'stride at run speed');
  c.within(crouchStride, T.STRIDE_LENGTH_RUN * T.STRIDE_CROUCH_FACTOR - 0.05, T.STRIDE_LENGTH_RUN * T.STRIDE_CROUCH_FACTOR + 0.05, 'stride while crouched');
  notes.push(`stride ${num(sprintStride, 2)} m sprinting, ${num(runStride, 2)} m running, ${num(crouchStride, 2)} m crouched`);

  // The stride phase advances on the ground, stays in 0..1 and freezes in the air.
  const sim = sprinter();
  sim.run(1.3, SPRINT);
  let previous = sim.state.stridePhase;
  for (let i = 0; i < 1 / DT; i++) {
    sim.step(SPRINT);
    const phase = sim.state.stridePhase;
    c.expect(phase >= 0 && phase < 1 && (phase > previous || phase < previous - 0.5), `stride phase went from ${previous} to ${phase}`);
    previous = phase;
  }
  const stepsBefore = sim.count('footstep');
  sim.step(SPRINT_JUMP);
  const frozen = sim.state.stridePhase;
  sim.runUntil(() => sim.state.vel.y < -4, 1, SPRINT_JUMP);
  c.expect(sim.state.stridePhase === frozen && sim.count('footstep') === stepsBefore, 'stride phase or footsteps advanced in the air');
  sim.runUntil(() => sim.state.grounded, 1, SPRINT);
  // No footsteps during a slide.
  const slideSteps = sim.count('footstep');
  sim.run(0.5, { forward: 1, sprint: true, slide: true });
  c.expect(sim.mode === 'slide' && sim.count('footstep') <= slideSteps + 1, `${sim.count('footstep') - slideSteps} footsteps during a slide`);

  // The surface follows the feet in every grounded mode, a slide included.
  const mixed = new Sim([roof(NORTH, -10, -30, 10, 12), roof(NORTH, -10, 12, 10, 80, 0, { surface: 'metal' })], { r: 0, y: 0, f: 0 });
  mixed.run(1.2, SPRINT);
  c.expect(mixed.forward < 11 && mixed.state.surface === 'concrete', `setup: at forward ${num(mixed.forward, 1)} on ${mixed.state.surface}`);
  mixed.runUntil(() => mixed.forward > 13.5, 2, { forward: 1, sprint: true, slide: true });
  c.expect(mixed.mode === 'slide' && mixed.state.surface === 'metal', `sliding onto metal: ${mixed.mode} on ${mixed.state.surface}`);
  mixed.run(0.3, SPRINT_JUMP);
  c.expect(!mixed.state.grounded && mixed.state.surface === 'metal', `surface ${mixed.state.surface} in the air above metal`);

  // On a wall the steps are flagged and carry the wall's surface.
  const wallSolids = wallOverVoidArena(NORTH, { surface: 'panel' });
  const wall = runAlongWall(wallSolids, NORTH);
  const wallSteps = wall.sim.events('footstep').filter((step) => step.onWall);
  c.expect(wallSteps.length >= 5 && wallSteps.every((step) => step.surface === 'panel'), `${wallSteps.length} wall footsteps, surfaces ${[...new Set(wallSteps.map((step) => step.surface))].join('/')}`);
  for (let i = 1; i < wallSteps.length; i++) c.expect(wallSteps[i]!.foot === -wallSteps[i - 1]!.foot, 'wall footsteps do not alternate');
  notes.push(`${wallSteps.length} flagged steps along a ${num(wall.distance, 0)} m wall run`);
  c.note(notes.join('; ') + '; phase frozen in the air, silent while sliding');
});

// ---------------------------------------------------------------------------------------------
// 26. Slide steering, and the E hint
// ---------------------------------------------------------------------------------------------

test('26.1 slide: direction is locked, and steered by the view at a limited rate', (c) => {
  const heading = (sim: Sim): number => Math.atan2(sim.velRight, sim.velForward) / DEG2RAD;
  const slideWith = (lookRight: number, keys: Keys): Sim => {
    const sim = sprinter();
    sim.run(1.5, SPRINT);
    sim.step({ forward: 1, sprint: true, slide: true });
    sim.look(lookRight);
    sim.run(0.5, keys);
    return sim;
  };
  const straight = slideWith(0, { forward: 1, sprint: true, slide: true, strafe: 1 });
  c.expect(Math.abs(heading(straight)) < 1e-6, `strafing bent the slide by ${heading(straight)} degrees`);
  const expected = (T.SLIDE_STEER_RATE * 0.5) / DEG2RAD;
  for (const degrees of [90, -90, 170]) {
    const steered = slideWith(degrees, { forward: 1, sprint: true, slide: true });
    c.within(Math.abs(heading(steered)), expected - 1.5, expected + 1.5, `slide heading 0.5 s after looking ${degrees} degrees aside`);
    c.expect(Math.sign(heading(steered)) === Math.sign(degrees), `slide turned away from the view (${degrees})`);
    c.expect(steered.mode === 'slide', `no longer sliding (${steered.mode})`);
  }
  const small = slideWith(10, { forward: 1, sprint: true, slide: true });
  c.within(heading(small), 10 - 0.01, 10 + 0.01, 'slide heading after looking 10 degrees aside');

  // A very fast slide is ended by SLIDE_MAX_TIME rather than by friction.
  const fast = sprinter(NORTH, DT, []);
  fast.run(1, SPRINT);
  fast.setVelocity(0, 0, 25);
  fast.step({ forward: 1, sprint: true, slide: true });
  const start = fast.time;
  fast.runUntil(() => fast.mode !== 'slide', 4, { forward: 1, sprint: true, slide: true });
  c.within(fast.time - start, T.SLIDE_MAX_TIME - 1e-9, T.SLIDE_MAX_TIME + 1e-9, 'duration of a slide entered at 25 m/s');
  c.note(`turns ${num(expected, 0)} degrees in 0.5 s toward the view (${T.SLIDE_STEER_RATE} rad/s), ignores strafe; capped at ${T.SLIDE_MAX_TIME} s`);
});

test('26.2 E hint: says what E would do, refreshed within 4 ticks', (c) => {
  const frame = NORTH;
  const solids = [...obstacleArena(frame, 1.0, 0.6), frame.solid(-20, 0, 20, -8, 1.8, 30), frame.solid(8, 0, 20, 20, 3.5, 30)];
  const sim = new Sim(solids, { r: 0, y: 0, f: 0 }, frame);
  const hintAfter = (r: number, f: number, lookRight: number, ticks: number): string => {
    sim.respawn({ r, y: 0, f }, lookRight);
    for (let i = 0; i < ticks; i++) sim.step();
    return sim.state.interactHint;
  };
  c.expect(hintAfter(0, 10 - HW - 0.3, 0, 4) === 'vault', `hint at the block: '${sim.state.interactHint}'`);
  c.expect(hintAfter(0, 10 - HW - 0.3, 180, 4) === 'none', `hint with the back to the block: '${sim.state.interactHint}'`);
  c.expect(hintAfter(-14, 20 - HW - 0.3, 0, 4) === 'climb', `hint at a 1.8 m wall: '${sim.state.interactHint}'`);
  c.expect(hintAfter(14, 20 - HW - 0.3, 0, 4) === 'none', `hint at a 3.5 m wall: '${sim.state.interactHint}'`);
  c.expect(hintAfter(0, 2, 0, 4) === 'none', `hint in the open: '${sim.state.interactHint}'`);
  // Turning toward and away from the block updates the hint within 4 ticks.
  hintAfter(0, 10 - HW - 0.3, 90, 4);
  c.expect(sim.state.interactHint === 'none', `hint looking along the block: '${sim.state.interactHint}'`);
  sim.look(0);
  sim.run(4 * DT);
  c.expect(sim.state.interactHint === 'vault', `hint 4 ticks after turning to the block: '${sim.state.interactHint}'`);
  sim.look(150);
  sim.run(4 * DT);
  c.expect(sim.state.interactHint === 'none', `hint 4 ticks after turning away: '${sim.state.interactHint}'`);
  // Airborne (beyond coyote time) there is nothing E can do, and the hint says so.
  hintAfter(0, 10 - HW - 0.3, 0, 4);
  sim.run(0.3, { jump: true });
  c.expect(!sim.state.grounded && sim.state.interactHint === 'none', `hint in mid-air: '${sim.state.interactHint}'`);
  // While approaching at sprint speed the hint turns on at the reach distance, and E then vaults at once.
  sim.respawn({ r: 0, y: 0, f: 0 });
  sim.runUntil(() => sim.state.interactHint === 'vault', 4, SPRINT);
  const vaults = sim.count('vault');
  sim.step({ forward: 1, sprint: true, interact: true });
  c.expect(sim.count('vault') === vaults + 1 && sim.mode === 'vault' && sim.state.interactHint === 'none', 'E did not vault on the tick the hint promised it');
  c.clean(sim);
  c.note('vault / climb / none match what E does, follow the view within 4 ticks, none in mid-air and during a move');
});

// ---------------------------------------------------------------------------------------------
// 27. Regressions from the review of the simulation core (round 1)
// ---------------------------------------------------------------------------------------------

test('27.1 rising jump: a jump pressed just before something it clears is never stopped dead', (c) => {
  const seconds = 1.2;
  let runs = 0;
  let grabs = 0;
  let worstLoss = 0;
  let worstCase = '';
  let kerbLoss = 0;
  for (const dt of [1 / 60, DT, 1 / 240]) {
    const spacing = dt === DT ? 0.02 : 0.07;
    for (const climbable of [true, false]) {
      for (const height of [1e-7, 0.05, 0.1, 0.2, 0.3, 0.35, 0.4, 0.7, 1.0, 1.2]) {
        if (!climbable && height < 0.7) continue;
        for (let distance = 0.02; distance <= 2.0; distance += spacing) {
          const sim = new Sim(ledgeArena(NORTH, height, { climbable }), { r: 0, y: 0, f: -8 }, NORTH, dt);
          sim.pinnedFlow = 0;
          sim.runUntil(() => 10 - (sim.forward + HW) <= distance, 8, SPRINT);
          const from = sim.forward;
          const speed = sim.speed;
          const tick = sim.ticks;
          sim.run(seconds, SPRINT_JUMP);
          runs++;
          const label = `${height} m ${climbable ? '' : 'non-climbable '}riser, jump ${num(distance, 2)} m before it at ${Math.round(1 / dt)} Hz`;
          c.expect(sim.count('bonk', tick) === 0, `${label}: bonk, ${num(sim.forward - from, 2)} m covered in ${seconds} s`);
          c.expect(
            sim.state.grounded && sim.y === height && sim.speed >= T.RUN_SPEED - 1e-6,
            `${label}: ended at height ${num(sim.y, 2)} with ${num(sim.speed, 2)} m/s (${sim.mode})`,
          );
          c.clean(sim, label);
          const grabbed = sim.count('mantle', tick) > 0;
          if (grabbed) grabs++;
          // A kerb that is walked up without a key is never grabbed, and costs a jump next to nothing.
          if (height <= T.STEP_HEIGHT) c.expect(!grabbed, `${label}: the kerb was grabbed`);
          if (grabbed || !climbable) continue;
          const loss = speed * seconds - (sim.forward - from);
          if (height <= T.STEP_HEIGHT) kerbLoss = Math.max(kerbLoss, loss);
          if (loss > worstLoss) {
            worstLoss = loss;
            worstCase = label;
          }
        }
      }
    }
  }
  c.expect(worstLoss <= 1.2, `a jump that cleared its riser lost ${num(worstLoss, 2)} m against a free run (${worstCase})`);
  // What a stride takes for free costs a jump nothing either: no pause at a kerb, at any distance.
  c.expect(kerbLoss <= 1e-6, `a jump at a kerb of at most ${T.STEP_HEIGHT} m lost ${kerbLoss.toExponential(2)} m against a free run`);

  // Flow survives too: full flow, a 5 cm kerb, jump pressed 3 cm before it.
  const flowing = new Sim(ledgeArena(NORTH, 0.05), { r: 0, y: 0, f: -8 }, NORTH);
  flowing.pinnedFlow = 1;
  flowing.runUntil(() => 10 - (flowing.forward + HW) <= 0.03, 8, SPRINT);
  flowing.pinnedFlow = null;
  const flowSpeed = flowing.speed;
  flowing.run(0.4, SPRINT_JUMP);
  c.expect(
    flowing.state.flow >= 0.99 && flowing.speed >= flowSpeed - 1e-6,
    `full flow at a 5 cm kerb: flow ${num(flowing.state.flow, 2)}, speed ${num(flowSpeed, 2)} -> ${num(flowing.speed, 2)}`,
  );
  c.clean(flowing, 'full flow');
  c.note(
    `${runs} take-offs 0.02 .. 2 m before risers of 0 .. 1.2 m at 60 / 120 / 240 Hz: no bonk, ${grabs} ledge grabs (never of a kerb), ` +
      `at most ${num(worstLoss, 2)} m lost against a free run (${worstCase}); flow kept`,
  );
});

test('27.2 rising jump: a jump taken while sprinting up stairs keeps the pace', (c) => {
  const seconds = 1.5;
  let runs = 0;
  let worstLoss = 0;
  let worstCase = '';
  for (const [rise, run] of [[0.2, 0.3], [0.17, 0.28], [0.2, 0.35], [0.2, 0.4], [0.25, 0.5], [0.1, 0.3]] as const) {
    const treads = 70;
    const solids: Solid[] = [roof(NORTH, -4, -30, 4, 10)];
    for (let i = 0; i < treads; i++) solids.push(NORTH.solid(-4, -20, 10 + i * run, 4, (i + 1) * rise, 10 + (i + 1) * run));
    solids.push(roof(NORTH, -4, 10 + treads * run, 4, 10 + treads * run + 60, treads * rise));
    for (const dt of [1 / 60, DT, 1 / 240]) {
      for (let phase = 0; phase < 10; phase++) {
        const sim = new Sim(solids, { r: 0, y: 0, f: 0 }, NORTH, dt);
        sim.pinnedFlow = 0;
        sim.runUntil(() => sim.forward + HW >= 10 + (4 + phase / 10) * run, 8, SPRINT);
        const from = sim.forward;
        const speed = sim.speed;
        const tick = sim.ticks;
        sim.run(seconds, SPRINT_JUMP);
        runs++;
        const label = `stairs ${rise} / ${run} m, jump on tread ${num(4 + phase / 10, 1)} at ${Math.round(1 / dt)} Hz`;
        c.expect(sim.count('bonk', tick) === 0, `${label}: bonk, ${num(sim.forward - from, 2)} m covered in ${seconds} s`);
        c.expect(sim.speed >= T.SPRINT_SPEED - 0.05, `${label}: ${num(sim.speed, 2)} m/s after ${seconds} s (${sim.mode})`);
        c.clean(sim, label);
        const loss = speed * seconds - (sim.forward - from);
        if (loss > worstLoss) {
          worstLoss = loss;
          worstCase = label;
        }
      }
    }
  }
  c.expect(worstLoss <= 2.0, `a jump on the stairs lost ${num(worstLoss, 2)} m against running up (${worstCase})`);
  c.note(`${runs} jumps on six flights at 60 / 120 / 240 Hz: no bonk, at most ${num(worstLoss, 2)} m lost against running up (${worstCase})`);
});

test('27.3 wall skin: a tick that ends inside the skin of an edge is not a collision', (c) => {
  const skin = 5e-4;
  let runs = 0;
  // In the air: an edge 0.1 m above the feet, falling at 3 m/s, the hull front one tick of travel
  // plus a hair away from the face.
  for (const dt of [1 / 60, DT, 1 / 240]) {
    for (const [speed, keys] of [[T.RUN_SPEED, RUN], [T.SPRINT_SPEED, SPRINT]] as const) {
      for (let i = -1; i <= 60; i++) {
        // The first one ends its tick on the face itself, to the last bit.
        const offset = i < 0 ? 0 : -2e-4 + i * 1.5e-5;
        const sim = new Sim(ledgeArena(NORTH, 0.6), { r: 0, y: 0.5, f: 10 - HW - speed * dt - offset }, NORTH, dt);
        sim.pinnedFlow = 0;
        sim.setVelocity(0, -3, speed);
        for (let k = 0; k < 4; k++) sim.step(keys);
        runs++;
        const label = `air step at ${num(speed, 1)} m/s, ${Math.round(1 / dt)} Hz, ${(offset * 1e3).toFixed(3)} mm beyond one tick of travel`;
        c.expect(sim.count('bonk') === 0 && sim.speed >= speed - 1e-6, `${label}: stopped (${num(sim.speed, 2)} m/s, ${sim.count('bonk')} bonk)`);
        c.expect(sim.count('airStep') === 1 && sim.state.grounded && sim.y === 0.6, `${label}: ${sim.count('airStep')} air steps, height ${num(sim.y, 3)}`);
        c.clean(sim, label);
      }
    }
  }
  // On the ground: the plain move into a riser falls short of its full length by a hair.
  for (const height of [1e-7, 0.2, 0.4]) {
    for (let i = 0; i <= 40; i++) {
      const short = i * 5e-7;
      const sim = new Sim(ledgeArena(NORTH, height), { r: 0, y: 0, f: 10 - HW - T.SPRINT_SPEED * DT - (skin - short) }, NORTH);
      sim.pinnedFlow = 0;
      sim.setVelocity(0, 0, T.SPRINT_SPEED);
      for (let k = 0; k < 4; k++) sim.step(SPRINT);
      runs++;
      const label = `step up ${height} m, move cut short by ${(short * 1e6).toFixed(1)} um`;
      c.expect(sim.count('bonk') === 0 && sim.speed >= T.SPRINT_SPEED - 1e-6 && sim.y === height, `${label}: ${num(sim.speed, 2)} m/s at height ${num(sim.y, 3)}`);
      c.clean(sim, label);
    }
  }
  c.note(`${runs} single approaches whose tick ends within ${skin * 1e3} mm of the face: all stepped at full speed`);
});

test('27.4 seams: a wall or a kerb cut into flush boxes behaves exactly like one box', (c) => {
  let runs = 0;
  let differing = 0;
  let firstDifference = '';
  const sliding: Keys = { forward: 1, sprint: true, slide: true };
  for (const height of [4, 0.2, 1e-7]) {
    const whole = [roof(NORTH, -40, -40, 40, 40), NORTH.solid(-36, 0, 5, 36, height, 12)];
    const cut = [roof(NORTH, -40, -40, 40, 40)];
    for (let r = -36; r < 36; r++) cut.push(NORTH.solid(r, 0, 5, r + 1, height, 12));
    for (const dt of [1 / 60, DT, 1 / 240]) {
      for (const [mode, keys] of [['sprint', SPRINT], ['jump', SPRINT_JUMP], ['slide', sliding]] as const) {
        for (const degrees of [10, 40, 70, 85]) {
          for (const offset of [0, 0.31, 0.67]) {
            const sims = [whole, cut].map((solids) => {
              const sim = new Sim(solids, { r: -25 + offset, y: 0, f: 5 - HW - 1 }, NORTH, dt);
              sim.pinnedFlow = 0;
              sim.look(degrees);
              sim.setVelocity(T.SPRINT_SPEED * Math.sin(degrees * DEG2RAD), 0, T.SPRINT_SPEED * Math.cos(degrees * DEG2RAD));
              return sim;
            });
            runs++;
            const label = `${height} m face, ${mode} at ${degrees} degrees, offset ${offset} m, ${Math.round(1 / dt)} Hz`;
            let same = true;
            for (let i = 0; i < 2.5 / dt && same; i++) {
              for (const sim of sims) sim.step(keys);
              const a = sims[0].state;
              const b = sims[1].state;
              same = a.pos.x === b.pos.x && a.pos.y === b.pos.y && a.pos.z === b.pos.z && a.vel.x === b.vel.x && a.vel.z === b.vel.z && a.mode === b.mode;
              if (!same && firstDifference === '') {
                firstDifference = `${label}, tick ${i + 1}: one box (${num(a.pos.x, 4)}, ${num(a.pos.y, 4)}, ${num(a.pos.z, 4)}) ${a.mode}, cut (${num(b.pos.x, 4)}, ${num(b.pos.y, 4)}, ${num(b.pos.z, 4)}) ${b.mode}`;
              }
            }
            if (!same) differing++;
            if (height <= T.STEP_HEIGHT) c.expect(sims[1].count('bonk') === 0, `${label}: bonk at a kerb built from flush boxes`);
            c.clean(sims[1], label);
          }
        }
      }
    }
  }
  c.expect(differing === 0, `${differing} of ${runs} runs differ between one box and flush boxes; first: ${firstDifference}`);
  c.note(`${runs} runs along and onto a face (sprint, jump, slide; 10 .. 85 degrees; 60 / 120 / 240 Hz): tick for tick identical with the face as one box or as flush 1 m boxes`);
});

test('27.5 wall kicks never build speed: one long wall, and a corridor', (c) => {
  // The fastest wall jump a run-up can set up: off a wall met at the highest speed the ground gives.
  const limit = Math.hypot(Math.max(T.SPRINT_SPEED + T.FLOW_BONUS_SPEED, T.SLIDE_BOOST_MAX_SPEED), T.WALLJUMP_PUSH);
  const steering = 0.7 * T.AIR_ACCEL;
  let fastest = 0;
  let kicks = 0;
  for (const corridor of [false, true]) {
    const face = corridor ? 1.5 : 1;
    const solids = corridor
      ? [roof(NORTH, -1.5, -60, 1.5, 1500), NORTH.solid(1.5, -5, -60, 2.1, 80, 1500), NORTH.solid(-2.1, -5, -60, -1.5, 80, 1500)]
      : [roof(NORTH, -60, -60, 1, 1500), NORTH.solid(1, -5, -60, 1.6, 80, 1500)];
    const sim = new Sim(solids, { r: face - HW - 0.2, y: 0, f: -40 }, NORTH);
    sim.runUntil(() => sim.speed > T.SPRINT_SPEED - 0.01, 3, SPRINT);
    // Jump is hammered: a hop on every landing and a kick as soon as a wall run accepts one (at
    // once, or when the double-tap guard that follows a hop is over). The
    // strafe keys bring the body back to the wall (to the other one, in the corridor) just fast
    // enough to arrive running along it.
    let side = 1;
    let seen = 0;
    for (let i = 0; i < 40 / DT; i++) {
      const beyond = face - HW - sim.right * side - 0.36;
      const closing = sim.velRight * side;
      const wanted = beyond > 0 ? Math.sqrt(2 * steering * beyond) + 0.15 : 0.275;
      const slack = beyond > 0 ? 0.1 : 0.225;
      const strafe = closing < wanted - slack ? side : closing > wanted + slack ? -side : 0;
      sim.step({ forward: 1, strafe, sprint: true, jump: i % 2 === 0 });
      for (; seen < sim.log.length; seen++) {
        if (corridor && sim.log[seen].event.type === 'wallJump') side = -side;
      }
    }
    const label = corridor ? 'corridor' : 'one wall';
    c.expect(sim.count('wallJump') >= 8, `${label}: only ${sim.count('wallJump')} wall jumps, the bot does not work`);
    c.expect(sim.topSpeed <= limit + 0.02, `${label}: top speed ${num(sim.topSpeed, 2)} m/s after ${sim.count('wallJump')} kicks, limit ${num(limit, 2)}`);
    c.clean(sim, label);
    fastest = Math.max(fastest, sim.topSpeed);
    kicks += sim.count('wallJump');
  }

  // One kick is what it always was: out of a full-flow sprint it adds the whole push to the speed
  // along the wall. (It comes when the double-tap guard that follows the jump is over: 28.3.)
  const single = new Sim([roof(NORTH, -60, -60, 1, 200), NORTH.solid(1, -5, -60, 1.6, 80, 200)], { r: 1 - HW - 0.2, y: 0, f: -40 }, NORTH);
  single.pinnedFlow = 1;
  single.run(2, SPRINT);
  single.step(SPRINT_JUMP);
  single.runUntil(() => single.mode === 'wallrun', 1, SPRINT);
  single.run(T.WALLJUMP_DOUBLE_TAP_GUARD, SPRINT);
  const alongWall = single.velForward;
  single.step(SPRINT_JUMP);
  c.expect(single.count('wallJump') === 1, `setup: ${single.count('wallJump')} wall jumps out of the sprint (${single.mode})`);
  c.within(alongWall, T.WALLRUN_SPEED + 0.5 * T.FLOW_BONUS_SPEED - 1e-6, T.SPRINT_SPEED + T.FLOW_BONUS_SPEED + 1e-6, 'speed along the wall before the kick, out of a full-flow sprint');
  c.within(single.speed, Math.hypot(alongWall, T.WALLJUMP_PUSH) - 0.05, limit, 'speed of a wall jump out of a full-flow sprint');
  c.clean(single, 'single kick');
  c.note(`${kicks} wall kicks in 80 s of kick, steer back, hop: top speed ${num(fastest, 2)} m/s (limit ${num(limit, 2)}); one kick out of a full-flow sprint leaves at ${num(single.speed, 2)} m/s`);
});

test('27.6 E: works while leaning on the obstacle at an angle', (c) => {
  let runs = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[5]]) {
    for (const what of ['vault', 'climb'] as const) {
      const solids = what === 'vault' ? obstacleArena(frame, 1.0, 0.6, {}, 38) : ledgeArena(frame, 1.6);
      for (const [pace, keys] of [['sprint', SPRINT], ['run', RUN]] as const) {
        for (const degrees of [15, 25, 35]) {
          for (const lean of [DT, 0.1, 0.5]) {
            const sim = new Sim(solids, { r: -6, y: 0, f: 4 }, frame);
            sim.pinnedFlow = 0;
            sim.look(degrees);
            const reached = sim.runUntil(() => 10 - (sim.forward + HW) <= 2e-3, 4, keys);
            sim.run(lean, keys);
            const hint = sim.state.interactHint;
            const tick = sim.ticks;
            sim.step({ ...keys, interact: true });
            sim.run(1.5, keys);
            runs++;
            const label = `${frame.label}, ${pace} at ${degrees} degrees, E ${num(lean, 3)} s after touching the ${what === 'vault' ? 'block' : '1.6 m ledge'}`;
            c.expect(reached, `${label}: never reached it`);
            if (lean >= 4 * DT) c.expect(hint === what, `${label}: hint '${hint}'`);
            const done = what === 'vault' ? sim.count('vault', tick) === 1 && sim.forward > 10.6 + HW : sim.count('mantle', tick) === 1 && sim.y === 1.6;
            c.expect(done, `${label}: E did nothing (forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)})`);
            c.clean(sim, label);
          }
        }
      }
    }
  }
  c.note(`${runs} presses while sliding along a block or a ledge at 15 .. 35 degrees (run and sprint, up to 0.5 s after contact): all vault or climb, and the hint says so`);
});

test('27.7 E: a jump followed by E within coyote time still vaults', (c) => {
  let runs = 0;
  for (const [distance, delays] of [[0.8, [2, 4]], [1.2, [2, 5, 9]], [1.5, [2, 5, 9]]] as const) {
    for (const delay of delays) {
      const sim = new Sim(obstacleArena(NORTH, 1.0, 0.6), { r: 0, y: 0, f: 0 }, NORTH);
      sim.pinnedFlow = 0;
      sim.runUntil(() => 10 - (sim.forward + HW) <= distance, 4, SPRINT);
      const tick = sim.ticks;
      for (let i = 0; i < delay; i++) sim.step(SPRINT_JUMP);
      const hint = sim.state.interactHint;
      sim.step({ ...SPRINT_JUMP, interact: true });
      sim.run(1.2, SPRINT_JUMP);
      runs++;
      const label = `jump ${distance} m before the block, E ${delay} ticks later`;
      c.expect(
        sim.count('vault', tick) === 1 && sim.count('bonk', tick) === 0 && sim.count('mantle', tick) === 0,
        `${label}: ${sim.count('vault', tick)} vaults, ${sim.count('mantle', tick)} mantles, ${sim.count('bonk', tick)} bonks`,
      );
      c.expect(sim.forward > 10.6 + HW && sim.speed >= T.VAULT_EXIT_MIN_SPEED - 1e-6, `${label}: ended at forward ${num(sim.forward, 2)} with ${num(sim.speed, 2)} m/s`);
      if (delay >= 4) c.expect(hint === 'vault', `${label}: hint '${hint}' before the press`);
      c.clean(sim, label);
    }
  }
  c.note(`${runs} presses of E 2 .. 9 ticks after Space at a 1.0 m block: all vault (heights are measured from the take-off, see 14.8 for the taller wall)`);
});

test('27.8 stand up: a slide flush along a wall under a 5 cm board stands up and jumps', (c) => {
  const sliding: Keys = { forward: 1, sprint: true, slide: true };
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[6]]) {
    // A wall on the right with a board on it, 5 cm proud, from 0.9 m to 2.1 m above the floor.
    const solids = [roof(frame, -20, -40, 20, 80), frame.solid(1, 0, -40, 1.6, 6, 80), frame.solid(0.95, 0.9, -1, 1, 2.1, 30)];
    const approach = (): Sim => {
      const sim = new Sim(solids, { r: 1 - HW - 0.01, y: 0, f: -14 }, frame);
      sim.pinnedFlow = 0;
      sim.look(4);
      sim.runUntil(() => sim.forward >= -4, 4, SPRINT);
      return sim;
    };
    const slider = approach();
    slider.run(0.6, sliding);
    c.expect(
      slider.mode === 'slide' && slider.forward > -1 + HW && slider.right > 1 - HW - 2e-3,
      `${frame.label}: setup: ${slider.mode} at forward ${num(slider.forward, 2)}, right ${num(slider.right, 4)}`,
    );
    slider.run(3 * DT, SPRINT);
    c.expect(slider.mode === 'ground' && slider.state.hullHeight === T.HULL_HEIGHT, `${frame.label}: still in ${slider.mode} three ticks after letting go of slide under the board`);
    c.within(1 - HW - slider.right, 0.05, 0.052, `${frame.label}: distance from the wall after standing up`);
    slider.run(1, SPRINT);
    c.clean(slider, `${frame.label} stand up`);

    const jumper = approach();
    jumper.run(0.5, sliding);
    const tick = jumper.ticks;
    jumper.step({ ...sliding, jump: true });
    c.expect(jumper.count('jump', tick) === 1 && jumper.mode === 'air', `${frame.label}: no jump out of a slide under the board (${jumper.mode})`);
    jumper.run(1, SPRINT);
    c.clean(jumper, `${frame.label} jump`);
  }
  c.note('letting go of slide stands up within 3 ticks, 5 cm aside; jump works on the first press');
});

test('27.9 crouch: letting go of slide under a low ceiling is not faster than holding it', (c) => {
  const sliding: Keys = { forward: 1, sprint: true, slide: true };
  const through = (hold: boolean): { time: number; sim: Sim } => {
    const sim = new Sim(lowCeilingArena(NORTH, 10, 22, 1.0), { r: 0, y: 0, f: 0 }, NORTH);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= 8.5, 4, SPRINT);
    sim.run(0.35, sliding);
    const start = sim.time;
    sim.runUntil(() => sim.forward - HW >= 22, 12, hold ? sliding : SPRINT);
    return { time: sim.time - start, sim };
  };
  const held = through(true);
  const tapped = through(false);
  c.expect(tapped.time >= held.time - 0.03, `letting go: ${num(tapped.time, 2)} s under the ceiling, holding: ${num(held.time, 2)} s`);
  c.expect(held.sim.forward - HW >= 22 && tapped.sim.forward - HW >= 22, 'did not come out from under the ceiling');
  c.clean(held.sim, 'held');
  c.clean(tapped.sim, 'tapped');
  c.note(`12 m ceiling: ${num(held.time, 2)} s with slide held, ${num(tapped.time, 2)} s after letting go`);
});

test('27.10 wall run: never starts on the last moment of a wall', (c) => {
  let started = 0;
  let shortest = Infinity;
  for (let distance = 0.2; distance <= 1.0; distance += 0.01) {
    const sim = new Sim([roof(NORTH, -20, -40, 20, 40), NORTH.solid(1, 0, -30, 1.6, 6, 0)], { r: 1 - HW - 0.2, y: 0, f: -8 }, NORTH);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= -distance, 4, RUN);
    sim.step({ forward: 1, jump: true });
    sim.run(0.8, RUN);
    let startTick = -1;
    for (const entry of sim.log) {
      if (entry.event.type === 'wallRunStart') startTick = entry.tick;
      if (entry.event.type !== 'wallRunEnd' || startTick < 0) continue;
      started++;
      shortest = Math.min(shortest, entry.tick - startTick);
      c.expect(entry.tick - startTick >= 3, `jump ${num(distance, 2)} m before the end of the wall: a wall run of ${entry.tick - startTick} ticks (${entry.event.reason})`);
      startTick = -1;
    }
    c.clean(sim, `jump ${num(distance, 2)} m before the end of the wall`);
  }
  c.expect(started >= 10, `only ${started} wall runs started: the setup does not reach the wall`);
  c.note(`81 tap jumps 0.2 .. 1.0 m before the end of a wall: ${started} wall runs, the shortest ${shortest} ticks`);
});

test('27.11 landing: a hard landing costs flow even when it is rolled out', (c) => {
  const drop = (keys: Keys): { sim: Sim; before: number } => {
    const sim = new Sim([roof(NORTH, -8, -40, 8, 0), roof(NORTH, -8, 0, 8, 80, -8)], { r: 0, y: 0, f: -12 }, NORTH);
    sim.pinnedFlow = 0.8;
    sim.runUntil(() => !sim.state.grounded, 6, SPRINT);
    sim.pinnedFlow = null;
    const before = sim.speed;
    sim.runUntil(() => sim.state.grounded, 4, keys);
    return { sim, before };
  };
  const plain = drop(SPRINT);
  const rolled = drop({ forward: 1, sprint: true, slide: true });
  const land = rolled.sim.first('land');
  c.expect(land !== undefined && land.severity === 'hard' && land.intoSlide, `setup: landing ${land?.severity}, intoSlide ${land?.intoSlide}`);
  c.expect(rolled.sim.speed >= rolled.before - 1e-6, `the roll lost speed: ${num(rolled.before, 2)} -> ${num(rolled.sim.speed, 2)} m/s`);
  const expected = 0.8 - T.FLOW_LOSS_HARD_LANDING + T.FLOW_GAIN_SLIDE;
  c.within(rolled.sim.state.flow, expected - 1e-9, expected + T.FLOW_BUILD_RATE * DT + 1e-9, 'flow after a rolled hard landing');
  c.within(plain.sim.state.flow, 0.8 - T.FLOW_LOSS_HARD_LANDING - T.FLOW_DECAY_RATE * DT - 1e-9, 0.8 - T.FLOW_LOSS_HARD_LANDING + 1e-9, 'flow after a plain hard landing');
  c.clean(plain.sim, 'plain');
  c.clean(rolled.sim, 'rolled');
  c.note(`8 m drop at flow 0.80: plain ${num(plain.sim.state.flow, 2)} and ${num(plain.sim.speed, 1)} m/s, rolled ${num(rolled.sim.state.flow, 2)} and ${num(rolled.sim.speed, 1)} m/s`);
});

test('27.12 E: a ledge just too high to walk up can be climbed', (c) => {
  for (const height of [0.402, 0.405, 0.41, 0.42, 0.5]) {
    const sim = new Sim(ledgeArena(NORTH, height), { r: 0, y: 0, f: 10 - HW - 0.2 }, NORTH);
    sim.run(0.5, RUN);
    c.expect(sim.y === 0, `${height} m ledge: walked up to ${num(sim.y, 3)}`);
    sim.run(0.1);
    const hint = sim.state.interactHint;
    sim.step({ interact: true });
    sim.run(1);
    c.expect(hint === 'climb', `${height} m ledge: hint '${hint}'`);
    c.expect(sim.count('mantle') === 1 && sim.state.grounded && sim.y === height, `${height} m ledge: ${sim.count('mantle')} mantles, ended at height ${num(sim.y, 3)}`);
    c.clean(sim, `${height} m ledge`);
  }
  c.note('0.402 .. 0.5 m: not walked up, E climbs; nothing lies between what is walked up and what is climbed');
});

test('27.13 a tick without length changes nothing, also in the middle of a vault or a mantle', (c) => {
  const frozen = (label: string, sim: Sim): void => {
    const s = sim.state;
    const read = (): number[] => [s.pos.x, s.pos.y, s.pos.z, s.prevPos.x, s.prevPos.y, s.prevPos.z, s.vel.x, s.vel.y, s.vel.z, s.speed, s.moveProgress, s.modeTime, s.tick];
    const before = read();
    for (const dt of [0, -DT, NaN]) sim.player.step(emptyInput(), dt);
    const after = read();
    c.expect(after.every((value) => Number.isFinite(value)), `${label}: not finite after a tick without length: ${after.join(', ')}`);
    c.expect(before.every((value, i) => value === after[i]), `${label}: changed by a tick without length`);
    c.expect(sim.player.drainEvents().length === 0, `${label}: events from a tick without length`);
  };

  const vaulting = new Sim(obstacleArena(NORTH, 1.0, 0.6), { r: 0, y: 0, f: 0 }, NORTH);
  vaulting.pinnedFlow = 0;
  vaulting.runUntil(() => 10 - (vaulting.forward + HW) <= 1.2, 4, SPRINT);
  vaulting.step({ forward: 1, sprint: true, interact: true });
  vaulting.run(0.1, SPRINT);
  c.expect(vaulting.mode === 'vault', `setup: ${vaulting.mode} instead of a vault`);
  frozen('vault', vaulting);
  vaulting.run(1, SPRINT);
  c.expect(vaulting.forward > 10.6 + HW && vaulting.state.grounded, 'the vault did not finish after the ticks without length');
  c.clean(vaulting, 'vault');

  const climbing = new Sim(ledgeArena(NORTH, 2.0), { r: 0, y: 0, f: 0 }, NORTH);
  climbing.pinnedFlow = 0;
  climbing.runUntil(() => 10 - (climbing.forward + HW) <= 1.0, 4, SPRINT);
  climbing.runUntil(() => climbing.mode === 'mantle', 2, SPRINT_JUMP);
  climbing.run(0.05, SPRINT_JUMP);
  c.expect(climbing.mode === 'mantle', `setup: ${climbing.mode} instead of a mantle`);
  frozen('mantle', climbing);
  climbing.run(1.5, SPRINT);
  c.expect(climbing.state.grounded && climbing.y === 2.0, 'the mantle did not finish after the ticks without length');
  c.clean(climbing, 'mantle');

  const running = sprinter();
  running.run(1, SPRINT);
  frozen('sprint', running);
  running.run(0.2, SPRINT);
  c.clean(running, 'sprint');
  c.note('dt 0, negative and NaN leave position, velocity, progress and tick untouched in a vault, a mantle and a sprint');
});

test('27.14 collision world: a ray from a position that is not a number hits nothing', (c) => {
  const solids = ledgeArena(NORTH, 1);
  solids.forEach((s, index) => (s.id = index));
  const world = new CollisionWorld(solids);
  c.expect(world.raycast(0, 5, 0, 0, -1, 0, 10) !== null, 'setup: a ray straight down missed the floor');
  for (const [x, y, z] of [[NaN, 1, 0], [0, NaN, 0], [0, 1, NaN], [NaN, NaN, NaN]]) {
    c.expect(world.raycast(x, y, z, 1, 0, 0, 10) === null, `a ray from (${x}, ${y}, ${z}) returned a hit`);
    c.expect(world.raycast(x, y, z, 0, -1, 0, 10) === null, `a ray down from (${x}, ${y}, ${z}) returned a hit`);
  }
  c.note('returns null at once instead of walking the grid forever');
});

test('27.15 collision world: the per-tick query reuses its array and never clears it', (c) => {
  const solids = ledgeArena(NORTH, 1);
  solids.forEach((s, index) => (s.id = index));
  const world = new CollisionWorld(solids);
  const out: Solid[] = [];
  const both = world.collectBounds(-1, -1, -11, 1, 2, -9, out);
  c.expect(both === 2 && out.length === 2 && out.includes(solids[0]) && out.includes(solids[1]), `a box across the riser found ${both} solids`);
  const none = world.collectBounds(-1, 50, -11, 1, 60, -9, out);
  c.expect(none === 0 && out.length === 2, `an empty result returned ${none} and left the array at length ${out.length}`);
  const one = world.collectBounds(-1, -1, 5, 1, 2, 6, out);
  c.expect(one === 1 && out[0] === solids[0] && out.length === 2, `a box over the lower roof found ${one} solids`);
  // The convenience form still returns exactly the overlapping solids.
  const listed = world.queryBounds(-1, 50, -11, 1, 60, -9, out);
  c.expect(listed === out && out.length === 0, 'queryBounds did not clear its output array');
  c.note('collectBounds returns the count and only ever grows the array; queryBounds / queryBox still return an exact list');
});

test('27.16 mantle: coming down at a step that can be walked up lands and walks up', (c) => {
  let runs = 0;
  for (const height of [0.31, 0.35, 0.4]) {
    // The feet touch down 0.65 m ahead: on the step (close up), in front of it (far out), or a
    // moment after the hull has reached its riser (in between, the band a grab used to take).
    for (let k = 0; k <= 40; k++) {
      const distance = 0.05 + k * 0.025;
      const sim = new Sim(ledgeArena(NORTH, height), { r: 0, y: 0.5, f: 10 - HW - distance }, NORTH);
      sim.pinnedFlow = 0;
      sim.setVelocity(0, -5, T.SPRINT_SPEED);
      let slowest = Infinity;
      for (let i = 0; i < 0.6 / DT; i++) {
        sim.step(SPRINT);
        slowest = Math.min(slowest, sim.speed);
      }
      runs++;
      const label = `${height} m step, coming down ${num(distance, 3)} m before it`;
      c.expect(
        sim.count('mantle') === 0 && sim.count('land') === 1 && sim.count('bonk') === 0,
        `${label}: ${sim.count('mantle')} mantles, ${sim.count('land')} landings, ${sim.count('bonk')} bonks`,
      );
      c.expect(sim.state.grounded && sim.y === height && slowest >= T.SPRINT_SPEED - 1e-6, `${label}: ended at height ${num(sim.y, 2)}, slowest ${num(slowest, 2)} m/s`);
      c.clean(sim, label);
    }
  }
  c.note(`${runs} touchdowns, from 0.6 m onto a step of 0.31 .. 0.4 m to 0.4 m short of it: landed and walked up at full speed, no grab, no bonk`);
});

test('27.17 steps: a floor seam inside a duct with a millimetre of headroom is crossed', (c) => {
  const sliding: Keys = { forward: 1, sprint: true, slide: true };
  for (const seam of [1e-12, 1e-7, 2e-4]) {
    const solids = [roof(NORTH, -10, -30, 10, 11.5), roof(NORTH, -10, 11.5, 10, 60, seam), NORTH.solid(-10, 0.901, 10, 10, 2, 13)];
    const sim = new Sim(solids, { r: 0, y: 0, f: 0 }, NORTH);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= 7.5, 4, SPRINT);
    const out = sim.runUntil(() => sim.forward - HW > 13, 6, sliding);
    c.expect(out, `seam of ${seam} m under 0.901 m of clearance: stopped at forward ${num(sim.forward, 3)} in ${sim.mode}`);
    c.clean(sim, `seam of ${seam} m`);
  }
  c.note('a 3 m duct with 0.901 m clearance and a floor seam of 1e-12 .. 2e-4 m half-way in is slid through');
});

test('27.18 E: a wall with a kerb along its foot is climbed from the floor', (c) => {
  let runs = 0;
  for (const [kerbHeight, kerbDepth] of [[0.001, 0.3], [0.05, 0.6], [0.1, 0.1], [0.2, 0.15], [0.3, 0.25], [0.4, 0.29]] as const) {
    for (const pace of ['standing', 'sprinting'] as const) {
      // A 1.6 m ledge with a kerb along the foot of its face, no deeper than the body is wide.
      const kerb = NORTH.solid(-40, 0, 10 - kerbDepth, 40, kerbHeight, 10);
      const sim = new Sim(ledgeArena(NORTH, 1.6, {}, [kerb]), { r: 0, y: 0, f: pace === 'standing' ? 10 - kerbDepth - HW - 0.05 : 2 }, NORTH);
      sim.pinnedFlow = 0;
      if (pace === 'standing') {
        sim.run(0.1);
      } else {
        sim.runUntil(() => 10 - (sim.forward + HW) <= 1.0, 4, SPRINT);
      }
      const label = `${kerbHeight} m kerb, ${kerbDepth} m deep, ${pace}`;
      c.expect(sim.y === 0 && sim.count('bonk') === 0, `${label}: setup: the body is not on the floor in front of the kerb (height ${num(sim.y, 2)})`);
      const hint = sim.state.interactHint;
      const keys = pace === 'standing' ? IDLE : SPRINT;
      sim.step({ ...keys, interact: true });
      sim.run(1.2, keys);
      runs++;
      c.expect(hint === 'climb', `${label}: hint '${hint}'`);
      c.expect(
        sim.count('mantle') === 1 && sim.count('bonk') === 0 && sim.y === 1.6,
        `${label}: ${sim.count('mantle')} mantles, ${sim.count('bonk')} bonks, ended at height ${num(sim.y, 2)}`,
      );
      c.clean(sim, label);
    }
  }
  c.note(`${runs} presses in front of a 1.6 m ledge with a kerb of 0.001 .. 0.4 m along its foot (0.1 .. 0.6 m deep), standing in front of it and sprinting in: all climb`);
});

test('27.19 corner of a kerb: what the feet can step onto is stepped onto, not slipped around', (c) => {
  let runs = 0;
  // A raised block ahead on the right; the hull overlaps its width by `clip`, less than the corner
  // slip forgives. Returns the largest sideways displacement on the way past its corner.
  const pass = (height: number, clip: number, dt: number, beam: boolean): { sim: Sim; sideways: number; slowest: number } => {
    const solids = [roof(NORTH, -20, -20, 20, 40), NORTH.solid(0, 0, 10, 20, height, 40)];
    if (beam) solids.push(NORTH.solid(-20, 1.85, 9, 20, 2.5, 12));
    const sim = new Sim(solids, { r: clip - HW, y: 0, f: 8 }, NORTH, dt);
    sim.pinnedFlow = 0;
    sim.setVelocity(0, 0, T.SPRINT_SPEED);
    let sideways = 0;
    let slowest = Infinity;
    for (let i = 0; i < 0.4 / dt; i++) {
      sim.step(SPRINT);
      sideways = Math.max(sideways, Math.abs(sim.right - (clip - HW)));
      slowest = Math.min(slowest, sim.speed);
    }
    runs++;
    return { sim, sideways, slowest };
  };
  for (const dt of [1 / 60, DT, 1 / 240]) {
    for (const clip of [0.005, 0.02, 0.05, 0.079]) {
      for (const height of [1e-7, 0.05, 0.2, 0.4]) {
        const { sim, sideways, slowest } = pass(height, clip, dt, false);
        const label = `${height} m kerb clipped by ${clip * 100} cm at ${Math.round(1 / dt)} Hz`;
        c.expect(sideways <= 1e-9, `${label}: shoved ${num(sideways * 100, 2)} cm to the side`);
        c.expect(
          sim.y === height && slowest >= T.SPRINT_SPEED - 1e-6 && sim.count('bonk') === 0,
          `${label}: ended at height ${sim.y}, slowest ${num(slowest, 2)} m/s, ${sim.count('bonk')} bonks`,
        );
        c.clean(sim, label);
      }
      // A corner that cannot be stepped onto is slipped around as before: too high, or low enough
      // but under a beam that leaves the standing body no room to rise.
      for (const [height, beam] of [[0.45, false], [1.0, false], [0.3, true]] as const) {
        const { sim, sideways, slowest } = pass(height, clip, dt, beam);
        const label = `${height} m block${beam ? ' under a beam' : ''} clipped by ${clip * 100} cm at ${Math.round(1 / dt)} Hz`;
        c.within(sideways, clip, clip + 2e-3, `${label}: sideways slip`);
        c.expect(
          sim.y === 0 && slowest >= T.SPRINT_SPEED - 1e-6 && sim.count('bonk') === 0,
          `${label}: ended at height ${sim.y}, slowest ${num(slowest, 2)} m/s, ${sim.count('bonk')} bonks`,
        );
        c.clean(sim, label);
      }
    }
  }
  c.note(`${runs} sprints past a corner clipped by 0.5 .. 7.9 cm: kerbs of 0 .. 0.4 m are stepped onto without a sideways shove; a 0.45 m or 1 m block, and a kerb under a beam, are slipped around`);
});

test('27.20 corner slip: leaning on a wall while passing its end never throws the hull ahead', (c) => {
  let runs = 0;
  let worst = 0;
  for (const dt of [1 / 60, DT, 1 / 240]) {
    for (const [mode, keys] of [['jump', SPRINT_JUMP], ['slide', { forward: 1, sprint: true, slide: true }]] as const) {
      for (const degrees of [5, 20, 45, 80]) {
        for (let phase = 0; phase < 6; phase++) {
          // A wall on the right that ends at forward 10. The body moves along it, touching it,
          // with the view (and so the push of the keys) turned into it.
          const solids = [roof(NORTH, -20, -40, 20, 60), NORTH.solid(1, 0, -40, 1.6, 4, 10, { wallRun: false })];
          const sim = new Sim(solids, { r: 1 - HW - 5e-4, y: 0, f: 8 - phase * 0.013 }, NORTH, dt);
          sim.pinnedFlow = 0;
          sim.look(degrees);
          sim.setVelocity(0, 0, T.SPRINT_SPEED);
          const label = `${mode} along the wall, view ${degrees} degrees into it, ${Math.round(1 / dt)} Hz, phase ${phase}`;
          for (let i = 0; i < 0.5 / dt; i++) {
            const from = sim.forward;
            const speed = sim.speed;
            sim.step(keys);
            const excess = sim.forward - from - Math.max(speed, sim.speed) * dt;
            worst = Math.max(worst, excess);
            c.expect(excess <= 1e-6, `${label}: moved ${num((sim.forward - from) * 100, 2)} cm ahead in a tick at ${num(sim.speed, 2)} m/s (forward ${num(sim.forward, 3)})`);
          }
          runs++;
          c.expect(sim.forward > 10 + HW, `${label}: did not pass the end of the wall (forward ${num(sim.forward, 2)})`);
          c.clean(sim, label);
        }
      }
    }
  }
  c.note(`${runs} passes of the end of a wall in a jump or a slide, pushing into the wall at 5 .. 80 degrees: no tick moves further than its speed allows (worst excess ${(Math.max(0, worst) * 1e3).toFixed(4)} mm)`);
});

// ---------------------------------------------------------------------------------------------
// 28. Regressions from the whole-game review
// ---------------------------------------------------------------------------------------------

test('28.1 wall run: starts with the view a few degrees off the wall on the away side', (c) => {
  // As at a void on the course: the hull touches the wall during the run-up, the player looks at
  // where the run will land shortly before the jump, and the run-up follows the view. `lead` is
  // how far before the press the view turns away.
  let runs = 0;
  let widest = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[1]!, HEADINGS_AND_MIRRORS[6]!, HEADINGS_AND_MIRRORS[7]!]) {
    for (const flow of [0, 1]) {
      for (const degrees of [0, 4, 8, 12]) {
        for (const lead of [0.35, 1.0]) {
          const sim = new Sim(wallGapArena(frame), { r: 1 - HW - 0.002, y: 0, f: -14 }, frame);
          sim.pinnedFlow = flow;
          sim.runUntil(() => sim.forward >= -0.5 - lead, 6, SPRINT);
          sim.look(-degrees);
          sim.runUntil(() => sim.forward >= -0.5, 2, SPRINT);
          let jumpTicks = Math.round(0.25 / DT);
          let awayAtStart = NaN;
          for (let i = 0; i < 4 / DT; i++) {
            const away = Math.atan2(-sim.velRight, sim.velForward) / DEG2RAD;
            sim.step(jumpTicks-- > 0 ? SPRINT_JUMP : SPRINT);
            if (Number.isNaN(awayAtStart) && sim.count('wallRunStart') === 1) awayAtStart = away;
            if ((sim.state.grounded && sim.forward > 5) || sim.y < -20) break;
          }
          const label = `${frame.label}, flow ${flow}, view ${degrees} degrees off the wall ${lead} m before the press`;
          runs++;
          if (!c.expect(sim.count('wallRunStart') === 1, `${label}: ${sim.count('wallRunStart')} wall runs (ended ${sim.mode} at forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)})`)) continue;
          c.expect(sim.state.grounded && sim.y === 0 && sim.forward >= 10 - HW, `${label}: did not cross (forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}, ${sim.mode})`);
          c.expect(sim.count('wallJump') === 0 && sim.count('bonk') === 0, `${label}: ${sim.count('wallJump')} wall jumps, ${sim.count('bonk')} bonks`);
          c.clean(sim, label);
          widest = Math.max(widest, awayAtStart);
        }
      }
    }
  }
  c.expect(widest > 8, `setup: the body never left the wall at more than ${num(widest, 1)} degrees when a run started`);

  // The limit itself is an angle of travel, the same at any pace: a body in the air beside the
  // wall attaches while it leaves the wall at up to WALLRUN_MAX_AWAY_ANGLE_DEG, and not beyond.
  // (The velocity is set by hand here: the angle is the one thing under test.)
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[5]!]) {
    for (const speed of [T.WALLRUN_MIN_SPEED + 0.5, T.SPRINT_SPEED, T.SPRINT_SPEED + T.FLOW_BONUS_SPEED]) {
      for (const offset of [-3, -1, 1, 3, 10]) {
        const radians = (T.WALLRUN_MAX_AWAY_ANGLE_DEG + offset) * DEG2RAD;
        const sim = new Sim(wallOverVoidArena(frame), { r: 1 - HW - 0.1, y: 1, f: 20 }, frame);
        sim.run(T.WALLRUN_MIN_AIR_TIME + DT, IDLE);
        sim.setVelocity(-speed * Math.sin(radians), 0, speed * Math.cos(radians));
        sim.step(SPRINT);
        const label = `${frame.label}: leaving the wall at ${T.WALLRUN_MAX_AWAY_ANGLE_DEG + offset} degrees and ${num(speed, 1)} m/s`;
        c.expect((sim.mode === 'wallrun') === offset < 0, `${label}: ${sim.mode}`);
        c.clean(sim, label);
      }
    }
  }
  // A wall jump leaves at a wider angle than that at every speed a run-up can give it.
  const fastest = Math.hypot(Math.max(T.SPRINT_SPEED + T.FLOW_BONUS_SPEED, T.SLIDE_BOOST_MAX_SPEED), T.WALLJUMP_PUSH);
  const kickAngle = Math.atan2(T.WALLJUMP_PUSH, fastest) / DEG2RAD;
  c.expect(kickAngle > T.WALLRUN_MAX_AWAY_ANGLE_DEG + 5, `a wall jump can leave at ${num(kickAngle, 1)} degrees, too close to the away angle of ${T.WALLRUN_MAX_AWAY_ANGLE_DEG}`);
  c.note(`${runs} take-offs with the view 0 .. 12 degrees off the wall, turned 0.35 or 1.0 m before the press: all run the wall and cross 10 m (leaving it at up to ${num(widest, 1)} degrees); the limit is ${T.WALLRUN_MAX_AWAY_ANGLE_DEG} degrees of travel at any pace (a wall jump leaves at ${num(kickAngle, 1)} or more)`);
});

test('28.2 slide: a key kept down is honoured when the slide runs out, after a pull-up and after a vault', (c) => {
  const SLIDING: Keys = { forward: 1, sprint: true, slide: true };
  const notes: string[] = [];
  for (const frame of HEADINGS) {
    // Two low beams 12 m apart, as two ducts on the course. The key goes down before the first
    // and stays down: the slide runs out between them and the body goes on low, never upright.
    for (const flow of [0, 1]) {
      const solids = [roof(frame, -10, -30, 10, 120), frame.solid(-10, 1.0, 10, 10, 2.0, 13), frame.solid(-10, 1.0, 22, 10, 2.0, 25)];
      const sim = new Sim(solids, { r: 0, y: 0, f: 0 }, frame);
      sim.pinnedFlow = flow;
      sim.runUntil(() => sim.forward >= 8.5, 3, SPRINT);
      const label = `${frame.label}, flow ${flow}, two beams`;
      let slowest = Infinity;
      let upright = 0;
      let slideEndedAt = NaN;
      const through = sim.runUntil(() => {
        slowest = Math.min(slowest, sim.speed);
        if (sim.state.hullHeight !== T.HULL_HEIGHT_LOW) upright++;
        if (Number.isNaN(slideEndedAt) && sim.mode !== 'slide') slideEndedAt = sim.forward;
        return sim.forward >= 26;
      }, 12, SLIDING);
      c.expect(through, `${label}: ${sim.mode} at forward ${num(sim.forward, 2)}, ${num(sim.speed, 2)} m/s, with the slide key held`);
      c.expect(slideEndedAt > 13 + HW && slideEndedAt < 22 - HW, `${label}: setup: the slide ended at ${num(slideEndedAt, 2)}, not between the beams`);
      c.expect(upright === 0, `${label}: upright for ${upright} ticks with the slide key held`);
      c.within(slowest, T.CROUCH_SPEED - 1e-6, T.SLIDE_BOOST_MAX_SPEED, `${label}: slowest speed on the way`);
      c.expect(sim.count('bonk') === 0 && sim.count('slideStart') === 1 && sim.count('slideEnd') === 1, `${label}: ${sim.count('bonk')} bonks, ${sim.count('slideStart')} slides, ${sim.count('slideEnd')} slide ends`);
      c.expect(sim.mode === 'crouch', `${label}: ${sim.mode} past the second beam with the key held`);
      sim.run(2 * DT, SPRINT);
      c.expect(sim.mode === 'ground' && sim.state.hullHeight === T.HULL_HEIGHT, `${label}: ${sim.mode} after letting go in the open`);
      c.clean(sim, label);
      if (frame === NORTH) notes.push(`flow ${flow}: slide runs out ${num(slideEndedAt - 13, 1)} m past the first beam, second beam passed at ${num(slowest, 1)} m/s or more`);
    }

    // A jump that comes up short: the far edge is caught and the body pulled up, with the slide
    // key down since the air (as for a landing roll). The pull-up ends in a slide that carries
    // under the beam behind the edge.
    {
      const gap = 6.3;
      const solids = [roof(frame, -8, -60, 8, 0), roof(frame, -8, gap, 8, gap + 60), frame.solid(-8, 1.0, gap + 3, 8, 2.0, gap + 6)];
      const sim = new Sim(solids, { r: 0, y: 0, f: -16 }, frame);
      sim.pinnedFlow = 0;
      sim.runUntil(() => sim.forward >= -0.3, 6, SPRINT);
      const label = `${frame.label}, ledge grab`;
      let upright = 0;
      let stalled = 0;
      let modeAfterPullUp = '';
      let pulledUp = false;
      for (let i = 0; i < 8 / DT && sim.forward < gap + 7; i++) {
        const wasMantle = sim.mode === 'mantle';
        sim.step({ forward: 1, sprint: true, jump: i < 30, slide: i >= 10 });
        if (wasMantle && sim.mode !== 'mantle') {
          pulledUp = true;
          modeAfterPullUp = sim.mode;
        }
        if (pulledUp) {
          if (sim.state.hullHeight !== T.HULL_HEIGHT_LOW) upright++;
          if (sim.speed < T.CROUCH_SPEED - 1e-6) stalled++;
        }
      }
      c.expect(sim.count('mantle') === 1, `${label}: setup: ${sim.count('mantle')} mantles`);
      c.expect(modeAfterPullUp === 'slide', `${label}: the pull-up ended in ${modeAfterPullUp || 'nothing'} with the slide key held`);
      c.expect(sim.forward >= gap + 7, `${label}: ${sim.mode} at forward ${num(sim.forward, 2)}, ${num(sim.speed, 2)} m/s, with the slide key held`);
      c.expect(upright === 0 && stalled === 0, `${label}: upright for ${upright} ticks, slower than a crouch for ${stalled} ticks after the pull-up`);
      c.expect(sim.count('bonk') === 0 && sim.count('slideStart') === 1, `${label}: ${sim.count('bonk')} bonks, ${sim.count('slideStart')} slides`);
      c.clean(sim, label);
    }

    // A pull-up from a standing jump has no pace for a slide: with the key down it ends crouched,
    // and stands when the key is let go.
    {
      const sim = new Sim(ledgeArena(frame, 1.6), { r: 0, y: 0, f: 10 - HW - 0.2 }, frame);
      const label = `${frame.label}, slow pull-up`;
      for (let i = 0; i < 2.5 / DT; i++) {
        sim.step({ forward: 1, jump: i < 40, slide: i >= 10 });
        if (i > 20 && sim.state.grounded) break;
      }
      c.expect(sim.count('mantle') === 1 && sim.y === 1.6, `${label}: setup: ${sim.count('mantle')} mantles, height ${num(sim.y, 2)}`);
      c.expect(sim.mode === 'crouch' && sim.count('slideStart') === 0, `${label}: ${sim.mode}, ${sim.count('slideStart')} slides, at ${num(sim.speed, 2)} m/s`);
      sim.run(2 * DT, RUN);
      c.expect(sim.mode === 'ground' && sim.state.hullHeight === T.HULL_HEIGHT, `${label}: ${sim.mode} after letting go`);
      c.clean(sim, label);
    }

    // The key goes down during a vault: the landing behind the obstacle rolls into a slide.
    {
      const sim = new Sim(obstacleArena(frame, 1.0, 0.6), { r: 0, y: 0, f: 0 }, frame);
      sim.pinnedFlow = 0;
      sim.runUntil(() => 10 - (sim.forward + HW) <= 0.5, 8, SPRINT);
      const label = `${frame.label}, vault`;
      let first = true;
      const trace = followScriptedMove(
        sim,
        () => {
          if (!first) return SLIDING;
          first = false;
          return { forward: 1, sprint: true, interact: true };
        },
        3,
        0.1,
      );
      c.expect(sim.count('vault') === 1 && trace.exit !== null, `${label}: setup: ${sim.count('vault')} vaults`);
      c.expect(sim.first('land')?.intoSlide === true && sim.mode === 'slide', `${label}: ${sim.mode} after the vault with the slide key held (land into slide: ${sim.first('land')?.intoSlide})`);
      c.clean(sim, label);
    }
  }
  c.note(`key held from before the first of two beams 12 m apart: never upright, never stopped (${notes.join('; ')}); a ledge grab with the key down ends in a slide under the beam behind the edge, a slow one crouched; a vault lands into a slide`);
});

test('28.3 wall jump: the second press of a double tap at the take-off does not kick off the wall', (c) => {
  const guard = T.WALLJUMP_DOUBLE_TAP_GUARD;
  const tap = Math.round(0.06 / DT);
  /** Sprints along the wall of a 10 m gap and taps jump; `second` is the tick of a second tap. */
  const attempt = (frame: Frame, second: number): Sim => {
    const sim = new Sim(wallGapArena(frame), { r: 1 - HW - 0.15, y: 0, f: -12 }, frame);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
    for (let i = 0; i < 4 / DT; i++) {
      sim.step({ forward: 1, sprint: true, jump: i < tap || (second >= 0 && i >= second && i < second + tap) });
      if ((sim.state.grounded && i > 20) || sim.y < -20) break;
    }
    return sim;
  };
  const crossed = (sim: Sim): boolean => sim.state.grounded && sim.y === 0 && sim.forward >= 10 - HW;
  let taps = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[5]!]) {
    const single = attempt(frame, -1);
    c.expect(single.count('wallRunStart') === 1 && crossed(single), `${frame.label}: setup: a single tap does not cross (forward ${num(single.forward, 2)}, height ${num(single.y, 2)})`);
    const lastGuarded = Math.round(guard / DT) - 1;
    for (let second = tap + 2; second <= lastGuarded; second += second < lastGuarded - 3 ? 3 : 1) {
      const sim = attempt(frame, second);
      const label = `${frame.label}: second press ${Math.round(second * DT * 1000)} ms after the first`;
      taps++;
      c.expect(sim.count('wallJump') === 0, `${label}: kicked off the wall ${num((sim.tickOf('wallJump') - sim.tickOf('wallRunStart')) * DT, 3)} s into the run`);
      c.expect(sim.count('wallRunStart') === 1 && crossed(sim), `${label}: did not cross (forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}, ${sim.mode})`);
      c.expect(sim.count('jump') === 1, `${label}: ${sim.count('jump')} jumps`);
      c.clean(sim, label);
    }
    // Once the guard is over the key is a wall jump again, on the tick it is pressed.
    const late = attempt(frame, lastGuarded + 1);
    c.expect(late.count('wallJump') === 1, `${frame.label}: ${late.count('wallJump')} wall jumps for a press ${num(guard, 2)} s after the first`);
    c.expect(late.tickOf('wallJump') - late.tickOf('jump') === lastGuarded + 1, `${frame.label}: the wall jump came ${late.tickOf('wallJump') - late.tickOf('jump')} ticks after the jump, pressed after ${lastGuarded + 1}`);
    c.clean(late, `${frame.label} late press`);

    // Only a jump off the floor arms the guard: further along a chain a kick is as prompt as ever.
    const chain = new Sim(corridorArena(frame), { r: 1.5 - HW - 0.15, y: 0, f: -12 }, frame);
    chain.pinnedFlow = 0;
    chain.runUntil(() => chain.forward >= -0.4, 6, SPRINT);
    chain.runUntil(() => chain.mode === 'wallrun', 1, SPRINT_JUMP);
    chain.run(0.4, SPRINT);
    chain.look(-35);
    chain.step(SPRINT_JUMP);
    c.expect(chain.count('wallJump') === 1, `${frame.label}: setup: ${chain.count('wallJump')} wall jumps off the first wall`);
    c.expect(chain.runUntil(() => chain.count('wallRunStart') === 2, 2, SPRINT), `${frame.label}: setup: the other wall was not reached (${chain.mode})`);
    chain.look(35);
    chain.step(SPRINT_JUMP);
    c.expect(chain.count('wallJump') === 2, `${frame.label}: a press on the first tick of the second run of a chain: ${chain.count('wallJump')} wall jumps`);
    c.clean(chain, `${frame.label} chain`);
  }
  c.note(`${taps} double taps, the second press 70 ms .. ${Math.round((guard - DT) * 1000)} ms after the first: no kick, the run crosses 10 m; a press ${num(guard, 2)} s after the first kicks at once, and so does one on the first tick of the next run of a chain`);
});

test('28.5 wall jump: a late press after the wall has caught a body that ran off the lip does not kick', (c) => {
  const guard = T.WALLJUMP_DOUBLE_TAP_GUARD;
  const tap = Math.round(0.06 / DT);
  /**
   * Sprints along the wall of a 10 m gap and off its lip without a jump; the wall catches the
   * body by itself. `press` is the tick, counted from the catch, of one tap of jump (-1: none).
   */
  const attempt = (frame: Frame, press: number): Sim => {
    const sim = new Sim(wallGapArena(frame), { r: 1 - HW - 0.15, y: 0, f: -12 }, frame);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.mode === 'wallrun' || sim.y < -20, 8, SPRINT);
    for (let i = 0; i < 4 / DT; i++) {
      sim.step({ forward: 1, sprint: true, jump: press >= 0 && i >= press && i < press + tap });
      if (sim.state.grounded || sim.y < -20) break;
    }
    return sim;
  };
  const crossed = (sim: Sim): boolean => sim.state.grounded && sim.y === 0 && sim.forward >= 10 - HW;
  let presses = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[5]!]) {
    const none = attempt(frame, -1);
    c.expect(none.count('jump') === 0 && none.count('wallRunStart') === 1 && crossed(none), `${frame.label}: setup: running off the lip beside the wall does not cross by itself (forward ${num(none.forward, 2)}, height ${num(none.y, 2)}, ${none.count('wallRunStart')} wall runs)`);
    const lastGuarded = Math.round(guard / DT) - 2;
    for (let press = 0; press <= lastGuarded; press += press < lastGuarded - 3 ? 3 : 1) {
      const sim = attempt(frame, press);
      const label = `${frame.label}: first press ${Math.round(press * DT * 1000)} ms after the catch`;
      presses++;
      c.expect(sim.count('wallJump') === 0, `${label}: kicked off the wall`);
      c.expect(sim.count('wallRunStart') === 1 && crossed(sim), `${label}: did not cross (forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}, ${sim.mode})`);
      c.clean(sim, label);
    }
    // Once the guard is over the key is a wall jump again, on the tick it is pressed.
    const late = attempt(frame, Math.round(guard / DT) + 1);
    c.expect(late.count('wallJump') === 1, `${frame.label}: ${late.count('wallJump')} wall jumps for a press just over ${num(guard, 2)} s after the catch`);
    c.clean(late, `${frame.label} late press`);
  }
  c.note(`${presses} late first presses, 0 .. ${Math.round((guard - 2 * DT) * 1000)} ms after a wall caught a body that ran off the lip: no kick, the run crosses 10 m; a press after ${num(guard, 2)} s kicks`);
});

/**
 * The first-person body is posed from the simulation's state and a camera alone, with no
 * renderer, so its one regression is proven here as well: the body is built as the game builds
 * it and every vertex of the left glove and sleeve is measured against the legs as drawn.
 */
test('28.4 body: in a slide the left hand lies on the left thigh, never inside a leg', (c) => {
  const SLIDING: Keys = { ...SPRINT, slide: true };
  const FRAME = 1 / 60;
  const TICKS_PER_FRAME = Math.round(FRAME / DT);
  /** A slide has been going for this long before it counts as settled. */
  const SETTLED_AFTER = 0.3;
  /** The glove and the sleeve keep at least this far from every leg while the arm is on show. */
  const CLEAR_BY = 0.002;
  /** A hand that rests on the thigh has some part of the glove within this distance of it. */
  const RESTS_WITHIN = 0.03;
  const EYE_RATE = 14;

  const point = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  /** How deep the deepest vertex of `part` is inside a limb, in metres; a negative depth is the gap between them. */
  const depthIn = (part: THREE.Mesh, limb: THREE.Mesh, length: number, startRadius: number, endRadius: number): number => {
    inverse.copy(limb.matrixWorld).invert();
    const positions = part.geometry.getAttribute('position');
    let deepest = -Infinity;
    for (let i = 0; i < positions.count; i++) {
      // A limb runs along its own +y from its first joint, round at both ends.
      point.fromBufferAttribute(positions, i).applyMatrix4(part.matrixWorld).applyMatrix4(inverse);
      const along = point.y / length;
      const depth =
        along < 0
          ? startRadius - point.length()
          : along > 1
            ? endRadius - Math.hypot(point.x, point.y - length, point.z)
            : startRadius + (endRadius - startRadius) * along - Math.hypot(point.x, point.z);
      if (depth > deepest) deepest = depth;
    }
    return deepest;
  };

  let shownFrames = 0;
  let settledFrames = 0;
  let deepest = -Infinity;
  let deepestAt = '';
  let restGapMin = Infinity;
  let restGapMax = -Infinity;
  let settledOpacityMin = Infinity;

  // View pitch, how far the head turns away from the line of the second slide, and the lens.
  const views: Array<[pitchDeg: number, turnDeg: number, lensDeg: number]> = [
    [0, 0, 90],
    [-17, 0, 70],
    [-34, 0, 110],
    [-69, 0, 90],
    [14, 0, 100],
    [-11, 29, 80],
    [-11, -29, 90],
  ];
  for (const [pitchDeg, turnDeg, lensDeg] of views) {
    const sim = sprinter();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(lensDeg, 16 / 9, 0.05, 500);
    const body = new PlayerBody(scene, camera);
    const parts = new Map<string, THREE.Mesh>();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) parts.set(object.name, object);
    });
    const part = (name: string): THREE.Mesh => {
      const mesh = parts.get(`body:${name}`);
      if (!mesh) throw new Error(`the body has no part called ${name}`);
      return mesh;
    };
    const glove = part('hand-left');
    const sleeve = part('forearm-left');
    const thigh = part('thigh-left');
    const limbs: Array<[string, THREE.Mesh, number, number, number]> = [
      ['left thigh', thigh, LEG.thighLength, HIP_RADIUS, KNEE_RADIUS],
      ['left shin', part('shin-left'), LEG.shinLength, KNEE_RADIUS, ANKLE_RADIUS],
      ['right thigh', part('thigh-right'), LEG.thighLength, HIP_RADIUS, KNEE_RADIUS],
      ['right shin', part('shin-right'), LEG.shinLength, KNEE_RADIUS, ANKLE_RADIUS],
    ];
    const gloveMaterial = Array.isArray(glove.material) ? glove.material[0] : glove.material;

    sim.player.addLook(0, pitchDeg * DEG2RAD);
    let eye = sim.state.eyeHeightTarget;
    let fed = 0;
    let slideTicks = 0;
    const play = (seconds: number, keys: Keys): void => {
      const count = Math.round(seconds / FRAME);
      for (let frame = 0; frame < count; frame++) {
        for (let tick = 0; tick < TICKS_PER_FRAME; tick++) {
          sim.step(keys);
          for (; fed < sim.log.length; fed++) body.onPlayerEvent(sim.log[fed].event);
          slideTicks = sim.mode === 'slide' ? slideTicks + 1 : 0;
        }
        const state = sim.state;
        eye += (state.eyeHeightTarget - eye) * (1 - Math.exp(-EYE_RATE * FRAME));
        camera.position.set(state.pos.x, state.pos.y + eye, state.pos.z);
        camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');
        body.update(state, 1, FRAME);
        scene.updateMatrixWorld(true);

        if (gloveMaterial.opacity <= 0.05) continue;
        shownFrames++;
        for (const [limbName, limb, length, startRadius, endRadius] of limbs) {
          const gloveIn = depthIn(glove, limb, length, startRadius, endRadius);
          const sleeveIn = depthIn(sleeve, limb, length, startRadius, endRadius);
          if (Math.max(gloveIn, sleeveIn) <= deepest) continue;
          deepest = Math.max(gloveIn, sleeveIn);
          deepestAt =
            `${gloveIn > sleeveIn ? 'glove' : 'sleeve'} and ${limbName}, ${sim.mode} at ${num(sim.time, 2)} s, ` +
            `arm ${num(gloveMaterial.opacity, 2)} on show, pitch ${pitchDeg}, head turned ${turnDeg}, lens ${lensDeg}`;
        }
        if (slideTicks * DT >= SETTLED_AFTER) {
          settledFrames++;
          const gap = -depthIn(glove, thigh, LEG.thighLength, HIP_RADIUS, KNEE_RADIUS);
          restGapMin = Math.min(restGapMin, gap);
          restGapMax = Math.max(restGapMax, gap);
          settledOpacityMin = Math.min(settledOpacityMin, gloveMaterial.opacity);
        }
      }
    };

    // A run-up, a short slide let go of and a sprint...
    play(1.6, SPRINT);
    play(0.6, SLIDING);
    play(0.5, SPRINT);
    // ...a slide jumped out of, and the landing after it...
    play(0.4, SLIDING);
    play(2 * FRAME, { ...SPRINT, jump: true });
    play(1.2, SPRINT);
    c.expect(sim.events('jump').length === 1, `pitch ${pitchDeg}: the slide was jumped out of once, not ${sim.events('jump').length} times`);
    // ...and a slide held, the head turned off its line, until it has run out into a crouch, and up again.
    sim.player.addLook(turnDeg * DEG2RAD, 0);
    play(1.9, SLIDING);
    c.expect(sim.mode === 'crouch', `pitch ${pitchDeg}: the held slide ends crouched, not in ${sim.mode}`);
    play(0.4, SPRINT);
    c.expect(sim.events('slideStart').length === 3, `pitch ${pitchDeg}: three slides were made, not ${sim.events('slideStart').length}`);
    c.clean(sim, `pitch ${pitchDeg}`);
    body.dispose();
  }

  c.expect(settledFrames >= 200, `only ${settledFrames} frames of settled slide were measured`);
  c.expect(
    deepest <= -CLEAR_BY,
    `the left glove or sleeve comes within ${num(-deepest * 1000, 1)} mm of a leg (negative: inside it), ${deepestAt}`,
  );
  c.expect(settledOpacityMin >= 0.99, `the left arm fades to ${num(settledOpacityMin, 2)} in a settled slide`);
  c.within(restGapMax, CLEAR_BY, RESTS_WITHIN, 'largest gap between the glove and the thigh in a settled slide (m)');
  c.note(
    `${shownFrames} frames with the left arm on show over ${views.length} views and lenses: glove and sleeve never closer than ` +
      `${num(-deepest * 1000, 1)} mm to a leg (${deepestAt}); settled in a slide the glove lies ` +
      `${num(restGapMin * 1000, 1)} .. ${num(restGapMax * 1000, 1)} mm off the thigh`,
  );
});

// ---------------------------------------------------------------------------------------------
// 29. The reach of the wall-run catch
// ---------------------------------------------------------------------------------------------

test('29.1 wall run: over a drop the wall is caught from up to WALLRUN_DETECT_DIST and the hull is drawn onto it', (c) => {
  // As at a void on the course when the line is off: the run-up is parallel to the wall but half
  // a metre and more away from it, and the view may turn to where the run lands before the press.
  // [distance between hull and wall during the run-up, degrees the view is off the wall from 1 m before the press]
  const cases: Array<[number, number]> = [
    [T.WALLRUN_CLOSE_DIST + 0.05, 0],
    [0.6, 0],
    [T.WALLRUN_DETECT_DIST - 0.05, 0],
    [0.45, 8],
    [0.55, 8],
  ];
  const drawStep = T.WALLRUN_STICK_SPEED * DT;
  let takeOffs = 0;
  let widest = 0;
  let longestDraw = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[3]!, HEADINGS_AND_MIRRORS[5]!]) {
    for (const flow of [0, 1]) {
      for (const [gap, away] of cases) {
        const sim = new Sim(wallGapArena(frame), { r: 1 - HW - gap, y: 0, f: -14 }, frame);
        sim.pinnedFlow = flow;
        sim.runUntil(() => sim.forward >= -1.4, 6, SPRINT);
        sim.look(-away);
        sim.runUntil(() => sim.forward >= -0.4, 2, SPRINT);
        let jumpTicks = Math.round(0.25 / DT);
        let gapAtCatch = NaN;
        let drawTicks = 0;
        let largestStep = 0;
        for (let i = 0; i < 4 / DT; i++) {
          const rightBefore = sim.right;
          const wasRunning = sim.mode === 'wallrun';
          sim.step(jumpTicks-- > 0 ? SPRINT_JUMP : SPRINT);
          if (sim.mode === 'wallrun') {
            if (!wasRunning && Number.isNaN(gapAtCatch)) gapAtCatch = 1 - (rightBefore + HW);
            largestStep = Math.max(largestStep, Math.abs(sim.right - rightBefore));
            if (1 - (sim.right + HW) > MAX_WALL_GAP) drawTicks++;
          }
          if ((sim.state.grounded && sim.forward > 5) || sim.y < -20) break;
        }
        const label = `${frame.label}, flow ${flow}, ${num(gap, 2)} m off the wall, view ${away} degrees off it`;
        takeOffs++;
        if (!c.expect(sim.count('wallRunStart') === 1, `${label}: ${sim.count('wallRunStart')} wall runs (ended ${sim.mode} at forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)})`)) continue;
        c.expect(sim.state.grounded && sim.y === 0 && sim.forward >= 10 - HW, `${label}: did not cross (forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}, ${sim.mode})`);
        c.expect(sim.count('wallJump') === 0 && sim.count('bonk') === 0, `${label}: ${sim.count('wallJump')} wall jumps, ${sim.count('bonk')} bonks`);
        c.within(gapAtCatch, gap - 1e-6, T.WALLRUN_DETECT_DIST + 1e-9, `${label}: distance to the wall when it was caught`);
        // Drawn onto the wall, never thrown: the stick speed a tick, and there within the time that takes.
        c.expect(largestStep <= drawStep + 1e-9, `${label}: the hull moved ${num(largestStep * 1000, 1)} mm sideways in one tick of the run, the stick speed gives ${num(drawStep * 1000, 1)}`);
        c.expect(drawTicks <= Math.ceil(gapAtCatch / drawStep) + 1, `${label}: ${drawTicks} ticks off the wall after a catch from ${num(gapAtCatch, 2)} m`);
        c.clean(sim, label);
        widest = Math.max(widest, gapAtCatch);
        longestDraw = Math.max(longestDraw, drawTicks * DT);
      }
    }
  }
  c.expect(widest > T.WALLRUN_DETECT_DIST - 0.1, `setup: no catch from further than ${num(widest, 2)} m`);

  // The same take-offs from the far end of the reach do not depend on the tick rate.
  for (const dt of [1 / 60, 1 / 240]) {
    const farEnd: Array<[number, number]> = [[T.WALLRUN_DETECT_DIST - 0.05, 0], [0.55, 8]];
    for (const [gap, away] of farEnd) {
      const sim = new Sim(wallGapArena(NORTH), { r: 1 - HW - gap, y: 0, f: -14 }, NORTH, dt);
      sim.pinnedFlow = 0;
      sim.runUntil(() => sim.forward >= -1.4, 6, SPRINT);
      sim.look(-away);
      sim.runUntil(() => sim.forward >= -0.4, 2, SPRINT);
      let jumpTicks = Math.round(0.25 / dt);
      for (let i = 0; i < 4 / dt; i++) {
        sim.step(jumpTicks-- > 0 ? SPRINT_JUMP : SPRINT);
        if ((sim.state.grounded && sim.forward > 5) || sim.y < -20) break;
      }
      const label = `${Math.round(1 / dt)} Hz, ${num(gap, 2)} m off the wall, view ${away} degrees off it`;
      c.expect(
        sim.count('wallRunStart') === 1 && sim.state.grounded && sim.y === 0 && sim.forward >= 10 - HW,
        `${label}: ${sim.count('wallRunStart')} wall runs, ended ${sim.mode} at forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}`,
      );
      c.clean(sim, label);
    }
  }
  c.note(
    `${takeOffs} take-offs ${num(T.WALLRUN_CLOSE_DIST + 0.05, 2)} .. ${num(T.WALLRUN_DETECT_DIST - 0.05, 2)} m off the wall, view along it or 8 degrees off: all catch it and cross 10 m ` +
      `(caught from up to ${num(widest, 2)} m; on the wall ${num(longestDraw, 3)} s later at most, ${num(drawStep * 1000, 0)} mm a tick); the same at 60 and 240 Hz`,
  );
  measured('wall-run catch', `${T.WALLRUN_CLOSE_DIST} m off the hull anywhere, ${T.WALLRUN_DETECT_DIST} m over a drop of ${T.WALLRUN_FAR_DROP} m or more; drawn in at ${T.WALLRUN_STICK_SPEED} m/s (${num(longestDraw, 2)} s at most)`);
});

test('29.2 wall run: over a floor the reach is the close distance; a floor 1.8 m down (the Bay) is a drop', (c) => {
  let plainJumps = 0;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[6]!]) {
    // A jump along a tall wall on a level roof: nobody asked for a wall run from further off than
    // the close distance, and a catch would only cost the jump its height.
    for (const flow of [0, 1]) {
      for (const gap of [T.WALLRUN_CLOSE_DIST - 0.05, T.WALLRUN_CLOSE_DIST + 0.05, 0.6, T.WALLRUN_DETECT_DIST - 0.05]) {
        const sim = new Sim(wallOverRoofArena(frame), { r: 1 - HW - gap, y: 0, f: -12 }, frame);
        sim.pinnedFlow = flow;
        sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
        sim.run(0.25, SPRINT_JUMP);
        let highest = sim.y;
        for (let i = 0; i < 4 / DT && !sim.state.grounded; i++) {
          sim.step(SPRINT);
          highest = Math.max(highest, sim.y);
        }
        const label = `${frame.label}, flow ${flow}, a jump ${num(gap, 2)} m off a wall on a level roof`;
        const near = gap < T.WALLRUN_CLOSE_DIST;
        c.expect(sim.count('wallRunStart') === (near ? 1 : 0), `${label}: ${sim.count('wallRunStart')} wall runs`);
        if (!near) {
          plainJumps++;
          c.within(highest, jumpApex() - 0.02, jumpApex() + 0.02, `${label}: height of the jump`);
          c.within(1 - (sim.right + HW), gap - 0.01, gap + 0.01, `${label}: distance to the wall after the jump`);
        }
        c.expect(sim.state.grounded && sim.y === 0, `${label}: ended ${sim.mode} at height ${num(sim.y, 2)}`);
        c.clean(sim, label);
      }
    }

    // The Bay of the course: the decks of a wall-run crossing with a floor 1.8 m under them.
    const bay = [roof(frame, -8, -40, 8, 0), roof(frame, -8, 0, 8, 10.5, -1.8), roof(frame, -8, 10.5, 8, 50), frame.solid(1, -6, -10, 1.6, 5, 24)];
    for (const gap of [0.6, T.WALLRUN_DETECT_DIST - 0.05]) {
      const sim = new Sim(bay, { r: 1 - HW - gap, y: 0, f: -12 }, frame);
      sim.pinnedFlow = 0;
      sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
      let jumpTicks = Math.round(0.25 / DT);
      for (let i = 0; i < 4 / DT; i++) {
        sim.step(jumpTicks-- > 0 ? SPRINT_JUMP : SPRINT);
        if (sim.state.grounded) break;
      }
      const label = `${frame.label}, the Bay taken ${num(gap, 2)} m off the wall`;
      c.expect(sim.count('wallRunStart') === 1, `${label}: ${sim.count('wallRunStart')} wall runs`);
      c.expect(sim.state.grounded && sim.y === 0 && sim.forward >= 10.5 - HW, `${label}: came down at forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}`);
      c.clean(sim, label);
    }
  }
  c.expect(jumpApex() < T.WALLRUN_FAR_DROP - 0.1, `a jump (${num(jumpApex(), 2)} m) reaches the height that counts as a drop (${T.WALLRUN_FAR_DROP} m)`);
  c.note(
    `${plainJumps} jumps ${num(T.WALLRUN_CLOSE_DIST + 0.05, 2)} .. ${num(T.WALLRUN_DETECT_DIST - 0.05, 2)} m off a wall on a level roof stay jumps of full height ` +
      `(inside ${T.WALLRUN_CLOSE_DIST} m the wall is run, as before); over a floor 1.8 m down the wall is caught from ${num(T.WALLRUN_DETECT_DIST - 0.05, 2)} m and 10.5 m are crossed`,
  );
});

test('29.3 wall run: a wall that ends within WALLRUN_FAR_WALL_AHEAD is not caught from beyond the close distance', (c) => {
  // A 4 m gap that a sprint jump clears, beside a wall that reaches `past` beyond the take-off lip.
  const jumpBeside = (frame: Frame, past: number, gap: number): Sim => {
    const solids = [roof(frame, -8, -40, 8, 0), roof(frame, -8, 4, 8, 50), frame.solid(1, -6, -30, 1.6, 6, past)];
    const sim = new Sim(solids, { r: 1 - HW - gap, y: 0, f: -12 }, frame);
    sim.pinnedFlow = 0;
    sim.runUntil(() => sim.forward >= -0.2, 6, SPRINT);
    let jumpTicks = Math.round(0.3 / DT);
    for (let i = 0; i < 4 / DT; i++) {
      sim.step(jumpTicks-- > 0 ? SPRINT_JUMP : SPRINT);
      if (sim.state.grounded || sim.y < -20) break;
    }
    return sim;
  };
  let plain = NaN;
  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[7]!]) {
    for (const past of [1.0, 2.5]) {
      for (const gap of [T.WALLRUN_CLOSE_DIST + 0.05, 0.6, T.WALLRUN_DETECT_DIST - 0.05]) {
        const sim = jumpBeside(frame, past, gap);
        const label = `${frame.label}, wall ending ${past} m past the lip, ${num(gap, 2)} m off it`;
        c.expect(sim.count('wallRunStart') === 0, `${label}: ${sim.count('wallRunStart')} wall runs`);
        c.expect(sim.state.grounded && sim.y === 0 && sim.forward >= 4 - HW, `${label}: the jump came down at forward ${num(sim.forward, 2)}, height ${num(sim.y, 2)}`);
        c.clean(sim, label);
        if (frame === NORTH) plain = sim.forward;
      }
    }
    // A wall that goes on is caught from the same place, and carries the body across.
    const long = jumpBeside(frame, 12, 0.6);
    c.expect(long.count('wallRunStart') === 1, `${frame.label}, wall going on 12 m: ${long.count('wallRunStart')} wall runs from 0.6 m`);
    c.expect(long.state.grounded && long.y === 0 && long.forward >= 4 - HW, `${frame.label}, wall going on 12 m: came down at forward ${num(long.forward, 2)}, height ${num(long.y, 2)}`);
    c.clean(long, 'long wall');
  }
  // What the rule saves the jump from: inside the close distance the same stub is caught, as it
  // always was, and the catch takes the height of the jump (measured, not judged).
  const stub = jumpBeside(NORTH, 1.0, T.WALLRUN_CLOSE_DIST - 0.05);
  const stubEnd = stub.state.grounded ? `comes down at ${num(stub.forward, 2)} m` : 'falls short of the far roof';
  c.note(
    `a wall ending 1.0 or 2.5 m past the lip is left alone from ${num(T.WALLRUN_CLOSE_DIST + 0.05, 2)} .. ${num(T.WALLRUN_DETECT_DIST - 0.05, 2)} m: the jump lands ${num(plain, 2)} m on; ` +
      `one that goes on is caught from 0.6 m (caught from inside ${T.WALLRUN_CLOSE_DIST} m, as before, the 1 m stub starts ${stub.count('wallRunStart')} run and the body ${stubEnd})`,
  );
});

test('29.4 wall run: the long reach gives no endless chain, no height and no second run on the wall just left', (c) => {
  const speedLimit = Math.hypot(Math.max(T.SPRINT_SPEED + T.FLOW_BONUS_SPEED, T.SLIDE_BOOST_MAX_SPEED), T.WALLJUMP_PUSH);
  const notes: string[] = [];

  // (a) A slot between two facing walls over a void, narrower than twice the reach: both walls are
  // within reach of the hull at once. Forward held, with the jump key left alone or hammered.
  for (const width of [1.4, 2.0]) {
    for (const hammer of [false, true]) {
      const half = width / 2;
      const solids = [roof(NORTH, -half, -40, half, 0), NORTH.solid(half, -40, -20, half + 0.6, 30, 600), NORTH.solid(-half - 0.6, -40, -20, -half, 30, 600)];
      const sim = new Sim(solids, { r: 0, y: 0, f: -14 }, NORTH);
      sim.pinnedFlow = 0;
      sim.runUntil(() => sim.forward >= -0.4, 6, SPRINT);
      let peak = 0;
      let wallTicks = 0;
      for (let i = 0; i < 14 / DT && sim.y > -30; i++) {
        sim.step({ forward: 1, sprint: true, jump: hammer ? i % 2 === 0 : i < 30 });
        peak = Math.max(peak, sim.y);
        if (sim.mode === 'wallrun') wallTicks++;
      }
      const label = `slot ${width} m wide, jump ${hammer ? 'hammered' : 'pressed once'}`;
      const runs = sim.count('wallRunStart');
      c.expect(runs >= 1 && runs <= T.WALLRUN_CHAIN_MAX, `${label}: ${runs} wall runs without touching the ground, the cap is ${T.WALLRUN_CHAIN_MAX}`);
      c.expect(sim.count('wallJump') <= T.WALLRUN_CHAIN_MAX, `${label}: ${sim.count('wallJump')} wall jumps`);
      c.expect(sim.y <= -30, `${label}: still at height ${num(sim.y, 1)} after 14 s`);
      c.within(wallTicks * DT, 0.1, T.WALLRUN_MAX_TIME * (1 + T.WALLRUN_CHAIN_TIME_FACTOR + T.WALLRUN_CHAIN_TIME_FACTOR ** 2) + DT, `${label}: time on the walls`);
      c.within(peak, 0, 5, `${label}: highest point above the take-off`);
      c.expect(sim.topSpeed <= speedLimit + 0.02, `${label}: top speed ${num(sim.topSpeed, 2)} m/s, limit ${num(speedLimit, 2)}`);
      c.clean(sim, label);
      notes.push(`${label}: ${runs} runs, ${sim.count('wallJump')} kicks, ${num(wallTicks * DT, 2)} s on the walls, peak +${num(peak, 2)} m`);
    }
  }

  for (const frame of [NORTH, HEADINGS_AND_MIRRORS[6]!]) {
    // (b) After a kick the body is turned back along the wall while it is beyond the close
    // distance and within the reach, over the void, at speed: only the wall memory says no.
    const kicked = startWallRun(wallOverVoidArena(frame), frame, 0.4);
    kicked.step({ forward: 1, sprint: true, jump: true });
    c.expect(kicked.count('wallJump') === 1, `${frame.label}: no wall jump`);
    kicked.runUntil(() => 1 - (kicked.right + HW) > T.WALLRUN_CLOSE_DIST + 0.1, 1, SPRINT);
    c.within(1 - (kicked.right + HW), T.WALLRUN_CLOSE_DIST, T.WALLRUN_DETECT_DIST - 0.1, `${frame.label}: distance to the wall when the body is turned back along it`);
    kicked.setVelocity(0, kicked.state.vel.y, kicked.velForward);
    kicked.runUntil(() => kicked.state.vel.y < -T.WALLRUN_MAX_FALL_SPEED, 3, SPRINT);
    c.expect(kicked.count('wallRunStart') === 1, `${frame.label}: the wall just jumped from was caught again from the long reach`);
    c.clean(kicked, frame.label);

    // (c) One wall caught from the far end of the reach with the jump key hammered: one run, one
    // kick at most, and no more height than a run and a kick give.
    const hammered = new Sim(wallOverVoidArena(frame), { r: 1 - HW - (T.WALLRUN_DETECT_DIST - 0.1), y: 0, f: -12 }, frame);
    hammered.pinnedFlow = 0;
    hammered.runUntil(() => hammered.forward >= -0.4, 6, SPRINT);
    let peak = 0;
    for (let i = 0; i < 8 / DT && hammered.y > -30; i++) {
      hammered.step({ forward: 1, sprint: true, jump: i % 2 === 0 });
      peak = Math.max(peak, hammered.y);
    }
    c.expect(hammered.count('wallRunStart') === 1 && hammered.count('wallJump') <= 1, `${frame.label}, hammering: ${hammered.count('wallRunStart')} wall runs, ${hammered.count('wallJump')} wall jumps`);
    c.within(peak, 0.2, 1.2 + (T.WALLJUMP_UP * T.WALLJUMP_UP) / (2 * T.GRAVITY_RISE) + 0.1, `${frame.label}, hammering: highest point above the take-off`);
    c.expect(hammered.y <= -30, `${frame.label}, hammering: still at height ${num(hammered.y, 1)} after 8 s`);
    c.clean(hammered, `${frame.label}, hammering`);
    if (frame === NORTH) notes.push(`one wall caught from ${num(T.WALLRUN_DETECT_DIST - 0.1, 2)} m, jump hammered: ${hammered.count('wallRunStart')} run, ${hammered.count('wallJump')} kick, peak +${num(peak, 2)} m`);
  }
  c.note(`${notes.join('; ')}; after a kick the wall just left is not caught again from ${num(T.WALLRUN_CLOSE_DIST + 0.1, 2)} m and more`);
});

// ---------------------------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------------------------

if (envelope.length > 0) {
  console.log('\nMEASURED ENVELOPE');
  const width = Math.max(...envelope.map(([label]) => label.length));
  for (const [label, value] of envelope) console.log(`  ${label.padEnd(width)}  ${value}`);
}
console.log(`\n${passed} passed, ${failed} failed`);
nodeProcess.exit(failed > 0 ? 1 : 0);
