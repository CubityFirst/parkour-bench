/** Movement and collision behaviour, each on a small purpose-built arena. */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BODY, FIXED_DT, MOVE } from '../src/game/config.ts';
import { FixedStep } from '../src/game/FixedStep.ts';
import { idleIntent, PlayerController, type Intent, type PlayerEvent } from '../src/player/PlayerController.ts';
import { CollisionWorld, FLAG, type AABB } from '../src/world/CollisionWorld.ts';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): AABB => ({
  minX: x0,
  maxX: x1,
  minY: y0,
  maxY: y1,
  minZ: z0,
  maxZ: z1,
});

/** A long flat floor with whatever extra boxes a test needs. */
function arena(...extra: (AABB | [AABB, number])[]) {
  const world = new CollisionWorld();
  world.addBox(box(-10, 10, -5, 0, -80, 10));
  for (const item of extra) {
    if (Array.isArray(item)) world.addBox(item[0], item[1]);
    else world.addBox(item);
  }
  const player = new PlayerController(world);
  player.respawn(0, 0, 0);
  return { world, player };
}

type Script = (t: number, player: PlayerController) => Partial<Intent>;

function simulate(player: PlayerController, seconds: number, script: Script): PlayerEvent[] {
  const events: PlayerEvent[] = [];
  const steps = Math.round(seconds / FIXED_DT);
  for (let i = 0; i < steps; i++) {
    player.step({ ...idleIntent(0), ...script(i * FIXED_DT, player) }, FIXED_DT);
    events.push(...player.events.splice(0));
  }
  return events;
}

const run: Script = () => ({ forward: 1, sprint: true });
/** True on exactly one step: the first at or after `at`. */
const once = (t: number, at: number) => t >= at && t < at + FIXED_DT;

describe('running and jumping', () => {
  it('accelerates to sprint speed and stops crisply', () => {
    const { player } = arena();
    simulate(player, 1.5, run);
    assert.ok(Math.abs(player.speed - MOVE.sprintSpeed) < 0.01);
    simulate(player, 0.4, () => ({}));
    assert.equal(player.speed, 0);
  });

  it('jumps higher when the button is held', () => {
    const peak = (hold: number) => {
      const { player } = arena();
      let top = 0;
      simulate(player, 1, (t, p) => {
        top = Math.max(top, p.body.y);
        return { jump: t < hold, jumpPressed: once(t, 0) };
      });
      return top;
    };
    assert.ok(peak(0.5) > 1.15, `held jump reached ${peak(0.5).toFixed(2)}`);
    assert.ok(peak(0.05) < peak(0.5) - 0.4, `tapped jump reached ${peak(0.05).toFixed(2)}`);
  });

  it('forgives a jump pressed just after the edge (coyote time)', () => {
    const attempt = (late: number) => {
      const world = new CollisionWorld();
      world.addBox(box(-10, 10, -5, 0, -10, 10));
      const player = new PlayerController(world);
      player.respawn(0, 0, 0);
      let leftAt = Infinity;
      return simulate(player, 2, (t, p) => {
        if (!p.body.grounded && leftAt === Infinity) leftAt = t;
        return { forward: 1, sprint: true, jumpPressed: once(t, leftAt + late), jump: t >= leftAt };
      }).some((e) => e.type === 'jump');
    };
    assert.equal(attempt(0.06), true);
    assert.equal(attempt(0.3), false);
  });

  it('remembers a jump pressed just before landing (jump buffer)', () => {
    const { player } = arena();
    let pressed = false;
    const events = simulate(player, 2, (t, p) => {
      const nearGround = t > 0.3 && !pressed && p.body.vy < 0 && p.body.y < 0.7;
      pressed ||= nearGround;
      return { jumpPressed: once(t, 0) || nearGround, jump: true };
    });
    assert.equal(events.filter((e) => e.type === 'jump').length, 2);
  });

  it('keeps momentum through a jump', () => {
    const { player } = arena();
    simulate(player, 1.5, run);
    simulate(player, 0.3, (t) => ({ forward: 1, sprint: true, jump: true, jumpPressed: once(t, 0) }));
    assert.ok(player.speed >= MOVE.sprintSpeed);
    assert.equal(player.mode, 'air');
  });
});

