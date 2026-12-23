/**
 * Section 3, "Underline": from Stop 04 on Spool to the mouth of the Ticket Slot.
 *
 * North over the Thread (a beam with no rails), a right turn on the podium of the Exchange, then
 * east under three vents. The third vent stands below a step, so it is taken by running off the
 * step with slide held. The line comes out of that slide facing the Longwall and turns north.
 * Nothing in this section is jumped.
 *
 * The Exchange, the Longwall, the terrace the line turns onto and the Ticket Slot that spans it
 * are built in Section4.ts, with the roof Stop 05 stands on. This section ends on the podium's
 * north edge between the Exchange and the Longwall, where the terrace carries on level.
 */
import { aabb, vec3 } from '../../core/math';
import { HEADING, type LevelBuilder, rect, volume } from '../LevelBuilder';
import {
  AXIS_X,
  BOARD_PROUD,
  EXCHANGE_WEST,
  FRINGE_HEIGHT,
  LONGWALL_FACE,
  MARK_HALF_WIDTH,
  NO_HOLD,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  SLIDE_LEAD,
  STAND_UP_CLEAR,
  TERRACE_SOUTH,
  TERRACE_Y,
  arrivalMouth,
  fringe,
  mouthOpening,
  mouthRails,
  stop,
} from './Kit';

// ---- heights
/** Spool, the Thread and the upper floor of the podium. */
export const UPPER_FLOOR = -3.7;
/**
 * Lower floor of the podium, level with the Longwall terrace: 1.2 m below the upper floor, a step
 * too high to walk up and low enough to climb back.
 */
export const LOWER_FLOOR = TERRACE_Y;

// ---- Spool (Stop 04) and the Thread: leg A, north on x = 0
export const SPOOL = rect(-9.6, -144.5, 9.6, -126.5);
/** The ring is 6.0 m in from the edge the Plunge lands on and 12 m short of the Thread. */
const STOP_04 = vec3(0, UPPER_FLOOR, -132.5);
/** The Thread: 2.4 m wide, 12 m long, level, no rails. */
export const THREAD = rect(-1.2, -156.5, 1.2, SPOOL.z0);
const THREAD_SPAN: [number, number] = [THREAD.x0, THREAD.x1];
const THREAD_THICKNESS = 0.6;
/** Its dashed centre line starts this far before the beam, on Spool. */
const THREAD_LINE_WIDTH = 0.6;
const THREAD_LEAD_IN = 3.6;
/** The mouth in the podium's parapet, where the beam arrives. */
const THREAD_MOUTH = arrivalMouth(THREAD_SPAN);

// ---- the podium of the Exchange: leg B, east along its centre line
export const PODIUM_SOUTH = THREAD.z0;
/** The podium's north edge; east of the Exchange it is the terrace's south edge. */
export const PODIUM_NORTH = TERRACE_SOUTH;
export const PODIUM_WEST = -8.4;
/** East face of the plant block: the walkable floor starts here. */
export const PLANT_EAST = -4.8;
/** 4 m of blank wall: with nothing on it to hold, out of reach even from the top of a parapet. */
export const PLANT_HEIGHT = 4.0;
/** The step down to the lower floor. */
export const STEP_X = 38.4;
/** The Longwall (section 4) closes the east end of the lower floor with its west face. */
export const PODIUM_EAST = LONGWALL_FACE;
/** The line runs east down the middle of the podium. */
const LANE_Z = (PODIUM_SOUTH + PODIUM_NORTH) / 2;

// ---- the turns: quarter circles wide enough to hold a sprint
/** Right turn off the Thread onto the lane; its centre lies on the podium's south edge. */
const TURN_EAST_RADIUS = PODIUM_SOUTH - LANE_Z;
/** Left turn after the third vent onto the axis of the Terminus; its centre lies on the podium's north edge, so it ends where the section does. */
const TURN_NORTH_RADIUS = LANE_Z - PODIUM_NORTH;
/** The lane of dashes that shows that turn, as wide as the one on the Thread. */
const TURN_LANE_WIDTH = THREAD_LINE_WIDTH;

