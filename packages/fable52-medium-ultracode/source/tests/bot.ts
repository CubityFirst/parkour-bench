/**
 * A scripted "bot" player for headless full-level tests.
 *
 * The bot can do exactly what a human can: it fills an InputState (move, sprint, jump, slide,
 * interact) and turns the view with setLook at a limited turn rate. It never teleports, never
 * touches velocity and never respawns. Every step it feeds the real Checkpoints logic, exactly
 * like Game.fixedStep does.
 */
import type { CheckpointDef, InputState, LevelData, PlayerSnapshot, Vec3Tuple } from '../src/core/types';
import { createInputState } from '../src/input/Input';
import { PlayerController } from '../src/player/PlayerController';
import { Checkpoints } from '../src/world/Checkpoints';
import type { CollisionWorld } from '../src/world/CollisionWorld';

export const DT = 1 / 120;
/** Fastest the bot turns its view, rad/s (a brisk but ordinary mouse flick). */
const TURN_RATE = 10;

export class BotFailure extends Error {}

export interface DriveOptions {
  /** World XZ point to look at and run toward. */
  to: [number, number];
  /** Stop as soon as this is true (checked after every step). */
  until: (s: PlayerSnapshot, bot: Bot) => boolean;
  sprint?: boolean;
  /** Seconds before giving up. */
  timeout?: number;
  /** Label used in failure messages. */
  label?: string;
}

export class Bot {
  readonly player: PlayerController;
  readonly checkpoints: Checkpoints;
  readonly input: InputState = createInputState();
  /** Simulated seconds since the bot started. */
  time = 0;
  /** Ids of activated checkpoints, in activation order. */
  readonly reached: string[] = [];
  /** Simulated time at which each checkpoint was activated. */
  readonly reachedAt: number[] = [];
  finished = false;
  finishTime = NaN;
  readonly counts = { jump: 0, land: 0, slideStart: 0, wallRunStart: 0, wallJump: 0, vault: 0, mantle: 0 };
  /** Seconds each contextual hint was on screen, keyed by hint id in first-seen order. */
  readonly hintSeconds = new Map<string, number>();
  private jumpHold = 0;
  private slideHold = 0;
  private pressJump = false;
  private pressSlide = false;
  private pressInteract = false;

  constructor(
    readonly world: CollisionWorld,
    readonly data: LevelData,
    start?: { position: Vec3Tuple; yaw: number },
    /** Index of the checkpoint the bot starts from (-1 = spawn); earlier ones count as reached. */
    startIndex = -1,
  ) {
    this.player = new PlayerController(world);
    this.checkpoints = new Checkpoints(data);
    const from = start ?? data.spawn;
    this.player.respawn(from.position, from.yaw);
    if (startIndex >= 0) {
      const cp = this.checkpoints.update({ x: from.position[0], y: from.position[1], z: from.position[2] });
      if (!cp || cp.id !== data.checkpoints[startIndex].id) {
        throw new BotFailure(`start point does not activate checkpoint ${startIndex}`);
      }
    }
    for (const name of Object.keys(this.counts) as Array<keyof Bot['counts']>) {
      this.player.on(name, () => {
        this.counts[name]++;
      });
    }
    this.player.on('respawn', () => {
      throw new BotFailure('the bot must never respawn');
    });
  }

  get s(): PlayerSnapshot {
    return this.player.snapshot;
  }

  describe(): string {
    const s = this.s;
    return (
      `t=${this.time.toFixed(2)} pos=(${s.position.x.toFixed(2)}, ${s.position.y.toFixed(2)}, ${s.position.z.toFixed(2)}) ` +
      `vel=(${s.velocity.x.toFixed(1)}, ${s.velocity.y.toFixed(1)}, ${s.velocity.z.toFixed(1)}) state=${s.state} ` +
      `cp=[${this.reached.join(',')}]`
    );
  }

