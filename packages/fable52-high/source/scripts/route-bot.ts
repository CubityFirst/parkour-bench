/**
 * A scripted runner: follows a list of waypoints through the course and presses the
 * right keys at the right places. Used by the headless route check (Node) and by the
 * in-browser smoke test, so both exercise exactly the same line.
 */
import { FIXED_DT } from '../src/player/MovementConfig';
import type { InputFrame, PlayerController } from '../src/player/PlayerController';

type Act = 'jump' | 'slideOn' | 'slideOff' | 'vault' | 'tap';
interface Waypoint {
  x: number;
  f: number;
  act?: Act;
  note?: string;
}

const F3 = 145;
const F4 = F3 + 76;
const F5 = F4 + 56;
const FC = F5 + 20;

export const ROUTE: Waypoint[] = [
  { x: 0, f: 14.7, act: 'vault', note: 'vault duct' },
  { x: 0, f: 27.4, act: 'slideOn' },
  { x: 0, f: 34.6, act: 'slideOff', note: 'tutorial slide' },
  { x: 0, f: 51.7, act: 'jump', note: 'short gap' },
  { x: 0, f: 71.7, act: 'jump', note: 'gap to B' },
  { x: 1.5, f: 85.5 },
  { x: 6.7, f: 87.5, act: 'jump', note: 'turn east, gap to C' },
  { x: 28, f: 89 },
  { x: 42.5, f: 89, note: 'beam' },
  { x: 49, f: 92.5 },
  { x: 49, f: 97.7, act: 'jump', note: 'ledge pull-up' },
  { x: 49, f: 115.7, act: 'jump', note: 'stack 1' },
  { x: 49, f: 127.7, act: 'jump', note: 'stack 2' },
  { x: 49.2, f: 139.7, act: 'jump', note: 'drop to F' },
  { x: 49.2, f: F3 + 7.4, act: 'slideOn' },
  { x: 49.2, f: F3 + 23.2, act: 'slideOff', note: 'gates 1+2' },
  { x: 49.2, f: F3 + 26.4, act: 'slideOn' },
  { x: 49.2, f: F3 + 33.2, act: 'slideOff', note: 'gate 3' },
  { x: 49.2, f: F3 + 38.2, act: 'slideOn' },
  { x: 49.2, f: F3 + 47.8, act: 'slideOff', note: 'gate 4' },
  { x: 56.6, f: F3 + 56 },
  { x: 57.5, f: F3 + 61.6, act: 'jump', note: 'wall-run right' },
  { x: 57.7, f: F3 + 72.5, act: 'tap', note: 'leap off wall' },
  { x: 53, f: F4 + 5 },
  { x: 49, f: F4 + 8.7, act: 'vault', note: 'combo vault' },
  { x: 45, f: F4 + 23.5, act: 'jump', note: 'raised deck' },
  { x: 41, f: F4 + 37 },
  { x: 40.5, f: F4 + 43.6, act: 'jump', note: 'wall-run left' },
  { x: 40.3, f: F4 + 53, act: 'tap', note: 'leap off wall' },
  { x: 47, f: F5 + 7.5, act: 'slideOn' },
  { x: 48, f: F5 + 15.6, act: 'slideOff', note: 'combo slide' },
  { x: 53, f: FC - 0.5 },
  { x: 57.6, f: FC, act: 'jump', note: 'final 1' },
  { x: 74, f: FC },
  { x: 81.6, f: FC, act: 'jump', note: 'final 2' },
  { x: 93, f: FC, act: 'jump', note: 'hurdle' },
  { x: 104.6, f: FC, act: 'jump', note: 'final 3' },
  { x: 127.6, f: FC, act: 'jump', note: 'final 4' },
  { x: 149.6, f: FC, act: 'jump', note: 'final 5' },
  { x: 180, f: FC, note: 'finish' },
];

export class RouteBot {
  index = 0;
  private prevX: number;
  private prevF: number;
  private slideHeld = false;
  private jumpHold = 0;
  readonly log: string[] = [];
  private readonly input: InputFrame = {
    moveX: 0,
    moveZ: 1,
    sprint: true,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    vaultPressed: false,
    yaw: 0,
  };

  constructor(private readonly player: PlayerController) {
    this.prevX = player.body.x;
    this.prevF = -player.body.z;
  }

  get total(): number {
    return ROUTE.length;
  }

  get targetNote(): string {
    return ROUTE[Math.min(this.index, ROUTE.length - 1)].note ?? '';
  }

  /** Produces the input for the next fixed step. */
  next(time: number): InputFrame {
    const b = this.player.body;
    const px = b.x;
    const pf = -b.z;
    const input = this.input;
    input.jumpPressed = false;
    input.slidePressed = false;
    input.vaultPressed = false;

    // A waypoint counts as reached once we pass it along its segment.
    while (this.index < ROUTE.length) {
      const wp = ROUTE[this.index];
      const sx = wp.x - this.prevX;
      const sf = wp.f - this.prevF;
      const len2 = sx * sx + sf * sf;
      const t = len2 < 1e-6 ? 1 : ((px - this.prevX) * sx + (pf - this.prevF) * sf) / len2;
      if (t < 1) break;
      if (wp.act === 'jump') {
        input.jumpPressed = true;
        this.jumpHold = 0.4;
      } else if (wp.act === 'tap') {
        input.jumpPressed = true;
        this.jumpHold = 0.1;
      } else if (wp.act === 'slideOn') {
        this.slideHeld = true;
        input.slidePressed = true;
      } else if (wp.act === 'slideOff') {
        this.slideHeld = false;
      } else if (wp.act === 'vault') {
        input.vaultPressed = true;
      }
      this.log.push(
        `t=${time.toFixed(2)} wp${this.index} ${wp.act ?? '-'} ${wp.note ?? ''} @ (${px.toFixed(1)}, ${pf.toFixed(1)}, y=${b.y.toFixed(2)}) v=${this.player.horizontalSpeed.toFixed(1)} ${this.player.state}`,
      );
      this.prevX = wp.x;
      this.prevF = wp.f;
      this.index++;
    }

    const target = ROUTE[Math.min(this.index, ROUTE.length - 1)];
    input.yaw = Math.atan2(-(target.x - px), target.f - pf);
    this.jumpHold = Math.max(0, this.jumpHold - FIXED_DT);
    input.jumpHeld = this.jumpHold > 0;
    input.slideHeld = this.slideHeld;
    return input;
  }
}
