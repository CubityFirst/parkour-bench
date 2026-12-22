import { describe, expect, it } from 'vitest';
import { PlayerPhysics } from '../src/player/PlayerPhysics';
import { TUNING } from '../src/player/tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { FLOOR, makeColliders, Sandbox, STEP, type BoxSpec } from './harness';

const { radius, stepHeight, standHeight, slideHeight } = TUNING.body;

function bodyIn(specs: BoxSpec[], x = 0, y = 0, z = 0): PlayerPhysics {
  const body = new PlayerPhysics(new CollisionWorld(makeColliders(specs)));
  body.teleport(x, y, z);
  return body;
}

describe('collision at high speed', () => {
  it.each([5, 15, 30, 48, 60])('does not fall through a thin floor at %i m/s', (speed) => {
    for (let offset = 0; offset < 1; offset += 0.13) {
      const body = bodyIn([{ y0: -0.15, y1: 0, w: 20, d: 20 }], 0, 8 + offset);
      body.velocity.y = -speed;
      for (let i = 0; i < 400 && !body.grounded; i++) body.move(STEP, false);
      expect(body.position.y).toBe(0);
      expect(body.landingSpeed).toBeCloseTo(speed);
    }
  });

  it.each([10, 25, 60])('does not pass a 15 cm wall at %i m/s, whatever the angle', (speed) => {
    for (const angle of [0, 0.3, 0.8, 1.2, 1.5]) {
      for (const yaw of [0, 0.4, -0.9]) {
        const body = bodyIn([FLOOR, { z: -4, y1: 6, w: 300, d: 0.15, yaw }]);
        const wallSide = (): number => Math.sin(yaw) * body.position.x + Math.cos(yaw) * (body.position.z + 4);
        for (let i = 0; i < 240; i++) {
          body.velocity.x = Math.sin(angle) * speed;
          body.velocity.z = -Math.cos(angle) * speed;
          body.move(STEP, true);
          expect(wallSide()).toBeGreaterThan(radius);
        }
      }
    }
  });

  it('stays outside in a corner of two walls', () => {
    const body = bodyIn([FLOOR, { z: -4, y1: 6, w: 20, d: 0.3 }, { x: 4, y1: 6, w: 0.3, d: 20 }]);
    for (let i = 0; i < 300; i++) {
      body.velocity.x = 20;
      body.velocity.z = -20;
      body.move(STEP, true);
    }
    expect(body.position.x).toBeLessThan(4 - 0.15 - radius + 0.01);
    expect(body.position.z).toBeGreaterThan(-4 + 0.15 + radius - 0.01);
  });
});

describe('walls', () => {
  it('stops the part of the velocity that points into the wall and keeps the rest', () => {
    const body = bodyIn([FLOOR, { z: -2, y1: 4, w: 100, d: 1 }], 0, 0, -1);
    body.velocity.x = 6;
    body.velocity.z = -6;
    for (let i = 0; i < 30; i++) body.move(STEP, true);
    expect(body.hitWall || body.velocity.z === 0).toBe(true);
    expect(body.velocity.x).toBeCloseTo(6);
    expect(body.velocity.z).toBeCloseTo(0);
  });

  it('lets a runner brush along a wall at full speed, but not slide sideways when pushing into it', () => {
    const speedAt = (degreesIntoWall: number): number => {
      const box = new Sandbox([FLOOR, { z: -10, y1: 4, w: 400, d: 1 }]).place(0, 0, -6);
      return box.sprint(-((90 - degreesIntoWall) * Math.PI) / 180).run(3).player.speed;
    };
    expect(speedAt(15)).toBeGreaterThan(9);
    expect(speedAt(40)).toBeGreaterThan(9);
    expect(speedAt(80)).toBeLessThan(2.5);
    expect(speedAt(90)).toBeLessThan(0.5);
  });

  it('steers a shoulder around a corner that it would only graze', () => {
    for (const side of [-1, 1]) {
      // The corner overlaps the body by 20 cm.
      const box = new Sandbox([FLOOR, { x: side * (1 + radius - 0.2), z: -12, y1: 3, w: 2, d: 2 }]);
      let slowest = Infinity;
      box.sprint().run(0.8);
      box.run(1, () => (slowest = Math.min(slowest, box.player.speed)));
      expect(box.player.position.z).toBeLessThan(-14);
      expect(slowest).toBeGreaterThan(9);
    }
  });
});

