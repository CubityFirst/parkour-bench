/**
 * Movement tests on small hand-built worlds: each one pins down a promise the controller
 * makes to the player (jump height, coyote time, slides fit under things, vaults keep
 * momentum, wall runs end, nothing tunnels...).
 */
import { FLOOR, Rig, assert, between, near } from './rig.ts';
import type { Box } from './rig.ts';
import { TUNING as T } from '../src/player/Tuning.ts';
import { SolidFlags } from '../src/world/CollisionWorld.ts';

const BIG_FLOOR: Box = [-60, -1, -900, 60, 0, 60];

function settled(boxes: Box[] = [FLOOR], x = 0, z = 0): Rig {
  const rig = new Rig(boxes).place(x, 0, z);
  rig.run(0.2);
  assert(rig.player.body.onGround, 'player should be standing after settling');
  return rig;
}

/** Sprint north until the feet pass z. Keeps holding forward afterwards. */
function sprintTo(rig: Rig, z: number): void {
  rig.forward();
  rig.until((r) => r.player.body.z <= z, 30, `reach z=${z}`);
}

// ------------------------------------------------------------------------------ jumping

export function testJumpHeight(): void {
  const rig = settled();
  rig.jump(true);
  let apex = 0;
  rig.run(1.2, (r) => {
    apex = Math.max(apex, r.player.body.y);
  });
  between(apex, 1.15, 1.3, 'held jump apex');
  assert(rig.player.body.onGround, 'player lands again');

  const tap = settled();
  tap.jump(false);
  let low = 0;
  tap.run(1.2, (r) => {
    low = Math.max(low, r.player.body.y);
  });
  between(low, 0.3, 0.7, 'tapped jump apex');
  assert(low < apex * 0.6, 'a tap must be clearly lower than a held jump');
}

export function testCoyoteTime(): void {
  const ledge: Box = [-60, -1, -10, 60, 0, 60];
  const run = (delay: number): Rig => {
    const rig = new Rig([ledge]).place(0, 0, 0);
    rig.run(0.2);
    rig.forward();
    rig.until((r) => !r.player.body.onGround, 10, 'run off the ledge');
    rig.run(delay);
    rig.jump();
    rig.run(0.06);
    return rig;
  };
  const inTime = run(0.08);
  assert(inTime.count('jump') === 1, 'jump 80 ms after leaving the ledge still counts');
  assert(inTime.player.body.vy > 3, 'coyote jump gives upward speed');
  const late = run(0.22);
  assert(late.count('jump') === 0, 'jump 220 ms after leaving the ledge is too late');
}

export function testJumpBuffer(): void {
  const early = new Rig([FLOOR]).place(0, 3, 0);
  early.until((r) => r.player.body.y < 0.6, 2, 'fall close to the floor');
  early.jump();
  early.run(0.2);
  assert(early.count('jump') === 1, 'jump pressed just before landing fires on touchdown');
  assert(early.player.body.y > 0.05, 'buffered jump leaves the ground');

  const tooEarly = new Rig([FLOOR]).place(0, 3, 0);
  tooEarly.until((r) => r.player.body.y < 2.5, 2, 'start falling');
  tooEarly.jump(false);
  tooEarly.run(0.6);
  assert(tooEarly.count('jump') === 0, 'a press long before landing is not remembered');
  assert(tooEarly.player.body.onGround, 'player has landed');
}

// ----------------------------------------------------------------------- ground and air

