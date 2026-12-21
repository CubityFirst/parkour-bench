import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Vector3 } from 'three';
import { BODY, JUMP, RUN, SLIDE, WALL_RUN } from '../src/player/tuning.ts';
import { Arena, box, floor } from './arena.ts';

const sprinting = (specs = [floor()]): Arena => new Arena(specs).run(1.6);

describe('running', () => {
  it('builds up speed smoothly to a sprint that is faster than a run', () => {
    const arena = new Arena([floor()]);
    let previous = 0;
    let biggestJump = 0;
    arena.run(1.2, () => {
      biggestJump = Math.max(biggestJump, arena.speed - previous);
      previous = arena.speed;
    });
    assert.ok(arena.speed >= RUN.sprintSpeed, `sprint ${arena.speed}`);
    assert.ok(biggestJump < 0.5, `speed rose by ${biggestJump} in one tick`);

    const runner = new Arena([floor()]);
    runner.input.sprint = false;
    runner.run(1.2);
    assert.ok(Math.abs(runner.speed - RUN.walkSpeed) < 0.05, `run ${runner.speed}`);
  });

  it('gains top speed while the pace is kept, and loses it after stopping', () => {
    const arena = sprinting().run(8);
    assert.ok(arena.speed > RUN.sprintSpeed + 0.5, `momentum gave ${arena.speed}`);
    arena.input.forward = 0;
    arena.run(3);
    assert.equal(arena.speed, 0);
    assert.ok(arena.player.momentum < 0.05);
  });

  it('keeps its speed through a turn', () => {
    const arena = sprinting();
    const before = arena.speed;
    arena.input.yaw = Math.PI / 3;
    arena.run(0.35);
    assert.ok(arena.speed > before * 0.97, `${before} became ${arena.speed}`);
    const { velocity } = arena.player.body;
    assert.ok(Math.abs(Math.atan2(-velocity.x, -velocity.z) - Math.PI / 3) < 0.02);
  });
});

describe('jumping', () => {
  const height = (hold: number): number => {
    const arena = new Arena([floor()]);
    arena.input.forward = 0;
    let highest = 0;
    const watch = (): void => {
      highest = Math.max(highest, arena.at.y);
    };
    arena.press('jump').run(hold, watch).release().run(1, watch);
    return highest;
  };

  it('goes higher the longer the key is held', () => {
    const [tap, middle, full] = [height(0.03), height(0.16), height(0.5)] as const;
    assert.ok(tap < middle && middle < full, `${tap} ${middle} ${full}`);
    assert.ok(tap < full * 0.6);
    assert.ok(Math.abs(full - JUMP.speed ** 2 / (2 * JUMP.gravityRising)) < 0.06);
  });

  it('carries a sprint much further than a jump from standing', () => {
    const distance = (arena: Arena): number => {
      const from = arena.at.z;
      arena.press('jump').run(0.1).until(() => arena.player.body.grounded);
      return from - arena.at.z;
    };
    const standing = distance(new Arena([floor()]));
    const running = distance(sprinting());
    assert.ok(running > 6.5 && running > standing * 1.8, `${standing} and ${running}`);
  });

  it('still works just after running off an edge, but not much later', () => {
    const late = (delay: number): boolean => {
      const arena = new Arena([floor(-20)]);
      arena.until(() => !arena.player.body.grounded).run(delay).press('jump').run(0.05);
      return arena.events.includes('jump');
    };
    assert.equal(late(JUMP.coyoteTime - 0.03), true);
    assert.equal(late(JUMP.coyoteTime + 0.06), false);
  });

  it('remembers a key pressed shortly before landing', () => {
    const early = (lead: number): number => {
      const arena = sprinting();
      const { position, velocity } = arena.player.body;
      const timeToLand = (): number =>
        (velocity.y + Math.sqrt(velocity.y ** 2 + 2 * JUMP.gravityFalling * position.y)) / JUMP.gravityFalling;
      arena.press('jump').run(0.1).until(() => velocity.y < 0 && timeToLand() < lead);
      arena.press('jump').run(0.5);
      return arena.events.filter((event) => event === 'jump').length;
    };
    assert.equal(early(JUMP.bufferTime - 0.03), 2);
    assert.equal(early(JUMP.bufferTime + 0.05), 1);
  });

  it('allows some steering in the air without gaining speed', () => {
    const arena = sprinting().press('jump').run(0.05);
    const before = arena.speed;
    arena.input.strafe = 1;
    arena.run(0.4);
    assert.ok(arena.at.x > 0.4, `moved ${arena.at.x}`);
    assert.ok(arena.speed <= before + 1e-6);
  });

  it('loses speed on a very hard landing only', () => {
    const land = (drop: number): number => {
      const arena = new Arena([floor(-10), box([-50, 50], [-drop - 5, -drop], [-400, -10])]);
      arena.until(() => !arena.player.body.grounded);
      const before = arena.speed;
      arena.until(() => arena.player.body.grounded);
      return arena.speed / before;
    };
    assert.ok(land(2) > 0.98);
    assert.ok(land(14) < 0.8);
  });
});

