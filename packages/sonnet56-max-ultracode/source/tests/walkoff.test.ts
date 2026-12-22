/**
 * The ledge grab rescues a jump that came up short. It must not do the jumping: a runner who never
 * presses Space has to fall at every gap, apart from the one big drop that is meant to be run off.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Vec3 } from '../src/core/math.ts';
import type { PlayerEvent } from '../src/game/events.ts';
import { RunSession } from '../src/game/RunSession.ts';
import { emptyInput, type InputFrame } from '../src/input/InputFrame.ts';
import { TUNING } from '../src/player/tuning.ts';
import { createLevel } from '../src/world/Level.ts';
import { DT, NORTH, player, run, solid } from './helpers.ts';

const WEST = Math.PI / 2;
const EAST = -Math.PI / 2;
const course = createLevel();
const SPEEDS = [TUNING.walkSpeed, TUNING.sprintSpeed, TUNING.sprintSpeed + TUNING.flowBonus];

interface Gap {
  name: string;
  /** Feet position a few metres short of the edge. */
  from: Vec3;
  yaw: number;
  /** True once a position is on the far side of the gap. */
  across: (p: Vec3) => boolean;
  /** Distance still to run before the take-off edge. */
  short: (p: Vec3) => number;
}

const GAPS: Gap[] = [
  { name: 'A to B', from: { x: 0, y: 24, z: -54 }, yaw: NORTH, across: (p) => p.z < -63.5 && p.y > 23.5, short: (p) => p.z + 60 },
  { name: 'B to C', from: { x: 1.5, y: 24, z: -82 }, yaw: NORTH, across: (p) => p.z < -93 && p.y > 22, short: (p) => p.z + 88 },
  { name: 'C to D', from: { x: 4.5, y: 22.5, z: -108 }, yaw: NORTH, across: (p) => p.z < -118 && p.y > 22.7, short: (p) => p.z + 113 },
  { name: 'D to E', from: { x: 0, y: 23.2, z: -131 }, yaw: NORTH, across: (p) => p.z < -143 && p.y > 21, short: (p) => p.z + 137 },
  { name: 'G to H', from: { x: 111, y: 20, z: -166 }, yaw: NORTH, across: (p) => p.z < -176.5 && p.y > 18.5, short: (p) => p.z + 172 },
  { name: 'J to K', from: { x: 106, y: 15.5, z: -271 }, yaw: WEST, across: (p) => p.x < 95 && p.y > 14.5, short: (p) => p.x - 100 },
  { name: 'K to L', from: { x: 75.5, y: 15, z: -271 }, yaw: WEST, across: (p) => p.x < 68.5 && p.y > 15, short: (p) => p.x - 73 },
  { name: 'E to F', from: { x: 5, y: 21.5, z: -150 }, yaw: EAST, across: (p) => p.x > 15.5 && p.y > 20, short: (p) => 11 - p.x },
];

/** What the player does besides holding forward (and Shift), asked once per step. */
type Keys = (p: Vec3, step: number) => Partial<InputFrame>;

/** Run at `speed` off the take-off edge and report whether the far side is reached on foot. */
function crosses(gap: Gap, speed: number, keys: Keys = () => ({})): boolean {
  const session = new RunSession(course);
  const { controller } = session;
  controller.respawn(gap.from);
  controller.velocity.x = -Math.sin(gap.yaw) * speed;
  controller.velocity.z = -Math.cos(gap.yaw) * speed;
  controller.flow = Math.max(0, (speed - TUNING.sprintSpeed) / TUNING.flowBonus);

  let leftGround = false;
  for (let i = 0; i < 4 / DT && session.falls === 0; i++) {
    const input = { ...emptyInput(), moveForward: 1, sprint: speed > TUNING.walkSpeed, ...keys(controller.position, i) };
    session.step(input, gap.yaw, DT);
    if (!controller.physics.grounded) leftGround = true;
    else if (leftGround && gap.across(controller.position)) return true;
  }
  return false;
}

