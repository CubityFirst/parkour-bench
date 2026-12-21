/**
 * A scripted runner for the tests: it follows waypoints through the real
 * PlayerController and presses keys where a player would.
 */

import { FIXED_DT } from '../src/game/config.ts';
import { idleIntent, PlayerController, type Intent, type PlayerEvent } from '../src/player/PlayerController.ts';
import { Checkpoints } from '../src/world/Checkpoints.ts';
import { createCollisionWorld, createLevel } from '../src/world/Level.ts';

export interface Waypoint {
  x: number;
  z: number;
  /** Key pressed when the waypoint is reached. */
  press?: 'jump' | 'slide' | 'vault';
  /** How long to hold that key, in seconds. */
  hold?: number;
}

export const ROUTE: Waypoint[] = [
  // 1 · The Depot
  { x: 0, z: -12 },
  { x: 0, z: -16.8, press: 'vault' },
  { x: 0, z: -26.6, press: 'slide', hold: 0.7 },
  { x: 0, z: -47.2, press: 'jump', hold: 0.4 },
  // 2 · Stepping Stones
  { x: 0, z: -57 },
  { x: 0.4, z: -67.4, press: 'jump', hold: 0.4 },
  { x: 1.5, z: -79.6, press: 'vault' },
  { x: 2, z: -91.2, press: 'jump', hold: 0.4 },
  { x: 2, z: -102 },
  { x: 2, z: -112.5 },
  { x: 2, z: -127 },
  { x: 2.4, z: -133.5 },
  { x: 5.4, z: -135, press: 'jump', hold: 0.45 },
  { x: 11.4, z: -135, press: 'jump', hold: 0.3 },
  // 3 · Duct Alley
  { x: 20, z: -135 },
  { x: 24.6, z: -135, press: 'slide', hold: 0.6 },
  { x: 34.4, z: -135, press: 'vault' },
  { x: 41.2, z: -135, press: 'slide', hold: 0.7 },
  { x: 50.8, z: -135, press: 'vault' },
  { x: 56.6, z: -135, press: 'slide', hold: 1 },
  { x: 79, z: -135, press: 'jump', hold: 0.4 },
  // 4 · The Long Wall
  { x: 90, z: -135 },
  { x: 95.6, z: -141 },
  { x: 96.9, z: -148.8, press: 'jump', hold: 0.35 },
  { x: 98, z: -156 },
  { x: 97.6, z: -162, press: 'jump', hold: 0.3 },
  { x: 93, z: -171 },
  { x: 87.4, z: -181.6, press: 'jump', hold: 0.35 },
  { x: 86, z: -190 },
  { x: 86.4, z: -196.4, press: 'jump', hold: 0.3 },
  // 5 · Crosswind
  { x: 91, z: -205 },
  { x: 92, z: -216.8, press: 'jump', hold: 0.4 },
  { x: 92, z: -228.4, press: 'vault' },
  { x: 92.8, z: -235.4, press: 'vault' },
  { x: 98.6, z: -242.6, press: 'jump', hold: 0.35 },
  { x: 100, z: -250 },
  { x: 99.6, z: -255.5, press: 'jump', hold: 0.3 },
  { x: 95, z: -262 },
  { x: 94, z: -265.6, press: 'slide', hold: 0.55 },
  { x: 94, z: -274.6, press: 'jump', hold: 0.4 },
  // 6 · Last Light
  { x: 93.5, z: -284 },
  { x: 94.5, z: -290 },
  { x: 101, z: -290, press: 'jump', hold: 0.4 },
  { x: 113.8, z: -290, press: 'vault' },
  { x: 127, z: -290, press: 'jump', hold: 0.4 },
  { x: 139.4, z: -290, press: 'slide', hold: 0.6 },
  { x: 152, z: -290, press: 'jump', hold: 0.4 },
  { x: 169.6, z: -290, press: 'vault' },
  { x: 198, z: -290 },
];

export interface RunReport {
  finished: boolean;
  time: number;
  falls: number;
  checkpoints: number[];
  events: Record<string, number>;
  waypoint: number;
  position: { x: number; y: number; z: number };
  log: string[];
}

export class Bot {
  index = 0;
  private holdJump = 0;
  private holdSlide = 0;
  private fromX: number;
  private fromZ: number;
  private readonly route: Waypoint[];
  private yaw = 0;

  constructor(route: Waypoint[], startX: number, startZ: number) {
    this.route = route;
    this.fromX = startX;
    this.fromZ = startZ;
  }

  get done(): boolean {
    return this.index >= this.route.length;
  }

  intent(x: number, z: number, dt: number): Intent {
    let jumpPressed = false;
    let slidePressed = false;
    let actionPressed = false;
    this.holdJump = Math.max(0, this.holdJump - dt);
    this.holdSlide = Math.max(0, this.holdSlide - dt);

    let target = this.route[this.index];
    while (target) {
      const dx = target.x - x;
      const dz = target.z - z;
      const passed = -dx * (target.x - this.fromX) - dz * (target.z - this.fromZ) >= 0;
      if (Math.hypot(dx, dz) > (target.press ? 0.25 : 0.8) && !passed) break;
      if (target.press === 'jump') {
        jumpPressed = true;
        this.holdJump = target.hold ?? 0.3;
      } else if (target.press === 'slide') {
        slidePressed = true;
        this.holdSlide = target.hold ?? 0.6;
      } else if (target.press === 'vault') {
        actionPressed = true;
      }
      this.fromX = target.x;
      this.fromZ = target.z;
      target = this.route[++this.index];
    }

    if (target) this.yaw = Math.atan2(-(target.x - x), -(target.z - z));
    return {
      ...idleIntent(this.yaw),
      forward: 1,
      sprint: true,
      jump: this.holdJump > 0,
      jumpPressed,
      slide: this.holdSlide > 0,
      slidePressed,
      actionPressed,
    };
  }
}

/** Play the whole course and report what happened. */
export function runCourse(route: Waypoint[] = ROUTE, trace = false): RunReport {
  const level = createLevel();
  const player = new PlayerController(createCollisionWorld(level));
  const course = new Checkpoints(level);
  const start = level.checkpoints[0]!.spawn;
  player.respawn(start.x, start.y, start.z);
  const bot = new Bot(route, start.x, start.z);

  const report: RunReport = {
    finished: false,
    time: 0,
    falls: 0,
    checkpoints: [],
    events: {},
    waypoint: 0,
    position: { x: 0, y: 0, z: 0 },
    log: [],
  };
  const note = (event: PlayerEvent) => {
    report.events[event.type] = (report.events[event.type] ?? 0) + 1;
    if (trace && event.type !== 'step' && event.type !== 'stepUp' && event.type !== 'stepDown') {
      const b = player.body;
      report.log.push(
        `${report.time.toFixed(2)}s wp${bot.index} ${event.type} @ ${b.x.toFixed(1)},${b.y.toFixed(2)},${b.z.toFixed(1)} v=${player.speed.toFixed(1)}`,
      );
    }
  };

  while (report.time < 150 && !report.finished && report.falls === 0) {
    player.step(bot.intent(player.body.x, player.body.z, FIXED_DT), FIXED_DT);
    report.time += FIXED_DT;
    for (const event of player.events.splice(0)) note(event);
    const event = course.update(player.body);
    if (event?.type === 'checkpoint') report.checkpoints.push(event.index);
    else if (event?.type === 'finish') report.finished = true;
    else if (event?.type === 'fell') report.falls++;
  }
  report.waypoint = bot.index;
  const { x, y, z } = player.body;
  report.position = { x, y, z };
  return report;
}
