/**
 * The edges of the roofs, on the real level. A parapet is something to slide along, and never
 * something the interact key takes the player over: at every roof, walking and sprinting at
 * every edge from five headings, E offers nothing where only the street lies behind, and
 * pressing it never ends below the kill plane.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { PlayerController } from '../../src/player/PlayerController';
import { createNeutralInput } from '../../src/player/PlayerTypes';
import type { ContextAction, InputFrame } from '../../src/player/PlayerTypes';
import { KILL_Y, ROOFS, buildLevel } from '../../src/world/Level';
import type { Roof } from '../../src/world/Level';
import { worldOf } from '../support/RoutePilot';

const world = worldOf(buildLevel());
const DEG = Math.PI / 180;
const DT = PLAYER.fixedDt;
/** Samples start this far inside the edge they head for... */
const INSET = 2;
/** ...one every this many metres along it... */
const SPACING = 2;
/** ...and head for it at these angles off the square approach. */
const HEADINGS = [0, 35, -35, 70, -70];
/** A body pressed against a parapet has its centre this far inside the roof's outline. */
const AGAINST_PARAPET = 0.3 + PLAYER.radius;

interface Side {
  name: string;
  /** Yaw that looks squarely out over this edge. */
  yaw: number;
  /** Unit vector pointing out over it. */
  outX: number;
  outZ: number;
}

const SIDES: readonly Side[] = [
  { name: 'north', yaw: 0, outX: 0, outZ: -1 },
  { name: 'west', yaw: 90 * DEG, outX: -1, outZ: 0 },
  { name: 'south', yaw: 180 * DEG, outX: 0, outZ: 1 },
  { name: 'east', yaw: -90 * DEG, outX: 1, outZ: 0 },
];

interface Sample {
  label: string;
  roof: Roof;
  side: Side;
  x: number;
  z: number;
  /** Degrees off the square approach. */
  off: number;
  yaw: number;
}

function samples(): Sample[] {
  const list: Sample[] = [];
  for (const [name, roof] of Object.entries(ROOFS)) {
    for (const side of SIDES) {
      const length = side.outX === 0 ? roof.maxX - roof.minX : roof.maxZ - roof.minZ;
      for (let along = 1; along <= length - 1; along += SPACING) {
        const x = side.outX === 0 ? roof.minX + along : side.outX < 0 ? roof.minX + INSET : roof.maxX - INSET;
        const z = side.outZ === 0 ? roof.minZ + along : side.outZ < 0 ? roof.minZ + INSET : roof.maxZ - INSET;
        for (const off of HEADINGS) {
          const label = `${name} ${side.name} edge, ${along} m along, ${off} degrees off square`;
          list.push({ label, roof, side, x, z, off, yaw: side.yaw + off * DEG });
        }
      }
    }
  }
  return list;
}

/** A player standing on the floor of the sample's roof, or null where something else stands there. */
function standAt(sample: Sample): PlayerController | null {
  const r = PLAYER.radius - 1e-3;
  const feet = sample.roof.y + 0.05;
  if (world.overlapsBounds(sample.x - r, feet, sample.z - r, sample.x + r, feet + PLAYER.standHeight, sample.z + r)) return null;
  const player = new PlayerController(world);
  player.respawn({ x: sample.x, y: feet, z: sample.z, yaw: sample.yaw });
  run(player, createNeutralInput(sample.yaw), 0.3);
  const state = player.state;
  return state.grounded && Math.abs(state.position.y - sample.roof.y) < 0.3 ? player : null;
}

function run(player: PlayerController, frame: InputFrame, seconds: number): void {
  for (let tick = Math.round(seconds / DT); tick > 0; tick--) player.step(frame);
}

/** Distance from the feet centre to the edge the sample heads for, measured inward. */
function insideEdge(sample: Sample, player: PlayerController): number {
  const { roof, side } = sample;
  const position = player.state.position;
  if (side.outX !== 0) return side.outX < 0 ? position.x - roof.minX : roof.maxX - position.x;
  return side.outZ < 0 ? position.z - roof.minZ : roof.maxZ - position.z;
}

