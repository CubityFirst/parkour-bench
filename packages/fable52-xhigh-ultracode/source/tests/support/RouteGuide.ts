/**
 * The intended line through the level, as data for automated pilots and for the level tests.
 *
 * Every point is a FEET position on a walkable surface. Legs are continuous (each starts where
 * the previous one ended) and are derived from the same constants `Level.ts` builds its geometry
 * from, so the guide cannot drift away from the level.
 *
 * How to read a leg
 * - run / sprint: move from `from` to `to` on the ground (`y` changes only on the stairs).
 * - jump:        `from` is on the take-off edge: press jump there, at sprint speed. `to` is the
 *                first safe touchdown, 0.3 m inside the landing edge; a sprinting jump lands
 *                further in, so simply keep running toward the next leg.
 * - slide:       press slide at `from` and hold it until `to`; a low trunk covers part of the leg.
 * - vault:       press E at `from` (or jump): the obstacle lies between `from` and `to`.
 * - climb:       jump at `from` and hold forward into the wall: the mantle puts you on `to`.
 * - wallrun-left / -right: jump at `from` moving along the wall on that side and keep holding
 *                forward; the run carries you across the gap. `to` is the first safe touchdown,
 *                the run itself usually lasts a few metres longer.
 */
import {
  BRIDGE,
  GALLERY_SLIDE,
  GALLERY_STAIRS,
  LINES,
  LINK_VAULT,
  LONG_BRIDGE,
  PIER_VAULT,
  ROOFS,
  SPAWN,
  TUTORIAL_SLIDE,
  TUTORIAL_VAULT,
  VENT_SLIDES,
  WALL_RUN_1,
  WALL_RUN_2,
} from '../../src/world/Level';

export type RouteMove = 'run' | 'sprint' | 'jump' | 'slide' | 'vault' | 'wallrun-left' | 'wallrun-right' | 'climb';

/** Feet position: [x, y, z]. */
export type RoutePoint = [number, number, number];

export interface RouteLeg {
  name: string;
  /** Level section, 1..7. */
  section: number;
  from: RoutePoint;
  to: RoutePoint;
  move: RouteMove;
  notes: string;
}

/** A touchdown point lies this far inside the landing edge, so the whole body is over the roof. */
export const LANDING_INSET = 0.3;
/** Distance kept between the feet centre and a wall-run wall on the run-up. */
export const WALL_RUN_OFFSET = 0.5;
/**
 * A slide starts this far before the trunk and is held until this far past it. The lead-in
 * leaves room for a press that comes a quarter of a metre and 80 ms late at full flow speed.
 */
