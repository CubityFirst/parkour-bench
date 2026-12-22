import { describe, expect, it } from 'vitest';
import { createWallContact, ParkourSystem } from '../../src/player/ParkourSystem';
import { createPlayerConfig } from '../../src/player/PlayerConfig';
import { ColliderFlags } from '../../src/world/types';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, buildWorld, Sim, slab } from '../support/TestWorld';

const SPRINT: Keys = { moveZ: 1, sprint: true };
const MAX_PENETRATION = 1e-4;

/**
 * Two roofs at y = 0 separated by a gap, run toward -Z:
 * roof A covers z >= 0, roof B covers z <= -gap. `side` +1 puts a wall along the
 * player's right (+X), -1 along the left; 0 leaves the gap bare.
 */
function gapWorld(gap: number, side: -1 | 0 | 1, wallFrom = 3, wallTo = -gap - 1): ColliderSpec[] {
  const parts = [slab(-6, 0, 6, 14, 0, 4), slab(-6, -gap - 30, 6, -gap, 0, 4)];
  if (side !== 0) {
    // The wall face is 1.0 m from the centre line the player runs along.
    const near = side * 1.0;
    const far = side * 1.6;
    parts.push(box(Math.min(near, far), -4, wallTo, Math.max(near, far), 6, wallFrom));
  }
  return parts;
}

/** Sprints toward -Z from z = 10, jumps at the roof edge and keeps sprinting. */
function runAndJump(world: ColliderSpec[], x: number, extra: Keys = {}, config = {}): Sim {
  const sim = new Sim(world, { spawn: { x, z: 10 }, config });
  sim.runUntil((s) => s.state.position.z <= 0.15, SPRINT, 5);
  sim.step({ ...SPRINT, ...extra, jump: true });
  return sim;
}

