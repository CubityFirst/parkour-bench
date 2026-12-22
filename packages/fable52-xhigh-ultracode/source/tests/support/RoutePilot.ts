/**
 * An autopilot that plays the level the way a competent human would, and a headless
 * harness that runs it under the game's own per-tick rules.
 *
 * The pilot sees only what a player sees: its own `PlayerState` and the intended line
 * (`RouteGuide`). It steers with a rate-limited view, sprints, jumps at take-off points and
 * holds the key for full height, slides under trunks, presses E at vault obstacles, strafes
 * into wall runs and leaps off them, and relies on the automatic mantle. Waypoints advance
 * by progress along the current leg, never by time, so small deviations are absorbed.
 *
 * Everything is deterministic. No Node APIs: the same file is loaded in the browser to
 * drive the real game through `window.__updraft.setInputSource`.
 */
import { PLAYER, createPlayerConfig } from '../../src/player/PlayerConfig';
import type { PlayerConfig } from '../../src/player/PlayerConfig';
import { PlayerController } from '../../src/player/PlayerController';
import { createNeutralInput } from '../../src/player/PlayerTypes';
import type { InputFrame, MoveMode, PlayerEvent, PlayerEventType, PlayerState } from '../../src/player/PlayerTypes';
import { CheckpointTracker, pointInBox } from '../../src/world/Checkpoints';
import { CollisionWorld } from '../../src/world/CollisionWorld';
import type { LevelBlueprint, SpawnPoint } from '../../src/world/types';
import { WALL_LANE_WIDTH } from '../../src/world/Level';
import { LANDING_INSET, ROUTE_LEGS, WALL_RUN_OFFSET } from './RouteGuide';
import type { RouteLeg } from './RouteGuide';
import { createRandom } from './TestWorld';

// ------------------------------------------------------------------------------------ pilot

/**
 * Deliberate execution errors, for the fairness tests. With none set the pilot plays cleanly.
 * "Action point" below means the `from` of a jump, climb, wall-run, slide or vault leg: the
 * spot where the route guide says the key goes down.
 */
export interface PilotOptions {
  /** Metres the key goes down past the action point (negative: that far before it). */
  actionShift?: number;
  /** Seconds by which every jump / slide / E press is late. */
  pressDelay?: number;
  /**
   * Radians the aim is off (positive: to the left) from 3 m before an action point until the
   * move is over. The pilot commits to that wrong heading instead of correcting toward the line.
   */
  headingError?: number;
  /** 0..1 forward input on the approach to and during a move ("arrives at 85 percent speed"). */
  throttle?: number;
  /**
   * Metres the pilot runs to the left of the route line (negative: to the right) on the leg
   * before a move and through the move itself: nobody runs down the middle of the paint.
   */
  lineOffset?: number;
  /** Apply the errors above only to the leg with this name; every other move is played cleanly. */
  only?: string;
  /** Apply the errors only to the first this-many attempts at each leg (a retry after a fall is clean). */
  attempts?: number;
  /** Leap off a wall run once it is over the landing roof (default true). False rides the run out. */
  wallJump?: boolean;
  /** Never press slide: used to prove the trunks cannot be passed standing. */
  noSlide?: boolean;
  /** Play like a person: every press, look and line a little off, differently on every attempt. */
  human?: HumanProfile;
}

/**
 * How a person at the keys differs from the script. Planned presses (the jump at an edge, the
 * slide before a trunk) are anticipated, so they miss by a distance; presses that answer
 * something (the leap off a wall, pressing again after a miss) come a reaction time late.
 */
export interface HumanProfile {
  /** Seed of the pilot's private random sequence: the same seed plays the same run. */
  seed: number;
  /** Metres a planned press lands before (negative) or past its action point, drawn per attempt. */
  pressError: readonly [number, number];
  /** Seconds between an event and the key press that answers it. */
  reaction: readonly [number, number];
  /** Seconds the jump key stays down (a tap cuts the jump short; the script holds it for the whole rise). */
  jumpHold: readonly [number, number];
  /** Seconds the view trails behind where the pilot wants to look. */
  aimLag: number;
  /** Radians (standard deviation) of the wandering error of the view. */
  aimNoise: number;
  /** Metres (standard deviation) the line wanders to either side of the intended one. */
  lineNoise: number;
  /** Chance of letting go of sprint on the last metres before a jump... */
  sprintLapse: number;
  /** ...and how many metres before the take-off that happens. */
  sprintLapseDistance: readonly [number, number];
  /** Chance, on the first attempt at a wall run, of steering into the wall once in the air instead of only jumping alongside it. */
  wallSteer: number;
  /** Where across the paved lane beside a wall-run wall the run-up goes: 0 brushes the wall, 0.5 is the middle of the lane. */
  laneShare: number;
  /** Sprint all the way, or only on the run-up to a gap that a running jump would not cross. */
  sprint: 'always' | 'gaps';
  /** Every further attempt at a leg multiplies its errors by this (1: never learns). */
  learning: number;
}

/** Somebody playing a first-person platformer for the first time: slow hands, a wandering view, tapped jumps. */
export const NOVICE: Omit<HumanProfile, 'seed'> = {
  pressError: [-1, 1],
  reaction: [0.18, 0.28],
  jumpHold: [0.07, 0.3],
  aimLag: 0.22,
  aimNoise: (5 * Math.PI) / 180,
  lineNoise: 0.45,
  sprintLapse: 0.3,
  sprintLapseDistance: [1, 4],
  wallSteer: 0.25,
  laneShare: 0.5,
  sprint: 'always',
  learning: 0.75,
};

