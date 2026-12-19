/**
 * A scripted runner for the level.
 *
 * `RouteBot` follows a list of waypoints and turns them into the same
 * InputFrames a player's keyboard and mouse would produce: it looks at the
 * next waypoint, holds forward + sprint, presses jump at edges, holds the
 * slide key under ducts, presses E when the vault prompt shows and steers
 * into walls for wall runs.
 *
 * `runRoute` steps the REAL PlayerController and CheckpointSystem with it at
 * FIXED_DT, respawning at the active checkpoint whenever a fall is reported,
 * exactly like the game loop does, and reports what happened (time, distance,
 * falls, checkpoint times, hint zones entered...).
 *
 * The bot can be made imperfect on purpose (early jumps, a lateral offset,
 * slow reactions, different wall-jump habits) to prove the level is fair.
 */
import { FIXED_DT } from '../src/core/constants';
import type { InputFrame, LevelBox, LevelLayout, PlayerEvent, PlayerSnapshot, TriggerBox, Vec3Like } from '../src/core/types';
import { PlayerController } from '../src/player/PlayerController';
import { TUNING } from '../src/player/Tuning';
import { CheckpointSystem } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { BRIDGE, COMBO_VAULT, LANES, PLANK_4, PLANK_5, ROOFS, SLIDE_OBSTACLES, TUTORIAL_CURB, TUTORIAL_VAULT } from '../src/world/LevelLayout';

// ---------------------------------------------------------------------------
// Route description
// ---------------------------------------------------------------------------

export interface Waypoint {
  x: number;
  z: number;
  /** Press jump when the feet reach this point (it lies on a take-off edge, or in front of something to hop). */
  jump?: boolean;
  /** 'start': press and hold the slide key from here. 'end': release it here. */
  slide?: 'start' | 'end';
  /** On the way to this waypoint, press E whenever the vault prompt shows. */
  vault?: boolean;
  /** The leg to this waypoint is a wall run: -1 = wall on the runner's left, +1 = on the right. */
  wall?: -1 | 1;
  /** Jump off the wall this many metres before this waypoint (measured along the leg). */
  wallJumpAt?: number;
  /** Share (0..1) of the test's lateral offset applied here. 1 by default; less where the route is narrow. */
  lateral?: number;
  note?: string;
}

export interface Route {
  waypoints: Waypoint[];
  /** For every checkpoint index: the first waypoint to head for after (re)spawning there. */
  sectionStart: number[];
}

/** How far before a duct the slide key goes down, and how far past it the key comes up. */
const SLIDE_LEAD = 3.5;
const SLIDE_TAIL = 1.0;