// ---- the vents: ducts across the whole depth of the podium, each with a slot underneath
interface Vent {
  name: string;
  /** West (approach) and east faces. */
  x0: number;
  x1: number;
  /** The floor the slot stands on, the height of the slot, and the top of the duct above that floor. */
  floor: number;
  clearance: number;
  top: number;
  /**
   * Clad the face above the fringe up to the top of the duct. Needed where a jump can arrive
   * above the fringe: its top edge would otherwise be a 5 cm foothold.
   */
  hood: boolean;
}
export const VENT_ONE: Vent = { name: 'Vent V1', x0: 14.4, x1: 17.4, floor: UPPER_FLOOR, clearance: 1.2, top: 3.2, hood: false };
export const VENT_TWO: Vent = { name: 'Vent V2', x0: 26.4, x1: 30.6, floor: UPPER_FLOOR, clearance: 1.1, top: 3.2, hood: false };
/** Its slot opens 0.1 m below the upper floor: from up there, a wall with a gap at its foot. */
export const VENT_THREE: Vent = { name: 'Vent V3', x0: 43.2, x1: 46.2, floor: LOWER_FLOOR, clearance: 1.1, top: 5.0, hood: true };
/** Each end of a vent stands on a riser this long, flush with the edge of the podium. */
const VENT_RISER = 1.2;

/** At the step, slide goes down in the air, this far past the edge (touchdown is 2.7 to 3.0 m past it). */
const DROP_SLIDE_PRESS = 1.2;

/** Two exhaust stacks in the south-east corner of the lower floor, against the Longwall. */
export const STACK = { size: 1.2, height: 6, gap: 0.3 };

export function buildSection3(b: LevelBuilder): void {
  b.section('Underline');
  spool(b);
  thread(b);
  podium(b);
  turnEast(b);
  slideUnder(b, VENT_ONE);
  slideUnder(b, VENT_TWO);
  dropSlide(b);
  turnNorth(b);
}

/**
 * Stop 04. The Plunge of section 2 lands on Spool's open south edge, so the 6 m between that edge
 * and the ring stay empty and the trigger starts at the edge. The only way off the roof is the
 * opening onto the Thread, exactly as wide as the beam, between two rails.
 */
