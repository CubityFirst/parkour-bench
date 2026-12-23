/**
 * The kit of Line M: the dimensions, marks and furniture that all six sections share, so that a
 * stop, a threshold, a barrier or a wall run is the same object wherever the line meets one, and
 * the coordinates on which two section files have to agree.
 *
 * World axes: +X east, +Y up, +Z south (north is -Z). The line only ever heads north or east.
 */
import { type AABB, aabb, type Vec3, yawFromDirection } from '../../core/math';
import { type EdgeSide, HEADING, type LevelBuilder, type Rect, THRESHOLD_DEPTH, rect, rectAt, volume } from '../LevelBuilder';
import type { Checkpoint } from '../LevelTypes';

// ------------------------------------------------------------------ dimensions

/** Falling below this height sends the player back to the last stop: the same at every stop. */
export const KILL_HEIGHT = -24;

/** Parapets are 1.4 m: above the 1.3 m that E vaults, so E never throws anyone off a roof. */
export const PARAPET_HEIGHT = 1.4;
export const PARAPET_THICKNESS = 0.3;

/** Everything marked on the line (threshold, bar, fringe, lip cap) is 4.8 m wide unless a wall narrows it. */
export const MARK_HALF_WIDTH = 2.4;

/** The axis of the Terminus: from the podium's last turn on, the line runs north on it wherever it is not on a wall. */
export const AXIS_X = 57.6;
export const ON_AXIS: [number, number] = [AXIS_X - MARK_HALF_WIDTH, AXIS_X + MARK_HALF_WIDTH];

/**
 * Nothing to hold and nothing to run along: for whatever has to stay out of play although its top
 * is within a jump and a grab (3.3 m).
 */
export const NO_HOLD = { climbable: false, wallRun: false } as const;

/** Where the intended line acts, in metres before the lip or face it is aimed at. A player has about a metre either way. */
export const JUMP_LEAD = 0.5;
export const VAULT_LEAD = 1.2;
export const SLIDE_LEAD = 1.5;
/** Distance past a duct at which the line stands up again: the whole hull has to be clear of it. */
export const STAND_UP_CLEAR = 0.8;

// ------------------------------------------------------------------ where two files meet
//
// The roof a section's opening stop stands on is built by that section's file. The file before it
// ends on that roof, so these are the coordinates both have to agree on.

/** Sections 1 and 2: Platform One, the Sill and the Annex have one width, so their screens run on unbroken. */
export const PLATFORM_HALF_WIDTH = 14.4;
/** The Annex's south edge is the far side of the Sill. */
export const ANNEX_EDGE = -43.8;

/**
 * Sections 3 and 4: the podium's lower floor runs level onto the Longwall terrace at
 * `TERRACE_SOUTH`, between the east face of the Exchange (`TERRACE_WEST`) and the west face of
 * the Longwall.
 */
export const TERRACE_SOUTH = -173.3;
export const TERRACE_Y = -4.9;
export const TERRACE_WEST = 45.6;
export const LONGWALL_FACE = 62.4;
/** West face of the Exchange, which closes the podium's north side from here to the terrace. */
export const EXCHANGE_WEST = 18;

/** Sections 4 and 5: Farside, where the wall run across the void lands. The Longwall is its east side and ends with it. */
export const FARSIDE = rect(TERRACE_WEST, -247, LONGWALL_FACE, -229);

/** Sections 5 and 6: the Crest, the south face of Mast Top, stands at the head of the Stair and is exactly as wide. */
export const CREST_Z = -349.9;
export const SUMMIT_WEST = 49.2;
export const SUMMIT_EAST = 66;

// ------------------------------------------------------------------ stops

/** Totems stand 3 m to the side of the line. */
export const TOTEM_OFFSET = 3;
/**
 * A stop's trigger begins this far inside the landing edge, so only a hull that is over the roof
 * can touch it (one falling short in front of the edge cannot), and ends this far past the
 * respawn point.
 */
export const TRIGGER_INSET = 0.35;
export const TRIGGER_PAST_STOP = 2.5;

