/**
 * Set dressing: what makes the line a place. Rooftop plant and furniture on the roofs of the six
 * sections, off the line, and the neighbouring masses of the middle distance, between the line
 * and the background city.
 *
 * Nothing here is part of the line, and nothing here is in play:
 *  - no solid can be held or run along, none stands within 2.5 m of the intended line, on a
 *    landing zone or in a run-up, and the route's livery (signal, white) is never used;
 *  - furniture on a roof is either LOW (never a better step than the top of a 1.4 m parapet) or
 *    TALL (3.4 m and more: out of reach even from a parapet top, 1.4 + 1.27 + 0.3 = 2.97 m);
 *  - a gap between two solids is either closed (a joint) or a passage two metres wide;
 *  - a neighbouring mass is either HIGH (its roof 4.5 m or more above every route roof within
 *    12 m, and under the roof limit the background city keeps for the Terminus, the line and
 *    the sun) or DEEP (under the kill height), so nobody can ever stand on one;
 *  - scenery with volume (tanks, antennas) stands only on roofs nobody gets to.
 *
 * World axes: +X east, +Y up, +Z south (north is -Z). The sun stands in the south-west, so shadows
 * fall east and north: what is tall stands east or north of the line, or far enough west.
 */
import { aabb } from '../../core/math';
import { HEADING, type LevelBuilder, type Rect, rect, rectAt } from '../LevelBuilder';
import type { SolidStyle } from '../LevelTypes';
import { CREST_Z, EXCHANGE_WEST, FARSIDE, KILL_HEIGHT, NO_HOLD, PARAPET_THICKNESS, SCREEN, SUMMIT_EAST, TERRACE_SOUTH, TERRACE_WEST } from './Kit';
import { DECK_Y as PLATFORM_Y, PLATFORM } from './Section1';
import { ANNEX, ANNEX_Y, BULKHEAD, RISE, RISE_Y, SKIP_ONE, SKIP_TWO, SKIP_Y } from './Section2';
import { LOWER_FLOOR, PLANT_EAST, PLANT_HEIGHT, PODIUM_EAST, PODIUM_NORTH, PODIUM_SOUTH, PODIUM_WEST, SPOOL, STACK, STEP_X, THREAD, UPPER_FLOOR, VENT_ONE, VENT_THREE, VENT_TWO } from './Section3';
import { BAY_LIP, EXCHANGE_TOP, LONGWALL, LONGWALL_TOP } from './Section4';
import { BRIDGE, FARSIDE_Y, FIN, FIN_DECK, FIN_Y } from './Section5';
import { MAST_TOP, MAST_TOP_Y, PIER_ONE, PIER_TWO, RUNWAY_ONE, RUNWAY_ONE_Y, TERMINUS_DECK, TERMINUS_Y } from './Section6';

// ------------------------------------------------------------------ the rules as dimensions

/** Furniture a player can get on top of is this tall at most: lower than the top of a parapet. */
const LOW = 1.1;
/** Two solids either touch (a joint this wide at most) or leave a passage this wide. */
const JOINT = 0.1;
const PASSAGE = 2;
/** Roofs under the kill height: seen over an edge, never stood on. Nothing on them rises above it either. */
const DEEP_ROOF = KILL_HEIGHT - 4;
const DEEP_PLANT = 1.6;
/** Thickness of paint against a face. */
const PAINT = 0.02;

// ------------------------------------------------------------------ the kit of parts

/** A roof's number, stencilled tone on tone beside the line: two characters this size. */
const ROOF_CODE = { width: 2.0, height: 1.2 };
/** On the roofs of Leg A the number lies this far east of the line, just outside the 4.8 m of the marks. */
const CODE_EAST = 4.6;
/** Flush skylights lie either side of the lane, clear of its marks. */
const SKYLIGHT = { inner: 4.8, width: 1.8, length: 3.0, gap: 1.2, first: 3.0 };
const TANK = { diameter: 2.6, height: 3.0 };
/** An antenna's cross-arms reach this far across. */
const ANTENNA_SPREAD = 2.0;
const DOOR = { width: 1.1, height: 2.1, proud: 0.08 };
/** Pipes laid along the foot of a parapet. */
const PIPE = 0.3;
/** The duct run along the Annex's west screen. */
const ANNEX_DUCT = { width: 0.7, height: 0.6 };

