import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { ColliderFlags } from '../../src/world/types';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';

const FLOOR = slab(-200, -200, 200, 200);
const SPRINT: Keys = { moveZ: 1, sprint: true };
const MAX_PENETRATION = 1e-4;

/** An obstacle across the path toward -Z whose front face is at z = -10. */
function obstacle(height: number, depth: number, flags = 0): ColliderSpec {
  return box(-30, 0, -10 - depth, 30, height, -10, flags);
}

/** Sprints toward -Z from the origin until `z`, then holds the interact key for one tick. */
function sprintAndInteract(world: ColliderSpec[], z: number, keys: Keys = SPRINT): Sim {
  const sim = new Sim(world);
  sim.runUntil((s) => s.state.position.z <= z, keys, 5);
  sim.step({ ...keys, interact: true });
  return sim;
}

/** Runs until the current vault / mantle is over, checking the body never clips. Returns the highest feet position. */
function finishAction(sim: Sim, keys: Keys = SPRINT): number {
  let highest = sim.state.position.y;
  let previousProgress = 0;
  const done = sim.runUntil((s) => s.state.mode !== 'vault' && s.state.mode !== 'mantle', keys, 3, () => {
    const state = sim.state;
    expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    highest = Math.max(highest, state.position.y);
    if (state.mode === 'vault' || state.mode === 'mantle') {
      expect(state.actionProgress).toBeGreaterThan(previousProgress);
      expect(state.actionProgress).toBeLessThanOrEqual(1);
      previousProgress = state.actionProgress;
      expect(state.grounded).toBe(false);
    }
  });
  expect(done).toBe(true);
  return highest;
}