export interface StopOptions {
  /** South end of the trigger (z) on a roof that nobody lands on. Default: `TRIGGER_INSET` inside the roof's south edge. */
  from?: number;
  /** Height of the trigger above the roof, where something tall enough to jump from stands in front of it. Default 4 m. */
  height?: number;
  /** Side of the line the totem stands on. Default west. */
  totem?: 'west' | 'east';
  /** Where the line goes next, if that is not due north: whoever is sent back here faces that point. */
  toward?: { x: number; z: number };
}

/**
 * A stop standing on `roof` with its ring at `at`: the checkpoint, its totem beside the line, the
 * node of the intended line on the respawn point, and the hint that tells whoever has been sent
 * back what R does. The trigger spans the roof from side to side and from the landing (south)
 * edge to past the ring, so no racing line can miss it.
 */
export function stop(b: LevelBuilder, name: string, roof: Rect, at: Vec3, options: StopOptions = {}): Checkpoint {
  const south = options.from ?? roof.z1 - TRIGGER_INSET;
  const trigger = volume(rect(roof.x0, at.z - TRIGGER_PAST_STOP, roof.x1, south), at.y, options.height);
  const yaw = options.toward ? yawFromDirection(options.toward.x - at.x, options.toward.z - at.z) : HEADING.north;
  const totemX = at.x + (options.totem === 'east' ? TOTEM_OFFSET : -TOTEM_OFFSET);
  const checkpoint = b.stop(name, trigger, at, yaw, KILL_HEIGHT, { x: totemX, z: at.z });
  b.node(at.x, at.y, at.z, { label: `Stop ${String(checkpoint.id + 1).padStart(2, '0')}` });
  b.hint(volume(rectAt(at.x, at.z, 4, 4), at.y), ['R'], 'Back to the last stop', { afterFalls: 1 });
  return checkpoint;
}

// ------------------------------------------------------------------ marks

/** Route paint on a deck or a face: the band of signal colour is this thick, the white mark on it this thick. */
const PAINT = 0.02;
const MARK = 0.01;

/** The fringe of a duct is a board this tall on the duct's lower edge, this far proud of its face. */
export const FRINGE_HEIGHT = 0.4;
export const BOARD_PROUD = 0.05;

/**
 * The fringe: go UNDER. A signal board on the lower edge of the face a duct shows to the line,
 * 4.8 m wide around `centre`. `toward` is the heading of the line there, `face` the coordinate of
 * that face along it, `underside` the height of the duct's lower edge.
 */
export function fringe(b: LevelBuilder, toward: 'n' | 'e', face: number, centre: number, underside: number, name: string): void {
  const top = underside + FRINGE_HEIGHT;
  const box =
    toward === 'n'
      ? aabb(centre - MARK_HALF_WIDTH, underside, face, centre + MARK_HALF_WIDTH, top, face + BOARD_PROUD)
      : aabb(face - BOARD_PROUD, underside, centre - MARK_HALF_WIDTH, face, top, centre + MARK_HALF_WIDTH);
  b.solid('panel', box, { ...NO_HOLD, tone: 'signal', style: 'under', name });
}

/** The cap of a lip: signal paint this far down the face, the white bar between `barTop` and `barBottom` below the edge. */
const LIP_CAP = { height: 0.4, barTop: 0.08, barBottom: 0.24 };

/**
 * The cap of a lip that faces south: go OVER and up. A band of signal paint along the top of the
 * face over `span`, with the bar on it. Paint and not a board: under a board's lower edge a head
 * is caught wherever someone can stand beneath it, which at the Crest is where the jump is made.
 */
export function lipCap(b: LevelBuilder, span: [number, number], lipZ: number, roofY: number): void {
  const yaw = HEADING.south;
  b.decorate('marking', aabb(span[0], roofY - LIP_CAP.height, lipZ, span[1], roofY, lipZ + PAINT), 'signal', { style: 'band', yaw });
  b.decorate('marking', aabb(span[0], roofY - LIP_CAP.barBottom, lipZ + PAINT, span[1], roofY - LIP_CAP.barTop, lipZ + PAINT + MARK), 'white', { style: 'band', yaw });
}

// ------------------------------------------------------------------ furniture

/** A barrier is a waist-high rail to vault; its top rail is the signal beam with the bar. */
const BARRIER = { height: 1.1, thickness: 0.15, beam: 0.3 };

