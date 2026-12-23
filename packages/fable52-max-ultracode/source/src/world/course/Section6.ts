/**
 * Section 6, "Express": the finale, downhill all the way.
 *
 * From Mast Top (Stop 08), the highest roof on the line, three plunges down two free-standing
 * piers to Runway One (Stop 09); a barrier to vault; two jumps along roofs that narrow toward
 * the Terminus; the final leap onto its deck, and through the doorway in its foot, where the
 * clock stops.
 *
 * The line runs north (toward -Z) on the axis of the Terminus (x 57.6) and never leaves it.
 * Mast Top's south face is the Crest, the last move of section 5: that rim is open along its
 * whole width and nothing stands within 4 m of it.
 */
import { aabb, vec3 } from '../../core/math';
import { TUNING } from '../../player/Tuning';
import { BUILDING_DEPTH, HEADING, type LevelBuilder, type Rect, rect, rectAt } from '../LevelBuilder';
import { AXIS_X, CREST_Z, JUMP_LEAD, ON_AXIS, PARAPET_HEIGHT, PARAPET_THICKNESS, SUMMIT_EAST, SUMMIT_WEST, barrier, lipCap, stop } from './Kit';

/**
 * Roof edges along the line, south to north (z in metres; north is -Z). A gap is the distance
 * from one roof's lip to the next roof's edge, so it is retuned by moving one number.
 */
const CREST = CREST_Z; // Mast Top's south rim: the top of section 5's last pull-up
const SUMMIT_LIP = -364.3;
const PIER_ONE_EDGE = -368.8; // 4.5 m gap, landing 2.4 m lower
const PIER_ONE_LIP = -380.8;
const PIER_TWO_EDGE = -385.8; // 5.0 m gap, landing 2.4 m lower
const PIER_TWO_LIP = -397.8;
const RUNWAY_ONE_EDGE = -402.8; // 5.0 m gap, landing 2.4 m lower
const RUNWAY_ONE_LIP = -420.8;
const RUNWAY_TWO_EDGE = -424.8; // 4.0 m gap, landing 1.0 m lower
const RUNWAY_TWO_LIP = -438;
const RUNWAY_THREE_EDGE = -442.5; // 4.5 m gap, landing 1.5 m lower
const RUNWAY_THREE_LIP = -453.3;
const TERMINUS_EDGE = -458.3; // 5.0 m gap, landing 3.0 m lower
const TERMINUS_NORTH = -491.9;

/** Roof heights: 12.7 m down from the summit to the Terminus deck, the lowest roof of the course. */
export const MAST_TOP_Y = 2.1;
const PIER_ONE_Y = -0.3;
const PIER_TWO_Y = -2.7;
export const RUNWAY_ONE_Y = -5.1;
const RUNWAY_TWO_Y = -6.1;
const RUNWAY_THREE_Y = -7.6;
export const TERMINUS_Y = -10.6;

/** Footprints. The runway narrows from 16.8 m to 12 m to 9.6 m, the width of a Terminus slab. */
export const MAST_TOP = rect(SUMMIT_WEST, SUMMIT_LIP, SUMMIT_EAST, CREST);
export const PIER_ONE = rect(51.6, PIER_ONE_LIP, 63.6, PIER_ONE_EDGE);
export const PIER_TWO = rect(51.6, PIER_TWO_LIP, 63.6, PIER_TWO_EDGE);
export const RUNWAY_ONE = rect(49.2, RUNWAY_ONE_LIP, 66, RUNWAY_ONE_EDGE);
const RUNWAY_TWO = rect(51.6, RUNWAY_TWO_LIP, 63.6, RUNWAY_TWO_EDGE);
const RUNWAY_THREE = rect(52.8, RUNWAY_THREE_LIP, 62.4, RUNWAY_THREE_EDGE);
export const TERMINUS_DECK = rect(40.8, TERMINUS_NORTH, 72, TERMINUS_EDGE);

/** Stops: Mast Top's ring is 4.8 m past the Crest and 9.6 m short of the lip; Runway One's is 6.0 m in. */
const STOP_08 = vec3(AXIS_X, MAST_TOP_Y, -354.7);
const STOP_09 = vec3(AXIS_X, RUNWAY_ONE_Y, -408.8);
/** Mast Top's two antenna masts stand 6.6 m either side of the line, 8.3 m past the Crest. */
const MAST = { width: 0.45, height: 14.4, offset: 6.6, z: -358.2 };

