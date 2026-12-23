/**
 * Section 2, "Skipline": five jumps north along x = 0, from the Annex over three stepping roofs
 * to the Plunge. Each jump leaves from a launch threshold in the north parapet and lands on the
 * open south edge of the next roof. Stops 02 (Annex) and 03 (Rise).
 *
 * The last jump lands on Spool, the first roof of section 3 (south edge z -126.5, top y -3.7).
 */
import { aabb, vec3 } from '../../core/math';
import { type LevelBuilder, type Rect, rect } from '../LevelBuilder';
import { ANNEX_EDGE, JUMP_LEAD, MARK_HALF_WIDTH, PARAPET_HEIGHT, PARAPET_THICKNESS, PLATFORM_HALF_WIDTH, SCREEN, VAULT_LEAD, lipCap, screens, stop } from './Kit';

/**
 * Roof edges along the line, south to north (z in metres; north is -Z). Each gap is the distance
 * from one roof's lip to the next roof's edge, so a gap is retuned by moving one number. The
 * Annex's south edge is the far side of the Sill (section 1); the Rise's lip is 5.0 m short of
 * Spool (section 3).
 */
const ANNEX_LIP = -58.2;
const SKIP_ONE_EDGE = -61.7; // 3.5 m gap, landing 1.5 m lower
const SKIP_ONE_LIP = -79.7;
const SKIP_TWO_EDGE = -83.7; // 4.0 m gap, level
const SKIP_TWO_LIP = -100.5;
const RISE_EDGE = -103.5; // 3.0 m gap, landing 0.8 m higher
const RISE_LIP = -121.5; // 5.0 m gap to Spool, landing 3.0 m lower

/** Roof heights. */
export const ANNEX_Y = 0;
export const SKIP_Y = -1.5;
export const RISE_Y = -0.7;

/** Footprints. The roofs narrow from the platform's 28.8 m to 14.4 m. */
export const ANNEX = rect(-PLATFORM_HALF_WIDTH, ANNEX_LIP, PLATFORM_HALF_WIDTH, ANNEX_EDGE);
export const SKIP_ONE = rect(-8.4, SKIP_ONE_LIP, 8.4, SKIP_ONE_EDGE);
export const SKIP_TWO = rect(-7.2, SKIP_TWO_LIP, 7.2, SKIP_TWO_EDGE);
export const RISE = rect(-7.2, RISE_LIP, 7.2, RISE_EDGE);

/** Thresholds, bars and the cap of the Rise are 4.8 m wide, centred on the line. */
const ON_LINE: [number, number] = [-MARK_HALF_WIDTH, MARK_HALF_WIDTH];

/** Stops: the Annex ring is 3.6 m past the Sill, the Rise ring 7.2 m past its edge; both are 10.8 m short of the next lip. */
const STOP_02 = vec3(0, ANNEX_Y, -47.4);
const STOP_03 = vec3(0, RISE_Y, -110.7);

/** Skip One: stair bulkhead in the south-west corner, well clear of the 4.8 m landing lane. */
export const BULKHEAD = { width: 3.6, length: 4.8, height: 2.6 };

/** Skip Two: three air-handling units in a row across the roof, 7.2 m after the landing edge. */
const UNIT_ROW_SOUTH = SKIP_TWO_EDGE - 7.2;
const UNIT = { width: 2.4, depth: 1.2, height: 0.9 };
const UNIT_CENTRES = [-4.8, 0, 4.8];
/** The unit on the line wears a cap with the bar; its top is still 0.9 m. */
const UNIT_CAP = 0.2;

const MAST = { width: 0.45, height: 9.6 };

export function buildSection2(b: LevelBuilder): void {
  b.section('Skipline');
  annex(b);
  skipOne(b);
  skipTwo(b);
  rise(b);
}

/**
 * The Annex and Stop 02, whose trigger spans the roof from the landing edge, so whoever arrives
 * (by the jump or by the pull-up from the shelf) is past the tutorial at once. Then the easy gap,
 * falling: 3.5 m out and 1.5 m down is 52 percent of the reach, clears at 3.9 m/s, and a sprint
 * that forgets to jump meets the far face 0.5 m under the edge and is pulled up. The landing is
 * 2-4 m into an 18 m roof.
 */