/** The intended line through the level, built from the same geometry constants as the layout. */
export function buildRoute(): Route {
  const waypoints: Waypoint[] = [];
  const sectionStart: number[] = [];
  const add = (x: number, z: number, extra: Partial<Waypoint> = {}): void => {
    waypoints.push({ x, z, ...extra });
  };
  const section = (): void => {
    sectionStart.push(waypoints.length);
  };
  const { A, B, C, D, F, G, H, I, J, K, L1, L2, L3, L4 } = ROOFS;
  const [tutorialDuct, duct1, duct2, duct3a, duct3b, comboDuct] = SLIDE_OBSTACLES as readonly [
    (typeof SLIDE_OBSTACLES)[number],
    (typeof SLIDE_OBSTACLES)[number],
    (typeof SLIDE_OBSTACLES)[number],
    (typeof SLIDE_OBSTACLES)[number],
    (typeof SLIDE_OBSTACLES)[number],
    (typeof SLIDE_OBSTACLES)[number],
  ];
  const north = LANES.north;
  const east = LANES.east;
  const west = LANES.west;

  // --- 0: tutorial roof A, heading north -----------------------------------
  section();
  add(north, 7);
  add(north, TUTORIAL_CURB.to + 1.5, { jump: true, note: 'hop the cable tray' });
  add(north, TUTORIAL_VAULT.from - 2.2, { vault: true, note: 'vault the red wall' });
  add(north, tutorialDuct.to + SLIDE_LEAD, { slide: 'start' });
  add(north, tutorialDuct.from - SLIDE_TAIL, { slide: 'end' });
  add(north, A.z0 + 3);
  add(north, A.z0, { jump: true, note: 'A -> B' });

  // --- 1: rooftop jumps ------------------------------------------------------
  section();
  add(north, -41.5);
  add(north, B.z0 + 4);
  add(north, B.z0, { jump: true, note: 'B -> C' });
  add(north, -62);
  add(north, BRIDGE.z1, { lateral: 0.5, note: 'bridge start' });
  add(north, BRIDGE.z0, { lateral: 0.5, note: 'bridge end' });
  add(north, east + 1, { note: 'turn east on D' });
  add(D.x1 - 3.5, east);
  add(D.x1, east, { jump: true, note: 'D -> E (drop)' });
  add(22, east);
  add(31, east);
  add(F.x0 - 1.4, east, { jump: true, note: 'jump + mantle onto F' });
  add(F.x0 + 3.5, east);
  add(F.x1 - 4, east);
  add(F.x1, east, { jump: true, note: 'F -> G' });

  // --- 2: sliding challenge on G, heading east ------------------------------------
  section();
  add(64.5, east);
  add(duct1.from - SLIDE_LEAD, east, { slide: 'start' });
  add(duct1.to + SLIDE_TAIL, east, { slide: 'end' });
  add(duct2.from - SLIDE_LEAD, east, { slide: 'start' });
  add(duct2.to + SLIDE_TAIL, east, { slide: 'end' });
  add(duct3a.from - 2.5, east, { slide: 'start' });
  add(duct3b.to + SLIDE_TAIL, east, { slide: 'end' });
  add(102.5, east - 0.6);

  // --- 3: wall run G -> H (wall on the left) ---------------------------------------
  section();
  // The planks are 1.2 m wide: only half of the test's lateral offset fits on them.
  add(107.5, LANES.wallRun4, { lateral: 0.5, note: 'onto the wall lane' });
  add(PLANK_4.x0, LANES.wallRun4, { lateral: 0.5, note: 'onto the plank' });
  add(PLANK_4.x1, LANES.wallRun4, { lateral: 0.5, jump: true, note: 'G -> H wall run' });
  add(H.x0 + 3.5, LANES.wallRun4, { lateral: 0.5, wall: -1 });

  // --- 4: combination, heading south --------------------------------------------------
  section();
  add(LANES.south, -88);
  add(LANES.south, H.z1 - 4);
  add(LANES.south, H.z1, { jump: true, note: 'H -> I' });
  add(LANES.south, -71.5);
  add(LANES.south, COMBO_VAULT.to + 2.5, { vault: true, note: 'vault the red barrier' });
  add(LANES.wallRun5, I.z1 - 4, { lateral: 0.5, note: 'onto the wall lane' });
  add(LANES.wallRun5, PLANK_5.z0, { lateral: 0.5, note: 'onto the plank' });
  add(LANES.wallRun5, PLANK_5.z1, { lateral: 0.5, jump: true, note: 'I -> J wall run' });
  add(LANES.wallRun5, J.z0 + 3.6, { lateral: 0.5, wall: 1, wallJumpAt: 6.5 });
  add(LANES.southExit, comboDuct.from - SLIDE_LEAD, { slide: 'start' });
  add(LANES.southExit, comboDuct.to + SLIDE_TAIL, { slide: 'end' });
  add(LANES.southExit, J.z1 - 3.9);
  add(LANES.southExit, J.z1, { jump: true, note: 'J -> K' });

  // --- 5: final sprint, heading west ----------------------------------------------------
  section();
  add(133, west, { note: 'turn west on K' });
  add(K.x0 + 4, west);
  add(K.x0, west, { jump: true, note: 'K -> L1' });
  for (const roof of [L1, L2, L3, L4]) {
    add(roof.x0 + 4, west);
    add(roof.x0, west, { jump: true, note: 'staircase' });
  }
  add(44, west);
  add(31, west, { note: 'through the finish gate' });

  return { waypoints, sectionStart };
}

// ---------------------------------------------------------------------------
// The bot
// ---------------------------------------------------------------------------

export interface BotOptions {
  /** The jump key goes down this many metres before the take-off point. */
  jumpEarly: number;
  /** Lateral offset of the whole line in metres (positive = to the left of the travel direction). */
  lateralOffset: number;
  /**
   * Slow reactions, in seconds: steering lags by this much, and the slide
   * key, E and wall jumps come this much late. After a respawn the runner
   * stands still for this long. Jumps at edges are anticipated, not delayed.
   */
  reactionDelay: number;
  /** 'planned': jump off walls where the route says so. 'never': ride every wall run to its end. 'early': jump off 3 m sooner. */
  wallJump: 'planned' | 'never' | 'early';
  /** How far (radians) the airborne bot looks towards the wall of a wall-run leg until it attaches. 0 = looks straight ahead. */
  wallSteer: number;
}

