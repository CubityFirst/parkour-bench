/**
 * Headless physics + collision tests.
 *
 * These run the REAL game code (Node 24 strips the TypeScript types), so a pass
 * here is evidence about the shipping build, not about a parallel model of it.
 *
 *   node tests/physics.test.mjs
 */

import { describe, it, assert, near, ge, le, finishTests } from './harness.mjs';
import * as C from '../src/core/Constants.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import {
  createPhysicsState,
  accelerateGround,
  accelerateAir,
  applyFriction,
  applyGravity,
  integrate,
} from '../src/player/PlayerPhysics.ts';
import { PlayerController } from '../src/player/PlayerController.ts';

const R = C.PLAYER_RADIUS;
const H = C.PLAYER_HEIGHT_STAND;
const DT = C.FIXED_DT;

/** A flat floor 60x60 with its top surface at y = 0. */
function floorBrush(y = 0, size = 60) {
  return { pos: [0, y - 1, 0], size: [size, 2, size], mat: 'roof', tag: 'floor' };
}

function makeInput(over = {}) {
  return {
    forward: false, back: false, left: false, right: false,
    jump: false, jumpPressed: false, sprint: false,
    slide: false, slidePressed: false,
    interact: false, interactPressed: false,
    lookX: 0, lookY: 0,
    ...over,
  };
}

function emptyResult() {
  return { x: 0, y: 0, z: 0, grounded: false, ceiling: false, wall: false, groundId: -1 };
}

/* ------------------------------------------------------------------ */
describe('kinematics budget', () => {
  const apex = (C.JUMP_SPEED * C.JUMP_SPEED) / (2 * C.GRAVITY);
  const airTime = (2 * C.JUMP_SPEED) / C.GRAVITY;

  it('apex height matches the documented 1.63 m', () => near(apex, 1.63, 0.02, 'apex'));
  it('flat air time matches the documented 0.708 s', () => near(airTime, 0.708, 0.005, 'air time'));
  it('a flat sprint jump reaches the documented 7.43 m', () =>
    near(C.SPRINT_SPEED * airTime, 7.43, 0.05, 'flat sprint jump'));
  it('a sprint jump clears the 7.0 m design ceiling with margin', () =>
    ge(C.SPRINT_SPEED * airTime, 7.0 + 0.35, 'sprint jump vs design ceiling'));
  it('a non-sprint jump does NOT clear 7.0 m (sprinting must matter)', () =>
    le(C.WALK_SPEED * airTime, 5.0, 'walk jump'));
  it('a rising jump of 1.2 m is possible', () => ge(apex, 1.2 + 0.3, 'apex vs max design rise'));
});

