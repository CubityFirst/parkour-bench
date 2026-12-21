import { Path, Shape } from 'three';
import type { Box } from './CollisionWorld';
import { addChevron, type LevelCourse, PLAIN, trim } from './LevelCourse';
import type { Decor, Ramp, Solid } from './LevelLayout';
import { boxAt, boxOnSide, type LevelMeshBuilder, OUTWARD, type Point, pointOnSide, type Side, SIDES, sideWidth } from './LevelMeshBuilder';
import { PALETTE } from './Palette';

/**
 * Equipment, obstacles and route objects. Every solid fills exactly the box the
 * runner collides with; raised trims on it stay within a few centimetres.
 */

const UP: Point = [0, 1, 0];
/** Height of paint above the surface it lies on. */
const PAINT = 0.012;
const STEEL = PALETTE.metal;
const RED = PALETTE.red;
const DEEP = PALETTE.redDeep;

/** Splits a length into whole parts of about the wanted size. */
function divide(length: number, size: number): { count: number; step: number } {
  const count = Math.max(1, Math.round(length / size));
  return { count, step: length / count };
}

// ------------------------------------------------------------------- equipment

/** Air conditioning unit: finned sides and sunken fans, safe to stand on. */
export function addAirConditioner(course: LevelCourse, unit: Box): void {
  const { paint } = course;
  const width = unit.maxX - unit.minX;
  const depth = unit.maxZ - unit.minZ;
  const foot = unit.minY + 0.16;
  paint.box(unit, PALETTE.concrete, SIDES);

  for (const side of SIDES) {
    const length = sideWidth(unit, side);
    paint.box(boxOnSide(unit, side, 0, length, unit.minY, foot, 0.012), PALETTE.dark, [side, 'top']);
    paint.box(boxOnSide(unit, side, 0, length, unit.maxY - 0.09, unit.maxY - 0.001, 0.025), PALETTE.white, [side, 'top', 'bottom']);
    const bays = divide(length - 0.2, 1.1);
    for (let i = 0; i < bays.count; i++) {
      const left = 0.1 + i * bays.step + 0.05;
      const isPanel = side === 'n' && i === 0;
      course.detail(isPanel ? 'access' : 'coil', boxOnSide(unit, side, left, left + bays.step - 0.1, foot + 0.1, unit.maxY - 0.17, 0.006), side);
    }
  }

  // The lid is cut open above each fan. The blades turn below the guard.
  const lid = new Shape();
  lid.moveTo(-width / 2, -depth / 2).lineTo(width / 2, -depth / 2).lineTo(width / 2, depth / 2).lineTo(-width / 2, depth / 2).closePath();
  const columns = divide(width, 1.7);
  const rows = divide(depth, 1.7);
  const radius = Math.min(columns.step, rows.step) * 0.39;
  const centreX = (unit.minX + unit.maxX) / 2;
  const centreZ = (unit.minZ + unit.maxZ) / 2;
  const sunk = 0.3;
  for (let column = 0; column < columns.count; column++) {
    for (let row = 0; row < rows.count; row++) {
      const x = (column + 0.5) * columns.step - width / 2;
      const z = (row + 0.5) * rows.step - depth / 2;
      lid.holes.push(new Path().absarc(x, -z, radius, 0, Math.PI * 2, true));
      addFanWell(course, centreX + x, unit.maxY, centreZ + z, radius, sunk);
    }
  }
  course.sheet(paint, lid, centreX, unit.maxY, centreZ, PALETTE.white);
}

