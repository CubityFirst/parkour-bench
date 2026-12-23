/**
 * Section 5, "Interchange": every move of the line in one stretch.
 *
 * Farside (Stop 06) opens with the chain: vault the barrier, jump, land sliding under a vent and
 * wall run along the fin to Underfin (Stop 07). Then a ledge catch, the pipe bridge and the four
 * bounds of the Stair, ending with the pull-up over the Crest onto Mast Top, the first roof of
 * section 6.
 *
 * The line runs north (toward -Z). It arrives along the Longwall (x 62.4), crosses the Terminus
 * axis (x 57.6) to the fin on the west and comes back to the axis for the climb.
 */
import { aabb, vec3 } from '../../core/math';
import { type LevelBuilder, rect, volume } from '../LevelBuilder';
import {
  AXIS_X,
  CREST_Z,
  FARSIDE,
  JUMP_LEAD,
  NO_HOLD,
  ON_AXIS,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  STAND_UP_CLEAR,
  SUMMIT_EAST,
  SUMMIT_WEST,
  type WallRun,
  arrivalMouth,
  barrier,
  fringe,
  lipCap,
  mouthOpening,
  mouthRails,
  stop,
  wallRun,
  wallThreshold,
} from './Kit';

// ---- Farside (Stop 06): shared with section 4, whose wall run lands on its south-east corner.
export const FARSIDE_Y = -5.4;
const STOP_06 = vec3(60, FARSIDE_Y, -232.6);
/** The barrier stands 7.2 m after the stop ring and 7.2 m before the lip. */
const FARSIDE_BARRIER_Z = -239.8;
/**
 * The wall run comes down beside the Longwall only 3 to 4 m before the barrier, so the bar and
 * the threshold sit east of the axis, where that line and the line from the stop ring both pass.
 */
const FARSIDE_BAR: [number, number] = [AXIS_X, FARSIDE.x1];
const FARSIDE_THRESHOLD: [number, number] = [56.4, 61.2];

// ---- Fin deck: 4.0 m north of Farside and level with it; the fin is the wall on its west side.
export const FIN = rect(43.2, -289.4, 52.8, -251);
/**
 * The fin's top is 5.0 m above the parapets that stand beside it (the Fin deck's and Farside's),
 * and a jump and a grab climb 3.3 m. The top of vent V5 is only 3.2 m under it, so the fin is also
 * built with nothing to hold on it: nobody gets up there to walk round the wall run and drop past
 * Stop 07.
 */
export const FIN_Y = 1.0;
export const FIN_DECK = rect(52.8, -270.2, 62.4, -251);
const FIN_DECK_Y = FARSIDE_Y;
/** Vent V5, four metres past the landing edge. */
const VENT = { south: -255, depth: 3.0, clearance: 1.2, top: 3.2, plinth: 0.6 };
/** Slide goes down over the gap, this far before the landing edge. */
const LAND_SLIDE_PRESS = 1.5;

// ---- Underfin (Stop 07): beyond the fin void, 0.5 m lower.
/**
 * The same void as on the Longwall. Measured in the simulation at full flow (10 m/s), a plain
 * jump with a late take-off and a ledge grab crosses 10.1 m of it from the deck and 11.5 m from a
 * run-up along the top of a parapet; the fin wall run lasts 15 m.
 */
const FIN_VOID = 12.0;
/**
 * The roof reaches one parapet's thickness in under the fin. The west parapet, which takes over
 * where the fin ends, then stands with its face in the plane of the fin's face (x 52.8): whoever
 * comes off the wall run 0.15 m from the wall and keeps straight on runs along one unbroken
 * face. Standing inside the roof edge its end was 0.3 m proud of that face, square across the
 * line, and stopped a body dead from full pace.
 */
