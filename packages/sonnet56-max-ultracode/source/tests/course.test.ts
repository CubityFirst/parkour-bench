/** Checks on the course itself: what is painted or written on it must be true of how it plays. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Vec3 } from '../src/core/math.ts';
import type { PlayerEvent } from '../src/game/events.ts';
import { RunSession } from '../src/game/RunSession.ts';
import { emptyInput, type InputFrame } from '../src/input/InputFrame.ts';
import { TUNING } from '../src/player/tuning.ts';
import { insideVolume } from '../src/world/Checkpoints.ts';
import { createLevel } from '../src/world/Level.ts';
import type { LevelDefinition, Prop } from '../src/world/types.ts';
import { DT, NORTH, run } from './helpers.ts';

const EAST = -Math.PI / 2;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const course = createLevel();
/** Sprinting, and sprinting with a full momentum bar. */
const PACES = [
  { speed: TUNING.sprintSpeed, flow: 0 },
  { speed: TUNING.sprintSpeed + TUNING.flowBonus, flow: 1 },
];

interface Start {
  from: Vec3;
  yaw?: number;
  speed?: number;
  flow?: number;
  level?: LevelDefinition;
}

/** A session with the courier on the course, already moving along `yaw` at `speed`. */
function courier({ from, yaw = NORTH, speed = 0, flow = 0, level = course }: Start): RunSession {
  const session = new RunSession(level);
  session.controller.respawn(from);
  session.controller.velocity.x = -Math.sin(yaw) * speed;
  session.controller.velocity.z = -Math.cos(yaw) * speed;
  session.controller.flow = flow;
  return session;
}

const step = (session: RunSession, keys: Partial<InputFrame>, yaw: number): PlayerEvent[] =>
  session.step({ ...emptyInput(), ...keys }, yaw, DT);

// ---------------------------------------------------------------------------------------------------
// Bridge handrails
// ---------------------------------------------------------------------------------------------------

/** The deck between roofs E and F, and the middle of the lane along it. */
const BRIDGE = { west: 11, east: 15.5, middle: -156.75 };

test('the bridge handrails keep a runner who drifts sideways on the deck', () => {
  const styles: Partial<InputFrame>[] = [{ moveForward: 1 }, run, { ...run, slidePressed: true, slideHeld: true }];
  for (const keys of styles) {
    for (const degrees of [-35, -15, 15, 35]) {
      const yaw = EAST + radians(degrees);
      const session = courier({ from: { x: BRIDGE.west + 0.2, y: 21, z: BRIDGE.middle }, yaw, speed: 6 });
      for (let i = 0; i < 1.5 / DT && session.controller.position.x < BRIDGE.east; i++) {
        step(session, { ...keys, slidePressed: keys.slidePressed === true && i === 0 }, yaw);
        const p = session.controller.position;
        assert.ok(Math.abs(p.z - BRIDGE.middle) < 1.1 && p.y > 20.9, `left the deck at ${degrees} degrees: ${JSON.stringify(p)}`);
      }
    }
  }
  // Strafing straight into them.
  for (const moveStrafe of [-1, 1]) {
    const session = courier({ from: { x: 13, y: 21, z: BRIDGE.middle } });
    for (let i = 0; i < 1.5 / DT; i++) step(session, { moveStrafe, sprint: true }, EAST);
    assert.ok(Math.abs(session.controller.position.z - BRIDGE.middle) < 1.1 && session.falls === 0, `strafed off with moveStrafe ${moveStrafe}`);
  }
});

test('the hidden handrail solids never stop anyone coming off roof E', () => {
  const open: LevelDefinition = {
    ...course,
    solids: course.solids.filter((s) => s.kind !== 'barrier').map((s, id) => ({ ...s, id })),
  };
  assert.ok(open.solids.length < course.solids.length, 'the bridge has handrail solids');
  const crosses = (level: LevelDefinition, z: number, yaw: number, keys: Partial<InputFrame>): boolean => {
    const session = courier({ from: { x: 6, y: 21.5, z }, yaw, level });
    for (let i = 0; i < 4 / DT && session.falls === 0; i++) {
      step(session, keys, yaw);
      const { position, physics } = session.controller;
      if (position.x > 16.5 && position.y < 20.6 && physics.grounded) return true;
    }
    return false;
  };
  let crossed = 0;
  for (let z = -158.6; z <= -154.9; z += 0.1) {
    for (const degrees of [-4, 0, 4]) {
      for (const keys of [{ moveForward: 1 }, run]) {
        const yaw = EAST + radians(degrees);
        if (!crosses(open, z, yaw, keys)) continue;
        crossed++;
        assert.ok(crosses(course, z, yaw, keys), `lane z=${z.toFixed(2)} at ${degrees} degrees is stopped by a handrail`);
      }
    }
  }
  assert.ok(crossed > 100, `only ${crossed} approaches crossed at all`);
});

// ---------------------------------------------------------------------------------------------------
// Painted run-up stripes
// ---------------------------------------------------------------------------------------------------

type Stripe = Extract<Prop, { type: 'stripe' }>;

/** The stripe painted in front of one of the wall runs. */
function stripeNear(x: number, z: number): Stripe {
  const found = course.props.find((p): p is Stripe => p.type === 'stripe' && Math.hypot(p.pos.x - x, p.pos.z - z) < 6);
  assert.ok(found, `no stripe near ${x}, ${z}`);
  return found;
}

/**
 * Start on the stripe, `side` metres off its centre line, and keep sprinting the way it points. Jump once
 * `jumpAt` metres short of the take-off (never, if null) and report whether `landed` ever holds.
 */