/** True when nothing at all stands or lies beyond the edge in front of the player: only the street. */
function overTheStreet(sample: Sample, player: PlayerController): boolean {
  const { roof, side } = sample;
  const position = player.state.position;
  const reach = 2.5;
  const half = PLAYER.radius;
  const edgeX = side.outX < 0 ? roof.minX : roof.maxX;
  const edgeZ = side.outZ < 0 ? roof.minZ : roof.maxZ;
  const minX = side.outX === 0 ? position.x - half : side.outX < 0 ? edgeX - reach : edgeX + 0.05;
  const maxX = side.outX === 0 ? position.x + half : side.outX < 0 ? edgeX - 0.05 : edgeX + reach;
  const minZ = side.outZ === 0 ? position.z - half : side.outZ < 0 ? edgeZ - reach : edgeZ + 0.05;
  const maxZ = side.outZ === 0 ? position.z + half : side.outZ < 0 ? edgeZ - 0.05 : edgeZ + reach;
  return !world.overlapsBounds(minX, roof.y - 4, minZ, maxX, roof.y + 3, maxZ);
}

/**
 * Presses E once and touches nothing else until the player is at rest (or 4 s have passed).
 * Returns true when the player ended below the kill plane.
 */
function pressInteractAndLetGo(player: PlayerController, yaw: number): boolean {
  const state = player.state;
  const frame = createNeutralInput(yaw);
  frame.interactPressed = true;
  let still = 0;
  for (let tick = 0; tick < 4 / DT; tick++) {
    player.step(frame);
    frame.interactPressed = false;
    if (state.position.y < KILL_Y) return true;
    still = state.grounded && state.mode === 'ground' && state.speed < 0.01 ? still + 1 : 0;
    // Half a second at rest (longer than a buffered press lives): nothing more will happen.
    if (still > 0.5 / DT) return false;
  }
  return false;
}

const SAMPLES = samples();

describe('the interact key at the edge of a roof', () => {
  it('offers nothing against a parapet with only the street behind it, and takes a standing player nowhere fatal', () => {
    const offered: string[] = [];
    const fatal: string[] = [];
    let againstTheStreet = 0;
    let tested = 0;
    const roofsSeen = new Set<Roof>();
    for (const sample of SAMPLES) {
      const player = standAt(sample);
      if (!player) continue;
      const state = player.state;
      const frame = createNeutralInput(sample.yaw);
      frame.moveZ = 1;
      run(player, frame, 1.2);
      frame.moveZ = 0;
      run(player, frame, 0.4);
      // An opening in the parapet (a take-off, a bridge gate): the walk went out through it.
      if (!state.grounded || state.position.y < sample.roof.y - 0.5) continue;
      tested++;
      const context: ContextAction = state.context;
      const place = `${sample.label} at (${state.position.x.toFixed(2)}, ${state.position.y.toFixed(2)}, ${state.position.z.toFixed(2)})`;
      if (sample.off === 0 && insideEdge(sample, player) < AGAINST_PARAPET + 0.05 && overTheStreet(sample, player)) {
        againstTheStreet++;
        roofsSeen.add(sample.roof);
        if (context !== 'none') offered.push(`${place}: ${context}`);
      }
      if (pressInteractAndLetGo(player, sample.yaw)) fatal.push(`${place}: ${context}`);
    }
    // Every roof has such parapets, and plenty of them were stood against.
    expect(roofsSeen.size).toBe(Object.keys(ROOFS).length);
    expect(againstTheStreet).toBeGreaterThan(250);
    expect(tested).toBeGreaterThan(2000);
    expect(offered).toEqual([]);
    expect(fatal).toEqual([]);
  });

  it('takes a sprinting player nowhere fatal either, whatever it offers on the way to the edge', () => {
    const fatal: string[] = [];
    let prompts = 0;
    let moves = 0;
    for (const sample of SAMPLES) {
      const player = standAt(sample);
      if (!player) continue;
      const state = player.state;
      const frame = createNeutralInput(sample.yaw);
      frame.moveZ = 1;
      frame.sprint = true;
      // Sprint at the edge (and, held off by the parapet, along it) until the first prompt.
      let context: ContextAction = 'none';
      for (let tick = 0; tick < 2 / DT && context === 'none'; tick++) {
        player.step(frame);
        if (state.position.y < sample.roof.y - 0.5) break;
        if (state.mode === 'ground') context = state.context;
      }
      if (context === 'none') continue;
      prompts++;
      const place = `${sample.label}, ${context} at (${state.position.x.toFixed(2)}, ${state.position.y.toFixed(2)}, ${state.position.z.toFixed(2)}) at ${state.speed.toFixed(1)} m/s`;
      const actions = { vault: 0, mantle: 0 };
      const count = player.onEvent((event) => {
        if (event.type === 'vaultStart') actions.vault++;
        if (event.type === 'mantleStart') actions.mantle++;
      });
      // E, and every other key let go: whatever happens now is the move's own doing.
      if (pressInteractAndLetGo(player, sample.yaw)) fatal.push(place);
      count();
      moves += actions.vault + actions.mantle;
    }
    // The sweep does meet things to vault and climb: it is not passing for want of prompts.
    expect(prompts).toBeGreaterThan(300);
    expect(moves).toBeGreaterThan(300);
    expect(fatal).toEqual([]);
  });
});

