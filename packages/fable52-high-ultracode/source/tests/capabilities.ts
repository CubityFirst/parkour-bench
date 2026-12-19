/**
 * Measured movement capabilities.
 *
 * Every number here comes from running the REAL PlayerController in small
 * hand-made box worlds with a scripted "bot" pressing the keys: nothing is
 * derived from formulas. The level is designed against these numbers.
 *
 *   npx tsx tests/capabilities.ts      prints the table
 *
 * The module also exports the simulation helper (`Sim`, `box`) used by the
 * movement tests, and one measure function per capability.
 *
 * Conventions of the measurement worlds: the runner travels along +X
 * (yaw = -90 degrees, so "right" is +Z) and floors have their top at y = 0.
 *
 * "Gap" always means the free distance between the edge of the take-off roof
 * and the edge of the landing roof. The bot jumps when the CENTER of its feet
 * reaches the take-off edge (a clean, slightly conservative jump: it uses
 * neither the last 0.3 m of overhang nor coyote time).
 */
import { FIXED_DT } from '../src/core/constants';
import type { InputFrame, LevelBox, PlayerEvent, PlayerSnapshot } from '../src/core/types';
import { PlayerController } from '../src/player/PlayerController';
import { TUNING } from '../src/player/Tuning';
import type { Tuning } from '../src/player/Tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';

/** No Node type definitions are installed; this is the one global used. */
declare const process: { argv: string[] };

// ---------------------------------------------------------------------------
// Simulation helper
// ---------------------------------------------------------------------------

/** Yaw that makes the runner look along +X (then right = +Z, left = -Z). */
export const YAW_PLUS_X = -Math.PI / 2;

/** A collision box from two corners. */
export function box(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  options: Partial<LevelBox> = {},
): LevelBox {
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ], mat: 'white', style: 'plain', ...options };
}

export interface SimOptions {
  /** Feet position to spawn at. Default (0, 0, 0). */
  spawn?: readonly [number, number, number];
  /** Default YAW_PLUS_X. */
  yaw?: number;
  /** Step length. Default FIXED_DT (1/120). */
  dt?: number;
  tuning?: Tuning;
}

export type EventType = PlayerEvent['type'];

/**
 * A world, a player and a virtual keyboard. `input` holds the keys that are
 * currently down; `press()` adds the one-step edge the real input layer
 * produces when a key goes down.
 */
export class Sim {
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  /** The player's live snapshot. */
  readonly snap: PlayerSnapshot;
  readonly dt: number;
  /** Held keys / look direction. Change freely between steps. */
  readonly input: InputFrame;
  /** Every event since the sim was created (or since `clearEvents()`), in order. */
  readonly events: PlayerEvent[] = [];
  /** Events produced by the latest step only. */
  stepEvents: PlayerEvent[] = [];
  time = 0;
  steps = 0;

  private pendingJump = false;
  private pendingSlide = false;
  private pendingInteract = false;

  /** `boxes` may also be an existing CollisionWorld (it is read-only, so big grids of runs can share one). */
  constructor(boxes: readonly LevelBox[] | CollisionWorld, options: SimOptions = {}) {
    this.world = boxes instanceof CollisionWorld ? boxes : new CollisionWorld(boxes);
    this.player = new PlayerController(this.world, options.tuning);
    this.snap = this.player.snapshot;
    this.dt = options.dt ?? FIXED_DT;
    const yaw = options.yaw ?? YAW_PLUS_X;
    this.input = {
      moveX: 0,
      moveZ: 0,
      sprint: false,
      jumpHeld: false,
      jumpPressed: false,
      slideHeld: false,
      slidePressed: false,
      interactPressed: false,
      yaw,
      pitch: 0,
    };
    this.player.respawn({ position: options.spawn ?? [0, 0, 0], yaw });
    this.player.drainEvents();
  }