function follow(
  stripe: Stripe,
  side: number,
  pace: { speed: number; flow: number },
  jumpNow: ((p: Vec3) => boolean) | null,
  landed: (p: Vec3) => boolean,
): boolean {
  const forward = { x: -Math.sin(stripe.yaw), z: -Math.cos(stripe.yaw) };
  const back = stripe.length / 2;
  const from = {
    x: stripe.pos.x - forward.x * back - forward.z * side,
    y: stripe.pos.y,
    z: stripe.pos.z - forward.z * back + forward.x * side,
  };
  const session = courier({ from, yaw: stripe.yaw, ...pace });
  let jumped = 0;
  for (let i = 0; i < 6 / DT && session.falls === 0; i++) {
    const press: boolean = jumped === 0 && jumpNow !== null && jumpNow(session.controller.position);
    if (press || jumped > 0) jumped += DT;
    step(session, { ...run, jumpPressed: press, jumpHeld: jumped > 0 && jumped < 0.35 }, stripe.yaw);
    if (session.controller.physics.grounded && landed(session.controller.position)) return true;
  }
  return false;
}

test('running along the Span stripe carries you along the red wall to roof G', () => {
  const stripe = stripeNear(78, -148);
  for (const pace of PACES) {
    for (const side of [-0.25, 0, 0.25]) {
      for (const at of [null, 80, 82, 83.5]) {
        const jumpNow = at === null ? null : (p: Vec3) => p.x >= at;
        assert.ok(
          follow(stripe, side, pace, jumpNow, (p) => p.x > 97.5 && p.y > 19.7),
          `fell from the stripe: side ${side}, jump at ${at}, speed ${pace.speed}`,
        );
      }
    }
  }
});

test('running along the Gauntlet stripe carries you along the red wall to the far roof', () => {
  const stripe = stripeNear(103, -200);
  for (const pace of PACES) {
    for (const side of [-0.25, 0, 0.25]) {
      for (const at of [null, -206, -204.5, -203]) {
        const jumpNow = at === null ? null : (p: Vec3) => p.z <= at;
        assert.ok(
          follow(stripe, side, pace, jumpNow, (p) => p.z < -219.5 && p.y > 18.2),
          `fell from the stripe: side ${side}, jump at ${at}, speed ${pace.speed}`,
        );
      }
    }
  }
});

// ---------------------------------------------------------------------------------------------------
// Hints
// ---------------------------------------------------------------------------------------------------

test('the roll hint stays up for the whole drop it is about', () => {
  for (const pace of [{ speed: TUNING.walkSpeed, flow: 0 }, ...PACES]) {
    for (const takeoff of [-250, -251, -251.9, -252.2]) {
      const session = courier({ from: { x: 112, y: 20.7, z: -247 }, ...pace });
      let airborne = 0;
      let jumped = false;
      for (let i = 0; i < 6 / DT; i++) {
        const press: boolean = !jumped && session.controller.position.z <= takeoff;
        jumped ||= press;
        // As the hint says: crouch held in the air.
        const crouch = airborne > 0;
        const keys = { moveForward: 1, sprint: pace.speed > TUNING.walkSpeed, jumpPressed: press, jumpHeld: jumped };
        step(session, { ...keys, slideHeld: crouch, slidePressed: airborne === 1 }, NORTH);
        const { position, physics } = session.controller;
        if (jumped && physics.grounded && airborne > 10) break;
        if (!jumped || physics.grounded) continue;
        airborne++;
        // The game shows the first zone that contains the courier.
        const shown = course.hints.find((h) => insideVolume(h.volume, position));
        assert.equal(shown?.id, 'roll', `hint lost at ${JSON.stringify(position)} (speed ${pace.speed})`);
      }
      assert.ok(airborne > 30, `never dropped: ${airborne} airborne steps (take-off ${takeoff}, speed ${pace.speed})`);
    }
  }
});

test('no hint asks for Ctrl, which closes the tab when held with W', () => {
  for (const hint of course.hints) assert.ok(!/ctrl|control/i.test(hint.text), `${hint.id}: ${hint.text}`);
});

// ---------------------------------------------------------------------------------------------------
// Last Delivery
// ---------------------------------------------------------------------------------------------------

/** Run `seconds` of play and collect the checkpoints banked on the way. */
function banked(session: RunSession, seconds: number, keys: Partial<InputFrame>, yaw: number): string[] {
  const names: string[] = [];
  for (let i = 0; i < seconds / DT; i++) {
    for (const e of step(session, keys, yaw)) if (e.type === 'checkpoint') names.push(e.name);
  }
  return names;
}

test('a jump that clears roof J and lands on roof K still starts the last section', () => {
  const session = courier({ from: { x: 90, y: 16.5, z: -271 } });
  session.checkpoints.update({ x: 111, y: 20, z: -155 });
  assert.deepEqual(banked(session, 0.5, {}, NORTH), ['Last Delivery']);
});

test('landing anywhere on roof E, or past it on the west end of roof F, starts the Ductworks', () => {
  for (const from of [{ x: 0, y: 21.5, z: -143.6 }, { x: 17, y: 20.5, z: -146.5 }]) {
    assert.deepEqual(banked(courier({ from }), 0.1, {}, NORTH), ['Ductworks'], JSON.stringify(from));
  }
});

test('a checkpoint is banked on landing, not while falling past it', () => {
  // In the air over the gap between roofs J and K, inside the last section's trigger, with nothing below.
  const session = courier({ from: { x: 97.5, y: 16, z: -271 } });
  session.checkpoints.update({ x: 111, y: 20, z: -155 });
  assert.deepEqual(banked(session, 4, {}, NORTH), []);
  assert.equal(session.checkpoints.current.name, 'Gauntlet');
  assert.equal(session.falls, 1);
});