/** Press once, the first time `when` holds, and keep the key held. */
function once(pressed: 'jumpPressed' | 'slidePressed', held: 'jumpHeld' | 'slideHeld', when: (p: Vec3) => boolean): Keys {
  let done = false;
  return (p) => {
    const press: boolean = !done && when(p);
    done ||= press;
    return { [pressed]: press, [held]: done };
  };
}

test('no gap on the way is crossed by running off the edge without jumping', () => {
  for (const gap of GAPS) {
    for (const speed of SPEEDS) {
      assert.equal(crosses(gap, speed), false, `${gap.name} at ${speed.toFixed(1)} m/s needs no jump`);
    }
  }
});

test('tapping E in the air does not stand in for the jump', () => {
  for (const gap of GAPS) {
    for (const speed of SPEEDS) {
      for (let every = 6; every <= 30; every += 6) {
        for (let first = 0; first < every; first += 3) {
          const taps: Keys = (_, i) => ({ usePressed: i % every === first });
          assert.equal(crosses(gap, speed, taps), false, `${gap.name} at ${speed.toFixed(1)} m/s, E every ${every} steps from ${first}`);
        }
      }
    }
  }
});

test('the speed of a slide does not stand in for the jump either', () => {
  for (const gap of GAPS) {
    for (const speed of SPEEDS.slice(1)) {
      for (let short = 0.1; short <= 3; short += 0.1) {
        const slide = once('slidePressed', 'slideHeld', (p) => gap.short(p) <= short);
        assert.equal(crosses(gap, speed, slide), false, `${gap.name} at ${speed.toFixed(1)} m/s, C ${short.toFixed(1)} m short`);
      }
    }
  }
});

test('the big drop from I2 is the one that can simply be run off', () => {
  const gap: Gap = {
    name: 'I2 to J',
    from: { x: 112, y: 20.7, z: -247 },
    yaw: NORTH,
    across: (p) => p.z < -257 && p.y > 15,
    short: (p) => p.z + 252,
  };
  for (const speed of SPEEDS.slice(1)) assert.equal(crosses(gap, speed), true, `${speed.toFixed(1)} m/s`);
});

test('jumping early and running on off the edge still counts as jumping', () => {
  // Space 5.65 m before the edge of roof A: the jump lands just short of it and the runner carries on.
  const jump = once('jumpPressed', 'jumpHeld', (p) => p.z <= -54.35);
  assert.equal(crosses(GAPS[0], TUNING.sprintSpeed, jump), true);
});

test('Space pressed too late to jump still asks for the ledge grab', () => {
  // Two roofs of the same height, as far apart as the first gap on the course.
  const roofs = [solid(0, [-6, 6, -30, 0, 0, 20]), solid(1, [-6, 6, -30, 0, -30, -3.5])];
  const attempt = (pressLate: boolean): { jumped: boolean; grabbed: boolean } => {
    const controller = player(roofs, { x: 0, y: 0, z: 4 });
    controller.velocity.z = -TUNING.sprintSpeed;
    const events: PlayerEvent[] = [];
    let off = 0;
    let pressed = false;
    for (let i = 0; i < 2 / DT; i++) {
      if (!controller.physics.grounded) off += DT;
      const press: boolean = pressLate && !pressed && off > TUNING.coyoteTime + 0.03;
      pressed ||= press;
      controller.step({ ...emptyInput(), ...run, jumpPressed: press }, NORTH, DT);
      events.push(...controller.drainEvents());
      if (controller.position.y < -8) break;
    }
    return { jumped: events.some((e) => e.type === 'jump'), grabbed: events.some((e) => e.type === 'mantle') };
  };
  assert.deepEqual(attempt(false), { jumped: false, grabbed: false });
  assert.deepEqual(attempt(true), { jumped: false, grabbed: true });
});
