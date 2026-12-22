import { describe, expect, it } from 'vitest';
import { idleInput } from '../src/player/types';
import { Checkpoints } from '../src/world/Checkpoints';
import { createRun, DT, ROUTE, runRoute } from './bot';

/** Gap take-offs: [name, feet position, heading yaw]. Each starts a few metres before the edge. */
const GAPS: [string, number, number, number, number][] = [
  ['first gap', 0, 60, -46, 0],
  ['second gap', 0, 60, -72, 0],
  ['third gap', 0, 59.2, -94, 0],
  ['onto the vent field', 4, 60.6, -141, -Math.PI / 2],
  ['onto the wall roof', 74, 60, -140, -Math.PI / 2],
  ['combination gap', 95, 59.5, -193, 0],
  ['after the cable', 207, 49.6, -256, -Math.PI / 2],
  ['onto the plant deck', 234, 48.8, -256, -Math.PI / 2],
  ['off the plant deck', 265, 50.8, -256, -Math.PI / 2],
  ['final gap', 354, 48.8, -256, -Math.PI / 2],
];

describe('the course', () => {
  it('can be finished from the start', () => {
    const run = runRoute();
    expect(run.failedAt, run.trace.join('\n')).toBeNull();
    const types = new Set(run.events.map((e) => e.type));
    for (const move of ['vault', 'slideStart', 'wallrunStart', 'walljump', 'mantle', 'pad', 'zipStart', 'zipEnd']) {
      expect(types, `route should use ${move}`).toContain(move);
    }
  });

  it.each(GAPS)('needs a jump at the %s', (_name, x, y, z, yaw) => {
    const { level, player } = createRun();
    player.reset({ x, y, z }, yaw);
    let fell = false;
    for (let t = 0; t < 4 && !fell; t += DT) {
      player.step({ ...idleInput(), moveZ: 1, sprint: true }, DT);
      fell = player.state.pos.y < level.killHeight(player.state.pos.x, player.state.pos.z);
    }
    expect(fell).toBe(true);
  });

  /** Runs forward from a spot, choosing extra input each step; reports whether the run survived. */
  const attempt = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    extra: (s: ReturnType<typeof createRun>['player']['state'], step: number) => Partial<ReturnType<typeof idleInput>>,
    seconds = 4,
    sprint = true,
  ) => {
    const { level, player } = createRun();
    player.reset({ x, y, z }, yaw);
    for (let i = 0; i < seconds / DT; i++) {
      player.step({ ...idleInput(), moveZ: 1, sprint, ...extra(player.state, i) }, DT);
      if (player.state.pos.y < level.killHeight(player.state.pos.x, player.state.pos.z)) return false;
    }
    return true;
  };

  it.each(GAPS)('cannot cross the %s with E alone', (_name, x, y, z, yaw) => {
    expect(attempt(x, y, z, yaw, (_s, i) => ({ interactPressed: i % 12 === 0 }))).toBe(false);
  });

  it('cannot slide off the plant deck onto the last roof', () => {
    for (let from = 270; from < 272.4; from += 0.05) {
      let slid = false;
      const survived = attempt(263, 50.8, -256, -Math.PI / 2, (s) => {
        if (s.pos.x < from) return {};
        const slidePressed = !slid;
        slid = true;
        return { slideHeld: true, slidePressed };
      });
      expect(survived, `slide from x=${from.toFixed(2)}`).toBe(false);
    }
  });

  it.each([true, false])('reaches the far roof wherever Space is pressed beside the first wall (sprint %s)', (sprint) => {
    for (let at = -139; at >= -158; at -= 0.25) {
      let jumped = false;
      const survived = attempt(
        98.4,
        60,
        -137,
        0,
        (s) => {
          const jumpPressed = !jumped && s.pos.z <= at;
          jumped ||= jumpPressed;
          return { jumpPressed, jumpHeld: jumped };
        },
        5,
        sprint,
      );
      expect(survived, `Space at z=${at}`).toBe(true);
    }
  });

  it('finishes only by passing through the gate', () => {
    const { level } = createRun();
    const checkpoints = new Checkpoints(level);
    const at = (x: number, z: number) => ({ x, y: 47.4, z });
    expect(checkpoints.reachedFinish(at(388.9, -256), at(389.1, -256))).toBe(true);
    expect(checkpoints.reachedFinish(at(388.9, -265), at(389.1, -265))).toBe(false);
    expect(checkpoints.reachedFinish(at(392, -251.4), at(392, -251.6))).toBe(false);
    expect(checkpoints.reachedFinish(at(389.1, -256), at(388.9, -256))).toBe(false);
  });

  it.each(ROUTE.map((_, i) => i))('can be finished from checkpoint %i', (section) => {
    const run = runRoute(section);
    expect(run.failedAt, run.trace.join('\n')).toBeNull();
  });

  it.each([1 / 60, 1 / 120, 1 / 240])('behaves the same with a %f s step', (dt) => {
    const run = runRoute(0, ROUTE.length - 1, dt);
    expect(run.failedAt, run.trace.join('\n')).toBeNull();
  });
});