/* ------------------------------------------------------------------ */
describe('CollisionWorld', () => {
  it('ignores non-solid brushes', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [0, 2, 0], size: [4, 4, 4], mat: 'red', solid: false },
    ]);
    assert(w.size === 1, `expected 1 solid box, got ${w.size}`);
  });

  it('lands the player on a floor instead of passing through', () => {
    const w = new CollisionWorld([floorBrush()]);
    const r = w.move(0, 3, 0, 0, -5, 0, R, H, 0, false, emptyResult());
    assert(r.grounded, 'should be grounded');
    near(r.y, 0, 0.02, 'feet rest on the floor top');
  });

  it('does not tunnel a thin wall at 40 m/s', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [5, 2, 0], size: [0.3, 4, 20], mat: 'wall', tag: 'thin' },
    ]);
    // One 1/120 s step at 40 m/s moves 0.33 m - more than the wall is thick.
    const r = w.move(0, 0, 0, 40 * DT * 20, 0, 0, R, H, 0, true, emptyResult());
    assert(r.x < 5, `player passed through the wall: x=${r.x}`);
    le(r.x, 5 - 0.15 - R + 0.05, 'stopped on the near side of the wall');
  });

  it('blocks horizontal movement into a wall but keeps the other axis free', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [3, 3, 0], size: [1, 6, 20], mat: 'wall' },
    ]);
    const r = w.move(0, 0, 0, 10, 0, 3, R, H, 0, true, emptyResult());
    le(r.x, 3 - 0.5 - R + 0.02, 'blocked in x');
    near(r.z, 3, 0.05, 'free in z (slides along the wall)');
    assert(r.wall, 'wall contact reported');
  });

  it('steps up a kerb under STEP_HEIGHT without jumping', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [4, 0.15, 0], size: [6, 0.3, 20], mat: 'roofEdge', tag: 'kerb' },
    ]);
    const r = w.move(0, 0, 0, 2.0, 0, 0, R, H, C.STEP_HEIGHT, true, emptyResult());
    near(r.x, 2.0, 0.05, 'movement not blocked by the kerb');
    ge(r.y, 0.29, 'feet raised onto the kerb');
  });

  it('does NOT step up a ledge taller than STEP_HEIGHT', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [4, 0.6, 0], size: [6, 1.2, 20], mat: 'wall' },
    ]);
    const r = w.move(0, 0, 0, 2.0, 0, 0, R, H, C.STEP_HEIGHT, true, emptyResult());
    le(r.x, 1 - R + 0.05, 'blocked by the tall ledge');
    le(r.y, 0.05, 'did not climb it');
  });

  it('stops upward movement at a ceiling', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [0, 2.6, 0], size: [10, 0.4, 10], mat: 'concrete' },
    ]);
    const r = w.move(0, 0, 0, 0, 3, 0, R, H, 0, false, emptyResult());
    assert(r.ceiling, 'ceiling contact reported');
    le(r.y, 2.4 - H + 0.03, 'head stopped under the ceiling');
  });

  it('overlaps() detects a low ceiling above a crouched player', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [0, 1.4, 0], size: [6, 0.4, 6], mat: 'metal', tag: 'duct' },
    ]);
    assert(w.overlaps(0, 0, 0, R, H), 'standing cylinder should hit the duct');
    assert(!w.overlaps(0, 0, 0, R, C.PLAYER_HEIGHT_SLIDE), 'sliding cylinder should fit under');
  });

  it('groundBelow finds the roof the player is standing near the edge of', () => {
    const w = new CollisionWorld([{ pos: [0, -1, 0], size: [10, 2, 10], mat: 'roof' }]);
    const onDeck = w.groundBelow(0, 0.4, 0, R, 2);
    near(onDeck.y, 0, 0.02, 'centre of the roof');
    // Standing with the cylinder centre just past the edge: the footprint still
    // overlaps, so the player must still be considered supported.
    const atEdge = w.groundBelow(5 - 0.1, 0.4, 0, R, 2);
    near(atEdge.y, 0, 0.02, 'near the edge');
    const offDeck = w.groundBelow(5 + R + 0.5, 0.4, 0, R, 2);
    assert(!Number.isFinite(offDeck.y) || offDeck.y === -Infinity, 'past the edge there is no ground');
  });

  it('probeWall finds only wallrun-tagged walls, with an outward normal', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [2, 3, 0], size: [0.4, 6, 30], mat: 'wall', tag: 'plain' },
      { pos: [-2, 3, 0], size: [0.4, 6, 30], mat: 'red', wallrun: true, tag: 'runnable' },
    ]);
    const out = { nx: 0, nz: 0, distance: 0, id: -1 };
    assert(w.probeWall(0, 1, 0, R, H, 1, 0, 2.0, out) === null, 'plain wall is not runnable');
    const hit = w.probeWall(0, 1, 0, R, H, -1, 0, 2.0, out);
    assert(hit !== null, 'runnable wall found to the left');
    ge(hit.nx, 0.9, 'normal points from the wall towards the player (+x)');
    le(Math.abs(hit.nz), 0.1, 'normal has no z component');
  });

  it('probeLedge finds a vaultable obstacle and its far edge', () => {
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [2, 0.5, 0], size: [0.8, 1.0, 6], mat: 'red', vault: true, tag: 'cabinet' },
    ]);
    const out = { topY: 0, nearDist: 0, farDist: 0, vault: false, id: -1 };
    const hit = w.probeLedge(0, 0, 0, R, 1, 0, C.VAULT_REACH + 1.2,
      C.VAULT_MIN_HEIGHT, C.VAULT_MAX_HEIGHT, C.PLAYER_HEIGHT_STAND, out);
    assert(hit !== null, 'cabinet found');
    near(hit.topY, 1.0, 0.03, 'top of the cabinet');
    assert(hit.vault, 'flagged vaultable');
    ge(hit.farDist, hit.nearDist, 'far edge is past the near edge');
    near(hit.farDist, 2.4, 0.35, 'far edge around x = 2.4');
  });

  it('a rotated box deflects the player along its face without letting them inside', () => {
    // A wall rotated 45 degrees. Walking into it must NOT stop the player dead -
    // it must slide them along the diagonal - but must never leave them inside.
    const w = new CollisionWorld([
      floorBrush(),
      { pos: [4, 3, 0], size: [0.5, 6, 12], mat: 'wall', rotY: Math.PI / 4 },
    ]);
    const r = w.move(0, 0, 0, 8, 0, 0, R, H, 0, true, emptyResult());
    assert(r.wall, 'wall contact reported');
    assert(Math.abs(r.z) > 1.0, `should be deflected along the 45 degree face, z=${r.z}`);
    assert(!w.overlaps(r.x, r.y, r.z, R - 0.02, H - 0.05),
      `ended up inside the rotated wall at ${r.x},${r.y},${r.z}`);
    // Stepping again from the resolved spot must stay outside too.
    const r2 = w.move(r.x, r.y, r.z, 2, 0, 0, R, H, 0, true, emptyResult());
    assert(!w.overlaps(r2.x, r2.y, r2.z, R - 0.02, H - 0.05), 'pushed inside on the second step');
  });

  it('never leaves the player inside solid geometry after a long fast move', () => {
    const brushes = [floorBrush()];
    for (let i = 0; i < 12; i++) {
      brushes.push({ pos: [i * 2 - 10, 1.5, 0], size: [0.4, 3, 1.2], mat: 'wall' });
    }
    const w = new CollisionWorld(brushes);
    let x = -14, y = 0, z = 0;
    const res = emptyResult();
    for (let i = 0; i < 400; i++) {
      const r = w.move(x, y, z, 30 * DT, -2 * DT, 0, R, H, C.STEP_HEIGHT, true, res);
      x = r.x; y = r.y; z = r.z;
      assert(!w.overlaps(x, y, z, R - 0.02, H - 0.05), `stuck inside geometry at step ${i}: ${x},${y},${z}`);
    }
  });
});