describe('sliding', () => {
  const ceiling = () => arena([box(-10, 10, 1.15, 3, -26, -16), FLAG.noMantle | FLAG.noVault]);

  it('passes under a low obstacle that blocks a standing runner', () => {
    const upright = ceiling();
    simulate(upright.player, 3, run);
    assert.ok(upright.player.body.z > -16, 'walked through the obstacle');

    const sliding = ceiling();
    simulate(sliding.player, 4, (t, p) => ({
      forward: 1,
      sprint: true,
      slide: p.body.z < -13 && p.body.z > -27,
      slidePressed: once(t, 1.4),
    }));
    assert.ok(sliding.player.body.z < -27, `stuck at z=${sliding.player.body.z.toFixed(2)}`);
    assert.equal(sliding.player.body.height, BODY.standHeight);
  });

  it('stays low while there is no headroom, and can still crawl out', () => {
    const { player } = arena([box(-10, 10, 1.15, 3, -46, -16), FLAG.noMantle | FLAG.noVault]);
    simulate(player, 2.4, (t, p) => ({ forward: p.body.z > -19 ? 1 : 0, sprint: true, slidePressed: once(t, 1.4), slide: t > 1.4 && t < 1.8 }));
    simulate(player, 3, () => ({}));
    assert.ok(player.body.z < -16 && player.body.z > -46, 'should have stopped under the obstacle');
    assert.equal(player.body.height, BODY.lowHeight);
    simulate(player, 12, () => ({ forward: 1 }));
    assert.ok(player.body.z < -46.3);
    assert.equal(player.body.height, BODY.standHeight);
  });

  it('adds speed on entry without stacking on repeat presses', () => {
    const { player } = arena();
    simulate(player, 1.5, run);
    let top = 0;
    simulate(player, 2, (t, p) => {
      top = Math.max(top, p.speed);
      const beat = Math.floor(t / 0.25) % 2 === 0;
      return { forward: 1, sprint: true, slide: beat, slidePressed: beat && t % 0.5 < FIXED_DT };
    });
    assert.ok(top > MOVE.sprintSpeed + 1 && top <= 11.81, `peak slide speed ${top.toFixed(2)}`);
  });
});

describe('vaulting and ledges', () => {
  it('vaults a waist-high rail and keeps moving forward', () => {
    const { player } = arena(box(-10, 10, 0, 0.95, -12.4, -12));
    const events = simulate(player, 2.2, (t, p) => ({
      forward: 1,
      sprint: true,
      actionPressed: p.body.z < -10.3 && p.body.z > -10.4 && t > 0,
    }));
    assert.ok(events.some((e) => e.type === 'vault'));
    assert.ok(player.body.z < -16);
    assert.ok(player.speed > 8);
  });

  it('never vaults through a tall wall', () => {
    const { player } = arena(box(-10, 10, 0, 4, -12.4, -12));
    const events = simulate(player, 3, () => ({ forward: 1, sprint: true, actionPressed: true }));
    assert.equal(events.some((e) => e.type === 'vault' || e.type === 'mantle'), false);
    assert.ok(player.body.z > -12);
  });

  it('mantles a ledge that a jump falls just short of, and not a higher one', () => {
    const attempt = (height: number) => {
      const { player } = arena(box(-10, 10, 0, height, -30, -12));
      simulate(player, 3, (t, p) => ({
        forward: 1,
        sprint: true,
        jump: true,
        jumpPressed: p.body.z < -10.4 && p.body.z > -10.5 && t > 0,
      }));
      return player.body.y;
    };
    assert.equal(attempt(2.4), 2.4);
    assert.equal(attempt(3.9), 0);
  });

  it('slides along a wall at full speed when pushing into it', () => {
    const { player } = arena(box(1, 3, 0, 4, -60, 10));
    simulate(player, 2, () => ({ forward: 1, strafe: 1, sprint: true }));
    assert.ok(player.speed > MOVE.sprintSpeed - 0.2, `slowed to ${player.speed.toFixed(2)}`);
    assert.ok(player.body.x <= 1 - BODY.radius + 1e-3);
  });

  it('steps up small ledges without a jump', () => {
    const { player } = arena(box(-10, 10, 0, 0.4, -30, -6));
    simulate(player, 1.5, run);
    assert.equal(player.body.y, 0.4);
  });
});