/** A neighbouring mass: a tower nobody can stand on (see the header), hold or run along. */
function mass(b: LevelBuilder, footprint: Rect, top: number, name: string, style: SolidStyle = 'comb'): void {
  b.building(footprint, top, { ...NO_HOLD, style, name });
}

/** Air-handling units side by side along x, filling `footprint`, with closed joints between them. */
function units(b: LevelBuilder, footprint: Rect, floor: number, count: number, name: string, height = LOW): void {
  const width = (footprint.x1 - footprint.x0 - JOINT * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    const x = footprint.x0 + i * (width + JOINT);
    b.box('unit', rect(x, footprint.z0, x + width, footprint.z1), floor, floor + height, { ...NO_HOLD, name });
  }
}

/** Flush skylight: glass let into a deck. It is paint, and carries whoever crosses it. */
function skylight(b: LevelBuilder, footprint: Rect, y: number): void {
  b.deckMarking(footprint, y, 'glass', 'band');
}

/** A roof's number, read by whoever arrives heading north (or east, on the podium). */
function roofCode(b: LevelBuilder, code: string, x: number, z: number, y: number, heading: number = HEADING.north): void {
  const box = heading === HEADING.north ? rectAt(x, z, ROOF_CODE.width, ROOF_CODE.height) : rectAt(x, z, ROOF_CODE.height, ROOF_CODE.width);
  b.deckLabel(box, y, code, 'base', heading);
}

/** Drum on a roof nobody reaches. Scenery: it does not collide. */
function tank(b: LevelBuilder, x: number, z: number, roofY: number, height = TANK.height, diameter = TANK.diameter): void {
  const r = diameter / 2;
  b.decorate('tank', aabb(x - r, roofY, z - r, x + r, roofY + height, z + r), 'metal');
}

/** Antenna on a roof nobody reaches. Scenery: it does not collide. */
function antenna(b: LevelBuilder, x: number, z: number, roofY: number, height: number): void {
  const r = ANTENNA_SPREAD / 2;
  b.decorate('mast', aabb(x - r, roofY, z - r, x + r, roofY + height, z + r), 'dark');
}

/** A pipe lying against the inner face of a south parapet (at `face`), from `x0` to `x1`. */
function parapetPipe(b: LevelBuilder, x0: number, x1: number, face: number, floor: number, name: string): void {
  b.solid('pipe', aabb(x0, floor, face - PIPE, x1, floor + PIPE, face), { ...NO_HOLD, tone: 'alt', name });
}

export function dressCourse(b: LevelBuilder): void {
  departure(b);
  skipline(b);
  underline(b);
  sideline(b);
  interchange(b);
  express(b);
}

// ------------------------------------------------------------------ section 1, Departure

/** The line-map pylon stands ahead of Stop 01 and left of the line: a slab with its broad, sunlit face toward the start. */
const PYLON = { x: -9.3, ahead: 10, width: 1.8, depth: 0.5, height: 3.8 };

/**
 * Platform One: a transit platform, the cleanest roof on the line. Nothing stands within 6 m of
 * the line, and nothing here is a step up toward the screens or the duct (3.2 m).
 */
