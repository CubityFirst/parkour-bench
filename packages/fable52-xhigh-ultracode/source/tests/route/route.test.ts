/**
 * The level can be completed: the route pilot plays it from the spawn to the finish on the
 * real `PlayerController`, under the game's per-tick rules, using every mechanic on the way.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { GALLERY_STAIRS, HEADING, LAUNCH_HALF_WIDTH, LINES, ROOFS, buildLevel } from '../../src/world/Level';
import { ROUTE_LEGS } from '../support/RouteGuide';
import { runRoute, worldOf } from '../support/RoutePilot';
import type { RunResult } from '../support/RoutePilot';
import { Sim } from '../support/TestWorld';

const level = buildLevel();
const SECTION_NAMES = ['Warm-up', 'Rooftops', 'Vent run', 'Glass wall', 'Gauntlet', 'Crossing', 'Last light'];

/** A clean run must take at least this long: the brief wants 60-120 s, and nobody is faster than the pilot. */
const MIN_RUN_SECONDS = 60;
const MAX_RUN_SECONDS = 110;

function describeRun(result: RunResult): string {
  const sections = result.sectionTimes.map((seconds, index) => `${index + 1} ${SECTION_NAMES[index]} ${seconds.toFixed(2)} s`).join(' | ');
  const splits = result.checkpointTimes.map((seconds) => seconds.toFixed(2)).join(', ');
  return `pilot run: ${result.time.toFixed(2)} s, respawns ${result.respawns}\n  sections: ${sections}\n  checkpoint splits: ${splits}`;
}

describe('route: the pilot completes the level', () => {
  const run = runRoute(level);

  it('finishes from the spawn without falling', () => {
    console.log(describeRun(run));
    expect(run.stuck).toBe('');
    expect(run.finished).toBe(true);
    expect(run.respawns).toBe(0);
  });

  it('reaches every checkpoint, in order', () => {
    expect(run.checkpointOrder).toEqual(level.checkpoints.map((_, index) => index));
    let previous = 0;
    for (const time of run.checkpointTimes) {
      expect(time).toBeGreaterThan(previous);
      previous = time;
    }
    expect(run.time).toBeGreaterThan(previous);
  });

  it(`takes between ${MIN_RUN_SECONDS} and ${MAX_RUN_SECONDS} seconds`, () => {
    expect(run.time).toBeGreaterThanOrEqual(MIN_RUN_SECONDS);
    expect(run.time).toBeLessThanOrEqual(MAX_RUN_SECONDS);
  });

  it('plays every leg of the route guide, in order and exactly once', () => {
    expect(run.legs.map((leg) => leg.name)).toEqual(ROUTE_LEGS.map((leg) => leg.name));
  });

  it('ends on the finish pad at the line, not in the air above its edge', () => {
    const pad = ROOFS.finish;
    const { end } = run;
    expect(end.grounded).toBe(true);
    expect(end.y).toBeCloseTo(pad.y, 6);
    // The line is under the light curtain across the middle of the pad.
    expect(Math.abs(end.x - (pad.minX + pad.maxX) / 2)).toBeLessThan(0.5);
    // The last jump had come down, and the player was running again, before the run ended.
    const landings = run.events.filter((entry) => entry.event.type === 'land');
    const touchdown = landings[landings.length - 1];
    expect(touchdown.y).toBeCloseTo(pad.y, 6);
    expect(touchdown.x).toBeGreaterThan(end.x + 1.5);
    expect(run.time - touchdown.time).toBeGreaterThan(0.15);
  });

  it('uses every mechanic on the intended route', () => {
    const { events } = run;
    const during = (move: string, type: string): number =>
      events.filter((entry) => entry.event.type === type && ROUTE_LEGS.find((leg) => leg.name === entry.leg)?.move === move).length;

    // Slides: one under every trunk, and the body really was low underneath it.
    const slideLegs = ROUTE_LEGS.filter((leg) => leg.move === 'slide');
    expect(run.eventCounts.slideStart).toBeGreaterThanOrEqual(slideLegs.length);
    for (const leg of slideLegs) {
      const samples = run.path.filter((sample) => sample.leg === leg.name);
      expect(samples.some((sample) => sample.mode === 'slide'), `${leg.name}: never slid`).toBe(true);
    }

    // Vaults: E at both obstacles.
    expect(run.eventCounts.vaultStart).toBe(ROUTE_LEGS.filter((leg) => leg.move === 'vault').length);

    // Wall runs: one on each side, and a leap off the wall.
    const wallRuns = events.filter((entry) => entry.event.type === 'wallRunStart');
    expect(wallRuns.map((entry) => (entry.event.type === 'wallRunStart' ? entry.event.side : 0)).sort()).toEqual([-1, 1]);
    const wallJumps = events.filter((entry) => entry.event.type === 'jump' && entry.event.kind === 'wall');
    expect(wallJumps.length).toBeGreaterThanOrEqual(1);

    // Ledge climb: the mantle onto the terrace.
    expect(during('climb', 'mantleStart')).toBeGreaterThanOrEqual(1);

    // Sprint jumps: every gap is crossed by a jump taken at sprint speed or better.
    const jumpLegs = ROUTE_LEGS.filter((leg) => leg.move === 'jump');
    const groundJumps = events.filter((entry) => entry.event.type === 'jump' && entry.event.kind === 'ground');
    expect(groundJumps.length).toBeGreaterThanOrEqual(jumpLegs.length);
    for (const leg of jumpLegs) {
      const airborne = run.path.filter((sample) => sample.leg === leg.name && sample.mode === 'air');
      expect(airborne.length, `${leg.name}: never airborne`).toBeGreaterThan(0);
      expect(Math.max(...airborne.map((sample) => sample.speed)), `${leg.name}: not a sprint jump`).toBeGreaterThanOrEqual(8.5);
    }
  });

  it('flows: no collisions, no heavy landings', () => {
    expect(run.eventCounts.bump).toBe(0);
    expect(run.events.filter((entry) => entry.event.type === 'land' && entry.event.hard)).toHaveLength(0);
  });

  it('is deterministic', () => {
    const again = runRoute(level);
    expect(again.time).toBe(run.time);
    expect(again.checkpointTimes).toEqual(run.checkpointTimes);
    expect(again.end).toEqual(run.end);
  });
});