/**
 * A pier: a slab on a stem rising out of the haze, with no parapet. Two free-standing stubs on
 * its north edge frame the threshold; they are what shows of a pier from the roof before it.
 */
const PIER = { thickness: 0.6, stem: 2.4, stub: 1.2 };

/** The barrier on Runway One: 4.8 m after the stop ring, 7.2 m before the lip. */
const BARRIER_Z = -413.6;

/**
 * The Terminus: two slabs crossed in a plus, each `width` long and `thickness` thick, rising
 * `height` above the deck. The crossing stands `offset` EAST of the axis, so the line passes
 * through the middle of the west arm, clear of the slab that is seen edge-on. The sun (35 degrees
 * west of south) lights the whole south face of the west arm; the east arm's lies in the shadow
 * of the edge-on slab, so the doorway on the line is in the west arm.
 */
const TERMINUS = { offset: 2.4, z: -472.7, width: 9.6, thickness: 0.6, height: 72 };
/**
 * The white disc on each broad face. A face is cut in two by the other slab, so the disc sits on
 * the half to the left of whoever faces it, `offset` from the crossing: on the south face that
 * is straight above the doorway on the line. `size` across, its centre `below` the top.
 */
const DISC = { size: 3.6, below: 4.8 };
/** The doorways through the east-west slab, and the white outline round the one on the line. */
const DOORWAY = { width: 3.0, height: 4.2, outline: 0.3 };
/** Deck rings centred on the line, 6.6 m past the landing edge: bands 0.45 m wide. */
const RINGS = { z: -464.9, radii: [1.5, 3.0, 4.5], band: 0.45 };
/** Thickness of paint on a deck or a face. */
const PAINT = 0.02;
/** The finish trigger stays this far inside the north face of the slab, out of reach from behind it. */
const FINISH_CLEAR = 0.1;

export function buildSection6(b: LevelBuilder): void {
  b.section('Express');
  mastTop(b);
  piers(b);
  runwayOne(b);
  runwayTwoAndThree(b);
  terminus(b);
}

/**
 * Stop 08 on the summit, then the first plunge: 4.5 m out and 2.4 m down is 63 percent of the
 * sprint reach with that drop and clears at 4.9 m/s, so the 9.6 m from the ring is plenty from
 * rest. Through the threshold the far ends of both piers and all of the runway are in view.
 */