describe('wall running', () => {
  /** A chasm from z=-20 to z=-34 with a wall along its right side. */
  const chasm = () => {
    const world = new CollisionWorld();
    world.addBox(box(-6, 2, -5, 0, -20, 10));
    world.addBox(box(-6, 2, -5, 0, -60, -34));
    world.addBox(box(2, 4, -20, 10, -38, -12));
    const player = new PlayerController(world);
    player.respawn(1.2, 0, 0);
    return player;
  };
  const leap: Script = (t, p) => ({
    forward: 1,
    sprint: true,
    jump: true,
    jumpPressed: p.body.z < -19.4 && p.body.z > -20.5 && p.body.grounded && t > 0.5,
  });

  it('carries the runner across a gap too wide to jump', () => {
    const player = chasm();
    const events = simulate(player, 4, leap);
    assert.ok(events.some((e) => e.type === 'wallrunStart' && e.side === 1));
    assert.ok(player.body.z < -34 && player.body.y === 0, `ended at ${player.body.y.toFixed(1)}, ${player.body.z.toFixed(1)}`);
  });

  it('jumps off the wall and cannot climb it by re-attaching', () => {
    const player = chasm();
    let starts = 0;
    let highest = 0;
    let jumped = false;
    simulate(player, 3, (t, p) => {
      highest = Math.max(highest, p.body.y);
      starts += p.events.filter((e) => e.type === 'wallrunStart').length;
      const kick = p.mode === 'wallrun' && p.modeTime > 0.25 && !jumped;
      jumped ||= kick;
      // Keep steering back into the same wall and mashing jump.
      return { ...leap(t, p), strafe: p.body.z < -13 ? 1 : 0, jumpPressed: leap(t, p).jumpPressed || kick || (jumped && t % 0.2 < FIXED_DT) };
    });
    assert.ok(jumped);
    assert.ok(highest < 4, `climbed to ${highest.toFixed(1)}`);
    assert.ok(starts <= 1);
  });
});

describe('collision and timing', () => {
  it('does not tunnel through a thin wall at extreme speed', () => {
    const { player } = arena(box(-10, 10, 0, 6, -10.05, -10));
    player.body.vz = -400;
    simulate(player, 0.5, () => ({ forward: 1 }));
    assert.ok(player.body.z >= -10 + BODY.radius - 1e-3, `ended at ${player.body.z}`);
  });

  it('gives the same motion at any display refresh rate', () => {
    const endAt = (fps: number) => {
      const { player } = arena(box(-10, 10, 0, 0.95, -12.4, -12));
      const clock = new FixedStep();
      let steps = 0;
      while (steps < 360) {
        clock.advance(1 / fps, () => {
          if (steps >= 360) return;
          const t = steps * FIXED_DT;
          player.step(
            { ...idleIntent(0), forward: 1, sprint: true, jump: t > 0.5, jumpPressed: once(t, 0.5), actionPressed: once(t, 1.1) },
            FIXED_DT,
          );
          steps++;
        });
      }
      return [player.body.x, player.body.y, player.body.z];
    };
    const reference = endAt(60);
    for (const fps of [30, 75, 144, 240]) assert.deepEqual(endAt(fps), reference);
  });

  it('respawn clears velocity and movement state', () => {
    const { player } = arena();
    simulate(player, 1.5, run);
    simulate(player, 0.3, (t) => ({ forward: 1, slide: true, slidePressed: once(t, 0) }));
    assert.equal(player.mode, 'slide');
    player.respawn(1, 0, 2);
    assert.deepEqual(
      [player.mode, player.speed, player.body.vy, player.body.height, player.body.x, player.body.z],
      ['ground', 0, 0, BODY.standHeight, 1, 2],
    );
  });
});
