import { wrapAngle, clamp } from '../src/core/math.ts';
import {
  PlayerController,
  type PlayerEvent,
  type PlayerInput,
} from '../src/player/PlayerController.ts';
import { TICK } from '../src/player/tuning.ts';
import { buildLevel, fallLimit, type Level } from '../src/world/Level.ts';

export type BotAction = 'jump' | 'slide' | 'vault';

/**
 * One instruction: look at and run towards a point, and on getting there press
 * a key. Slides are held until the next instruction is reached.
 */
export interface BotStep {
  to: readonly [x: number, z: number];
  press?: BotAction;
}

const go = (x: number, z: number, press?: BotAction): BotStep => ({ to: [x, z], press });

/**
 * The whole route, played the way a reasonable person would play it. One list
 * per section, so a run can also start at any checkpoint.
 */
export const SECTIONS: readonly (readonly BotStep[])[] = [
  // Stairhead
  [
    go(0, -14, 'jump'),
    go(0, -28.4, 'slide'),
    go(0, -33.4),
    go(0, -47.4, 'jump'),
  ],
  // Stepping Roofs
  [
    go(0, -72.4, 'jump'),
    go(0, -89.4, 'jump'),
    go(2, -104.4),
    go(13, -108.5),
    go(33, -108.5),
    go(41.9, -108.5, 'jump'),
    go(55.5, -108.5, 'jump'),
  ],
  // Ductworks
  [
    go(78.4, -108.5, 'slide'),
    go(82.4, -108.5),
    go(89.8, -108.5, 'slide'),
    go(94.9, -108.5),
    go(100.5, -108.5, 'jump'),
    go(112.8, -108.5, 'slide'),
    go(121.3, -108.5),
    go(127.4, -108.5, 'slide'),
    go(131.4, -108.5),
  ],
  // Long Wall
  [
    go(143, -109),
    go(147.2, -117.3, 'jump'),
    go(150, -122),
    go(149, -131, 'jump'),
  ],
  // Crossover
  [
    go(136, -149.2, 'jump'),
    go(133.2, -156.5, 'jump'),
  ],
  // The Slot
  [
    go(140.4, -177.4, 'vault'),
    go(138.2, -191.8, 'jump'),
    go(135.6, -196),
    go(135.4, -203.5, 'jump'),
    go(141, -209.5),
    go(141, -218.6, 'jump'),
    go(139.4, -234.4, 'slide'),
    go(139.4, -239.8),
    go(139.4, -246.8, 'jump'),
  ],
  // Red Line
  [
    go(139.4, -257.5),
    go(137, -263.9),
    go(128.6, -264.5, 'jump'),
    go(37, -264.5),
  ],
  // Last Light
  [
    go(24.6, -264.5, 'jump'),
    go(9, -264.5, 'jump'),
    go(-3.4, -264.5, 'jump'),
    go(-19.6, -264.5, 'vault'),
    go(-32.4, -264.5, 'jump'),
    go(-49, -264.5, 'slide'),
    go(-53.4, -264.5),
    go(-64.4, -264.5, 'jump'),
    go(-89.4, -264.5, 'jump'),
    go(-124, -264.5),
  ],
];
export const ROUTE: readonly BotStep[] = SECTIONS.flat();

export interface DriverOptions {
  /** Largest error, in metres, on the spot where a key is pressed. */
  timingError?: number;
  /** Sideways wander, in metres, added to every target. */
  aimError?: number;
  random?: () => number;
  route?: readonly BotStep[];
}

export interface BotOptions extends DriverOptions {
  start?: { x: number; y: number; z: number; yaw: number };
  sprint?: boolean;
  onTick?: (bot: Bot) => void;
  maxTime?: number;
}

export interface BotResult {
  finished: boolean;
  time: number;
  step: number;
  position: { x: number; y: number; z: number };
  events: { event: PlayerEvent; time: number; x: number; y: number; z: number; speed: number }[];
}

export const newInput = (): PlayerInput => ({
  strafe: 0,
  forward: 1,
  sprint: true,
  jumpHeld: false,
  slideHeld: false,
  jumpPressed: false,
  slidePressed: false,
  vaultPressed: false,
  yaw: 0,
});