function addFanWell(course: LevelCourse, x: number, y: number, z: number, radius: number, sunk: number): void {
  const { paint } = course;
  const sides = 20;
  const rim = (index: number, height: number, r = radius): Point => {
    const angle = (index / sides) * Math.PI * 2;
    return [x + Math.cos(angle) * r, height, z + Math.sin(angle) * r];
  };
  for (let i = 0; i < sides; i++) {
    const middle = ((i + 0.5) / sides) * Math.PI * 2;
    paint.quad([rim(i, y - sunk), rim(i + 1, y - sunk), rim(i + 1, y), rim(i, y)], STEEL, undefined, [-Math.cos(middle), 0, -Math.sin(middle)]);
    for (const ring of [0.34, 0.67, 1]) {
      const outer = ring * radius;
      paint.quad([rim(i, y, outer), rim(i + 1, y, outer), rim(i + 1, y, outer - 0.022), rim(i, y, outer - 0.022)], PALETTE.dark, undefined, UP);
    }
  }
  const well = new Shape().absarc(0, 0, radius, 0, Math.PI * 2, false);
  course.sheet(paint, well, x, y - sunk, z, PALETTE.dark);
  paint.face(boxAt(x, y - 0.02, z, radius * 2, 0.02, 0.03), 'top', PALETTE.dark);
  paint.face(boxAt(x, y - 0.02, z, 0.03, 0.02, radius * 2), 'top', PALETTE.dark);
  course.fans.push({ x, y: y - sunk * 0.6, z, radius: radius * 0.94 });
}

/** White plant room, lift room or stairwell. */
export function addHousing(course: LevelCourse, room: Solid): void {
  const { cladding, paint } = course;
  const height = room.maxY - room.minY;
  cladding.box(room, PLAIN, [...SIDES, 'top']);
  for (const side of SIDES) {
    const width = sideWidth(room, side);
    paint.box(trim(room, side, width, room.maxY - 0.16, room.maxY - 0.004, 0.05), PALETTE.white, [side, 'top', 'bottom']);
    paint.face(boxOnSide(room, side, 0, width, room.maxY - 0.24, room.maxY - 0.16, 0.012), side, PALETTE.concreteShade);
    paint.face(boxOnSide(room, side, 0, width, room.minY, room.minY + 0.14, 0.012), side, PALETTE.metal);
    // Doors get their own side of the lift rooms, so grilles keep to the rest.
    if (width < 2.6 || room.name === 'Stairwell') continue;
    const isStack = room.name === 'Vent stack';
    const bays = divide(width, isStack ? 1.5 : 4.2);
    for (let i = 0; i < bays.count; i++) {
      const centre = (i + 0.5) * bays.step;
      const half = isStack ? bays.step * 0.41 : 0.6;
      const bottom = isStack ? room.minY + 0.4 : room.maxY - 1.35;
      const sill = boxOnSide(room, side, centre - half, centre + half, bottom, room.maxY - 0.42, 0.02);
      if ((room.name !== 'Lift room' || i > 0) && !course.isSignArea(sill)) course.detail('louvre', sill, side);
    }
  }
  if (height >= 2.7) addAntenna(course, room.minX + 0.5, room.maxY, room.minZ + 0.5, 2.6 + (room.maxX - room.minX) * 0.12);
}

export function addAntenna(course: LevelCourse, x: number, y: number, z: number, height: number): void {
  const { paint } = course;
  paint.tube([x, y, z], [x, y + height, z], 0.025, 6, PALETTE.white);
  for (const [level, reach] of [[0.62, 0.42], [0.74, 0.32], [0.86, 0.22]]) {
    paint.bar([x - reach, y + height * level, z], [x + reach, y + height * level, z], 0.022, STEEL);
  }
}

/** A flag on a slim pole. It streams away from the sun side, to the east. */
export function addFlag(course: LevelCourse, x: number, y: number, z: number, height: number, colour: number): void {
  course.paint.tube([x, y, z], [x, y + height, z], 0.035, 6, PALETTE.white);
  const strips = 8;
  const length = 1.7;
  const drop = 1.05;
  for (let i = 0; i < strips; i++) {
    const from = i / strips;
    const to = (i + 1) / strips;
    // The free end is cut on a slant, like a racing pennant.
    const low = (t: number): number => y + height - drop + t * 0.3;
    course.flags.quad([
      [x + from * length, low(from), z], [x + to * length, low(to), z],
      [x + to * length, y + height, z], [x + from * length, y + height, z],
    ], colour, { left: from, right: to, bottom: 0, top: 1 });
  }
}