/* ------------------------------------------------------------------ */
describe('PlayerPhysics', () => {
  it('accelerates to sprint speed and stops there', () => {
    const w = new CollisionWorld([floorBrush()]);
    const s = createPhysicsState();
    s.y = 0; s.grounded = true;
    for (let i = 0; i < 240; i++) {
      accelerateGround(s, 1, 0, C.SPRINT_SPEED, C.GROUND_ACCEL, DT);
      integrate(s, w, R, C.STEP_HEIGHT, DT);
    }
    const speed = Math.hypot(s.vx, s.vz);
    near(speed, C.SPRINT_SPEED, 0.25, 'top speed');
  });

  it('reaches ~90% of sprint speed within 0.5 s (responsive, not sluggish)', () => {
    const w = new CollisionWorld([floorBrush()]);
    const s = createPhysicsState();
    s.grounded = true;
    for (let i = 0; i < Math.round(0.5 / DT); i++) {
      accelerateGround(s, 1, 0, C.SPRINT_SPEED, C.GROUND_ACCEL, DT);
      integrate(s, w, R, C.STEP_HEIGHT, DT);
    }
    ge(Math.hypot(s.vx, s.vz), C.SPRINT_SPEED * 0.9, 'speed after 0.5 s');
  });

  it('friction brings a running player to a complete stop', () => {
    const w = new CollisionWorld([floorBrush()]);
    const s = createPhysicsState();
    s.grounded = true; s.vx = C.SPRINT_SPEED;
    for (let i = 0; i < 240; i++) {
      applyFriction(s, C.GROUND_FRICTION, DT);
      integrate(s, w, R, C.STEP_HEIGHT, DT);
    }
    le(Math.hypot(s.vx, s.vz), 0.02, 'resting speed');
  });

  it('gravity produces the documented apex height', () => {
    const w = new CollisionWorld([floorBrush()]);
    const s = createPhysicsState();
    s.vy = C.JUMP_SPEED;
    let maxY = 0;
    for (let i = 0; i < 300; i++) {
      applyGravity(s, 1, DT);
      integrate(s, w, R, 0, DT);
      maxY = Math.max(maxY, s.y);
      if (s.grounded && i > 10) break;
    }
    near(maxY, 1.63, 0.06, 'apex');
    assert(s.grounded, 'came back down and landed');
  });

  it('air acceleration gives steering but almost no free speed', () => {
    const s = createPhysicsState();
    s.vx = C.SPRINT_SPEED;
    for (let i = 0; i < 120; i++) accelerateAir(s, 0, 1, C.AIR_MAX_WISH_SPEED, C.AIR_ACCEL, DT);
    ge(Math.abs(s.vz), 1.0, 'gained lateral control');
    le(Math.hypot(s.vx, s.vz), C.SPRINT_SPEED * 1.1, 'did not gain much total speed');
  });
});

