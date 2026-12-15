/**
 * A scripted "ghost runner" that plays the intended route through the real
 * PlayerController and collision world. It is used to prove the level can be
 * completed with the shipped movement values (Node route test and the in-browser
 * debug API) — it is not used during normal play.
 *
 * The bot steers toward each waypoint with W + Shift held and fires the waypoint's
 * action (jump / slide / vault) the moment it crosses the waypoint's plane.
 */
import type { CollisionWorld } from '../world/CollisionWorld';
import { Checkpoints, createTriggerResult } from '../world/Checkpoints';
import type { LevelDef } from '../world/LevelData';
import { createInputFrame, PlayerController, type InputFrame, type PlayerEvent } from '../player/PlayerController';
import { TUNING } from '../player/PlayerPhysics';

export type BotAction = 'jump' | 'slide' | 'vault';

export interface BotWaypoint {
  x: number;
  z: number;
  act?: BotAction;
  /** Seconds to keep the action key held (jump height / slide length). */
  hold?: number;
  /** Hold Shift (default true). */
  sprint?: boolean;
  label: string;
}

/** The intended line through MERIDIAN HEIGHTS. */
export const MAIN_ROUTE: BotWaypoint[] = [
  // 1 — warm-up
  { x: 0, z: -7.3, act: 'jump', hold: 0.4, label: 'gate 1 pipes' },
  { x: 0, z: -16.9, act: 'vault', label: 'gate 2 vault' },
  { x: 0, z: -26.9, act: 'slide', hold: 0.75, label: 'gate 3 duct' },
  { x: 0, z: -43.45, act: 'jump', hold: 0.4, label: 'gap A-B' },
  // 2 — rooftop jumps
  { x: 0, z: -65.6, act: 'jump', hold: 0.4, label: 'gap B-C' },
  { x: -1.5, z: -86.6, act: 'jump', hold: 0.4, label: 'jump + climb onto D' },
  { x: -2, z: -96, label: 'on D' },
  { x: -2, z: -107.5, label: 'beam start' },
  { x: -2, z: -121, label: 'beam end' },
  // 3 — ductwork
  { x: 0, z: -131, label: 'corridor' },
  { x: 0, z: -133.9, act: 'slide', hold: 0.6, label: 'duct 1' },
  { x: 0, z: -142.8, act: 'slide', hold: 0.6, label: 'duct 2' },
  { x: 0, z: -151.8, act: 'slide', hold: 1.1, label: 'tunnel' },
  { x: 0, z: -163.2, act: 'slide', hold: 0.6, label: 'duct 4' },
  { x: 0, z: -174.5, label: 'turn' },
  { x: -6, z: -176.45, label: 'wall line' },
  // 4 — wall run
  { x: -15.75, z: -176.45, act: 'jump', hold: 0.4, label: 'wall-run take-off' },
  { x: -31.5, z: -176.45, label: 'wall-run W' },
  // 5 — flow line
  { x: -40, z: -183, label: 'H' },
  { x: -46.4, z: -183.5, act: 'vault', label: 'barrier vault' },
  { x: -61.6, z: -187.5, act: 'jump', hold: 0.4, label: 'gap H-I' },
  { x: -72, z: -193.5, label: 'to W2 line' },
  { x: -83.75, z: -193.55, act: 'jump', hold: 0.4, label: 'wall-run W2 take-off' },
  { x: -100, z: -193.55, label: 'wall-run W2' },
  { x: -104.6, z: -193.3, act: 'slide', hold: 0.6, label: 'duct J' },
  { x: -113.5, z: -191, label: 'beam J-K' },
  { x: -125.25, z: -191, act: 'jump', hold: 0.45, label: 'jump + climb onto K' },
  { x: -134, z: -187, label: 'on K' },
  // 6 — final sprint
  { x: -134, z: -195.6, act: 'jump', hold: 0.4, label: 'gap K-L1' },
  { x: -134, z: -215.6, act: 'jump', hold: 0.4, label: 'gap L1-L2' },
  { x: -134, z: -228.1, act: 'vault', label: 'hurdle' },
  { x: -134, z: -236.65, act: 'jump', hold: 0.4, label: 'gap L2-L3' },
  { x: -134, z: -257.6, act: 'jump', hold: 0.4, label: 'gap L3-L4' },
  { x: -134, z: -275, label: 'through the zipline gantry' },
  { x: -134, z: -283.5, act: 'jump', hold: 0.45, label: 'jump into the zipline' },
  { x: -134, z: -372, label: 'zipline ride' },
  { x: -134, z: -383.4, act: 'slide', hold: 0.6, label: 'pipe Z' },
  { x: -134, z: -396.6, act: 'jump', hold: 0.4, label: 'gap Z-Z2' },
  { x: -134, z: -409.2, act: 'vault', label: 'hurdle Z2' },
  { x: -134, z: -420.6, act: 'jump', hold: 0.4, label: 'gap Z2-Z3' },
  { x: -134, z: -445, label: 'through the gate' },
];