  /** Key goes down before the next step. Jump and slide stay held until `release()`. */
  press(key: 'jump' | 'slide' | 'interact'): this {
    if (key === 'jump') {
      this.pendingJump = true;
      this.input.jumpHeld = true;
    } else if (key === 'slide') {
      this.pendingSlide = true;
      this.input.slideHeld = true;
    } else {
      this.pendingInteract = true;
    }
    return this;
  }

  release(key: 'jump' | 'slide'): this {
    if (key === 'jump') this.input.jumpHeld = false;
    else this.input.slideHeld = false;
    return this;
  }

  /** Forward + sprint held (the usual way to run). */
  holdSprint(): this {
    this.input.moveZ = 1;
    this.input.moveX = 0;
    this.input.sprint = true;
    return this;
  }

  /** All movement keys up. */
  releaseAll(): this {
    this.input.moveX = 0;
    this.input.moveZ = 0;
    this.input.sprint = false;
    this.input.jumpHeld = false;
    this.input.slideHeld = false;
    return this;
  }

  /** One fixed step. */
  step(): void {
    const input = this.input;
    input.jumpPressed = this.pendingJump;
    input.slidePressed = this.pendingSlide;
    input.interactPressed = this.pendingInteract;
    this.pendingJump = false;
    this.pendingSlide = false;
    this.pendingInteract = false;
    this.player.step(this.dt, input);
    input.jumpPressed = false;
    input.slidePressed = false;
    input.interactPressed = false;
    this.stepEvents = this.player.drainEvents();
    for (const event of this.stepEvents) this.events.push(event);
    this.time += this.dt;
    this.steps++;
  }

  /** Steps for the given simulated time. `each` runs after every step. */
  run(seconds: number, each?: (sim: Sim) => void): void {
    const count = Math.round(seconds / this.dt);
    for (let i = 0; i < count; i++) {
      this.step();
      if (each) each(this);
    }
  }

  /** Steps until `done` returns true (checked after every step). False when `maxSeconds` ran out first. */
  runUntil(done: (sim: Sim) => boolean, maxSeconds: number): boolean {
    const count = Math.round(maxSeconds / this.dt);
    for (let i = 0; i < count; i++) {
      this.step();
      if (done(this)) return true;
    }
    return false;
  }

  /** How many events of that type have been seen. */
  count(type: EventType): number {
    let total = 0;
    for (const event of this.events) if (event.type === type) total++;
    return total;
  }

  has(type: EventType): boolean {
    return this.count(type) > 0;
  }

  /** True when the latest step produced an event of that type. */
  stepHad(type: EventType): boolean {
    for (const event of this.stepEvents) if (event.type === type) return true;
    return false;
  }

  clearEvents(): void {
    this.events.length = 0;
  }

  /**
   * True when the player's collision box reaches more than `tolerance` into
   * any collider (resting against a surface is not "inside").
   */
  isInsideGeometry(tolerance = 0.005): boolean {
    const p = this.snap.position;
    const r = TUNING.radius - tolerance;
    return this.world.overlapsBox(
      p.x - r,
      p.y + tolerance,
      p.z - r,
      p.x + r,
      p.y + this.snap.height - tolerance,
      p.z + r,
    );
  }

  /** Is the player standing on a surface whose top is at `y` (within a centimetre)? */
  standsAt(y: number): boolean {
    return this.snap.grounded && Math.abs(this.snap.position.y - y) < 0.01;
  }
}

// ---------------------------------------------------------------------------
// Measurement worlds and bots
// ---------------------------------------------------------------------------

const HALF_WIDTH = 6;
/** Run-up used before every measured move: long enough to be at full sprint speed. */
const RUN_UP = 14;

/** A wide flat roof from x = -40 to x = +120, top at y = 0. */
function flatWorld(): LevelBox[] {
  return [box(-40, -20, -HALF_WIDTH, 120, 0, HALF_WIDTH)];
}

/** Take-off roof ending at x = 0 and a landing roof starting at x = gap, `rise` metres higher (negative = lower). */
function gapWorld(gap: number, rise: number): LevelBox[] {
  return [box(-40, -20, -HALF_WIDTH, 0, 0, HALF_WIDTH), box(gap, -20, -HALF_WIDTH, gap + 60, rise, HALF_WIDTH)];
}

