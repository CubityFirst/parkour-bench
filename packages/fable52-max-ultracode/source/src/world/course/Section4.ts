/**
 * Section 4, "Sideline": the wall run.
 *
 * The line comes north (toward -Z) onto the Longwall terrace on the Terminus axis, slides under
 * the Ticket Slot into Stop 05 and drifts right to the west face of the Longwall. Then the same
 * picture comes twice: a threshold beside the wall, a lane of dashes along its foot and a board
 * of dashes on it. First over the Bay, a trench with a floor, as a rehearsal; then over the void,
 * where the floor is gone.
 *
 * The second wall run lands on Farside, the first roof of section 5 (0.5 m lower), and reaches
 * its stop while still on the wall.
 */
import { aabb, vec3 } from '../../core/math';
import { type EdgeSide, type LevelBuilder, type Rect, rect, volume } from '../LevelBuilder';
import {
  AXIS_X,
  EXCHANGE_WEST,
  FARSIDE,
  LONGWALL_FACE,
  NO_HOLD,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  SLIDE_LEAD,
  STAND_UP_CLEAR,
  TERRACE_SOUTH,
  TERRACE_WEST,
  TERRACE_Y,
  type WallRun,
  fringe,
  stop,
  wallRun,
  wallRunTakeOff,
  wallThreshold,
} from './Kit';

// ---- the two masses
/**
 * The Longwall: its west face is the wall of both wall runs and carries on beside Farside, with
 * which it ends. At 7.9 m above the terraces its top is out of everyone's reach.
 */
export const LONGWALL = rect(LONGWALL_FACE, FARSIDE.z0, 79.2, -151);
export const LONGWALL_TOP = 3.0;
const WALL_X = LONGWALL_FACE;
/** The Exchange closes the west side of the south terrace; its east face is the terraces' west edge. */
export const EXCHANGE_TOP = 4.0;
const WEST_X = TERRACE_WEST;

// ---- heights
/** The floor of the Bay lies 1.8 m down: out of it is one pull-up (the grab reaches 2.05 m). */
const BAY_FLOOR = TERRACE_Y - 1.8;
/** The hint for climbing out is shown to feet up to this far above the floor of the Bay (a wall run dips to 0.97 m above it). */
const BAY_HINT_HEIGHT = 0.9;

/**
 * Edges along the line, south to north (z in metres; north is -Z), so a length is retuned by
 * moving one number. The first and the last are shared: the lower floor of the podium (section 3)
 * arrives level at the terrace's south edge, and Farside (section 5) is where the void ends.
 *
 * Measured in the simulation, a plain jump with a late take-off and a ledge grab crosses 9.5 m of
 * the Bay and 10.1 m of the void at full flow (10 m/s), 10.0 and 10.6 m out of a slide hop, and
 * 11.5 m of the void from a run-up along the top of a parapet. Both are wider than that by half
 * a metre. A wall run begun on the strip lasts 14 to 15 m.
 */
const SLOT_SOUTH = -179.3; // 6.0 m of terrace before the Ticket Slot
const SLOT_NORTH = -182.3; // the slot is 3.0 m deep
const STOP_Z = -185.3; // 3.0 m past the slot, where a slide from a sprint runs out
export const BAY_LIP = -194.3; // 9.0 m of run-up from the stop ring
const BAY_FAR = -204.8; // the Bay: 10.5 m, level far rim
const VOID_LIP = -217.0; // north terrace: 12.2 m
const FARSIDE_EDGE = FARSIDE.z1; // the void: 12.0 m, landing 0.5 m lower

// ---- the Ticket Slot: a duct across the whole terrace with a slot under it
/**
 * 1.1 m of clearance for a 0.9 m sliding hull. Nothing on the duct can be held, which keeps its top
 * off the line; a kick off the wall beside it still gets a player up there.
 */
const SLOT = { clearance: 1.1, top: 3.2 };
/**
 * So the trigger of the stop behind the slot is this tall: a jump from the top of the duct, carried
 * on by the Longwall, stays more than 4 m above the terrace and would pass over a trigger of the
 * usual height. Under the top of the Longwall (7.9 m), so nothing up there touches it.
 */
const STOP_TRIGGER_HEIGHT = 7.5;

// ---- the wall run, the same at both take-offs
/** The Longwall is at the right hand; both boards begin 4 m before their lip. */
const ON_THE_LONGWALL = { wallX: WALL_X, deckSide: 'w', deckY: TERRACE_Y, lead: 4.0 } as const;
const BAY_RUN: WallRun = { ...ON_THE_LONGWALL, lip: BAY_LIP, farEdge: BAY_FAR, label: 'the Bay' };
const VOID_RUN: WallRun = { ...ON_THE_LONGWALL, lip: VOID_LIP, farEdge: FARSIDE_EDGE, label: 'the void' };

export function buildSection4(b: LevelBuilder): void {
  const sideline = b.section('Sideline');
  southTerrace(b, sideline.number - 1);
  bay(b);
  northTerrace(b);
  // The Exchange ends where the Bay begins, so the west opens exactly where the wall runs start.
  // Nothing on it can be held: from its top a jump would pass over Stop 05, and a kick off its
  // face from the top of a vent gets a hand to the edge.
  b.building(rect(EXCHANGE_WEST, BAY_LIP, WEST_X, TERRACE_SOUTH), EXCHANGE_TOP, { name: 'Exchange', climbable: false });
  // The same goes for the Longwall: it is a wall to run along, and its top is no way round the stops.
  b.building(LONGWALL, LONGWALL_TOP, { name: 'Longwall', style: 'blank', climbable: false });
}