function departure(b: LevelBuilder): void {
  const y = PLATFORM_Y;
  const east = PLATFORM.x1 - SCREEN.thickness - PASSAGE;
  const south = PLATFORM.z1 - SCREEN.thickness - PASSAGE;

  // The depot end, behind the start: two air-handling units, for whoever looks round before leaving.
  units(b, rect(east - 5.6, south - 2.4, east, south), y, 2, 'Platform One unit');

  // The line-map pylon: the first upright thing in the opening view, and the size of a person.
  // TALL, and nothing near it to step from.
  const pylon = rectAt(PYLON.x, -PYLON.ahead, PYLON.width, PYLON.depth);
  b.box('block', pylon, y, y + PYLON.height, { ...NO_HOLD, tone: 'alt', name: 'line-map pylon' });
  b.decorate('label', aabb(PYLON.x - 0.5, y + 2.5, pylon.z1, PYLON.x + 0.5, y + 3.5, pylon.z1 + PAINT), 'dark', { text: 'M', yaw: HEADING.south });
  b.decorate('label', aabb(PYLON.x - 0.6, y + 2.05, pylon.z1, PYLON.x + 0.6, y + 2.35, pylon.z1 + PAINT), 'dark', { text: 'LINE M', yaw: HEADING.south });
  // The roof's number lies on the deck at its foot.
  roofCode(b, 'A1', PYLON.x, pylon.z1 + 1.65, y);

  // Flush skylights either side of the lane up to the pipe run: the rhythm of a platform, and
  // ground that visibly moves past once the sprint begins.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = -(SKYLIGHT.first + i * (SKYLIGHT.length + SKYLIGHT.gap));
      skylight(b, rect(side * SKYLIGHT.inner, z - SKYLIGHT.length, side * (SKYLIGHT.inner + SKYLIGHT.width), z), y);
    }
  }

  // Middle distance, east: the depot block, a sunlit pinstriped wall beyond the screens that
  // frames the opening view on the right. Its shadow falls away from the platform.
  const depot = rect(PLATFORM.x1 + 6.6, PLATFORM.z0 + 2.8, PLATFORM.x1 + 24.6, PLATFORM.z1 - 7.6);
  const depotTop = y + 9.5;
  mass(b, depot, depotTop, 'depot block');
  tank(b, depot.x0 + 3, depot.z0 + 6, depotTop);
  tank(b, depot.x0 + 3, depot.z0 + 9.4, depotTop);
  antenna(b, depot.x0 + 11, depot.z1 - 9, depotTop, 9);

  // Middle distance, west: the first block of the row that walls the Skipline's canyon. Low and
  // far enough for its shadow to stop short of the platform.
  mass(b, rect(PLATFORM.x0 - 30.6, ANNEX.z0 + 1.2, PLATFORM.x0 - 12.6, PLATFORM.z1 - 3.6), y + 6, 'west row, block one', 'grid');
}

// ------------------------------------------------------------------ section 2, Skipline

/**
 * The stepping roofs stay bare: one object each, as built (bulkhead, unit row, mast). They get
 * their numbers, the bulkhead gets its door, and the west side gets its canyon wall, with the
 * streets between the blocks where the line jumps. The east stays open: that is where the
 * Terminus stands.
 */
function skipline(b: LevelBuilder): void {
  // The Annex is still the platform: its skylights carry on, and its number lies beyond the east one.
  for (const side of [-1, 1]) {
    skylight(b, rect(side * SKYLIGHT.inner, ANNEX.z0 + 2.8, side * (SKYLIGHT.inner + SKYLIGHT.width), ANNEX.z0 + 7.6), ANNEX_Y);
  }
  roofCode(b, 'A2', SKYLIGHT.inner + SKYLIGHT.width + 2.6, ANNEX.z1 - 2.2, ANNEX_Y);
  // A duct run along the foot of the west screen, closed against it and against the parapet: the
  // one thing with volume on this roof, far from the line and LOW.
  const ductFace = ANNEX.x0 + SCREEN.thickness;
  b.solid('duct', aabb(ductFace, ANNEX_Y, ANNEX.z0 + PARAPET_THICKNESS, ductFace + ANNEX_DUCT.width, ANNEX_Y + ANNEX_DUCT.height, ANNEX.z1 - PASSAGE), { ...NO_HOLD, name: 'Annex duct run' });

  // A door in the stair bulkhead, on the face toward the landing: what the block is, and how big
  // a person is. It lies flat against the wall, outside the landing lane.
  const doorX = SKIP_ONE.x0 + BULKHEAD.width;
  const doorZ = SKIP_ONE.z1 - BULKHEAD.length / 2;
  b.solid('door', aabb(doorX, SKIP_Y, doorZ - DOOR.width / 2, doorX + DOOR.proud, SKIP_Y + DOOR.height, doorZ + DOOR.width / 2), { ...NO_HOLD, name: 'Skip One bulkhead door' });

  roofCode(b, 'B1', CODE_EAST, SKIP_ONE.z1 - 2.6, SKIP_Y);
  roofCode(b, 'B2', CODE_EAST, SKIP_TWO.z1 - 2.6, SKIP_Y);
  roofCode(b, 'B3', CODE_EAST, RISE.z1 - 2.6, RISE_Y);

  // The canyon wall: two blocks 16 to 18 m west of the roofs, a facade passing on the left at
  // speed. The streets between the blocks lie where the line jumps (Annex gap, Skip One gap, the
  // Plunge), so every jump crosses a canyon that runs on into the haze.
  const two = rect(SKIP_ONE.x0 - 31.6, SKIP_ONE.z0 + 1.7, SKIP_ONE.x0 - 15.6, SKIP_ONE.z1 - 3.3);
  mass(b, two, SKIP_Y + 11.5, 'west row, block two');
  tank(b, two.x1 - 2.6, two.z1 - 3, SKIP_Y + 11.5);
  const three = rect(SKIP_TWO.x0 - 36.8, RISE.z0 + 1.5, SKIP_TWO.x0 - 17.8, SKIP_TWO.z1 - 2.3);
  mass(b, three, SKIP_Y + 8.5, 'west row, block three');
  antenna(b, three.x1 - 4, three.z0 + 8, SKIP_Y + 8.5, 8);
}