/** A careful player: runs, and sprints only for the gaps that demand it. Otherwise as unpractised as the novice. */
export const CAUTIOUS: Omit<HumanProfile, 'seed'> = {
  ...NOVICE,
  sprintLapse: 0,
  sprint: 'gaps',
};

/** Somebody who knows the genre: tidy, but still a person. Expected to clear every challenge first time. */
export const COMPETENT: Omit<HumanProfile, 'seed'> = {
  pressError: [-0.5, 0.4],
  reaction: [0.14, 0.2],
  jumpHold: [0.25, 0.5],
  aimLag: 0.12,
  aimNoise: (2 * Math.PI) / 180,
  lineNoise: 0.2,
  sprintLapse: 0,
  sprintLapseDistance: [1, 4],
  wallSteer: 1,
  laneShare: 0.3,
  sprint: 'always',
  learning: 0.75,
};

export interface RoutePilot {
  (state: PlayerState): InputFrame;
  /** Index into `ROUTE_LEGS` of the leg being played (`ROUTE_LEGS.length` once the route is done). */
  legIndex(): number;
  /** Forgets the current leg; the next call finds it again. For when something else has moved the player. */
  relocate(): void;
}

type ActionKey = 'jump' | 'slide' | 'interact';

interface LegGeometry {
  leg: RouteLeg;
  dirX: number;
  dirZ: number;
  length: number;
  /** Yaw that looks along the leg. */
  heading: number;
  /** The key that goes down at `from`, or null for plain running legs. */
  action: ActionKey | null;
  /** Wall-run legs: +1 = the wall is on the runner's right, -1 = on the left. Otherwise 0. */
  wallSide: -1 | 0 | 1;
  /** A jump or wall run that a jump at running pace would not carry: it needs a sprint. */
  needsSprint: boolean;
}

/** The errors a human pilot makes on one attempt at a leg. */
interface AttemptErrors {
  attempt: number;
  /** Metres the press lands past the action point. */
  shift: number;
  /** Sprint is let go this many metres before the take-off (0: held). */
  lapseDistance: number;
  steersIntoWall: boolean;
}

const DT = PLAYER.fixedDt;
/** A human cannot snap-turn: the view turns at most one full revolution per second. */
const MAX_TURN_RATE = 2 * Math.PI;
/** The pilot aims at the point of the line it will reach in this many seconds... */
const LOOK_AHEAD_TIME = 0.45;
/** ...but never closer or further than this (metres). */
const MIN_LOOK_AHEAD = 2.5;
const MAX_LOOK_AHEAD = 5;
/** A waypoint counts as reached this far before its exact position. */
const ARRIVE_TOLERANCE = 0.05;
/** The leap off a wall run comes this far past the first safe touchdown point. */
const WALL_JUMP_PAST = 0.8;
/** A heading error is held from this far before the action point (see `PilotOptions.headingError`). */
const HEADING_WINDOW = 3;
/** A position change larger than this within one tick is a respawn or a teleport. */
const TELEPORT_DISTANCE = 1;
/** Placed closer than MIN_RUN_UP to a jump without speed, the pilot first backs off to RUN_UP. */
const MIN_RUN_UP = 5;
const RUN_UP = 8;
const RETREAT_ARRIVE_DISTANCE = 0.8;
const RETREAT_MAX_TIME = 4;
/** Below this speed on the ground, with forward held, the pilot is being blocked by something. */
const STALL_SPEED = 0.8;
const STALL_TIME = 0.5;
/** After this many hops that did not free it, a blocked pilot sidesteps around the obstacle instead... */
const HOPS_BEFORE_SIDESTEP = 2;
/** ...for this long, to one side and then to the other. */
const SIDESTEP_TIME = 0.9;
/** Moving at running pace for this long means the pilot is free again. */
const FREE_TIME = 1;
/** Seconds between repeated presses of a key that did not have its effect (E at a block, jump at a ledge). */
const RETRY_INTERVAL = 0.45;
/** A key that is pressed again must come up for a moment first. */
const REPRESS_GAP = 0.05;
/** Brought to a stop at a slide trunk or just before a take-off, the pilot backs off this far and comes again, as anyone would... */
const BACK_OFF = 6;
/** ...at most this many times in a row: after that it is simply stuck. */
const MAX_BACK_OFFS = 3;
/** A take-off closer than this to a pilot that has been stopped needs a new run-up. */
const BACK_OFF_BEFORE_JUMP = 3;
/** Seconds over which a person's view error and line error drift. */
const AIM_WANDER_TIME = 0.6;
const LINE_WANDER_TIME = 2.5;
/** A player who sprints only for the gaps starts this far before the take-off. */
const GAP_SPRINT_RUN_UP = 9;
/** A gap "demands" a sprint when a running jump would land less than this far inside the landing edge. */
const GAP_SPRINT_MARGIN = 0.8;

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function yawToward(dx: number, dz: number): number {
  // forward = (-sin yaw, -cos yaw)
  return Math.atan2(-dx, -dz);
}

