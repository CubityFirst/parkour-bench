/** Reliability checks for movement and collision on small purpose-built worlds. */
import { describe, expect, it } from 'vitest';
import { PlayerController } from '../src/player/PlayerController';
import { boxesOverlap, CollisionWorld } from '../src/world/CollisionWorld';
import { bodyBox } from '../src/player/PlayerPhysics';
import { TUNING } from '../src/player/tuning';
import { idleInput, type PlayerInput } from '../src/player/types';
import type { Solid, SolidStyle } from '../src/world/types';

const DT = 1 / 120;
let nextId = 1;
const solid = (
  x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
  style: SolidStyle = 'deck', runnable = false,
): Solid => ({ id: nextId++, style, runnable, minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 });

const floor = () => solid(-20, 20, -2, 0, -200, 20);

function setup(solids: Solid[], x = 0, y = 0, z = 0, yaw = 0) {
  const world = new CollisionWorld(solids);
  const player = new PlayerController(world);
  player.reset({ x, y, z }, yaw);
  const run = (seconds: number, held: Partial<PlayerInput> = {}) => {
    const steps = Math.round(seconds / DT);
    for (let i = 0; i < steps; i++) {
      const input = { ...idleInput(), ...held };
      if (i > 0) input.jumpPressed = input.slidePressed = input.interactPressed = false;
      player.step(input, DT);
      // The invariant that matters most: the body never ends up inside geometry.
      if (player.state.mode !== 'vault' && player.state.mode !== 'mantle' && player.state.mode !== 'zipline') {
        const box = bodyBox(player.state.pos, player.state.height);
        const inside = solids.find((s) => boxesOverlap(box, s));
        if (inside) throw new Error(`body inside solid ${inside.id} at ${JSON.stringify(player.state.pos)}`);
      }
    }
  };
  return { player, world, run, state: player.state };
}

const forward = { moveZ: 1, sprint: true };
const speedOf = (v: { x: number; z: number }) => Math.hypot(v.x, v.z);

describe('collision', () => {
  it('stands on the floor without sinking', () => {
    const { run, player } = setup([floor()]);
    run(2);
    expect(player.state.mode).toBe('ground');
    expect(player.state.pos.y).toBeCloseTo(0, 3);
  });

  it('does not tunnel through a thin wall at extreme speed', () => {
    const { run, player } = setup([floor(), solid(-20, 20, 0, 10, -10.05, -10)]);
    player.state.vel.z = -400;
    run(0.5, forward);
    expect(player.state.pos.z).toBeGreaterThan(-10 + TUNING.radius - 0.01);
  });

  it('does not fall through a thin floor at terminal velocity', () => {
    const { run, player } = setup([solid(-5, 5, -0.05, 0, -5, 5)], 0, 30, 0);
    player.state.mode = 'air';
    player.state.vel.y = -500;
    run(1);
    expect(player.state.pos.y).toBeCloseTo(0, 3);
  });

  it('cannot walk through a tall wall, even holding jump and interact', () => {
    const { run, player } = setup([floor(), solid(-20, 20, 0, 12, -12, -10)]);
    for (let i = 0; i < 8; i++) run(0.5, { ...forward, jumpPressed: true, jumpHeld: true, interactPressed: true });
    expect(player.state.pos.z).toBeGreaterThan(-10);
    expect(player.state.pos.y).toBeLessThan(2);
  });

  it('slides along a wall when running into it at an angle', () => {
    const { run, player } = setup([floor(), solid(2, 3, 0, 10, -200, 20)], 0, 0, 0, -0.5);
    run(2, forward);
    expect(player.state.pos.x).toBeLessThanOrEqual(2 - TUNING.radius + 0.001);
    expect(player.state.pos.z).toBeLessThan(-8);
  });

  it('steps over a kerb without jumping', () => {
    const { run, player } = setup([floor(), solid(-20, 20, 0, 0.35, -20, -5)]);
    run(1.2, forward);
    expect(player.state.pos.z).toBeLessThan(-6);
    expect(player.state.pos.y).toBeCloseTo(0.35, 2);
  });
});