  fail(message: string): never {
    throw new BotFailure(`${message} | ${this.describe()}`);
  }

  /* ---------------- buttons ---------------- */

  /** Press jump now and keep it held for `hold` seconds (0.4 = a full-height jump). */
  jump(hold = 0.4): void {
    this.pressJump = true;
    this.jumpHold = hold;
  }

  /** Press slide now and keep it held for `hold` seconds. */
  slide(hold = 0.5): void {
    this.pressSlide = true;
    this.slideHold = hold;
  }

  releaseSlide(): void {
    this.slideHold = 0;
  }

  interact(): void {
    this.pressInteract = true;
  }

  /* ---------------- stepping ---------------- */

  /** Turns the view toward the world point (x, z) at the bot's limited turn rate. */
  lookToward(x: number, z: number): void {
    const p = this.s.position;
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz < 1e-6) return;
    const want = Math.atan2(-dx, -dz);
    let delta = want - this.s.yaw;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    const max = TURN_RATE * DT;
    if (delta > max) delta = max;
    else if (delta < -max) delta = -max;
    this.player.addLook(delta, 0);
  }

  /** One fixed simulation step with the current input, then the game's per-step level logic. */
  step(): void {
    const input = this.input;
    input.jumpPressed = this.pressJump;
    input.slidePressed = this.pressSlide;
    input.interactPressed = this.pressInteract;
    input.jumpHeld = this.pressJump || this.jumpHold > 0;
    input.slideHeld = this.pressSlide || this.slideHold > 0;
    this.pressJump = this.pressSlide = this.pressInteract = false;
    if (this.jumpHold > 0) this.jumpHold -= DT;
    if (this.slideHold > 0) this.slideHold -= DT;

    this.player.step(DT, input);
    this.time += DT;

    const feet = this.s.position;
    if (this.checkpoints.isBelowKillPlane(feet)) this.fail('fell below the kill plane');
    const cp: CheckpointDef | null = this.checkpoints.update(feet);
    if (cp) {
      this.reached.push(cp.id);
      this.reachedAt.push(this.time);
    }
    const hint = this.checkpoints.activeHint(feet);
    if (hint) this.hintSeconds.set(hint.id, (this.hintSeconds.get(hint.id) ?? 0) + DT);
    if (!this.finished && this.checkpoints.isInFinish(feet)) {
      this.finished = true;
      this.finishTime = this.time;
    }
  }

  /** Holds forward (optionally sprinting) while steering toward `to`, until the condition is met. */
  drive(o: DriveOptions): void {
    const timeout = o.timeout ?? 8;
    const end = this.time + timeout;
    this.input.moveZ = 1;
    this.input.moveX = 0;
    this.input.sprint = o.sprint ?? true;
    for (;;) {
      this.lookToward(o.to[0], o.to[1]);
      this.step();
      if (o.until(this.s, this)) return;
      if (this.time > end) this.fail(`timeout: ${o.label ?? 'drive'} toward (${o.to[0]}, ${o.to[1]})`);
    }
  }

  /** Stands still (no input) for a while. */
  wait(seconds: number): void {
    this.input.moveZ = 0;
    this.input.moveX = 0;
    const steps = Math.round(seconds / DT);
    for (let i = 0; i < steps; i++) this.step();
  }

  /** Keeps the current input and heading for a fixed time. */
  hold(seconds: number, to?: [number, number]): void {
    const steps = Math.round(seconds / DT);
    for (let i = 0; i < steps; i++) {
      if (to) this.lookToward(to[0], to[1]);
      this.step();
    }
  }

  hasReached(id: string): boolean {
    return this.reached.includes(id);
  }
}

/** Runs a script and reports whether it got through without a BotFailure. */
export function attempt(run: () => void): { ok: boolean; reason: string } {
  try {
    run();
    return { ok: true, reason: '' };
  } catch (e) {
    if (e instanceof BotFailure) return { ok: false, reason: e.message };
    throw e;
  }
}
