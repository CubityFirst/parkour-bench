/**
 * Headless simulation harness: the real level, collision world and player controller,
 * stepped at the game's fixed timestep with scripted input. No browser, no Three.js.
 */
import { createLevel } from '../src/world/Level.ts';
import { buildCollisionWorld } from '../src/world/buildCollision.ts';
import { generateCity } from '../src/world/CityGenerator.ts';
import { CheckpointTracker } from '../src/world/Checkpoints.ts';
import { PlayerController, createInput } from '../src/player/PlayerController.ts';
import type { PlayerEvent } from '../src/player/PlayerController.ts';
import { FIXED_DT, TUNING } from '../src/player/Tuning.ts';
import { angleDelta } from '../src/core/math.ts';

export type BotAction = 'jump' | 'vault' | 'slide' | 'walljump' | 'tap';

export interface BotStep {
  x: number;
  z: number;
  /** Arrival radius (default 0.6 m). Passing the waypoint also counts as arriving. */
  r?: number;
  /** Action performed on arrival. */
  on?: BotAction;
  /** Seconds to keep the slide key held (default 0.75). */
  hold?: number;
  sprint?: boolean;
  note?: string;
}

export interface RunReport {
  finished: boolean;
  time: number;
  falls: number;
  penetrations: number;
  maxSpeed: number;
  splits: Array<{ index: number; name: string; time: number }>;
  events: Record<string, number>;
  log: string[];
}

export class Sim {
  readonly level = createLevel();
  readonly city = generateCity(this.level);
  readonly world = buildCollisionWorld(this.level, this.city.solids);
  readonly player = new PlayerController(this.world);
  readonly input = createInput();
  readonly tracker = new CheckpointTracker(this.level);
  time = 0;
  falls = 0;
  finished = false;
  penetrations = 0;
  maxSpeed = 0;
  readonly splits: Array<{ index: number; name: string; time: number }> = [];
  readonly eventCounts: Record<string, number> = {};
  readonly log: string[] = [];
  verbose = false;
  onEvent: ((e: PlayerEvent) => void) | null = null;

  constructor() {
    this.player.setWorld(this.world, this.level.ziplines);
    this.respawn();
  }

  respawn(): void {
    const c = this.tracker.active;
    this.player.teleport(c.spawnX, c.spawnY, c.spawnZ);
    this.input.yaw = c.spawnYaw;
    this.input.pitch = 0;
  }

  /** Teleport to a checkpoint (for section tests). */
  startAt(index: number): void {
    this.tracker.current = index;
    this.respawn();
  }

  step(): void {
    const p = this.player;
    p.update(this.input, FIXED_DT);
    this.input.jumpPressed = false;
    this.input.crouchPressed = false;
    this.input.interactPressed = false;
    this.time += FIXED_DT;

    const b = p.body;
    for (const e of p.events) {
      this.eventCounts[e.type] = (this.eventCounts[e.type] ?? 0) + 1;
      if (this.verbose && e.type !== 'footstep') {
        this.log.push(`${this.time.toFixed(2)}s ${e.type} @ (${b.x.toFixed(1)}, ${b.y.toFixed(2)}, ${b.z.toFixed(1)}) v=${p.speed.toFixed(1)}`);
      }
      this.onEvent?.(e);
    }
    p.events.length = 0;
    if (p.speed > this.maxSpeed) this.maxSpeed = p.speed;

    // Invariant: the body must never be inside a solid.
    const hit = this.world.overlapCylinder(b.x, b.y, b.z, TUNING.radius, b.height, 0.004);
    if (hit) {
      this.penetrations++;
      if (this.penetrations <= 5) {
        this.log.push(
          `PENETRATION t=${this.time.toFixed(2)} state=${p.state} pos=(${b.x.toFixed(3)}, ${b.y.toFixed(3)}, ${b.z.toFixed(3)}) ` +
            `solid=[${hit.minX},${hit.minY},${hit.minZ} .. ${hit.maxX},${hit.maxY},${hit.maxZ}]`,
        );
      }
    }
    if (!Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz)) throw new Error(`NaN in body at t=${this.time}`);

