import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import type { SolidSpec } from '../src/world/CollisionWorld.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { PlayerInput } from '../src/player/PlayerController.ts';
import { TUNING } from '../src/player/tuning.ts';
import { buildLevel } from '../src/world/Level.ts';

const DT = TUNING.fixedStep;
const FLOOR: SolidSpec = { x: 0, z: 0, sx: 200, sz: 200, bottom: -10, top: 0 };

function scene(...solids: SolidSpec[]): PlayerController {
  const world = new CollisionWorld();
  for (const s of solids) world.add(s);
  const player = new PlayerController(world);
  player.respawn(0, 0, 0);
  return player;
}

function press(over: Partial<PlayerInput> = {}): PlayerInput {
  return {
    forward: 0, strafe: 0, yaw: 0, sprint: false, jumpHeld: false, slideHeld: false,
    jumpPressed: false, slidePressed: false, vaultPressed: false, ...over,
  };
}

function run(player: PlayerController, seconds: number, over: Partial<PlayerInput> = {}): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) player.step(DT, press(over));
}

/** One step with a key going down, then the rest of the time holding it. */
function tap(player: PlayerController, edge: 'jump' | 'slide' | 'vault', over: Partial<PlayerInput> = {}): void {
  player.step(DT, press({
    ...over,
    jumpPressed: edge === 'jump', jumpHeld: edge === 'jump',
    slidePressed: edge === 'slide', slideHeld: edge === 'slide',
    vaultPressed: edge === 'vault',
  }));
}

test('sprinting is faster than running, and stopping is quick', () => {
  const player = scene(FLOOR);
  run(player, 2, { forward: 1 });
  assert.ok(Math.abs(player.speed - TUNING.ground.runSpeed) < 0.1);
  run(player, 1.2, { forward: 1, sprint: true });
  assert.ok(player.speed >= TUNING.ground.sprintSpeed);
  run(player, 0.35);
  assert.ok(player.speed < 0.1);
});

test('holding jump goes higher than tapping it', () => {
  const height = (held: boolean): number => {
    const player = scene(FLOOR);
    run(player, 0.1);
    tap(player, 'jump');
    let top = 0;
    for (let i = 0; i < 120; i++) {
      player.step(DT, press({ jumpHeld: held }));
      top = Math.max(top, player.body.pos.y);
    }
    return top;
  };
  assert.ok(height(true) > 1.45);
  assert.ok(height(false) < height(true) * 0.65);
});

test('jumps still work just after leaving an edge and just before landing', () => {
  const edge: SolidSpec = { x: 0, z: 0, sx: 10, sz: 20, bottom: -5, top: 0 };
  const late = scene(edge, { ...FLOOR, top: -8, bottom: -9 });
  while (late.body.grounded || late.state !== 'air' || late.body.pos.z > -5) late.step(DT, press({ forward: 1, sprint: true }));
  run(late, 0.08, { forward: 1, sprint: true });
  tap(late, 'jump', { forward: 1 });
  assert.ok(late.body.vel.y > 5, 'coyote jump');

  const early = scene(FLOOR);
  early.respawn(0, 1.2, 0);
  while (early.body.pos.y > 0.35) early.step(DT, press());
  tap(early, 'jump');
  let jumped = false;
  for (let i = 0; i < 30; i++) {
    early.step(DT, press({ jumpHeld: true }));
    jumped ||= early.body.vel.y > 5;
  }
  assert.ok(jumped, 'buffered jump');
});

test('sliding fits under a low duct; standing does not', () => {
  const duct: SolidSpec = { x: 0, z: -14, sx: 20, sz: 1.5, bottom: 1.08, top: 3.6 };
  const upright = scene(FLOOR, duct);
  run(upright, 3, { forward: 1, sprint: true });
  assert.ok(upright.body.pos.z > -13.3, 'blocked when upright');

  const player = scene(FLOOR, duct);
  while (player.body.pos.z > -11) player.step(DT, press({ forward: 1, sprint: true }));
  const before = player.speed;
  tap(player, 'slide', { forward: 1, sprint: true });
  assert.equal(player.state, 'slide');
  assert.ok(player.speed > before, 'a slide starts with a push');
  run(player, 0.5, { forward: 1, sprint: true, slideHeld: true });
  run(player, 0.8, { forward: 1, sprint: true });
  assert.ok(player.body.pos.z < -15);
  assert.equal(player.body.height, TUNING.body.standHeight, 'stands up again');
});