describe('sliding', () => {
  const low = (clearance: number, length: number): Arena =>
    sprinting([floor(), box([-5, 5], [clearance, 3], [-22 - length, -22])]);

  it('lowers the body, keeps the momentum, then slows down', () => {
    const arena = sprinting();
    const before = arena.speed;
    arena.press('slide').run(0.1);
    assert.equal(arena.player.state, 'slide');
    assert.equal(arena.player.body.height, BODY.crouchHeight);
    assert.ok(arena.speed >= before);
    arena.run(0.9);
    assert.ok(arena.speed < before);
  });

  it('fits under a duct that stops a standing runner', () => {
    const standing = low(1.15, 2).run(3);
    assert.ok(standing.at.z > -22, `stood at ${standing.at.z}`);
    const slider = low(1.15, 2);
    slider.until(() => slider.at.z < -19).press('slide').run(0.5).release().run(1);
    assert.ok(slider.at.z < -26, `slid to ${slider.at.z}`);
    assert.equal(slider.player.body.height, BODY.standHeight);
  });

  it('stays low under a ceiling and crawls out instead of getting stuck', () => {
    const arena = low(1.1, 14);
    arena.until(() => arena.at.z < -20).press('slide').run(0.3).release();
    arena.until(() => arena.at.z < -23).run(1, () => {
      if (arena.at.z < -22.4 && arena.at.z > -35.6) assert.equal(arena.player.body.height, BODY.crouchHeight);
    });
    arena.until(() => arena.at.z < -37, 6).run(0.4);
    assert.equal(arena.player.body.height, BODY.standHeight);
  });

  it('can be jumped out of', () => {
    const arena = sprinting().press('slide').run(0.3).press('jump').run(0.05);
    assert.equal(arena.player.state, 'air');
    assert.ok(arena.player.body.velocity.y > 5);
    assert.ok(arena.speed > RUN.sprintSpeed);
  });

  it('needs some speed to begin with', () => {
    const arena = new Arena([floor()]);
    arena.input.forward = 0;
    arena.press('slide').run(0.1);
    assert.notEqual(arena.player.state, 'slide');
    assert.ok(SLIDE.minEntrySpeed < RUN.walkSpeed);
  });
});

describe('vaulting', () => {
  const obstacle = box([-5, 5], [0, 1.05], [-22.9, -22]);
  const approach = (specs = [floor(), obstacle]): Arena => {
    const arena = sprinting(specs);
    return arena.until(() => arena.at.z < -20.2);
  };

  it('clears a waist-high obstacle and keeps the pace', () => {
    const arena = approach();
    const before = arena.speed;
    arena.press('vault').tick();
    assert.equal(arena.player.state, 'vault');
    arena.until(() => arena.player.state === 'ground');
    assert.ok(arena.at.z < -23.2, `ended at ${arena.at.z}`);
    assert.ok(arena.speed >= before - 0.05);
  });

  it('moves smoothly: no tick jumps ahead or sideways', () => {
    const arena = approach().press('vault');
    const last = arena.at.clone();
    arena.run(0.5, () => {
      assert.ok(arena.at.distanceTo(last) < 0.2, `moved ${arena.at.distanceTo(last)} in one tick`);
      last.copy(arena.at);
    });
  });

  it('does not happen without the key', () => {
    const arena = approach().run(1);
    assert.ok(arena.at.z > -22);
    assert.equal(arena.events.includes('vault'), false);
  });

  it('leaves railings alone, also when a jump would clip them', () => {
    const railing = box([-5, 5], [0, 1.1], [-22.3, -22], { climbable: false });
    const vaulting = approach([floor(-22.3), railing]).press('vault').run(1);
    const jumping = approach([floor(-22.3), railing]).run(0.12).press('jump').run(0.1);
    for (const arena of [vaulting, jumping]) assert.equal(arena.events.includes('vault'), false);
    assert.ok(vaulting.at.z > -22 && vaulting.at.y === 0, `z ${vaulting.at.z} y ${vaulting.at.y}`);
  });

  it('refuses walls, and obstacles with a wall right behind or above them', () => {
    const tooHigh = approach([floor(), box([-5, 5], [0, 2.4], [-22.9, -22])]).press('vault').run(1);
    const covered = approach([floor(), obstacle, box([-5, 5], [1.5, 4], [-23, -22])]).press('vault').run(1);
    for (const arena of [tooHigh, covered]) {
      assert.equal(arena.events.includes('vault'), false);
      assert.ok(arena.at.z > -22);
    }
    // Climbing onto the obstacle is fine here, passing the wall is not.
    const backed = approach([floor(), obstacle, box([-5, 5], [0, 4], [-24, -23])]).press('vault').run(1);
    assert.equal(backed.events.includes('vault'), false);
    assert.ok(backed.at.z > -23);
  });
});