function describeLeg(leg: RouteLeg): LegGeometry {
  const dx = leg.to[0] - leg.from[0];
  const dz = leg.to[2] - leg.from[2];
  const length = Math.hypot(dx, dz);
  const move = leg.move;
  let action: ActionKey | null = null;
  if (move === 'jump' || move === 'climb' || move === 'wallrun-left' || move === 'wallrun-right') action = 'jump';
  else if (move === 'slide') action = 'slide';
  else if (move === 'vault') action = 'interact';
  const wallSide = move === 'wallrun-right' ? 1 : move === 'wallrun-left' ? -1 : 0;
  // How far a jump at running pace flies before it is back at the landing height.
  const drop = Math.max(0, leg.from[1] - leg.to[1]);
  const airTime = (PLAYER.jumpSpeed + Math.sqrt(PLAYER.jumpSpeed ** 2 + 2 * PLAYER.gravity * drop)) / PLAYER.gravity;
  const runningJump = PLAYER.runSpeed * airTime;
  return {
    leg,
    dirX: dx / length,
    dirZ: dz / length,
    length,
    heading: yawToward(dx, dz),
    action,
    wallSide,
    needsSprint: wallSide !== 0 || (move === 'jump' && length - LANDING_INSET + GAP_SPRINT_MARGIN > runningJump),
  };
}

const LEGS: readonly LegGeometry[] = ROUTE_LEGS.map(describeLeg);

/** Signed distance of (x, z) along a leg, measured from its `from`. */
function alongLeg(geometry: LegGeometry, x: number, z: number): number {
  return (x - geometry.leg.from[0]) * geometry.dirX + (z - geometry.leg.from[2]) * geometry.dirZ;
}

/**
 * Creates a pilot for the route. Call the returned function once per physics tick with the
 * player's state; it returns the input for that tick (the same object every time).
 */
