/**
 * ROOFTOP FLOW - camera rig tests.
 *
 * FirstPersonCamera is the one piece of "feel" code that can be measured, so
 * it is measured: these drive the REAL controller over REAL collision geometry
 * and watch what the REAL camera does with the resulting snapshots. Three.js
 * imports cleanly under Node (no renderer is constructed), so this still needs
 * no browser and never touches the desktop.
 *
 * Run: node tests/camera.test.mjs
 */

import * as THREE from 'three';
import { describe, it, assert, near, ge, le, finishTests } from './harness.mjs';
import { PlayerController } from '../src/player/PlayerController.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { FirstPersonCamera } from '../src/player/FirstPersonCamera.ts';
import {
  FIXED_DT,
  STEP_HEIGHT,
  EYE_HEIGHT_STAND,
  JUMP_SPEED,
  LAND_DIP_MAX,
} from '../src/core/Constants.ts';

const DT = FIXED_DT;
/** Yaw that points the player down +X (yaw 0 faces -Z). */
const YAW_X = -Math.PI / 2;

function makeInput(over = {}) {
  return {
    forward: false,
    back: false,
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    sprint: false,
    slide: false,
    slidePressed: false,
    interact: false,
    interactPressed: false,
    lookDx: 0,
    lookDy: 0,
    pausePressed: false,
    ...over,
  };
}

function makeRig(world) {
  const controller = new PlayerController(world);
  const object = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 100);
  const camera = new FirstPersonCamera(object);
  return { controller, camera, object };
}

/** Steps the sim and feeds both the events and the snapshot to the camera. */
function tick(rig, input) {
  rig.controller.step(input, DT);
  for (const event of rig.controller.events) rig.camera.onEvent(event);
  rig.controller.events.length = 0;
  rig.camera.update(rig.controller.snapshot, DT);
  return rig.controller.snapshot;
}

/**
 * Flat deck, a flight of eight 0.28 m treads from x = 21.35, then a long
 * landing at the top so the run never falls off the end (a fall would swamp
 * the per-frame numbers these tests are trying to measure).
 */
const TREAD_RISE = 0.28;
const TREAD_COUNT = 8;
const STAIR_TOP = TREAD_RISE * TREAD_COUNT;
function stairWorld() {
  const brushes = [{ pos: [0, -1, 0], size: [240, 2, 24], mat: 'roof' }];
  for (let i = 0; i < TREAD_COUNT; i++) {
    const top = (i + 1) * TREAD_RISE;
    brushes.push({
      pos: [22 + i * 1.3, top * 0.5, 0],
      size: [1.3, top, 12],
      mat: 'roof',
    });
  }
  // Top landing: starts flush with the last tread, runs well past the test.
  brushes.push({ pos: [116, STAIR_TOP * 0.5, 0], size: [168.5, STAIR_TOP, 12], mat: 'roof' });
  return new CollisionWorld(brushes);
}

/* ------------------------------------------------------------------ */