const UNDERFIN = rect(FIN.x1 - PARAPET_THICKNESS, -297.7, 62.4, FIN_DECK.z0 - FIN_VOID);
const UNDERFIN_Y = -5.9;
/** The ring is 3.6 m in from the landing edge, where the wall run comes down, and 11.9 m short of the lip. */
const STOP_07 = vec3(55.2, UNDERFIN_Y, UNDERFIN.z1 - 3.6);
const UNDERFIN_THRESHOLD: [number, number] = [54, 58.8];
/** Unmarked unit in the north-east corner: a step for whoever wants to land the ledge on their feet. */
const UNIT = { width: 2.1, length: 3.3, height: 1.0 };

/** The fin is at the left hand; its board begins 6 m before the lip, where the line comes out from under the vent. */
const FIN_RUN: WallRun = { wallX: FIN_DECK.x0, deckSide: 'e', deckY: FIN_DECK_Y, lip: FIN_DECK.z0, farEdge: UNDERFIN.z1, lead: 6.0, label: 'fin wall run' };

// ---- Catch roof: 3.0 m north of Underfin and 1.8 m higher. Pipe bridge: 12 m to the Stair.
const CATCH = rect(52.8, -309.1, 62.4, -300.7);
const CATCH_Y = -4.1;
export const BRIDGE = rect(56.4, -321.1, 58.8, -309.1);
const BRIDGE_SPAN: [number, number] = [BRIDGE.x0, BRIDGE.x1];
const BRIDGE_PIPES = 3;

// ---- The Stair: a foot level with the bridge, then four treads up to the Crest, each 1.0 m higher and 6.0 m deep.
const TREAD = { rise: 1.0, depth: 6.0, count: 4 };
/** Where riser `i` stands (0 is the first); the foot of the Stair is the 4.8 m between the bridge and it. */
const riserAt = (i: number): number => CREST_Z + (TREAD.count - i) * TREAD.depth;
/**
 * A bound is called this far before a riser: at sprint a jump clears a 1.0 m riser from 1.74 to
 * 4.03 m out, at full flow from 2.06 to 4.84 m, so 3.0 m is clean at any pace with room for error.
 */
const BOUND_LEAD = 3.0;

export function buildSection5(b: LevelBuilder): void {
  b.section('Interchange');
  farside(b);
  finDeck(b);
  underfin(b);
  catchRoofAndBridge(b);
  stair(b);
}

/**
 * Stop 06, then the first two links of the chain: a barrier to vault and a level 4.0 m jump
 * (72 percent of the sprint reach).
 */
function farside(b: LevelBuilder): void {
  b.building(FARSIDE, FARSIDE_Y, { name: 'Farside' });
  // Open on the south (the landing edge of section 4); the Longwall closes the east side.
  b.edges(FARSIDE, FARSIDE_Y, {
    sides: ['w', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [FARSIDE_THRESHOLD] },
    name: 'Farside parapet',
  });
  stop(b, 'Farside', FARSIDE, STOP_06);

  // Vault. From the stop ring the rail is two seconds of sprint away; from the wall run it is the
  // first thing after touchdown, so its bar reaches to the Longwall.
  const vaultZ = barrier(b, FARSIDE.x0 + PARAPET_THICKNESS, FARSIDE.x1, FARSIDE_BARRIER_Z, FARSIDE_Y, FARSIDE_BAR, 'Farside barrier');
  b.node(60.9, FARSIDE_Y, vaultZ, { interact: true, label: 'Farside barrier' });

  // Jump. A take-off up to 1.3 m early still lands; earlier ones are caught by the far edge.
  b.node(59.4, FARSIDE_Y, FARSIDE.z0 + JUMP_LEAD, { jump: true, label: 'Farside gap' });
}

/**
 * The other two links: land the jump as a slide under vent V5, then drift left onto the fin and
 * wall run across the void (12.0 m: a jump at full flow, taken late and helped by the ledge grab,
 * falls 1.9 m short of it).
 */
