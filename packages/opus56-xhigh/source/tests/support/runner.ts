import type { Level } from '../../src/world/Level.ts';
import type { PlayerController, PlayerInput } from '../../src/player/PlayerController.ts';
import { CheckpointTracker } from '../../src/world/Checkpoints.ts';

export type Action = 'jump' | 'slide' | 'vault';

/** Run towards a point; on passing it, press a key. */
export interface Leg {
  x: number;
  z: number;
  press?: Action;
  /** Seconds the key stays down. */
  hold?: number;
  /** Wait for this state before moving on to the next leg. */
  until?: string;
}

/** One clean line through the course, using only keys a player has. */
export const ROUTE: Leg[] = [
  // 1. Depot roof
  { x: 0, z: -9.6, press: 'jump', hold: 0.12 },
  { x: 0, z: -22.5, press: 'slide', hold: 0.6 },
  { x: 0, z: -43.7, press: 'jump', hold: 0.5 },
  // 2. Rooftop jumps
  { x: 0.5, z: -69.7, press: 'jump', hold: 0.5 },
  { x: 4.5, z: -95.7, press: 'jump', hold: 0.5 },
  { x: 9, z: -112 },
  { x: 9, z: -121.6, press: 'jump', hold: 0.5 },
  { x: 10, z: -147 },
  { x: 10, z: -164 },
  { x: 13, z: -175 },
  // 3. Vent works
  { x: 24, z: -178, press: 'slide', hold: 0.6 },
  { x: 37, z: -178, press: 'slide', hold: 0.8 },
  { x: 52, z: -178, press: 'slide', hold: 0.6 },
  { x: 69.7, z: -180, press: 'jump', hold: 0.5 },
  // 4. Wall run
  { x: 84, z: -187.6 },
  { x: 93.6, z: -188.9, press: 'jump', hold: 0.4 },
  { x: 105, z: -189, press: 'jump', hold: 0.4 },
  { x: 116, z: -186 },
  { x: 123, z: -195 },
  { x: 123, z: -207.7, press: 'jump', hold: 0.5 },
  // 5. Combination
  { x: 124, z: -219, press: 'vault' },
  { x: 125, z: -228.4, press: 'vault' },
  { x: 129.4, z: -239.6, press: 'jump', hold: 0.4 },
  { x: 129.6, z: -249.5, press: 'jump', hold: 0.4 },
  { x: 122, z: -263.4, press: 'slide', hold: 0.6 },
  { x: 121.5, z: -281.7, press: 'jump', hold: 0.5 },
  { x: 122, z: -298.4, press: 'jump', hold: 0.5 },
  { x: 122, z: -304, press: 'jump', hold: 0.5 },
  { x: 122, z: -314.3, press: 'jump', hold: 0.3, until: 'zip' },
  { x: 86, z: -386, until: 'ground' },
  // 6. Final sprint
  { x: 76, z: -392 },
  { x: 64.3, z: -392, press: 'jump', hold: 0.5 },
  { x: 51.4, z: -392, press: 'jump', hold: 0.2 },
  { x: 36.4, z: -392, press: 'jump', hold: 0.5 },
  { x: 5.3, z: -392, press: 'jump', hold: 0.5 },
  { x: -19.7, z: -392, press: 'jump', hold: 0.5 },
  { x: -52, z: -392 },
];

export interface RunReport {
  finished: boolean;
  time: number;
  falls: number;
  splits: { name: string; time: number }[];
  topSpeed: number;
  log: string[];
}

/** Steers a controller along a list of legs, turning no faster than a person would. */
export class ScriptedRunner {
  readonly input: PlayerInput = {
    forward: 1, strafe: 0, yaw: 0, sprint: true,
    jumpHeld: false, slideHeld: false, jumpPressed: false, slidePressed: false, vaultPressed: false,
  };
  leg = 0;
  readonly log: string[] = [];
  private readonly player: PlayerController;
  private readonly route: Leg[];
  private hold = 0;
  private held: Action | null = null;
  private fromX = 0;
  private fromZ = 0;

  constructor(player: PlayerController, route: Leg[] = ROUTE) {
    this.player = player;
    this.route = route;
    this.fromX = player.body.pos.x;
    this.fromZ = player.body.pos.z;
  }

