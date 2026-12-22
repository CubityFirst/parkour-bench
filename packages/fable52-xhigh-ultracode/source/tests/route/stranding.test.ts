/**
 * Nobody gets stranded. Wherever the player leaves the route (walking, sprinting, hopping or
 * leaping off it in any direction, or missing a jump short, late or crooked) one of two things
 * happens: they are still somewhere the run can go on from, or they drop below the kill plane
 * within a few seconds and are put back at the checkpoint. Never alive on a ledge with no way on.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { createNeutralInput } from '../../src/player/PlayerTypes';
import { BRIDGE, LONG_BRIDGE, ROOFS, buildLevel } from '../../src/world/Level';
import type { Roof } from '../../src/world/Level';
import { ROUTE_LEGS } from '../support/RouteGuide';
import type { RouteLeg } from '../support/RouteGuide';
import { runRoute } from '../support/RoutePilot';
import type { PilotOptions, RunOptions, RunResult } from '../support/RoutePilot';

const level = buildLevel();
const DEG = Math.PI / 180;
const DT = PLAYER.fixedDt;
/** A fall must be over (below the kill plane) within this many seconds of the feet leaving the ground. */
const MAX_FALL_SECONDS = 4;
const ROOF_LIST: Roof[] = Object.values(ROOFS);

/** The route roof whose footprint, grown by `margin`, contains (x, z). */
function roofAt(x: number, z: number, margin: number): Roof | null {
  for (const roof of ROOF_LIST) {
    if (x > roof.minX - margin && x < roof.maxX + margin && z > roof.minZ - margin && z < roof.maxZ + margin) return roof;
  }
  return null;
}

const BRIDGES: Roof[] = [BRIDGE, LONG_BRIDGE];

/** The bridge whose deck, grown by `margin`, contains (x, z). */
function bridgeAt(x: number, z: number, margin: number): Roof | null {
  for (const bridge of BRIDGES) {
    if (x > bridge.minX - margin && x < bridge.maxX + margin && z > bridge.minZ - margin && z < bridge.maxZ + margin) return bridge;
  }
  return null;
}

/** True when feet standing at this point are on the route: a roof (or anything built on it) or a bridge. */
function onTheRoute(x: number, y: number, z: number): boolean {
  // The body is 0.6 m wide, so the feet centre may be up to 0.3 m outside an edge it still stands on.
  const reach = PLAYER.radius + 0.01;
  for (const roof of ROOF_LIST) {
    const over = x > roof.minX - reach && x < roof.maxX + reach && z > roof.minZ - reach && z < roof.maxZ + reach;
    if (over && y > roof.y - 0.1 && y < roof.y + 4) return true;
  }
  const bridge = bridgeAt(x, z, reach);
  return bridge !== null && Math.abs(y - bridge.y) < 0.1;
}

interface Outcome {
  result: RunResult;
  /** Where the player stood on something that is not part of the route, or '' when that never happened. */
  offRoute: string;
}

/** Runs from the checkpoint before `leg` to the end of its section, and checks nobody was left stranded. */
function playSection(leg: RouteLeg, options: Pick<RunOptions, 'script' | 'pilot'>): Outcome {
  let offRoute = '';
  const result = runRoute(level, {
    ...options,
    // Section n starts at checkpoint n - 1 (index n - 2) and ends at checkpoint n, or at the finish.
    startCheckpoint: leg.section - 2,
    stopAtCheckpoint: leg.section <= level.checkpoints.length ? leg.section - 1 : undefined,
    maxTime: 120,
    stuckTime: 12,
    sampleInterval: 1000,
    observe: (state) => {
      const { x, y, z } = state.position;
      if (offRoute === '' && state.grounded && !onTheRoute(x, y, z)) offRoute = `(${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`;
    },
  });
  return { result, offRoute };
}

interface Tally {
  runs: number;
  fell: number;
  slowestFall: number;
}