export function testGroundMovement(): void {
  const rig = settled([BIG_FLOOR]);
  rig.forward();
  rig.run(0.25);
  assert(rig.speed > 5, `snappy start (speed after 0.25 s was ${rig.speed.toFixed(2)})`);
  rig.run(1.0);
  assert(rig.speed >= T.sprintSpeed - 0.1, `reaches sprint speed within 1.25 s (${rig.speed.toFixed(2)})`);
  let top = 0;
  rig.run(30, (r) => {
    top = Math.max(top, r.speed);
  });
  near(top, T.sprintSpeed + T.flowSpeedBonus, 0.01, 'top speed with full flow');
  near(rig.player.flow, 1, 1e-6, 'flow after a long sprint');

  rig.release();
  rig.run(0.45);
  assert(rig.speed < 0.01, 'stops quickly without input');
  assert(rig.player.flow < 1, 'standing still loses flow');

  const walk = settled([BIG_FLOOR]);
  walk.forward(false);
  walk.run(1.5);
  near(walk.speed, T.walkSpeed, 0.01, 'walk speed');

  const strafe = settled([BIG_FLOOR]);
  strafe.input.moveX = 1;
  strafe.input.sprint = true;
  strafe.run(1);
  near(strafe.player.body.vx, T.walkSpeed, 0.01, 'strafing right moves towards +X at walk speed');

  const diagonal = settled([BIG_FLOOR]);
  diagonal.input.moveX = 1;
  diagonal.input.moveZ = 1;
  diagonal.input.sprint = true;
  let diagTop = 0;
  diagonal.run(2, (r) => {
    diagTop = Math.max(diagTop, r.speed);
  });
  assert(diagTop <= T.sprintSpeed + T.flowSpeedBonus + 1e-6, 'diagonal input is not faster than straight');
}

export function testAirControl(): void {
  // Momentum is conserved in the air with no input.
  const coast = settled([BIG_FLOOR]);
  coast.forward();
  coast.run(1.5);
  const v0 = coast.speed;
  coast.jump();
  coast.step();
  coast.input.moveZ = 0;
  coast.input.sprint = false;
  let lo = Infinity;
  let hi = 0;
  coast.until(
    (r) => {
      lo = Math.min(lo, r.speed);
      hi = Math.max(hi, r.speed);
      return r.player.body.onGround;
    },
    2,
    'land',
  );
  near(lo, v0, 1e-6, 'air speed (min) with no input');
  near(hi, v0, 1e-6, 'air speed (max) with no input');

  // Steering sideways turns the jump a little, but never adds speed.
  const steer = settled([BIG_FLOOR]);
  steer.forward();
  steer.run(1.5);
  const v1 = steer.speed;
  steer.jump();
  steer.step();
  steer.input.moveZ = 0;
  steer.input.moveX = 1;
  let fastest = 0;
  steer.until(
    (r) => {
      fastest = Math.max(fastest, r.speed);
      return r.player.body.onGround;
    },
    2,
    'land',
  );
  assert(fastest <= v1 + 1e-6, 'air steering must not add speed');
  const b = steer.player.body;
  const turned = (Math.atan2(b.vx, -b.vz) * 180) / Math.PI;
  between(turned, 5, 45, 'degrees turned by steering through one jump');

  // Holding back brakes, but cannot reverse a sprint jump.
  const brake = settled([BIG_FLOOR]);
  brake.forward();
  brake.run(1.5);
  brake.jump();
  brake.step();
  brake.input.moveZ = -1;
  brake.input.sprint = false;
  brake.until((r) => r.player.body.onGround || -r.player.body.vz < 0, 2, 'land');
  assert(-brake.player.body.vz > 0.5, 'still moving forward at touchdown');
  assert(-brake.player.body.vz < v1 * 0.5, 'air brake takes off a good part of the speed');
}

export function testSteps(): void {
  const step = settled([FLOOR, [-3, 0, -22, 3, 0.3, -20]]);
  sprintTo(step, -19);
  const v = step.speed;
  let onTop = false;
  step.run(0.6, (r) => {
    if (Math.abs(r.player.body.y - 0.3) < 1e-6 && r.player.body.onGround) onTop = true;
  });
  assert(onTop, 'a 0.3 m step is walked onto');
  assert(step.count('bonk') === 0, 'no impact on a small step');
  assert(step.speed >= v - 0.01, 'a small step costs no speed');
  near(step.player.body.y, 0, 1e-6, 'back on the floor after the step');

  const kerb = settled([FLOOR, [-3, 0, -22, 3, 0.45, -20]]);
  sprintTo(kerb, -19);
  kerb.run(0.6);
  assert(kerb.player.body.z > -20, 'a 0.45 m kerb blocks walking');
  assert(kerb.count('bonk') >= 1, 'running into it is reported');
  assert(kerb.penetrations === 0, 'no penetration at the kerb');
}

