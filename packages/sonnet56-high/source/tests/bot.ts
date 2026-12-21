// A scripted runner that drives the real movement code through the whole course.
// Each step steers towards a point and presses keys the way a player would.

import { PlayerController, type Command, type PlayerEventType } from '../src/player/PlayerController.ts';
import { FIXED_STEP } from '../src/player/constants.ts';
import { CheckpointSystem } from '../src/world/Checkpoints.ts';
import { buildLevel } from '../src/world/Level.ts';

interface Step {
  /** Steer towards this point; the step ends when the runner reaches it. */
  x: number;
  z: number;
  /** Pressed when the step ends. */
  press?: 'jump' | 'vault';
  /** Hold slide for the whole step. */
  slide?: boolean;
  label: string;
}

export const ROUTE: Step[] = [
  { x: 0, z: -18.4, press: 'vault', label: 'vault the first rail' },
  { x: 0, z: -35.5, label: 'approach duct' },
  { x: 0, z: -44, slide: true, label: 'slide under duct' },
  { x: 0, z: -69.2, press: 'jump', label: 'first gap' },
  { x: 0, z: -94.2, press: 'jump', label: 'gap B to C' },
  { x: 2, z: -117.2, press: 'jump', label: 'gap C to D' },
  { x: 4, z: -138, label: 'line up bridge' },
  { x: 4, z: -156, label: 'cross bridge' },
  { x: 4, z: -165, label: 'approach duct 1' },
  { x: 4, z: -172, slide: true, label: 'duct 1' },
  { x: 7, z: -179, label: 'weave' },
  { x: 7, z: -189, slide: true, label: 'duct 2' },
  { x: 7, z: -192.4, press: 'vault', label: 'vault rail' },
  { x: 7, z: -199, label: 'approach duct 3' },
  { x: 7, z: -207, slide: true, label: 'duct 3' },
  { x: 9, z: -226, label: 'turn' },
  { x: 16, z: -229.3, label: 'line up wall' },
  { x: 20.6, z: -230.1, press: 'jump', label: 'onto wall' },
  { x: 31.5, z: -231.5, press: 'jump', label: 'kick off wall' },
  { x: 40, z: -229, label: 'land east' },
  { x: 47, z: -236, label: 'turn north' },
  { x: 47, z: -247.3, press: 'jump', label: 'gap to switchyard' },
  { x: 47, z: -258.6, press: 'vault', label: 'switchyard rail' },
  { x: 50, z: -266.6, press: 'jump', label: 'climb plant room' },
  { x: 53, z: -273, label: 'on top' },
  { x: 53.6, z: -275.2, press: 'jump', label: 'onto second wall' },
  { x: 54.2, z: -283, press: 'jump', label: 'kick off second wall' },
  { x: 48, z: -295, label: 'land' },
  { x: 47, z: -303, slide: true, label: 'slide after landing' },
  { x: 47, z: -311.4, press: 'jump', label: 'gap to K' },
  { x: 47, z: -341.2, press: 'jump', label: 'gap K to L' },
  { x: 47, z: -361.2, press: 'jump', label: 'gap L to M' },
  { x: 47, z: -387.4, press: 'jump', label: 'catch cable' },
  { x: 47, z: -440, label: 'ride cable' },
  { x: 47, z: -449, slide: true, label: 'last duct' },
  { x: 47, z: -456.6, press: 'vault', label: 'last rail' },
  { x: 47, z: -479.4, press: 'jump', label: 'launch ramp' },
  { x: 47, z: -500, label: 'land finish roof' },
  { x: 47, z: -516, label: 'finish' },
];

export interface BotResult {
  finished: boolean;
  time: number;
  failedAt: string | null;
  events: Set<PlayerEventType>;
  log: string[];
}

export class Bot {
  readonly level = buildLevel();
  player = new PlayerController(this.level.world, this.level.ziplines);
  readonly checkpoints = new CheckpointSystem(this.level);
  stepIndex = 0;
  private jumpHold = 0;
  private pendingJump = false;
  private pendingVault = false;
  private wasSliding = false;

  constructor(startIndex = 0) {
    this.player.reset(this.level.checkpoints[0].spawn);
    this.stepIndex = startIndex;
  }

  command(): Command {
    const step = ROUTE[Math.min(this.stepIndex, ROUTE.length - 1)];
    const p = this.player.body.pos;
    const slide = step.slide === true;
    const cmd: Command = {
      forward: 1,
      strafe: 0,
      sprint: true,
      jump: this.jumpHold > 0,
      jumpPressed: this.pendingJump,
      slide,
      slidePressed: slide && !this.wasSliding,
      interactPressed: this.pendingVault,
      yaw: Math.atan2(-(step.x - p.x), -(step.z - p.z)),
    };
    this.wasSliding = slide;
    this.pendingJump = this.pendingVault = false;
    return cmd;
  }

  /** Advance one physics step, updating the route. */
  tick(): Command {
    const cmd = this.command();
    this.player.step(cmd, FIXED_STEP);
    this.checkpoints.update(this.player.body.pos);
    this.advance();
    return cmd;
  }

  /** Move on to the next route step once the runner has reached the current one. */
  advance(): void {
    this.jumpHold = Math.max(0, this.jumpHold - FIXED_STEP);
    const step = ROUTE[this.stepIndex];
    if (step) {
      const p = this.player.body.pos;
      const prev = this.stepIndex > 0 ? ROUTE[this.stepIndex - 1] : { x: 0, z: 2 };
      const dx = step.x - prev.x;
      const dz = step.z - prev.z;
      const passed = (p.x - step.x) * dx + (p.z - step.z) * dz >= 0;
      if (passed || Math.hypot(p.x - step.x, p.z - step.z) < 0.6) {
        if (step.press === 'jump') {
          this.pendingJump = true;
          this.jumpHold = 0.45;
        }
        if (step.press === 'vault') this.pendingVault = true;
        this.stepIndex++;
      }
    }
  }

  run(maxSeconds = 200, trace = false): BotResult {
    const events = new Set<PlayerEventType>();
    const log: string[] = [];
    let time = 0;
    let lastStep = -1;
    while (time < maxSeconds) {
      if (trace && this.stepIndex !== lastStep) {
        lastStep = this.stepIndex;
        const b = this.player.body;
        log.push(
          `${time.toFixed(2)}s ${ROUTE[lastStep]?.label ?? 'end'} @ ${b.pos.x.toFixed(1)},${b.pos.y.toFixed(2)},${b.pos.z.toFixed(1)} v=${b.speed.toFixed(1)} ${this.player.mode}`,
        );
      }
      this.tick();
      time += FIXED_STEP;
      for (const e of this.player.events) {
        events.add(e.type);
        if (trace && e.type !== 'step') {
          const b = this.player.body;
          log.push(`    ${time.toFixed(2)}s ${e.type} @ ${b.pos.x.toFixed(1)},${b.pos.y.toFixed(2)},${b.pos.z.toFixed(1)}`);
        }
      }
      this.player.events = [];
      const failed = () => ({ finished: false, time, failedAt: ROUTE[this.stepIndex]?.label ?? 'end', events, log });
      if (this.checkpoints.hasFallen(this.player.body.pos)) return failed();
      if (this.checkpoints.atFinish(this.player.body.pos)) return { finished: true, time, failedAt: null, events, log };
    }
    return { finished: false, time, failedAt: ROUTE[this.stepIndex]?.label ?? 'end', events, log };
  }
}