export const REFERENCE_BOT: BotOptions = { jumpEarly: 0.1, lateralOffset: 0, reactionDelay: 0, wallJump: 'planned', wallSteer: 0 };

/** A waypoint counts as reached this far before its plane (the bot starts turning a little early, like a person). */
const REACH_DISTANCE = 0.3;
/** The jump key is held this long at most (long enough for a full-height jump). */
const JUMP_HOLD_TIME = 0.6;

interface ScheduledAction {
  time: number;
  run: () => void;
}

export class RouteBot {
  readonly route: Route;
  readonly options: BotOptions;
  /** Index of the waypoint the bot is heading for. */
  index = 0;
  /** Simulated time, advanced by `update`. */
  time = 0;
  /** Time of the latest waypoint advance or restart (for stuck detection). */
  lastProgressTime = 0;

  private readonly input: InputFrame = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
    yaw: 0,
    pitch: 0,
  };
  /** Where the current leg started (previous waypoint, or the spawn). */
  private legFromX = 0;
  private legFromZ = 0;
  /** Target of the current leg, lateral offset included. */
  private targetX = 0;
  private targetZ = 0;
  private yaw = 0;
  private jumpHeldUntil = 0;
  private pendingJump = false;
  private pendingSlide = false;
  private pendingInteract = false;
  private idleUntil = 0;
  private lastInteractTime = -1;
  /** State of the current wall-run leg. */
  private wallRunSeen = false;
  private wallJumpDone = false;
  private readonly actions: ScheduledAction[] = [];
  private readonly yawHistory: { time: number; yaw: number }[] = [];

  constructor(route: Route, options: Partial<BotOptions> = {}) {
    this.route = route;
    this.options = { ...REFERENCE_BOT, ...options };
  }

  get finished(): boolean {
    return this.index >= this.route.waypoints.length;
  }

  get target(): Waypoint | null {
    return this.route.waypoints[this.index] ?? null;
  }

  /** Call after every (re)spawn: head for the first waypoint of that checkpoint's section. */
  restart(checkpointIndex: number, snap: PlayerSnapshot): void {
    this.index = this.route.sectionStart[checkpointIndex] ?? 0;
    this.actions.length = 0;
    this.yawHistory.length = 0;
    this.input.jumpHeld = false;
    this.input.slideHeld = false;
    this.pendingJump = false;
    this.pendingSlide = false;
    this.pendingInteract = false;
    this.jumpHeldUntil = 0;
    this.yaw = snap.yaw;
    this.idleUntil = this.time + this.options.reactionDelay;
    this.lastProgressTime = this.time;
    this.beginLeg(snap.position.x, snap.position.z);
  }

  /** Sets up the leg from (fromX, fromZ) to the current target waypoint. */
  private beginLeg(fromX: number, fromZ: number): void {
    this.legFromX = fromX;
    this.legFromZ = fromZ;
    this.wallRunSeen = false;
    this.wallJumpDone = false;
    const target = this.target;
    if (!target) return;
    // The lateral offset is applied across the direction the waypoint is approached from.
    const previous = this.route.waypoints[this.index - 1];
    const isSectionStart = this.route.sectionStart.includes(this.index);
    const baseX = previous && !isSectionStart ? previous.x : fromX;
    const baseZ = previous && !isSectionStart ? previous.z : fromZ;
    let dirX = target.x - baseX;
    let dirZ = target.z - baseZ;
    const length = Math.hypot(dirX, dirZ) || 1;
    dirX /= length;
    dirZ /= length;
    const offset = this.options.lateralOffset * (target.lateral ?? 1);
    // Left of a travel direction (dx, dz) is (dz, -dx).
    this.targetX = target.x + dirZ * offset;
    this.targetZ = target.z - dirX * offset;
  }

  private schedule(delay: number, run: () => void): void {
    if (delay <= 0) run();
    else this.actions.push({ time: this.time + delay, run });
  }

  private advance(): void {
    const fromX = this.targetX;
    const fromZ = this.targetZ;
    this.index++;
    this.lastProgressTime = this.time;
    this.beginLeg(fromX, fromZ);
  }

  /** Produces the input for the next fixed step. */
  update(snap: PlayerSnapshot, dt: number): InputFrame {
    const input = this.input;
    const options = this.options;
    this.time += dt;

    // Due delayed key actions.
    for (let i = this.actions.length - 1; i >= 0; i--) {
      if (this.actions[i]!.time <= this.time) {
        const action = this.actions[i]!;
        this.actions.splice(i, 1);
        action.run();
      }
    }

    const position = snap.position;
    const grounded = snap.grounded;

    // --- Waypoint logic ---------------------------------------------------------
    // Several waypoints can be passed in one step, hence the loop.
    for (let guard = 0; guard < 4; guard++) {
      const target = this.target;
      if (!target) break;
      let dirX = this.targetX - this.legFromX;
      let dirZ = this.targetZ - this.legFromZ;
      const length = Math.hypot(dirX, dirZ) || 1;
      dirX /= length;
      dirZ /= length;
      // Signed distance past the waypoint's plane (negative: still ahead).
      const along = (position.x - this.targetX) * dirX + (position.z - this.targetZ) * dirZ;
      const speedAlong = snap.velocity.x * dirX + snap.velocity.z * dirZ;

      if (target.jump) {
        if (along + speedAlong * dt >= -options.jumpEarly) {
          if (grounded) {
            this.pendingJump = true;
            input.jumpHeld = true;
            this.jumpHeldUntil = this.time + JUMP_HOLD_TIME;
            this.advance();
            continue;
          }
          // Arrived airborne (still in the previous jump): take off on touching down, or give up once well past.
          if (along > 0.8) {
            this.advance();
            continue;
          }
        }
        break;
      }

      if (target.wall && snap.state === 'wallrun') {
        this.wallRunSeen = true;
        if (target.wallJumpAt !== undefined && options.wallJump !== 'never' && !this.wallJumpDone) {
          const lead = target.wallJumpAt + (options.wallJump === 'early' ? 3 : 0);
          if (along >= -lead) {
            this.wallJumpDone = true;
            this.schedule(options.reactionDelay, () => {
              this.pendingJump = true;
              input.jumpHeld = true;
              this.jumpHeldUntil = this.time + JUMP_HOLD_TIME;
            });
          }
        }
      }

      if (target.vault && snap.canVault && snap.state === 'ground' && this.time - this.lastInteractTime > 0.4) {
        this.lastInteractTime = this.time;
        this.schedule(options.reactionDelay, () => {
          this.pendingInteract = true;
        });
      }

      if (along >= -REACH_DISTANCE) {
        if (target.slide === 'start') {
          this.schedule(options.reactionDelay, () => {
            this.pendingSlide = true;
            input.slideHeld = true;
          });
        } else if (target.slide === 'end') {
          this.schedule(options.reactionDelay, () => {
            input.slideHeld = false;
          });
        }
        this.advance();
        continue;
      }
      break;
    }

    // --- Steering ------------------------------------------------------------------
    const target = this.target;
    let desiredYaw = this.yaw;
    if (target) {
      const dx = this.targetX - position.x;
      const dz = this.targetZ - position.z;
      // Very close to the waypoint the bearing swings wildly: keep the last heading.
      if (Math.hypot(dx, dz) > 0.6) desiredYaw = Math.atan2(-dx, -dz);
      // "Jump toward the wall": look into the wall until the wall run has started.
      if (target.wall && snap.state === 'air' && !this.wallRunSeen) desiredYaw += -target.wall * options.wallSteer;
    }
    if (options.reactionDelay > 0) {
      // The look direction follows the desired one with a pure delay.
      this.yawHistory.push({ time: this.time, yaw: desiredYaw });
      while (this.yawHistory.length > 1 && this.yawHistory[1]!.time <= this.time - options.reactionDelay) this.yawHistory.shift();
      if (this.yawHistory[0]!.time <= this.time - options.reactionDelay) this.yaw = this.yawHistory[0]!.yaw;
    } else {
      this.yaw = desiredYaw;
    }

    // --- Keys ---------------------------------------------------------------------------
    const idle = this.time < this.idleUntil || !target;
    input.moveX = 0;
    input.moveZ = idle ? 0 : 1;
    input.sprint = !idle;
    input.yaw = this.yaw;
    input.pitch = 0;
    if (input.jumpHeld && this.time >= this.jumpHeldUntil) input.jumpHeld = false;
    input.jumpPressed = this.pendingJump;
    input.slidePressed = this.pendingSlide;
    input.interactPressed = this.pendingInteract;
    this.pendingJump = false;
    this.pendingSlide = false;
    this.pendingInteract = false;
    return input;
  }
}

