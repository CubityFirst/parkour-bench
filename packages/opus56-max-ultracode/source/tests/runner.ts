import { idleIntent, type PlayerIntent, type PlayerState } from '../src/player/PlayerState';
import type { Level } from '../src/world/Level';
import type { Section } from '../src/world/Section';

export type Action = 'jump' | 'slide' | 'stand' | 'use';

/** Run to a point in a section, then do something the moment it is passed. */
export interface Waypoint {
  section: Section;
  r: number;
  f: number;
  action?: Action;
  /** Checkpoint this waypoint follows, so a run can start part-way. */
  leg: number;
}

export interface RunnerOptions {
  /** Seconds early (negative) or late for the action at a waypoint. */
  lateness?: (index: number) => number;
  /** Metres of sideways error at a waypoint. */
  drift?: (index: number) => number;
  /** Start from this checkpoint. */
  from?: number;
  sprint?: boolean;
  /** Never perform this action, to prove it is needed. */
  without?: Action;
}

/** The line a person would take through the course. */
export function createRoute(level: Level): Waypoint[] {
  const { start, vents, walls, home } = level.sections;
  const route: Waypoint[] = [];
  const leg = (index: number, section: Section, points: readonly (readonly [number, number, Action?])[]): void => {
    for (const [r, f, action] of points) route.push({ section, r, f, action, leg: index });
  };
  leg(0, start, [
    [0, 14.6, 'jump'], [0, 27.4, 'slide'], [0, 32.6, 'stand'], [0, 40, 'use'], [0, 53.2, 'jump'], [0.4, 60],
  ]);
  leg(1, start, [
    [0.8, 73.6, 'jump'], [2.6, 94.1, 'jump'], [6.4, 108], [6.6, 116], [6.6, 130], [6.6, 143.1, 'jump'],
    [6.4, 153], [6.2, 161], [6.2, 165.1, 'jump'], [6.2, 176],
  ]);
  leg(2, vents, [
    [2, 7], [0, 12.8, 'slide'], [0, 17.4, 'stand'], [0, 22.6, 'slide'], [0, 28.8, 'stand'], [0, 32, 'jump'],
    [0, 38, 'slide'], [0, 46.6, 'stand'], [0, 52.5, 'slide'], [0, 72.4, 'jump'], [0, 80],
  ]);
  leg(3, walls, [
    [1.4, 4.6], [2.2, 9.4], [2.4, 13.3, 'jump'], [2.9, 18], [2.8, 25.5, 'jump'], [-1, 33],
  ]);
  leg(4, walls, [
    [-3.6, 42.2], [-4.1, 46.3, 'jump'], [-4.6, 51], [-4.5, 58.5, 'jump'], [0, 67],
    [1, 71, 'use'], [0.6, 85.2, 'jump'], [0.4, 94],
  ]);
  leg(5, walls, [
    [0.4, 97.2, 'slide'], [0.6, 102.6, 'stand'], [2, 108.4], [2.1, 112.3, 'jump'], [2.6, 117], [2.5, 121.5, 'jump'],
    [-1.4, 126.5], [-1.4, 131, 'jump'], [3, 138],
  ]);
  leg(6, walls, [[5.4, 143.6, 'jump'], [5.7, 148.6], [5.7, 154.4], [6.6, 157.2, 'use']]);
  leg(6, home, [[0, -1]]);
  leg(7, home, [
    [0, 12, 'jump'], [0, 23.2, 'jump'], [0.8, 35.8, 'slide'], [0.8, 41, 'stand'], [0.8, 47.2, 'jump'],
    [-0.4, 60.6, 'use'], [-0.4, 71.2, 'jump'], [0.6, 85], [0.6, 96.1, 'jump'], [0.6, 109], [0.6, 124],
  ]);
  return route;
}

/** Closer to a waypoint than this, in metres, the runner keeps the heading they have. */
const LOOK_AHEAD = 1.5;

/** Presses the keys a player would to follow a route. It only ever produces input. */
export class ScriptedRunner {
  index: number;
  private yaw: number;
  private time = 0;
  private sliding = false;
  private jumpHold = 0;
  private pending: { action: Action; at: number } | null = null;
  private passed: { x: number; z: number };

  constructor(
    private readonly route: readonly Waypoint[], start: { x: number; z: number; yaw: number },
    private readonly options: RunnerOptions = {},
  ) {
    this.index = route.findIndex((waypoint) => waypoint.leg === (options.from ?? 0));
    this.yaw = start.yaw;
    this.passed = { x: start.x, z: start.z };
  }

  steer(body: PlayerState, dt: number): PlayerIntent {
    const { route, options } = this;
    this.time += dt;
    const waypoint = route[Math.min(this.index, route.length - 1)]!;
    const spot = waypoint.section.at(waypoint.r + (options.drift?.(this.index) ?? 0), waypoint.f);

    // Look where we are going, turning no faster than a person flicking a mouse, and never at a spot right at our feet.
    const toX = spot.x - body.x;
    const toZ = spot.z - body.z;
    if (body.mode !== 'zipline' && Math.hypot(toX, toZ) > LOOK_AHEAD) {
      const error = Math.atan2(-toX, -toZ) - this.yaw;
      const turn = Math.atan2(Math.sin(error), Math.cos(error));
      this.yaw += Math.max(-9 * dt, Math.min(9 * dt, turn));
    }

    // A waypoint is passed once we cross the line through it, square to the approach.
    if (this.index < route.length) {
      const ax = spot.x - this.passed.x;
      const az = spot.z - this.passed.z;
      const remaining = (toX * ax + toZ * az) / Math.max(1e-6, Math.hypot(ax, az));
      const action = waypoint.action === options.without ? undefined : waypoint.action;
      const lateness = action ? options.lateness?.(this.index) ?? 0 : 0;
      const early = lateness < 0 && remaining < -lateness * Math.max(1, body.speed);
      if (remaining <= 0 || early) {
        if (action) this.pending = { action, at: this.time + Math.max(0, lateness) };
        this.passed = spot;
        this.index++;
      }
    }

    const intent = idleIntent(this.yaw);
    intent.forward = 1;
    intent.sprint = options.sprint ?? true;
    if (this.pending && this.time >= this.pending.at) {
      if (this.pending.action === 'jump') {
        intent.jumpPressed = true;
        this.jumpHold = 0.45;
        this.sliding = false;
      } else if (this.pending.action === 'slide') {
        intent.slidePressed = true;
        this.sliding = true;
      } else if (this.pending.action === 'stand') {
        this.sliding = false;
      } else {
        intent.usePressed = true;
      }
      this.pending = null;
    }
    this.jumpHold = Math.max(0, this.jumpHold - dt);
    intent.jumpHeld = this.jumpHold > 0;
    intent.slideHeld = this.sliding;
    return intent;
  }
}