export interface BotResult {
  finished: boolean;
  /** Simulated run time (s). */
  time: number;
  checkpoints: number;
  failReason: string | null;
  /** One line per waypoint reached / action fired / notable event. */
  log: string[];
  maxSpeed: number;
  /** Counts of movement events seen (jump, vault, wallRunStart, ...). */
  eventCounts: Record<string, number>;
}

export interface BotOptions {
  route?: BotWaypoint[];
  maxTime?: number;
  dt?: number;
  /** Optional per-step callback (for visual playback). */
  onStep?: (ctrl: PlayerController, t: number) => void;
}

const fmt = (n: number): string => n.toFixed(2);

/**
 * Stateful autopilot: produces the InputFrame for the next physics step. Used by the
 * headless route test below and by the in-game debug autopilot (end-to-end browser test).
 */
export class RouteDriver {
  index = 0;
  yaw: number;
  readonly log: string[] = [];
  private segFromX: number;
  private segFromZ: number;
  private jumpHold = 0;
  private slideHold = 0;
  private bestDist = Infinity;
  /** Seconds without getting closer to the current waypoint. */
  sinceProgress = 0;

  constructor(
    readonly route: BotWaypoint[],
    startX: number,
    startZ: number,
    startYaw: number,
  ) {
    this.segFromX = startX;
    this.segFromZ = startZ;
    this.yaw = startYaw;
  }

  get done(): boolean {
    return this.index >= this.route.length;
  }

  get target(): BotWaypoint {
    return this.route[Math.min(this.index, this.route.length - 1)];
  }

  /** Fills `input` for the next step of `dt` seconds; `t` is only used for the log. */
  next(ctrl: PlayerController, input: InputFrame, dt: number, t: number): void {
    const p = ctrl.body.pos;
    const w = this.target;
    const dx = w.x - p.x;
    const dz = w.z - p.z;
    const dist = Math.hypot(dx, dz);

    input.moveX = 0;
    input.moveZ = 1;
    input.sprint = w.sprint ?? true;
    input.jumpPressed = false;
    input.slidePressed = false;
    input.vaultPressed = false;
    input.jumpHeld = this.jumpHold > 0;
    input.slideHeld = this.slideHold > 0;

    // Crossed the plane through the waypoint, perpendicular to the segment?
    const sx = w.x - this.segFromX;
    const sz = w.z - this.segFromZ;
    if (!this.done && dx * sx + dz * sz <= 0) {
      this.log.push(
        `t=${fmt(t)} ${w.label}${w.act ? ` [${w.act}]` : ''} at (${fmt(p.x)}, ${fmt(p.y)}, ${fmt(p.z)}) speed ${fmt(ctrl.body.speedH())} state ${ctrl.state}`,
      );
      if (w.act === 'jump') {
        input.jumpPressed = true;
        input.jumpHeld = true;
        this.jumpHold = w.hold ?? 0.4;
      } else if (w.act === 'slide') {
        input.slidePressed = true;
        input.slideHeld = true;
        this.slideHold = w.hold ?? 0.6;
      } else if (w.act === 'vault') {
        input.vaultPressed = true;
      }
      this.segFromX = w.x;
      this.segFromZ = w.z;
      this.index++;
      this.bestDist = Infinity;
      this.sinceProgress = 0;
    } else if (dist < this.bestDist - 0.05) {
      this.bestDist = dist;
      this.sinceProgress = 0;
    } else {
      this.sinceProgress += dt;
    }

    // Steer toward the current waypoint. On the step that crosses one this is already the next
    // waypoint: the one just crossed lies behind the body, and facing it would turn the view (and
    // the press, e.g. a vault looking for an obstacle ahead) around for that step. After the last
    // waypoint the heading is kept.
    if (!this.done) {
      const tx = this.target.x - p.x;
      const tz = this.target.z - p.z;
      if (Math.hypot(tx, tz) > 0.05) this.yaw = Math.atan2(-tx, -tz);
    }
    input.yaw = this.yaw;
    input.pitch = 0;
    this.jumpHold -= dt;
    this.slideHold -= dt;
  }
}