// ------------------------------------------------------------------ section 3, Underline

/**
 * Spool, the Thread and the plant floor of the Exchange, the busiest roof on the line. Plant
 * stands against the Exchange face and along the south parapet, in the bays between the vents:
 * outside the 7.2 m the lane keeps clear, two metres from every vent, and LOW, so nothing is a
 * step toward a vent top (3.2 m).
 */
function underline(b: LevelBuilder): void {
  // Spool: a bone pipe run along the east parapet, from a valve cabinet near the landing edge.
  const spoolEast = SPOOL.x1 - PARAPET_THICKNESS;
  const pipesNorth = SPOOL.z0 + PARAPET_THICKNESS;
  const pipesSouth = SPOOL.z1 - 2.4;
  const pipe = 0.45;
  for (let i = 0; i < 2; i++) {
    const x1 = spoolEast - i * (pipe + JOINT / 2);
    b.solid('pipe', aabb(x1 - pipe, UPPER_FLOOR, pipesNorth, x1, UPPER_FLOOR + pipe, pipesSouth), { ...NO_HOLD, tone: 'alt', name: 'Spool pipe run' });
  }
  b.box('block', rect(spoolEast - 2 * pipe - JOINT / 2, pipesSouth, spoolEast, pipesSouth + 1), UPPER_FLOOR, UPPER_FLOOR + 0.9, { ...NO_HOLD, name: 'Spool valve cabinet' });
  roofCode(b, 'B4', CODE_EAST, SPOOL.z1 - 2.6, UPPER_FLOOR);

  // Under the Thread: a roof 24 m down in the canyon it crosses, with plant the size of toys.
  // Height, read over the edge of a beam that has no rails.
  const below = rect(THREAD.x1 + 3.8, PODIUM_SOUTH + PASSAGE, THREAD.x1 + 29.8, SPOOL.z0 - PASSAGE);
  mass(b, below, DEEP_ROOF, 'roof under the Thread', 'grid');
  units(b, rect(below.x0 + 3, below.z0 + 2.4, below.x0 + 9.2, below.z1 - 2.4), DEEP_ROOF, 2, 'unit under the Thread', DEEP_PLANT);
  skylight(b, rect(below.x0 + 12, below.z0 + 1.6, below.x0 + 14, below.z1 - 1.6), DEEP_ROOF);
  skylight(b, rect(below.x0 + 15.2, below.z0 + 1.6, below.x0 + 17.2, below.z1 - 1.6), DEEP_ROOF);
  tank(b, below.x1 - 4, below.z0 + 4, DEEP_ROOF, DEEP_PLANT, 3.2);

  // The canyon wall carries on: a glass block beside Spool, then the canyon the Thread crosses,
  // then a block beyond the podium's west end that closes the view back along Leg B.
  mass(b, rect(SPOOL.x0 - 26.4, SPOOL.z0 + 0.5, SPOOL.x0 - 14.4, SPOOL.z1 - 2.5), UPPER_FLOOR + 12.2, 'west row, block four', 'sheet');
  const five = rect(PODIUM_WEST - 35.6, PODIUM_NORTH - 18.7, PODIUM_WEST - 17.6, PODIUM_SOUTH - 1);
  mass(b, five, UPPER_FLOOR + 12.7, 'west row, block five');
  tank(b, five.x1 - 3, five.z1 - 4, UPPER_FLOOR + 12.7);

  // The plant block's top is out of everyone's reach: two drums and an antenna, seen from Spool
  // and across the Thread, say what this roof is before the first vent does.
  const blockTop = UPPER_FLOOR + PLANT_HEIGHT;
  const blockX = (PODIUM_WEST + PLANT_EAST) / 2;
  tank(b, blockX, PODIUM_SOUTH - 3.4, blockTop, 2.4, 2.4);
  tank(b, blockX, PODIUM_SOUTH - 6.6, blockTop, 2.4, 2.4);
  antenna(b, blockX, PODIUM_NORTH + 3.2, blockTop, 7);
  roofCode(b, 'C1', 9.75, PODIUM_SOUTH - 2.7, UPPER_FLOOR, HEADING.east);

  // Between the vents, against the Exchange: air-handling units with a bone riser up the face.
  const againstExchange = (x0: number, x1: number, count: number): void => {
    units(b, rect(x0, PODIUM_NORTH, x1, PODIUM_NORTH + 2.4), UPPER_FLOOR, count, 'podium unit');
    b.solid('pipe', aabb(x1 - 1.2, UPPER_FLOOR + LOW, PODIUM_NORTH, x1 - 1.2 + PIPE, EXCHANGE_TOP, PODIUM_NORTH + PIPE), { ...NO_HOLD, tone: 'alt', name: 'podium riser' });
  };
  againstExchange(EXCHANGE_WEST + PASSAGE, VENT_TWO.x0 - PASSAGE, 2);
  againstExchange(VENT_TWO.x1 + PASSAGE, STEP_X - PASSAGE, 1);

  // Opposite, a pipe along the foot of the south parapet in the same two bays: a line beside the
  // lane that runs the way the line runs.
  const southFace = PODIUM_SOUTH - PARAPET_THICKNESS;
  parapetPipe(b, VENT_ONE.x1 + PASSAGE, VENT_TWO.x0 - PASSAGE, southFace, UPPER_FLOOR, 'podium pipe');
  parapetPipe(b, VENT_TWO.x1 + PASSAGE, STEP_X - PASSAGE, southFace, UPPER_FLOOR, 'podium pipe');

  // Lower floor, where the slide runs out and the line turns north: one unit against the south
  // parapet, piped to the exhaust stacks in the corner.
  const unitWest = VENT_THREE.x1 + PASSAGE;
  const unitEast = unitWest + 3.6;
  units(b, rect(unitWest, southFace - 2.4, unitEast, southFace), LOWER_FLOOR, 1, 'lower floor unit');
  parapetPipe(b, unitEast, PODIUM_EAST - STACK.size, southFace, LOWER_FLOOR, 'stack feed pipe');

  // The Exchange's own roof, 7.7 m above the lane: drums and an antenna over its crown, east of
  // where the Terminus stands as Leg A sees it and far enough west for their shadows to stay off
  // the terrace's take-off.
  const exchange = rect(EXCHANGE_WEST, BAY_LIP, TERRACE_WEST, TERRACE_SOUTH);
  tank(b, exchange.x1 - 6.8, exchange.z1 - 3.2, EXCHANGE_TOP);
  tank(b, exchange.x1 - 3.4, exchange.z1 - 3.2, EXCHANGE_TOP);
  antenna(b, exchange.x1 - 11, exchange.z1 - 3, EXCHANGE_TOP, 7);
}