/* ------------------------------------------------------------------ */
describe('PlayerController', () => {
  function sprintWorld() {
    return new CollisionWorld([floorBrush(0, 400)]);
  }

  // The game uses the Three.js convention: yaw 0 looks down -Z. These fixtures
  // lay their geometry out along +X, so they spawn facing +X.
  const YAW_X = -Math.PI / 2;

  it('sprints forward at SPRINT_SPEED in the direction it is facing', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });
    for (let i = 0; i < 360; i++) c.step(input, DT);
    const s = c.snapshot;
    assert(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z), 'finite position');
    near(s.speed, C.SPRINT_SPEED, 0.3, 'sprint speed');
    ge(s.x, 25, 'travelled forward along +X');
    le(Math.abs(s.z), 0.2, 'did not drift sideways');
    assert(s.sprinting, 'reports sprinting');
    assert(s.grounded, 'still on the ground');
  });

  it('yaw 0 faces -Z (Three.js convention), so the camera and world agree', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 0, 0, 0);
    const input = makeInput({ forward: true, sprint: true });
    for (let i = 0; i < 180; i++) c.step(input, DT);
    le(c.snapshot.z, -8, 'yaw 0 moves towards -Z');
    le(Math.abs(c.snapshot.x), 0.2, 'no sideways drift');
  });

  it('jumps to the documented height and lands', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 0, 0, 0);
    let maxY = 0;
    let landed = false;
    for (let i = 0; i < 300; i++) {
      const input = makeInput({ jump: true, jumpPressed: i === 0 });
      c.step(input, DT);
      maxY = Math.max(maxY, c.snapshot.y);
      if (i > 20 && c.snapshot.grounded) { landed = true; break; }
    }
    near(maxY, 1.63, 0.08, 'apex');
    assert(landed, 'landed again');
  });

  it('a released jump is shorter than a held jump (variable height)', () => {
    const run = (hold) => {
      const c = new PlayerController(sprintWorld());
      c.respawn(0, 0, 0, 0);
      let maxY = 0;
      for (let i = 0; i < 200; i++) {
        const held = hold || i < 2;
        c.step(makeInput({ jump: held, jumpPressed: i === 0 }), DT);
        maxY = Math.max(maxY, c.snapshot.y);
      }
      return maxY;
    };
    const full = run(true);
    const tapped = run(false);
    assert(tapped < full - 0.25, `tap (${tapped.toFixed(2)}) should be clearly lower than hold (${full.toFixed(2)})`);
    ge(tapped, 0.35, 'a tapped jump still gets off the ground');
  });

  it('coyote time lets you jump just after leaving a ledge', () => {
    // A 20 m deck that ends at x = 10; run off it, then jump.
    const w = new CollisionWorld([{ pos: [0, -1, 0], size: [20, 2, 20], mat: 'roof' }]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, 0);
    let jumped = false;
    let maxY = -99;
    for (let i = 0; i < 600; i++) {
      const offEdge = !c.snapshot.grounded;
      const doJump = offEdge && !jumped;
      if (doJump) jumped = true;
      c.step(makeInput({ forward: true, sprint: true, jump: doJump || jumped, jumpPressed: doJump }), DT);
      if (jumped) maxY = Math.max(maxY, c.snapshot.y);
      if (jumped && c.snapshot.y < -5) break;
    }
    assert(jumped, 'left the deck');
    ge(maxY, 0.6, 'coyote jump gained height after walking off the edge');
  });

  it('jump buffering fires a jump pressed just before landing', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 6, 0, 0);
    let pressed = false;
    let bounced = false;
    for (let i = 0; i < 600; i++) {
      // Press jump while still ~0.6 m above the floor and release immediately.
      const press = !pressed && c.snapshot.y < 0.6 && !c.snapshot.grounded;
      if (press) pressed = true;
      c.step(makeInput({ jump: press, jumpPressed: press }), DT);
      if (pressed && c.snapshot.vy > 5) { bounced = true; break; }
    }
    assert(pressed, 'got close enough to the floor to press');
    assert(bounced, 'buffered jump fired on landing');
  });

  it('slides, shrinks the collider, and stands back up with headroom', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 0, 0, YAW_X);
    for (let i = 0; i < 180; i++) c.step(makeInput({ forward: true, sprint: true }), DT);
    const entrySpeed = c.snapshot.speed;
    c.step(makeInput({ forward: true, sprint: true, slide: true, slidePressed: true }), DT);
    assert(c.snapshot.state === 'slide', `expected slide, got ${c.snapshot.state}`);
    ge(c.snapshot.speed, entrySpeed, 'slide preserved or boosted momentum');
    // The stance height eases down at STANCE_LERP_SPEED; give it its transition.
    for (let i = 0; i < 24; i++) c.step(makeInput({ forward: true, sprint: true, slide: true }), DT);
    le(c.snapshot.colliderHeight, C.PLAYER_HEIGHT_SLIDE + 0.12, 'collider shrank');
    for (let i = 0; i < 400; i++) c.step(makeInput({ forward: true, sprint: true }), DT);
    assert(c.snapshot.state !== 'slide', 'slide ended');
    near(c.snapshot.colliderHeight, C.PLAYER_HEIGHT_STAND, 0.05, 'stood back up');
  });

  it('slides under a low obstacle and stays crouched while there is no headroom', () => {
    // Overhang from x = 30 to 44, underside at 1.10 m: a standing player is
    // blocked, a sliding player fits.
    const w = new CollisionWorld([
      floorBrush(0, 400),
      { pos: [37, 1.35, 0], size: [14, 0.5, 14], mat: 'metal', tag: 'lowceiling' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, YAW_X);
    for (let i = 0; i < 600 && c.snapshot.x < 25.5; i++) {
      c.step(makeInput({ forward: true, sprint: true }), DT);
    }
    ge(c.snapshot.x, 25.0, 'built up a run-up');
    c.step(makeInput({ forward: true, sprint: true, slide: true, slidePressed: true }), DT);
    assert(c.snapshot.state === 'slide', `expected slide, got ${c.snapshot.state}`);
    // Hold the slide until well under the overhang.
    let under = false;
    for (let i = 0; i < 400; i++) {
      c.step(makeInput({ forward: true, sprint: true, slide: true }), DT);
      if (c.snapshot.x > 32 && c.snapshot.x < 42) { under = true; break; }
    }
    assert(under, `never got under the overhang (x=${c.snapshot.x.toFixed(2)})`);
    // Release the slide key while still underneath: standing up is impossible.
    for (let i = 0; i < 40; i++) c.step(makeInput({ forward: true, sprint: true }), DT);
    le(c.snapshot.colliderHeight, 1.15, 'still crouched under the low ceiling');
    assert(!w.overlaps(c.snapshot.x, c.snapshot.y, c.snapshot.z, R - 0.02, c.snapshot.colliderHeight - 0.02),
      'clipped into the overhang');
    // Once clear of it, the player stands back up on their own.
    for (let i = 0; i < 400 && c.snapshot.x < 48; i++) {
      c.step(makeInput({ forward: true, sprint: true }), DT);
    }
    for (let i = 0; i < 60; i++) c.step(makeInput({ forward: true }), DT);
    near(c.snapshot.colliderHeight, C.PLAYER_HEIGHT_STAND, 0.06, 'stood up again past the overhang');
  });

  it('wall runs along a tagged wall and can jump off it', () => {
    // Facing +X, the player's left hand side is -Z, so the wall sits there.
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [40, 2, 20], mat: 'roof' },
      { pos: [38, 4, -2.2], size: [40, 8, 0.6], mat: 'red', wallrun: true, tag: 'wallrun' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, -1.3, YAW_X);
    let sawWallrun = false;
    let jumpedOff = false;
    let maxWallTime = 0;
    for (let i = 0; i < 900; i++) {
      const s = c.snapshot;
      const nearEdge = s.x > 17 && s.grounded;
      const wallJump = s.state === 'wallrun' && s.wallrunTime > 0.45 && !jumpedOff;
      if (wallJump) jumpedOff = true;
      c.step(makeInput({
        forward: true, sprint: true,
        jump: nearEdge || wallJump, jumpPressed: nearEdge || wallJump,
      }), DT);
      if (c.snapshot.state === 'wallrun') {
        sawWallrun = true;
        maxWallTime = Math.max(maxWallTime, c.snapshot.wallrunTime);
        assert(c.snapshot.wallSide === -1,
          `wall should be on the left, got wallSide=${c.snapshot.wallSide}`);
      }
      if (jumpedOff && c.snapshot.y < -5) break;
    }
    assert(sawWallrun, 'entered a wall run');
    assert(jumpedOff, 'jumped off the wall');
    le(maxWallTime, C.WALLRUN_MAX_TIME + 0.05, 'wall run is time limited');
    ge(c.snapshot.x, 22, 'the wall run carried the player forward');
  });

  it('cannot wall run the same wall twice without touching the ground', () => {
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [400, 2, 20], mat: 'roof' },
      { pos: [100, 10, -2.2], size: [160, 20, 0.6], mat: 'red', wallrun: true, tag: 'wallrun' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, -1.3, YAW_X);
    let entries = 0;
    let prevState = 'ground';
    let groundTouches = 0;
    for (let i = 0; i < 2400; i++) {
      const s = c.snapshot;
      // Jump at every opportunity - this is the exploit attempt.
      const wantJump = s.grounded || s.state === 'wallrun';
      c.step(makeInput({ forward: true, sprint: true, jump: wantJump, jumpPressed: wantJump }), DT);
      if (c.snapshot.state === 'wallrun' && prevState !== 'wallrun') entries++;
      if (c.snapshot.grounded && prevState === 'air') groundTouches++;
      prevState = c.snapshot.state;
    }
    assert(entries > 0, 'the fixture never produced a wall run, so it proves nothing');
    // Every wall-run entry must be paid for with a ground touch (plus at most one
    // initial entry), otherwise the player is climbing one wall forever.
    le(entries, groundTouches + 2, `wall-run entries (${entries}) vs ground touches (${groundTouches})`);
    le(c.snapshot.y, 30, 'did not climb indefinitely');
  });

  it('vaults a red cabinet on E and keeps momentum', () => {
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [80, 2, 20], mat: 'roof' },
      { pos: [20, 0.5, 0], size: [0.9, 1.0, 8], mat: 'red', vault: true, tag: 'cabinet' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, YAW_X);
    let vaulted = false;
    for (let i = 0; i < 900; i++) {
      const s = c.snapshot;
      const atObstacle = s.x > 17.8 && s.x < 19.4 && !vaulted;
      c.step(makeInput({ forward: true, sprint: true, interact: atObstacle, interactPressed: atObstacle }), DT);
      if (c.snapshot.state === 'vault') vaulted = true;
      if (vaulted && c.snapshot.x > 23) break;
    }
    assert(vaulted, 'vault triggered');
    ge(c.snapshot.x, 21, 'ended up past the cabinet');
    ge(c.snapshot.speed, 5.0, 'kept real momentum through the vault');
    assert(!w.overlaps(c.snapshot.x, c.snapshot.y, c.snapshot.z, R - 0.02, c.snapshot.colliderHeight - 0.05),
      'left inside the cabinet');
  });

  it('a vault ends past the obstacle on the deck, not standing on its lid', () => {
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [80, 2, 20], mat: 'roof' },
      { pos: [20, 0.5, 0], size: [0.9, 1.0, 8], mat: 'red', vault: true, tag: 'cabinet' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, YAW_X);
    let vaulted = false;
    let peakEye = 0;
    for (let i = 0; i < 900; i++) {
      const s = c.snapshot;
      const at = s.x > 18.2 && s.x < 19.2 && !vaulted;
      c.step(makeInput({ forward: true, sprint: true, interact: at, interactPressed: at }), DT);
      if (c.snapshot.state === 'vault') {
        vaulted = true;
        peakEye = Math.max(peakEye, c.snapshot.y + c.snapshot.eyeHeight);
      }
      if (vaulted && c.snapshot.state !== 'vault' && c.snapshot.grounded) break;
    }
    assert(vaulted, 'vault triggered');
    le(c.snapshot.y, 0.12, `ended on the deck, not on the 1.0 m cabinet (y=${c.snapshot.y.toFixed(2)})`);
    ge(c.snapshot.x, 20.9, 'ended past the cabinet');
    // Eye starts at 1.62; clearing a 1.0 m box should peak well under 3 m.
    le(peakEye, 2.95, `vault flung the camera to ${peakEye.toFixed(2)} m`);
  });

  it('buffers an early vault press instead of dropping it', () => {
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [80, 2, 20], mat: 'roof' },
      { pos: [20, 0.5, 0], size: [0.9, 1.0, 8], mat: 'red', vault: true, tag: 'cabinet' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, YAW_X);
    let pressed = false;
    let vaulted = false;
    for (let i = 0; i < 900; i++) {
      const s = c.snapshot;
      // One press, well outside vault range (2.2 m from the near face).
      const press = !pressed && s.x > 17.3;
      if (press) pressed = true;
      c.step(makeInput({ forward: true, sprint: true, interact: press, interactPressed: press }), DT);
      if (c.snapshot.state === 'vault') vaulted = true;
      if (vaulted && c.snapshot.grounded && c.snapshot.x > 21) break;
    }
    assert(pressed, 'the press happened');
    assert(vaulted, 'an early E press was buffered and spent at the obstacle');
    ge(c.snapshot.speed, 5.0, 'kept momentum');
  });

  it('buffers a slide pressed in the air so it starts on touchdown', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 0, 0, YAW_X);
    for (let i = 0; i < 180; i++) c.step(makeInput({ forward: true, sprint: true }), DT);
    // Jump, then press Ctrl once while still airborne.
    c.step(makeInput({ forward: true, sprint: true, jump: true, jumpPressed: true }), DT);
    let pressed = false;
    let slid = false;
    for (let i = 0; i < 300; i++) {
      const s = c.snapshot;
      // Press while still airborne but inside the buffer window of touchdown.
      // Jump is held for the whole arc so the variable-height cut does not
      // shrink the hop to the point where y < 0.4 happens before the window.
      const press = !pressed && !s.grounded && s.vy < 0 && s.y < 0.4;
      if (press) pressed = true;
      c.step(
        makeInput({
          forward: true,
          sprint: true,
          jump: !s.grounded,
          slide: press || pressed,
          slidePressed: press,
        }),
        DT,
      );
      if (c.snapshot.state === 'slide') { slid = true; break; }
    }
    assert(pressed, 'pressed slide while falling');
    assert(slid, 'the buffered slide fired on landing instead of being dropped');
  });

  it('a jump taken just after landing from a wall run is a normal jump', () => {
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [200, 2, 24], mat: 'roof' },
      { pos: [38, 4, -2.2], size: [40, 8, 0.6], mat: 'red', wallrun: true, tag: 'wallrun' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, -1.3, YAW_X);
    let jumpedOff = false;
    let landed = false;
    let vyAfter = 0;
    for (let i = 0; i < 1500; i++) {
      const s = c.snapshot;
      const nearEdge = s.x > 17 && s.x < 19 && s.grounded && !jumpedOff;
      const wallJump = s.state === 'wallrun' && s.wallrunTime > 0.4 && !jumpedOff;
      if (wallJump) jumpedOff = true;
      // The instant we are back on the ground after the wall jump, jump again.
      const reJump = jumpedOff && s.grounded && !landed;
      if (reJump) landed = true;
      c.step(makeInput({
        forward: true, sprint: true,
        jump: nearEdge || wallJump || reJump,
        jumpPressed: nearEdge || wallJump || reJump,
      }), DT);
      if (landed) { vyAfter = c.snapshot.vy; break; }
    }
    assert(jumpedOff, 'wall jumped');
    assert(landed, 'landed and jumped again');
    near(vyAfter, C.JUMP_SPEED, 0.3,
      'a jump after landing must be a normal jump, not a stale wall jump');
  });

  it('mantles onto a ledge above head height', () => {
    const w = new CollisionWorld([
      { pos: [0, -1, 0], size: [40, 2, 20], mat: 'roof' },
      { pos: [30, 0, 0], size: [20, 4, 20], mat: 'roof', tag: 'highroof' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, YAW_X);
    let mantled = false;
    for (let i = 0; i < 1200; i++) {
      const s = c.snapshot;
      const takeOff = s.grounded && s.x > 16 && s.x < 19;
      c.step(makeInput({ forward: true, sprint: true, jump: takeOff, jumpPressed: takeOff }), DT);
      if (c.snapshot.state === 'mantle') mantled = true;
      if (mantled && c.snapshot.grounded && c.snapshot.y > 1.5) break;
    }
    assert(mantled, 'mantle triggered on the 2 m ledge');
    near(c.snapshot.y, 2.0, 0.2, 'ended standing on the high roof');
  });

  it('respawn fully resets velocity and state', () => {
    const c = new PlayerController(sprintWorld());
    c.respawn(0, 0, 0, 0);
    for (let i = 0; i < 200; i++) c.step(makeInput({ forward: true, sprint: true }), DT);
    ge(c.snapshot.speed, 8, 'was moving');
    c.respawn(5, 1, -3, 1.5);
    const s = c.snapshot;
    near(s.x, 5, 1e-6, 'x'); near(s.y, 1, 1e-6, 'y'); near(s.z, -3, 1e-6, 'z');
    near(s.yaw, 1.5, 1e-6, 'yaw');
    near(s.speed, 0, 1e-6, 'speed zeroed');
    near(s.vy, 0, 1e-6, 'vy zeroed');
    assert(s.state !== 'slide' && s.state !== 'wallrun', 'parkour state cleared');
    near(s.colliderHeight, C.PLAYER_HEIGHT_STAND, 1e-3, 'standing height restored');
  });

  it('is frame-rate independent: 120 Hz and 240 Hz agree closely', () => {
    const run = (dt, steps) => {
      const c = new PlayerController(sprintWorld());
      c.respawn(0, 0, 0, 0);
      for (let i = 0; i < steps; i++) {
        const t = i * dt;
        c.step(makeInput({ forward: true, sprint: true, jump: t > 1 && t < 1.3, jumpPressed: t > 1 && t - dt <= 1 }), dt);
      }
      return c.snapshot;
    };
    const a = run(DT, Math.round(3 / DT));
    const b = run(DT / 2, Math.round(3 / (DT / 2)));
    near(b.x, a.x, 0.6, 'x after 3 s');
    near(b.y, a.y, 0.15, 'y after 3 s');
  });

  it('never produces NaN under adversarial input', () => {
    const w = new CollisionWorld([
      floorBrush(0, 60),
      { pos: [4, 2, 0], size: [1, 4, 8], mat: 'wall', wallrun: true },
      { pos: [-4, 0.5, 0], size: [1, 1, 8], mat: 'red', vault: true },
      { pos: [0, 1.3, 6], size: [10, 0.4, 2], mat: 'metal' },
    ]);
    const c = new PlayerController(w);
    c.respawn(0, 0, 0, 0);
    // Deterministic pseudo-random button mashing.
    let seed = 1234567;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 6000; i++) {
      const input = makeInput({
        forward: rnd() < 0.7, back: rnd() < 0.2, left: rnd() < 0.3, right: rnd() < 0.3,
        sprint: rnd() < 0.6,
        jump: rnd() < 0.2, jumpPressed: rnd() < 0.08,
        slide: rnd() < 0.2, slidePressed: rnd() < 0.06,
        interact: rnd() < 0.1, interactPressed: rnd() < 0.05,
      });
      c.applyLook((rnd() - 0.5) * 200, (rnd() - 0.5) * 120, 1);
      c.step(input, DT);
      const s = c.snapshot;
      assert(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z),
        `NaN position at step ${i}`);
      assert(Number.isFinite(s.vx) && Number.isFinite(s.vy) && Number.isFinite(s.vz),
        `NaN velocity at step ${i}`);
      assert(Number.isFinite(s.yaw) && Number.isFinite(s.pitch), `NaN look at step ${i}`);
      assert(Math.abs(s.pitch) <= Math.PI / 2, `pitch out of range at step ${i}: ${s.pitch}`);
      if (s.y < -50) c.respawn(0, 0, 0, 0);
    }
  });
});

finishTests('physics.test.mjs');
