import type { PlayerState, MoveIntent } from '../src/player/PlayerState';

type Action = 'jump' | 'slide' | 'use' | 'release';
interface Step {
  x: number;
  z: number;
  /** Actions performed on reaching this point. */
  do?: Action;
  /** Yaw offset applied on the way to the point, used to look off a wall. */
  look?: number;
}

const north = (ox: number, oz: number) => (s: number, l: number, act?: Action): Step => ({ x: ox + l, z: oz - s, do: act });
const east = (ox: number, oz: number) => (s: number, l: number, act?: Action): Step => ({ x: ox + s, z: oz + l, do: act });
const west = (ox: number, oz: number) => (s: number, l: number, act?: Action): Step => ({ x: ox - s, z: oz - l, do: act });

const n1 = north(0, 0);
const e1 = east(8.6, -175.5);
const n2 = north(106.6, -175.5);
const w1 = west(78, -378);

/** The intended line, in the same section-relative coordinates as Course.ts. */
export const ROUTE: Step[] = [
  n1(13.4, 0, 'use'), n1(25, 0, 'slide'), n1(31, 0, 'release'), n1(45.6, 0, 'jump'),
  n1(60, 0), n1(74.4, 0, 'jump'),
  n1(88, 3), n1(101.7, 7, 'jump'),
  n1(116, 8.5), n1(127.4, 8.6, 'jump'),
  n1(140, 8.6), n1(172, 8.6),
  e1(4, 0), e1(12.9, 0, 'jump'),
  e1(26.5, 0, 'slide'), e1(32, 0, 'release'), e1(36.6, 0, 'slide'), e1(46, -0.8, 'release'), e1(52, -3.3, 'slide'), e1(57.5, -3.5, 'release'),
  e1(68.4, -5.6, 'jump'), e1(83.5, -6.2, 'jump'), e1(94, -3), e1(98, -2),
  n2(3, 0), n2(4.6, 0, 'use'), n2(13.7, 0, 'jump'),
  n2(27.4, 0, 'slide'), n2(33, 0.4, 'release'), n2(41.6, 1.4, 'jump'), n2(52.6, 1.8, 'jump'), n2(69.6, -1.9, 'jump'),
  n2(78, 0), n2(80.4, 0, 'use'), n2(88.4, 0, 'jump'), n2(100.6, 0, 'jump'),
  n2(110, 0), n2(118.4, 0, 'jump'), { x: 78, z: -376 },
  w1(6, 0), w1(21.6, 0, 'jump'), w1(36.3, 0, 'use'), w1(49.6, 0, 'jump'),
  w1(63.6, 0, 'slide'), w1(69, 0, 'release'), w1(80.3, 0, 'jump'),
  w1(96, 0), w1(107.6, 0, 'jump'), w1(136, 0),
];

/** Drives the player along ROUTE using nothing but ordinary control inputs. */
export class Autopilot {
  index = 0;
  private yaw = 0;
  private sliding = false;
  private jumpHold = 0;

  /** `skill` below 1 delays reactions, to check the course forgives mistimed input. */
  constructor(private readonly delay = 0) {}

  next(p: PlayerState, dt: number): MoveIntent {
    const intent: MoveIntent = {
      forward: 1, strafe: 0, sprint: true, jumpHeld: false, jumpPressed: false,
      slideHeld: this.sliding, slidePressed: false, usePressed: false, yaw: this.yaw,
    };
    const target = ROUTE[this.index];
    if (!target) return { ...intent, forward: 0 };
    const from = this.index > 0 ? ROUTE[this.index - 1] : { x: 0, z: 0 };

    // Reached once past the plane through the target, perpendicular to the leg.
    const lx = target.x - from.x;
    const lz = target.z - from.z;
    const len = Math.hypot(lx, lz) || 1;
    const lead = this.delay * p.speed;
    const remaining = ((target.x - p.x) * lx + (target.z - p.z) * lz) / len + lead;
    if (remaining <= 0 && p.mode !== 'scripted' && p.mode !== 'cable') {
      this.index++;
      if (target.do === 'jump') {
        intent.jumpPressed = true;
        this.jumpHold = 0.4;
      } else if (target.do === 'slide') {
        intent.slidePressed = intent.slideHeld = this.sliding = true;
      } else if (target.do === 'release') {
        intent.slideHeld = this.sliding = false;
      } else if (target.do === 'use') {
        intent.usePressed = true;
      }
    }
    // Once a late reaction carries it past the point, keep to the line instead of doubling back.
    const passed = remaining - lead <= 1.5;
    const aim = this.index < ROUTE.length ? ROUTE[this.index] : target;
    const ahead = aim === target && passed ? 5 : 0;
    const want = Math.atan2(-(aim.x + (lx / len) * ahead - p.x), -(aim.z + (lz / len) * ahead - p.z));
    let turn = want - this.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.yaw += turn * Math.min(1, dt * 12);
    intent.yaw = this.yaw;
    this.jumpHold = Math.max(0, this.jumpHold - dt);
    intent.jumpHeld = this.jumpHold > 0;
    return intent;
  }
}