describe('running and jumping', () => {
  it('accelerates to sprint speed and keeps it', () => {
    const { run, player } = setup([floor()]);
    run(0.2, forward);
    expect(speedOf(player.state.vel)).toBeGreaterThan(TUNING.runSpeed - 0.5);
    run(2, forward);
    expect(speedOf(player.state.vel)).toBeCloseTo(TUNING.sprintSpeed, 1);
  });

  const apex = (holdFor: number) => {
    const { run, player } = setup([floor()]);
    let best = 0;
    for (let t = 0; t < 1; t += DT) {
      run(DT, { jumpPressed: t === 0, jumpHeld: t < holdFor });
      best = Math.max(best, player.state.pos.y);
    }
    return best;
  };

  it('jumps higher the longer the button is held', () => {
    expect(apex(1)).toBeGreaterThan(apex(0.05) + 0.4);
    expect(apex(0.05)).toBeGreaterThan(0.4);
  });

  it('allows a jump shortly after running off an edge (coyote time)', () => {
    const { run, player } = setup([solid(-5, 5, -2, 0, -5, 5)], 0, 0, 0);
    while (player.state.mode === 'ground') run(DT, forward);
    run(TUNING.coyoteTime * 0.6, forward);
    run(DT, { ...forward, jumpPressed: true, jumpHeld: true });
    expect(player.state.vel.y).toBeGreaterThan(6);
  });

  it('remembers a jump pressed just before landing (jump buffer)', () => {
    const { run, player } = setup([floor()], 0, 0.5, 0);
    player.state.mode = 'air';
    player.state.vel.y = -5;
    run(DT, { jumpPressed: true, jumpHeld: true });
    run(0.12, { jumpHeld: true });
    expect(player.state.vel.y).toBeGreaterThan(4);
  });

  it('covers the same distance at any step rate', () => {
    const distance = (dt: number) => {
      const player = new PlayerController(new CollisionWorld([floor()]));
      player.reset({ x: 0, y: 0, z: 0 }, 0);
      for (let i = 0; i < Math.round(2 / dt); i++) {
        const input = { ...idleInput(), ...forward, jumpHeld: true, jumpPressed: i === Math.round(1 / dt) };
        player.step(input, dt);
      }
      return -player.state.pos.z;
    };
    expect(distance(1 / 60)).toBeCloseTo(distance(1 / 240), 0);
  });
});

describe('sliding', () => {
  const duct = () => solid(-20, 20, 1.15, 4, -30, -12, 'redDuct');

  it('passes under a low duct and stands up afterwards', () => {
    const { run, player } = setup([floor(), duct()]);
    run(1.1, forward);
    run(0.3, { ...forward, slideHeld: true });
    expect(player.state.mode).toBe('slide');
    expect(player.state.height).toBe(TUNING.crouchHeight);
    run(4, { slideHeld: true, moveZ: 1 });
    run(2, forward);
    expect(player.state.pos.z).toBeLessThan(-32);
    expect(player.state.height).toBe(TUNING.standHeight);
    expect(player.state.mode).toBe('ground');
  });

  it('never gets stuck under a duct when input stops', () => {
    const { run, player } = setup([floor(), duct()], 0, 0, -6);
    player.state.vel.z = -TUNING.sprintSpeed;
    run(0.8, { slideHeld: true });
    run(8);
    expect(player.state.pos.z).toBeLessThan(-30);
    expect(player.state.height).toBe(TUNING.standHeight);
  });

  it('cannot stand or jump inside a duct', () => {
    const { run, player } = setup([floor(), duct()], 0, 0, -6);
    player.state.vel.z = -TUNING.sprintSpeed;
    run(0.9, { slideHeld: true });
    expect(player.state.pos.z).toBeLessThan(-12);
    run(0.2, { jumpPressed: true, jumpHeld: true });
    expect(player.state.height).toBe(TUNING.crouchHeight);
    expect(player.state.pos.y).toBeCloseTo(0, 3);
  });

  it('keeps momentum going in and loses it gradually', () => {
    const { run, player } = setup([floor()]);
    run(2, forward);
    run(DT * 2, { ...forward, slideHeld: true });
    const entry = speedOf(player.state.vel);
    expect(entry).toBeGreaterThan(TUNING.sprintSpeed);
    run(1, { ...forward, slideHeld: true });
    expect(speedOf(player.state.vel)).toBeLessThan(entry - 2);
    expect(speedOf(player.state.vel)).toBeGreaterThan(5);
  });
});