// -------------------------------------------------------------------------------- slide

export function testSlide(): void {
  const beam: Box = [-3, 1.15, -21.2, 3, 3.8, -20];
  const rig = settled([BIG_FLOOR, beam]);
  sprintTo(rig, -17.5);
  const entry = rig.speed;
  rig.input.crouchPressed = true;
  rig.input.crouchHeld = true;
  let passedUnder = false;
  rig.run(0.6, (r) => {
    const z = r.player.body.z;
    if (z < -19.7 && z > -21.5) {
      passedUnder = true;
      assert(r.player.body.height === T.heightCrouch, 'collider is low while under the beam');
      assert(r.player.sliding, 'still sliding under the beam');
    }
  });
  rig.input.crouchHeld = false;
  rig.run(0.5);
  assert(rig.count('slideStart') === 1, 'slide starts');
  assert(passedUnder && rig.player.body.z < -21.6, 'slides under the beam');
  assert(rig.count('bonk') === 0, 'no impact');
  assert(rig.player.body.height === T.heightStand, 'stands up again in the open');
  assert(rig.speed > entry * 0.7, `slide keeps most of the speed (${entry.toFixed(1)} -> ${rig.speed.toFixed(1)})`);
  assert(rig.penetrations === 0, 'no penetration');

  // Without sliding the same beam is a wall.
  const blocked = settled([BIG_FLOOR, beam]);
  sprintTo(blocked, -19);
  blocked.run(0.5);
  assert(blocked.player.body.z > -20, 'cannot run under the beam upright');
  assert(blocked.count('bonk') >= 1, 'impact reported');

  // Letting go of the key under a long duct must not stand the player up inside it.
  const tunnel = settled([BIG_FLOOR, [-3, 1.15, -27, 3, 3.8, -20]]);
  sprintTo(tunnel, -18.6);
  tunnel.input.crouchPressed = true;
  tunnel.input.crouchHeld = true;
  tunnel.run(0.05);
  tunnel.input.crouchHeld = false;
  tunnel.until(
    (r) => {
      const z = r.player.body.z;
      if (z < -20 && z > -27) assert(r.player.body.height === T.heightCrouch, 'stays low inside the tunnel');
      return z < -27.6;
    },
    6,
    'leave the tunnel',
  );
  tunnel.run(0.3);
  assert(tunnel.player.body.height === T.heightStand, 'stands up after the tunnel');
  assert(tunnel.penetrations === 0, 'no penetration in the tunnel');

  // Jumping out of a slide.
  const hop = settled([BIG_FLOOR]);
  sprintTo(hop, -12);
  hop.input.crouchPressed = true;
  hop.input.crouchHeld = true;
  hop.run(0.3);
  assert(hop.player.sliding, 'sliding before the jump');
  hop.jump();
  hop.run(0.05);
  assert(hop.count('jump') === 1 && !hop.player.sliding, 'jump cancels the slide');
  assert(hop.player.body.height === T.heightStand, 'full height again after jumping out');

  // A slide runs out of speed by itself.
  const fade = settled([BIG_FLOOR]);
  sprintTo(fade, -12);
  fade.input.crouchPressed = true;
  fade.input.crouchHeld = true;
  fade.input.moveZ = 0;
  fade.until((r) => !r.player.sliding, 5, 'slide ends');
  assert(fade.time < 4, 'slide ends within a few seconds');
  assert(fade.player.crouching, 'holding the key leaves the player crouched');

  // From a standstill the key crouches instead.
  const crouch = settled([BIG_FLOOR]);
  crouch.input.crouchPressed = true;
  crouch.input.crouchHeld = true;
  crouch.run(0.2);
  assert(crouch.count('slideStart') === 0 && crouch.player.crouching, 'crouch from a standstill');
  crouch.forward();
  crouch.run(1);
  near(crouch.speed, T.crouchSpeed, 0.01, 'crouch walk speed');
  crouch.input.crouchHeld = false;
  crouch.run(0.1);
  assert(!crouch.player.crouching && crouch.player.body.height === T.heightStand, 'stand up on release');
}

