import { TUNING } from './Tuning';

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'scripted' | 'cable';

/** One fixed step of player intent. `forward`/`strafe` are in the range -1..1. */
export interface MoveIntent {
  forward: number;
  strafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  usePressed: boolean;
  /** View yaw in radians; 0 looks down -Z and positive turns left. */
  yaw: number;
}

export type PlayerEvent =
  | { type: 'step'; foot: number; speed: number; surface: 'roof' | 'wall' }
  | { type: 'jump'; fromWall: boolean }
  | { type: 'land'; impact: number; heavy: boolean }
  | { type: 'slideStart' }
  | { type: 'wallStart'; side: number }
  | { type: 'vault' }
  | { type: 'mantle'; height: number }
  | { type: 'cableStart' }
  | { type: 'cableEnd' };

/** A short collision-free move along a precomputed path (vault or mantle). */
export interface ScriptedMove {
  kind: 'vault' | 'mantle';
  time: number;
  duration: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
  /** Height of the obstacle top and the span of the path, 0..1, that is above it. */
  crestY: number;
  crestStart: number;
  crestEnd: number;
  exitSpeed: number;
  dirX: number;
  dirZ: number;
}

export interface Cable {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  sag: number;
  length: number;
}

export class PlayerState {
  // Feet position, plus the previous step's for render interpolation.
  x = 0;
  y = 0;
  z = 0;
  prevX = 0;
  prevY = 0;
  prevZ = 0;
  vx = 0;
  vy = 0;
  vz = 0;

  mode: MoveMode = 'ground';
  height: number = TUNING.standHeight;
  crouched = false;

  /** 0..1 reward for chaining moves; raises top sprint speed. */
  flow = 0;

  // Forgiveness timers, seconds remaining.
  coyote = 0;
  jumpBuffered = 0;
  slideBuffered = 0;
  useBuffered = 0;
  wallCoyote = 0;

  airTime = 0;
  /** True while the current rise came from a jump, so releasing the key can cut it. */
  jumpRising = false;
  landingRecovery = 0;
  /** Upward velocity from climbing a ramp; inherited when leaving its lip. */
  rampRise = 0;
  /** Height last supported by the world, used to detect falls. */
  supportY = 0;

  slideTime = 0;
  slideCooldown = 0;

  wallTime = 0;
  wallNx = 0;
  wallNz = 0;
  wallSpeed = 0;
  /** Wall runs since last touching the ground. Each one is weaker. */
  wallChain = 0;
  /** Face of the last wall used; it cannot be reused until landing or changing wall. */
  lastWall: { nx: number; nz: number; plane: number } | null = null;
  wallCooldown = 0;

  script: ScriptedMove | null = null;

  cable: Cable | null = null;
  cableT = 0;
  cableSpeed = 0;
  cableBlend = 0;
  cableCooldown = 0;

  strideDistance = 0;
  foot = 0;

  readonly events: PlayerEvent[] = [];

  get speed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  get grounded(): boolean {
    return this.mode === 'ground' || this.mode === 'slide';
  }

  /** Puts the player at rest at a spawn point with all movement state cleared. */
  reset(x: number, y: number, z: number): void {
    const fresh = new PlayerState();
    const { events } = this;
    events.length = 0;
    for (const key of Object.keys(fresh) as (keyof PlayerState)[]) {
      if (key !== 'events') (this as Record<string, unknown>)[key] = fresh[key];
    }
    this.x = this.prevX = x;
    this.y = this.prevY = this.supportY = y;
    this.z = this.prevZ = z;
  }

  addFlow(amount: number): void {
    this.flow = Math.min(1, Math.max(0, this.flow + amount));
  }
}