    const cp = this.tracker.update(b.x, b.y, b.z);
    if (cp) {
      this.splits.push({ index: cp.index, name: cp.name, time: this.time });
      this.log.push(`${this.time.toFixed(2)}s checkpoint ${cp.index} (${cp.name})`);
    }
    if (this.tracker.inFinish(b.x, b.y, b.z)) this.finished = true;
    if (this.tracker.isOutOfBounds(b.y)) {
      this.falls++;
      this.log.push(`${this.time.toFixed(2)}s FELL at (${b.x.toFixed(1)}, ${b.z.toFixed(1)}) with checkpoint ${this.tracker.current}`);
      this.respawn();
    }
  }

  report(): RunReport {
    return {
      finished: this.finished,
      time: this.time,
      falls: this.falls,
      penetrations: this.penetrations,
      maxSpeed: this.maxSpeed,
      splits: this.splits,
      events: this.eventCounts,
      log: this.log,
    };
  }
}

/**
 * A simple waypoint-following bot. It steers the camera at a limited turn rate (like a
 * mouse would), holds forward and sprint, and performs one action on reaching each
 * waypoint. Deliberately not frame perfect: it presses things "about there".
 */
export class Bot {
  private i = 0;
  private jumpHold = 0;
  private slideHold = 0;
  private fromX = 0;
  private fromZ = 0;
  private stuckTime = 0;
  private readonly sim: Sim;
  private readonly steps: BotStep[];
  /** Maximum camera turn rate in radians per second. */
  turnRate = 9.5;
  /**
   * Sloppiness: metres before (+) or after (-) each action waypoint at which the action
   * is actually performed. Steering waypoints are not affected.
   */
  lead = 0;
  /** Actions the bot "forgets" to perform. */
  readonly skip = new Set<BotAction>();
  /** Seconds the jump key stays down (short = low hop). */
  jumpHoldTime = 0.4;

  constructor(sim: Sim, steps: BotStep[]) {
    this.sim = sim;
    this.steps = steps;
    this.fromX = sim.player.body.x;
    this.fromZ = sim.player.body.z;
  }

  get done(): boolean {
    return this.i >= this.steps.length;
  }

  get index(): number {
    return this.i;
  }

  restartFrom(index: number): void {
    this.i = index;
    this.fromX = this.sim.player.body.x;
    this.fromZ = this.sim.player.body.z;
    this.jumpHold = 0;
    this.slideHold = 0;
  }

  tick(): void {
    const sim = this.sim;
    const p = sim.player;
    const b = p.body;
    const input = sim.input;
    const dt = FIXED_DT;

    this.jumpHold -= dt;
    this.slideHold -= dt;
    input.jumpHeld = this.jumpHold > 0;
    input.crouchHeld = this.slideHold > 0;

    if (this.done) {
      input.moveZ = 0;
      input.sprint = false;
      return;
    }
    const step = this.steps[this.i];
    const dx = step.x - b.x;
    const dz = step.z - b.z;
    const dist = Math.hypot(dx, dz);

    // Steer towards the waypoint (or a little beyond it when acting late).
    const sx = step.x - this.fromX;
    const sz = step.z - this.fromZ;
    const segLen = Math.hypot(sx, sz) || 1;
    const lead = step.on ? this.lead : 0;
    const over = lead < 0 ? -lead + 2 : 0;
    const want = Math.atan2(-(dx + (sx / segLen) * over), -(dz + (sz / segLen) * over));
    const diff = angleDelta(input.yaw, want);
    const maxTurn = this.turnRate * dt;
    input.yaw += Math.max(-maxTurn, Math.min(maxTurn, diff));
    input.moveZ = 1;
    input.moveX = 0;
    input.sprint = step.sprint !== false;

    // Arrived when close, or when the waypoint has been passed.
    const along = ((b.x - this.fromX) * sx + (b.z - this.fromZ) * sz) / segLen;
    const arrived = lead < 0 ? along >= segLen - lead : dist < (step.r ?? 0.6) + lead || along >= segLen - lead;
    if (arrived) {
      switch (step.on && this.skip.has(step.on) ? undefined : step.on) {
        case 'jump':
          input.jumpPressed = true;
          input.jumpHeld = true;
          this.jumpHold = this.jumpHoldTime;
          break;
        case 'tap':
          input.jumpPressed = true;
          this.jumpHold = 0.05;
          break;
        case 'walljump':
          if (p.wallRunning) {
            input.jumpPressed = true;
            input.jumpHeld = true;
            this.jumpHold = 0.3;
          }
          break;
        case 'vault':
          input.interactPressed = true;
          break;
        case 'slide':
          input.crouchPressed = true;
          this.slideHold = step.hold ?? 0.75;
          break;
        default:
          break;
      }
      this.fromX = step.x;
      this.fromZ = step.z;
      this.i++;
    }

    this.stuckTime = p.speed < 0.3 && !p.move && !p.zip ? this.stuckTime + dt : 0;
  }

  get stuck(): boolean {
    return this.stuckTime > 3;
  }
}