// ------------------------------------------------------------------------ vault / climb

export function testVault(): void {
  const wall: Box = [-3, 0, -20.5, 3, 1.06, -20, SolidFlags.NoWallRun];
  const rig = settled([BIG_FLOOR, wall]);
  sprintTo(rig, -18.3);
  const v0 = rig.speed;
  rig.input.interactPressed = true;
  rig.step();
  assert(rig.count('vault') === 1, 'vault starts');
  let slowest = Infinity;
  rig.until(
    (r) => {
      if (r.player.state === 'vault') slowest = Math.min(slowest, r.speed);
      return r.player.state !== 'vault';
    },
    1.5,
    'vault ends',
  );
  assert(rig.player.body.z < -20.8, 'ends beyond the obstacle');
  assert(slowest > v0 * 0.9, `no stall during the vault (min ${slowest.toFixed(2)} of ${v0.toFixed(2)})`);
  rig.run(0.25);
  assert(rig.player.body.onGround, 'back on the ground');
  assert(rig.speed >= v0 * 0.95, `vault preserves momentum (${v0.toFixed(2)} -> ${rig.speed.toFixed(2)})`);
  assert(rig.penetrations === 0, 'no penetration during the vault');

  // Too tall for anything.
  const tall = settled([BIG_FLOOR, [-3, 0, -20.5, 3, 2.6, -20]]);
  sprintTo(tall, -18.3);
  tall.input.interactPressed = true;
  tall.run(0.6);
  assert(tall.count('vault') === 0 && tall.count('mantle') === 0, 'a 2.6 m wall can be neither vaulted nor climbed');
  assert(tall.player.body.z > -20, 'the wall stops the player');

  // Head height: E climbs it instead.
  const climb = settled([BIG_FLOOR, [-3, 0, -24, 3, 1.9, -20]]);
  sprintTo(climb, -19.4);
  climb.input.interactPressed = true;
  climb.run(1.2);
  assert(climb.count('vault') === 0 && climb.count('mantle') === 1, 'a 1.9 m ledge is climbed');
  near(climb.player.body.y, 1.9, 1e-6, 'standing on top after the climb');
  assert(climb.penetrations === 0, 'no penetration during the climb');

  // Low but deep: climbed onto, not vaulted over.
  const deep = settled([BIG_FLOOR, [-3, 0, -26, 3, 1.0, -20]]);
  sprintTo(deep, -18.6);
  deep.input.interactPressed = true;
  deep.run(0.8);
  assert(deep.count('vault') === 0 && deep.count('mantle') === 1, 'a deep block is climbed onto');
  near(deep.player.body.y, 1.0, 1e-6, 'standing on the block');

  // Obstacles flagged as not climbable are left alone.
  const post: Box = [-3, 0, -20.5, 3, 1.0, -20, SolidFlags.NoClimb];
  const none = settled([BIG_FLOOR, post]);
  sprintTo(none, -18.6);
  none.input.interactPressed = true;
  none.run(0.5);
  assert(none.count('vault') === 0 && none.count('mantle') === 0, 'NoClimb solids are ignored');

  // A vault with a wall right behind the obstacle must not start.
  const backed = settled([BIG_FLOOR, [-3, 0, -20.5, 3, 1.0, -20], [-3, 0, -24, 3, 6, -20.5]]);
  sprintTo(backed, -18.6);
  backed.input.interactPressed = true;
  backed.run(0.5);
  assert(backed.count('vault') === 0, 'no vault into a wall');
  assert(backed.penetrations === 0, 'no penetration at the backed obstacle');
}