describe('FirstPersonCamera', () => {
  it('places a standing camera at eye height', () => {
    const rig = makeRig(new CollisionWorld([{ pos: [0, -1, 0], size: [40, 2, 24], mat: 'roof' }]));
    tick(rig, makeInput());
    assert(Number.isFinite(rig.object.position.y), 'camera has a finite height');
    near(
      rig.object.position.y,
      rig.controller.snapshot.y + rig.controller.snapshot.eyeHeight,
      0.05,
      'a standing camera sits at eye height',
    );
  });

  it('smooths the single-frame step-up so the eye never jolts', () => {
    const rig = makeRig(stairWorld());
    rig.controller.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });

    let maxFeetJolt = 0;
    let maxEyeJolt = 0;
    let prevFeet = rig.controller.snapshot.y;
    let prevEye = rig.object.position.y;
    let climbed = false;

    for (let i = 0; i < 900; i++) {
      const s = tick(rig, input);
      const eye = rig.object.position.y;
      if (s.x > 20) {
        maxFeetJolt = Math.max(maxFeetJolt, Math.abs(s.y - prevFeet));
        maxEyeJolt = Math.max(maxEyeJolt, Math.abs(eye - prevEye));
      }
      if (s.y > STAIR_TOP - 0.05) climbed = true;
      prevFeet = s.y;
      prevEye = eye;
    }

    assert(climbed, 'the player actually climbed the flight');
    // The physics really does teleport the feet: that is what is being hidden.
    ge(maxFeetJolt, 0.2, 'the raw feet height still steps up discontinuously');
    // Head bob at sprint moves the eye ~0.02 m per frame on its own, so the
    // budget is deliberately small but not zero.
    le(maxEyeJolt, 0.07, 'the eye never moves more than a bob-sized amount per frame');
    assert(maxEyeJolt < maxFeetJolt * 0.4, 'the eye jolt is a fraction of the feet jolt');
  });

  it('never swallows a real climb: the eye ends up on top of the flight', () => {
    const rig = makeRig(stairWorld());
    rig.controller.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });
    for (let i = 0; i < 900; i++) tick(rig, input);
    // Coast to a stop so the bob envelope decays and only eye height remains.
    for (let i = 0; i < 240; i++) tick(rig, makeInput());
    const s = rig.controller.snapshot;
    near(
      rig.object.position.y,
      s.y + s.eyeHeight,
      0.02,
      'the step offset is fully paid back once the player settles',
    );
    ge(s.y, STAIR_TOP - 0.05, 'and the player is standing on the top landing');
  });

  it('dips the head exactly once per footstep', () => {
    const world = new CollisionWorld([{ pos: [0, -1, 0], size: [400, 2, 24], mat: 'roof' }]);
    const rig = makeRig(world);
    rig.controller.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });

    // Reach full speed before counting, so the envelope is steady.
    for (let i = 0; i < 180; i++) tick(rig, input);

    let footsteps = 0;
    let troughs = 0;
    let prevPhase = rig.controller.snapshot.stridePhase;
    let prevBob = -Math.cos(prevPhase * 2);
    let prevSlope = 0;

    for (let i = 0; i < 1800; i++) {
      rig.controller.step(input, DT);
      for (const event of rig.controller.events) {
        if (event.type === 'footstep') footsteps += 1;
        rig.camera.onEvent(event);
      }
      rig.controller.events.length = 0;
      const s = rig.controller.snapshot;
      rig.camera.update(s, DT);

      const bob = -Math.cos(s.stridePhase * 2);
      const slope = bob - prevBob;
      // A trough is a sign change from falling to rising.
      if (prevSlope < 0 && slope >= 0) troughs += 1;
      prevSlope = slope;
      prevBob = bob;
      prevPhase = s.stridePhase;
    }

    ge(footsteps, 20, 'the run produced a meaningful number of footsteps');
    assert(
      Math.abs(footsteps - troughs) <= 1,
      `one vertical dip per footstep (steps=${footsteps}, dips=${troughs})`,
    );
    assert(prevPhase > 0, 'the gait phase advanced');
  });

  it('locks the dip to the footfall, not to some offset multiple of it', () => {
    const world = new CollisionWorld([{ pos: [0, -1, 0], size: [400, 2, 24], mat: 'roof' }]);
    const rig = makeRig(world);
    rig.controller.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });
    for (let i = 0; i < 180; i++) tick(rig, input);

    let worst = 0;
    let checked = 0;
    for (let i = 0; i < 1200; i++) {
      rig.controller.step(input, DT);
      let stepped = false;
      for (const event of rig.controller.events) {
        if (event.type === 'footstep') stepped = true;
        rig.camera.onEvent(event);
      }
      rig.controller.events.length = 0;
      const s = rig.controller.snapshot;
      rig.camera.update(s, DT);
      if (stepped) {
        // -cos(2*phase) must be at its trough (-1) when the step fires.
        worst = Math.max(worst, -Math.cos(s.stridePhase * 2) + 1);
        checked += 1;
      }
    }
    ge(checked, 10, 'footsteps were sampled');
    le(worst, 0.06, 'the bob is within a few percent of its trough on every footfall');
  });

  it('freezes the gait phase in the air and resumes it on landing', () => {
    const world = new CollisionWorld([{ pos: [0, -1, 0], size: [400, 2, 24], mat: 'roof' }]);
    const rig = makeRig(world);
    rig.controller.respawn(0, 0, 0, YAW_X);
    for (let i = 0; i < 180; i++) tick(rig, makeInput({ forward: true, sprint: true }));

    tick(rig, makeInput({ forward: true, sprint: true, jump: true, jumpPressed: true }));
    const airPhase = rig.controller.snapshot.stridePhase;
    for (let i = 0; i < 20; i++) tick(rig, makeInput({ forward: true, sprint: true, jump: true }));
    assert(!rig.controller.snapshot.grounded, 'still airborne');
    near(rig.controller.snapshot.stridePhase, airPhase, 1e-9, 'the phase is frozen mid-flight');

    for (let i = 0; i < 200; i++) tick(rig, makeInput({ forward: true, sprint: true }));
    assert(rig.controller.snapshot.grounded, 'landed again');
    ge(rig.controller.snapshot.stridePhase, airPhase + 1, 'and the stride picked back up');
  });

  it('eases the landing dip in from zero instead of popping the eye', () => {
    const world = new CollisionWorld([{ pos: [0, -1, 0], size: [60, 2, 60], mat: 'roof' }]);
    const rig = makeRig(world);
    // Drop 9 m: a hard landing, which is where a one-frame pop showed worst.
    rig.controller.respawn(0, 9, 0, YAW_X);

    let landFrame = -1;
    let offsetOnLandFrame = 0;
    let deepest = 0;
    let deepestFrame = -1;

    for (let i = 0; i < 400; i++) {
      rig.controller.step(makeInput(), DT);
      let landed = false;
      for (const event of rig.controller.events) {
        if (event.type === 'land') landed = true;
        rig.camera.onEvent(event);
      }
      rig.controller.events.length = 0;
      const s = rig.controller.snapshot;
      rig.camera.update(s, DT);

      const offset = rig.object.position.y - (s.y + s.eyeHeight);
      if (landed && landFrame < 0) {
        landFrame = i;
        offsetOnLandFrame = offset;
      }
      if (landFrame >= 0 && offset < deepest) {
        deepest = offset;
        deepestFrame = i;
      }
    }

    assert(landFrame >= 0, 'the drop produced a land event');
    // The whole point of the impulse form: the landing frame shows the dip
    // just beginning rather than already arrived. Setting `dip = amount`
    // directly - the old behaviour - put 100% of it on this one frame.
    le(
      Math.abs(offsetOnLandFrame),
      Math.abs(deepest) * 0.35,
      'the landing frame shows the start of the dip, not the whole of it',
    );
    le(deepest, -0.12, 'a 9 m drop still dips the head hard');
    ge(deepest, -(LAND_DIP_MAX + 0.01), 'but never deeper than the cap');
    // Critically damped: the peak of an impulse response lands at t = 1/w.
    const peakSeconds = (deepestFrame - landFrame) * DT;
    ge(peakSeconds, 0.04, 'the dip takes several frames to reach its peak');
    le(peakSeconds, 0.18, 'and recovers promptly afterwards');
    near(
      rig.object.position.y,
      rig.controller.snapshot.y + rig.controller.snapshot.eyeHeight,
      0.01,
      'and it fully recovers',
    );
  });

  it('reacts to take-off, not only to landing', () => {
    const world = new CollisionWorld([{ pos: [0, -1, 0], size: [400, 2, 24], mat: 'roof' }]);
    const rig = makeRig(world);
    rig.controller.respawn(0, 0, 0, YAW_X);
    for (let i = 0; i < 180; i++) tick(rig, makeInput({ forward: true, sprint: true }));

    // Offset = how far the camera sits from the neutral eye position.
    const neutral = () => {
      const s = rig.controller.snapshot;
      return rig.object.position.y - (s.y + s.eyeHeight);
    };
    const before = neutral();
    tick(rig, makeInput({ forward: true, sprint: true, jump: true, jumpPressed: true }));
    let peak = neutral();
    for (let i = 0; i < 12; i++) {
      tick(rig, makeInput({ forward: true, sprint: true, jump: true }));
      peak = Math.max(peak, neutral());
    }
    ge(peak - before, 0.01, 'the eye surges upward as the legs extend');
    le(peak - before, 0.08, 'but only by a fraction of the jump itself');

    // And it settles back: by mid-flight the lurch is over.
    for (let i = 0; i < 40; i++) tick(rig, makeInput({ forward: true, sprint: true, jump: true }));
    le(Math.abs(neutral()), 0.02, 'the take-off lurch is finished well before the apex');
  });

  it('respects the camera-motion setting but keeps step smoothing', () => {
    const rig = makeRig(stairWorld());
    rig.camera.setMotionScale(0);
    rig.controller.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });

    let maxEyeJolt = 0;
    let prevEye = rig.object.position.y;
    let maxBobDeviation = 0;
    for (let i = 0; i < 900; i++) {
      const s = tick(rig, input);
      const eye = rig.object.position.y;
      if (s.x > 2 && s.x < 20) {
        // Flat ground, motion off: the eye must be exactly at eye height.
        maxBobDeviation = Math.max(maxBobDeviation, Math.abs(eye - (s.y + s.eyeHeight)));
      }
      if (s.x > 20) maxEyeJolt = Math.max(maxEyeJolt, Math.abs(eye - prevEye));
      prevEye = eye;
    }
    le(maxBobDeviation, 1e-9, 'motion scale 0 removes the bob entirely');
    le(maxEyeJolt, 0.05, 'yet the step-up is still smoothed, because jolts are not "motion"');
  });

  it('a respawn clears the step offset and the dip', () => {
    const rig = makeRig(stairWorld());
    rig.controller.respawn(0, 0, 0, YAW_X);
    const input = makeInput({ forward: true, sprint: true });
    for (let i = 0; i < 400; i++) tick(rig, input);
    rig.controller.respawn(0, 0, 0, YAW_X);
    for (const event of rig.controller.events) rig.camera.onEvent(event);
    rig.controller.events.length = 0;
    rig.camera.update(rig.controller.snapshot, DT);
    const s = rig.controller.snapshot;
    near(
      rig.object.position.y,
      s.y + s.eyeHeight,
      1e-6,
      'the first frame after a respawn is exactly at eye height',
    );
    near(s.stridePhase, 0, 1e-9, 'and the gait phase restarts');
  });

  it('survives a huge frame delta without ringing', () => {
    const world = new CollisionWorld([{ pos: [0, -1, 0], size: [60, 2, 60], mat: 'roof' }]);
    const rig = makeRig(world);
    rig.controller.respawn(0, 6, 0, YAW_X);
    for (let i = 0; i < 200; i++) rig.controller.step(makeInput(), DT);
    for (const event of rig.controller.events) rig.camera.onEvent(event);
    rig.controller.events.length = 0;
    // One pathological 2 s frame. Frame deltas are clamped to MAX_UPDATE_DT,
    // so this advances 0.1 s of camera state - the point is that it must not
    // ring or explode, not that it fast-forwards.
    rig.camera.update(rig.controller.snapshot, 2.0);
    assert(Number.isFinite(rig.object.position.y), 'no NaN after a 2 s frame');
    for (let i = 0; i < 120; i++) rig.camera.update(rig.controller.snapshot, DT);
    const s = rig.controller.snapshot;
    le(
      Math.abs(rig.object.position.y - (s.y + s.eyeHeight)),
      0.05,
      'and the rig is back at rest rather than oscillating',
    );
    le(Math.abs(EYE_HEIGHT_STAND - s.eyeHeight), 1e-6, 'standing eye height is unchanged');
    ge(JUMP_SPEED, 0, 'constants import cleanly');
    le(STEP_HEIGHT, 1, 'step height is a sane bound for the accumulator');
  });
});

finishTests('camera.test.mjs');