/**
 * Barrier across a roof at `z`, from `x0` to `x1`: go OVER. A dark railing that can be vaulted
 * anywhere, whose top rail is a signal beam with the bar over the range `bar`. Returns the z at
 * which the intended line presses E.
 */
export function barrier(b: LevelBuilder, x0: number, x1: number, z: number, floorY: number, bar: [number, number], name: string): number {
  const south = z + BARRIER.thickness / 2;
  const north = z - BARRIER.thickness / 2;
  const top = floorY + BARRIER.height;
  if (bar[0] > x0) b.solid('rail', aabb(x0, floorY, north, bar[0], top, south), { name });
  b.solid('rail', aabb(bar[0], floorY, north, bar[1], top - BARRIER.beam, south), { name });
  b.hurdle(aabb(bar[0], top - BARRIER.beam, north, bar[1], top, south), { name: `${name} bar` });
  if (bar[1] < x1) b.solid('rail', aabb(bar[1], floorY, north, x1, top, south), { name });
  return south + VAULT_LEAD;
}

interface Railing {
  height: number;
  /** Railings stacked to make the height: two bars each, so the bars end up about 0.4 m apart and it reads as closed. */
  tiers: number;
  thickness: number;
}

/**
 * Platform screens: open railings nobody gets over. A 1.4 m rail does not hold a jumping player
 * (an edge missed by 0.3 m is stepped onto, so a 1.27 m jump gets on top of anything lower than
 * 1.57 m), and a parapet beside one is a 1.4 m step up. 3.2 m is out of reach even from there
 * (1.4 + 1.27 + 0.3 = 2.97 m).
 */
export const SCREEN: Railing = { height: 3.2, tiers: 4, thickness: 0.08 };

/** Platform screens along the given edges of a roof. */
export function screens(b: LevelBuilder, roof: Rect, floorY: number, sides: EdgeSide[]): void {
  railing(b, SCREEN, roof, floorY, sides, {}, 'platform screen');
}

/**
 * The rails beside the mouth of a narrow bridge. A jump toward a 1.4 m parapet ends on top of it
 * (by the grab, or by the air step) and the pull-up carries on over the far side. Where the line
 * itself runs at a 2.4 m opening at speed, a hop half a metre off line must not end like that: for
 * `reach` either side of the mouth the edge is an open railing 1.7 m tall, with nothing to hold,
 * which a jump cannot get on top of and which hides nothing.
 */
const MOUTH_RAIL: Railing & { reach: number } = { height: 1.7, tiers: 2, thickness: 0.08, reach: 2.4 };

/** Width of the player's hull. */
const HULL_WIDTH = 0.6;

/**
 * The mouth in the parapet a narrow bridge arrives at is one hull wider than the bridge on each
 * side. A hull is carried by the bridge as long as it overlaps it, so whoever is still on the
 * bridge gets through the mouth instead of meeting the end of a parapet, and whoever fits through
 * the mouth is over the bridge.
 */
export function arrivalMouth(bridge: [number, number]): [number, number] {
  return [bridge[0] - HULL_WIDTH, bridge[1] + HULL_WIDTH];
}

/** The opening to leave in the north parapet for the mouth a bridge leaves from, and its rails. */
export function mouthOpening(mouth: [number, number]): [number, number] {
  return [mouth[0] - MOUTH_RAIL.reach, mouth[1] + MOUTH_RAIL.reach];
}

/** The rails either side of the bridge mouth `mouth` in the north edge of `roof`. */
export function mouthRails(b: LevelBuilder, roof: Rect, roofY: number, mouth: [number, number], name: string): void {
  const [from, to] = mouthOpening(mouth);
  railing(b, MOUTH_RAIL, roof, roofY, ['n'], { n: [[roof.x0, from], mouth, [to, roof.x1]] }, name);
}

/** An open railing with nothing to hold along the given edges of a roof, with openings as for `LevelBuilder.edges`. */
function railing(b: LevelBuilder, spec: Railing, roof: Rect, floorY: number, sides: EdgeSide[], openings: Partial<Record<EdgeSide, Array<[number, number]>>>, name: string): void {
  const tier = spec.height / spec.tiers;
  for (let i = 0; i < spec.tiers; i++) {
    b.edges(roof, floorY + i * tier, { kind: 'rail', height: tier, thickness: spec.thickness, sides, openings, climbable: false, name });
  }
}

