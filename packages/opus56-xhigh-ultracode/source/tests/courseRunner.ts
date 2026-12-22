import type { Level } from '../src/world/Level';
import { createMoveInput, type MoveInput } from '../src/player/MoveInput';
import type { PlayerController } from '../src/player/PlayerController';
import { clamp, wrapAngle } from '../src/util/math';

export type RunnerAction = 'run' | 'jump' | 'slide' | 'vault';

/** "Head for (f, r) of a section; on arrival do something." */
export interface RouteStep {
  section: number;
  f: number;
  r: number;
  action?: RunnerAction;
  /** Seconds the key stays down (jump, slide). */
  hold?: number;
  /** Look this many degrees to the right of the target until the next step. */
  look?: number;
}

/** A clean line through the whole course, written the way a decent first-time player would run it. */
export const ROUTE: RouteStep[] = [
  { section: 1, f: 17.2, r: 0, action: 'jump', hold: 0.12 },
  { section: 1, f: 27.6, r: 0, action: 'slide', hold: 0.62 },
  { section: 1, f: 43.6, r: 0, action: 'jump', hold: 0.4 },
  { section: 1, f: 55.6, r: 0, action: 'vault' },
  { section: 1, f: 63, r: 0 },
  { section: 2, f: 12, r: 0, action: 'jump', hold: 0.4 },
  { section: 2, f: 30, r: 1.5 },
  { section: 2, f: 45, r: 1.6 },
  { section: 2, f: 58.6, r: 1, action: 'jump', hold: 0.4 },
  { section: 2, f: 80.6, r: 0, action: 'jump', hold: 0.4 },
  { section: 2, f: 90, r: -0.6 },
  { section: 3, f: 12, r: 0, action: 'jump', hold: 0.4 },
  { section: 3, f: 24.5, r: 0, action: 'slide', hold: 0.7 },
  { section: 3, f: 35.4, r: 0, action: 'slide', hold: 0.9 },
  { section: 3, f: 49, r: 0, action: 'slide', hold: 1.25 },
  { section: 3, f: 64.6, r: 0, action: 'jump', hold: 0.4 },
  { section: 3, f: 77.5, r: 0 },
  { section: 4, f: 6, r: 0.3 },
  { section: 4, f: 12.6, r: 1.1, action: 'jump', hold: 0.3 },
  { section: 4, f: 26.6, r: 1.5, action: 'jump', hold: 0.3 },
  { section: 4, f: 38, r: -0.4 },
  { section: 4, f: 44.4, r: -1.3, action: 'jump', hold: 0.3 },
  { section: 4, f: 58.4, r: -1.8, action: 'jump', hold: 0.3 },
  { section: 4, f: 69, r: 0 },
  { section: 5, f: 4, r: 0 },
  { section: 5, f: 18.6, r: 0 },
  { section: 5, f: 24.6, r: 0, action: 'vault' },
  { section: 5, f: 33, r: 0, action: 'slide', hold: 0.7 },
  { section: 5, f: 44.4, r: 0.9, action: 'jump', hold: 0.3 },
  { section: 5, f: 56.4, r: 1.4, action: 'jump', hold: 0.3, look: -24 },
  { section: 5, f: 71.2, r: -1.4, action: 'jump', hold: 0.3 },
  { section: 5, f: 81.8, r: 0.8, action: 'slide', hold: 0.7 },
  { section: 5, f: 91, r: 1, action: 'jump', hold: 0.4 },
  { section: 5, f: 95.8, r: 1 },
  { section: 6, f: 8.5, r: 0, action: 'jump', hold: 0.3 },
  { section: 6, f: 74, r: 0 },
  { section: 6, f: 91.7, r: 0, action: 'jump', hold: 0.4 },
  { section: 6, f: 117.6, r: 0, action: 'jump', hold: 0.4 },
  { section: 6, f: 129.4, r: 0, action: 'jump', hold: 0.12 },
  { section: 6, f: 140.6, r: 0, action: 'jump', hold: 0.4 },
  { section: 6, f: 162.6, r: 0, action: 'jump', hold: 0.4 },
  { section: 6, f: 176.8, r: 0, action: 'vault' },
  { section: 6, f: 207, r: 0 },
];

/** Produces MoveInput that follows ROUTE. Deterministic, and independent of rendering. */
export class CourseRunner {
  readonly input: MoveInput = createMoveInput();
  index = 0;
  private yaw: number;
  private jumpTime = 0;
  private slideTime = 0;

  constructor(
    private readonly level: Level,
    private readonly route: readonly RouteStep[] = ROUTE,
    startYaw = level.checkpoints[0].yaw,
  ) {
    this.yaw = startYaw;
  }

  /** A runner that starts at a checkpoint and skips the part of the route before it. */
  static fromCheckpoint(level: Level, index: number, route: readonly RouteStep[] = ROUTE): CourseRunner {
    const { section, spawn, yaw } = level.checkpoints[index];
    const { f } = level.frames[section - 1].local(spawn.x, spawn.z);
    const runner = new CourseRunner(level, route, yaw);
    runner.index = route.findIndex((step) => step.section === section && step.f > f);
    return runner;
  }

  get done(): boolean {
    return this.index >= this.route.length;
  }

  /** Computes the input for the next fixed step. */
  update(dt: number, player: PlayerController): MoveInput {
    const input = this.input;
    input.jumpPressed = input.crouchPressed = input.interactPressed = false;
    this.jumpTime = Math.max(0, this.jumpTime - dt);
    this.slideTime = Math.max(0, this.slideTime - dt);

    let lookOffset = this.index > 0 ? (this.route[this.index - 1].look ?? 0) : 0;
    while (!this.done) {
      const step = this.route[this.index];
      const at = this.level.frames[step.section - 1].local(player.position.x, player.position.z);
      if (at.f < step.f) break;
      this.index++;
      lookOffset = step.look ?? 0;
      if (step.action === 'jump') {
        input.jumpPressed = true;
        this.jumpTime = step.hold ?? 0.3;
      } else if (step.action === 'slide') {
        input.crouchPressed = true;
        this.slideTime = step.hold ?? 0.6;
      } else if (step.action === 'vault') {
        input.interactPressed = true;
      }
    }

    if (!this.done) {
      const step = this.route[this.index];
      const target = this.level.frames[step.section - 1].point(step.f + 0.5, step.r);
      const dx = target.x - player.position.x;
      const dz = target.z - player.position.z;
      const wanted = Math.atan2(-dx, -dz) - (lookOffset * Math.PI) / 180;
      // Turn like a hand on a mouse, not instantly.
      this.yaw += clamp(wrapAngle(wanted - this.yaw), -5 * dt, 5 * dt);
    }
    input.yaw = this.yaw;
    input.forward = 1;
    input.sprint = true;
    input.jumpHeld = input.jumpPressed || this.jumpTime > 0;
    input.crouchHeld = input.crouchPressed || this.slideTime > 0;
    return input;
  }
}