function mastTop(b: LevelBuilder): void {
  b.building(MAST_TOP, MAST_TOP_Y, { name: 'Mast Top' });
  // No south parapet: the Crest is climbed anywhere along the rim. Its cap, on the line, is the
  // last mark of section 5: go OVER and up.
  lipCap(b, ON_AXIS, CREST, MAST_TOP_Y);
  b.edges(MAST_TOP, MAST_TOP_Y, {
    sides: ['w', 'e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [ON_AXIS] },
    name: 'Mast Top parapet',
  });
  stop(b, 'Mast Top', MAST_TOP, STOP_08);
  for (const side of [-1, 1]) {
    const x = AXIS_X + side * MAST.offset;
    b.solid('mast', aabb(x - MAST.width / 2, MAST_TOP_Y, MAST.z - MAST.width / 2, x + MAST.width / 2, MAST_TOP_Y + MAST.height, MAST.z + MAST.width / 2), {
      name: 'Mast Top mast',
    });
  }
  b.node(AXIS_X, MAST_TOP_Y, SUMMIT_LIP + JUMP_LEAD, { jump: true, label: 'first plunge' });
}

/**
 * Two more plunges on the same beat, from pier to pier and down to the runway: 5.0 m out and
 * 2.4 m down, 70 percent of the sprint reach, clearing at 5.5 m/s. Each landing comes 1 to 3 m
 * into a 12 m deck, which leaves 9 m or more to the next strip at any pace.
 */
function piers(b: LevelBuilder): void {
  pier(b, PIER_ONE, PIER_ONE_Y, 'Pier One');
  b.node(AXIS_X, PIER_ONE_Y, PIER_ONE_LIP + JUMP_LEAD, { jump: true, label: 'second plunge' });
  pier(b, PIER_TWO, PIER_TWO_Y, 'Pier Two');
  b.node(AXIS_X, PIER_TWO_Y, PIER_TWO_LIP + JUMP_LEAD, { jump: true, label: 'third plunge' });
}

/**
 * Stop 09 where the third plunge lands, then the barrier in stride and the first runway jump:
 * 4.0 m out and 1.0 m down, 63 percent of the reach.
 */
function runwayOne(b: LevelBuilder): void {
  b.building(RUNWAY_ONE, RUNWAY_ONE_Y, { name: 'Runway One' });
  b.edges(RUNWAY_ONE, RUNWAY_ONE_Y, {
    sides: ['w', 'e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [ON_AXIS] },
    name: 'Runway One parapet',
  });
  stop(b, 'Runway', RUNWAY_ONE, STOP_09);
  const vaultZ = barrier(b, RUNWAY_ONE.x0 + PARAPET_THICKNESS, RUNWAY_ONE.x1 - PARAPET_THICKNESS, BARRIER_Z, RUNWAY_ONE_Y, ON_AXIS, 'Runway barrier');
  b.node(AXIS_X, RUNWAY_ONE_Y, vaultZ, { interact: true, label: 'Runway barrier' });
  b.node(AXIS_X, RUNWAY_ONE_Y, RUNWAY_ONE_LIP + JUMP_LEAD, { jump: true, label: 'Runway One gap' });
}

/**
 * Each roof is shorter, narrower and lower than the last. Runway Two to Three is 4.5 m out and
 * 1.5 m down (67 percent); the final leap is the Plunge once more, 5.0 m out and 3.0 m down
 * (67 percent), onto the rings of the Terminus deck.
 */
function runwayTwoAndThree(b: LevelBuilder): void {
  runway(b, RUNWAY_TWO, RUNWAY_TWO_Y, 'Runway Two');
  b.node(AXIS_X, RUNWAY_TWO_Y, RUNWAY_TWO_LIP + JUMP_LEAD, { jump: true, label: 'Runway Two gap' });
  runway(b, RUNWAY_THREE, RUNWAY_THREE_Y, 'Runway Three');
  b.node(AXIS_X, RUNWAY_THREE_Y, RUNWAY_THREE_LIP + JUMP_LEAD, { jump: true, label: 'final leap' });
}

/**
 * The Terminus: two slabs 72 m tall crossed in a plus, the one thing on the line that is all
 * signal colour. The line lands on the rings of its deck and goes THROUGH the doorway in the
 * west arm, 14.1 m from the landing edge; the clock stops in the doorway. The crossing stands
 * 2.4 m east of the axis, so the slab seen edge-on ends 2.1 m right of the line. A twin doorway
 * in the east arm keeps the foot symmetrical, and finishes too.
 */
function terminus(b: LevelBuilder): void {
  b.building(TERMINUS_DECK, TERMINUS_Y, { name: 'Terminus deck' });
  // Open on the south, where the final leap lands; whoever walks round the slabs comes back to a doorway.
  b.edges(TERMINUS_DECK, TERMINUS_Y, { sides: ['w', 'e', 'n'], height: PARAPET_HEIGHT, thickness: PARAPET_THICKNESS, name: 'Terminus parapet' });

  const top = TERMINUS_Y + TERMINUS.height;
  const head = TERMINUS_Y + DOORWAY.height;
  const half = TERMINUS.thickness / 2;
  const arm = TERMINUS.width / 2;
  // Where the two slabs cross.
  const crossX = AXIS_X + TERMINUS.offset;
  const crossZ = TERMINUS.z;
  // Faces of the east-west slab, and the jambs of its two doorways.
  const south = crossZ + half;
  const north = crossZ - half;
  const west = crossX - arm;
  const east = crossX + arm;
  const jambs = (x: number): [number, number] => [x - DOORWAY.width / 2, x + DOORWAY.width / 2];
  const [laneWest, laneEast] = jambs(AXIS_X);
  const [twinWest, twinEast] = jambs(crossX + TERMINUS.offset);

  // Nothing on the Terminus can be held or run along: its faces are for arriving at.
  const slab = { tone: 'signal', style: 'plain', climbable: false, wallRun: false, name: 'Terminus' } as const;
  // East-west slab: everything above the door heads, and the three piers between and beside the doorways.
  b.wall(rect(west, north, east, south), head, top, slab);
  for (const [x0, x1] of [[west, laneWest], [laneEast, twinWest], [twinEast, east]] as const) {
    b.wall(rect(x0, north, x1, south), TERMINUS_Y, head, slab);
  }
  // North-south slab: one arm either side of the east-west slab.
  b.wall(rect(crossX - half, south, crossX + half, south + arm - half), TERMINUS_Y, top, slab);
  b.wall(rect(crossX - half, north - arm + half, crossX + half, north), TERMINUS_Y, top, slab);

  // The white disc near the top of each broad face, on the half to the viewer's left.
  const r = DISC.size / 2;
  const y0 = top - DISC.below - r;
  const y1 = y0 + DISC.size;
  const reach = TERMINUS.offset;
  const disc = { style: 'terminus-disc' };
  b.decorate('custom', aabb(crossX - reach - r, y0, south, crossX - reach + r, y1, south + PAINT), 'white', { ...disc, yaw: HEADING.south });
  b.decorate('custom', aabb(crossX + reach - r, y0, north - PAINT, crossX + reach + r, y1, north), 'white', { ...disc, yaw: HEADING.north });
  b.decorate('custom', aabb(crossX + half, y0, crossZ + reach - r, crossX + half + PAINT, y1, crossZ + reach + r), 'white', { ...disc, yaw: HEADING.east });
  b.decorate('custom', aabb(crossX - half - PAINT, y0, crossZ - reach - r, crossX - half, y1, crossZ - reach + r), 'white', { ...disc, yaw: HEADING.west });

  // ARRIVE: three rings on the deck; the final leap comes down on the outer one.
  for (const radius of RINGS.radii) {
    b.decorate('marking', aabb(AXIS_X - radius, TERMINUS_Y, RINGS.z - radius, AXIS_X + radius, TERMINUS_Y + PAINT, RINGS.z + radius), 'signal', {
      style: 'ring',
      stroke: RINGS.band,
      yaw: HEADING.north,
    });
  }
  // THROUGH: a white outline round the lane doorway, painted on the lit south face.
  const outline = (x0: number, yLow: number, x1: number, yHigh: number): void => {
    b.decorate('marking', aabb(x0, yLow, south, x1, yHigh, south + PAINT), 'white', { style: 'band', yaw: HEADING.south });
  };
  outline(laneWest - DOORWAY.outline, TERMINUS_Y, laneWest, head + DOORWAY.outline);
  outline(laneEast, TERMINUS_Y, laneEast + DOORWAY.outline, head + DOORWAY.outline);
  outline(laneWest, head, laneEast, head + DOORWAY.outline);

  // The finish lies inside the thickness of the slab, across both doorways and the pier between
  // them, where only a hull standing in a doorway can touch it: the clock stops as the centre of
  // the body crosses the south face.
  const hull = TUNING.HULL_HALF_WIDTH;
  b.finish(aabb(laneWest + hull, TERMINUS_Y - 0.5, north + FINISH_CLEAR, twinEast - hull, head, south - hull), vec3(AXIS_X, TERMINUS_Y, crossZ), HEADING.north);
  b.node(AXIS_X, TERMINUS_Y, RINGS.z, { label: 'Terminus rings' });
  b.node(AXIS_X, TERMINUS_Y, crossZ, { label: 'Terminus doorway' });
}

/** A pier: the slab, its stem, and the threshold between two stubs on the north edge. */
function pier(b: LevelBuilder, slab: Rect, y: number, name: string): void {
  b.deck(slab, y, PIER.thickness, { name });
  // Nothing on the stem can be held: whoever falls past the slab keeps falling.
  const underside = y - PIER.thickness;
  b.box('wall', rectAt((slab.x0 + slab.x1) / 2, (slab.z0 + slab.z1) / 2, PIER.stem, PIER.stem), underside - BUILDING_DEPTH, underside, {
    climbable: false,
    wallRun: false,
    name: `${name} stem`,
  });
  b.edges(slab, y, {
    sides: ['n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { n: [[slab.x0, ON_AXIS[0] - PIER.stub], [ON_AXIS[1] + PIER.stub, slab.x1]] },
    thresholds: { n: [ON_AXIS] },
    name: `${name} stub`,
  });
}

/** A runway roof: open on the south to land on and on both sides, a north parapet with the threshold. */
function runway(b: LevelBuilder, roof: Rect, y: number, name: string): void {
  b.building(roof, y, { name });
  b.edges(roof, y, {
    sides: ['n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [ON_AXIS] },
    name: `${name} parapet`,
  });
}