function spool(b: LevelBuilder): void {
  b.building(SPOOL, UPPER_FLOOR, { name: 'Spool' });
  stop(b, 'Spool', SPOOL, STOP_04);
  b.edges(SPOOL, UPPER_FLOOR, {
    sides: ['w', 'e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { n: [mouthOpening(THREAD_SPAN)] },
    name: 'Spool parapet',
  });
  mouthRails(b, SPOOL, UPPER_FLOOR, THREAD_SPAN, 'Thread mouth rail');
}

/**
 * Narrow bridge: go ALONG. A level beam with no rails to the podium, 12 m after the stop. The
 * dashes begin on Spool and end where the beam does; there is no strip because nothing is jumped.
 * Stepping off the side is a fall back to Stop 04.
 */
function thread(b: LevelBuilder): void {
  b.deck(THREAD, UPPER_FLOOR, THREAD_THICKNESS, { name: 'The Thread' });
  const lineStart = THREAD.z1 + THREAD_LEAD_IN;
  b.lane(rect(-THREAD_LINE_WIDTH / 2, THREAD.z0, THREAD_LINE_WIDTH / 2, lineStart), UPPER_FLOOR, HEADING.north);
  b.node(0, UPPER_FLOOR, lineStart, { label: 'Thread dashes' });
  b.node(0, UPPER_FLOOR, THREAD.z0, { label: 'Thread end' });
}

/**
 * The podium: two floors, the plant block that closes its west end, its parapets and the stacks.
 * The Exchange closes the north side from its west face to the terrace, the Longwall the east
 * end; between the two the lower floor runs on into the terrace of section 4.
 */
function podium(b: LevelBuilder): void {
  b.building(rect(PODIUM_WEST, PODIUM_NORTH, STEP_X, PODIUM_SOUTH), UPPER_FLOOR, { name: 'Exchange podium, upper floor' });
  b.building(rect(STEP_X, PODIUM_NORTH, PODIUM_EAST, PODIUM_SOUTH), LOWER_FLOOR, { name: 'Exchange podium, lower floor' });
  // Flush with the west, north and south edges, so there is no pocket behind it.
  b.wall(rect(PODIUM_WEST, PODIUM_NORTH, PLANT_EAST, PODIUM_SOUTH), UPPER_FLOOR, UPPER_FLOOR + PLANT_HEIGHT, { climbable: false, name: 'plant block' });

  // Parapets stop at each vent, whose ends stand on the edge of the podium.
  const ventGap = (v: Vent): [number, number] => [v.x0, v.x1];
  b.edges(rect(PLANT_EAST, PODIUM_NORTH, STEP_X, PODIUM_SOUTH), UPPER_FLOOR, {
    sides: ['s'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { s: [THREAD_MOUTH, ventGap(VENT_ONE), ventGap(VENT_TWO)] },
    name: 'podium parapet',
  });
  b.edges(rect(PLANT_EAST, PODIUM_NORTH, EXCHANGE_WEST, PODIUM_SOUTH), UPPER_FLOOR, {
    sides: ['n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { n: [ventGap(VENT_ONE)] },
    name: 'podium parapet',
  });
  const stacksWest = PODIUM_EAST - STACK.size;
  b.edges(rect(STEP_X, PODIUM_NORTH, stacksWest, PODIUM_SOUTH), LOWER_FLOOR, {
    sides: ['s'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { s: [ventGap(VENT_THREE)] },
    name: 'podium parapet',
  });

  // Exhaust stacks: flush with the Longwall and the south edge, too close together to get between.
  for (let i = 0; i < 2; i++) {
    const south = PODIUM_SOUTH - i * (STACK.size + STACK.gap);
    b.solid('pipe', aabb(stacksWest, LOWER_FLOOR, south - STACK.size, PODIUM_EAST, LOWER_FLOOR + STACK.height, south), {
      tone: 'alt',
      climbable: false,
      name: 'exhaust stack',
    });
  }
}

/**
 * Turn east. The plant block closes the left, a parapet the far side, and the first fringe is on
 * the right: a quarter circle onto the lane, with 6 m of straight left before the first vent.
 */
function turnEast(b: LevelBuilder): void {
  quarterTurn(b, TURN_EAST_RADIUS, PODIUM_SOUTH, TURN_EAST_RADIUS, 270, 360, UPPER_FLOOR, 'turn east');
}

/**
 * A vent: go UNDER. The duct spans the whole depth of the podium, so nobody walks round it, and
 * nothing on it can be held, so its top stays out of play. Its ends stand on risers flush with
 * the podium's edges, which close the ends of the slot.
 */
function vent(b: LevelBuilder, v: Vent): void {
  const underside = v.floor + v.clearance;
  const top = v.floor + v.top;
  b.solid('duct', aabb(v.x0, underside, PODIUM_NORTH, v.x1, top, PODIUM_SOUTH), { ...NO_HOLD, name: v.name });
  b.wall(rect(v.x0, PODIUM_SOUTH - VENT_RISER, v.x1, PODIUM_SOUTH), v.floor, underside, { ...NO_HOLD, tone: 'alt', name: `${v.name} riser` });
  b.wall(rect(v.x0, PODIUM_NORTH, v.x1, PODIUM_NORTH + VENT_RISER), v.floor, underside, { ...NO_HOLD, tone: 'alt', name: `${v.name} riser` });
  fringe(b, 'e', v.x0, LANE_Z, underside, `${v.name} fringe`);
  if (v.hood) {
    b.solid('panel', aabb(v.x0 - BOARD_PROUD, underside + FRINGE_HEIGHT, LANE_Z - MARK_HALF_WIDTH, v.x0, top, LANE_Z + MARK_HALF_WIDTH), {
      ...NO_HOLD,
      tone: 'metal',
      name: `${v.name} hood`,
    });
  }
}

/**
 * Slides one and two, from a sprint on the flat. A slide from a sprint covers 7.9 m: begun 1.5 m
 * before the face it clears the first vent (3.0 m deep, 1.2 m of clearance) with 3 m to spare and
 * the second (4.2 m deep, 1.1 m) with 2 m. One that dies underneath is crawled out of.
 */
function slideUnder(b: LevelBuilder, v: Vent): void {
  vent(b, v);
  b.node(v.x0 - SLIDE_LEAD, v.floor, LANE_Z, { slide: true, label: v.name });
  b.node(v.x1 + STAND_UP_CLEAR, v.floor, LANE_Z, { radius: 0, label: `${v.name} exit` });
}

/**
 * Drop-slide. The floor steps down 1.2 m and the third vent's slot lies below the floor the line
 * arrives on. Run off the step without jumping, hold slide in the air, land sliding: touchdown
 * is 2.7 to 3.0 m past the step, 1.5 to 1.8 m before the face, and the slide carries through.
 * Slide may go down anywhere from 2.4 m before the step to 1.2 m before the face. There is
 * deliberately no strip on the step: a strip means jump, and whoever jumps here meets the duct
 * and drops to the lower floor, from where it is a crawl under or a climb back up the step.
 */
function dropSlide(b: LevelBuilder): void {
  b.hint(volume(rect(VENT_TWO.x1, PODIUM_NORTH, STEP_X, PODIUM_SOUTH), UPPER_FLOOR), ['C', 'Ctrl'], 'Run off the step and hold slide', { until: 'slide', either: true });
  vent(b, VENT_THREE);
  b.node(STEP_X + DROP_SLIDE_PRESS, LOWER_FLOOR, LANE_Z, { slide: true, label: 'drop-slide' });
  b.node(VENT_THREE.x1 + STAND_UP_CLEAR, LOWER_FLOOR, LANE_Z, { radius: 0, label: `${VENT_THREE.name} exit` });
}

/**
 * Turn north. The slide has spent the speed and the Longwall fills the view: a quarter circle to
 * the left onto the axis of the Terminus, ending on the podium's north edge. From there on the
 * terrace, the Ticket Slot and Stop 05 belong to section 4.
 */
function turnNorth(b: LevelBuilder): void {
  quarterTurn(b, AXIS_X - TURN_NORTH_RADIUS, PODIUM_NORTH, TURN_NORTH_RADIUS, 180, 90, LOWER_FLOOR, 'turn north');
  // Coming out of the slide the view holds a blank wall, and the Ticket Slot is out of it to the
  // left: a lane of dashes leads on from the vent and round the corner onto the axis. The line
  // itself cuts the corner; the lane only has to say which way it goes.
  const half = TURN_LANE_WIDTH / 2;
  const laneStart = VENT_THREE.x1 + STAND_UP_CLEAR + TURN_LANE_WIDTH;
  b.lane(rect(laneStart, LANE_Z - half, AXIS_X + half, LANE_Z + half), LOWER_FLOOR, HEADING.east);
  b.lane(rect(AXIS_X - half, PODIUM_NORTH, AXIS_X + half, LANE_Z - half), LOWER_FLOOR, HEADING.north);
}

/**
 * Route nodes along a quarter circle, at a third, two thirds and the end of it. Bearings are
 * compass degrees of the point as seen from the centre (0 north, 90 east).
 */
function quarterTurn(b: LevelBuilder, centreX: number, centreZ: number, radius: number, fromBearing: number, toBearing: number, y: number, label: string): void {
  const steps = 3;
  for (let i = 1; i <= steps; i++) {
    const bearing = ((fromBearing + ((toBearing - fromBearing) * i) / steps) * Math.PI) / 180;
    b.node(centreX + radius * Math.sin(bearing), y, centreZ - radius * Math.cos(bearing), i === steps ? { label } : {});
  }
}