export function createRoutePilot(blueprint: LevelBlueprint, options: PilotOptions = {}): RoutePilot {
  const actionShift = options.actionShift ?? 0;
  const pressDelay = options.pressDelay ?? 0;
  const headingError = options.headingError ?? 0;
  const throttle = options.throttle ?? 1;
  const lineOffset = options.lineOffset ?? 0;
  const wallJumpEnabled = options.wallJump ?? true;
  const human = options.human;
  const random = createRandom(human?.seed ?? 0);
  const between = (range: readonly [number, number]): number => range[0] + (range[1] - range[0]) * random();
  /** A sample of the standard normal distribution (Box-Muller). */
  const gauss = (): number => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  /** The view a person turns toward is the one they wanted this many ticks ago. */
  const wantedYaws = new Float64Array(human ? Math.max(1, Math.round(human.aimLag / DT)) : 1);
  const drawn: Array<AttemptErrors | null> = LEGS.map(() => null);
  const respawnPoints: SpawnPoint[] = [blueprint.spawn, ...blueprint.checkpoints.map((checkpoint) => checkpoint.respawn)];

  const frame = createNeutralInput(blueprint.spawn.yaw);
  const attempts: number[] = LEGS.map(() => 0);
  const aim = { x: 0, z: 0 };

  let legIndex = -1;
  let ticks = 0;
  let yaw = blueprint.spawn.yaw;
  let lastX = 0;
  let lastY = 0;
  let lastZ = 0;

  /** The leg whose key press has been decided (it may still be waiting out `pressDelay`). */
  let actedLeg = -1;
  // Times at which a decided press goes down (-1: none waiting).
  let jumpDue = -1;
  let slideDue = -1;
  let interactDue = -1;
  let lastJumpPress = -Infinity;
  let lastSlidePress = -Infinity;
  let lastInteractPress = -Infinity;
  let jumpHolding = false;
  /** The slide key stays down until this leg is behind the pilot. */
  let slideLeg = -1;
  /** Wall-run leg on which the wall has been touched / the leap off it has been made. */
  let attachedLeg = -1;
  let wallJumpedLeg = -1;
  // Getting past something that blocks the way: hops first, then sidesteps.
  let stalledFor = 0;
  let freeFor = 0;
  let stallHops = 0;
  let sidestepUntil = -1;
  let sidestepSide = 1;
  let backOffs = 0;
  // A person's wandering errors: of the view (radians) and of the line (metres to the left).
  let aimWander = 0;
  let lineWander = 0;
  let jumpReleaseAt = 0;

  // Backing off to get a run-up (see MIN_RUN_UP).
  let retreating = false;
  let retreatX = 0;
  let retreatZ = 0;
  let retreatLeg = 0;
  let retreatUntil = 0;

  /** True when the configured execution errors apply to the current (or coming) attempt at this leg. */
  const isPerturbed = (index: number): boolean => {
    if (options.only !== undefined && LEGS[index].leg.name !== options.only) return false;
    if (options.attempts === undefined) return true;
    const attempt = attempts[index] + (actedLeg === index ? 0 : 1);
    return attempt <= options.attempts;
  };

  /** The errors of the current (or coming) attempt at a leg: drawn once per attempt, smaller with practice. */
  const errorsOf = (index: number, profile: HumanProfile): AttemptErrors => {
    const attempt = attempts[index] + (actedLeg === index ? 0 : 1);
    let errors = drawn[index];
    if (errors === null || errors.attempt !== attempt) {
      const care = Math.pow(profile.learning, attempt - 1);
      errors = {
        attempt,
        shift: between(profile.pressError) * care,
        lapseDistance: random() < profile.sprintLapse * care ? between(profile.sprintLapseDistance) : 0,
        steersIntoWall: random() >= (1 - profile.wallSteer) * care,
      };
      drawn[index] = errors;
    }
    return errors;
  };

  /** The point `distance` metres ahead of the start of leg `index`, following the route through later legs. */
  const pointAhead = (index: number, distance: number): void => {
    let i = index;
    let left = distance;
    while (left > LEGS[i].length && i < LEGS.length - 1) {
      left -= LEGS[i].length;
      i++;
    }
    const geometry = LEGS[i];
    aim.x = geometry.leg.from[0] + geometry.dirX * left;
    aim.z = geometry.leg.from[2] + geometry.dirZ * left;
  };

  /** The point `distance` metres before the start of leg `index`; returns the leg it lies on. */
  const pointBehind = (index: number, distance: number): number => {
    let i = index;
    let left = distance;
    while (i > 0) {
      i--;
      if (left <= LEGS[i].length) break;
      left -= LEGS[i].length;
    }
    const geometry = LEGS[i];
    const along = Math.max(0, geometry.length - left);
    aim.x = geometry.leg.from[0] + geometry.dirX * along;
    aim.z = geometry.leg.from[2] + geometry.dirZ * along;
    return i;
  };

  const forgetKeys = (): void => {
    actedLeg = -1;
    jumpDue = -1;
    slideDue = -1;
    interactDue = -1;
    jumpHolding = false;
    slideLeg = -1;
    attachedLeg = -1;
    wallJumpedLeg = -1;
    stalledFor = 0;
    freeFor = 0;
    stallHops = 0;
    sidestepUntil = -1;
  };

  /**
   * Finds the leg the player is on after a spawn, respawn or teleport: the nearest one, height
   * included so the two levels of a stepped roof are told apart. Standing right before a jump
   * with no speed, the pilot first backs off for a run-up, as anyone would.
   */
  const locate = (state: PlayerState): void => {
    const position = state.position;
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < LEGS.length; i++) {
      const geometry = LEGS[i];
      const leg = geometry.leg;
      const along = clamp(alongLeg(geometry, position.x, position.z), 0, geometry.length);
      const share = along / geometry.length;
      const x = leg.from[0] + geometry.dirX * along;
      const y = leg.from[1] + (leg.to[1] - leg.from[1]) * share;
      const z = leg.from[2] + geometry.dirZ * along;
      const distance = Math.hypot(position.x - x, position.z - z) + 2 * Math.abs(position.y - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    legIndex = best;
    forgetKeys();
    retreating = false;
    backOffs = 0;

    // The view: a respawn turns the player to face the route; anywhere else, look along the leg.
    yaw = LEGS[best].heading;
    for (const point of respawnPoints) {
      if (Math.hypot(position.x - point.x, position.y - point.y, position.z - point.z) < 0.3) yaw = point.yaw;
    }
    wantedYaws.fill(yaw);

    // Distance to the next jump or wall run. Without speed and without room, back off first.
    let jumpLeg = -1;
    let runUp = -alongLeg(LEGS[best], position.x, position.z);
    for (let i = best; i < LEGS.length && runUp < MIN_RUN_UP; i++) {
      const move = LEGS[i].leg.move;
      if (move === 'jump' || move === 'wallrun-left' || move === 'wallrun-right') {
        jumpLeg = i;
        break;
      }
      runUp += LEGS[i].length;
    }
    if (jumpLeg > 0 && state.speed < PLAYER.runSpeed) {
      retreatLeg = pointBehind(jumpLeg, RUN_UP);
      retreatX = aim.x;
      retreatZ = aim.z;
      retreatUntil = ticks * DT + RETREAT_MAX_TIME;
      retreating = true;
    }
  };

  const legDone = (geometry: LegGeometry, along: number, state: PlayerState): boolean => {
    if (along < geometry.length - ARRIVE_TOLERANCE) return false;
    // Moves through the air are over when the feet are down again; a vault when its motion ends.
    if (geometry.action === 'jump') return state.grounded;
    if (geometry.action === 'interact') return state.mode !== 'vault';
    return true;
  };

  const turnToward = (target: number): void => {
    const step = MAX_TURN_RATE * DT;
    yaw = wrapAngle(yaw + clamp(wrapAngle(target - yaw), -step, step));
  };

  const pilot = (state: PlayerState): InputFrame => {
    const position = state.position;
    const time = ticks * DT;
    const jumped = Math.hypot(position.x - lastX, position.y - lastY, position.z - lastZ) > TELEPORT_DISTANCE;
    if (legIndex < 0 || jumped) locate(state);
    lastX = position.x;
    lastY = position.y;
    lastZ = position.z;
    ticks++;

    frame.moveX = 0;
    frame.moveZ = 0;
    frame.sprint = false;
    frame.jumpPressed = false;
    frame.slidePressed = false;
    frame.interactPressed = false;
    frame.jumpHeld = false;
    frame.slideHeld = false;
    frame.pitch = 0;

    if (retreating) {
      const distance = Math.hypot(retreatX - position.x, retreatZ - position.z);
      if (distance < RETREAT_ARRIVE_DISTANCE || time > retreatUntil) {
        retreating = false;
        legIndex = retreatLeg;
      } else {
        turnToward(yawToward(retreatX - position.x, retreatZ - position.z));
        frame.moveZ = 1;
        frame.sprint = true;
        frame.yaw = yaw;
        // Something low lies across the way back (a pipe, a duct): hop it, as on the way forward.
        stalledFor = state.grounded && state.speed < STALL_SPEED ? stalledFor + DT : 0;
        if (stalledFor > STALL_TIME) {
          frame.jumpPressed = true;
          stalledFor = 0;
        }
        frame.jumpHeld = frame.jumpPressed || (!state.grounded && state.velocity.y > 0);
        return frame;
      }
    }

    // ---- progress along the route ----
    while (legIndex < LEGS.length && legDone(LEGS[legIndex], alongLeg(LEGS[legIndex], position.x, position.z), state)) {
      legIndex++;
    }
    if (legIndex >= LEGS.length) {
      frame.yaw = yaw;
      return frame;
    }
    const current = LEGS[legIndex];
    const along = alongLeg(current, position.x, position.z);

    // ---- the next key press: on this leg if its key is still up, otherwise on the next one ----
    let actionIndex = -1;
    let pastActionPoint = 0;
    if (current.action !== null && actedLeg !== legIndex) {
      actionIndex = legIndex;
      pastActionPoint = along;
    } else if (legIndex + 1 < LEGS.length && LEGS[legIndex + 1].action !== null && actedLeg !== legIndex + 1) {
      actionIndex = legIndex + 1;
      pastActionPoint = along - current.length;
    }
    if (actionIndex >= 0) {
      const perturbed = isPerturbed(actionIndex);
      const shift = human ? errorsOf(actionIndex, human).shift : perturbed ? actionShift : 0;
      // The tick nearest to the action point: half a tick of travel either side.
      if (pastActionPoint >= shift - state.speed * DT * 0.5) {
        const due = time + (perturbed ? pressDelay : 0);
        const key = LEGS[actionIndex].action;
        if (key === 'jump') jumpDue = due;
        else if (key === 'slide' && !options.noSlide) slideDue = due;
        else if (key === 'interact') interactDue = due;
        actedLeg = actionIndex;
        attempts[actionIndex]++;
      }
    }

    // ---- the move in progress (or about to start) and whether its execution errors apply ----
    const moveIndex = current.action !== null ? legIndex : actionIndex;
    const perturbedMove = moveIndex >= 0 && isPerturbed(moveIndex);
    const onWallRunLeg = current.wallSide !== 0 && actedLeg === legIndex;
    if (onWallRunLeg && state.mode === 'wallrun') attachedLeg = legIndex;

    // ---- wall run: leap off once the landing roof is safely underneath ----
    if (
      onWallRunLeg &&
      wallJumpEnabled &&
      state.mode === 'wallrun' &&
      wallJumpedLeg !== legIndex &&
      along >= current.length + WALL_JUMP_PAST
    ) {
      jumpDue = time + (human ? between(human.reaction) : perturbedMove ? pressDelay : 0);
      wallJumpedLeg = legIndex;
    }

    // ---- keys that did not have their effect are pressed again, as a player would ----
    const grounded = state.grounded && state.mode === 'ground';
    const belowLedge = current.leg.move === 'climb' && position.y < current.leg.to[1] - PLAYER.stepHeight;
    const reaction = human ? between(human.reaction) : 0;
    if (belowLedge && actedLeg === legIndex && grounded && jumpDue < 0 && time - lastJumpPress > RETRY_INTERVAL) {
      jumpDue = time + reaction;
    }
    if (
      current.action === 'interact' &&
      actedLeg === legIndex &&
      state.context === 'vault' &&
      state.mode !== 'vault' &&
      interactDue < 0 &&
      time - lastInteractPress > RETRY_INTERVAL
    ) {
      interactDue = time + reaction;
    }
    if (
      current.action === 'slide' &&
      slideLeg === legIndex &&
      grounded &&
      !state.crouching &&
      state.speed > PLAYER.slideMinSpeed &&
      slideDue < 0 &&
      time - lastSlidePress > RETRY_INTERVAL
    ) {
      slideLeg = -1;
      slideDue = time + REPRESS_GAP + reaction;
    }
    // Blocked by something low (a duct, a planter, the block that was meant to be vaulted): hop onto
    // it. Something too tall to hop (a tank, a mast) is walked around, as anyone would.
    stalledFor = grounded && !state.crouching && state.speed < STALL_SPEED ? stalledFor + DT : 0;
    freeFor = state.speed > PLAYER.runSpeed ? freeFor + DT : 0;
    if (freeFor > FREE_TIME) stallHops = 0;
    const sidestepping = time < sidestepUntil;
    const next = legIndex + 1 < LEGS.length ? LEGS[legIndex + 1] : null;
    const jumpIsNext = next !== null && next.action === 'jump' && next.leg.move !== 'climb' && current.length - along < BACK_OFF_BEFORE_JUMP;
    const needsRunUp = current.action === 'slide' || (current.action === null && jumpIsNext);
    if (stalledFor > STALL_TIME && needsRunUp && backOffs < MAX_BACK_OFFS) {
      // Ran into the trunk on its feet, or was stopped at the edge: speed is needed, so back off and come again.
      backOffs++;
      // Stopped by the parapet beside the take-off before the key went down: that was an attempt too,
      // so the errors of the next one are drawn afresh (and "first attempt only" errors are spent).
      if (jumpIsNext && actedLeg !== legIndex + 1) attempts[legIndex + 1]++;
      forgetKeys();
      retreatLeg = pointBehind(current.action === 'slide' ? legIndex : legIndex + 1, BACK_OFF);
      retreatX = aim.x;
      retreatZ = aim.z;
      retreatUntil = time + RETREAT_MAX_TIME;
      retreating = true;
    } else if (stalledFor > STALL_TIME && !sidestepping && jumpDue < 0 && time - lastJumpPress > RETRY_INTERVAL) {
      if (stallHops < HOPS_BEFORE_SIDESTEP) {
        jumpDue = time;
        stallHops++;
      } else {
        // Toward the line when off it, otherwise the side not tried last.
        const offLine = (position.x - current.leg.from[0]) * -current.dirZ + (position.z - current.leg.from[2]) * current.dirX;
        sidestepSide = offLine > 0.5 ? -1 : offLine < -0.5 ? 1 : -sidestepSide;
        sidestepUntil = time + SIDESTEP_TIME;
        stallHops = 0;
        stalledFor = 0;
      }
    }

    // ---- press and hold ----
    if (jumpDue >= 0 && time >= jumpDue - 1e-9) {
      frame.jumpPressed = true;
      jumpHolding = true;
      jumpDue = -1;
      lastJumpPress = time;
      jumpReleaseAt = human ? time + between(human.jumpHold) : Infinity;
    } else if (jumpHolding && (state.mode !== 'air' || state.velocity.y <= 0 || time >= jumpReleaseAt)) {
      // The script holds for the whole rise (letting go early cuts the jump short); a person taps.
      jumpHolding = false;
    }
    frame.jumpHeld = jumpHolding;

    if (slideDue >= 0 && time >= slideDue - 1e-9) {
      frame.slidePressed = true;
      slideDue = -1;
      lastSlidePress = time;
      slideLeg = actedLeg >= legIndex && LEGS[actedLeg].action === 'slide' ? actedLeg : legIndex;
    }
    frame.slideHeld = slideLeg >= legIndex;

    if (interactDue >= 0 && time >= interactDue - 1e-9) {
      frame.interactPressed = true;
      interactDue = -1;
      lastInteractPress = time;
    }

    // ---- steering ----
    const lookAhead = clamp(state.speed * LOOK_AHEAD_TIME, MIN_LOOK_AHEAD, MAX_LOOK_AHEAD);
    pointAhead(legIndex, Math.max(0, along) + lookAhead);
    if (human) {
      // Ornstein-Uhlenbeck drift: errors that wander smoothly around zero, as a hand on a mouse does.
      aimWander += (-aimWander / AIM_WANDER_TIME) * DT + human.aimNoise * Math.sqrt((2 * DT) / AIM_WANDER_TIME) * gauss();
      lineWander += (-lineWander / LINE_WANDER_TIME) * DT + human.lineNoise * Math.sqrt((2 * DT) / LINE_WANDER_TIME) * gauss();
      // Beside a wall-run wall the script brushes the glass; a person runs somewhere on the paved lane.
      const wallSide = current.wallSide !== 0 ? current.wallSide : legIndex + 1 < LEGS.length ? LEGS[legIndex + 1].wallSide : 0;
      const offWall = wallSide * Math.max(0, human.laneShare * WALL_LANE_WIDTH - WALL_RUN_OFFSET);
      // To the left of a leg heading (dirX, dirZ) is (dirZ, -dirX).
      aim.x += current.dirZ * (lineWander + offWall);
      aim.z -= current.dirX * (lineWander + offWall);
    }
    if (perturbedMove && lineOffset !== 0) {
      aim.x += current.dirZ * lineOffset;
      aim.z -= current.dirX * lineOffset;
    }
    let target = yawToward(aim.x - position.x, aim.z - position.z);

    if (onWallRunLeg && wallJumpedLeg !== legIndex) {
      if (state.mode === 'wallrun') {
        target = current.heading;
      } else if (attachedLeg !== legIndex && !state.grounded) {
        // Off the edge: look along the wall and hold the strafe key into it until the body meets it.
        // (A person new to wall runs only jumps alongside the wall, as the hint says.)
        target = current.heading;
        if (!human || errorsOf(legIndex, human).steersIntoWall) frame.moveX = current.wallSide;
      }
    }
    if (perturbedMove && headingError !== 0 && state.mode !== 'wallrun') {
      const committed =
        moveIndex === legIndex ? wallJumpedLeg !== legIndex && attachedLeg !== legIndex : along - current.length >= -HEADING_WINDOW;
      if (committed) target = LEGS[moveIndex].heading + headingError;
    }
    if (human) {
      const slot = ticks % wantedYaws.length;
      const wanted = target + aimWander;
      target = wantedYaws[slot];
      wantedYaws[slot] = wanted;
    }
    turnToward(target);

    if (time < sidestepUntil) {
      // Eyes on the line, feet to the side.
      frame.moveX = sidestepSide;
    } else {
      frame.moveZ = perturbedMove ? throttle : 1;
      frame.sprint = current.leg.move !== 'run';
      if (human) frame.sprint = frame.sprint && humanSprints(human, along);
    }
    frame.yaw = yaw;
    return frame;
  };

  /** Whether a person holds sprint here: not through a lapse before a take-off, and for some only where a gap demands it. */
  const humanSprints = (profile: HumanProfile, along: number): boolean => {
    // The next jump or wall run, and how far away its take-off is.
    let ahead = -along;
    let jumpIndex = -1;
    for (let i = legIndex; i < LEGS.length && ahead <= GAP_SPRINT_RUN_UP; i++) {
      const move = LEGS[i].leg.move;
      if (move === 'jump' || LEGS[i].wallSide !== 0) {
        jumpIndex = i;
        break;
      }
      ahead += LEGS[i].length;
    }
    if (jumpIndex < 0) return profile.sprint === 'always';
    const lapse = errorsOf(jumpIndex, profile).lapseDistance;
    if (lapse > 0 && ahead <= lapse) return false;
    return profile.sprint === 'always' || LEGS[jumpIndex].needsSprint;
  };

  return Object.assign(pilot, {
    legIndex: () => Math.max(0, legIndex),
    relocate: () => {
      legIndex = -1;
    },
  });
}

// ---------------------------------------------------------------------------------- harness

export interface RunOptions {
  pilot?: PilotOptions;
  /** Movement tuning overrides (for example `{ flowBonusSpeed: 0 }` for a player who never builds flow). */
  config?: Partial<PlayerConfig>;
  /** Where the run starts (default: the level's spawn point). */
  start?: SpawnPoint;
  /** Index of the checkpoint already reached at the start (default -1: none). */
  startCheckpoint?: number;
  /**
   * Scripted input that takes the controls from the pilot: called every tick with the pilot's
   * current leg index, and used for as long as it returns a frame. When it returns null the
   * pilot plays, finding its own place on the route again after a scripted stretch.
   */
  script?: (state: PlayerState, time: number, legIndex: number) => InputFrame | null;
  /** Stop once the pilot has completed the leg with this name. */
  stopAfterLeg?: string;
  /** Stop once this checkpoint (index) has been reached. */
  stopAtCheckpoint?: number;
  /** Stop at the first fall instead of carrying on from the checkpoint. */
  stopOnRespawn?: boolean;
  /** Give up after this many simulated seconds (default 240). */
  maxTime?: number;
  /** Seconds without any progress along the route after which the run counts as stuck (default 10). */
  stuckTime?: number;
  /** Seconds between path samples (default 0.1). */
  sampleInterval?: number;
  /** Called after every tick, for measurements the result does not carry. */
  observe?: (state: PlayerState, time: number, legIndex: number) => void;
}

export interface PathSample {
  time: number;
  x: number;
  y: number;
  z: number;
  speed: number;
  mode: MoveMode;
  /** Name of the leg the pilot was on. */
  leg: string;
}

export interface TimedEvent {
  time: number;
  leg: string;
  event: PlayerEvent;
  /** Feet position and horizontal velocity at the moment of the event. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
}

export interface LegTiming {
  name: string;
  move: RouteLeg['move'];
  section: number;
  start: number;
  end: number;
}

export interface RespawnRecord {
  time: number;
  /** Seconds between the feet last being on the ground and the respawn. */
  fallTime: number;
  leg: string;
  x: number;
  y: number;
  z: number;
}

export type StopReason = 'finished' | 'leg' | 'checkpoint' | 'respawn' | 'stuck' | 'timeout';

export interface RunResult {
  finished: boolean;
  stopped: StopReason;
  /** Simulated seconds from the first tick to the end of the run. */
  time: number;
  respawns: number;
  respawnLog: RespawnRecord[];
  /** Time each checkpoint was reached, by checkpoint index (NaN: never). */
  checkpointTimes: number[];
  /** Checkpoint indices in the order they were reached. */
  checkpointOrder: number[];
  /** Seconds spent in each section, 1..7 by index 0..6 (between checkpoints; NaN when not completed). */
  sectionTimes: number[];
  path: PathSample[];
  /** Every player event except footsteps. */
  events: TimedEvent[];
  eventCounts: Record<PlayerEventType, number>;
  /** Every visit of a leg, in order (a leg is listed again after a respawn). */
  legs: LegTiming[];
  /** Where and how the run ended when it did not reach its goal; empty on success. */
  stuck: string;
  /** Final feet position and state. */
  end: { x: number; y: number; z: number; mode: MoveMode; grounded: boolean; speed: number; leg: string };
}

const worlds = new WeakMap<LevelBlueprint, CollisionWorld>();

/** The collision world of a blueprint (built once per blueprint: it is static). */
export function worldOf(blueprint: LevelBlueprint): CollisionWorld {
  let world = worlds.get(blueprint);
  if (!world) {
    world = CollisionWorld.fromBlueprint(blueprint);
    worlds.set(blueprint, world);
  }
  return world;
}

function legName(index: number): string {
  return index < ROUTE_LEGS.length ? ROUTE_LEGS[index].name : 'done';
}

function emptyCounts(): Record<PlayerEventType, number> {
  return {
    jump: 0,
    land: 0,
    footstep: 0,
    slideStart: 0,
    slideEnd: 0,
    wallRunStart: 0,
    wallRunEnd: 0,
    vaultStart: 0,
    vaultEnd: 0,
    mantleStart: 0,
    mantleEnd: 0,
    bump: 0,
  };
}

/**
 * Plays the level headlessly with the pilot, under the same per-tick rules as `Game.tick`:
 * step the player, activate checkpoints, complete the run inside the finish box, and
 * respawn at the latest checkpoint below `killY`.
 */
export function runRoute(blueprint: LevelBlueprint, options: RunOptions = {}): RunResult {
  const world = worldOf(blueprint);
  const player = new PlayerController(world, createPlayerConfig(options.config));
  const state = player.state;
  const dt = player.config.fixedDt;
  const tracker = new CheckpointTracker(blueprint.checkpoints, blueprint.spawn);
  const pilot = createRoutePilot(blueprint, options.pilot);

  const startCheckpoint = options.startCheckpoint ?? -1;
  if (startCheckpoint >= 0) {
    const trigger = blueprint.checkpoints[startCheckpoint].trigger;
    tracker.update((trigger.minX + trigger.maxX) / 2, (trigger.minY + trigger.maxY) / 2, (trigger.minZ + trigger.maxZ) / 2);
  }
  player.respawn(options.start ?? tracker.respawnPoint);

  const maxTime = options.maxTime ?? 240;
  const stuckTime = options.stuckTime ?? 10;
  const sampleInterval = options.sampleInterval ?? 0.1;
  const stopLeg = options.stopAfterLeg === undefined ? -1 : ROUTE_LEGS.findIndex((leg) => leg.name === options.stopAfterLeg);
  if (options.stopAfterLeg !== undefined && stopLeg < 0) throw new Error(`runRoute: unknown leg '${options.stopAfterLeg}'`);

  const checkpointTimes: number[] = blueprint.checkpoints.map(() => Number.NaN);
  const checkpointOrder: number[] = [];
  const path: PathSample[] = [];
  const events: TimedEvent[] = [];
  const eventCounts = emptyCounts();
  const legs: LegTiming[] = [];
  const respawnLog: RespawnRecord[] = [];

  let time = 0;
  let ticks = 0;
  const script = options.script;
  let scripted = false;
  let piloting = false;
  let currentLeg = -1;
  let furthestLeg = -1;
  let lastProgressTime = 0;
  let lastGroundedTime = 0;
  let nextSampleTime = 0;
  let stopped: StopReason = 'timeout';

  player.onEvent((event) => {
    eventCounts[event.type]++;
    if (event.type === 'footstep') return;
    const { position, velocity } = state;
    events.push({ time, leg: legName(Math.max(0, currentLeg)), event: { ...event }, x: position.x, y: position.y, z: position.z, vx: velocity.x, vz: velocity.z });
  });

  const enterLeg = (index: number): void => {
    if (legs.length > 0) legs[legs.length - 1].end = time;
    // Legs passed within a single tick (a long leap can clear a short one) are listed with no duration.
    const first = currentLeg >= 0 && index > currentLeg ? currentLeg + 1 : index;
    for (let i = first; i <= index && i < ROUTE_LEGS.length; i++) {
      const leg = ROUTE_LEGS[i];
      legs.push({ name: leg.name, move: leg.move, section: leg.section, start: time, end: time });
    }
    currentLeg = index;
  };

  while (time < maxTime) {
    let input: InputFrame | null = script ? script(state, time, Math.max(0, currentLeg)) : null;
    if (input === null) {
      if (scripted) pilot.relocate();
      scripted = false;
      input = pilot(state);
      piloting = true;
    } else {
      scripted = true;
    }
    player.step(input);
    ticks++;
    time = ticks * dt;

    if (piloting && !scripted) {
      const index = pilot.legIndex();
      // Set back to an earlier leg (after a fall or a detour), progress is measured from there again.
      if (index < currentLeg) furthestLeg = index - 1;
      if (index !== currentLeg) enterLeg(index);
      if (index > furthestLeg) {
        furthestLeg = index;
        lastProgressTime = time;
      }
    }
    if (state.grounded) lastGroundedTime = time;

    const feet = state.position;
    const reachedBefore = tracker.index;
    if (tracker.update(feet.x, feet.y, feet.z)) {
      for (let i = reachedBefore + 1; i <= tracker.index; i++) {
        if (i === tracker.index) checkpointTimes[i] = time;
      }
      checkpointOrder.push(tracker.index);
      lastProgressTime = time;
    }
    if (time >= nextSampleTime) {
      nextSampleTime += sampleInterval;
      path.push({ time, x: feet.x, y: feet.y, z: feet.z, speed: state.speed, mode: state.mode, leg: legName(Math.max(0, currentLeg)) });
    }
    if (options.observe) options.observe(state, time, Math.max(0, currentLeg));

    if (pointInBox(feet.x, feet.y, feet.z, blueprint.finish)) {
      stopped = 'finished';
      break;
    }
    if (feet.y < blueprint.killY) {
      respawnLog.push({ time, fallTime: time - lastGroundedTime, leg: legName(Math.max(0, currentLeg)), x: feet.x, y: feet.y, z: feet.z });
      if (options.stopOnRespawn) {
        stopped = 'respawn';
        break;
      }
      player.respawn(tracker.respawnPoint);
      // A fall is not being stuck: the clock for that starts again, from the checkpoint.
      furthestLeg = -1;
      lastProgressTime = time;
      lastGroundedTime = time;
    }
    if (stopLeg >= 0 && piloting && currentLeg > stopLeg) {
      stopped = 'leg';
      break;
    }
    if (options.stopAtCheckpoint !== undefined && tracker.index >= options.stopAtCheckpoint) {
      stopped = 'checkpoint';
      break;
    }
    if (time - lastProgressTime > stuckTime) {
      stopped = 'stuck';
      break;
    }
  }
  if (legs.length > 0) legs[legs.length - 1].end = time;

  const finished = stopped === 'finished';
  const sectionTimes: number[] = [];
  for (let section = 0; section <= blueprint.checkpoints.length; section++) {
    const from = section === 0 ? 0 : checkpointTimes[section - 1];
    const to = section === blueprint.checkpoints.length ? (finished ? time : Number.NaN) : checkpointTimes[section];
    sectionTimes.push(to - from);
  }

  const leg = legName(Math.max(0, currentLeg));
  const where = `(${state.position.x.toFixed(2)}, ${state.position.y.toFixed(2)}, ${state.position.z.toFixed(2)})`;
  let stuck = '';
  if (stopped === 'stuck' || stopped === 'timeout') {
    const recent = events
      .slice(-6)
      .map((entry) => `${entry.event.type}@${entry.time.toFixed(2)}`)
      .join(' ');
    stuck = `${stopped} at ${time.toFixed(2)} s on leg '${leg}' at ${where}, mode ${state.mode}, grounded ${state.grounded}, speed ${state.speed.toFixed(2)}; last events: ${recent}`;
  } else if (stopped === 'respawn') {
    const fall = respawnLog[respawnLog.length - 1];
    stuck = `fell at ${time.toFixed(2)} s on leg '${fall.leg}' at (${fall.x.toFixed(2)}, ${fall.y.toFixed(2)}, ${fall.z.toFixed(2)})`;
  }

  return {
    finished,
    stopped,
    time,
    respawns: respawnLog.length,
    respawnLog,
    checkpointTimes,
    checkpointOrder,
    sectionTimes,
    path,
    events,
    eventCounts,
    legs,
    stuck,
    end: { x: state.position.x, y: state.position.y, z: state.position.z, mode: state.mode, grounded: state.grounded, speed: state.speed, leg },
  };
}