// ------------------------------------------------------------------ the wall run

/** The opening in the rim beside the wall: whoever leaves through it is within reach of the wall or heading into it. */
const WALL_THRESHOLD_WIDTH = 2.4;
/**
 * Run-up lane: 0.6 m of dashes along the foot of the wall, up to the strip. A body on its middle
 * brushes the wall (the hull is 0.6 m wide), and a jump from there attaches at once: a wall run
 * needs the wall within 0.42 m of the hull anywhere, or within 0.9 m once the body is over a drop
 * (TUNING.WALLRUN_CLOSE_DIST, WALLRUN_DETECT_DIST), or an approach angled into it.
 */
const RUN_LANE = { width: 0.6, length: 7.2 };
/**
 * The board: the dashes on the wall, 0.9 to 2.1 m above the take-off deck, ending 4 m past the
 * landing edge. It is paint on the wall, which is what is run on. As a panel standing proud of
 * the wall its top edge was a walkway across the gap for whoever pulled up onto it, and under its
 * lower edge nobody sliding or crouched could jump or stand up.
 */
const RUN_BOARD = { from: 0.9, to: 2.1, tail: 4.0 };

export interface WallRun {
  /** The face of the wall (x). */
  wallX: number;
  /** The side of the wall the deck lies on: 'w' puts the wall at the right hand of a line heading north, 'e' at the left. */
  deckSide: 'w' | 'e';
  /** Height of the take-off deck. */
  deckY: number;
  /** The take-off lip and the landing edge (z). */
  lip: number;
  farEdge: number;
  /** The board begins this far before the lip. */
  lead: number;
  label: string;
}

/** The range along a north rim of the launch threshold beside a wall. */
export function wallThreshold(wallX: number, deckSide: 'w' | 'e'): [number, number] {
  return deckSide === 'e' ? [wallX, wallX + WALL_THRESHOLD_WIDTH] : [wallX - WALL_THRESHOLD_WIDTH, wallX];
}

/** Where the intended line takes off for a wall run: on the strip, on the middle of the lane. */
export function wallRunTakeOff(run: Pick<WallRun, 'wallX' | 'deckSide' | 'lip'>): { x: number; z: number } {
  const out = run.deckSide === 'e' ? 1 : -1;
  return { x: run.wallX + (out * RUN_LANE.width) / 2, z: run.lip + JUMP_LEAD };
}

/**
 * The picture of a wall run, heading north: go ALONG. The lane along the foot of the wall up to
 * the strip, the board on the wall from before the lip to past the landing edge, and the take-off
 * of the intended line. The threshold itself belongs to the rim's parapet (see `wallThreshold`).
 */
export function wallRun(b: LevelBuilder, run: WallRun): void {
  const out = run.deckSide === 'e' ? 1 : -1;
  const laneSouth = run.lip + THRESHOLD_DEPTH + RUN_LANE.length;
  b.lane(rect(run.wallX, run.lip + THRESHOLD_DEPTH, run.wallX + out * RUN_LANE.width, laneSouth), run.deckY);

  const yaw = run.deckSide === 'e' ? HEADING.east : HEADING.west;
  /** A layer of paint on the wall between two distances from its face. */
  const layer = (near: number, far: number): AABB => {
    const x0 = run.wallX + out * near;
    const x1 = run.wallX + out * far;
    return aabb(Math.min(x0, x1), run.deckY + RUN_BOARD.from, run.farEdge - RUN_BOARD.tail, Math.max(x0, x1), run.deckY + RUN_BOARD.to, run.lip + run.lead);
  };
  b.decorate('marking', layer(0, PAINT), 'signal', { style: 'band', yaw });
  b.decorate('marking', layer(PAINT, PAINT + MARK), 'white', { style: 'dashes', yaw });

  const takeOff = wallRunTakeOff(run);
  b.node(takeOff.x, run.deckY, takeOff.z, { jump: true, label: run.label });
}