describe('a parapet met at an angle', () => {
  /**
   * True when a body with its feet at (x, y, z) stands flat against a wall on the sample's side:
   * the wall is there, a hand's width beyond the body, across the whole of its width.
   */
  function leaning(sample: Sample, x: number, y: number, z: number): boolean {
    const { outX, outZ } = sample.side;
    const faceX = x + outX * (PLAYER.radius + 0.005);
    const faceZ = z + outZ * (PLAYER.radius + 0.005);
    for (const across of [-0.25, 0, 0.25]) {
      // Across the body is along the wall: the horizontal axis the edge does not face.
      const px = faceX + Math.abs(outZ) * across;
      const pz = faceZ + Math.abs(outX) * across;
      if (!world.overlapsBounds(px - 0.004, y + 0.5, pz - 0.004, px + 0.004, y + 0.9, pz + 0.004)) return false;
    }
    return true;
  }

  /** True when nothing stands in a body with its feet at (x, y, z). */
  function clear(x: number, y: number, z: number): boolean {
    const r = PLAYER.radius - 1e-3;
    return !world.overlapsBounds(x - r, y + PLAYER.stepHeight + 0.01, z - r, x + r, y + PLAYER.standHeight - 0.01, z + r);
  }

  it.each([35, 70])('is slid along at the pace the keys ask for, %i degrees off square', (off) => {
    const wanted = PLAYER.runSpeed * Math.sin(off * DEG);
    const roofsSeen = new Set<Roof>();
    let slides = 0;
    for (const sample of SAMPLES) {
      if (Math.abs(sample.off) !== off) continue;
      const player = standAt(sample);
      if (!player) continue;
      const state = player.state;
      const position = state.position;
      const frame = createNeutralInput(sample.yaw);
      frame.moveZ = 1;
      // Walk until the body leans on the parapet.
      let met = false;
      for (let tick = 0; tick < 1.5 / DT && !met; tick++) {
        player.step(frame);
        met = leaning(sample, position.x, position.y, position.z);
      }
      if (!met || !state.grounded) continue;
      // Only where the next two metres of wall are plain wall: no corner, no opening, nothing standing against it.
      const alongX = sample.side.outX === 0 ? Math.sign(-Math.sin(sample.yaw)) : 0;
      const alongZ = sample.side.outX === 0 ? 0 : Math.sign(-Math.cos(sample.yaw));
      let plain = true;
      for (let step = 1; step <= 7 && plain; step++) {
        const x = position.x + alongX * 0.3 * step;
        const z = position.z + alongZ * 0.3 * step;
        plain = clear(x, position.y, z) && leaning(sample, x, position.y, z);
      }
      if (!plain) continue;

      run(player, frame, 0.15);
      const depth = insideEdge(sample, player);
      // The parapet itself, not something that stands in front of it.
      if (Math.abs(depth - AGAINST_PARAPET) > 1e-6) continue;
      const fromX = position.x;
      const fromZ = position.z;
      run(player, frame, 0.1);
      const pace = Math.hypot(position.x - fromX, position.z - fromZ) / 0.1;
      expect(insideEdge(sample, player), sample.label).toBeCloseTo(depth, 9);
      // At least four fifths of what the keys ask for along the wall after a quarter of a second, and never more.
      expect(pace, sample.label).toBeGreaterThanOrEqual(0.8 * wanted);
      expect(pace, sample.label).toBeLessThanOrEqual(wanted + 1e-6);
      slides++;
      roofsSeen.add(sample.roof);
    }
    expect(slides).toBeGreaterThan(100);
    expect(roofsSeen.size).toBeGreaterThan(19);
  });
});