  get done(): boolean {
    return this.leg >= this.route.length;
  }

  /** Picks up the route again from a given leg after a respawn. */
  resume(leg: number): void {
    this.leg = leg;
    this.fromX = this.player.body.pos.x;
    this.fromZ = this.player.body.pos.z;
    this.held = null;
  }

  update(dt: number): PlayerInput {
    const i = this.input;
    i.jumpPressed = i.slidePressed = i.vaultPressed = false;
    if (this.held && (this.hold -= dt) <= 0) this.held = null;
    i.jumpHeld = this.held === 'jump';
    i.slideHeld = this.held === 'slide';

    const target = this.route[this.leg];
    if (!target) return i;
    const { pos } = this.player.body;
    const want = Math.atan2(pos.x - target.x, pos.z - target.z);
    let delta = want - i.yaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const turn = 7 * dt;
    i.yaw += Math.max(-turn, Math.min(turn, delta));

    const dx = target.x - this.fromX;
    const dz = target.z - this.fromZ;
    const length2 = dx * dx + dz * dz;
    const passed = ((pos.x - this.fromX) * dx + (pos.z - this.fromZ) * dz) / length2 >= 1;
    const waiting = target.until !== undefined && this.player.state !== target.until;
    if (target.until ? waiting && !passed : !passed) return i;
    if (target.press && (!target.until || passed)) {
      if (target.press === 'jump') i.jumpPressed = i.jumpHeld = true;
      if (target.press === 'slide') i.slidePressed = i.slideHeld = true;
      if (target.press === 'vault') i.vaultPressed = true;
      this.held = target.press;
      this.hold = target.hold ?? 0.1;
    }
    if (waiting) {
      if (!passed) return i;
      // Pressed at the mark; keep running until the state arrives.
      if (target.press) this.route[this.leg] = { ...target, press: undefined };
      return i;
    }
    this.log.push(
      `leg ${this.leg} ${target.press ?? '-'} at (${pos.x.toFixed(1)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(1)}) `
      + `${this.player.state} ${this.player.speed.toFixed(1)} m/s`,
    );
    this.fromX = target.x;
    this.fromZ = target.z;
    this.leg++;
    return i;
  }
}

/** Runs the full course and reports what happened. */
export function runCourse(
  level: Level, player: PlayerController,
  options: { dt?: number; maxTime?: number; noMomentum?: boolean; route?: Leg[] } = {},
): RunReport {
  const dt = options.dt ?? 1 / 120;
  const tracker = new CheckpointTracker(level.checkpoints, level.finish);
  const start = level.checkpoints[0]!;
  player.respawn(start.spawn.x, start.spawn.y, start.spawn.z);
  player.parkour.ziplines.length = 0;
  player.parkour.ziplines.push(...level.ziplines);
  const runner = new ScriptedRunner(player, [...(options.route ?? ROUTE)]);
  const report: RunReport = { finished: false, time: 0, falls: 0, splits: [], topSpeed: 0, log: runner.log };
  const limit = options.maxTime ?? 150;
  while (report.time < limit) {
    if (options.noMomentum) player.momentum = 0;
    player.step(dt, runner.update(dt));
    report.time += dt;
    const { pos } = player.body;
    report.topSpeed = Math.max(report.topSpeed, player.speed);
    for (const e of player.events) {
      if (e.type === 'step') continue;
      const extra = e.type === 'land' ? ` impact ${e.impact.toFixed(1)}` : e.type === 'jump' ? ` ${e.from}` : '';
      runner.log.push(`    ${report.time.toFixed(2)}s ${e.type}${extra} (${pos.x.toFixed(1)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(1)}) ${player.speed.toFixed(1)} m/s`);
      if (e.type === 'crash') report.falls++;
    }
    player.events.length = 0;
    const reached = tracker.update(pos);
    if (reached) {
      report.splits.push({ name: reached.name, time: report.time });
      runner.log.push(`  == ${reached.name} ${report.time.toFixed(2)}s`);
    }
    if (tracker.finished(pos)) {
      report.finished = true;
      return report;
    }
    if (tracker.fallen(pos) || report.falls > 0) {
      report.falls++;
      runner.log.push(`FELL at ${report.time.toFixed(2)}s (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}) on leg ${runner.leg}`);
      return report;
    }
  }
  return report;
}