describe('climbing ledges', () => {
  const jumpAt = (height: number): Arena => {
    const arena = sprinting([floor(), box([-5, 5], [-2, height], [-40, -22])]);
    return arena.until(() => arena.at.z < -20).press('jump').run(1.6);
  };

  it('pulls up onto a roof edge that a jump cannot clear', () => {
    const arena = jumpAt(2.7);
    assert.ok(arena.events.includes('mantle'));
    assert.ok(Math.abs(arena.at.y - 2.7) < 0.01 && arena.at.z < -22, `y ${arena.at.y} z ${arena.at.z}`);
  });

  it('leaves edges alone that are out of reach', () => {
    const arena = jumpAt(4.4);
    assert.equal(arena.events.includes('mantle'), false);
    assert.equal(arena.at.y, 0);
  });

  it('does not climb where there is no room on top, or above the head', () => {
    for (const overhang of [0, 1]) {
      const arena = sprinting([
        floor(),
        box([-5, 5], [-2, 2.4], [-40, -22]),
        box([-5, 5], [2.9, 5], [-40, -22 + overhang]),
      ]);
      arena.until(() => arena.at.z < -20).press('jump').run(1.5);
      assert.equal(arena.events.includes('mantle'), false, `ceiling ${overhang} m past the edge`);
    }
  });
});

describe('wall running', () => {
  /** A chasm with a wall beside it, on the right (1) or left (-1). */
  const chasm = (side: 1 | -1, length = 60): Arena => {
    const wall = side > 0 ? box([1.2, 3], [-20, 12], [-22 - length, -16]) : box([-3, -1.2], [-20, 12], [-22 - length, -16]);
    const arena = new Arena([floor(-22), wall]);
    arena.input.yaw = 0;
    arena.until(() => arena.at.z < -17);
    arena.input.yaw = -side * 0.32;
    arena.until(() => arena.at.z < -21).press('jump').run(0.02);
    return arena;
  };
  const onWall = (side: 1 | -1): Arena => {
    const arena = chasm(side);
    return arena.until(() => arena.player.state === 'wallrun', 1);
  };

  for (const side of [1, -1] as const) {
    it(`works with the wall on the ${side > 0 ? 'right' : 'left'}`, () => {
      const arena = onWall(side);
      assert.equal(arena.player.wallSide, side);
      const from = arena.at.clone();
      arena.input.yaw = 0;
      arena.run(0.8);
      assert.equal(arena.player.state, 'wallrun');
      assert.ok(from.z - arena.at.z > 6, 'ran along the wall');
      assert.ok(arena.at.y > from.y - 1, 'gravity is reduced');
    });
  }

  it('ends by itself, and the same wall cannot be used again in the air', () => {
    const arena = onWall(1);
    arena.input.yaw = 0;
    const started = arena.time;
    arena.until(() => arena.player.state !== 'wallrun', 3);
    assert.ok(arena.time - started <= WALL_RUN.maxTime + 0.05);
    arena.input.yaw = -0.4;
    arena.run(1);
    assert.equal(arena.events.filter((event) => event === 'wallRun').length, 1);
  });

  it('leaps away from the wall, further than it could fall', () => {
    const arena = onWall(1).run(0.5);
    arena.press('jump').tick();
    const { velocity } = arena.player.body;
    assert.ok(velocity.x < -3, `away ${velocity.x}`);
    assert.ok(velocity.y > 6, `up ${velocity.y}`);
    assert.ok(velocity.z < -6, `onward ${velocity.z}`);
  });

  it('needs speed, height off the floor and a wall that is marked runnable', () => {
    const grounded = new Arena([floor(), box([0.6, 3], [0, 12], [-60, 5])]);
    grounded.input.yaw = -0.2;
    grounded.run(2);
    assert.equal(grounded.events.includes('wallRun'), false);

    const alongside = (runnable: boolean): boolean => {
      const arena = new Arena([floor(-22), box([1.2, 3], [-20, 12], [-80, -16], { runnable })]);
      arena.input.yaw = -0.05;
      arena.until(() => arena.at.z < -21).press('jump').run(1);
      return arena.events.includes('wallRun');
    };
    assert.equal(alongside(true), true);
    assert.equal(alongside(false), false);
  });
});

describe('respawning', () => {
  const spawn = new Vector3(3, 0, 4);

  it('clears speed, height and state', () => {
    const arena = sprinting().run(3).press('slide').run(0.2);
    assert.equal(arena.player.state, 'slide');
    arena.player.respawn(spawn);
    const { player } = arena;
    assert.equal(player.body.velocity.length(), 0);
    assert.equal(player.state, 'ground');
    assert.equal(player.momentum, 0);
    assert.equal(player.body.height, BODY.standHeight);
    assert.ok(player.body.position.equals(spawn));
  });

  it('forgets keys that were pressed just before', () => {
    // An obstacle right in front of the spawn point, so a vault could start.
    const arena = sprinting([floor(), box([-5, 11], [0, 1], [2.5, 3])]);
    arena.press('jump').run(0.1).press('jump').press('slide').press('vault').tick();
    assert.equal(arena.player.state, 'air');
    arena.player.respawn(spawn);
    arena.release();
    arena.input.forward = 0;
    arena.events.length = 0;
    arena.run(0.5);
    assert.deepEqual(arena.events, []);
    assert.ok(arena.at.distanceTo(spawn) < 1e-6);
  });
});