// ------------------------------------------------------------------ section 4, Sideline

/**
 * The wall run wants nothing beside it: an empty terrace, 96 m of wall, the west open to the
 * horizon. What is added stands on top of the Longwall and behind it, where it is seen from the
 * podium and from Leg A and never from the terraces.
 */
function sideline(b: LevelBuilder): void {
  // Drums along the south end of the Longwall's roof, 7.9 m above the terraces: the wall that
  // Leg B runs at gets a crown, which sinks out of sight as the line comes under it.
  for (let i = 0; i < 3; i++) tank(b, LONGWALL.x0 + 4, LONGWALL.z1 - 5 - i * 4.4, LONGWALL_TOP, 3.0, 3.4);

  // Behind the Longwall, a glass tower: the one tall neighbour of the line, bottle green above
  // the bone wall for the whole of Leg B. Its shadow falls away to the east.
  const tower = rect(LONGWALL.x1 + 4.8, LONGWALL.z1 - 64, LONGWALL.x1 + 24.8, LONGWALL.z1 - 14);
  const towerTop = LONGWALL_TOP + 19;
  mass(b, tower, towerTop, 'tower behind the Longwall', 'sheet');
  antenna(b, tower.x0 + 5, tower.z1 - 6, towerTop, 10);

  // South of the Longwall's end, a block that carries the wall of facades on past the stacks.
  mass(b, rect(LONGWALL.x0 + 3.6, LONGWALL.z1 + 4, LONGWALL.x0 + 27.6, LONGWALL.z1 + 33), LOWER_FLOOR + 11.9, 'block south of the Longwall', 'grid');
}