// ---------------------------------------------------------------------------
// Running the route
// ---------------------------------------------------------------------------

export interface FallRecord {
  time: number;
  /** Checkpoint that was active (where the runner respawned). */
  checkpoint: number;
  /** Waypoint the bot was heading for. */
  waypoint: number;
  note: string;
  /** Last position on solid ground before the fall. */
  lastGround: { x: number; y: number; z: number };
}

export interface RunOptions extends Partial<BotOptions> {
  /** Start as if respawned at this checkpoint (default 0: the level start). */
  startCheckpoint?: number;
  /** Give up after this much simulated time (default 240 s). */
  maxTime?: number;
  /** Give up after this many falls (default: never). */
  maxFalls?: number;
  /** Stop (outcome 'reached') as soon as this checkpoint is activated, instead of running on to the finish. */
  untilCheckpoint?: number;
  /** Collision boxes to use instead of the layout's (for "what if" worlds). */
  boxes?: readonly LevelBox[];
  /** Also check every step that the player is not inside geometry (slower). */
  checkGeometry?: boolean;
  route?: Route;
  /** Called after every step with the events it produced (tracing, extra assertions). */
  onStep?: (snap: PlayerSnapshot, events: readonly PlayerEvent[], time: number, bot: RouteBot) => void;
}