export function testLedgeGrab(): void {
  const block: Box = [-3, 0, -30, 3, 1.9, -20];
  const rig = settled([BIG_FLOOR, block]);
  sprintTo(rig, -18.9);
  rig.jump();
  rig.run(1.2);
  assert(rig.count('mantle') === 1, 'jumping at a ledge pulls the player up');
  near(rig.player.body.y, 1.9, 1e-6, 'on top of the ledge');
  assert(rig.player.body.onGround, 'standing on the ledge');
  assert(rig.penetrations === 0, 'no penetration during the pull-up');

  const high = settled([BIG_FLOOR, [-3, 0, -30, 3, 3.8, -20]]);
  sprintTo(high, -18.9);
  high.jump();
  high.run(1.2);
  assert(high.count('mantle') === 0, 'a 3.8 m wall is out of reach');

  // A clean jump onto a low platform is not interrupted by a pull-up.
  const low = settled([BIG_FLOOR, [-3, 0, -30, 3, 0.7, -20]]);
  sprintTo(low, -17.6);
  low.jump();
  low.run(1.0);
  assert(low.count('mantle') === 0, 'no pull-up when the jump clears the edge anyway');
  near(low.player.body.y, 0.7, 1e-6, 'landed on the platform');
}

// ----------------------------------------------------------------------------- wall run

/** Near floor up to z = -20, a wall beside the lane, optional far floor after a gap. */
function wallRig(side: 1 | -1, gap: number | null, drop = 0): Rig {
  const boxes: Box[] = [[-60, -1, -20, 60, 0, 60]];
  if (side === 1) boxes.push([2, -40, -90, 8, 30, 0]);
  else boxes.push([-8, -40, -90, -2, 30, 0]);
  if (gap !== null) boxes.push([-60, -1 - drop, -140, 60, -drop, -20 - gap]);
  const rig = new Rig(boxes).place(side * 1.5, 0, 0);
  rig.run(0.2);
  return rig;
}

export function testWallRun(): void {
  for (const side of [1, -1] as const) {
    const label = side === 1 ? 'right' : 'left';
    const rig = wallRig(side, 12, 0.8);
    sprintTo(rig, -19.6);
    rig.jump();
    rig.until((r) => r.player.wallRunning, 0.5, `wall run starts (${label})`);
    assert(rig.player.wallSide === side, `wall side reported as ${label}`);
    const startY = rig.player.body.y;
    const startZ = rig.player.body.z;
    const t0 = rig.time;
    let lowest = Infinity;
    rig.until(
      (r) => {
        if (r.player.wallRunning) lowest = Math.min(lowest, r.player.body.y);
        return !r.player.wallRunning;
      },
      3,
      `wall run ends (${label})`,
    );
    const duration = rig.time - t0;
    assert(duration <= T.wallRunDuration + 0.02, `wall run is time limited (${duration.toFixed(2)} s)`);
    // Free fall over the same time would drop much further.
    const freeFall = 0.5 * T.gravity * duration * duration;
    assert(startY - lowest < freeFall * 0.4, `gravity is reduced on the wall (${label})`);
    assert(startZ - rig.player.body.z > 8, `covers real distance on the wall (${label})`);
    rig.until((r) => r.player.body.onGround || r.player.body.y < -6, 3, 'touch down');
    near(rig.player.body.y, -0.8, 1e-6, `lands on the far roof without a wall jump (${label})`);
    assert(rig.penetrations === 0, `no penetration (${label})`);
  }

  // A jump alone cannot cross the same gap.
  const noWall = new Rig([
    [-60, -1, -20, 60, 0, 60],
    [-60, -1.8, -140, 60, -0.8, -32],
  ]).place(0, 0, 0);
  noWall.run(0.2);
  sprintTo(noWall, -19.9);
  noWall.jump();
  noWall.until((r) => r.player.body.y < -6 || r.player.body.onGround, 4, 'fall or land');
  assert(!noWall.player.body.onGround, 'the wall-run gap cannot be jumped');
}

export function testWallJump(): void {
  const rig = wallRig(1, null);
  sprintTo(rig, -19.6);
  rig.jump();
  rig.until((r) => r.player.wallRunning, 0.5, 'wall run starts');
  rig.run(0.4);
  const yBefore = rig.player.body.y;
  rig.jump();
  rig.run(0.05);
  assert(rig.count('wallJump') === 1, 'wall jump fires');
  assert(rig.player.body.vx < -3, 'wall jump pushes away from the wall');
  assert(rig.player.body.vy > 5, 'wall jump goes up');
  assert(-rig.player.body.vz > 7, 'wall jump keeps the forward speed');
  rig.run(0.3);
  assert(rig.player.body.y > yBefore, 'gains height after the wall jump');
}