describe('route: the gallery stairs are run up, nothing else', () => {
  const stairs = GALLERY_STAIRS;
  const low = ROOFS.galleryLow;
  const high = ROOFS.galleryHigh;

  it('never prompts for a vault or a climb on the pilot run', () => {
    const prompts = new Set<string>();
    let ticksOnStairs = 0;
    runRoute(level, {
      stopAfterLeg: 'gallery-top',
      observe: (state, _time, legIndex) => {
        const name = ROUTE_LEGS[legIndex].name;
        if (name !== 'stairs-approach' && name !== 'stairs') return;
        ticksOnStairs++;
        prompts.add(state.context);
      },
    });
    expect(ticksOnStairs).toBeGreaterThan(40);
    expect([...prompts]).toEqual(['none']);
  });

  it.each([
    ['walking', { moveZ: 0.5 }],
    ['running', { moveZ: 1 }],
    ['sprinting', { moveZ: 1, sprint: true }],
  ] as const)('ignores the interact key all the way up, %s', (_name, keys) => {
    // Along both cheek walls and up the middle, straight and on both diagonals (which stay clear of
    // the cheek walls: those are parapets, and a parapet may be vaulted), E going down eight times a second.
    const lines: Array<[number, number]> = [
      [low.minX + 1, 0],
      [low.maxX - 1, 0],
      [LINES.southX, -20],
      [LINES.southX, 0],
      [LINES.southX, 20],
    ];
    for (const [x, degrees] of lines) {
      const yaw = HEADING.south + (degrees * Math.PI) / 180;
      const sim = new Sim(worldOf(level), { spawn: { x, y: low.y, z: stairs.minZ - 2.5, yaw } });
      const prompts = new Set<string>();
      const arrived = sim.runUntil(
        (s) => s.state.position.z > stairs.maxZ + 1.5,
        (s) => ({ ...keys, interact: s.ticks % 15 < 8 }),
        8,
        (s) => prompts.add(s.state.context),
      );
      const label = `x ${x}, ${degrees} deg`;
      expect(arrived, label).toBe(true);
      expect(sim.count('vaultStart'), label).toBe(0);
      expect(sim.count('mantleStart'), label).toBe(0);
      expect([...prompts], label).toEqual(['none']);
      expect(sim.state.position.y, label).toBeCloseTo(high.y, 6);
    }
  });
});