// ------------------------------------------------------------------ section 5, Interchange

/**
 * Farside gets its number and one group of plant in its empty north-west corner, and the fin a
 * crown. The Fin deck, Underfin, the Catch roof and the Stair stay as built: nothing to stand on
 * beside a wall-run lip, and the climb opens out. Neighbours: a block across from the fin, a roof
 * far below the pipe bridge, and a roof east of the Stair.
 */
function interchange(b: LevelBuilder): void {
  // Two units in Farside's north-west corner, past the barrier: in view from the stop ring, a
  // passage away from both parapets and from the rail, and west of the run-up to the strip.
  const west = FARSIDE.x0 + PARAPET_THICKNESS + PASSAGE;
  const north = FARSIDE.z0 + PARAPET_THICKNESS + PASSAGE;
  units(b, rect(west, north, west + 3.6, north + 2.8), FARSIDE_Y, 2, 'Farside unit');
  roofCode(b, 'E1', west + 1.8, FARSIDE.z1 - 1.8, FARSIDE_Y);

  // On the fin's roof, which nobody reaches: two drums and an antenna on its far side, so that
  // their shadows stay inside the fin's own. The chain's wall becomes a piece of plant.
  tank(b, FIN.x0 + 2.4, FIN.z1 - 2.6, FIN_Y);
  tank(b, FIN.x0 + 2.4, FIN.z1 - 6, FIN_Y);
  antenna(b, FIN.x0 + 2.4, FIN.z1 - 10.5, FIN_Y, 6);

  // East of the Fin deck, a sunlit block across from the shaded fin: the chain runs between two
  // walls. It stays low, under the sightlines from the stops before it to the Terminus.
  const opposite = rect(FIN_DECK.x1 + 17.6, FIN_DECK.z0 - 5.8, FIN_DECK.x1 + 35.6, FIN_DECK.z1 + 1);
  mass(b, opposite, FARSIDE_Y + 4.9, 'block opposite the fin');

  // Under the pipe bridge: a roof 24 m down, passing beneath the pipes from one side to the other.
  const below = rect(BRIDGE.x0 - 20, BRIDGE.z0 + PASSAGE, BRIDGE.x1 + 24, BRIDGE.z1 - PASSAGE);
  mass(b, below, DEEP_ROOF, 'roof under the pipe bridge', 'grid');
  units(b, rect(BRIDGE.x1 + 5, below.z0 + 2, BRIDGE.x1 + 11.2, below.z1 - 2), DEEP_ROOF, 2, 'unit under the pipe bridge', DEEP_PLANT);
  skylight(b, rect(BRIDGE.x0 - 9, below.z0 + 1.6, BRIDGE.x0 - 3, below.z0 + 3.2), DEEP_ROOF);
  skylight(b, rect(BRIDGE.x0 - 9, below.z1 - 3.2, BRIDGE.x0 - 3, below.z1 - 1.6), DEEP_ROOF);
  tank(b, BRIDGE.x0 - 14, (below.z0 + below.z1) / 2, DEEP_ROOF, DEEP_PLANT, 3.2);

  // East of the Stair, a neighbour at the height of its treads: seen whole from the pipe bridge,
  // which has no rails, and sliding past the parapets during the climb. The west stays open: a
  // roof there would stand in front of the Terminus's foot as Leg A sees it.
  neighbourRoof(b, rect(SUMMIT_EAST + 18, CREST_Z - 0.1, SUMMIT_EAST + 34, CREST_Z + 31.9), MAST_TOP_Y - 3.4, 'roof east of the Stair', 'grid');
}

// ------------------------------------------------------------------ section 6, Express

/**
 * The piers and the runway stay bare: thin slabs out of the haze, and roofs whose narrowing does
 * the pointing. Mast Top and Runway One get their numbers. Around them: roofs far below the
 * piers, neighbours either side of the runway, and the two glass towers that flank the Terminus
 * deck, 13 to 15 m back and under a third of its height.
 */