const SLIDE_LEAD_IN = 1.7;
const SLIDE_LEAD_OUT = 1.0;
/** Every slide has at least this much straight run-up before its lead-in. */
const SLIDE_RUN_UP = 8;
/** E goes down this far before a vault obstacle (late presses still connect); the vault ends this far past it. */
const VAULT_LEAD_IN = 1.5;
const VAULT_LEAD_OUT = 0.9;
/** The jump at the terrace wall comes this far before it, so a late press is not a run into the wall. */
const CLIMB_LEAD_IN = 1.6;

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function buildLegs(): RouteLeg[] {
  const legs: RouteLeg[] = [];
  let cursor: RoutePoint = [SPAWN.x, SPAWN.y, SPAWN.z];
  let section = 1;
  const go = (name: string, move: RouteMove, x: number, y: number, z: number, notes: string): void => {
    const to: RoutePoint = [round(x), round(y), round(z)];
    legs.push({ name, section, from: cursor, to, move, notes });
    cursor = to;
  };

  const { start, yard, corner, ledgeLow, ledgeHigh, drop, vents, glass, link, galleryLow, galleryHigh, pier, courtLow, courtHigh } = ROOFS;
  const { turn, step1, step2, step3, step4, step5, finish } = ROOFS;
  const catchRoof = ROOFS.catch;
  const north = LINES.northX;
  const east = LINES.eastZ;
  const south = LINES.southX;
  const west = LINES.westZ;

  // ---- 1: warm-up, heading north (-Z) ----
  go('first-steps', 'run', north, start.y, SPAWN.z - 9, 'Walk out of the stair door along the paved walkway.');
  go('first-sprint', 'sprint', north, start.y, TUTORIAL_VAULT.maxZ + VAULT_LEAD_IN, 'Hold Shift; the teal duct is straight ahead.');
  go('tutorial-vault', 'vault', north, start.y, TUTORIAL_VAULT.minZ - VAULT_LEAD_OUT, 'Press E at the duct (0.75 m high, 0.8 m deep). A jump clears it too.');
  go('slide-run-up', 'sprint', north, start.y, TUTORIAL_SLIDE.maxZ + SLIDE_LEAD_IN, 'Straight run-up to the trunk; keep sprinting.');
  go('tutorial-slide', 'slide', north, start.y, TUTORIAL_SLIDE.minZ - SLIDE_LEAD_OUT, 'Hold Ctrl / C through the 5 m wide opening (1.2 m clear).');
  go('gap-run-up', 'sprint', north, start.y, start.minZ, 'Sprint to the teal launch plate in the parapet opening.');
  go('first-gap', 'jump', north, yard.y, yard.maxZ - LANDING_INSET, 'Jump on the plate: 3 m gap, landing 0.5 m lower.');

  // ---- 2: rooftops ----
  section = 2;
  go('yard', 'sprint', north, yard.y, yard.minZ, 'Through checkpoint 1 and on to the next plate.');
  go('yard-jump', 'jump', north, corner.y, corner.maxZ - LANDING_INSET, 'Sprint jump: 4.2 m gap, landing 1 m lower.');
  go('corner-entry', 'sprint', north, corner.y, east + 4, 'The stair bulkhead closes the way north: start turning right.');
  go('corner-turn', 'sprint', 4, corner.y, east, 'Round the corner onto the teal stripe, now heading east (+X).');
  go('corner-exit', 'sprint', BRIDGE.minX, corner.y, east, 'Line up with the bridge through the parapet opening.');
  go('bridge', 'sprint', BRIDGE.maxX, BRIDGE.y, east, 'Narrow bridge, 2 m wide: stay between the teal edge lines.');
  go('ledge-run-up', 'sprint', ledgeHigh.minX - CLIMB_LEAD_IN, ledgeLow.y, east, 'Run at the terrace wall with the teal lip.');
  go('ledge-climb', 'climb', ledgeHigh.minX + 0.5, ledgeHigh.y, east, 'Jump and keep holding forward: the ledge is 2.2 m up and is grabbed automatically.');
  go('terrace', 'sprint', ledgeHigh.maxX, ledgeHigh.y, east, 'Build speed across the terrace to the launch plate.');
  go('drop-jump', 'jump', drop.minX + LANDING_INSET, drop.y, east, 'Long jump: 5.4 m gap, landing 2 m lower.');
  go('drop-roof', 'sprint', drop.maxX, drop.y, east, 'Carry the speed straight across.');
  go('vents-jump', 'jump', vents.minX + LANDING_INSET, vents.y, east, 'Sprint jump: 4.2 m gap at equal height.');

  // ---- 3: vent run, heading east (+X) ----
  section = 3;
  const [trunk1, trunk2, trunk3, trunk4] = VENT_SLIDES;
  const centre2 = (trunk2.openMinZ + trunk2.openMaxZ) / 2;
  const centre4 = (trunk4.openMinZ + trunk4.openMaxZ) / 2;
  go('vents-run-up-1', 'sprint', trunk1.minX - SLIDE_LEAD_IN, vents.y, east, 'Through checkpoint 2; the first trunk opening is dead ahead.');
  go('vents-slide-1', 'slide', trunk1.maxX + SLIDE_LEAD_OUT, vents.y, east, 'Slide under trunk 1 (3 m deep).');
  go('vents-shift-2', 'sprint', trunk2.minX - SLIDE_LEAD_IN - SLIDE_RUN_UP, vents.y, centre2, 'Stand up and drift right: the next opening is 2.4 m further south.');
  go('vents-run-up-2', 'sprint', trunk2.minX - SLIDE_LEAD_IN, vents.y, centre2, 'Straight at the second opening.');
  go('vents-slide-2', 'slide', trunk2.maxX + SLIDE_LEAD_OUT, vents.y, centre2, 'Slide under trunk 2 (4 m deep).');
  go('vents-shift-3', 'sprint', trunk3.minX - SLIDE_LEAD_IN - SLIDE_RUN_UP, vents.y, east, 'Drift back left to the centre line.');
  go('vents-run-up-3', 'sprint', trunk3.minX - SLIDE_LEAD_IN, vents.y, east, 'Straight at the third opening.');
  go('vents-slide-3', 'slide', trunk3.maxX + SLIDE_LEAD_OUT, vents.y, east, 'Slide under trunk 3 (3 m deep).');
  go('vents-shift-4', 'sprint', trunk4.minX - SLIDE_LEAD_IN - SLIDE_RUN_UP, vents.y, centre4, 'Drift left: the last opening is 2.4 m further north.');
  go('vents-run-up-4', 'sprint', trunk4.minX - SLIDE_LEAD_IN, vents.y, centre4, 'Straight at the fourth opening.');
  go('vents-slide-4', 'slide', trunk4.maxX + SLIDE_LEAD_OUT, vents.y, centre4, 'Slide under trunk 4 (4 m deep).');
  go('vents-shift-out', 'sprint', vents.maxX - 5, vents.y, east, 'Up and back to the centre line.');
  go('vents-exit', 'sprint', vents.maxX, vents.y, east, 'Straight to the launch plate.');
  go('glass-jump', 'jump', glass.minX + LANDING_INSET, glass.y, east, 'Sprint jump: 4 m gap, landing 0.5 m lower.');

  // ---- 4: glass wall ----
  section = 4;
  const wallLine1 = WALL_RUN_1.planeZ + WALL_RUN_OFFSET;
  go('glass-approach', 'sprint', WALL_RUN_1.takeOffX - 10, glass.y, wallLine1, 'Through checkpoint 3, drifting left until you run along the bronze tower.');
  go('glass-run-up', 'sprint', WALL_RUN_1.takeOffX, glass.y, wallLine1, 'Sprint parallel to the wall, half a metre from the glass, to the launch plate.');
  go(
    'wall-run-1',
    'wallrun-left',
    WALL_RUN_1.landingX + LANDING_INSET,
    catchRoof.y,
    WALL_RUN_1.planeZ + 0.4,
    'Jump at the edge and hold W: the wall (on your left) carries you over the 13 m gap.',
  );
  go('catch-run-out', 'sprint', WALL_RUN_1.landingX + 5, catchRoof.y, WALL_RUN_1.planeZ + 0.8, 'The run ends a few metres onto the roof; keep going along the wall.');
  go('catch-turn', 'sprint', south, catchRoof.y, -76.4, 'Turn right, heading south (+Z) into checkpoint 4.');

  // ---- 5: gauntlet, heading south (+Z) ----
  section = 5;
  const wallLine2 = WALL_RUN_2.planeX + WALL_RUN_OFFSET;
  go('catch-exit', 'sprint', south, catchRoof.y, catchRoof.maxZ, 'Sprint to the launch plate on the south edge.');
  go('link-jump', 'jump', south, link.y, link.minZ + LANDING_INSET, 'Sprint jump: 4.2 m gap at equal height.');
  go('vault-run-up', 'sprint', south, link.y, LINK_VAULT.minZ - VAULT_LEAD_IN, 'The teal block is straight ahead.');
  go('link-vault', 'vault', south, link.y, LINK_VAULT.maxZ + VAULT_LEAD_OUT, 'Press E at the block (1 m high, 0.8 m deep) to keep the speed.');
  go('link-approach', 'sprint', wallLine2, link.y, WALL_RUN_2.takeOffZ - 6.5, 'Drift right until you run along the smoked tower.');
  go('link-run-up', 'sprint', wallLine2, link.y, WALL_RUN_2.takeOffZ, 'Sprint parallel to the wall to the launch plate.');
  go(
    'wall-run-2',
    'wallrun-right',
    WALL_RUN_2.planeX + 0.4,
    galleryLow.y,
    WALL_RUN_2.landingZ + LANDING_INSET,
    'Jump at the edge and hold W: the wall (on your right) carries you over the 13 m gap.',
  );
  go('gallery-run-out', 'sprint', WALL_RUN_2.planeX + 0.8, galleryLow.y, WALL_RUN_2.landingZ + 7, 'Land along the wall and keep sprinting.');
  const slideX = (GALLERY_SLIDE.openMinX + GALLERY_SLIDE.openMaxX) / 2;
  go('gallery-shift', 'sprint', slideX, galleryLow.y, GALLERY_SLIDE.minZ - SLIDE_LEAD_IN - SLIDE_RUN_UP, 'Drift left to line up with the trunk opening.');
  go('gallery-run-up', 'sprint', slideX, galleryLow.y, GALLERY_SLIDE.minZ - SLIDE_LEAD_IN, 'Straight at the opening.');
  go('gallery-slide', 'slide', slideX, galleryLow.y, GALLERY_SLIDE.maxZ + SLIDE_LEAD_OUT, 'Slide under the trunk (3 m deep).');
  go('stairs-approach', 'sprint', slideX + 0.6, galleryLow.y, GALLERY_STAIRS.minZ - 0.4, 'Up and straight at the stairs.');
  go('stairs', 'sprint', slideX + 1.4, galleryHigh.y, GALLERY_STAIRS.maxZ + 0.4, 'Run up the flight: ten 0.2 m steps, no jump needed.');
  go('gallery-top', 'sprint', south, galleryHigh.y, galleryHigh.minZ + 5, 'Through checkpoint 5 on the upper gallery.');

  // ---- 6: crossing, still heading south ----
  section = 6;
  go('gallery-exit', 'sprint', south, galleryHigh.y, LONG_BRIDGE.minZ, 'Keep sprinting: the long girder starts in the parapet opening.');
  go('long-bridge', 'sprint', south, LONG_BRIDGE.y, LONG_BRIDGE.maxZ, 'Sixteen metres of girder, 2 m wide, at full speed: stay between the teal edge lines.');
  go('pier-run-up', 'sprint', south, pier.y, PIER_VAULT.minZ - VAULT_LEAD_IN, 'Off the girder without lifting: the teal block is straight ahead.');
  go('pier-vault', 'vault', south, pier.y, PIER_VAULT.maxZ + VAULT_LEAD_OUT, 'Press E at the block (1 m high, 0.8 m deep) and keep the speed of the crossing.');
  go('pier', 'sprint', south, pier.y, pier.maxZ, 'Straight on to the launch plate; the court lies below, beyond the gap.');
  go('court-jump', 'jump', south, courtLow.y, courtLow.minZ + LANDING_INSET, 'Drop jump: 4.6 m gap, landing 2.2 m lower in the court.');
  go('court-run-up', 'sprint', south, courtLow.y, courtHigh.minZ - CLIMB_LEAD_IN, 'Along the stripe at the far wall with the teal lip.');
  go('court-climb', 'climb', south, courtHigh.y, courtHigh.minZ + 0.5, 'Jump and keep holding forward: 2.2 m up and out of the court.');
  go('court-top', 'sprint', south, courtHigh.y, courtHigh.minZ + 5, 'Through checkpoint 6 above the court.');

  // ---- 7: last light ----
  section = 7;
  go('court-exit', 'sprint', south, courtHigh.y, courtHigh.maxZ, 'Sprint to the launch plate.');
  go('turn-jump', 'jump', south, turn.y, turn.minZ + LANDING_INSET, 'Sprint jump: 4.4 m gap, landing 0.5 m lower.');
  go('turn-entry', 'sprint', south, turn.y, west - 4, 'The bulkhead closes the way south: start turning right.');
  go('turn-corner', 'sprint', south - 4, turn.y, west, 'Round the corner onto the teal stripe, now heading west (-X).');
  go('turn-exit', 'sprint', turn.minX, turn.y, west, 'Sprint to the launch plate; the finish beam is ahead.');
  go('step-jump-1', 'jump', step1.maxX - LANDING_INSET, step1.y, west, 'Sprint jump: 5 m gap, landing 1 m lower.');
  go('step-1', 'sprint', step1.minX, step1.y, west, 'Straight across.');
  go('step-jump-2', 'jump', step2.maxX - LANDING_INSET, step2.y, west, 'Sprint jump: 4.4 m gap, landing 1 m lower.');
  go('step-2', 'sprint', step2.minX, step2.y, west, 'Straight across.');
  go('step-jump-3', 'jump', step3.maxX - LANDING_INSET, step3.y, west, 'Sprint jump: 4.6 m gap, landing 1 m lower.');
  go('step-3', 'sprint', step3.minX, step3.y, west, 'Straight across.');
  go('step-jump-4', 'jump', step4.maxX - LANDING_INSET, step4.y, west, 'Sprint jump: 4.4 m gap, landing 1 m lower.');
  go('step-4', 'sprint', step4.minX, step4.y, west, 'Straight across.');
  go('step-jump-5', 'jump', step5.maxX - LANDING_INSET, step5.y, west, 'Sprint jump: 4.8 m gap, landing 1 m lower.');
  go('step-5', 'sprint', step5.minX, step5.y, west, 'Straight across; the finish pad is next.');
  go('finish-jump', 'jump', finish.maxX - LANDING_INSET, finish.y, west, 'Last jump: 5.5 m gap, landing 2 m lower, onto the finish pad.');
  go('finish', 'sprint', (finish.minX + finish.maxX) / 2, finish.y, west, 'Through the light curtain across the middle of the pad: that is the line.');

  return legs;
}

/** The intended route, start to finish. */
export const ROUTE_LEGS: readonly RouteLeg[] = buildLegs();

/** Horizontal length of a leg in metres. */
export function legLength(leg: RouteLeg): number {
  return Math.hypot(leg.to[0] - leg.from[0], leg.to[2] - leg.from[2]);
}

/** Total horizontal length of the intended route in metres. */
export function routeLength(legs: readonly RouteLeg[] = ROUTE_LEGS): number {
  return legs.reduce((total, leg) => total + legLength(leg), 0);
}