test('stopping under a duct never traps the runner', () => {
  const player = scene(FLOOR, { x: 0, z: -14, sx: 20, sz: 8, bottom: 1.08, top: 3.6 });
  while (player.body.pos.z > -5.5) player.step(DT, press({ forward: 1, sprint: true }));
  tap(player, 'slide', { forward: 1 });
  run(player, 2.5, { slideHeld: true });
  assert.ok(player.body.pos.z < -10 && player.body.pos.z > -18.4, 'came to rest underneath');
  run(player, 0.5);
  assert.equal(player.body.height, TUNING.body.crouchHeight, 'stays down');
  tap(player, 'jump');
  assert.ok(player.body.pos.y < 0.05, 'cannot jump into the duct');
  run(player, 6, { forward: 1 });
  assert.ok(player.body.pos.z < -18.5, 'crawls out');
  assert.equal(player.body.height, TUNING.body.standHeight);
});

test('vaulting clears low obstacles, keeps speed, and refuses walls', () => {
  const low = scene(FLOOR, { x: 0, z: -12, sx: 10, sz: 0.6, bottom: 0, top: 1.1 });
  while (low.body.pos.z > -9.4) low.step(DT, press({ forward: 1, sprint: true }));
  const before = low.speed;
  tap(low, 'vault', { forward: 1, sprint: true });
  assert.equal(low.state, 'vault');
  run(low, 0.7, { forward: 1, sprint: true });
  assert.ok(low.body.pos.z < -12.5);
  assert.ok(low.speed > before * 0.95);

  const wall = scene(FLOOR, { x: 0, z: -12, sx: 10, sz: 0.6, bottom: 0, top: 3 });
  while (wall.body.pos.z > -10.5) wall.step(DT, press({ forward: 1, sprint: true }));
  tap(wall, 'vault', { forward: 1, sprint: true });
  run(wall, 0.6, { forward: 1, sprint: true });
  assert.ok(wall.body.pos.z > -11.4, 'did not pass the wall');

  // A thin wall directly behind the obstacle must not be crossed either.
  const backed = scene(
    FLOOR,
    { x: 0, z: -12, sx: 10, sz: 0.5, bottom: 0, top: 1 },
    { x: 0, z: -12.5, sx: 10, sz: 0.2, bottom: 0, top: 4 },
  );
  while (backed.body.pos.z > -10.4) backed.step(DT, press({ forward: 1, sprint: true }));
  tap(backed, 'vault', { forward: 1, sprint: true });
  run(backed, 1, { forward: 1, sprint: true });
  assert.ok(backed.body.pos.z > -12.4);
});

test('a ledge above jump height is caught and climbed', () => {
  const player = scene(FLOOR, { x: 0, z: -20, sx: 10, sz: 16, bottom: 0, top: 3 });
  while (player.body.pos.z > -10.6) player.step(DT, press({ forward: 1 }));
  tap(player, 'jump', { forward: 1 });
  let mantled = false;
  for (let i = 0; i < 150; i++) {
    player.step(DT, press({ forward: 1, jumpHeld: true }));
    mantled ||= player.state === 'mantle';
  }
  assert.ok(mantled);
  assert.ok(Math.abs(player.body.pos.y - 3) < 0.01);
});