/** Slim safety rail around the top of something nobody can reach. */
export function addRailing(course: LevelCourse, roof: Box, inset: number): void {
  const { paint } = course;
  const base = roof.maxY;
  for (const side of SIDES) {
    const width = sideWidth(roof, side) - inset * 2;
    const posts = divide(width, 1.9);
    for (let i = 0; i < posts.count; i++) {
      const [x, , z] = pointOnSide(roof, side, inset + i * posts.step, base, -inset);
      paint.box(boxAt(x, base, z, 0.05, 1.1, 0.05), PALETTE.white, [...SIDES]);
    }
    for (const level of [0.55, 1.1]) {
      paint.bar(pointOnSide(roof, side, inset, base + level, -inset), pointOnSide(roof, side, inset + width, base + level, -inset), 0.045, PALETTE.white);
    }
  }
}

/** Low kerb with a slightly darker, jointed capstone. */
export function addParapet(course: LevelCourse, kerb: Box): void {
  const { paint } = course;
  const alongX = kerb.maxX - kerb.minX > kerb.maxZ - kerb.minZ;
  paint.box(kerb, PALETTE.white, SIDES);
  paint.face(kerb, 'top', PALETTE.concrete);
  const faces: Side[] = alongX ? ['n', 's'] : ['e', 'w'];
  for (const side of faces) {
    const width = sideWidth(kerb, side);
    paint.box(boxOnSide(kerb, side, 0, width, kerb.maxY - 0.08, kerb.maxY - 0.002, 0.025), PALETTE.concrete, [side, 'top', 'bottom']);
    const slabs = divide(width, 3);
    for (let i = 1; i < slabs.count; i++) {
      paint.face(boxOnSide(kerb, side, i * slabs.step - 0.012, i * slabs.step + 0.012, kerb.minY, kerb.maxY, 0.028), side, STEEL);
    }
  }
  const slabs = divide(alongX ? kerb.maxX - kerb.minX : kerb.maxZ - kerb.minZ, 3);
  for (let i = 1; i < slabs.count; i++) {
    const at = i * slabs.step;
    const joint = alongX
      ? boxAt(kerb.minX + at, kerb.maxY, (kerb.minZ + kerb.maxZ) / 2, 0.024, 0.004, 0.44)
      : boxAt((kerb.minX + kerb.maxX) / 2, kerb.maxY, kerb.minZ + at, 0.44, 0.004, 0.024);
    paint.face(joint, 'top', STEEL);
  }
}

// --------------------------------------------------------------- route obstacles

/** Red box to vault: padded top, panelled sides. */
export function addVaultBox(course: LevelCourse, block: Box): void {
  const { route, paint } = course;
  route.box(block, RED, [...SIDES, 'top']);
  for (const side of SIDES) {
    const width = sideWidth(block, side);
    // The pad laps over the edge, where the hands go.
    route.box(boxOnSide(block, side, -0.02, width + 0.02, block.maxY - 0.17, block.maxY - 0.002, 0.03), RED, [side, 'top', 'bottom']);
    route.face(boxOnSide(block, side, 0, width, block.maxY - 0.2, block.maxY - 0.17, 0.006), side, DEEP);
    paint.face(boxOnSide(block, side, 0, width, block.minY, block.minY + 0.1, 0.012), side, PALETTE.dark);
    if (width < 2) continue;
    const panels = divide(width, 1.45);
    for (let i = 0; i < panels.count; i++) {
      const left = i * panels.step + 0.1;
      const right = (i + 1) * panels.step - 0.1;
      const area = (inset: number, out: number): Box => boxOnSide(block, side, left + inset, right - inset, block.minY + 0.2 + inset, block.maxY - 0.28 - inset, out);
      route.face(area(0, 0.006), side, DEEP);
      route.face(area(0.025, 0.012), side, RED);
    }
  }
  const pads = divide(block.maxX - block.minX, 1.45);
  for (let i = 1; i < pads.count; i++) {
    course.markings.face(boxAt(block.minX + i * pads.step, block.maxY, (block.minZ + block.maxZ) / 2, 0.025, 0.004, block.maxZ - block.minZ), 'top', DEEP);
  }
}