describe('wall running', () => {
  const wall = () => solid(1, 3, -30, 20, -200, 20, 'wallTower', true);
  const approach = (side: 1 | -1) => {
    const panel = side > 0 ? wall() : solid(-3, -1, -30, 20, -200, 20, 'wallTower', true);
    const kit = setup([solid(-20, 20, -2, 0, -12, 20), panel], side * 0.4, 0, 0);
    kit.run(1.15, forward);
    kit.run(DT, { ...forward, jumpPressed: true, jumpHeld: true });
    kit.run(0.35, { ...forward, jumpHeld: true });
    return kit;
  };

  it.each([1, -1] as const)('runs a wall on side %i', (side) => {
    const { player } = approach(side);
    expect(player.state.mode).toBe('wallrun');
    expect(player.state.wallSide).toBe(side);
  });

  it('ends by itself and cannot re-grab the same wall', () => {
    const { run, player } = approach(1);
    run(TUNING.wallMaxTime + 0.1, forward);
    expect(player.state.mode).toBe('air');
    const height = player.state.pos.y;
    run(0.5, forward);
    expect(player.state.mode).toBe('air');
    expect(player.state.pos.y).toBeLessThan(height);
  });

  it('jumps away from the wall', () => {
    const { run, player } = approach(1);
    run(DT, { ...forward, jumpPressed: true, jumpHeld: true });
    expect(player.state.mode).toBe('air');
    expect(player.state.vel.x).toBeLessThan(-3);
    expect(player.state.vel.y).toBeGreaterThan(5);
  });

  it('ignores ordinary walls', () => {
    const { run, player } = setup([solid(-20, 20, -2, 0, -12, 20), solid(1, 3, -30, 20, -200, 20)], 0.4, 0, 0);
    run(1.15, forward);
    run(DT, { ...forward, jumpPressed: true, jumpHeld: true });
    run(0.35, { ...forward, jumpHeld: true });
    expect(player.state.mode).toBe('air');
  });
});

describe('vaulting and climbing', () => {
  it('vaults a low barrier and keeps moving', () => {
    const { run, player } = setup([floor(), solid(-20, 20, 0, 1, -10.6, -10, 'redBlock')]);
    run(0.95, forward);
    run(0.1, { ...forward, interactPressed: true });
    run(0.6, forward);
    expect(player.state.pos.z).toBeLessThan(-11);
    expect(speedOf(player.state.vel)).toBeGreaterThan(6);
  });

  it('refuses to vault a tall wall or into a blocked space', () => {
    const tall = setup([floor(), solid(-20, 20, 0, 3, -2, -1.4)]);
    tall.run(0.1, { interactPressed: true });
    expect(tall.state.mode).toBe('ground');

    // A low block with a wall directly above its far side: no room to pass.
    const capped = setup([floor(), solid(-20, 20, 0, 1, -2, -1.4), solid(-20, 20, 1.3, 6, -2.4, -2)]);
    capped.run(0.1, { interactPressed: true });
    expect(capped.state.mode).toBe('ground');
  });

  it('mantles a ledge it cannot jump onto', () => {
    const { run, player } = setup([floor(), solid(-20, 20, 0, 2.1, -30, -8, 'redLedge')]);
    run(0.7, forward);
    run(DT, { ...forward, jumpPressed: true, jumpHeld: true });
    run(1.2, { ...forward, jumpHeld: true });
    expect(player.state.pos.y).toBeCloseTo(2.1, 1);
    expect(player.state.pos.z).toBeLessThan(-8);
  });

  it('reset clears velocity and any move in progress', () => {
    const { run, player } = setup([floor(), solid(-20, 20, 0, 1, -10.6, -10, 'redBlock')]);
    run(0.95, forward);
    run(0.1, { ...forward, interactPressed: true });
    expect(player.state.mode).toBe('vault');
    player.reset({ x: 0, y: 0, z: 0 }, 0);
    expect(player.state.mode).toBe('ground');
    expect(speedOf(player.state.vel)).toBe(0);
    expect(player.state.height).toBe(TUNING.standHeight);
  });
});

describe('random input fuzzing', () => {
  it('never ends up inside geometry on the real course', async () => {
    const { createLevel } = await import('../src/world/Level');
    const level = createLevel();
    let seed = 12345;
    const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    for (const spawn of [level.start, ...level.checkpoints.map((c) => ({ pos: c.spawn, yaw: c.yaw }))]) {
      const kit = setup(level.solids, spawn.pos.x, spawn.pos.y, spawn.pos.z, spawn.yaw);
      for (let i = 0; i < 240; i++) {
        if (random() < 0.3) kit.state.yaw += (random() - 0.5) * 2.5;
        kit.run(0.2, {
          moveZ: random() < 0.85 ? 1 : -1,
          moveX: random() < 0.2 ? (random() < 0.5 ? 1 : -1) : 0,
          sprint: random() < 0.7,
          jumpPressed: random() < 0.3,
          jumpHeld: random() < 0.5,
          slideHeld: random() < 0.15,
          slidePressed: random() < 0.1,
          interactPressed: random() < 0.2,
        });
        if (kit.state.pos.y < level.killHeight(kit.state.pos.x, kit.state.pos.z)) {
          kit.player.reset(spawn.pos, spawn.yaw);
        }
      }
    }
  }, 60000);
});