/**
 * Sprints along +X and presses jump on the last step before the feet center
 * crosses `edgeX`. Returns false if the edge was never reached.
 */
function sprintAndJumpAt(sim: Sim, edgeX: number): boolean {
  sim.holdSprint();
  const reached = sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= edgeX, 10);
  if (!reached) return false;
  sim.press('jump');
  return true;
}

/** Largest value in [low, high] for which `works` is true, assuming it works at `low` and stops working somewhere above. */
function searchMax(low: number, high: number, precision: number, works: (value: number) => boolean): number {
  if (!works(low)) return NaN;
  if (works(high)) return high;
  let good = low;
  let bad = high;
  while (bad - good > precision) {
    const middle = (good + bad) / 2;
    if (works(middle)) good = middle;
    else bad = middle;
  }
  return good;
}

/** Smallest value in [low, high] for which `works` is true, assuming it works at `high`. */
function searchMin(low: number, high: number, precision: number, works: (value: number) => boolean): number {
  if (!works(high)) return NaN;
  if (works(low)) return low;
  let bad = low;
  let good = high;
  while (good - bad > precision) {
    const middle = (good + bad) / 2;
    if (works(middle)) good = middle;
    else bad = middle;
  }
  return good;
}

// ---------------------------------------------------------------------------
// Ground speed
// ---------------------------------------------------------------------------

export interface SpeedMeasurement {
  /** Steady top speed in m/s. */
  topSpeed: number;
  /** Seconds from standing still to 98 % of the top speed. */
  timeToTop: number;
  /** Metres covered in the first second from standing still. */
  distanceFirstSecond: number;
}

export function measureGroundSpeed(sprint: boolean, tuning?: Tuning): SpeedMeasurement {
  const run = (): Sim => {
    const sim = new Sim(flatWorld(), { tuning });
    sim.input.moveZ = 1;
    sim.input.sprint = sprint;
    return sim;
  };
  const settle = run();
  settle.run(3);
  const topSpeed = settle.snap.speed;

  const timed = run();
  timed.runUntil((s) => s.snap.speed >= topSpeed * 0.98, 5);
  const timeToTop = timed.time;

  const first = run();
  first.run(1);
  return { topSpeed, timeToTop, distanceFirstSecond: first.snap.position.x };
}

// ---------------------------------------------------------------------------
// Jumps
// ---------------------------------------------------------------------------

/** Highest point of the feet in a standing jump. `hold` false = a one-step tap (the shortest jump). */
export function measureJumpApex(hold: boolean, tuning?: Tuning): number {
  const sim = new Sim(flatWorld(), { tuning });
  sim.run(0.1);
  sim.press('jump');
  let apex = 0;
  let first = true;
  sim.runUntil((s) => {
    if (first && !hold) s.release('jump');
    first = false;
    if (s.snap.position.y > apex) apex = s.snap.position.y;
    return s.stepHad('land');
  }, 3);
  return apex;
}

export interface JumpMeasurement {
  /** Horizontal travel of the feet center from take-off to touch-down. */
  distance: number;
  airTime: number;
  takeoffSpeed: number;
  apex: number;
}

/** A jump at full sprint on flat ground (landing at the take-off height). */
export function measureSprintJump(tuning?: Tuning, dt?: number): JumpMeasurement {
  const sim = new Sim(flatWorld(), { tuning, dt });
  sim.holdSprint();
  sim.run(2);
  return measureJumpFromHere(sim);
}

/** Presses jump now and follows the jump to its landing. */
function measureJumpFromHere(sim: Sim): JumpMeasurement {
  const takeoffX = sim.snap.position.x;
  const takeoffY = sim.snap.position.y;
  const takeoffSpeed = sim.snap.speed;
  const takeoffTime = sim.time;
  sim.press('jump');
  let apex = 0;
  sim.runUntil((s) => {
    apex = Math.max(apex, s.snap.position.y - takeoffY);
    return s.stepHad('land');
  }, 4);
  return {
    distance: sim.player.lastLandingPoint.x - takeoffX,
    airTime: sim.time - takeoffTime,
    takeoffSpeed,
    apex,
  };
}