function express(b: LevelBuilder): void {
  roofCode(b, 'F0', MAST_TOP.x1 - 2.6, MAST_TOP.z1 - 2.6, MAST_TOP_Y);
  roofCode(b, 'F3', RUNWAY_ONE.x1 - 2.6, RUNWAY_ONE.z1 - 2.6, RUNWAY_ONE_Y);

  // Far below the piers, a roof on each side: what the plunges fall past.
  const east = rect(PIER_ONE.x1 + 3.4, PIER_TWO.z0 - 2.2, PIER_ONE.x1 + 13.4, PIER_ONE.z1 + 0.8);
  mass(b, east, DEEP_ROOF, 'roof below the piers, east', 'grid');
  units(b, rect(east.x0 + 2, east.z0 + 4, east.x0 + 8, east.z0 + 6.4), DEEP_ROOF, 2, 'unit below the piers', DEEP_PLANT);
  skylight(b, rect(east.x0 + 2.4, east.z0 + 12, east.x1 - 2.4, east.z0 + 14), DEEP_ROOF);
  skylight(b, rect(east.x0 + 2.4, east.z0 + 16, east.x1 - 2.4, east.z0 + 18), DEEP_ROOF);
  tank(b, east.x0 + 5, east.z1 - 5, DEEP_ROOF, DEEP_PLANT, 3.2);
  const west = rect(PIER_ONE.x0 - 15.6, PIER_TWO.z0 - 0.2, PIER_ONE.x0 - 3.6, PIER_ONE.z1 - 1.2);
  mass(b, west, DEEP_ROOF - 1.5, 'roof below the piers, west');
  skylight(b, rect(west.x0 + 3, west.z0 + 4, west.x1 - 3, west.z0 + 6), DEEP_ROOF - 1.5);
  skylight(b, rect(west.x0 + 3, west.z0 + 9, west.x1 - 3, west.z0 + 11), DEEP_ROOF - 1.5);

  // Either side of the runway, neighbours beyond jumping distance that step down with it.
  neighbourRoof(b, rect(RUNWAY_ONE.x1 + 12, PIER_TWO.z0 - 0.2, RUNWAY_ONE.x1 + 28, PIER_ONE.z1 - 3.2), RUNWAY_ONE_Y + 5.5, 'roof east of the piers', 'comb');
  neighbourRoof(b, rect(RUNWAY_ONE.x0 - 33.2, PIER_TWO.z0 - 2.2, RUNWAY_ONE.x0 - 15.2, PIER_ONE.z1 - 3.2), RUNWAY_ONE_Y + 5.5, 'roof west of the piers', 'grid');
  mass(b, rect(RUNWAY_ONE.x1 + 14, RUNWAY_ONE.z0 - 25.2, RUNWAY_ONE.x1 + 30, RUNWAY_ONE.z0 + 10.8), RUNWAY_ONE_Y + 10.1, 'block east of the runway', 'grid');
  mass(b, rect(RUNWAY_ONE.x0 - 35.2, RUNWAY_ONE.z0 - 7.2, RUNWAY_ONE.x0 - 15.2, RUNWAY_ONE.z1 - 1.2), RUNWAY_ONE_Y + 10.1, 'block west of the runway');

  // The Terminus stands between two bottle-green shoulders, the last things the line passes. The
  // west one is the lower: its shadow stops short of the deck.
  mass(b, rect(TERMINUS_DECK.x1 + 15, TERMINUS_DECK.z0 - 0.1, TERMINUS_DECK.x1 + 31, TERMINUS_DECK.z1 - 3.7), TERMINUS_Y + 20.4, 'glass tower east of the Terminus', 'sheet');
  mass(b, rect(TERMINUS_DECK.x0 - 29, TERMINUS_DECK.z0 - 0.1, TERMINUS_DECK.x0 - 13, TERMINUS_DECK.z1 - 3.7), TERMINUS_Y + 15.6, 'glass tower west of the Terminus', 'sheet');
}

/**
 * A neighbouring roof that the line looks across or down on: its mass, a penthouse, a pair of
 * units and a skylight. All of it out of reach, so none of it is ever tested by a body.
 */
function neighbourRoof(b: LevelBuilder, footprint: Rect, top: number, name: string, style: SolidStyle): void {
  mass(b, footprint, top, name, style);
  b.box('block', rect(footprint.x0 + 3, footprint.z0 + 3, footprint.x0 + 8, footprint.z0 + 7), top, top + 1.8, { ...NO_HOLD, tone: 'alt', name: `${name}, penthouse` });
  units(b, rect(footprint.x0 + 3, footprint.z1 - 6, footprint.x0 + 9.2, footprint.z1 - 3.6), top, 2, `${name}, unit`, DEEP_PLANT);
  skylight(b, rect(footprint.x1 - 6, footprint.z0 + 3, footprint.x1 - 3.6, footprint.z1 - 3), top);
}