describe('steps, ramps and ceilings', () => {
  it('walks over steps up to the step height and is stopped by anything higher', () => {
    const climb = (height: number): Sandbox =>
      new Sandbox([FLOOR, { z: -10, y1: height, w: 6, d: 6 }]).sprint().run(1.35);
    expect(climb(stepHeight - 0.02).player.position.y).toBeCloseTo(stepHeight - 0.02);
    expect(climb(stepHeight - 0.02).player.speed).toBeGreaterThan(9);
    expect(climb(stepHeight - 0.02).count('step')).toBe(1);
    expect(climb(stepHeight + 0.05).count('vault')).toBe(1);
    expect(climb(TUNING.stumble.maxHeight + 0.05).player.position.y).toBe(0);
  });

  it('does not step up where there is no headroom', () => {
    const box = new Sandbox([FLOOR, { z: -10, y1: 0.3, w: 6, d: 6 }, { z: -10, y0: 1.9, y1: 3, w: 6, d: 6 }]);
    box.sprint().run(2);
    expect(box.player.position.y).toBe(0);
    expect(box.player.position.z).toBeGreaterThan(-7);
  });

  it('stays on the ground running up and down a ramp', () => {
    const ramp = { z: -12, y1: 1.6, yLow: 0, w: 5, d: 8 };
    const box = new Sandbox([FLOOR, ramp, { z: -20, y1: 1.6, w: 5, d: 8 }]);
    const stayGrounded = (): void => expect(box.player.state).toBe('ground');
    box.sprint().run(1.9, stayGrounded);
    expect(box.player.position.y).toBeCloseTo(1.6);
    expect(box.player.speed).toBeGreaterThan(9);
    box.sprint(Math.PI).run(2.4, stayGrounded);
    expect(box.player.position.y).toBe(0);
  });

  it('gets onto a ramp from the side without ending up inside it', () => {
    // The sandbox itself checks that the body is never inside a collider.
    for (const z of [-9.8, -11, -12, -13, -14.2]) {
      for (let takeOff = -4.5; takeOff < -2; takeOff += 0.1) {
        const box = new Sandbox([FLOOR, { z: -12, y1: 1.15, yLow: 0, w: 4.4, d: 4.8 }]).place(-9, 0, z);
        box.sprint(-Math.PI / 2).until(() => box.player.position.x > takeOff, 1.5);
        box.hold({ jumpHeld: true }).run(0.5);
      }
    }
  });

  it('bumps the head on a low ceiling and comes down again', () => {
    const box = new Sandbox([FLOOR, { y0: standHeight + 0.4, y1: 4, w: 50, d: 50 }]);
    box.sprint().run(0.5).hold({ jumpHeld: true }).step();
    let peak = 0;
    box.run(1, () => (peak = Math.max(peak, box.player.position.y)));
    expect(peak).toBeCloseTo(0.4);
    expect(box.player.state).toBe('ground');
  });

  it('keeps a slide going under a ceiling that is lower than a standing runner', () => {
    const box = new Sandbox([FLOOR, { z: -20, y0: slideHeight + 0.1, y1: 2, w: 8, d: 6 }]);
    box.sprint().until(() => box.player.position.z < -13);
    box.hold({ crouchHeld: true }).run(0.4).hold({ crouchHeld: false });
    expect(box.until(() => box.player.position.z < -24, 3)).toBe(true);
  });
});

describe('frame rate independence', () => {
  /** Feeds irregular frames through an accumulator, the way the game loop does. */
  function jumpWithFrames(frameTime: (frame: number) => number): { apex: number; airTime: number; distance: number } {
    const box = new Sandbox([FLOOR]).sprint().run(1.5).hold({ jumpHeld: true });
    const startZ = box.player.position.z;
    let accumulator = 0;
    let apex = 0;
    let airTime = 0;
    for (let frame = 0; frame < 5000; frame++) {
      accumulator += Math.min(frameTime(frame), 0.1);
      while (accumulator >= STEP) {
        accumulator -= STEP;
        box.step();
        apex = Math.max(apex, box.player.position.y);
        if (box.count('land') > 0) return { apex, airTime, distance: startZ - box.player.position.z };
        airTime += STEP;
      }
    }
    throw new Error('never landed');
  }

  it('gives the same jump at 24, 60, 144 and 500 frames per second and with stutter', () => {
    const reference = jumpWithFrames(() => STEP);
    expect(reference.apex).toBeGreaterThan(1.3);
    const pacings = [
      () => 1 / 24,
      () => 1 / 60,
      () => 1 / 144,
      () => 1 / 500,
      (frame: number) => (frame % 7 === 0 ? 0.093 : 0.004 + (frame % 5) * 0.0031),
    ];
    for (const pacing of pacings) expect(jumpWithFrames(pacing)).toEqual(reference);
  });
});