describe('the interact key with the movement keys kept down', () => {
  interface Outcome {
    /** The body went out over the outline of the roof it started on, or more than half a metre below its floor. */
    leftTheRoof: boolean;
    /** It ended below the kill plane. */
    fell: boolean;
    vaults: number;
    climbs: number;
  }

  /**
   * Forward (and sprint) held from a standstill for `seconds`, with E pressed every `pressEvery`
   * seconds from `pressFrom` on, or never when `pressEvery` is 0. Nothing is let go when a move
   * starts: what the keys do after it is part of the run. The run is over early once the body
   * has stood still for half a second with the keys down (held in a corner, several presses
   * with no answer): nothing more will happen.
   */
  function hold(player: PlayerController, roof: Roof, yaw: number, sprint: boolean, seconds: number, pressEvery: number, pressFrom = 0): Outcome {
    const outcome: Outcome = { leftTheRoof: false, fell: false, vaults: 0, climbs: 0 };
    const stop = player.onEvent((event) => {
      if (event.type === 'vaultStart') outcome.vaults++;
      if (event.type === 'mantleStart') outcome.climbs++;
    });
    const state = player.state;
    const frame = createNeutralInput(yaw);
    frame.moveZ = 1;
    frame.sprint = sprint;
    const every = Math.round(pressEvery / DT);
    const from = Math.round(pressFrom / DT);
    let still = 0;
    for (let tick = 0; tick < seconds / DT && !outcome.fell && still <= 0.5 / DT; tick++) {
      frame.interactPressed = every > 0 && tick >= from && (tick - from) % every === 0;
      player.step(frame);
      const { x, y, z } = state.position;
      if (y < roof.y - 0.5 || x < roof.minX || x > roof.maxX || z < roof.minZ || z > roof.maxZ) outcome.leftTheRoof = true;
      if (y < KILL_Y) outcome.fell = true;
      still = tick >= from && state.grounded && state.mode === 'ground' && state.speed < 0.01 ? still + 1 : 0;
    }
    stop();
    return outcome;
  }

  function placed(roof: Roof, x: number, z: number, yaw: number): PlayerController {
    const player = new PlayerController(world);
    player.respawn({ x, y: roof.y, z, yaw });
    return player;
  }

  // Three runs that ended in the street: E climbed onto what stands at the end of a low wall beside
  // the parapet (the wall's own end, an AC unit, a hedge), and with the keys still down the body
  // went on from that top onto the parapet and off the building.
  it.each([
    { name: 'start roof, sprinting into the west end of the warm-up wall', roof: ROOFS.start, x: -7.5, z: -13.8, yaw: 160, sprint: true, every: 0.1, from: 0 },
    { name: 'gauntlet roof, sprinting at 45 degrees into the east end of the vault block', roof: ROOFS.link, x: 190.85, z: -53.3, yaw: -135, sprint: true, every: 0.1, from: 0 },
    { name: 'pier roof, walking at 45 degrees into the east end of the vault block', roof: ROOFS.pier, x: 193.6, z: 60.3, yaw: -135, sprint: false, every: 0.2, from: 0.5 },
  ])('keeps the player on the building: $name', ({ roof, x, z, yaw, sprint, every, from }) => {
    const quiet = hold(placed(roof, x, z, yaw * DEG), roof, yaw * DEG, sprint, 6, 0);
    expect(quiet.leftTheRoof).toBe(false);

    const mashed = hold(placed(roof, x, z, yaw * DEG), roof, yaw * DEG, sprint, 6, every, from);
    // The key is not dead there: it starts a move, and the move ends on this roof.
    expect(mashed.vaults + mashed.climbs).toBeGreaterThan(0);
    expect(mashed.fell).toBe(false);
    expect(mashed.leftTheRoof).toBe(false);
  });

  it('is never what takes a sprinting player off a roof that the same keys without it keep them on', () => {
    const killed: string[] = [];
    let moves = 0;
    let climbs = 0;
    let runs = 0;
    for (const sample of SAMPLES) {
      const player = standAt(sample);
      if (!player) continue;
      runs++;
      const mashed = hold(player, sample.roof, sample.yaw, true, 5, 0.1);
      moves += mashed.vaults + mashed.climbs;
      climbs += mashed.climbs;
      if (!mashed.fell) continue;
      // Through an opening in the parapet the same run leaves the roof without the key as well:
      // that is the sprint's doing, wherever it ends. Only a roof that holds the player counts.
      const quiet = standAt(sample);
      if (quiet && !hold(quiet, sample.roof, sample.yaw, true, 5, 0).leftTheRoof) killed.push(sample.label);
    }
    // The sweep climbs onto plenty of furniture on its way: it is not passing for want of moves.
    expect(runs).toBeGreaterThan(2000);
    expect(moves).toBeGreaterThan(400);
    expect(climbs).toBeGreaterThan(100);
    expect(killed).toEqual([]);
  });
});