/**
 * The south terrace: the Ticket Slot (the last slide of the section before, whose number its
 * nodes carry), Stop 05, and the drift to the wall.
 */
function southTerrace(b: LevelBuilder, sectionBefore: number): void {
  const terrace = rect(WEST_X, BAY_LIP, WALL_X, TERRACE_SOUTH);
  b.building(terrace, TERRACE_Y, { name: 'Longwall terrace, south' });

  // The Ticket Slot: go UNDER. The duct spans the terrace from the Exchange to the Longwall, 6 m
  // after the turn, so there is no way round it; in its slot, during the slide, stands the
  // Terminus. Whoever arrives too slow to slide crawls the 3 m.
  const underside = TERRACE_Y + SLOT.clearance;
  b.solid('duct', aabb(WEST_X, underside, SLOT_NORTH, WALL_X, TERRACE_Y + SLOT.top, SLOT_SOUTH), { ...NO_HOLD, name: 'Ticket Slot' });
  fringe(b, 'n', SLOT_SOUTH, AXIS_X, underside, 'Ticket Slot fringe');
  b.node(AXIS_X, TERRACE_Y, SLOT_SOUTH + SLIDE_LEAD, { slide: true, section: sectionBefore, label: 'Ticket Slot' });
  b.node(AXIS_X, TERRACE_Y, SLOT_NORTH - STAND_UP_CLEAR, { radius: 0, section: sectionBefore, label: 'Ticket Slot exit' });

  // Stop 05, in the mouth of the slot: nobody lands on this roof, so its trigger starts at the
  // slot's exit and spans the terrace from wall to wall. Whoever is sent back here faces the
  // take-off beside the wall, with the lane and the board in the middle of the view.
  stop(b, 'Longwall', terrace, vec3(AXIS_X, TERRACE_Y, STOP_Z), {
    from: SLOT_NORTH,
    toward: wallRunTakeOff(BAY_RUN),
    height: STOP_TRIGGER_HEIGHT,
  });
  // One hint from the stop ring to the void, until a wall run has been held. It starts a hand above
  // the terraces: whoever stands on one or is on the wall reaches into it, whoever stands on the
  // floor of the Bay does not (the Bay has its own hint, see bay()).
  b.hint(volume(rect(WEST_X, VOID_LIP, WALL_X, STOP_Z - 1.5), TERRACE_Y, 4, -0.05), ['Space', 'W'], 'Jump by the wall and hold forward to run along it', {
    until: 'wallrun',
  });

  // Onto the wall: a parapet across the rest of the rim leaves only the opening beside the wall,
  // so the 9 m from the ring are a drift of 4.5 m to the right and the take-off leans into it.
  rim(b, terrace, ['n'], 'Longwall terrace parapet');
}

/**
 * Rehearsal: the Bay, a trench too wide to jump with the wall running past it. Whoever drops in
 * pulls up the north wall (anywhere) or the south wall inside the threshold: no respawn.
 */
function bay(b: LevelBuilder): void {
  const trench = rect(WEST_X, BAY_FAR, WALL_X, BAY_LIP);
  b.building(trench, BAY_FLOOR, { name: 'The Bay' });
  // The west end is closed by a wall up to the terraces, with their parapet carried across on top.
  // That parapet gives no hold: its top is 3.2 m above the Bay floor, within a jump and a grab,
  // and a pull-up onto a 0.3 m coping carries on over the far side and off the building.
  const end = rect(WEST_X, BAY_FAR, WEST_X + PARAPET_THICKNESS, BAY_LIP);
  b.wall(end, BAY_FLOOR, TERRACE_Y, { name: 'Bay end wall' });
  b.box('parapet', end, TERRACE_Y, TERRACE_Y + PARAPET_HEIGHT, { climbable: false, name: 'Bay end parapet' });
  wallRun(b, BAY_RUN);
  // Down in the trench the move that is needed is the pull-up, not the wall run. This hint is
  // declared after the wall-run hint, so it is the one shown where the two meet; it ends below the
  // height a wall run begun on the strip dips to, so it is not shown to someone on the wall.
  b.hint(volume(trench, BAY_FLOOR, BAY_HINT_HEIGHT), ['Space', 'W'], 'Jump at the wall and hold forward to climb', { until: 'climb' });
}

/**
 * The north terrace and the wall run across the void: the same picture 12 m later, same wall,
 * same side, same board. The run sets the player down 5 to 6 m in, on the lane, with 6 m to the
 * strip; the void is 12.0 m to a roof 0.5 m lower, about 1.3 s on the wall, and the run carries
 * on 3 m past the landing edge.
 */
function northTerrace(b: LevelBuilder): void {
  const terrace = rect(WEST_X, VOID_LIP, WALL_X, BAY_FAR);
  b.building(terrace, TERRACE_Y, { name: 'Longwall terrace, north' });
  rim(b, terrace, ['w', 'n'], 'Longwall terrace parapet');
  wallRun(b, VOID_RUN);
}

/** North rim of a terrace: a parapet with the launch threshold beside the wall. */
function rim(b: LevelBuilder, terrace: Rect, sides: EdgeSide[], name: string): void {
  b.edges(terrace, TERRACE_Y, {
    sides,
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [wallThreshold(WALL_X, 'w')] },
    name,
  });
}