function annex(b: LevelBuilder): void {
  b.building(ANNEX, ANNEX_Y, { name: 'Annex' });
  stop(b, 'Annex', ANNEX, STOP_02);
  screens(b, ANNEX, ANNEX_Y, ['w', 'e']);
  b.edges(rect(ANNEX.x0 + SCREEN.thickness, ANNEX.z0, ANNEX.x1 - SCREEN.thickness, ANNEX.z1), ANNEX_Y, {
    sides: ['n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    thresholds: { n: [ON_LINE] },
    name: 'Annex parapet',
  });
  b.node(0, ANNEX_Y, ANNEX_LIP + JUMP_LEAD, { jump: true, label: 'Annex gap' });
}

/**
 * Skip One, and the standard gap, level: 4.0 m is 72 percent of the sprint reach, the first jump
 * that wants a real sprint. A take-off up to 1.3 m early still lands; earlier ones are caught by
 * the edge.
 */
function skipOne(b: LevelBuilder): void {
  const bulkheadZ1 = SKIP_ONE.z1;
  const bulkheadZ0 = bulkheadZ1 - BULKHEAD.length;
  steppingRoof(b, SKIP_ONE, SKIP_Y, 'Skip One', [[bulkheadZ0, bulkheadZ1]]);
  b.wall(rect(SKIP_ONE.x0, bulkheadZ0, SKIP_ONE.x0 + BULKHEAD.width, bulkheadZ1), SKIP_Y, SKIP_Y + BULKHEAD.height, { name: 'Skip One stair bulkhead' });
  b.node(0, SKIP_Y, SKIP_ONE_LIP + JUMP_LEAD, { jump: true, label: 'Skip One gap' });
}

/**
 * Skip Two. Vault at speed: an air-handling unit on the line, 7.2 m after the landing edge and
 * 8.4 m before the next lip, with 2.4 m of deck either side for whoever steps round it. Then the
 * Rise: go OVER and up. 3.0 m to a roof 0.8 m higher is 65 percent of the reach at that height.
 * A late take-off lands on its feet with 0.4 m to spare; an early one meets the face and is
 * pulled up.
 */
function skipTwo(b: LevelBuilder): void {
  steppingRoof(b, SKIP_TWO, SKIP_Y, 'Skip Two');
  const unitNorth = UNIT_ROW_SOUTH - UNIT.depth;
  for (const x of UNIT_CENTRES) {
    const onLine = x === 0;
    const bodyTop = SKIP_Y + UNIT.height - (onLine ? UNIT_CAP : 0);
    b.solid('unit', aabb(x - UNIT.width / 2, SKIP_Y, unitNorth, x + UNIT.width / 2, bodyTop, UNIT_ROW_SOUTH), { name: 'Skip Two unit' });
    if (onLine) b.hurdle(aabb(x - UNIT.width / 2, bodyTop, unitNorth, x + UNIT.width / 2, SKIP_Y + UNIT.height, UNIT_ROW_SOUTH), { name: 'Skip Two unit bar' });
  }
  b.node(0, SKIP_Y, UNIT_ROW_SOUTH + VAULT_LEAD, { interact: true, label: 'unit' });
  b.node(0, SKIP_Y, SKIP_TWO_LIP + JUMP_LEAD, { jump: true, label: 'the Rise' });
}

/**
 * The Rise and Stop 03. Its crest hides what lies beyond it: the Plunge, 5.0 m out and 3.0 m down
 * onto Spool, 0.85 s in the air. 67 percent of the reach with that drop; clears at 5.3 m/s, so
 * the 10.8 m from the stop is plenty from rest.
 */
function rise(b: LevelBuilder): void {
  steppingRoof(b, RISE, RISE_Y, 'The Rise');
  lipCap(b, ON_LINE, RISE_EDGE, RISE_Y);
  stop(b, 'Rise', RISE, STOP_03);
  // Antenna mast, flush in the north-west corner.
  const mastX = RISE.x0 + PARAPET_THICKNESS;
  const mastZ = RISE.z0 + PARAPET_THICKNESS;
  b.solid('mast', aabb(mastX, RISE_Y, mastZ, mastX + MAST.width, RISE_Y + MAST.height, mastZ + MAST.width), { name: 'Rise mast' });
  b.node(0, RISE_Y, RISE_LIP + JUMP_LEAD, { jump: true, label: 'the Plunge' });
}

/**
 * A stepping roof of the Skipline: open south edge to land on, parapets west and east, and a
 * north parapet with the launch threshold on the line. `westOpenings` leaves out the parts of
 * the west parapet where a structure stands on the edge.
 */
function steppingRoof(b: LevelBuilder, roof: Rect, y: number, name: string, westOpenings: Array<[number, number]> = []): void {
  b.building(roof, y, { name });
  b.edges(roof, y, {
    sides: ['w', 'e', 'n'],
    height: PARAPET_HEIGHT,
    thickness: PARAPET_THICKNESS,
    openings: { w: westOpenings },
    thresholds: { n: [ON_LINE] },
    name: `${name} parapet`,
  });
}
