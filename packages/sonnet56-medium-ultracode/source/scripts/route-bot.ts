/**
 * A scripted runner for headless testing: follows a line of x targets and
 * presses jump / vault / slide at fixed depths along the course.
 */
import type { Simulation } from '../src/game/Simulation';
import { FIXED_DT } from '../src/game/Simulation';
import type { GameEvent, InputFrame } from '../src/types';

export interface Plan {
  /** [from z, target x]: the latest entry whose z has been passed applies. */
  line: [number, number][];
  jumps: number[];
  vaults: number[];
  /** [start z, end z] ranges where slide is held. */
  slides: [number, number][];
}

export const PLAN: Plan = {
  line: [
    [99, 0], [-62, 1], [-90, 4.5], [-118, 8.5], [-143, 9.5], [-170, 10], [-212, 13.4], [-226, 14.1],
    [-245, 11], [-260, 8], [-270, 5], [-282, 2.5], [-308, 5], [-343, 4], [-410, 4], [-428, 2], [-455, 3],
    [-482, 5], [-510, 2], [-538, 3],
  ],
  jumps: [-59.6, -89.6, -117.6, -141, -169.6, -227.7, -267.6, -291.9, -335.2, -340.4, -427.6, -454.6, -481.6, -509.6, -537.6],
  vaults: [-18.6, -255.6, -277.6, -327.6, -442.6, -496.4],
  slides: [[-33, -38.5], [-183, -189], [-194.5, -199], [-204.5, -213], [-315.5, -320.5], [-467.5, -472], [-522.5, -527]],
};

export interface RunReport {
  finished: boolean;
  time: number;
  falls: number;
  events: { z: number; x: number; y: number; t: number; type: string }[];
  stuckAt: { x: number; y: number; z: number; mode: string } | null;
}

export const idleInput = (): InputFrame => ({
  forward: 0, strafe: 0, sprint: false, jumpHeld: false, jumpPressed: false,
  slideHeld: false, slidePressed: false, interactPressed: false,
});

export function runPlan(sim: Simulation, plan: Plan = PLAN, maxSeconds = 150, stepsPerInput = 1): RunReport {
  const s = sim.player.state;
  const jumps = new Set(plan.jumps);
  const vaults = new Set(plan.vaults);
  const report: RunReport = { finished: false, time: 0, falls: 0, events: [], stuckAt: null };
  let bestZ = s.pos.z;
  let idle = 0;
  let jumpHold = 0;
  let slideWas = false;

  for (let step = 0; step < maxSeconds / FIXED_DT && !sim.finished; step++) {
    const input = idleInput();
    let targetX = plan.line[0][1];
    for (const [z, x] of plan.line) if (s.pos.z <= z) targetX = x;
    const dx = targetX - s.pos.x;
    if (s.mode !== 'wall') s.yaw = Math.atan2(-dx, 5);
    else s.yaw = 0;
    input.forward = 1;
    input.sprint = true;

    for (const z of jumps) {
      if (s.pos.z <= z && s.pos.z > z - 2.5 && (s.mode === 'ground' || s.mode === 'slide')) {
        input.jumpPressed = true;
        jumpHold = 0.45 / FIXED_DT;
        jumps.delete(z);
      }
    }
    if (jumpHold > 0) {
      jumpHold--;
      input.jumpHeld = true;
    }
    for (const z of vaults) {
      if (s.pos.z <= z && s.pos.z > z - 2) {
        input.interactPressed = true;
        vaults.delete(z);
      }
    }
    const sliding = plan.slides.some(([a, b]) => s.pos.z <= a && s.pos.z >= b);
    input.slideHeld = sliding;
    input.slidePressed = sliding && !slideWas;
    slideWas = sliding;

    for (let n = 0; n < stepsPerInput && !sim.finished; n++) {
      sim.step(n === 0 ? input : { ...input, jumpPressed: false, slidePressed: false, interactPressed: false });
    }
    for (const e of sim.events.splice(0) as GameEvent[]) {
      if (e.type !== 'step') {
        report.events.push({ type: e.type, x: +s.pos.x.toFixed(1), y: +s.pos.y.toFixed(2), z: +s.pos.z.toFixed(1), t: +sim.time.toFixed(2) });
      }
      if (e.type === 'respawn') {
        report.falls++;
        report.time = sim.time;
        return report;
      }
    }
    if (s.pos.z < bestZ - 0.05) {
      bestZ = s.pos.z;
      idle = 0;
    } else if (++idle > 6 / FIXED_DT) {
      report.stuckAt = { x: s.pos.x, y: s.pos.y, z: s.pos.z, mode: s.mode };
      break;
    }
  }
  report.finished = sim.finished;
  report.time = sim.time;
  return report;
}