/** Raised red duct. White arrows on its flanks point at the gap below. */
export function addDuct(course: LevelCourse, duct: Box): void {
  const { route, markings } = course;
  const runsAlongX = duct.maxX - duct.minX > duct.maxZ - duct.minZ;
  const flanks: Side[] = runsAlongX ? ['n', 's'] : ['e', 'w'];
  route.box(duct, RED, [...flanks, 'top']);
  route.face(duct, 'bottom', DEEP);

  const lipTop = duct.minY + 0.17;
  for (const side of flanks) {
    const width = sideWidth(duct, side);
    const [outX, outZ] = OUTWARD[side];
    route.box(boxOnSide(duct, side, 0, width, duct.minY + 0.002, lipTop, 0.03), PALETTE.white, [side, 'top', 'bottom']);
    const ribs = divide(width, 1.7);
    for (let i = 0; i <= ribs.count; i++) {
      const at = Math.min(width - 0.05, Math.max(0.05, i * ribs.step));
      route.box(boxOnSide(duct, side, at - 0.05, at + 0.05, lipTop, duct.maxY + 0.018, 0.045), RED);
      route.face(boxOnSide(duct, side, at + 0.05, at + 0.08, lipTop, duct.maxY, 0.004), side, DEEP);
    }
    const middle = (Math.floor(ribs.count / 2) + (ribs.count % 2 ? 0.5 : 0)) * ribs.step;
    for (const offset of ribs.count % 2 ? [-1, 0, 1] : [-1.5, -0.5, 0.5, 1.5]) {
      const plot = (along: number, across: number): Point => pointOnSide(duct, side, middle + offset * ribs.step + across, duct.maxY - 0.35 - along, PAINT);
      addChevron(route, plot, [outX, 0, outZ], 0, 0.24, 0.42, PALETTE.white);
    }
  }
  const length = runsAlongX ? duct.maxX - duct.minX : duct.maxZ - duct.minZ;
  const ribs = divide(length, 1.7);
  for (let i = 1; i < ribs.count; i++) {
    const at = i * ribs.step;
    markings.face(runsAlongX
      ? boxAt(duct.minX + at, duct.maxY, (duct.minZ + duct.maxZ) / 2, 0.1, 0.018, duct.maxZ - duct.minZ)
      : boxAt((duct.minX + duct.maxX) / 2, duct.maxY, duct.minZ + at, duct.maxX - duct.minX, 0.018, 0.1), 'top', DEEP);
  }
}

/** Two thin lines on the roof that lead through the gap below a duct. */
export function addSlideLane(course: LevelCourse, duct: Box, roofY: number): void {
  const travelsAlongZ = duct.maxX - duct.minX > duct.maxZ - duct.minZ;
  const x = (duct.minX + duct.maxX) / 2;
  const z = (duct.minZ + duct.maxZ) / 2;
  const run = (travelsAlongZ ? duct.maxZ - duct.minZ : duct.maxX - duct.minX) + 5;
  for (const offset of [-1.5, 1.5]) {
    course.markings.face(travelsAlongZ
      ? boxAt(x + offset, roofY, z, 0.14, PAINT, run)
      : boxAt(x, roofY, z + offset, run, PAINT, 0.14), 'top', RED);
  }
}

/** Walkway: open grating between red beams, with a truss hanging below. */
export function addBridge(course: LevelCourse, deck: Box): void {
  const { route, paint } = course;
  const edge = 0.14;
  route.box(deck, RED, ['e', 'w']);
  paint.box(deck, PALETTE.dark, ['n', 's', 'bottom']);
  for (const x of [deck.minX + edge / 2, deck.maxX - edge / 2]) {
    route.face(boxAt(x, deck.minY, (deck.minZ + deck.maxZ) / 2, edge, deck.maxY - deck.minY, deck.maxZ - deck.minZ), 'top', RED);
  }
  const bays = divide(deck.maxZ - deck.minZ, deck.maxX - deck.minX - edge * 2);
  const inner = { ...deck, minX: deck.minX + edge, maxX: deck.maxX - edge };
  const low = deck.minY - 1.1;
  for (let i = 0; i < bays.count; i++) {
    const minZ = deck.minZ + i * bays.step;
    course.detail('grating', { ...inner, minZ, maxZ: minZ + bays.step }, 'top');
    for (const x of [deck.minX + 0.1, deck.maxX - 0.1]) {
      const [a, b] = i % 2 ? [low, deck.minY] : [deck.minY, low];
      paint.bar([x, a, minZ], [x, b, minZ + bays.step], 0.07, PALETTE.white);
    }
  }
  for (const x of [deck.minX + 0.1, deck.maxX - 0.1]) {
    paint.bar([x, low, deck.minZ + 0.02], [x, low, deck.maxZ - 0.02], 0.1, PALETTE.white);
  }
}

