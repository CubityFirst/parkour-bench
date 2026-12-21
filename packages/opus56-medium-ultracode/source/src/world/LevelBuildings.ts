import { type Box, boxesOverlap } from './CollisionWorld';
import type { FacadeStyle } from './Facade';
import { seededRandom, signAspect, type SignName } from './LevelArtwork';
import { addChevron, type LevelCourse, PLAIN, trim } from './LevelCourse';
import type { Decor, LevelLayout, Solid } from './LevelLayout';
import { boxAt, boxOnSide, OUTWARD, type Point, pointOnSide, type Side, SIDES, sideWidth } from './LevelMeshBuilder';
import { addAntenna, addFlag, addRailing } from './LevelProps';
import { PALETTE } from './Palette';

/** Whole buildings: roofs, facades and the signs hung on them. */

const STYLES: readonly FacadeStyle[] = ['bands', 'grid', 'ribs', 'glass', 'bands', 'dark', 'grid', 'bands', 'glass', 'ribs'];
/** Storey height used by the facade textures. */
const STOREY = 4;
/** The window band starts this far below each storey line. */
const WINDOW_TOP = 1.06;
/** Relief stops here: further down, haze hides it. */
const RELIEF_DEPTH = 62;
const BELT = 0.18;

/** Height range of the red panels, above the roof the runner comes from. */
const RUN_PANEL = { bottom: 0.45, top: 4.4 };

/**
 * The part of a building whose given side is open to the air near the roof, or
 * null if a neighbour stands right against all of it.
 */
function openPart(solids: readonly Solid[], building: Solid, side: Side): Box | null {
  const strip = boxOnSide(building, side, 0.5, sideWidth(building, side) - 0.5, building.maxY - 3, building.maxY, 0.4, -0.01);
  const neighbour = solids.find((other) => other !== building && boxesOverlap(other, strip));
  if (!neighbour) return building;
  const alongX = side === 'n' || side === 's';
  const [low, high] = alongX ? (['minX', 'maxX'] as const) : (['minZ', 'maxZ'] as const);
  const before = neighbour[low] - building[low];
  const after = building[high] - neighbour[high];
  if (Math.max(before, after) < 1) return null;
  return before > after ? { ...building, [high]: neighbour[low] } : { ...building, [low]: neighbour[high] };
}

/** Belts and piers that catch the light, so facades have real depth. */
function addFacadeRelief(course: LevelCourse, building: Box, side: Side, top: number, cornerOut = BELT): void {
  const { paint } = course;
  const width = sideWidth(building, side);
  const faces: Array<Side | 'top' | 'bottom'> = [...SIDES.filter((other) => other !== side), side, 'top', 'bottom'];
  const lowest = building.maxY - RELIEF_DEPTH;
  for (let y = Math.floor(top / STOREY) * STOREY; y > lowest; y -= STOREY * 2) {
    const belt = trim(building, side, width, y - 0.32, y + 0.12, BELT, cornerOut);
    if (belt.maxY < top && !course.isSignArea(belt)) paint.box(belt, PALETTE.white, faces);
  }
  for (const left of [0, width - 0.7]) {
    paint.box(boxOnSide(building, side, left, left + 0.7, lowest, top, 0.1), PALETTE.concrete, faces);
  }
  const piers = Math.floor(width / 8);
  for (let i = 1; i < piers; i++) {
    const at = (i / piers) * width;
    paint.box(boxOnSide(building, side, at - 0.14, at + 0.14, lowest, top, 0.14), PALETTE.concrete, faces);
  }
}

/** A flat-roofed building the runner can stand on. */
export function addBuilding(course: LevelCourse, solids: readonly Solid[], building: Solid, index: number): void {
  const { roof, paint, cladding } = course;
  const top = building.maxY;
  // A blank storey under the roof ends exactly where a row of windows begins.
  const fasciaBottom = Math.floor((top - 0.9 + WINDOW_TOP) / STOREY) * STOREY - WINDOW_TOP;
  course.facade(STYLES[index % STYLES.length]).box({ ...building, maxY: fasciaBottom }, PLAIN, SIDES);
  cladding.box({ ...building, minY: fasciaBottom }, PLAIN, SIDES);
  roof.face(building, 'top', PLAIN);

  for (const side of SIDES) {
    const open = openPart(solids, building, side);
    if (!open) continue;
    const width = sideWidth(open, side);
    // The cornice sits just below roof level: a lip to see, not one to stand on.
    paint.box(trim(open, side, width, top - 0.5, top - 0.14, 0.2), PALETTE.white);
    paint.face(boxOnSide(open, side, 0, width, top - 0.62, top - 0.5, 0.01), side, PALETTE.concreteShade);
    paint.box(trim(open, side, width, fasciaBottom - 0.05, fasciaBottom + 0.12, BELT), PALETTE.white);
    addFacadeRelief(course, open, side, fasciaBottom);
    if (index % 3 === 1) addAccentStorey(course, open, side, fasciaBottom);
    addDownpipe(course, open, side, fasciaBottom);
  }
}