export interface RunResult {
  outcome: 'finished' | 'reached' | 'timeout' | 'stuck' | 'gaveUp';
  /** Simulated seconds from the (re)spawn to the finish trigger (or to giving up). */
  time: number;
  /** Horizontal metres travelled. */
  distance: number;
  falls: FallRecord[];
  /** Checkpoint indices in the order they were reached (the start checkpoint first). */
  checkpointOrder: number[];
  /** Time each checkpoint was reached, indexed by checkpoint index (NaN if never). */
  checkpointTimes: number[];
  /** For every hint zone of the layout: was it entered? */
  hintZonesEntered: boolean[];
  /** Hint texts the checkpoint system reported. */
  hintTexts: Set<string>;
  /** How many events of each type the controller emitted. */
  eventCounts: Record<string, number>;
  maxSpeed: number;
  /** Steps on which the player box was inside geometry (only counted with checkGeometry). */
  insideGeometrySteps: number;
  depenetrations: number;
  /** Where the run ended and what the bot was doing (for failure messages). */
  finalNote: string;
}

function touches(feet: Vec3Like, height: number, trigger: TriggerBox): boolean {
  const r = TUNING.radius;
  return (
    feet.x + r >= trigger.min[0] &&
    feet.x - r <= trigger.max[0] &&
    feet.y + height >= trigger.min[1] &&
    feet.y <= trigger.max[1] &&
    feet.z + r >= trigger.min[2] &&
    feet.z - r <= trigger.max[2]
  );
}

/** Centre of a trigger at floor level (a point that is certainly inside it). */
export function triggerCentre(trigger: TriggerBox): Vec3Like {
  return {
    x: (trigger.min[0] + trigger.max[0]) / 2,
    y: trigger.min[1] + 0.6,
    z: (trigger.min[2] + trigger.max[2]) / 2,
  };
}

/** Seconds without reaching a waypoint before a run is declared stuck. */
const STUCK_TIME = 9;

/**
 * Runs the bot through the level with the real controller and checkpoint
 * system, the way the game loop does: step, drain events, update checkpoints,
 * respawn on a fall, stop at the finish.
 */