/** Follows a list of steps by turning the view and pressing keys, tick by tick. */
export class Driver {
  yaw: number;
  stepIndex = 0;
  readonly input = newInput();
  private readonly route: readonly BotStep[];
  private readonly random: () => number;
  private readonly timing: number;
  private readonly aim: number;
  private fromX: number;
  private fromZ: number;
  private jumpHold = 0;
  private errorAlong: number;
  private errorAcross: number;

  constructor(start: { x: number; z: number; yaw: number }, options: DriverOptions = {}) {
    this.route = options.route ?? ROUTE;
    this.random = options.random ?? (() => 0.5);
    this.timing = options.timingError ?? 0;
    this.aim = options.aimError ?? 0;
    this.yaw = start.yaw;
    this.fromX = start.x;
    this.fromZ = start.z;
    this.errorAlong = this.error(this.timing);
    this.errorAcross = this.error(this.aim);
  }

  private error(size: number): number {
    return (this.random() * 2 - 1) * size;
  }

  get done(): boolean {
    return this.stepIndex >= this.route.length;
  }

  /** Works out the input for the next tick from where the player is now. */
  steer(position: { x: number; z: number }): PlayerInput {
    const { input } = this;
    const step = this.route[this.stepIndex];
    if (!step) return input;
    const [targetX, targetZ] = step.to;
    const legX = targetX - this.fromX;
    const legZ = targetZ - this.fromZ;
    const legLength = Math.hypot(legX, legZ) || 1;
    const unitX = legX / legLength;
    const unitZ = legZ / legLength;
    const lookX = targetX - unitZ * this.errorAcross + unitX * 1.5;
    const lookZ = targetZ + unitX * this.errorAcross + unitZ * 1.5;

    // Turn towards the target at a human pace.
    const wanted = Math.atan2(-(lookX - position.x), -(lookZ - position.z));
    this.yaw += clamp(wrapAngle(wanted - this.yaw), -9 * TICK, 9 * TICK);
    input.yaw = this.yaw;

    input.jumpPressed = false;
    input.slidePressed = false;
    input.vaultPressed = false;
    const passed = (position.x - targetX) * unitX + (position.z - targetZ) * unitZ;
    if (passed >= this.errorAlong) {
      input.slideHeld = false;
      if (step.press === 'jump') {
        input.jumpPressed = true;
        this.jumpHold = 0.4;
      } else if (step.press === 'slide') {
        input.slidePressed = true;
        input.slideHeld = true;
      } else if (step.press === 'vault') {
        input.vaultPressed = true;
      }
      this.fromX = targetX;
      this.fromZ = targetZ;
      this.stepIndex++;
      this.errorAlong = this.error(this.timing);
      this.errorAcross = this.error(this.aim);
    }
    input.jumpHeld = this.jumpHold > 0;
    this.jumpHold -= TICK;
    return input;
  }
}

/** Plays the route on the bare simulation, without any browser. */
export class Bot {
  readonly level: Level;
  readonly player: PlayerController;
  driver: Driver;
  time = 0;

  constructor(level: Level) {
    this.level = level;
    this.player = new PlayerController(level.kit.collision, level.kit.ziplines);
    this.driver = new Driver({ x: 0, z: 0, yaw: 0 });
  }

  run(options: BotOptions = {}): BotResult {
    const { player, level } = this;
    const { spawn, yaw } = level.spawn;
    const start = options.start ?? { x: spawn.x, y: spawn.y, z: spawn.z, yaw };
    const events: BotResult['events'] = [];
    player.respawn(spawn.clone().set(start.x, start.y, start.z));
    player.onEvent = (event) => {
      const { position } = player.body;
      events.push({ event, time: this.time, x: position.x, y: position.y, z: position.z, speed: player.body.planarSpeed });
    };
    this.driver = new Driver(start, options);
    this.driver.input.sprint = options.sprint ?? true;
    this.time = 0;

    const { position } = player.body;
    const result = (finished: boolean): BotResult => ({
      finished,
      time: this.time,
      step: this.driver.stepIndex,
      position: { x: position.x, y: position.y, z: position.z },
      events,
    });
    const limit = options.maxTime ?? 150;
    while (this.time < limit) {
      if (this.driver.done) return result(true);
      player.update(TICK, this.driver.steer(position));
      this.time += TICK;
      options.onTick?.(this);
      if (position.y < fallLimit(level, position.x, position.z)) return result(false);
    }
    return result(false);
  }
}

export const newBot = (): Bot => new Bot(buildLevel());