/** A slide started at full sprint and jumped out of at once: the fastest jump available on flat ground. */
export function measureSlideJump(tuning?: Tuning): JumpMeasurement {
  const sim = new Sim(flatWorld(), { tuning });
  sim.holdSprint();
  sim.run(2);
  sim.press('slide');
  sim.run(0.05);
  sim.release('slide');
  return measureJumpFromHere(sim);
}

/**
 * Widest gap the bot crosses with a sprint jump onto a roof `rise` metres
 * higher (negative: lower). With `allowMantle` false the jump must land on
 * its feet; with true the ledge grab may save it.
 */
export function measureMaxGap(rise: number, allowMantle: boolean, tuning?: Tuning): number {
  // Onto a higher roof a clean landing only works once the gap leaves room to rise first.
  const shortest = rise > 0 && !allowMantle ? 2.5 : 0.5;
  return searchMax(shortest, 30, 0.02, (gap) => {
    const sim = new Sim(gapWorld(gap, rise), { spawn: [-RUN_UP, 0, 0], tuning });
    if (!sprintAndJumpAt(sim, 0)) return false;
    const floorBelow = Math.min(0, rise) - 4;
    const arrived = sim.runUntil((s) => s.standsAt(rise) || s.snap.position.y < floorBelow, 6);
    if (!arrived || !sim.standsAt(rise)) return false;
    return allowMantle || !sim.has('mantleStart');
  });
}

/**
 * Widest same-height gap crossed WITHOUT a wall run by the strongest technique
 * the bot knows: slide just before the edge (speed boost), slide off it, jump
 * late in the coyote window, and let the ledge grab catch the far edge.
 * Gaps meant to force a wall run must be clearly wider than this.
 */
export function measureExpertGap(tuning: Tuning = TUNING): number {
  let best = 0;
  // Try a range of slide start points and coyote delays; keep the best result.
  for (const slideStart of [-2.5, -1.5, -0.8, -0.3]) {
    for (const coyoteDelay of [0, 0.05, 0.1]) {
      const reach = searchMax(1, 30, 0.02, (gap) => {
        const sim = new Sim(gapWorld(gap, 0), { spawn: [-RUN_UP, 0, 0], tuning });
        sim.holdSprint();
        if (!sim.runUntil((s) => s.snap.position.x >= slideStart, 10)) return false;
        sim.press('slide');
        if (!sim.runUntil((s) => !s.snap.grounded, 3)) return false;
        sim.run(coyoteDelay);
        sim.press('jump');
        sim.release('slide');
        sim.runUntil((s) => s.standsAt(0) || s.snap.position.y < -4, 6);
        return sim.standsAt(0) && sim.snap.position.x > gap - 0.31;
      });
      if (reach > best) best = reach;
    }
  }
  return best;
}

/**
 * Highest ledge that can be climbed from a standing start right in front of
 * it. `jump` true: jump and let the ledge grab pull up. `jump` false: only E.
 */
export function measureHighestLedge(jump: boolean, tuning?: Tuning): number {
  return searchMax(0.4, 6, 0.01, (ledge) => {
    const boxes = [box(-20, -20, -HALF_WIDTH, 0, 0, HALF_WIDTH), box(0, -20, -HALF_WIDTH, 20, ledge, HALF_WIDTH)];
    const sim = new Sim(boxes, { spawn: [-0.5, 0, 0], tuning });
    sim.input.moveZ = 1;
    sim.run(0.3);
    sim.press(jump ? 'jump' : 'interact');
    return sim.runUntil((s) => s.standsAt(ledge), 3);
  });
}

// ---------------------------------------------------------------------------
// Slide
// ---------------------------------------------------------------------------

