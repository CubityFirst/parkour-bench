/**
 * Section 1, "Departure": the tutorial. Platform One, the deck the first service leaves from, and
 * the Sill, the first launch threshold.
 *
 * The line runs north (toward -Z) along x = 0 and meets one obstacle per control: a pipe run to
 * go over, a duct to go under, a slot to jump. Nothing here can end a run: the platform is closed
 * by screens too tall to get over, its obstacles only stop whoever walks into them, and the slot
 * under the first jump has a floor.
 */
import { type AABB, aabb, vec3 } from '../../core/math';
import { HEADING, type LevelBuilder, rect, volume } from '../LevelBuilder';
import {
  ANNEX_EDGE,
  JUMP_LEAD,
  KILL_HEIGHT,
  MARK_HALF_WIDTH,
  NO_HOLD,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  PLATFORM_HALF_WIDTH,
  SCREEN,
  SLIDE_LEAD,
  STAND_UP_CLEAR,
  TOTEM_OFFSET,
  TRIGGER_PAST_STOP,
  VAULT_LEAD,
  fringe,
  screens,
} from './Kit';

/** The Sill: a 3.0 m slot between Platform One and the Annex with a shelf 1.8 m down. */
const SILL_GAP = 3;
/** Platform One. Stop 01 is at the origin, 9.6 m in from the south end; the north edge is the lip of the Sill. */
export const PLATFORM = rect(-PLATFORM_HALF_WIDTH, ANNEX_EDGE + SILL_GAP, PLATFORM_HALF_WIDTH, 9.6);
const SILL = rect(PLATFORM.x0, ANNEX_EDGE, PLATFORM.x1, PLATFORM.z0);
export const DECK_Y = 0;
const SHELF_DROP = 1.8;
const SHELF_Y = DECK_Y - SHELF_DROP;
const SHELF_THICKNESS = 0.6;
const SHELF_END_WALL = 0.3;

/** Inner faces of the side screens: whatever crosses the platform ends flush against them. */
const WEST = PLATFORM.x0 + SCREEN.thickness;
const EAST = PLATFORM.x1 - SCREEN.thickness;

/** The pipe run: south face 18 m from the start, knee high. */
const PIPE_RUN_SOUTH = -18;
const PIPE_RUN_DEPTH = 0.8;
const PIPE_RUN_HEIGHT = 0.8;
const PIPE_RUN_NORTH = PIPE_RUN_SOUTH - PIPE_RUN_DEPTH;

/** The duct: south face 10 m after the pipe run. 1.2 m of clearance for a 0.9 m sliding hull. */
const DUCT_SOUTH = -28.8;
const DUCT_DEPTH = 2.4;
const DUCT_NORTH = DUCT_SOUTH - DUCT_DEPTH;
const DUCT_CLEARANCE = 1.2;
/** A 3.2 m top is within a jump and a grab, and from up there the screens would be a step down: the duct gives no hold. */
const DUCT_TOP = 3.2;
/** The duct spans x -12..12; a plinth fills the rest of the width at each end. */
const DUCT_HALF_SPAN = 12;

/**
 * Hints: one control per band of the platform, each band ending at the obstacle it is about and
 * going silent once its move has been made. The sprint hint starts where the first steps end and
 * hands over to the vault hint 7.5 m before the pipe run; after an obstacle the next hint waits
 * until the player is clear of it.
 */
const SPRINT_HINT_SOUTH = -3;
const VAULT_HINT_SOUTH = -10.5;
const HINT_PAST_OBSTACLE = 1.2;
/** The climb hint is only for whoever stands on the shelf: its zone ends this far below the deck. */
const SHELF_HINT_BELOW_DECK = 0.6;

export function buildSection1(b: LevelBuilder): void {
  b.section('Departure');
  startDeck(b);
  pipeRun(b);
  duct(b);
  sill(b);
}

/**
 * Platform One and Stop 01. The service starts at rest on the ring, facing north, with 18 m of
 * empty deck ahead to find the keys. Screens close the other three sides. Stop 01 is the one stop
 * nobody lands on or is sent back to unasked, so its trigger is a band around the ring and it
 * has no hint about R.
 */
function startDeck(b: LevelBuilder): void {
  b.building(PLATFORM, DECK_Y, { name: 'Platform One' });
  b.stop('Daybreak', band(-TRIGGER_PAST_STOP, TRIGGER_PAST_STOP), vec3(0, DECK_Y, 0), HEADING.north, KILL_HEIGHT, { x: -TOTEM_OFFSET, z: 0 });
  b.node(0, DECK_Y, 0, { label: 'Stop 01' });
  screens(b, PLATFORM, DECK_Y, ['w', 'e', 's']);
  b.hint(band(SPRINT_HINT_SOUTH, PLATFORM.z1), ['W', 'A', 'S', 'D'], 'Move. Mouse to look.', { until: 'move' });
  b.hint(band(VAULT_HINT_SOUTH, SPRINT_HINT_SOUTH), ['Shift'], 'Hold to sprint', { until: 'sprint' });
}

/**
 * The pipe run: go OVER. A pipe crosses the whole platform at knee height: 0.8 m is above the
 * 0.4 m step and inside the 0.4-1.3 m vault range, so E vaults it in stride and nobody walks
 * round it or steps over it. Only the 4.8 m on the line carries the bar. The hint names E alone:
 * a jump clears the pipe too, but not from every distance.
 */