/** Coloured infill between the piers of the top storey, on some buildings. */
function addAccentStorey(course: LevelCourse, building: Box, side: Side, top: number): void {
  const width = sideWidth(building, side);
  const bay = width / Math.max(1, Math.floor(width / 8));
  for (let left = 0; left < width - 1; left += bay * 2) {
    const panel = boxOnSide(building, side, left + 0.75, Math.min(width, left + bay) - 0.75, top - 3.1, top - 0.05, 0.05);
    course.paint.box(panel, PALETTE.orange);
    const grille = boxOnSide(building, side, left + bay / 2 - 0.8, left + bay / 2 + 0.8, top - 2.3, top - 0.9, 0.06);
    if (!course.isSignArea(grille)) course.detail('louvre', grille, side);
  }
}

function addDownpipe(course: LevelCourse, building: Box, side: Side, top: number): void {
  const at = sideWidth(building, side) * 0.31;
  course.paint.tube(pointOnSide(building, side, at, top, 0.24), pointOnSide(building, side, at, top - RELIEF_DEPTH, 0.24), 0.07, 6, PALETTE.white);
}

/**
 * Tower with a red band to run along. The band covers the whole runnable
 * length, from about knee height to above the runner's reach.
 */
export function addWallRun(course: LevelCourse, wall: Solid, roofY: number, index: number): void {
  const { route, paint, cladding } = course;
  const run = wall.face ?? 's';
  const claddingBottom = roofY - 2.4;
  course.facade(STYLES[(index * 3 + 2) % STYLES.length])
    .box(wall, PLAIN, SIDES.filter((side) => side !== run))
    .face({ ...wall, maxY: claddingBottom }, run, PLAIN);
  cladding.face({ ...wall, minY: claddingBottom }, run, PLAIN);
  course.roof.face(wall, 'top', PLAIN);

  for (const side of SIDES) {
    const width = sideWidth(wall, side);
    paint.box(trim(wall, side, width, wall.maxY - 0.5, wall.maxY - 0.04, 0.2), PALETTE.white);
    // On the run side relief starts well below the runner's feet, and belts on
    // the other sides stop short of its corners.
    addFacadeRelief(course, wall, side, side === run ? claddingBottom : wall.maxY - 0.5, 0);
  }

  const length = sideWidth(wall, run);
  const [outX, outZ] = OUTWARD[run];
  const facing: Point = [outX, 0, outZ];
  const bottom = roofY + RUN_PANEL.bottom;
  const top = roofY + RUN_PANEL.top;
  route.box(boxOnSide(wall, run, 0, length, bottom, top, 0.04), PALETTE.red);
  for (const y of [bottom, top - 0.07]) route.face(boxOnSide(wall, run, 0, length, y, y + 0.07, 0.046), run, PALETTE.redDeep);
  const panels = Math.round(length / 2.4);
  for (let i = 1; i < panels; i++) {
    const at = (i / panels) * length;
    route.face(boxOnSide(wall, run, at - 0.015, at + 0.015, bottom, top, 0.046), run, PALETTE.redDeep);
  }

  // Arrows point the way the course goes: east along Z walls, north along X walls.
  const eastOrNorth = run === 's' || run === 'e' ? 1 : -1;
  const middle = (bottom + top) / 2;
  const plot = (along: number, across: number): Point => pointOnSide(wall, run, eastOrNorth > 0 ? along : length - along, middle + across, 0.052);
  for (let i = 0; i < 3; i++) addChevron(route, plot, facing, 1 + i * 1.35, 0.6, 0.95, PALETTE.white);

  addTowerTop(course, wall);
}