export interface SlideMeasurement {
  /** Metres travelled between the start and the end of the slide (key held all the way). */
  distance: number;
  duration: number;
  startSpeed: number;
  peakSpeed: number;
  endSpeed: number;
}

export function measureSlide(tuning?: Tuning): SlideMeasurement {
  const sim = new Sim(flatWorld(), { tuning });
  sim.holdSprint();
  sim.run(2);
  const startSpeed = sim.snap.speed;
  const startX = sim.snap.position.x;
  const startTime = sim.time;
  sim.press('slide');
  let peakSpeed = 0;
  let endSpeed = 0;
  sim.step();
  sim.runUntil((s) => {
    if (s.snap.state !== 'slide') return true;
    peakSpeed = Math.max(peakSpeed, s.snap.speed);
    endSpeed = s.snap.speed;
    return false;
  }, 5);
  return {
    distance: sim.snap.position.x - startX,
    duration: sim.time - startTime,
    startSpeed,
    peakSpeed,
    endSpeed,
  };
}

/** Lowest clearance (floor to underside) of a 3 m long duct the bot can slide under from a sprint. */
export function measureLowestSlideClearance(tuning?: Tuning): number {
  return searchMin(0.3, 2.2, 0.005, (clearance) => {
    const boxes = [...flatWorld(), box(4, clearance, -HALF_WIDTH, 7, clearance + 1.5, HALF_WIDTH)];
    const sim = new Sim(boxes, { spawn: [-RUN_UP, 0, 0], tuning });
    sim.holdSprint();
    if (!sim.runUntil((s) => s.snap.position.x >= 1.5, 6)) return false;
    sim.press('slide');
    return sim.runUntil((s) => s.snap.position.x > 7.5, 4);
  });
}

/** Lowest clearance a player can WALK under without sliding or crouching. */
export function measureLowestWalkClearance(tuning?: Tuning): number {
  return searchMin(0.3, 2.6, 0.005, (clearance) => {
    const boxes = [...flatWorld(), box(4, clearance, -HALF_WIDTH, 7, clearance + 1.5, HALF_WIDTH)];
    const sim = new Sim(boxes, { spawn: [-RUN_UP, 0, 0], tuning });
    sim.holdSprint();
    return sim.runUntil((s) => s.snap.position.x > 7.5, 6);
  });
}

// ---------------------------------------------------------------------------
// Wall run
// ---------------------------------------------------------------------------

/**
 * Take-off roof ending at x = 0, a long tall wall on the runner's right
 * (its face at z = +1) and a landing roof starting at x = gap, same height.
 */
function wallRunWorld(gap: number): LevelBox[] {
  return [
    box(-40, -20, -HALF_WIDTH, 0, 0, 1),
    box(gap, -20, -HALF_WIDTH, gap + 60, 0, 1),
    box(-10, -20, 1, gap + 70, 14, 2),
  ];
}

export interface WallRunMeasurement {
  /** Metres travelled along the wall in one full-length wall run. */
  distanceAlongWall: number;
  duration: number;
  /** Highest point of the feet above the height where the run started. */
  peakRise: number;
  /** Height of the feet at the end of a full run minus the height at its start (negative = lost). */
  heightChange: number;
  /** Height of the feet at the end of a full run relative to the take-off roof. */
  endHeightAboveRoof: number;
  speedAlongWall: number;
}

/** One full wall run (jump from the roof edge next to the wall, never jump off). */
export function measureWallRun(tuning?: Tuning): WallRunMeasurement {
  const sim = new Sim(wallRunWorld(200), { spawn: [-RUN_UP, 0, 0.5], tuning });
  sprintAndJumpAt(sim, 0);
  sim.runUntil((s) => s.snap.state === 'wallrun', 2);
  const startX = sim.snap.position.x;
  const startY = sim.snap.position.y;
  const startTime = sim.time;
  let peak = startY;
  let endX = startX;
  let endY = startY;
  let speed = 0;
  sim.runUntil((s) => {
    if (s.snap.state !== 'wallrun') return true;
    peak = Math.max(peak, s.snap.position.y);
    endX = s.snap.position.x;
    endY = s.snap.position.y;
    speed = s.snap.speed;
    return false;
  }, 4);
  return {
    distanceAlongWall: endX - startX,
    duration: sim.time - startTime,
    peakRise: peak - startY,
    heightChange: endY - startY,
    endHeightAboveRoof: endY,
    speedAlongWall: speed,
  };
}

