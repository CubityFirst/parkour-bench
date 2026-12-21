import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';
import { PlayerState, type Cable, type MoveIntent } from './PlayerState';
import { TUNING } from './Tuning';

/** Turns one step of intent into movement by coordinating physics and parkour moves. */
export class PlayerController {
  readonly state = new PlayerState();
  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;

  constructor(world: CollisionWorld, cables: readonly Cable[]) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, cables);
  }

  step(intent: MoveIntent, dt: number): void {
    const p = this.state;
    p.prevX = p.x;
    p.prevY = p.y;
    p.prevZ = p.z;

    p.jumpBuffered = intent.jumpPressed ? TUNING.jumpBuffer : Math.max(0, p.jumpBuffered - dt);
    p.slideBuffered = intent.slidePressed ? TUNING.slideBuffer : Math.max(0, p.slideBuffered - dt);
    p.useBuffered = intent.usePressed ? TUNING.vaultBuffer : Math.max(0, p.useBuffered - dt);

    this.parkour.tryStart(p, intent);
    if (!this.parkour.step(p, intent, dt)) this.physics.step(p, intent, dt);

    // Flow drains slowly at speed and quickly when the player stops moving.
    p.addFlow(p.speed > 7 ? -0.03 * dt : -0.45 * dt);
  }

  get hasFallen(): boolean {
    return this.state.y < this.state.supportY - TUNING.fallLimit;
  }
}