/** Tower tops are out of reach, so they can carry the clutter of a real roof. */
function addTowerTop(course: LevelCourse, wall: Solid): void {
  const { cladding, paint } = course;
  addRailing(course, wall, 0.35);
  const x = (wall.minX + wall.maxX) / 2;
  const z = (wall.minZ + wall.maxZ) / 2;
  const plant = boxAt(x + 1.6, wall.maxY, z - 1.4, 5, 2.4, 4);
  cladding.box(plant, PLAIN, [...SIDES, 'top']);
  paint.box({ ...boxAt(x + 1.6, plant.maxY, z - 1.4, 5.2, 0.14, 4.2) }, PALETTE.white);
  for (const side of SIDES) course.detail('louvre', boxOnSide(plant, side, 0.8, 2.6, plant.minY + 0.5, plant.maxY - 0.5, 0.02), side);
  addAntenna(course, x + 3.2, plant.maxY, z - 2.4, 6);
  for (let i = 0; i < 3; i++) addFlag(course, wall.minX + 0.8 + i * 2.6, wall.maxY, wall.maxZ - 0.7, 3.6, PALETTE.orange);
}

// ------------------------------------------------------------- roof surface

/** Flat fittings on open roof: hatches, drains, skylights and repairs. */
export function addRoofFittings(course: LevelCourse, layout: LevelLayout, building: Solid, index: number): void {
  const random = seededRandom(100 + index);
  const taken: Box[] = [...layout.solids.filter((solid) => solid.kind !== 'building'), ...layout.ramps];
  for (const decor of layout.decor) {
    if (decor.kind === 'launch') taken.push(boxAt(decor.x, building.maxY, decor.z, 9, 0.1, 9));
    if (decor.kind === 'turn') taken.push(boxAt(decor.x, building.maxY, decor.z, 5, 0.1, 5));
    if (decor.kind === 'finish') taken.push(boxAt(decor.x, building.maxY, decor.z, decor.width + 2, 0.1, 36));
  }
  for (const { spawn } of layout.checkpoints) taken.push(boxAt(spawn.x, building.maxY, spawn.z, 5, 0.1, 5));

  const place = (name: 'hatch' | 'drain' | 'skylight' | 'patch', width: number, depth: number): void => {
    for (let attempt = 0; attempt < 14; attempt++) {
      const x = building.minX + 1 + width / 2 + random() * (building.maxX - building.minX - 2 - width);
      const z = building.minZ + 1 + depth / 2 + random() * (building.maxZ - building.minZ - 2 - depth);
      const spot = boxAt(x, building.maxY, z, width, name === 'patch' ? 0.006 : 0.016, depth);
      const blocked = taken.some((other) => other.minX < spot.maxX + 0.4 && other.maxX > spot.minX - 0.4
        && other.minZ < spot.maxZ + 0.4 && other.maxZ > spot.minZ - 0.4
        && other.maxY > building.maxY - 0.5 && other.minY < building.maxY + 4);
      if (blocked) continue;
      taken.push(spot);
      course.detail(name, spot, 'top');
      return;
    }
  };
  const area = (building.maxX - building.minX) * (building.maxZ - building.minZ);
  place('skylight', 2.4, 2.4);
  for (let i = 0; i < Math.min(5, area / 220); i++) {
    place('patch', 1.4 + random() * 1.4, 2.4 + random() * 3);
    place('hatch', 1.1, 1.1);
    place('drain', 0.5, 0.5);
  }
}

/** Red plate under the edge of a roof that is about to be jumped to. */
export function addLandingPlates(course: LevelCourse, layout: LevelLayout): void {
  const longestJump = 12;
  const launches = layout.decor.filter((decor): decor is Extract<Decor, { kind: 'launch' }> => decor.kind === 'launch' && decor.dir === 'n');
  for (const { x, z, width } of launches) {
    const target = layout.solids.find((solid) => solid.kind === 'building'
      && solid.minX < x && solid.maxX > x && solid.maxZ < z && solid.maxZ > z - longestJump);
    if (!target) continue;
    const centre = x - target.minX;
    course.route.box(boxOnSide(target, 's', centre - width / 2, centre + width / 2, target.maxY - 0.52, target.maxY - 0.12, 0.23), PALETTE.red);
  }
}

// --------------------------------------------------------------------- signs