/**
 * Widest gap (same height on both sides) crossed with ONE wall run along a
 * wall beside the gap. With `wallJump` the bot jumps off the wall just before
 * the run would time out; without it the run simply ends and the bot falls
 * (the ledge grab may still catch the far edge).
 */
export function measureWallRunGap(wallJump: boolean, tuning: Tuning = TUNING): number {
  return searchMax(2, 60, 0.05, (gap) => {
    const sim = new Sim(wallRunWorld(gap), { spawn: [-RUN_UP, 0, 0.5], tuning });
    if (!sprintAndJumpAt(sim, 0)) return false;
    let jumped = false;
    const arrived = sim.runUntil((s) => {
      if (wallJump && !jumped && s.snap.state === 'wallrun' && s.snap.stateTime >= tuning.wallRunMaxTime - 0.06) {
        s.press('jump');
        jumped = true;
      }
      return s.snap.position.x > 1 && (s.standsAt(0) || s.snap.position.y < -4);
    }, 10);
    return arrived && sim.standsAt(0) && sim.count('wallrunStart') === 1;
  });
}

// ---------------------------------------------------------------------------
// Vault
// ---------------------------------------------------------------------------

/** Sprints at an obstacle whose near face is at x = 5 and presses E as soon as the prompt shows. True when it was vaulted OVER. */
function vaultsOver(height: number, depth: number, tuning?: Tuning): boolean {
  const boxes = [...flatWorld(), box(5, 0, -HALF_WIDTH, 5 + depth, height, HALF_WIDTH)];
  const sim = new Sim(boxes, { spawn: [-RUN_UP + 5, 0, 0], tuning });
  sim.holdSprint();
  let stoodOnTop = false;
  const over = sim.runUntil((s) => {
    if (s.snap.canVault && s.snap.state === 'ground') s.press('interact');
    if (s.snap.grounded && s.snap.position.y > 0.2) stoodOnTop = true;
    return s.standsAt(0) && s.snap.position.x > 5 + depth + 0.29;
  }, 5);
  return over && !stoodOnTop && sim.has('vaultStart') && !sim.has('mantleStart') && !sim.has('jump');
}

/** Deepest obstacle (1.0 m high) that E carries the runner right over. */
export function measureVaultMaxDepth(tuning?: Tuning): number {
  return searchMax(0.2, 5, 0.01, (depth) => vaultsOver(1.0, depth, tuning));
}

/** Tallest obstacle (0.5 m deep) that E carries the runner right over. */
export function measureVaultMaxHeight(tuning?: Tuning): number {
  return searchMax(0.5, 3, 0.005, (height) => vaultsOver(height, 0.5, tuning));
}

/** Lowest obstacle (0.5 m deep) that still needs / accepts a vault (anything lower is simply stepped or jumped). */
export function measureVaultMinHeight(tuning?: Tuning): number {
  return searchMin(0.05, 1, 0.005, (height) => vaultsOver(height, 0.5, tuning));
}

export interface VaultMeasurement {
  entrySpeed: number;
  exitSpeed: number;
  duration: number;
  /** Metres travelled from the E press to the end of the vault. */
  distance: number;
}

/** A sprint vault over a 1.0 m high, 1.0 m deep obstacle. */
export function measureVault(tuning?: Tuning): VaultMeasurement {
  const boxes = [...flatWorld(), box(5, 0, -HALF_WIDTH, 6, 1, HALF_WIDTH)];
  const sim = new Sim(boxes, { spawn: [-RUN_UP + 5, 0, 0], tuning });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.canVault, 5);
  const entrySpeed = sim.snap.speed;
  const startX = sim.snap.position.x;
  const startTime = sim.time;
  sim.press('interact');
  sim.runUntil((s) => s.stepHad('vaultEnd'), 3);
  return {
    entrySpeed,
    exitSpeed: sim.snap.speed,
    duration: sim.time - startTime,
    distance: sim.snap.position.x - startX,
  };
}