function finDeck(b: LevelBuilder): void {
  b.building(FIN, FIN_Y, { name: 'Fin', style: 'blank', climbable: false });
  b.building(FIN_DECK, FIN_DECK_Y, { name: 'Fin deck' });
  const wallX = FIN_DECK.x0;

  // Land into a slide. The vent spans the deck from the fin to a plinth on the east edge, 4 m
  // past the landing edge: a sprint jump comes down 1 to 2.5 m into the deck with slide held and
  // is under the vent without a stride. Nothing on it can be held: its 3.2 m top is in reach of
  // a jump and a grab. The 4 m stay: a slide begun on touchdown covers 7.9 m, so a vent further
  // in would end it underneath.
  const ventNorth = VENT.south - VENT.depth;
  const underside = FIN_DECK_Y + VENT.clearance;
  b.solid('duct', aabb(wallX, underside, ventNorth, FIN_DECK.x1, FIN_DECK_Y + VENT.top, VENT.south), { ...NO_HOLD, name: 'Vent V5' });
  b.wall(rect(FIN_DECK.x1 - VENT.plinth, ventNorth, FIN_DECK.x1, VENT.south), FIN_DECK_Y, underside, { ...NO_HOLD, tone: 'alt', name: 'Vent V5 plinth' });
  fringe(b, 'n', VENT.south, AXIS_X, underside, 'Vent V5 fringe');
  // Whoever lands standing is stopped by the vent's face with all speed lost, and that is not a
  // fall: so the hint is there on the first approach, from the barrier to the face, and goes
  // silent with the first slide.
  b.hint(volume(rect(FARSIDE.x0, VENT.south, FARSIDE.x1, FARSIDE_BARRIER_Z), FARSIDE_Y), ['C', 'Ctrl'], 'Hold slide as you land', { until: 'slide', either: true });
  // Ctrl goes down over the gap and stays down until the hull is out from under the vent.
  b.node(58.8, FIN_DECK_Y, FIN_DECK.z1 + LAND_SLIDE_PRESS, { slide: true, label: 'land sliding' });
  b.node(57.9, FIN_DECK_Y, ventNorth - STAND_UP_CLEAR, { radius: 0, label: 'Vent V5 exit' });

  b.edges(FIN_DECK, FIN_DECK_Y, {
    sides: ['e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { e: [[ventNorth, VENT.south]] },
    thresholds: { n: [wallThreshold(wallX, 'e')] },
    name: 'Fin deck parapet',
  });

  // Wall run, left hand: the Longwall the other way round. 11.4 m from the vent to the lip, drifting
  // 4.8 m left, so the take-off already leans into the wall; whoever follows the dashes instead
  // brushes the wall and attaches from a straight jump. The fin itself carries on 7.2 m past the
  // landing edge.
  wallRun(b, FIN_RUN);
}

/**
 * Stop 07, then the ledge catch: a 3.0 m gap to a roof 1.8 m higher. A sprint jump from anywhere
 * on the strip meets the edge 0.5 to 0.9 m above the feet and is pulled up.
 */
function underfin(b: LevelBuilder): void {
  b.building(UNDERFIN, UNDERFIN_Y, { name: 'Underfin' });
  // The fin is the west side as far as it goes (z -289.4); parapets close the rest, the west one
  // flush with the fin's face (see UNDERFIN).
  b.edges(UNDERFIN, UNDERFIN_Y, {
    sides: ['w', 'e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { w: [[FIN.z0, UNDERFIN.z1]] },
    thresholds: { n: [UNDERFIN_THRESHOLD] },
    name: 'Underfin parapet',
  });
  // The line turns back toward the axis here, so the totem stands east of it.
  stop(b, 'Underfin', UNDERFIN, STOP_07, { totem: 'east' });
  b.hint(volume(rect(UNDERFIN.x0, UNDERFIN.z0, UNDERFIN.x1, STOP_07.z - 0.7), UNDERFIN_Y), ['Space', 'W'], 'Jump at the ledge and keep holding forward', {
    until: 'climb',
    afterFalls: 1,
  });

  // The unit stands in the corner against both parapets, whose copings are a 0.4 m step above
  // its top. From it the Catch roof is only 0.8 m up: an unmarked faster way. Its top is as open
  // as the top of a parapet: whoever keeps walking east or north from it leaves the roof.
  const unitEast = UNDERFIN.x1 - PARAPET_THICKNESS;
  const unitNorth = UNDERFIN.z0 + PARAPET_THICKNESS;
  b.solid('unit', aabb(unitEast - UNIT.width, UNDERFIN_Y, unitNorth, unitEast, UNDERFIN_Y + UNIT.height, unitNorth + UNIT.length), { tone: 'alt', name: 'Underfin unit' });

  b.node((UNDERFIN_THRESHOLD[0] + UNDERFIN_THRESHOLD[1]) / 2, UNDERFIN_Y, UNDERFIN.z0 + JUMP_LEAD, { jump: true, label: 'ledge catch' });
}

/** The roof that is caught, and the bridge of three pipes from it to the foot of the Stair. */
function catchRoofAndBridge(b: LevelBuilder): void {
  b.building(CATCH, CATCH_Y, { name: 'Catch roof' });
  b.edges(CATCH, CATCH_Y, {
    sides: ['w', 'e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { n: [mouthOpening(BRIDGE_SPAN)] },
    name: 'Catch roof parapet',
  });
  mouthRails(b, CATCH, CATCH_Y, BRIDGE_SPAN, 'Pipe bridge mouth rail');
  lipCap(b, UNDERFIN_THRESHOLD, CATCH.z1, CATCH_Y);

  // Narrow bridge, 8.4 m after the pull-up: 2.4 m wide, 12 m long, level, no rails. The pipes
  // are flush boxes, so the deck is flat and its edges can be grabbed by whoever steps off.
  const pipeWidth = (BRIDGE.x1 - BRIDGE.x0) / BRIDGE_PIPES;
  for (let i = 0; i < BRIDGE_PIPES; i++) {
    const x = BRIDGE.x0 + i * pipeWidth;
    b.solid('pipe', aabb(x, CATCH_Y - pipeWidth, BRIDGE.z0, x + pipeWidth, CATCH_Y, BRIDGE.z1), { tone: 'signal', style: 'along', name: 'Pipe bridge' });
  }
  b.node(AXIS_X, CATCH_Y, BRIDGE.z1 + 2.5, { label: 'bridge mouth' });
}

/**
 * The Stair: four steps the size of rooms, too high to walk up and low enough to clear in a
 * bound, then the Crest, the one place the line asks for a full pull-up. Nobody can fall here.
 */
function stair(b: LevelBuilder): void {
  const sides = { height: PARAPET_HEIGHT, thickness: PARAPET_THICKNESS, name: 'Stair parapet' };
  const foot = rect(SUMMIT_WEST, riserAt(0), SUMMIT_EAST, BRIDGE.z0);
  b.building(foot, CATCH_Y, { name: 'Stair foot' });
  b.edges(foot, CATCH_Y, { ...sides, sides: ['w', 'e', 's'], openings: { s: [arrivalMouth(BRIDGE_SPAN)] } });
  for (let i = 0; i < TREAD.count; i++) {
    const riserZ = riserAt(i);
    const top = CATCH_Y + (i + 1) * TREAD.rise;
    const tread = rect(SUMMIT_WEST, riserAt(i + 1), SUMMIT_EAST, riserZ);
    b.building(tread, top, { name: `Stair tread ${i + 1}` });
    b.edges(tread, top, { ...sides, sides: ['w', 'e'] });
    lipCap(b, ON_AXIS, riserZ, top);
    // The line aims at the bar on the nosing and jumps BOUND_LEAD before it.
    b.node(AXIS_X, top, riserZ, { jump: true, radius: BOUND_LEAD, label: `Stair bound ${i + 1}` });
  }
  // The Crest, 2.2 m above the last tread: jump at the wall anywhere within 3.7 m of it and the
  // summit lip is in the grab. Its cap is painted by section 6, with the roof it belongs to.
  b.node(AXIS_X, CATCH_Y + TREAD.count * TREAD.rise, CREST_Z, { jump: true, radius: BOUND_LEAD, label: 'the Crest' });
}