/** The assertions every sample has to pass, whatever became of the player. */
function expectNotStranded(outcome: Outcome, label: string, tally: Tally): void {
  const { result } = outcome;
  expect(outcome.offRoute, `${label}: stood off the route at ${outcome.offRoute}`).toBe('');
  expect(result.stopped === 'checkpoint' || result.stopped === 'finished', `${label}: ${result.stuck || result.stopped}`).toBe(true);
  for (const fall of result.respawnLog) {
    expect(fall.fallTime, `${label}: fall from (${fall.x.toFixed(1)}, ${fall.z.toFixed(1)})`).toBeLessThanOrEqual(MAX_FALL_SECONDS);
    tally.slowestFall = Math.max(tally.slowestFall, fall.fallTime);
  }
  tally.runs++;
  if (result.respawns > 0) tally.fell++;
}

// ------------------------------------------------------------------ leaving the route anywhere

type Gait = 'walk' | 'sprint' | 'hops' | 'leap';

const TURNS = [45, 90, 135, 180, -135, -90, -45];
const GAITS: Gait[] = ['walk', 'sprint', 'hops', 'leap'];
/** Metres between the points of a leg at which the player turns off the line. */
const DEPARTURE_SPACING = 7;
/** Longest the scripted departure lasts when nothing ends it sooner (a parapet stops most walks). */
const DEPARTURE_SECONDS = 3;

/**
 * A script that lets the pilot play up to `along` metres into `leg`, then turns `turn` radians
 * off the line and keeps going that way: at a walk, at a sprint, hopping all the way, or with
 * one leap timed to clear a parapet. Once the player is clear of every roof (or after three
 * seconds) the pilot gets the controls back and has to make the best of it.
 */
function departure(leg: RouteLeg, along: number, turn: number, gait: Gait): { script: NonNullable<RunOptions['script']>; happened: () => boolean } {
  const legIndex = ROUTE_LEGS.indexOf(leg);
  const dx = leg.to[0] - leg.from[0];
  const dz = leg.to[2] - leg.from[2];
  const length = Math.hypot(dx, dz);
  const legYaw = Math.atan2(-dx, -dz);
  const input = createNeutralInput(legYaw);
  const turnPerTick = 2 * Math.PI * DT;
  let phase: 'before' | 'during' | 'after' = 'before';
  let began = 0;
  let airTime = 0;
  let yaw = legYaw;
  let tick = 0;
  let leapt = false;

  const script: NonNullable<RunOptions['script']> = (state, time, current) => {
    const { x, z } = state.position;
    if (phase === 'before') {
      const past = ((x - leg.from[0]) * dx + (z - leg.from[2]) * dz) / length;
      if (current === legIndex && state.grounded && past >= along) {
        phase = 'during';
        began = time;
      } else if (current > legIndex) {
        phase = 'after';
      }
    }
    if (phase !== 'during') return null;

    airTime = state.grounded ? 0 : airTime + DT;
    const clearOfEverything = roofAt(x, z, 0.6) === null && bridgeAt(x, z, 0.6) === null;
    if (time - began > DEPARTURE_SECONDS || (clearOfEverything && airTime > 0.1)) {
      phase = 'after';
      return null;
    }
    const wanted = legYaw + turn;
    const off = Math.atan2(Math.sin(wanted - yaw), Math.cos(wanted - yaw));
    yaw += Math.max(-turnPerTick, Math.min(turnPerTick, off));

    // A leap goes 2.2 m before the edge of the roof underfoot: the distance that clears a parapet.
    let leap = false;
    const under = roofAt(x, z, 0);
    if (gait === 'leap' && under !== null && state.grounded && !leapt) {
      const dirX = -Math.sin(yaw);
      const dirZ = -Math.cos(yaw);
      const exitX = dirX > 1e-6 ? (under.maxX - x) / dirX : dirX < -1e-6 ? (under.minX - x) / dirX : Infinity;
      const exitZ = dirZ > 1e-6 ? (under.maxZ - z) / dirZ : dirZ < -1e-6 ? (under.minZ - z) / dirZ : Infinity;
      leap = Math.min(exitX, exitZ) <= 2.2;
      leapt = leap;
    }
    input.yaw = yaw;
    input.moveZ = 1;
    input.sprint = gait !== 'walk';
    input.jumpPressed = leap || (gait === 'hops' && tick % 40 === 20);
    input.jumpHeld = gait === 'hops' || gait === 'leap';
    tick++;
    return input;
  };
  return { script, happened: () => phase !== 'before' };
}