export function runRoute(layout: LevelLayout, options: RunOptions = {}): RunResult {
  const world = new CollisionWorld(options.boxes ?? layout.boxes);
  const player = new PlayerController(world);
  const checkpoints = new CheckpointSystem(layout);
  const bot = new RouteBot(options.route ?? buildRoute(), options);
  const snap = player.snapshot;
  const dt = FIXED_DT;
  const maxTime = options.maxTime ?? 240;
  const startCheckpoint = options.startCheckpoint ?? 0;

  // Reach the starting checkpoint the way a player would have: by entering each trigger in order.
  const ordered = [...layout.checkpoints].sort((a, b) => a.index - b.index);
  for (const checkpoint of ordered) {
    if (checkpoint.index === 0 || checkpoint.index > startCheckpoint) continue;
    checkpoints.update(triggerCentre(checkpoint.trigger), TUNING.standHeight);
  }
  player.respawn(checkpoints.respawnPoint);
  player.drainEvents();
  bot.restart(checkpoints.activeIndex, snap);

  const result: RunResult = {
    outcome: 'timeout',
    time: 0,
    distance: 0,
    falls: [],
    checkpointOrder: [checkpoints.activeIndex],
    checkpointTimes: layout.checkpoints.map(() => NaN),
    hintZonesEntered: layout.hints.map(() => false),
    hintTexts: new Set<string>(),
    eventCounts: {},
    maxSpeed: 0,
    insideGeometrySteps: 0,
    depenetrations: 0,
    finalNote: '',
  };
  result.checkpointTimes[checkpoints.activeIndex] = 0;
  const lastGround = { x: snap.position.x, y: snap.position.y, z: snap.position.z };
  let time = 0;

  const describe = (): string => {
    const target = bot.target;
    const p = snap.position;
    return (
      `t=${time.toFixed(2)} s, at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) ${snap.state}, ` +
      `speed ${snap.speed.toFixed(1)}, checkpoint ${checkpoints.activeIndex}, ` +
      `heading for waypoint ${bot.index}${target ? ` (${target.x}, ${target.z})${target.note ? ` "${target.note}"` : ''}` : ' (none left)'}`
    );
  };

  while (time < maxTime) {
    const input = bot.update(snap, dt);
    player.step(dt, input);
    time += dt;
    const events: PlayerEvent[] = player.drainEvents();
    for (const event of events) result.eventCounts[event.type] = (result.eventCounts[event.type] ?? 0) + 1;
    if (options.onStep) options.onStep(snap, events, time, bot);

    const p = snap.position;
    result.distance += Math.hypot(p.x - snap.prevPosition.x, p.z - snap.prevPosition.z);
    if (snap.speed > result.maxSpeed) result.maxSpeed = snap.speed;
    if (snap.grounded) {
      lastGround.x = p.x;
      lastGround.y = p.y;
      lastGround.z = p.z;
    }
    if (options.checkGeometry && snap.state !== 'vault' && snap.state !== 'mantle') {
      const r = TUNING.radius - 0.005;
      if (world.overlapsBox(p.x - r, p.y + 0.005, p.z - r, p.x + r, p.y + snap.height - 0.005, p.z + r)) result.insideGeometrySteps++;
    }
    for (let i = 0; i < layout.hints.length; i++) {
      if (!result.hintZonesEntered[i] && touches(p, snap.height, layout.hints[i]!.trigger)) result.hintZonesEntered[i] = true;
    }

    const update = checkpoints.update(p, snap.height);
    if (update.hint) result.hintTexts.add(update.hint);
    if (update.reached) {
      result.checkpointOrder.push(update.reached.index);
      result.checkpointTimes[update.reached.index] = time;
      if (options.untilCheckpoint !== undefined && update.reached.index >= options.untilCheckpoint) {
        result.outcome = 'reached';
        break;
      }
    }
    if (update.finished) {
      result.outcome = 'finished';
      break;
    }
    if (update.fell) {
      const target = bot.target;
      result.falls.push({
        time,
        checkpoint: checkpoints.activeIndex,
        waypoint: bot.index,
        note: target?.note ?? '',
        lastGround: { ...lastGround },
      });
      if (options.maxFalls !== undefined && result.falls.length >= options.maxFalls) {
        result.outcome = 'gaveUp';
        break;
      }
      player.respawn(checkpoints.respawnPoint);
      player.drainEvents();
      bot.restart(checkpoints.activeIndex, snap);
      continue;
    }
    if (bot.time - bot.lastProgressTime > STUCK_TIME) {
      result.outcome = 'stuck';
      break;
    }
  }

  result.time = time;
  result.depenetrations = player.depenetrationCount;
  result.finalNote = describe();
  return result;
}

/** Seconds spent in each section of a finished run: start -> checkpoint 1, ..., last checkpoint -> finish. */
export function sectionTimes(result: RunResult): number[] {
  const times: number[] = [];
  const marks = [...result.checkpointTimes, result.time];
  for (let i = 0; i + 1 < marks.length; i++) times.push(marks[i + 1]! - marks[i]!);
  return times;
}