export function testWallRunLimits(): void {
  // 1. Holding forward against a wall forever: one run, then a fall.
  const hold = wallRig(1, null);
  sprintTo(hold, -19.6);
  hold.jump();
  hold.run(6);
  assert(hold.count('wallRunStart') === 1, 'the same wall cannot be re-grabbed in one jump');
  assert(hold.player.body.y < -30, 'the player falls once the run is spent');

  // 2. Wall jump, then steer straight back into the same wall.
  const back = wallRig(1, null);
  sprintTo(back, -19.6);
  back.jump();
  back.until((r) => r.player.wallRunning, 0.5, 'wall run starts');
  back.run(0.3);
  back.jump();
  back.step();
  back.input.yaw = -0.6; // look towards the wall on the right
  back.run(4, (r) => {
    if (r.time % 0.25 < 0.01) r.jump();
  });
  assert(back.count('wallRunStart') === 1, 'no second run on the same wall after a wall jump');
  assert(back.player.body.y < -20, 'cannot climb by re-grabbing');

  // 3. Zig-zag between two facing walls: a few hops at most, never an endless climb.
  const shaft = new Rig([
    [-60, -1, -20, 60, 0, 60],
    [1.6, -60, -200, 8, 80, 0],
    [-8, -60, -200, -1.6, 80, 0],
  ]).place(1.1, 0, 0);
  shaft.run(0.2);
  sprintTo(shaft, -19.6);
  shaft.jump();
  let highest = 0;
  let side = 1;
  shaft.run(12, (r) => {
    const p = r.player;
    highest = Math.max(highest, p.body.y);
    if (p.wallRunning && p.wallTime > 0.25) {
      side = -p.wallSide;
      r.jump();
    }
    // After each hop look diagonally at the opposite wall.
    r.input.yaw = side === 1 ? -0.5 : 0.5;
  });
  assert(shaft.count('wallRunStart') <= T.wallRunMaxChain, `chain is capped (${shaft.count('wallRunStart')} runs)`);
  assert(highest < 9, `height gained by chaining is bounded (${highest.toFixed(1)} m)`);
  assert(shaft.player.body.y < -20, 'the chain ends in a fall');
  assert(shaft.penetrations === 0, 'no penetration in the shaft');

  // 4. Props are not wall-run surfaces.
  const prop = new Rig([
    [-60, -1, -20, 60, 0, 60],
    [2, -40, -90, 8, 30, 0, SolidFlags.NoWallRun],
  ]).place(1.5, 0, 0);
  prop.run(0.2);
  sprintTo(prop, -19.6);
  prop.jump();
  prop.run(1);
  assert(prop.count('wallRunStart') === 0, 'NoWallRun surfaces are respected');

  // 5. Running head-on into a wall is not a wall run.
  const headOn = new Rig([FLOOR, [-10, 0, -30, 10, 30, -20]]).place(0, 0, 0);
  headOn.run(0.2);
  sprintTo(headOn, -18.6);
  headOn.jump();
  headOn.run(0.8);
  assert(headOn.count('wallRunStart') === 0, 'no wall run when hitting a wall head-on');
}

// ---------------------------------------------------------------------------- tunnelling