for (const side of [1, -1] as const) {
  test(`wall running works on the ${side === 1 ? 'right' : 'left'}, ends on its own, and cannot be repeated`, () => {
    const wall: SolidSpec = { x: side * 1.2, z: -45, sx: 0.4, sz: 80, bottom: -30, top: 20 };
    const player = scene({ x: 0, z: 0, sx: 10, sz: 10, bottom: -3, top: 0 }, wall);
    player.respawn(side * 0.4, 0, 4);
    while (player.body.pos.z > -4.8) player.step(DT, press({ forward: 1, sprint: true }));
    tap(player, 'jump', { forward: 1, sprint: true });
    let runs = 0;
    let time = 0;
    let was = false;
    let highest = 0;
    for (let i = 0; i < 480; i++) {
      // Mash jump, as someone trying to climb the wall would.
      const mash = i > 60 && i % 20 === 0;
      player.step(DT, press({ forward: 1, sprint: true, jumpHeld: true, jumpPressed: mash && !player.parkour.wall }));
      const on = player.state === 'wall';
      if (on && !was) {
        runs++;
        assert.equal(player.parkour.wall!.side, side);
      }
      if (on) time += DT;
      was = on;
      highest = Math.max(highest, player.body.pos.y);
    }
    assert.equal(runs, 1);
    assert.ok(time > 1 && time <= TUNING.wallRun.maxTime + 0.02, `ran for ${time.toFixed(2)} s`);
    assert.ok(highest < 3.2);
    assert.ok(player.body.pos.y < -8, 'gravity wins in the end');
  });
}

test('fast falls and fast runs do not pass through thin surfaces', () => {
  const thin = scene({ x: 0, z: 0, sx: 20, sz: 20, bottom: -0.05, top: 0 });
  thin.respawn(0, 60, 0);
  run(thin, 4);
  assert.equal(thin.body.pos.y, 0);

  const sheet = scene(FLOOR, { x: 0, z: -10, sx: 20, sz: 0.05, bottom: 0, top: 6 });
  sheet.body.vel.z = -80;
  sheet.body.grounded = true;
  run(sheet, 0.5, { forward: 1 });
  assert.ok(sheet.body.pos.z > -10);
});

test('respawning clears speed, moves and posture', () => {
  const player = scene(FLOOR);
  run(player, 2, { forward: 1, sprint: true });
  tap(player, 'slide', { forward: 1 });
  player.respawn(3, 0, 3);
  assert.equal(player.speed, 0);
  assert.equal(player.body.vel.y, 0);
  assert.equal(player.momentum, 0);
  assert.equal(player.body.height, TUNING.body.standHeight);
  assert.equal(player.parkour.wall, null);
  assert.equal(player.parkour.move, null);
});

test('random input all over the course never ends up inside anything', () => {
  const level = buildLevel();
  const { world } = level.builder;
  const player = new PlayerController(world);
  player.parkour.ziplines.push(...level.ziplines);
  let state = 12345;
  const random = (): number => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
  const input = press({ sprint: true });
  for (let round = 0; round < 260; round++) {
    const tower = level.builder.towers[Math.floor(random() * level.builder.towers.length)]!;
    const x = tower.x0 + 1 + random() * (tower.x1 - tower.x0 - 2);
    const z = tower.z0 + 1 + random() * (tower.z1 - tower.z0 - 2);
    if (!world.isFree(x, z, 0.4, tower.top + 0.05, tower.top + 2)) continue;
    player.respawn(x, tower.top, z);
    for (let i = 0; i < 900; i++) {
      if (i % 24 === 0) {
        input.forward = random() < 0.8 ? 1 : -1;
        input.strafe = Math.floor(random() * 3) - 1;
        input.yaw += (random() - 0.5) * 2;
        input.jumpHeld = random() < 0.5;
        input.slideHeld = random() < 0.3;
      }
      input.jumpPressed = random() < 0.03;
      input.slidePressed = input.slideHeld && random() < 0.05;
      input.vaultPressed = random() < 0.03;
      player.step(DT, input);
      player.events.length = 0;
      const { pos } = player.body;
      if (pos.y < tower.top - 25) break;
      if (player.state === 'vault' || player.state === 'mantle' || player.state === 'zip') continue;
      const inside = !world.isFree(pos.x, pos.z, 0.25, pos.y + TUNING.body.stepHeight + 0.02, pos.y + player.body.height - 0.02);
      assert.ok(!inside, `inside a solid at (${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}) while ${player.state}, round ${round}`);
    }
  }
});