describe('wall run', () => {
  it.each([
    ['right', 1],
    ['left', -1],
  ] as const)('crosses a 12 m gap along a wall on the %s', (_name, side) => {
    const sim = runAndJump(gapWorld(12, side), side * 0.5);
    const seen = { started: false, lowest: Infinity };
    const landed = sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 6, () => {
      const state = sim.state;
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
      seen.lowest = Math.min(seen.lowest, state.position.y);
      if (state.mode === 'wallrun') {
        seen.started = true;
        expect(state.wallSide).toBe(side);
        // Outward normal points from the wall to the player.
        expect(state.wallNormal.x).toBe(-side);
        expect(Math.abs(state.wallNormal.z)).toBe(0);
        expect(Math.abs(state.velocity.x)).toBe(0);
        expect(-state.velocity.z).toBeGreaterThan(8.5);
      }
    });
    expect(landed).toBe(true);
    expect(seen.started).toBe(true);
    expect(sim.eventsOf('wallRunStart')).toEqual([{ type: 'wallRunStart', side }]);
    expect(sim.count('wallRunEnd')).toBe(1);
    // Landed on the far roof, never dipping below it.
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.position.z).toBeLessThan(-12);
    expect(seen.lowest).toBeGreaterThanOrEqual(0);
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.wallSide).toBe(0);
  });

  it('cannot cross the same 12 m gap without the wall', () => {
    const sim = runAndJump(gapWorld(12, 0), 0.5);
    sim.run(4, { ...SPRINT, jump: true });
    expect(sim.count('wallRunStart')).toBe(0);
    expect(sim.state.position.y).toBeLessThan(-20);

    // Not even at full flow speed.
    const fast = new Sim(gapWorld(12, 0), { spawn: { x: 0.5, z: 10 } });
    fast.state.flow = 1;
    fast.state.velocity.set(0, 0, -10.5);
    fast.runUntil((s) => s.state.position.z <= 0.15, SPRINT, 5);
    fast.step({ ...SPRINT, jump: true });
    fast.run(4, { ...SPRINT, jump: true });
    expect(fast.state.position.y).toBeLessThan(-20);
  });

  it('holds the body at a constant small gap from the wall with a shallow arc', () => {
    const sim = runAndJump(gapWorld(40, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    const startY = sim.state.position.y;
    const startZ = sim.state.position.z;
    let highest = startY;
    let previousX = sim.state.position.x;
    let settled = false;
    sim.runUntil((s) => s.state.mode !== 'wallrun', { ...SPRINT, jump: true }, 4, () => {
      const state = sim.state;
      if (state.mode !== 'wallrun') return;
      highest = Math.max(highest, state.position.y);
      // Approaches the wall monotonically and then stays put: no jitter.
      expect(state.position.x).toBeGreaterThanOrEqual(previousX - 1e-12);
      previousX = state.position.x;
      const gap = 1.0 - (state.position.x + 0.3);
      expect(gap).toBeGreaterThan(0.05);
      if (state.modeTime > 0.5) {
        settled = true;
        expect(gap).toBeCloseTo(0.06, 2);
      }
    });
    expect(settled).toBe(true);
    // A shallow arc: rises a little, then comes back down as gravity ramps in.
    expect(highest - startY).toBeGreaterThan(0.4);
    expect(highest - startY).toBeLessThan(0.9);
    expect(sim.state.position.y).toBeLessThan(highest - 0.5);
    expect(startZ - sim.state.position.z).toBeGreaterThan(13);
  });

  it.each([0.02, 0.1, 0.25, 0.4])('holds back a leap asked for %f s into a run until the run has gone somewhere', (early) => {
    // Regression: a second press right after the take-off (a double tap, or a jump pressed early
    // and again at the edge) leapt off at once and dropped the player into the gap the wall crosses.
    const sim = runAndJump(gapWorld(12, 1), 0.5);
    expect(sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1)).toBe(true);
    const attached = sim.time;
    sim.run(early, SPRINT);
    sim.step({ ...SPRINT, jump: true });
    // Nothing yet: still on the wall, the request is waiting.
    expect(sim.state.mode).toBe('wallrun');
    expect(sim.count('jump')).toBe(1);
    expect(sim.runUntil((s) => s.count('jump') === 2, SPRINT, 1)).toBe(true);
    expect(sim.eventsOf('jump').at(-1)).toEqual({ type: 'jump', kind: 'wall' });
    expect(sim.time - attached).toBeGreaterThanOrEqual(sim.config.wallJumpMinTime - 1e-9);
    expect(sim.time - attached).toBeLessThan(sim.config.wallJumpMinTime + 0.03);
    // And from there the leap makes it across a gap no jump can cross.
    expect(sim.runUntil((s) => s.state.grounded, SPRINT, 4)).toBe(true);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.position.z).toBeLessThan(-12);
    expect(sim.count('mantleStart')).toBe(0);
  });

  it('leaps off the wall at once when asked later in the run', () => {
    const sim = runAndJump(gapWorld(13, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.run(sim.config.wallJumpMinTime + 0.05, SPRINT);
    expect(sim.state.mode).toBe('wallrun');
    sim.step({ ...SPRINT, jump: true });
    expect(sim.state.mode).toBe('air');
    expect(sim.eventsOf('jump').at(-1)).toEqual({ type: 'jump', kind: 'wall' });
  });

  it('ends after wallRunMaxTime with a forgiving wall-jump window', () => {
    const sim = runAndJump(gapWorld(60, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    const started = sim.time;
    sim.runUntil((s) => s.state.mode !== 'wallrun', { ...SPRINT, jump: true }, 4);
    expect(sim.time - started).toBeGreaterThan(1.7 - 0.02);
    expect(sim.time - started).toBeLessThan(1.7 + 0.03);
    expect(sim.eventsOf('wallRunEnd')).toEqual([{ type: 'wallRunEnd', jumped: false }]);
    expect(sim.state.mode).toBe('air');

    // A jump pressed 0.1 s after the run timed out still pushes off the wall.
    sim.run(0.1, SPRINT);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.eventsOf('jump').at(-1)).toEqual({ type: 'jump', kind: 'wall' });
    expect(sim.state.velocity.y).toBeGreaterThan(7.5);
    // (Holding forward along the wall already bends a little of the push into the run direction.)
    expect(sim.state.velocity.x).toBeCloseTo(-5.6, 1);
  });

  it('forgets the wall-jump window after a moment', () => {
    const sim = runAndJump(gapWorld(60, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.runUntil((s) => s.state.mode !== 'wallrun', { ...SPRINT, jump: true }, 4);
    sim.run(0.25, SPRINT);
    const jumps = sim.count('jump');
    sim.step({ ...SPRINT, jump: true });
    sim.run(0.2, { ...SPRINT, jump: true });
    expect(sim.count('jump')).toBe(jumps);
  });

  it('wall-jumps: keeps the speed along the wall and pushes away and up', () => {
    const sim = runAndJump(gapWorld(60, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.run(0.5, SPRINT);
    expect(sim.state.mode).toBe('wallrun');
    const along = -sim.state.velocity.z;
    sim.step({ ...SPRINT, jump: true });
    expect(sim.state.mode).toBe('air');
    expect(sim.eventsOf('wallRunEnd')).toEqual([{ type: 'wallRunEnd', jumped: true }]);
    expect(sim.eventsOf('jump').at(-1)).toEqual({ type: 'jump', kind: 'wall' });
    // Away from the wall (the wall is at +X), up, and still moving along it.
    expect(sim.state.velocity.x).toBeCloseTo(-5.6, 1);
    expect(sim.state.velocity.y).toBeCloseTo(7.9 - 26 / 120, 6);
    expect(-sim.state.velocity.z).toBeGreaterThan(along - 0.2);
    expect(sim.state.wallSide).toBe(0);
  });

  it('accepts a wall jump just after running off the end of the wall', () => {
    // The wall stops at z = -6, in the middle of the gap.
    const sim = runAndJump(gapWorld(40, -1, 3, -6), -0.5);
    sim.runUntil((s) => s.count('wallRunEnd') > 0, { ...SPRINT, jump: true }, 3);
    expect(sim.state.position.z).toBeLessThan(-6);
    expect(sim.state.position.z).toBeGreaterThan(-6.3);
    expect(sim.eventsOf('wallRunEnd')).toEqual([{ type: 'wallRunEnd', jumped: false }]);
    sim.run(0.08, SPRINT);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.eventsOf('jump').at(-1)).toEqual({ type: 'jump', kind: 'wall' });
    expect(sim.state.velocity.x).toBeCloseTo(5.6, 1);
  });

  it('runs seamlessly along a wall built from several boxes, stacked and side by side', () => {
    const parts = [slab(-6, 0, 6, 14, 0, 4), slab(-6, -60, 6, -14, 0, 4)];
    // Segments of different lengths, each made of two stacked boxes; some sit 3 cm proud or shy.
    let z = 3;
    let index = 0;
    while (z > -15) {
      const length = 1.3 + (index % 3) * 0.9;
      const face = 1.0 + (index % 2 === 0 ? 0 : 0.03);
      parts.push(box(face, -4, z - length, 1.6, 1.0, z));
      parts.push(box(face, 1.0, z - length, 1.6, 6, z));
      z -= length;
      index++;
    }
    const sim = runAndJump(parts, 0.5);
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 6, () => {
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.count('wallRunStart')).toBe(1);
    expect(sim.count('wallRunEnd')).toBe(1);
    expect(sim.count('bump')).toBe(0);
    expect(sim.state.position.z).toBeLessThan(-14);
    expect(sim.state.position.y).toBe(0);
  });

  it.each([0.05, 0.1, 0.15])('keeps running onto and off a panel that stands %f m proud of the wall', (proud) => {
    const parts = gapWorld(14, 1);
    parts.push(box(1.0 - proud, 0.2, -10, 1.0, 3.2, -5));
    const sim = runAndJump(parts, 0.5);
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 6, () => {
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.count('wallRunStart')).toBe(1);
    expect(sim.count('bump')).toBe(0);
    expect(sim.state.position.z).toBeLessThan(-14);
    expect(sim.state.position.y).toBe(0);
  });

  it('needs forward input, speed, a tall enough wall and a wall that allows it', () => {
    // No forward input: plain jump, no run.
    const coasting = new Sim(gapWorld(12, 1), { spawn: { x: 0.5, z: 10 } });
    coasting.runUntil((s) => s.state.position.z <= 0.15, SPRINT, 5);
    coasting.step({ jump: true });
    coasting.run(1.5, { jump: true });
    expect(coasting.count('wallRunStart')).toBe(0);

    // Too slow along the wall.
    const slow = new Sim(gapWorld(12, 1), { spawn: { x: 0.5, z: 0.6 } });
    slow.run(0.1, { moveZ: 1 });
    expect(slow.speed).toBeLessThan(4.5);
    slow.step({ moveZ: 1, jump: true });
    slow.run(0.05, { jump: true });
    expect(slow.count('wallRunStart')).toBe(0);

    // A wall flagged NoWallRun.
    const flagged = gapWorld(12, 1);
    flagged[2] = { ...flagged[2], flags: ColliderFlags.NoWallRun };
    const refused = runAndJump(flagged, 0.5);
    refused.run(2, { ...SPRINT, jump: true });
    expect(refused.count('wallRunStart')).toBe(0);

    // A 1 m parapet along the gap is too low to run on at any point of the jump.
    const low = [slab(-6, 0, 6, 14, 0, 4), slab(-6, -60, 6, -12, 0, 4), box(1.0, 0, -13, 1.6, 1.0, 3)];
    const lowRun = runAndJump(low, 0.5);
    lowRun.run(2, { ...SPRINT, jump: true });
    expect(lowRun.count('wallRunStart')).toBe(0);
  });

  it.each([0.03, 0.07, 0.1])(
    'keeps a jump pressed %f s after running off an edge beside a wall a normal jump',
    (late) => {
      // Regression: the wall used to grab the player 0.06 s after the edge, so a slightly late
      // press became a wall jump that threw the player sideways into the gap.
      const sim = new Sim(gapWorld(12, 1), { spawn: { x: 0.5, z: 10 } });
      sim.runUntil((s) => !s.state.grounded, SPRINT, 5);
      sim.run(late, SPRINT);
      expect(sim.state.mode).toBe('air');
      expect(sim.count('wallRunStart')).toBe(0);
      sim.step({ ...SPRINT, jump: true });
      expect(sim.eventsOf('jump')).toEqual([{ type: 'jump', kind: 'ground' }]);
      expect(Math.abs(sim.state.velocity.x)).toBe(0);

      // The run then starts as it does after a jump from the edge, and carries across.
      const landed = sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 6);
      expect(landed).toBe(true);
      expect(sim.eventsOf('wallRunStart')).toEqual([{ type: 'wallRunStart', side: 1 }]);
      expect(sim.count('jump')).toBe(1);
      expect(sim.state.position.y).toBe(0);
      expect(sim.state.position.z).toBeLessThan(-12);
    },
  );

  it('catches a player who runs off an edge beside a wall once the coyote window has passed', () => {
    const sim = new Sim(gapWorld(12, 1), { spawn: { x: 0.5, z: 10 } });
    sim.runUntil((s) => !s.state.grounded, SPRINT, 5);
    const leftGround = sim.time;
    expect(sim.runUntil((s) => s.state.mode === 'wallrun', SPRINT, 1)).toBe(true);
    // Not before the 0.12 s coyote window is over, and at once after it.
    expect(sim.time - leftGround).toBeGreaterThan(0.115);
    expect(sim.time - leftGround).toBeLessThan(0.135);
    expect(sim.count('jump')).toBe(0);

    // From here a jump is the leap off the wall.
    sim.run(0.55, SPRINT);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.eventsOf('jump')).toEqual([{ type: 'jump', kind: 'wall' }]);

    // Without that leap the run still crosses the gap.
    const riding = new Sim(gapWorld(12, 1), { spawn: { x: 0.5, z: 10 } });
    riding.runUntil((s) => !s.state.grounded, SPRINT, 5);
    expect(riding.runUntil((s) => s.state.grounded, SPRINT, 6)).toBe(true);
    expect(riding.state.position.y).toBe(0);
    expect(riding.state.position.z).toBeLessThan(-12);
  });

  it('starts on the lower part of a tall wall while falling past it, but not when falling too fast', () => {
    const parts = [slab(-6, 0, 6, 14, 0, 4), slab(-40, -200, 40, 0, -60, 2), box(1.0, -60, -200, 1.6, -1, 3)];
    // The wall only begins 1 m below the roof: the run starts once the body is beside it.
    const sim = runAndJump(parts, 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 3);
    expect(sim.state.mode).toBe('wallrun');
    expect(sim.state.position.y).toBeLessThan(-1.2);
    // The catch turns the fall into the usual small lift.
    expect(sim.state.velocity.y).toBe(sim.config.wallRunEntryLift);

    const falling = new Sim(parts, { spawn: { x: 0.5, y: 30, z: -20 } });
    falling.state.velocity.set(0, 0, -9);
    falling.run(4, SPRINT);
    // Passing the top of the wall at more than 16 m/s downward: no catch.
    expect(falling.count('wallRunStart')).toBe(0);
  });

  it('does not start when jumping straight at a wall', () => {
    const parts = [slab(-60, -20, 20, 20), box(-60, 0, -8.6, 10, 6, -8)];
    for (const degrees of [0, 15, 25]) {
      // Heading into the wall: 0 = head-on, 25 = still 65 degrees off the wall plane.
      const yaw = (degrees * Math.PI) / 180;
      const sim = new Sim(parts, { spawn: { z: 0, yaw } });
      sim.runUntil((s) => s.state.position.z <= -5.5, SPRINT, 5);
      sim.step({ ...SPRINT, jump: true });
      sim.run(1, { ...SPRINT, jump: true });
      expect(sim.count('wallRunStart')).toBe(0);
    }
    // From 40 degrees off head-on (50 degrees to the wall plane) the run starts.
    for (const degrees of [40, 50, 70]) {
      const yaw = (degrees * Math.PI) / 180;
      const sim = new Sim(parts, { spawn: { z: 0, yaw } });
      sim.runUntil((s) => s.state.position.z <= -6.2, SPRINT, 5);
      sim.step({ ...SPRINT, jump: true });
      sim.run(0.5, { ...SPRINT, jump: true });
      expect(sim.count('wallRunStart')).toBe(1);
      // The wall is ahead-right of a player heading toward -X: on the right.
      expect(sim.eventsOf('wallRunStart')[0].side).toBe(1);
      // The speed brought in is the speed the run works back up to.
      expect(sim.count('bump')).toBe(0);
    }
  });

  it('applies the approach-angle rule to the velocity itself', () => {
    const world = buildWorld([box(1.0, -4, -40, 1.6, 6, 40)]);
    const parkour = new ParkourSystem(world, createPlayerConfig());
    const contact = createWallContact();
    const along = (degrees: number): boolean => {
      const angle = (degrees * Math.PI) / 180;
      // Velocity at `degrees` to the wall plane, heading toward -Z and into the wall at +X.
      return parkour.findWallRun(0.5, 0, 0, 9 * Math.sin(angle), -9 * Math.cos(angle), contact);
    };
    expect(along(0)).toBe(true);
    expect(along(30)).toBe(true);
    expect(along(54)).toBe(true);
    expect(along(56)).toBe(false);
    expect(along(80)).toBe(false);
    expect(along(0)).toBe(true);
    expect([contact.normalX, contact.dirZ, contact.side]).toEqual([-1, -1, 1]);
    expect(contact.plane).toBe(1.0);
    expect(contact.gap).toBeCloseTo(0.2, 9);
    // A slightly crooked line away from the wall still catches it; a real move away does not.
    expect(parkour.findWallRun(0.5, 0, 0, -1.5, -8.8, contact)).toBe(true);
    expect(parkour.findWallRun(0.5, 0, 0, -3, -8, contact)).toBe(false);
    // The wall is caught from up to 1.1 m away (body side to wall face), and no further.
    expect(parkour.findWallRun(-0.35, 0, 0, 0, -9, contact)).toBe(true);
    expect(contact.gap).toBeCloseTo(1.05, 9);
    expect(parkour.findWallRun(-0.45, 0, 0, 0, -9, contact)).toBe(false);
  });

  it('ends when forward is released for more than 0.15 s, but tolerates a brief release', () => {
    const sim = runAndJump(gapWorld(60, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.run(0.3, SPRINT);
    sim.run(0.1, {});
    expect(sim.state.mode).toBe('wallrun');
    sim.run(0.3, SPRINT);
    expect(sim.state.mode).toBe('wallrun');
    sim.run(0.2, {});
    expect(sim.state.mode).toBe('air');
    expect(sim.eventsOf('wallRunEnd')).toEqual([{ type: 'wallRunEnd', jumped: false }]);
  });

  it('ends when the player looks back, more than about 100 degrees from the run', () => {
    const sim = runAndJump(gapWorld(60, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    // Looking 80 degrees away (toward the open side) is fine.
    sim.run(0.3, { ...SPRINT, yaw: (80 * Math.PI) / 180 });
    expect(sim.state.mode).toBe('wallrun');
    sim.run(0.05, { ...SPRINT, yaw: (115 * Math.PI) / 180 });
    expect(sim.state.mode).toBe('air');
  });

  it('ends on touching the ground and reports the landing', () => {
    // A floor 0.6 m below the roofs runs under the whole wall.
    const parts = [...gapWorld(30, 1), slab(-6, -30, 6, 0, -0.6, 2)];
    const sim = runAndJump(parts, 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 4);
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.position.y).toBeCloseTo(-0.6, 9);
    expect(sim.eventsOf('wallRunEnd')).toEqual([{ type: 'wallRunEnd', jumped: false }]);
    expect(sim.count('land')).toBe(1);
  });

  it('emits footsteps while running on the wall', () => {
    const sim = runAndJump(gapWorld(60, 1), 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.clearEvents();
    sim.run(1, { ...SPRINT, jump: true });
    expect(sim.count('footstep')).toBeGreaterThan(2);
  });
});

describe('wall-run exploits', () => {
  it('cannot re-attach to the same wall until the feet touch the ground', () => {
    // A long wall on the right above a floor 12 m down.
    const parts = [slab(-6, 0, 6, 14, 0, 4), slab(-40, -200, 40, 0, -12, 2), box(1.0, -14, -200, 1.6, 12, 3)];
    const sim = runAndJump(parts, 0.5);
    sim.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    sim.run(0.6, SPRINT);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.state.mode).toBe('air');
    // Steer straight back into the wall and keep pushing along it all the way down.
    let closest = Infinity;
    sim.runUntil((s) => s.state.grounded, { moveZ: 1, moveX: 1, sprint: true, jump: true }, 6, () => {
      closest = Math.min(closest, 1.0 - (sim.state.position.x + 0.3));
      expect(sim.state.mode).not.toBe('wallrun');
    });
    // The test is only meaningful if the player really got back to the wall in the air.
    expect(closest).toBeLessThan(0.3);
    expect(sim.count('wallRunStart')).toBe(1);
    expect(sim.state.position.y).toBe(-12);

    // Timing out (instead of jumping) locks the wall just the same.
    const timedOut = runAndJump(parts, 0.5);
    timedOut.runUntil((s) => s.state.mode === 'wallrun', { ...SPRINT, jump: true }, 1);
    timedOut.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 6);
    expect(timedOut.count('wallRunStart')).toBe(1);

    // After touching the ground the wall can be used again.
    sim.runUntil((s) => s.speed > 8.9 && 1.0 - (s.state.position.x + 0.3) < 0.3, { ...SPRINT, moveX: 0.3 }, 3);
    sim.step({ ...SPRINT, jump: true });
    sim.run(0.3, { ...SPRINT, jump: true });
    expect(sim.count('wallRunStart')).toBe(2);
  });

  it('cannot climb indefinitely by alternating between two facing walls', () => {
    // A 3 m wide shaft, 300 m tall, over a floor.
    const shaft = [
      slab(-40, -400, 40, 40, 0, 2),
      box(1.5, 0, -400, 2.2, 300, 30),
      box(-2.2, 0, -400, -1.5, 300, 30),
    ];
    let overallHighest = 0;
    // Bots that differ in how long they stay on each wall before jumping to the other one.
    for (const holdTime of [0.02, 0.1, 0.25, 0.5, 0.9, 1.3, 5]) {
      for (const steerAcross of [0, 1]) {
        const sim = new Sim(shaft, { spawn: { x: 1.0, z: 20 } });
        sim.runUntil((s) => s.speed >= 9, SPRINT, 2);
        sim.step({ ...SPRINT, jump: true });
        let highest = 0;
        let lastWallSide = 0;
        const landed = sim.runUntil(
          (s) => s.state.grounded,
          (s) => {
            const state = s.state;
            if (state.mode === 'wallrun') lastWallSide = state.wallSide;
            // Press jump (a fresh edge each time) once the hold time on the wall is over.
            const wantJump = state.mode === 'wallrun' && state.modeTime >= holdTime;
            // After leaving a wall on the right (+X), steer toward the left wall, and vice versa.
            const steer = state.mode === 'air' && steerAcross === 1 ? -lastWallSide * 0.5 : 0;
            return { moveZ: 1, moveX: steer, sprint: true, jump: wantJump };
          },
          30,
          () => {
            highest = Math.max(highest, sim.state.position.y);
            expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
          },
        );
        expect(landed).toBe(true);
        expect(sim.count('wallRunStart')).toBeLessThanOrEqual(3);
        overallHighest = Math.max(overallHighest, highest);
      }
    }
    // Three chained runs and jumps gain a few metres, never more.
    expect(overallHighest).toBeGreaterThan(2);
    expect(overallHighest).toBeLessThan(9);
  });

  it('makes every consecutive run without touching the ground shorter', () => {
    const shaft = [
      slab(-40, -400, 40, 40, -150, 2),
      slab(-3, 10, 3, 40, 0, 2),
      box(1.5, -150, -400, 2.2, 300, 30),
      box(-2.2, -150, -400, -1.5, 300, 30),
    ];
    const sim = new Sim(shaft, { spawn: { x: 1.0, z: 20 } });
    sim.runUntil((s) => s.state.position.z <= 10.2, SPRINT, 3);
    sim.step({ ...SPRINT, jump: true });
    const durations: number[] = [];
    let runStart = -1;
    let lastWallSide = 0;
    sim.runUntil(
      (s) => s.state.grounded,
      (s) => {
        const state = s.state;
        if (state.mode === 'wallrun') lastWallSide = state.wallSide;
        // Jump to the other wall only in the forgiving window after each run timed out.
        const justEnded = state.mode === 'air' && runStart < 0 && durations.length > 0 && state.modeTime < 0.05;
        return { moveZ: 1, moveX: state.mode === 'air' ? -lastWallSide * 0.4 : 0, sprint: true, jump: justEnded };
      },
      30,
      () => {
        const state = sim.state;
        if (state.mode === 'wallrun' && runStart < 0) runStart = sim.time;
        if (state.mode !== 'wallrun' && runStart >= 0) {
          durations.push(sim.time - runStart);
          runStart = -1;
        }
      },
    );
    expect(durations).toHaveLength(3);
    expect(durations[0]).toBeCloseTo(1.7, 1);
    expect(durations[1]).toBeCloseTo(1.7 * 0.7, 1);
    expect(durations[2]).toBeCloseTo(1.7 * 0.49, 1);
    expect(sim.count('wallRunStart')).toBe(3);
  });
});