describe('stranding: leaving the route anywhere', () => {
  it.each([1, 2, 3, 4, 5, 6, 7])('section %i: every departure ends back on the route or in a quick fall', (section) => {
    const tally: Tally = { runs: 0, fell: 0, slowestFall: 0 };
    for (const leg of ROUTE_LEGS.filter((candidate) => candidate.section === section)) {
      const length = Math.hypot(leg.to[0] - leg.from[0], leg.to[2] - leg.from[2]);
      for (let along = Math.min(1, length / 2); along < length; along += DEPARTURE_SPACING) {
        for (const turn of TURNS) {
          for (const gait of GAITS) {
            const leaving = departure(leg, along, turn * DEG, gait);
            const outcome = playSection(leg, { script: leaving.script });
            // Legs spent in the air have no ground to turn off from.
            if (!leaving.happened()) continue;
            expectNotStranded(outcome, `${leg.name} at ${along.toFixed(1)} m, turning ${turn} deg, ${gait}`, tally);
          }
        }
      }
    }
    console.log(
      `section ${section}: ${tally.runs} departures, ${tally.fell} fell (slowest fall ${tally.slowestFall.toFixed(2)} s), ` +
        `${tally.runs - tally.fell} carried on without falling`,
    );
    // The sampling has teeth: plenty of departures, and a good share of them really go over the edge.
    expect(tally.runs).toBeGreaterThan(100);
    expect(tally.fell).toBeGreaterThan(tally.runs / 10);
  });
});

// --------------------------------------------------------------------------- missing the jumps

interface Miss {
  name: string;
  pilot: PilotOptions;
}

/** Ways to get a jump wrong, each made on the first attempt only: the retry after a fall is clean. */
const MISSES: Miss[] = [
  { name: 'far too early and slow (short)', pilot: { actionShift: -3, throttle: 0.5 } },
  { name: 'early and slow (short)', pilot: { actionShift: -1.5, throttle: 0.6 } },
  { name: 'never in time (key 1.8 m past the edge)', pilot: { actionShift: 1.8 } },
  { name: 'never in time, dawdling', pilot: { actionShift: 1.8, throttle: 0.4 } },
  { name: '30 deg to the left', pilot: { headingError: 30 * DEG } },
  { name: '30 deg to the right', pilot: { headingError: -30 * DEG } },
  { name: '50 deg to the left, late', pilot: { headingError: 50 * DEG, actionShift: 0.25 } },
  { name: '50 deg to the right, late', pilot: { headingError: -50 * DEG, actionShift: 0.25 } },
];

describe('stranding: missing the jumps', () => {
  const jumps = ROUTE_LEGS.filter((leg) => leg.move === 'jump' || leg.move === 'climb' || leg.move === 'wallrun-left' || leg.move === 'wallrun-right');

  it.each(jumps.map((leg) => [leg.name, leg] as const))('%s: every miss ends back on the route or in a quick fall', (_name, leg) => {
    const tally: Tally = { runs: 0, fell: 0, slowestFall: 0 };
    for (const miss of MISSES) {
      const outcome = playSection(leg, { pilot: { ...miss.pilot, only: leg.name, attempts: 1 } });
      expectNotStranded(outcome, `${leg.name}, ${miss.name}`, tally);
      // One miss costs at most one fall: the second attempt is the clean one.
      expect(outcome.result.respawns, `${leg.name}, ${miss.name}`).toBeLessThanOrEqual(1);
    }
    expect(tally.runs).toBe(MISSES.length);
  });

  it('includes misses that really are fatal', () => {
    let fatal = 0;
    let slowestFall = 0;
    for (const leg of jumps) {
      for (const miss of MISSES) {
        const { result } = playSection(leg, { pilot: { ...miss.pilot, only: leg.name, attempts: 1 } });
        if (result.respawns > 0) fatal++;
        for (const fall of result.respawnLog) slowestFall = Math.max(slowestFall, fall.fallTime);
      }
    }
    console.log(`${jumps.length * MISSES.length} missed jumps: ${fatal} ended in a fall (slowest fall ${slowestFall.toFixed(2)} s), the rest were saved by a ledge grab or still landed`);
    expect(fatal).toBeGreaterThan(jumps.length);
  });
});
