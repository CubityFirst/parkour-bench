import { PlayerController } from '../src/player/PlayerController';
import type { PlayerInput } from '../src/player/PlayerState';
import { Checkpoints } from '../src/world/Checkpoints';
import { buildLevel } from '../src/world/Level';

export const STEP = 1 / 120;

/** One leg of the scripted run: head for (x, z); `act` fires when the leg starts. */
export interface Leg { x: number; z: number; act?: 'jump' | 'slide' | 'vault'; }

const N = (z: number, x: number, act?: Leg['act']): Leg => ({ x, z, act });

/** Reaching a leg's point starts the next one, so `act` happens at the previous point. */
export const ROUTE: Leg[] = [
  N(-10.2, 0), N(-24.5, 0, 'vault'), N(-31, 0, 'slide'), N(-45.4, 0),
  N(-77, 0, 'jump'), N(-109.3, 0, 'jump'), N(-126, 0, 'jump'), N(-129, 6), N(-129, 12.4),
  N(-129, 40, 'jump'), N(-129, 73), N(-129, 79, 'slide'), N(-129, 87), N(-129, 95.5, 'slide'),
  N(-129, 103), N(-129, 109, 'slide'), N(-129, 117.4), N(-131, 133, 'jump'), N(-135, 138), N(-146.2, 140.2),
  N(-163.5, 140.2, 'jump'), N(-172, 137.5, 'jump'), N(-187.2, 133.6), N(-202.5, 133.4, 'jump'), N(-211, 136, 'jump'),
  N(-214.4, 133.4), N(-214.4, 124.8, 'vault'), N(-214.4, 109.5, 'jump'), N(-214.4, 103.5, 'slide'),
  N(-215.4, 92.8), N(-215.6, 76.6, 'jump'), N(-214.5, 63, 'jump'), N(-214.5, 54.4, 'jump'), N(-214.5, 44.8, 'vault'),
  N(-215.2, 25, 'jump'), N(-215.4, 18), N(-215.6, 7.5, 'jump'), N(-213.1, -3.7, 'jump'), N(-215, -13, 'jump'), N(-219, -19), N(-229, -20),
  N(-237.9, -20), N(-312, -20, 'jump'), N(-335.4, -20), N(-351, -20, 'jump'), N(-365.4, -20, 'vault'),
  N(-381.5, -20, 'jump'), N(-388, -20, 'slide'), N(-397.4, -20), N(-429, -20, 'jump'), N(-470, -20, 'jump'),
];

/** Plays the course through the same input interface as a human. */
export class Runner {
  readonly level = buildLevel();
  readonly player = new PlayerController(this.level.world);
  readonly checkpoints = new Checkpoints(this.level);
  leg = 0;
  time = 0;
  finished = false;
  private entered = 0;
  private yaw = 0;

  constructor(private readonly legs: Leg[] = ROUTE) {
    this.player.respawn(this.checkpoints.current.spawn);
  }

  input(): PlayerInput {
    const p = this.player.state.pos;
    const target = this.legs[this.leg];
    const prev = this.leg ? this.legs[this.leg - 1] : { x: 0, z: 9 };
    const dx = target.x - prev.x, dz = target.z - prev.z;
    const along = ((p.x - prev.x) * dx + (p.z - prev.z) * dz) / Math.hypot(dx, dz);
    if (along >= Math.hypot(dx, dz) - 0.1 && this.leg < this.legs.length - 1) {
      this.leg++;
      this.entered = this.time;
      return this.input();
    }
    this.yaw = Math.atan2(-(target.x - p.x), -(target.z - p.z));
    const age = this.time - this.entered;
    return {
      forward: 1, strafe: 0, yaw: this.yaw, sprint: true,
      jumpPressed: target.act === 'jump' && age === 0, jumpHeld: target.act === 'jump',
      slidePressed: target.act === 'slide' && age === 0, slideHeld: target.act === 'slide',
      vaultPressed: target.act === 'vault' && age === 0,
    };
  }

  step(): void {
    this.player.step(this.input(), STEP);
    this.time += STEP;
    this.checkpoints.update(this.player.state);
    this.finished = this.checkpoints.hasFinished(this.player.state);
  }
}