function pipeRun(b: LevelBuilder): void {
  const top = DECK_Y + PIPE_RUN_HEIGHT;
  b.solid('pipe', aabb(WEST, DECK_Y, PIPE_RUN_NORTH, -MARK_HALF_WIDTH, top, PIPE_RUN_SOUTH), { name: 'pipe run west' });
  b.solid('pipe', aabb(MARK_HALF_WIDTH, DECK_Y, PIPE_RUN_NORTH, EAST, top, PIPE_RUN_SOUTH), { name: 'pipe run east' });
  b.hurdle(aabb(-MARK_HALF_WIDTH, DECK_Y, PIPE_RUN_NORTH, MARK_HALF_WIDTH, top, PIPE_RUN_SOUTH), { name: 'pipe run bar' });
  b.hint(band(PIPE_RUN_SOUTH, VAULT_HINT_SOUTH), ['E'], 'Vault the bar', { until: 'vault' });
  b.node(0, DECK_Y, PIPE_RUN_SOUTH + VAULT_LEAD, { interact: true, label: 'pipe run' });
}

/**
 * The duct: go UNDER. It bridges the platform on two full-height plinths, 10 m after the pipe
 * run: 2.4 m deep with 1.2 m of clearance. A slide from a sprint (7.9 m) passes it from any start
 * within 5 m of the face; one from a run (3.6 m) dies inside and is finished at a crawl, like the
 * crouch of whoever is too slow to slide at all. The strip of the Sill shows through the slot.
 */
function duct(b: LevelBuilder): void {
  const underside = DECK_Y + DUCT_CLEARANCE;
  const top = DECK_Y + DUCT_TOP;
  b.solid('duct', aabb(-DUCT_HALF_SPAN, underside, DUCT_NORTH, DUCT_HALF_SPAN, top, DUCT_SOUTH), { ...NO_HOLD, name: 'duct' });
  b.wall(rect(WEST, DUCT_NORTH, -DUCT_HALF_SPAN, DUCT_SOUTH), DECK_Y, top, { ...NO_HOLD, tone: 'alt', name: 'duct plinth west' });
  b.wall(rect(DUCT_HALF_SPAN, DUCT_NORTH, EAST, DUCT_SOUTH), DECK_Y, top, { ...NO_HOLD, tone: 'alt', name: 'duct plinth east' });
  fringe(b, 'n', DUCT_SOUTH, 0, underside, 'duct fringe');
  b.hint(band(DUCT_SOUTH, PIPE_RUN_NORTH - HINT_PAST_OBSTACLE), ['C', 'Ctrl'], 'Sprint, then slide under the fringe', { until: 'slide', either: true });
  b.node(0, DECK_Y, DUCT_SOUTH + SLIDE_LEAD, { slide: true, label: 'duct' });
  b.node(0, DECK_Y, DUCT_NORTH - STAND_UP_CLEAR, { radius: 0, label: 'duct exit' });
}

/**
 * The Sill: the first launch threshold, complete, over a slot that cannot hurt. 3.0 m and level
 * is 54 percent of the sprint reach and clears at 4 m/s; a sprint that forgets to jump is pulled
 * up by the far edge. A shelf 1.8 m down fills the slot: from it both roofs are one pull-up away
 * (the Annex anywhere, the platform through the threshold opening), so nobody is sent back.
 */
function sill(b: LevelBuilder): void {
  b.edges(rect(WEST, PLATFORM.z0, EAST, PLATFORM.z1), DECK_Y, {
    sides: ['n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [[-MARK_HALF_WIDTH, MARK_HALF_WIDTH]] },
    name: 'Sill parapet',
  });
  b.deck(SILL, SHELF_Y, SHELF_THICKNESS, { name: 'Sill shelf' });
  // The ends of the slot: a wall up to deck level, and the screens carried across on top of it.
  b.wall(rect(SILL.x0, SILL.z0, SILL.x0 + SHELF_END_WALL, SILL.z1), SHELF_Y, DECK_Y, { ...NO_HOLD, name: 'Sill end wall west' });
  b.wall(rect(SILL.x1 - SHELF_END_WALL, SILL.z0, SILL.x1, SILL.z1), SHELF_Y, DECK_Y, { ...NO_HOLD, name: 'Sill end wall east' });
  screens(b, SILL, DECK_Y, ['w', 'e']);
  // The jump hint ends at the parapet, so it is not shown to someone standing in the slot below.
  b.hint(band(PLATFORM.z0 + PARAPET_THICKNESS, DUCT_NORTH - HINT_PAST_OBSTACLE), ['Space'], 'Jump from the strip', { until: 'jump' });
  b.hint(volume(SILL, SHELF_Y, SHELF_DROP - SHELF_HINT_BELOW_DECK), ['Space', 'W'], 'Jump at the wall and hold forward to climb', { until: 'climb' });
  b.node(0, DECK_Y, PLATFORM.z0 + JUMP_LEAD, { jump: true, label: 'the Sill' });
}

/** Volume across the whole width of the platform between two z values, standing on the deck. */
function band(zNorth: number, zSouth: number): AABB {
  return volume(rect(PLATFORM.x0, zNorth, PLATFORM.x1, zSouth), DECK_Y);
}