// ---------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------

export interface Capabilities {
  walk: SpeedMeasurement;
  sprint: SpeedMeasurement;
  jumpApexHeld: number;
  jumpApexTap: number;
  sprintJump: JumpMeasurement;
  slideJump: JumpMeasurement;
  /** Widest gaps, landing on the feet (no ledge grab). */
  gapFlat: number;
  gapDown1: number;
  gapDown2: number;
  gapUp1: number;
  /** Widest gaps when the ledge grab (mantle) may save the jump. */
  gapFlatMantle: number;
  gapDown1Mantle: number;
  gapDown2Mantle: number;
  gapUp1Mantle: number;
  gapUp2Mantle: number;
  /** Widest same-height gap without a wall run using slide + coyote jump + ledge grab. */
  gapExpert: number;
  highestLedgeJumpMantle: number;
  highestLedgeInteract: number;
  slide: SlideMeasurement;
  lowestSlideClearance: number;
  lowestWalkClearance: number;
  wallRun: WallRunMeasurement;
  wallRunGapWithJump: number;
  wallRunGapNoJump: number;
  vault: VaultMeasurement;
  vaultMaxDepth: number;
  vaultMaxHeight: number;
  vaultMinHeight: number;
}

let cached: Capabilities | null = null;

/** Runs every measurement with the default tuning (cached after the first call). */
export function measureCapabilities(): Capabilities {
  if (cached) return cached;
  cached = {
    walk: measureGroundSpeed(false),
    sprint: measureGroundSpeed(true),
    jumpApexHeld: measureJumpApex(true),
    jumpApexTap: measureJumpApex(false),
    sprintJump: measureSprintJump(),
    slideJump: measureSlideJump(),
    gapFlat: measureMaxGap(0, false),
    gapDown1: measureMaxGap(-1, false),
    gapDown2: measureMaxGap(-2, false),
    gapUp1: measureMaxGap(1, false),
    gapFlatMantle: measureMaxGap(0, true),
    gapDown1Mantle: measureMaxGap(-1, true),
    gapDown2Mantle: measureMaxGap(-2, true),
    gapUp1Mantle: measureMaxGap(1, true),
    gapUp2Mantle: measureMaxGap(2, true),
    gapExpert: measureExpertGap(),
    highestLedgeJumpMantle: measureHighestLedge(true),
    highestLedgeInteract: measureHighestLedge(false),
    slide: measureSlide(),
    lowestSlideClearance: measureLowestSlideClearance(),
    lowestWalkClearance: measureLowestWalkClearance(),
    wallRun: measureWallRun(),
    wallRunGapWithJump: measureWallRunGap(true),
    wallRunGapNoJump: measureWallRunGap(false),
    vault: measureVault(),
    vaultMaxDepth: measureVaultMaxDepth(),
    vaultMaxHeight: measureVaultMaxHeight(),
    vaultMinHeight: measureVaultMinHeight(),
  };
  return cached;
}