describe('route: a ledge is climbed wherever its teal lip is', () => {
  // The railings above the two ledges used to start exactly where the lips end. With the middle of
  // the body before the outer 0.3 m of the teal, half the body was under a railing: the ledge had no
  // room for it and the jump at the wall came back down.
  const world = worldOf(level);
  const climbs = [
    { name: 'terrace', dirX: 1, dirZ: 0, yaw: HEADING.east, face: ROOFS.ledgeHigh.minX, centre: LINES.eastZ, low: ROOFS.ledgeLow, high: ROOFS.ledgeHigh },
    { name: 'court', dirX: 0, dirZ: 1, yaw: HEADING.south, face: ROOFS.courtHigh.minZ, centre: LINES.southX, low: ROOFS.courtLow, high: ROOFS.courtHigh },
  ];
  /** The railing on the ledge is a metre tall: a body that went up over it instead of onto the ledge was this high. */
  const OVER_THE_RAILING = 0.6;

  /**
   * Starts `back` metres before the wall with the middle of the body `offset` metres from the middle
   * of the lip, goes straight at the wall and jumps `leadIn` metres before it. Null when something
   * stands on the starting place; otherwise whether the body ended on the ledge, and how.
   */
  function climbFrom(
    climb: (typeof climbs)[number],
    offset: number,
    back: number,
    leadIn: number,
    sprint: boolean,
  ): { up: boolean; mantles: number; highest: number; drift: number } | null {
    const along = climb.face - back;
    const x = climb.dirX !== 0 ? along : climb.centre + offset;
    const z = climb.dirZ !== 0 ? along : climb.centre + offset;
    const sim = new Sim(world, { spawn: { x, y: climb.low.y, z, yaw: climb.yaw } });
    const position = sim.state.position;
    sim.step({ yaw: climb.yaw });
    if (Math.hypot(position.x - x, position.z - z) > 0.02 || Math.abs(position.y - climb.low.y) > 0.05) return null;
    let pressed = false;
    let highest = position.y;
    const up = sim.runUntil(
      (s) => s.state.grounded && Math.abs(s.state.position.y - climb.high.y) < 0.02,
      (s) => {
        const toWall = climb.face - (climb.dirX !== 0 ? s.state.position.x : s.state.position.z);
        if (toWall <= leadIn) pressed = true;
        return { moveZ: 1, sprint, jump: pressed, yaw: climb.yaw };
      },
      4,
      (s) => {
        highest = Math.max(highest, s.state.position.y);
      },
    );
    const lateral = climb.dirX !== 0 ? position.z : position.x;
    return { up, mantles: sim.count('mantleStart'), highest: highest - climb.high.y, drift: Math.abs(lateral - (climb.centre + offset)) };
  }

  it.each(climbs)('$name: a jump at the foot of the wall gets up from end to end of the lip', (climb) => {
    for (let i = -LAUNCH_HALF_WIDTH * 20; i <= LAUNCH_HALF_WIDTH * 20; i++) {
      const offset = i * 0.05;
      const label = `${climb.name}, ${offset.toFixed(2)} m from the middle of the lip`;
      const result = climbFrom(climb, offset, PLAYER.radius + 0.02, Infinity, false);
      // Every place before the lip can be stood on: nothing is dressed into it.
      expect(result, label).not.toBeNull();
      if (!result) continue;
      expect(result.up, label).toBe(true);
      // Straight up onto the ledge in one climb: not pushed aside first, and not over a railing.
      expect(result.mantles, label).toBe(1);
      expect(result.drift, label).toBeLessThan(0.02);
      expect(result.highest, label).toBeLessThan(OVER_THE_RAILING);
    }
  });

  it.each(climbs)('$name: so does a jump out of a run or a sprint, on every line that leads to the lip', (climb) => {
    let lines = 0;
    for (const sprint of [false, true]) {
      for (let i = -LAUNCH_HALF_WIDTH * 10; i <= LAUNCH_HALF_WIDTH * 10; i++) {
        const offset = i * 0.1;
        const label = `${climb.name}, ${sprint ? 'sprint' : 'run'}, ${offset.toFixed(1)} m from the middle of the lip`;
        const result = climbFrom(climb, offset, 5, sprint ? 1.9 : 1.2, sprint);
        // A bench or a hedge may stand where this run-up would begin.
        if (!result) continue;
        lines++;
        expect(result.up, label).toBe(true);
        expect(result.mantles, label).toBe(1);
        expect(result.highest, label).toBeLessThan(OVER_THE_RAILING);
      }
    }
    // Nearly all of the 122 run-ups are open (the court has a bench beside its boardwalk).
    expect(lines).toBeGreaterThanOrEqual(110);
  });
});

describe('route: variations of a clean run', () => {
  it('finishes without ever building flow (a player who keeps stopping)', () => {
    const run = runRoute(level, { config: { flowBonusSpeed: 0 } });
    console.log(`no flow bonus: ${run.time.toFixed(2)} s`);
    expect(run.stuck).toBe('');
    expect(run.finished).toBe(true);
    expect(run.respawns).toBe(0);
    expect(run.time).toBeLessThanOrEqual(MAX_RUN_SECONDS);
  });

  it('finishes riding both wall runs out instead of leaping off them', () => {
    const run = runRoute(level, { pilot: { wallJump: false } });
    console.log(`wall runs ridden out: ${run.time.toFixed(2)} s`);
    expect(run.stuck).toBe('');
    expect(run.finished).toBe(true);
    expect(run.respawns).toBe(0);
    expect(run.events.filter((entry) => entry.event.type === 'jump' && entry.event.kind === 'wall')).toHaveLength(0);
  });
});