/** Runs the route headlessly through the real controller + collision world. */
export function runRouteBot(def: LevelDef, world: CollisionWorld, options: BotOptions = {}): BotResult {
  const route = options.route ?? MAIN_ROUTE;
  const dt = options.dt ?? 1 / 120;
  const maxTime = options.maxTime ?? 150;
  const ctrl = new PlayerController(world);
  ctrl.setZiplines(def.ziplines);
  const cps = new Checkpoints(def);
  const trig = createTriggerResult();
  const input = createInputFrame();
  const eventCounts: Record<string, number> = {};
  const p = ctrl.body.pos;

  ctrl.reset(def.spawn.pos[0], def.spawn.pos[1], def.spawn.pos[2]);
  const driver = new RouteDriver(route, p.x, p.z, def.spawn.yaw);
  const log = driver.log;
  let t = 0;
  let maxSpeed = 0;

  const result = (finished: boolean, failReason: string | null): BotResult => ({
    finished,
    time: t,
    checkpoints: cps.current,
    failReason,
    log,
    maxSpeed,
    eventCounts,
  });

  while (t < maxTime) {
    driver.next(ctrl, input, dt, t);
    const w = driver.target;
    ctrl.step(input, dt);
    options.onStep?.(ctrl, t);
    t += dt;

    for (const e of ctrl.events as PlayerEvent[]) {
      eventCounts[e.type] = (eventCounts[e.type] ?? 0) + 1;
      if (e.type === 'land' && e.hard) log.push(`t=${fmt(t)} hard landing impact ${fmt(e.impact)}`);
      if (e.type === 'wallRunStart' || e.type === 'wallRunEnd' || e.type === 'mantle' || e.type === 'vault' || e.type === 'wallJump') {
        log.push(`t=${fmt(t)}   event ${e.type} at (${fmt(p.x)}, ${fmt(p.y)}, ${fmt(p.z)})`);
      }
    }
    ctrl.events.length = 0;
    maxSpeed = Math.max(maxSpeed, ctrl.body.speedH());

    cps.update(p.x, p.y, p.z, trig);
    if (trig.checkpoint) log.push(`t=${fmt(t)} CHECKPOINT ${trig.checkpoint.index}`);
    if (trig.finished) {
      log.push(`t=${fmt(t)} FINISH`);
      return result(true, null);
    }
    if (p.y < ctrl.lastGroundY - TUNING.fallRespawnDepth || p.y < def.killY) {
      return result(false, `fell at (${fmt(p.x)}, ${fmt(p.y)}, ${fmt(p.z)}) heading for "${w.label}"`);
    }
    if (driver.sinceProgress > 4) {
      return result(false, `stuck at (${fmt(p.x)}, ${fmt(p.y)}, ${fmt(p.z)}) heading for "${w.label}" state ${ctrl.state}`);
    }
  }
  return result(false, `timeout after ${fmt(t)} s at waypoint ${driver.index}`);
}