/** The capability table as text lines. */
export function formatCapabilities(c: Capabilities): string[] {
  const m = (value: number, digits = 2): string => `${value.toFixed(digits)} m`;
  const s = (value: number, digits = 2): string => `${value.toFixed(digits)} s`;
  const v = (value: number): string => `${value.toFixed(2)} m/s`;
  const rows: [string, string][] = [
    ['Walk top speed', `${v(c.walk.topSpeed)}  (98 % after ${s(c.walk.timeToTop)})`],
    ['Sprint top speed', `${v(c.sprint.topSpeed)}  (98 % after ${s(c.sprint.timeToTop)} from standing)`],
    ['Distance in the first second (sprint)', m(c.sprint.distanceFirstSecond)],
    ['Standing jump apex (jump held)', m(c.jumpApexHeld)],
    ['Standing jump apex (shortest tap)', m(c.jumpApexTap)],
    [
      'Sprint jump, flat: feet travel',
      `${m(c.sprintJump.distance)}  (air time ${s(c.sprintJump.airTime)}, apex ${m(c.sprintJump.apex)})`,
    ],
    ['Slide jump, flat: feet travel', `${m(c.slideJump.distance)}  (take-off ${v(c.slideJump.takeoffSpeed)})`],
    ['Max gap, same height (clean landing)', m(c.gapFlat)],
    ['Max gap, same height (with ledge grab)', m(c.gapFlatMantle)],
    ['Max gap, landing 1 m lower (clean)', m(c.gapDown1)],
    ['Max gap, landing 1 m lower (ledge grab)', m(c.gapDown1Mantle)],
    ['Max gap, landing 2 m lower (clean)', m(c.gapDown2)],
    ['Max gap, landing 2 m lower (ledge grab)', m(c.gapDown2Mantle)],
    ['Max gap, landing 1 m higher (clean)', m(c.gapUp1)],
    ['Max gap, landing 1 m higher (ledge grab)', m(c.gapUp1Mantle)],
    ['Max gap, landing 2 m higher (ledge grab)', m(c.gapUp2Mantle)],
    ['Max gap, same height, NO wall run, best trick', `${m(c.gapExpert)}  (slide + coyote jump + ledge grab)`],
    ['Highest ledge: jump + mantle', m(c.highestLedgeJumpMantle)],
    ['Highest ledge: E from the ground, no jump', m(c.highestLedgeInteract)],
    [
      'Slide distance from a full sprint',
      `${m(c.slide.distance)}  (${s(c.slide.duration)}, ${v(c.slide.peakSpeed)} peak, ${v(c.slide.endSpeed)} at the end)`,
    ],
    ['Lowest clearance you can slide under', m(c.lowestSlideClearance, 3)],
    ['Lowest clearance you can walk under', m(c.lowestWalkClearance, 3)],
    [
      'Wall run: distance along the wall',
      `${m(c.wallRun.distanceAlongWall)}  (${s(c.wallRun.duration)} at ${v(c.wallRun.speedAlongWall)})`,
    ],
    [
      'Wall run: height over a full run',
      `${m(c.wallRun.heightChange)} net  (peak +${m(c.wallRun.peakRise)}, ends ${m(c.wallRun.endHeightAboveRoof)} vs. take-off roof)`,
    ],
    ['Max gap: one wall run + wall jump', m(c.wallRunGapWithJump)],
    ['Max gap: one wall run, no wall jump', m(c.wallRunGapNoJump)],
    ['Vault: deepest obstacle cleared (1.0 m high)', m(c.vaultMaxDepth)],
    ['Vault: tallest obstacle cleared (0.5 m deep)', m(c.vaultMaxHeight, 3)],
    ['Vault: lowest obstacle that takes a vault', m(c.vaultMinHeight, 3)],
    [
      'Sprint vault over 1.0 x 1.0 m',
      `${v(c.vault.entrySpeed)} in, ${v(c.vault.exitSpeed)} out, ${s(c.vault.duration)}, ${m(c.vault.distance)} travelled`,
    ],
  ];
  const width = Math.max(...rows.map((row) => row[0].length));
  return rows.map(([label, value]) => `${label.padEnd(width)}  ${value}`);
}

const invokedDirectly = (process.argv[1] ?? '').replace(/\\/g, '/').endsWith('tests/capabilities.ts');
if (invokedDirectly) {
  console.log('ROOFTOP FLOW - measured movement capabilities (real controller, 120 Hz)\n');
  for (const line of formatCapabilities(measureCapabilities())) console.log(line);
  console.log(
    '\nGaps are edge to edge; the bot jumps when the center of its feet reaches the take-off edge' +
      '\n(no overhang, no coyote time), so a real player has a little extra margin.',
  );
}