/** Raised platform reached by climbing. */
export function addDeck(course: LevelCourse, deck: Box): void {
  course.cladding.box(deck, PLAIN, SIDES);
  course.roof.face(deck, 'top', PLAIN);
  for (const side of SIDES) {
    const width = sideWidth(deck, side);
    course.paint.face(boxOnSide(deck, side, 0, width, deck.minY, deck.minY + 0.14, 0.012), side, STEEL);
    const bays = divide(width, 3.3);
    for (let i = 0; i < bays.count; i++) {
      const centre = (i + 0.5) * bays.step;
      course.detail('louvre', boxOnSide(deck, side, centre - 0.75, centre + 0.75, deck.minY + 0.5, deck.maxY - 0.75, 0.02), side);
    }
    const [x, , z] = pointOnSide(deck, side, width / 2, 0, -0.09);
    const alongX = side === 'n' || side === 's';
    course.markings.face(boxAt(x, deck.maxY, z, alongX ? width : 0.18, PAINT, alongX ? 0.18 : width), 'top', RED);
  }
}

/** Red take-off wedge. */
export function addRamp(course: LevelCourse, ramp: Ramp): void {
  const { route, paint } = course;
  const alongZ = ramp.axis === 'z';
  const [low, high] = alongZ ? [ramp.minZ, ramp.maxZ] : [ramp.minX, ramp.maxX];
  const [left, right] = alongZ ? [ramp.minX, ramp.maxX] : [ramp.minZ, ramp.maxZ];
  /** climb: 0 at the foot, 1 at the lip. */
  const at = (climb: number, side: number, y: number): Point => {
    const along = ramp.dir > 0 ? low + (high - low) * climb : high - (high - low) * climb;
    const across = left + (right - left) * side;
    return alongZ ? [across, y, along] : [along, y, across];
  };
  const slope = (climb: number): number => ramp.minY + (ramp.maxY - ramp.minY) * climb;
  const surface = (from: number, to: number, a: number, b: number, lift: number, builder: LevelMeshBuilder, colour: number): void => {
    builder.quad([at(from, a, slope(from) + lift), at(from, b, slope(from) + lift), at(to, b, slope(to) + lift), at(to, a, slope(to) + lift)], colour, undefined, UP);
  };
  surface(0, 1, 0, 1, 0, route, RED);
  surface(0.955, 1, 0, 1, 0.006, course.markings, PALETTE.white);
  for (const seam of [0.33, 0.66]) surface(seam, seam + 0.004, 0, 1, 0.006, course.markings, DEEP);

  const towards = (from: Point, to: Point): Point => [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  for (const side of [0, 1]) {
    const outward = towards(at(0, 0.5, 0), at(0, side, 0));
    // The last two corners meet at the foot, which makes this side a triangle.
    route.quad([at(1, side, ramp.minY), at(1, side, ramp.maxY), at(0, side, ramp.minY), at(0, side, ramp.minY)], RED, undefined, outward);
  }
  const back = towards(at(0, 0, 0), at(1, 0, 0));
  route.quad([at(1, 0, ramp.minY), at(1, 1, ramp.minY), at(1, 1, ramp.maxY), at(1, 0, ramp.maxY)], DEEP, undefined, back);
  // Bolted foot plate, flush with the roof.
  paint.face(alongZ
    ? boxAt((left + right) / 2, ramp.minY, at(0, 0, 0)[2] - ramp.dir * 0.09, right - left + 0.24, PAINT, 0.18)
    : boxAt(at(0, 0, 0)[0] - ramp.dir * 0.09, ramp.minY, (left + right) / 2, 0.18, PAINT, right - left + 0.24), 'top', PALETTE.dark);
}

// ----------------------------------------------------------------- route markers

/** Painted take-off strip with three lead-in bars, read at a glance at speed. */
export function addLaunchStrip(course: LevelCourse, { x, z, y, width, depth, dir }: Extract<Decor, { kind: 'launch' }>): void {
  const strip = (from: number, length: number, colour: number, size = width, lift = PAINT): void => {
    const centre = from + length / 2 - depth / 2;
    course.markings.face(dir === 'n'
      ? boxAt(x, y, z + centre, size, lift, length)
      : boxAt(x - centre, y, z, length, lift, size), 'top', colour);
  };
  strip(0, depth, RED);
  for (const [gap, length] of [[0.35, 0.36], [1.15, 0.22], [1.85, 0.12]]) strip(depth + gap, length, RED);
  const plot = (along: number, across: number): Point => (dir === 'n'
    ? [x + across, y + PAINT * 1.5, z + depth / 2 - along]
    : [x - depth / 2 + along, y + PAINT * 1.5, z + across]);
  // Drawn long, because it is only ever seen at a shallow angle.
  addChevron(course.markings, plot, UP, 0.25, 0.6, Math.min(0.9, width / 2 - 0.2), PALETTE.white);
}

/**
 * Painted arrow for a corner of the route: up the way the runner arrives, then
 * round into `dir`. The arm is wider than the stem because it lies across the
 * view, where a shallow angle squashes it.
 */
export function addTurnArrow(course: LevelCourse, { x, y, z, dir }: Extract<Decor, { kind: 'turn' }>): void {
  // Just above the checkpoint rings, which it may touch.
  const height = y + 0.02;
  // The route only ever turns between north and east, so each arrives by the other.
  const plot = (along: number, across: number): Point => (dir === 'e'
    ? [x + across, height, z - along]
    : [x + along, height, z - across]);
  const paint = (...corners: [Point, Point, Point, Point]): void => { course.markings.quad(corners, RED, undefined, UP); };
  const [armNear, armFar] = [-0.6, 0.6];
  const [stemOuter, stemInner] = [-1.9, -1];
  const neck = 0.3;
  const tip = plot((armNear + armFar) / 2, 1.9);
  paint(plot(-2.1, stemOuter), plot(-2.1, stemInner), plot(armNear, stemInner), plot(armNear, stemOuter));
  paint(plot(armNear, stemOuter), plot(armNear, neck), plot(armFar, neck), plot(armFar, stemOuter));
  // Two corners meet at the tip, which makes the head a triangle.
  paint(plot(armNear - 0.6, neck), tip, tip, plot(armFar + 0.6, neck));
}

export function addDoor(course: LevelCourse, { x, y, z, facing }: Extract<Decor, { kind: 'door' }>): void {
  const { route, paint } = course;
  // A flat box on the wall line lets the door use the same face helpers.
  const wall = facing === 'n' || facing === 's' ? boxAt(x, y, z, 1.5, 2.45, 0) : boxAt(x, y, z, 0, 2.45, 1.5);
  const part = (left: number, right: number, bottom: number, top: number, out: number): Box => boxOnSide(wall, facing, left, right, y + bottom, y + top, out);
  paint.box(part(0, 1.5, 0, 2.45, 0.05), PALETTE.dark);
  route.box(part(0.1, 1.4, 0.03, 2.33, 0.075), RED);
  route.face(part(0.22, 1.28, 0.2, 0.95, 0.078), facing, DEEP);
  route.face(part(0.245, 1.255, 0.225, 0.925, 0.081), facing, RED);
  course.detail('louvre', part(0.42, 1.08, 1.45, 2.05, 0.079), facing);
  paint.box(part(1.18, 1.3, 1.02, 1.08, 0.13), PALETTE.white);
  // Bulkhead light in a hood above head height.
  paint.box(part(0.35, 1.15, 2.56, 2.72, 0.2), PALETTE.dark);
  route.box(part(0.42, 1.08, 2.5, 2.56, 0.17), PALETTE.white);
}

/** Height of the lamp on a checkpoint post. */
export const POST_LAMP = 1;

/**
 * Steel post that carries a checkpoint lamp, bolted to the outside of a roof
 * where nobody can run into it. Returns the centre of the lamp, which the level
 * draws itself because it changes colour.
 */
export function addCheckpointPost(course: LevelCourse, roof: Box, side: Side, right: number, kerbHeight: number): Point {
  const { paint } = course;
  const top = roof.maxY + 1.7;
  const out = 0.27;
  const part = (halfWidth: number, bottom: number, upper: number, from: number, to: number): Box => (
    boxOnSide(roof, side, right - halfWidth, right + halfWidth, bottom, upper, to, -from));
  paint.box(part(0.04, roof.maxY - 0.9, top + 0.02, out - 0.04, out + 0.04), STEEL);
  // A plate over the edge of the roof, and a clamp round the cornice below it.
  const edge = roof.maxY + kerbHeight;
  paint.box(part(0.1, edge, edge + 0.025, -0.24, out + 0.07), PALETTE.dark);
  paint.box(part(0.08, roof.maxY - 0.4, roof.maxY - 0.26, 0, out + 0.07), PALETTE.dark);
  return pointOnSide(roof, side, right, top - POST_LAMP / 2, out);
}

/** Red lip that says "climb here". */
export function addLedge(course: LevelCourse, lip: Box): void {
  course.route.box(lip, RED);
  const alongX = lip.maxX - lip.minX > lip.maxZ - lip.minZ;
  const length = alongX ? lip.maxX - lip.minX : lip.maxZ - lip.minZ;
  const brackets = divide(length, 2);
  for (let i = 0; i <= brackets.count; i++) {
    const at = Math.min(length - 0.08, Math.max(0.08, i * brackets.step));
    const bracket = alongX
      ? boxAt(lip.minX + at, lip.minY - 0.24, (lip.minZ + lip.maxZ) / 2, 0.12, 0.24, lip.maxZ - lip.minZ - 0.03)
      : boxAt((lip.minX + lip.maxX) / 2, lip.minY - 0.24, lip.minZ + at, lip.maxX - lip.minX - 0.03, 0.24, 0.12);
    course.route.box(bracket, DEEP);
  }
}

/** Four-legged lattice mast. */
function addMast(course: LevelCourse, x: number, z: number, footY: number, topY: number): void {
  const { route } = course;
  const half = 0.34;
  const corners: Array<[number, number]> = [[-half, -half], [half, -half], [half, half], [-half, half]];
  route.face(boxAt(x, footY, z, 1.1, 0.02, 1.1), 'top', DEEP);
  for (const [dx, dz] of corners) route.box(boxAt(x + dx, footY, z + dz, 0.13, topY - footY, 0.13), RED);
  const bays = divide(topY - footY - 0.3, 1.25);
  for (let level = 0; level <= bays.count; level++) {
    const y = footY + 0.2 + level * bays.step;
    corners.forEach(([ax, az], index) => {
      const [bx, bz] = corners[(index + 1) % 4];
      route.bar([x + ax, y, z + az], [x + bx, y, z + bz], 0.07, RED);
      if (level === bays.count) return;
      const [from, to] = (level + index) % 2 ? [y, y + bays.step] : [y + bays.step, y];
      route.bar([x + ax, from, z + az], [x + bx, to, z + bz], 0.04, DEEP);
    });
  }
}

/** Gantry with the cable hung from the middle of its beam, clear of both masts. */
export function addCableTower(course: LevelCourse, { x, y, z, footY }: Extract<Decor, { kind: 'cableTower' }>): void {
  const { route, paint } = course;
  const reach = 2.15;
  const beamY = y + 0.5;
  for (const side of [-1, 1]) addMast(course, x + side * reach, z, footY, beamY + 0.62);
  for (const [level, offset] of [[beamY, -0.3], [beamY, 0.3], [beamY + 0.5, -0.3], [beamY + 0.5, 0.3]]) {
    route.bar([x - reach, level, z + offset], [x + reach, level, z + offset], 0.1, RED);
  }
  const bays = divide(reach * 2, 0.55);
  for (let i = 0; i < bays.count; i++) {
    const from = x - reach + i * bays.step;
    const [a, b] = i % 2 ? [beamY, beamY + 0.5] : [beamY + 0.5, beamY];
    for (const offset of [-0.3, 0.3]) route.bar([from, a, z + offset], [from + bays.step, b, z + offset], 0.04, DEEP);
  }
  // Hanger and clamp for the cable.
  route.box(boxAt(x, y - 0.09, z, 0.12, 0.62, 0.3), DEEP);
  paint.box(boxAt(x, y - 0.12, z, 0.2, 0.24, 0.42), PALETTE.dark);

  // Control cabinet on the outer mast, low on its far side from the path.
  const cabinet = boxAt(x - reach, footY + 1, z + 0.46, 0.86, 1.15, 0.1);
  route.box(cabinet, RED);
  for (let i = 0; i < 7; i++) {
    route.face(boxOnSide(cabinet, 's', 0.2, 0.66, cabinet.minY + 0.3 + i * 0.085, cabinet.minY + 0.34 + i * 0.085, 0.006), 's', DEEP);
  }
}

/** The taut cable. Alternating bands make speed visible while riding it. */
export function addCable(course: LevelCourse, start: Point, end: Point): void {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
  const bands = divide(length, 3);
  const at = (t: number): Point => [
    start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t, start[2] + (end[2] - start[2]) * t,
  ];
  for (let i = 0; i < bands.count; i++) {
    course.route.tube(at(i / bands.count), at((i + 1) / bands.count), 0.05, 8, i % 6 === 5 ? PALETTE.white : RED);
  }
}

/** Finish gate: checkered beam between two red posts, wings spread on top. */
export function addFinishGate(course: LevelCourse, { x, y, z, width, height }: Extract<Decor, { kind: 'finish' }>): void {
  const { route, markings } = course;
  const post = 0.6;
  const beam = boxAt(x, y + height - 1, z, width, 1, post);
  for (const side of [-1, 1]) {
    route.box(boxAt(x + side * (width / 2), y, z, post, height, post), RED);
    route.face(boxAt(x + side * (width / 2), y, z, 1.1, 0.02, 1.1), 'top', DEEP);
  }
  route.box(beam, RED);

  const square = 0.36;
  const columns = Math.floor((width - post) / square);
  const left = (width - columns * square) / 2;
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < 2; row++) {
      const colour = (column + row) % 2 ? PALETTE.dark : PALETTE.white;
      const from = left + column * square;
      const bottom = beam.minY + 0.14 + row * square;
      for (const side of ['n', 's'] as const) {
        markings.face(boxOnSide(beam, side, from, from + square, bottom, bottom + square, 0.01), side, colour);
      }
      const tile = square * 1.5;
      if (column * tile < width - post - tile) {
        const start = x - (width - post) / 2 + (column + 0.5) * tile;
        markings.face(boxAt(start, y, z + (row - 0.5) * tile, tile, PAINT, tile), 'top', colour);
      }
    }
  }

  // Lane lines gather the last few strides into the gate.
  const lane = 16;
  for (const side of [-1, 1]) {
    markings.face(boxAt(x + side * (width / 2), y, z + 1.2 + lane / 2, 0.22, PAINT, lane), 'top', RED);
  }

  // Wings: a long swept blade each side, the silhouette from the title.
  const base = y + height;
  for (const side of [-1, 1]) {
    const outline: Array<[number, number]> = [[0, 0], [1.2, 0], [3.1, 2], [7.4, 3], [2.9, 3], [0.9, 1.15]];
    const point = ([across, up]: [number, number], depth: number): Point => [x + side * across, base + up, z + depth];
    const [root, rootOut, elbowLow, tip, elbowHigh, shoulder] = outline;
    for (const depth of [-0.12, 0.12]) {
      const facing: Point = [0, 0, depth];
      route.quad([point(root, depth), point(rootOut, depth), point(elbowLow, depth), point(shoulder, depth)], RED, undefined, facing);
      route.quad([point(shoulder, depth), point(elbowLow, depth), point(tip, depth), point(elbowHigh, depth)], RED, undefined, facing);
    }
    outline.forEach((from, index) => {
      const to = outline[(index + 1) % outline.length];
      const facing: Point = [side * (to[1] - from[1]), -(to[0] - from[0]), 0];
      route.quad([point(from, -0.12), point(to, -0.12), point(to, 0.12), point(from, 0.12)], DEEP, undefined, facing);
    });
  }
}