interface SignPlacement {
  /** Name of the solid in the layout, and which one if several share it. */
  solid: string;
  nth?: number;
  side: Side;
  sign: SignName;
  width: number;
  /** Centre of the sign along the side, 0 to 1 from the left as seen. */
  along: number;
  /** Top edge, in metres above the top of the solid. */
  top: number;
  /** Colour of the board behind it. Without one, the sign is painted on the wall. */
  board?: number;
}

const SIGNS: readonly SignPlacement[] = [
  // Section numbers, painted where each section begins.
  { solid: 'Duct riser', nth: 0, side: 's', sign: '1', width: 1.35, along: 0.5, top: -0.42 },
  { solid: 'Stairwell', side: 'n', sign: 'wordmark', width: 1.8, along: 0.81, top: -0.4 },
  { solid: 'Vent stack', nth: 1, side: 'e', sign: '2', width: 1.2, along: 0.5, top: -0.35 },
  { solid: 'Low duct A', nth: 0, side: 'w', sign: '3', width: 1.6, along: 0.72, top: -0.4 },
  { solid: 'Red wall', side: 'w', sign: '4', width: 2.6, along: 0.8, top: -2, board: PALETTE.white },
  { solid: 'Duct riser', nth: 2, side: 's', sign: '5', width: 1.35, along: 0.5, top: -0.42 },
  { solid: 'Duct riser', nth: 5, side: 's', sign: '6', width: 1.35, along: 0.5, top: -0.42 },
  { solid: 'Low duct A', nth: 1, side: 'w', sign: 'emblem', width: 3.4, along: 0.5, top: -0.7 },
  { solid: 'Lift room', nth: 3, side: 's', sign: 'emblem', width: 4, along: 0.22, top: -0.5 },
  // Billboards.
  { solid: 'Red wall', side: 'w', sign: 'aerie', width: 6.4, along: 0.32, top: -2, board: PALETTE.dark },
  { solid: 'Right wall', side: 's', sign: 'meridel', width: 9, along: 0.56, top: -1.4, board: PALETTE.dark },
  { solid: 'Left wall', side: 's', sign: 'solvane', width: 10, along: 0.44, top: -1.4, board: PALETTE.dark },
  { solid: 'Left wall', side: 'n', sign: 'orbel', width: 9, along: 0.5, top: -1.4, board: PALETTE.dark },
  { solid: 'Plant room', side: 's', sign: 'solvane', width: 13, along: 0.24, top: -1, board: PALETTE.dark },
  { solid: 'Plant room', side: 's', sign: 'nimbra', width: 13, along: 0.7, top: -1, board: PALETTE.dark },
  { solid: 'Two', side: 's', sign: 'tavola', width: 8, along: 0.3, top: -2, board: PALETTE.dark },
  { solid: 'Four', side: 'e', sign: 'orbel', width: 11, along: 0.5, top: -1.6, board: PALETTE.dark },
  { solid: 'Seven', side: 's', sign: 'tavola', width: 11, along: 0.5, top: -1.4, board: PALETTE.dark },
  { solid: 'Nine', side: 's', sign: 'nimbra', width: 9, along: 0.26, top: -1.6, board: PALETTE.dark },
  { solid: 'Ten', side: 's', sign: 'aerie', width: 11, along: 0.5, top: -1.5, board: PALETTE.dark },
  { solid: 'Thirteen', side: 's', sign: 'orbel', width: 11, along: 0.5, top: -1.7, board: PALETTE.dark },
  { solid: 'Finish', side: 's', sign: 'meridel', width: 13, along: 0.5, top: -1.7, board: PALETTE.dark },
];

export function addSigns(course: LevelCourse, solids: readonly Solid[]): void {
  for (const { solid: name, nth = 0, side, sign, width, along, top, board } of SIGNS) {
    const solid = solids.filter((candidate) => candidate.name === name && candidate.kind !== 'parapet' && candidate.kind !== 'duct')[nth];
    if (!solid) throw new Error(`Sign "${sign}" refers to a missing solid: ${name} ${nth}`);
    const centre = along * sideWidth(solid, side);
    const [left, right] = [centre - width / 2, centre + width / 2];
    const upper = solid.maxY + top;
    const lower = upper - width * signAspect(sign);
    if (board !== undefined) course.paint.box(boxOnSide(solid, side, left - 0.12, right + 0.12, lower - 0.12, upper + 0.12, 0.26), board);
    course.sign(sign, boxOnSide(solid, side, left, right, lower, upper, board === undefined ? 0.016 : 0.27), side);
  }
}