export function testNoTunnelling(): void {
  // Terminal velocity onto a 5 cm sheet.
  const sheet = new Rig([[-5, -0.05, -5, 5, 0, 5]]).place(0, 160, 0);
  sheet.until((r) => r.player.body.onGround || r.player.body.y < -5, 12, 'land on the sheet');
  near(sheet.player.body.y, 0, 1e-9, 'landed on the thin floor');

  // 40 m/s into a 6 cm railing, in the air and on the ground.
  for (const y of [0.3, 0]) {
    const rail = new Rig([FLOOR, [-5, 0, -20.06, 5, 1.05, -20]]).place(0, y, -18);
    if (y === 0) rail.run(0.1);
    rail.player.body.vz = -40;
    rail.run(0.4);
    assert(rail.player.body.z > -20, 'a thin railing stops a very fast body');
    assert(rail.count('mantle') === 0, 'nobody is pulled over a railing with nothing behind it');
    assert(rail.penetrations === 0, 'no penetration at the railing');
  }

  // Up into a thin ceiling.
  const roof = new Rig([FLOOR, [-5, 2.2, -5, 5, 2.25, 5]]).place(0, 0, 0);
  roof.run(0.2);
  roof.player.body.vy = 40;
  roof.player.body.onGround = false;
  roof.run(0.3);
  assert(roof.player.body.y + roof.player.body.height <= 2.2 + 1e-6, 'a thin ceiling stops a very fast body');

  // Diagonally into an inside corner, and along a wall made of several flush boxes.
  const corner = new Rig([
    FLOOR,
    [-10, 0, -22, 10, 5, -20],
    [4, 0, -20, 6, 5, 0],
    [-6, 0, -12, -4, 5, 0],
    [-6, 0, -16, -4, 5, -12],
    [-6, 0, -20, -4, 5, -16],
  ]).place(0, 0, -10, -0.7);
  corner.run(0.2);
  corner.forward();
  corner.run(2);
  assert(corner.penetrations === 0, 'no penetration in a corner');
  corner.input.yaw = 0.35; // now scrape along the segmented wall on the left
  corner.place(-3.4, 0, -2, 0.35);
  corner.forward();
  let stalled = 0;
  corner.run(1.6, (r) => {
    if (r.time > 0.4 && r.speed < 1) stalled++;
  });
  assert(corner.penetrations === 0, 'no penetration along a segmented wall');
  assert(corner.player.body.z < -12, 'seams between flush boxes do not snag the player');
  assert(stalled < 30, 'sliding along the wall keeps moving');
}

// ----------------------------------------------------------------------------- zip line

export function testZipLine(): void {
  const line = { ax: 0, ay: 2.6, az: -10, bx: 0, by: -6, bz: -80, sag: 1 };
  const boxes: Box[] = [
    [-20, -1, -12, 20, 0, 40],
    [-20, -10, -130, 20, -9, -70],
  ];

  // Running off the edge under the cable grabs it automatically.
  const auto = new Rig(boxes, [line]).place(0, 0, 0);
  auto.run(0.2);
  auto.forward();
  auto.until((r) => r.player.zip !== null, 4, 'grab the zip line');
  assert(auto.player.body.z < -9, 'grabbed past the start of the cable');
  let top = 0;
  auto.until(
    (r) => {
      top = Math.max(top, Math.hypot(r.player.body.vx, r.player.body.vy, r.player.body.vz));
      return r.player.zip === null;
    },
    12,
    'ride ends',
  );
  assert(top <= T.zipMaxSpeed + 0.5, `zip speed is capped (${top.toFixed(1)})`);
  assert(top > T.zipMinSpeed + 2, 'the ride accelerates');
  assert(auto.speed <= T.zipExitSpeed + 1e-6, 'released at a manageable speed');
  auto.until((r) => r.player.body.onGround, 2, 'land after the ride');
  near(auto.player.body.y, -9, 1e-6, 'landed on the far roof');
  assert(auto.count('zipStart') === 1 && auto.count('zipEnd') === 1, 'one ride');
  assert(auto.penetrations === 0, 'no penetration on the zip line');

  // E grabs it from the ground, jump lets go.
  const manual = new Rig(boxes, [line]).place(0.5, 0, -9.5);
  manual.run(0.2);
  assert(manual.player.prompt === 'zip', 'the HUD is told a zip line is in reach');
  manual.input.interactPressed = true;
  manual.step();
  assert(manual.player.zip !== null, 'E grabs the cable');
  manual.run(1.5);
  manual.jump();
  manual.step();
  assert(manual.player.zip === null && manual.count('zipEnd') === 1, 'jump lets go');
  assert(manual.speed > T.zipMinSpeed, 'letting go keeps the speed');
}