describe('vault', () => {
  it('goes over a 1.0 m high, 0.8 m deep box at sprint speed and keeps the speed', () => {
    const world = [FLOOR, obstacle(1.0, 0.8)];
    const sim = sprintAndInteract(world, -8.6);
    const entrySpeed = sim.speed;
    expect(entrySpeed).toBeGreaterThan(8.9);
    expect(sim.state.mode).toBe('vault');
    const start = sim.eventsOf('vaultStart')[0];
    expect(start.kind).toBe('over');
    expect(start.duration).toBeGreaterThan(0.15);
    expect(start.duration).toBeLessThan(0.55);
    const startTime = sim.time;
    const startZ = sim.state.position.z;

    const highest = finishAction(sim);
    expect(highest).toBeGreaterThan(1.0);
    expect(highest).toBeLessThan(1.1);
    expect(sim.count('vaultEnd')).toBe(1);
    // Behind the box, on the ground, still running.
    expect(sim.state.position.z).toBeLessThan(-10.8 - 0.3);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.grounded).toBe(true);
    expect(sim.state.height).toBe(1.8);
    expect(sim.speed).toBeGreaterThanOrEqual(entrySpeed * 0.9);
    expect(Math.abs(sim.state.velocity.x)).toBeLessThan(1e-9);
    // The move takes about as long as running the same distance would.
    const elapsed = sim.time - startTime;
    const distance = startZ - sim.state.position.z;
    expect(distance / elapsed).toBeGreaterThan(entrySpeed * 0.85);
    expect(elapsed).toBeCloseTo(start.duration, 1);

    sim.run(0.3, SPRINT);
    expect(sim.speed).toBeGreaterThanOrEqual(entrySpeed * 0.95);
    expect(sim.state.eyeHeight).toBeCloseTo(1.62, 1);
    expect(sim.count('bump')).toBe(0);
  });

  it('reports what the interact key would do', () => {
    const sim = new Sim([FLOOR, obstacle(1.0, 0.8), box(20, 0, -10, 26, 2.0, 0), box(-26, 0, -10, -20, 5, 0)]);
    sim.step({});
    expect(sim.state.context).toBe('none');
    // Standing in front of the box, looking at it.
    sim.respawn({ z: -9.2 });
    sim.step({});
    expect(sim.state.context).toBe('vault');
    // Looking away from it.
    sim.step({ yaw: Math.PI });
    expect(sim.state.context).toBe('none');
    // In front of a 2 m wall (top within reach): climb.
    sim.respawn({ x: 19.4, z: -5, yaw: -Math.PI / 2 });
    sim.step({});
    expect(sim.state.context).toBe('climb');
    // In front of a 5 m wall: nothing.
    sim.respawn({ x: -19.4, z: -5, yaw: Math.PI / 2 });
    sim.step({});
    expect(sim.state.context).toBe('none');
  });

  it('extends its reach with speed and buffers an early key press', () => {
    const world = [FLOOR, obstacle(1.0, 0.8)];
    // Front of the body 2.5 m from the box: out of reach even at a sprint.
    const far = sprintAndInteract(world, -7.2);
    expect(far.state.mode).toBe('ground');
    far.run(0.05, SPRINT);
    expect(far.state.mode).toBe('ground');

    // Pressed 0.15 s before coming into reach (1.35 m at 9 m/s): the press is remembered.
    const buffered = sprintAndInteract(world, -6.75);
    expect(buffered.state.mode).toBe('ground');
    buffered.runUntil((s) => s.state.mode === 'vault', SPRINT, 0.18);
    expect(buffered.state.mode).toBe('vault');
    finishAction(buffered);
    expect(buffered.state.position.z).toBeLessThan(-11);

    // Pressed far too early: forgotten, the player runs into the box.
    const early = sprintAndInteract(world, -4);
    early.run(1.5, SPRINT);
    expect(early.count('vaultStart')).toBe(0);
    expect(early.state.position.z).toBeCloseTo(-9.7, 6);
  });

  it('vaults from a standstill in the direction of the view, at the minimum exit speed', () => {
    const sim = new Sim([FLOOR, obstacle(1.0, 0.8)], { spawn: { z: -9.4 } });
    sim.step({ interact: true });
    expect(sim.state.mode).toBe('vault');
    expect(sim.eventsOf('vaultStart')[0].kind).toBe('over');
    finishAction(sim, {});
    expect(sim.state.position.z).toBeLessThan(-11.1);
    expect(sim.speed).toBeCloseTo(5.5, 1);
    expect(sim.state.mode).toBe('ground');
  });

  it('climbs onto an obstacle that is too deep to cross', () => {
    const sim = sprintAndInteract([FLOOR, obstacle(1.0, 4)], -8.6);
    const entrySpeed = sim.speed;
    expect(sim.state.mode).toBe('vault');
    expect(sim.eventsOf('vaultStart')[0].kind).toBe('onto');
    finishAction(sim);
    expect(sim.state.position.y).toBe(1.0);
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.position.z).toBeLessThan(-10.3);
    expect(sim.state.position.z).toBeGreaterThan(-12);
    expect(sim.speed).toBeGreaterThanOrEqual(entrySpeed * 0.9);
    // Keeps running along the top and off the far end.
    sim.run(0.2, SPRINT);
    expect(sim.state.position.y).toBe(1.0);
  });

  it('goes onto the obstacle when there is no standing room behind it', () => {
    // A wall right behind the box.
    const world = [FLOOR, obstacle(1.0, 1.2), box(-3, 0, -11.6, 3, 1.4, -11.2), box(-3, 1.4, -11.6, 3, 6, -11.2)];
    const sim = sprintAndInteract(world, -8.6);
    expect(sim.eventsOf('vaultStart')[0].kind).toBe('onto');
    finishAction(sim);
    expect(sim.state.position.y).toBe(1.0);
    expect(sim.state.position.z).toBeGreaterThan(-10.9);
  });

  it('vaults over a thin railing and over a box next to a drop', () => {
    const railing = sprintAndInteract([FLOOR, box(-3, 0, -10.08, 3, 1.05, -10)], -8.8);
    expect(railing.eventsOf('vaultStart')[0].kind).toBe('over');
    finishAction(railing);
    expect(railing.state.position.z).toBeLessThan(-10.38);
    expect(railing.state.mode).toBe('ground');

    // The roof ends right behind the box, with a lower one 0.8 m down: the vault ends in the air
    // and the player drops onto it.
    const roof = slab(-5, -10.8, 5, 5, 0, 0.5);
    const drop = sprintAndInteract([roof, slab(-50, -80, 50, 50, -0.8, 1), obstacle(1.0, 0.8)], -8.6);
    const entrySpeed = drop.speed;
    expect(drop.eventsOf('vaultStart')[0].kind).toBe('over');
    finishAction(drop);
    expect(drop.state.mode).toBe('air');
    expect(drop.state.position.z).toBeLessThan(-11.1);
    expect(drop.speed).toBeGreaterThanOrEqual(entrySpeed * 0.9);
    drop.runUntil((s) => s.state.grounded, SPRINT, 3, () => expect(drop.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(drop.state.position.y).toBe(-0.8);
  });

  it('works out of a slide', () => {
    const sim = new Sim([FLOOR, obstacle(1.0, 0.8)]);
    sim.runUntil((s) => s.state.position.z <= -5.5, SPRINT, 5);
    sim.step({ ...SPRINT, slide: true });
    expect(sim.state.mode).toBe('slide');
    sim.runUntil((s) => s.state.position.z <= -8.4, { ...SPRINT, slide: true }, 2);
    const entrySpeed = sim.speed;
    sim.step({ ...SPRINT, slide: true, interact: true });
    expect(sim.state.mode).toBe('vault');
    expect(sim.count('slideEnd')).toBe(1);
    finishAction(sim);
    expect(sim.state.position.z).toBeLessThan(-11.1);
    expect(sim.state.height).toBe(1.8);
    expect(sim.state.crouching).toBe(false);
    expect(sim.speed).toBeGreaterThanOrEqual(entrySpeed * 0.9);
  });

  it('works while airborne, at arm\'s length from the obstacle', () => {
    const sim = new Sim([FLOOR, obstacle(1.2, 0.8)]);
    sim.runUntil((s) => s.state.position.z <= -7.2, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    // Released early: a low hop that would clip the 1.2 m box.
    sim.runUntil((s) => s.state.position.z <= -8.9, SPRINT, 1);
    expect(sim.state.mode).toBe('air');
    // 0.8 m short of the box at sprint speed: a vault for a runner (first test), not yet for a
    // jumper, who has no strides to close the distance with.
    expect(sim.state.context).toBe('none');
    sim.step({ ...SPRINT, interact: true });
    expect(sim.state.mode).toBe('air');
    // The press is remembered: it becomes a vault once the flight has brought the box within reach.
    expect(sim.runUntil((s) => s.state.mode === 'vault', SPRINT, 0.1)).toBe(true);
    const gapToBox = sim.state.position.z - PLAYER.radius + 10;
    expect(gapToBox).toBeLessThanOrEqual(PLAYER.mantleForwardReach);
    expect(gapToBox).toBeGreaterThan(PLAYER.mantleForwardReach - 0.3);
    finishAction(sim);
    expect(sim.state.position.z).toBeLessThan(-11.1);
    expect(sim.count('bump')).toBe(0);
  });

  it('follows the travel direction when the obstacle is met at an angle', () => {
    for (const degrees of [-35, 20, 40]) {
      const yaw = (degrees * Math.PI) / 180;
      const sim = new Sim([FLOOR, obstacle(1.0, 0.8)], { spawn: { yaw } });
      sim.runUntil((s) => s.state.position.z <= -8.9, SPRINT, 5);
      const entry = sim.state.velocity.clone();
      sim.step({ ...SPRINT, interact: true });
      expect(sim.state.mode).toBe('vault');
      finishAction(sim);
      expect(sim.state.position.z).toBeLessThan(-11.1);
      expect(sim.state.mode).toBe('ground');
      // Same heading and at least 90 % of the speed afterwards.
      expect(sim.state.velocity.x * entry.x + sim.state.velocity.z * entry.z).toBeGreaterThan(0.9 * entry.lengthSq());
    }
  });

  it('refuses walls, flagged obstacles, low kerbs and obstacles without room above', () => {
    // A 3 m wall: no vault and (top out of reach) no climb either.
    const wall = sprintAndInteract([FLOOR, obstacle(3, 0.8)], -8.6);
    expect(wall.state.mode).toBe('ground');
    wall.run(1, { ...SPRINT, interact: true }, () => expect(wall.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(wall.count('vaultStart')).toBe(0);
    expect(wall.count('mantleStart')).toBe(0);
    expect(wall.state.position.z).toBeCloseTo(-9.7, 6);
    expect(wall.state.context).toBe('none');

    // 1.45 m is above the vault limit: the key climbs it instead, once it is within arm's reach.
    const tall = sprintAndInteract([FLOOR, obstacle(1.45, 0.8)], -8.9);
    expect(tall.state.mode).toBe('ground');
    tall.run(0.1, SPRINT);
    expect(tall.count('vaultStart')).toBe(0);
    expect(tall.state.mode).toBe('mantle');

    const flagged = sprintAndInteract([FLOOR, obstacle(1.0, 0.8, ColliderFlags.NoLedge)], -8.6);
    flagged.run(0.5, SPRINT);
    expect(flagged.count('vaultStart')).toBe(0);
    expect(flagged.count('mantleStart')).toBe(0);
    expect(flagged.state.context).toBe('none');

    // A 0.3 m kerb is simply run over.
    const kerb = sprintAndInteract([FLOOR, obstacle(0.3, 0.8)], -8.6);
    expect(kerb.state.mode).toBe('ground');
    kerb.run(0.5, SPRINT);
    expect(kerb.count('vaultStart')).toBe(0);
    expect(kerb.state.position.z).toBeLessThan(-11);

    // A beam 0.5 m above the box leaves no room for the body to pass.
    const cramped = sprintAndInteract([FLOOR, obstacle(1.0, 0.8), box(-3, 1.5, -11, 3, 2.5, -9.9)], -8.6);
    cramped.run(0.5, SPRINT, () => expect(cramped.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(cramped.count('vaultStart')).toBe(0);
  });

  it('passes under a beam that leaves just enough room for the tucked body', () => {
    // 1.0 m box, beam from 2.0 m: 1.0 m of room for a 0.9 m tuck.
    const sim = sprintAndInteract([FLOOR, obstacle(1.0, 0.8), box(-3, 2.0, -10.9, 3, 2.6, -9.9)], -8.6);
    expect(sim.state.mode).toBe('vault');
    finishAction(sim);
    expect(sim.state.position.z).toBeLessThan(-11.1);
    expect(sim.state.height).toBe(1.8);
  });

  it('never vaults onto or over something taller than the vault limit hiding behind a low front', () => {
    // A 0.8 m plinth with a 2.5 m block on it 0.5 m back.
    const sim = sprintAndInteract([FLOOR, obstacle(0.8, 3), box(-3, 0.8, -13, 3, 2.5, -10.5)], -8.6);
    sim.run(1, SPRINT, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(sim.state.position.z).toBeGreaterThan(-10.5);
  });

  it('respects the cooldown between two actions and can chain vaults', () => {
    const world = [FLOOR, obstacle(1.0, 0.6), box(-3, 0, -17.6, 3, 1.0, -17)];
    const sim = sprintAndInteract(world, -8.6);
    finishAction(sim);
    sim.runUntil((s) => s.state.position.z <= -15.6, SPRINT, 3);
    sim.step({ ...SPRINT, interact: true });
    expect(sim.state.mode).toBe('vault');
    finishAction(sim);
    expect(sim.count('vaultStart')).toBe(2);
    expect(sim.count('vaultEnd')).toBe(2);
    expect(sim.state.position.z).toBeLessThan(-17.9);
    expect(sim.speed).toBeGreaterThan(8.9);
  });
});

describe('a vault needs somewhere to land', () => {
  const STREET = slab(-200, -200, 200, 200, -30);
  /** A roof 30 m above the street whose edge toward -Z is at `edgeZ`. */
  const roofTo = (edgeZ: number): ColliderSpec => slab(-80, edgeZ, 80, 40, 0, 3);
  /** The parapet of a roof that ends at z = -10.3: 1.05 m high, 0.3 m thick, flush with the edge. */
  const PARAPET = box(-80, 0, -10.3, 80, 1.05, -10);
  const HEADINGS = [0, 20, 45, -45, 70, 85];

  /** Spawns 8 m from the point (0, -9.7) at the foot of the parapet, looking at it `degrees` off square. */
  function facingTheEdge(world: ColliderSpec[], degrees: number, distance: number): Sim {
    const yaw = (degrees * Math.PI) / 180;
    return new Sim(world, { spawn: { x: distance * Math.sin(yaw), z: -9.7 + distance * Math.cos(yaw), yaw } });
  }

  it.each(HEADINGS)('offers nothing at the parapet on the edge of a roof, %i degrees off square', (degrees) => {
    const world = [STREET, roofTo(-10.3), PARAPET];
    // Walking up to it, standing against it, and pressing the key there.
    const standing = facingTheEdge(world, degrees, 1.5);
    const prompts = new Set<string>();
    standing.run(1.5, { moveZ: 1 }, (s) => prompts.add(s.state.context));
    standing.run(0.3, {}, (s) => prompts.add(s.state.context));
    expect(standing.state.position.z).toBeCloseTo(-9.7, 6);
    standing.step({ interact: true });
    standing.run(1.5, {}, (s) => prompts.add(s.state.context));
    expect([...prompts]).toEqual(['none']);
    expect(standing.count('vaultStart') + standing.count('mantleStart')).toBe(0);
    expect(standing.state.position.y).toBe(0);

    // Sprinting into it and on along it, the key pressed eight times a second.
    const running = facingTheEdge(world, degrees, 8);
    prompts.clear();
    running.run(3.5, (s) => ({ ...SPRINT, interact: s.ticks % 15 === 0 }), (s) => {
      prompts.add(s.state.context);
      expect(s.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect([...prompts]).toEqual(['none']);
    expect(running.count('vaultStart') + running.count('mantleStart')).toBe(0);
    expect(running.state.position.y).toBe(0);
    expect(running.state.position.z).toBeCloseTo(-9.7, 6);
  });

  it('still takes the same parapet where a roof lies a short drop behind it', () => {
    const world = [STREET, roofTo(-10.3), PARAPET, slab(-80, -40, 80, -10.3, -0.8)];
    const sim = new Sim(world, { spawn: { z: -9.7 } });
    sim.step({});
    expect(sim.state.context).toBe('vault');
    sim.step({ interact: true });
    expect(sim.eventsOf('vaultStart')[0].kind).toBe('over');
    finishAction(sim, {});
    sim.runUntil((s) => s.state.grounded, {}, 2);
    expect(sim.state.position.y).toBe(-0.8);
    expect(sim.state.position.z).toBeLessThan(-10.6);
  });

  it('leaves a deeper drop behind it to the player', () => {
    // 1.5 m down: no vault, and (2.55 m under the parapet's top) nothing a climb would get back up from.
    const deep = new Sim([STREET, roofTo(-10.3), PARAPET, slab(-80, -40, 80, -10.3, -1.5)], { spawn: { z: -9.7 } });
    deep.step({});
    expect(deep.state.context).toBe('none');
    deep.run(0.5, (s) => ({ interact: s.ticks % 15 === 0 }));
    expect(deep.count('vaultStart') + deep.count('mantleStart')).toBe(0);
    // A jump still goes over it: the drop is theirs to take.
    deep.step({ moveZ: 1, jump: true });
    deep.runUntil((s) => s.state.position.y < -1, { moveZ: 1, jump: true }, 3);
    deep.runUntil((s) => s.state.grounded, { moveZ: 1 }, 2);
    expect(deep.state.position.y).toBe(-1.5);
  });

  /**
   * A box across the path with the roof ending `beyond` metres behind it. Approaches with a run-up
   * of `runUp` metres, presses E at the box and lets go of every key. Returns the simulation at rest.
   */
  function vaultAndLetGo(depth: number, beyond: number, runUp: number): Sim {
    const sim = new Sim([STREET, roofTo(-10 - depth - beyond), obstacle(1.0, depth)], { spawn: { z: -9.4 + runUp } });
    if (runUp > 0) sim.runUntil((s) => s.state.position.z <= -9.0, SPRINT, 8);
    sim.step({ interact: true });
    sim.run(3, {}, (s) => expect(s.penetration()).toBeLessThan(MAX_PENETRATION));
    return sim;
  }

  it.each([
    ['over a box', 0.8],
    ['onto a deep one', 3],
  ])('never ends off the roof, however little of it is left behind the obstacle: %s', (_name, depth) => {
    for (const runUp of [0, 1, 3, 8, 30]) {
      let offered = 0;
      for (let beyond = 0; beyond <= 8; beyond += 0.25) {
        const sim = vaultAndLetGo(depth, beyond, runUp);
        const label = `run-up ${runUp} m, ${beyond} m of roof behind`;
        offered += sim.count('vaultStart');
        // At rest on the roof or on the box: never in the street.
        expect(sim.state.grounded, label).toBe(true);
        expect(sim.state.position.y, label).toBeGreaterThanOrEqual(0);
      }
      // With room to stop it is a vault as ever.
      expect(vaultAndLetGo(depth, 8, runUp).count('vaultStart'), `run-up ${runUp} m`).toBe(1);
      expect(offered, `run-up ${runUp} m`).toBeGreaterThan(8);
    }
  });

  it('needs more room behind the obstacle the faster it is taken', () => {
    /** The least roof behind a 0.8 m deep box (to the nearest 25 cm) with which the vault is offered in stride. */
    const leastRoom = (runUp: number): number => {
      for (let beyond = 0; beyond <= 8; beyond += 0.25) {
        const sim = new Sim([STREET, roofTo(-10.8 - beyond), obstacle(1.0, 0.8)], { spawn: { z: -9.4 + runUp } });
        if (runUp > 0) sim.runUntil((s) => s.state.position.z <= -9.0, SPRINT, 8);
        else sim.step({});
        if (sim.state.context === 'vault') return beyond;
      }
      return Infinity;
    };
    const standing = leastRoom(0);
    const sprinting = leastRoom(30);
    expect(standing).toBeGreaterThan(1);
    expect(standing).toBeLessThan(3);
    expect(sprinting).toBeGreaterThan(standing + 1);
    expect(sprinting).toBeLessThan(6);

    // Too fast for the room there is, the press waits: the run ends against the box, and from
    // a standstill the same vault is safe.
    const waited = vaultAndLetGo(0.8, standing, 30);
    expect(waited.count('bump')).toBe(1);
    expect(waited.count('vaultStart')).toBe(1);
    expect(waited.state.position.y).toBe(0);
  });

  it('does not use a box beside the parapet as a ramp over it', () => {
    // 1.15 m high and a metre deep, half a metre short of the parapet: from its top the parapet is no barrier.
    const world = [STREET, roofTo(-10.3), PARAPET, box(-0.8, 0, -9.5, 0.8, 1.15, -8.5)];
    for (const runUp of [0, 8]) {
      const sim = new Sim(world, { spawn: { z: -7.9 + runUp } });
      if (runUp > 0) sim.runUntil((s) => s.state.position.z <= -7.5, SPRINT, 8);
      else sim.step({});
      expect(sim.state.context, `run-up ${runUp} m`).not.toBe('vault');
      sim.step({ interact: true });
      sim.run(3, {});
      expect(sim.count('vaultStart'), `run-up ${runUp} m`).toBe(0);
      expect(sim.state.grounded, `run-up ${runUp} m`).toBe(true);
      expect(sim.state.position.y, `run-up ${runUp} m`).toBeGreaterThanOrEqual(0);
      expect(sim.state.position.z, `run-up ${runUp} m`).toBeGreaterThan(-10);
    }
    // Vaulted from the side, along the parapet, it is a box like any other.
    const along = new Sim(world, { spawn: { x: 1.5, z: -9, yaw: Math.PI / 2 } });
    along.step({});
    expect(along.state.context).toBe('vault');
  });

  it('does not vault into the gap between a box and the parapet behind it', () => {
    // A metre high and deep, 0.8 m short of the parapet: a body fits behind it, set down with
    // the parapet at its nose. The parapet would stop it, but a slot is not a landing.
    const world = [STREET, roofTo(-10.3), PARAPET, box(-0.8, 0, -9.2, 0.8, 1.0, -8.2)];
    for (const runUp of [0, 8]) {
      const sim = new Sim(world, { spawn: { z: -7.6 + runUp } });
      if (runUp > 0) sim.runUntil((s) => s.state.position.z <= -7.2, SPRINT, 8);
      else sim.step({});
      expect(sim.state.context, `run-up ${runUp} m`).not.toBe('vault');
      sim.step({ interact: true });
      sim.run(3, {});
      expect(sim.count('vaultStart'), `run-up ${runUp} m`).toBe(0);
      expect(sim.state.grounded, `run-up ${runUp} m`).toBe(true);
      expect(sim.state.position.y, `run-up ${runUp} m`).toBeGreaterThanOrEqual(0);
    }
    // With three metres of floor behind the box it is a vault as ever.
    const roomy = new Sim([STREET, roofTo(-12.5), box(-80, 0, -12.5, 80, 1.05, -12.2), box(-0.8, 0, -9.2, 0.8, 1.0, -8.2)], { spawn: { z: -7.6 } });
    roomy.step({});
    expect(roomy.state.context).toBe('vault');
  });
});

/**
 * A flight of solid steps climbing toward -Z from z = -10, built the way the level builds its
 * stairs: every step is a block from its riser to the far end of the flight.
 */
function flight(steps: number, rise: number, tread: number): ColliderSpec[] {
  const end = -10 - steps * tread;
  const parts: ColliderSpec[] = [];
  // As wide as the obstacles above, so a diagonal climb stays on it.
  for (let step = 0; step < steps; step++) parts.push(box(-30, rise * step, end, 30, rise * (step + 1), -10 - step * tread));
  // The landing at the top.
  parts.push(box(-30, 0, end - 12, 30, rise * steps, end));
  return parts;
}

describe('stairs are walked, not vaulted or climbed', () => {
  const STEPS = 10;
  const RISE = 0.2;
  const TREAD = 0.5;
  const top = STEPS * RISE;
  const world = [FLOOR, ...flight(STEPS, RISE, TREAD)];
  const gaits: Array<[string, Keys]> = [
    ['walking', { moveZ: 0.5 }],
    ['running', { moveZ: 1 }],
    ['sprinting', SPRINT],
  ];

  it.each(gaits)('offers no vault and no climb anywhere on the flight, %s', (_name, keys) => {
    for (const yawDegrees of [0, 20, -35]) {
      const sim = new Sim(world, { spawn: { z: -5, yaw: (yawDegrees * Math.PI) / 180 } });
      const prompts = new Set<string>();
      const arrived = sim.runUntil((s) => s.state.position.z < -10 - STEPS * TREAD - 2, keys, 12, (s) => prompts.add(s.state.context));
      expect(arrived, `yaw ${yawDegrees}`).toBe(true);
      expect([...prompts], `yaw ${yawDegrees}`).toEqual(['none']);
      expect(sim.state.position.y).toBeCloseTo(top, 6);
    }
  });

  it.each(gaits)('ignores the interact key on the flight, %s', (_name, keys) => {
    // E held down again every eighth of a second, all the way up.
    const sim = new Sim(world, { spawn: { z: -7 } });
    const arrived = sim.runUntil((s) => s.state.position.z < -10 - STEPS * TREAD - 2, (s) => ({ ...keys, interact: s.ticks % 15 < 8 }), 12);
    expect(arrived).toBe(true);
    expect(sim.count('vaultStart')).toBe(0);
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.count('bump')).toBe(0);
    expect(sim.state.position.y).toBeCloseTo(top, 6);
  });

  it('stands still on a tread, looking up the flight, without a prompt', () => {
    const radius = 0.3;
    for (let z = -9.6; z > -10 - STEPS * TREAD; z -= 0.05) {
      // The body stands on the highest tread its footprint reaches: the one under its front.
      const step = Math.min(STEPS, Math.max(0, Math.floor((-10 - z + radius) / TREAD + 1e-9) + 1));
      const sim = new Sim(world, { spawn: { z, y: step * RISE } });
      sim.step({});
      expect(sim.penetration(), `z ${z.toFixed(2)}`).toBeLessThan(MAX_PENETRATION);
      expect(sim.state.grounded, `z ${z.toFixed(2)}`).toBe(true);
      expect(sim.state.context, `z ${z.toFixed(2)}`).toBe('none');
    }
  });

  it('still vaults what stands on the stairs, and what is too tall to step onto', () => {
    // A 0.9 m block on the fourth tread.
    const blocked = new Sim([...world, box(-3, 4 * RISE, -12.2, 3, 4 * RISE + 0.9, -11.9)], { spawn: { z: -5 } });
    blocked.runUntil((s) => s.state.context === 'vault', SPRINT, 3);
    expect(blocked.state.context).toBe('vault');
    blocked.step({ ...SPRINT, interact: true });
    expect(blocked.state.mode).toBe('vault');
    finishAction(blocked);
    expect(blocked.state.position.z).toBeLessThan(-12.2);

    // Steps of 0.5 m are over the step-up height: each one is an obstacle again.
    const tall = new Sim([FLOOR, ...flight(3, 0.5, 1.5)], { spawn: { z: -9.2 } });
    tall.step({});
    expect(tall.state.context).toBe('vault');
  });

  it('does not grab a step out of the air either: a jump up the flight lands on it', () => {
    // Hops of every height, started at every point of the run-up, so that the feet come down on
    // the flight at every distance from a riser.
    for (const held of [3, 20]) {
      for (let phase = 0; phase < 40; phase += 3) {
        const sim = new Sim(world, { spawn: { z: -5 } });
        sim.runUntil((s) => s.state.position.z < -8.5, SPRINT, 3);
        const prompts = new Set<string>();
        const arrived = sim.runUntil(
          (s) => s.state.position.z < -10 - STEPS * TREAD - 2,
          (s) => ({ ...SPRINT, jump: (s.ticks + phase) % 40 < held }),
          12,
          (s) => prompts.add(s.state.context),
        );
        const label = `held ${held}, phase ${phase}`;
        expect(arrived, label).toBe(true);
        expect(sim.count('jump'), label).toBeGreaterThanOrEqual(2);
        expect(sim.count('mantleStart'), label).toBe(0);
        expect(sim.count('bump'), label).toBe(0);
        expect([...prompts], label).toEqual(['none']);
        // The last hop comes down on the landing at the top.
        expect(sim.runUntil((s) => s.state.grounded, SPRINT, 2), label).toBe(true);
        expect(sim.state.position.y, label).toBeCloseTo(top, 6);
      }
    }
  });
});
