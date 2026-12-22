import { Pattern, type Finish } from '../Kit';
import { COLOR, FINISH } from '../palette';
import type { Mason } from './Mason';
import { around, depthOf, inset, middleX, middleZ, overlaps, plot, widthOf, type Plot } from './plot';
import type { Random } from './random';

/**
 * What collects on top of buildings. The course has its own, finer versions of
 * some of these in `props.ts`; here a cooling unit is a dozen triangles, because
 * there are thousands of them and nobody gets closer than a street's width.
 */

/** A flat roof, inside its parapet. */
export interface Roof {
  area: Plot;
  y: number;
  /** Nothing on it may rise above this height. */
  ceiling: number;
}

const WHITE: Finish = { color: COLOR.white };
const CHALK: Finish = { color: COLOR.chalk };
const PIPE_COLORS = [COLOR.mist, COLOR.chalk, COLOR.steel, COLOR.orange, COLOR.blue] as const;

/** Remembers what already stands on a roof, so that nothing ends up inside anything else. */
class Floor {
  private readonly taken: Plot[];

  constructor(private readonly area: Plot, private readonly random: Random, taken: readonly Plot[]) {
    this.taken = [...taken];
  }

  /** Finds room for something of this size with some space to walk around it. Null if the roof is too full. */
  place(w: number, d: number, margin = 1.1): Plot | null {
    const { area, random } = this;
    const freeX = widthOf(area) - w;
    const freeZ = depthOf(area) - d;
    if (freeX < 0 || freeZ < 0) return null;
    for (let tries = 0; tries < 14; tries++) {
      const x0 = area.x0 + freeX * random.next();
      const z0 = area.z0 + freeZ * random.next();
      const spot = plot(x0, x0 + w, z0, z0 + d);
      if (this.taken.some((other) => overlaps(spot, other, margin))) continue;
      this.taken.push(spot);
      return spot;
    }
    return null;
  }

  /** The same, for something that may lie either way round. */
  placeEitherWay(long: number, short: number, margin?: number): Plot | null {
    const across = this.random.chance(0.5);
    return this.place(across ? long : short, across ? short : long, margin)
      ?? this.place(across ? short : long, across ? long : short, margin);
  }
}

/**
 * Fits out a roof: plant rooms and cooling first, then smaller things in the space
 * that is left. `taken` marks ground that something else already stands on.
 */
export function furnish(mason: Mason, roof: Roof, random: Random, taken: readonly Plot[] = []): void {
  const { area, y } = roof;
  const room = roof.ceiling - y;
  const size = widthOf(area) * depthOf(area);
  const floor = new Floor(inset(area, 0.9), random, taken);
  /** How many of something a roof this size gets, on average one for every `per` square metres. */
  const count = (per: number, most: number): number => Math.min(most, Math.floor((size / per) * random.range(0.6, 1.4) + 0.5));

  for (let i = count(480, 2); i > 0 && room > 2.8; i--) {
    const spot = floor.placeEitherWay(random.range(5, 9.5), random.range(3.6, 6));
    if (spot) plantRoom(mason, spot, y, Math.min(room - 0.1, random.range(2.7, 3.9)), roof.ceiling, random);
  }
  // Only what sticks out above the parapet can be seen from below.
  const seenFromAbove = y < mason.viewers.top;
  if (room > 1.9) {
    for (let i = count(260, 4); i > 0; i--) coolerBank(mason, floor, y, random);
    for (let i = count(900, 1); i > 0 && room > 4.4; i--) tank(mason, floor, y, random);
  }
  if (room > 3) for (let i = count(700, 2); i > 0; i--) aerials(mason, floor, y, room, random);
  if (room > 2.2) for (let i = count(600, 2); i > 0; i--) dish(mason, floor, y, random);
  if (!seenFromAbove) return;

  if (room > 1.4) for (let i = count(500, 2); i > 0; i--) ductRun(mason, floor, y, random);
  for (let i = count(420, 2); i > 0; i--) skylights(mason, floor, y, random);
  for (let i = count(400, 2); i > 0; i--) pipes(mason, floor, y, random);
  for (let i = count(170, 7); i > 0; i--) {
    const spot = floor.place(0.7, 0.7, 0.8);
    if (spot) vent(mason, middleX(spot), middleZ(spot), y, random.range(0.5, 1));
  }
  for (let i = count(700, 1); i > 0; i--) {
    const spot = floor.place(1.1, 1.1);
    if (spot) mason.block(spot, y, y + 0.32, FINISH.metal, CHALK);
  }
}

/** The little that shows of a roof further away: a plant room or two and a few boxes. */
export function furnishPlainly(mason: Mason, roof: Roof, random: Random): void {
  const { area, y } = roof;
  const room = roof.ceiling - y;
  if (room < 1.6 || y > mason.viewers.top + 6) return;
  const floor = new Floor(inset(area, 1.4), random, []);
  const spot = room > 3 ? floor.placeEitherWay(random.range(7, 14), random.range(5, 8)) : null;
  if (spot) mason.block(spot, y, y + Math.min(room, random.range(2.8, 4.4)), random.pick([CHALK, WHITE, FINISH.louver, FINISH.ribbed]), CHALK);
  for (let i = random.whole(1, 3); i > 0; i--) {
    const box = floor.placeEitherWay(random.range(3, 7), random.range(1.8, 2.6));
    if (box) mason.block(box, y, y + random.range(1.2, 1.6), FINISH.louver, { color: COLOR.slate });
  }
}

// --- Plant rooms --------------------------------------------------------------------

/** A windowless box with a door, a louvred panel or two, and often more kit on top. */
function plantRoom(mason: Mason, p: Plot, y: number, height: number, ceiling: number, random: Random): void {
  const accent = random.weighted({ none: 0.8, orange: 0.13, blue: 0.07 });
  const wall: Finish = accent === 'none' ? random.pick([FINISH.wall, FINISH.wall, FINISH.ribbed, CHALK]) : { color: COLOR[accent] };
  const top = y + height;
  mason.walls(p, y, top - 0.22, wall);
  mason.block(inset(p, -0.16), top - 0.22, top, WHITE, { ...FINISH.roof, seed: random.whole(1, 40) });

  const door = random.range(0.15, 0.6);
  const vents = (door + 0.3 + random.range(0, 0.15)) % 1;
  onEveryWall(mason, p, (from, to, face) => {
    const at = (t: number): number => from + (to - from) * t;
    face(at(door) - 0.5, at(door) + 0.5, y + 0.05, y + 2.1, FINISH.darkMetal);
    if (vents < 0.72) face(at(vents), Math.min(at(vents) + 2.4, to - 0.3), y + height * 0.36, y + height * 0.8, FINISH.louver);
  });

  const upper = inset(p, 0.35);
  if (ceiling - top > 1.6 && random.chance(0.6)) {
    const cooler = around(
      upper.x0 + random.range(0.3, 0.7) * widthOf(upper), upper.z0 + random.range(0.3, 0.7) * depthOf(upper), 1.9, 1.9,
    );
    coolingUnit(mason, cooler, top, 1.3);
  } else {
    vent(mason, middleX(upper), middleZ(upper), top, 0.6);
  }
  if (ceiling - top > 1.2 && random.chance(0.45)) railing(mason, upper, top);
}

/** Calls `draw` once per side with a function that puts a panel just proud of that wall. */
function onEveryWall(
  mason: Mason, p: Plot,
  draw: (from: number, to: number, face: (a: number, b: number, y0: number, y1: number, finish: Finish) => void) => void,
): void {
  const proud = 0.05;
  draw(p.x0, p.x1, (a, b, y0, y1, finish) => mason.south(p.z1 + proud, a, b, y0, y1, finish));
  draw(p.x0, p.x1, (a, b, y0, y1, finish) => mason.north(p.z0 - proud, a, b, y0, y1, finish));
  draw(p.z0, p.z1, (a, b, y0, y1, finish) => mason.west(p.x0 - proud, a, b, y0, y1, finish));
  draw(p.z0, p.z1, (a, b, y0, y1, finish) => mason.east(p.x1 + proud, a, b, y0, y1, finish));
}

// --- Cooling -------------------------------------------------------------------------

/** Louvred sides, and as many fans in the top as fit along it. */
function coolingUnit(mason: Mason, p: Plot, y: number, height: number): void {
  mason.walls(inset(p, 0.12), y, y + 0.22, FINISH.darkMetal);
  mason.walls(p, y + 0.22, y + height, FINISH.louver);
  const w = widthOf(p);
  const d = depthOf(p);
  const fans = Math.max(1, Math.round(Math.max(w, d) / Math.min(w, d)));
  for (let i = 0; i < fans; i++) {
    const [from, to] = [i / fans, (i + 1) / fans];
    const part = w > d
      ? { ...p, x0: p.x0 + w * from, x1: p.x0 + w * to }
      : { ...p, z0: p.z0 + d * from, z1: p.z0 + d * to };
    mason.deck(part, y + height, FINISH.fan);
  }
}

/** Units in rows, the way they are always installed. */
function coolerBank(mason: Mason, floor: Floor, y: number, random: Random): void {
  const big = random.chance(0.35);
  const unit = big ? random.range(2, 2.5) : random.range(1.1, 1.5);
  const depth = big ? unit : unit * 0.8;
  const gap = big ? 0.12 : 0.5;
  const along = random.whole(big ? 2 : 3, big ? 4 : 6);
  const rows = random.whole(1, big ? 1 : 2);
  const height = big ? random.range(1.5, 1.85) : random.range(1, 1.25);
  const spot = floor.placeEitherWay(along * (unit + gap) - gap, rows * (depth + 0.9) - 0.9);
  if (!spot) return;
  const lengthwise = widthOf(spot) > depthOf(spot);
  for (let i = 0; i < along; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (unit + gap);
      const b = j * (depth + 0.9);
      const [x, z] = lengthwise ? [spot.x0 + a, spot.z0 + b] : [spot.x0 + b, spot.z0 + a];
      coolingUnit(mason, plot(x, x + (lengthwise ? unit : depth), z, z + (lengthwise ? depth : unit)), y, height);
    }
  }
}

// --- Smaller things --------------------------------------------------------------------

/** Mushroom-shaped extractor. */
function vent({ kit }: Mason, x: number, z: number, y: number, height: number): void {
  kit.cylinder(x, z, 0.2, y, y + height, FINISH.metal, { sides: 6, cap: false });
  kit.cylinder(x, z, 0.38, y + height, y + height + 0.24, FINISH.metal, { sides: 8, topRadius: 0.06, cap: false });
}

/** Sheet-metal duct that comes up out of the roof, runs along it and goes back in. */
function ductRun(mason: Mason, floor: Floor, y: number, random: Random): void {
  const girth = random.range(0.7, 1.05);
  const spot = floor.placeEitherWay(random.range(5, 11), girth);
  if (!spot) return;
  const lengthwise = widthOf(spot) > depthOf(spot);
  const under = y + 0.45;
  const end = (t: number): Plot => (lengthwise
    ? { ...spot, x0: t === 0 ? spot.x0 : spot.x1 - girth, x1: t === 0 ? spot.x0 + girth : spot.x1 }
    : { ...spot, z0: t === 0 ? spot.z0 : spot.z1 - girth, z1: t === 0 ? spot.z0 + girth : spot.z1 });
  for (const t of [0, 1]) mason.walls(end(t), y, under, FINISH.metal);
  mason.block(spot, under, under + girth * 0.8, { color: COLOR.chalk, pattern: Pattern.panel, a: 1.6, b: 3 }, CHALK);
}

/** Glazing: a flat grid on a kerb, or a row of small glass roofs. */
function skylights(mason: Mason, floor: Floor, y: number, random: Random): void {
  if (random.chance(0.5)) {
    const spot = floor.placeEitherWay(random.range(4, 8), random.range(2.5, 4));
    if (spot) mason.block(spot, y, y + 0.35, FINISH.metal, FINISH.skylight);
    return;
  }
  const ridges = random.whole(2, 4);
  const spot = floor.placeEitherWay(ridges * 2.6 - 0.8, random.range(4, 6.5));
  if (!spot) return;
  const lengthwise = widthOf(spot) > depthOf(spot);
  for (let i = 0; i < ridges; i++) {
    const at = i * 2.6;
    glassRidge(mason, lengthwise
      ? { ...spot, x0: spot.x0 + at, x1: spot.x0 + at + 1.8 }
      : { ...spot, z0: spot.z0 + at, z1: spot.z0 + at + 1.8 }, y);
  }
}

/** A narrow pitched roof of glass on a low kerb, its ridge along the longer side. */
function glassRidge(mason: Mason, p: Plot, y: number): void {
  const { kit } = mason;
  const foot = y + 0.28;
  const top = foot + 0.75;
  mason.walls(p, y, foot, FINISH.metal);
  const [w, d] = [widthOf(p), depthOf(p)];
  const slope = Math.hypot(Math.min(w, d) / 2, top - foot);
  if (w > d) {
    const z = middleZ(p);
    kit.face([[p.x0, top, z], [p.x0, foot, p.z1], [p.x1, foot, p.z1], [p.x1, top, z]], [w, slope], FINISH.skylight);
    kit.face([[p.x1, top, z], [p.x1, foot, p.z0], [p.x0, foot, p.z0], [p.x0, top, z]], [w, slope], FINISH.skylight);
    kit.face([[p.x0, top, z], [p.x0, foot, p.z0], [p.x0, foot, p.z1], [p.x0, top, z]], [d, slope], FINISH.metal);
    kit.face([[p.x1, top, z], [p.x1, foot, p.z1], [p.x1, foot, p.z0], [p.x1, top, z]], [d, slope], FINISH.metal);
  } else {
    const x = middleX(p);
    kit.face([[x, top, p.z1], [p.x1, foot, p.z1], [p.x1, foot, p.z0], [x, top, p.z0]], [d, slope], FINISH.skylight);
    kit.face([[x, top, p.z0], [p.x0, foot, p.z0], [p.x0, foot, p.z1], [x, top, p.z1]], [d, slope], FINISH.skylight);
    kit.face([[x, top, p.z1], [p.x0, foot, p.z1], [p.x1, foot, p.z1], [x, top, p.z1]], [w, slope], FINISH.metal);
    kit.face([[x, top, p.z0], [p.x1, foot, p.z0], [p.x0, foot, p.z0], [x, top, p.z0]], [w, slope], FINISH.metal);
  }
}

/** Two or three pipes side by side on low blocks, one of them now and then in colour. */
function pipes({ kit }: Mason, floor: Floor, y: number, random: Random): void {
  const number = random.whole(2, 3);
  const pitch = 0.42;
  const spot = floor.placeEitherWay(random.range(6, 14), number * pitch, 0.5);
  if (!spot) return;
  const lengthwise = widthOf(spot) > depthOf(spot);
  for (let i = 0; i < number; i++) {
    const radius = random.range(0.09, 0.15);
    const at = (i + 0.5) * pitch;
    const height = y + 0.14 + radius;
    const finish: Finish = { color: random.pick(PIPE_COLORS) };
    if (lengthwise) kit.beam([spot.x0, height, spot.z0 + at], [spot.x1, height, spot.z0 + at], radius, finish, 6);
    else kit.beam([spot.x0 + at, height, spot.z0], [spot.x0 + at, height, spot.z1], radius, finish, 6);
  }
}

/** Water tank on legs. */
function tank({ kit }: Mason, floor: Floor, y: number, random: Random): void {
  const radius = random.range(1.2, 1.7);
  const spot = floor.place(radius * 2, radius * 2);
  if (!spot) return;
  const [x, z] = [middleX(spot), middleZ(spot)];
  const stand = 1.3;
  const height = random.range(1.9, 2.5);
  const leg = radius * 0.66;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    kit.beam([x + sx * leg, y, z + sz * leg], [x + sx * leg, y + stand, z + sz * leg], 0.08, FINISH.darkMetal, 4);
  }
  kit.cylinder(x, z, radius, y + stand, y + stand + height, FINISH.ribbed, { sides: 14, cap: false });
  kit.cylinder(x, z, radius * 1.05, y + stand + height, y + stand + height + 0.45, FINISH.metal, { sides: 14, topRadius: 0.1, cap: false });
}

/** Whip aerials of uneven height, standing in a line. */
function aerials({ kit }: Mason, floor: Floor, y: number, room: number, random: Random): void {
  const number = random.whole(1, 4);
  const spot = floor.placeEitherWay(number * 0.8, 0.4);
  if (!spot) return;
  const lengthwise = widthOf(spot) > depthOf(spot);
  for (let i = 0; i < number; i++) {
    const height = Math.min(room - 0.2, random.range(3, 7));
    const at = (i + 0.5) * 0.8;
    const [x, z] = lengthwise ? [spot.x0 + at, spot.z0 + 0.2] : [spot.x0 + 0.2, spot.z0 + at];
    kit.beam([x, y, z], [x, y + height, z], 0.045, FINISH.darkMetal, 4);
    kit.beam([x - 0.35, y + height * 0.75, z], [x + 0.35, y + height * 0.75, z], 0.03, FINISH.darkMetal, 3);
  }
}

/** Satellite dish on a pole, all of them looking at the same patch of southern sky. */
function dish({ kit }: Mason, floor: Floor, y: number, random: Random): void {
  const radius = random.range(0.6, 1.1);
  const spot = floor.place(radius * 2, radius * 2);
  if (!spot) return;
  const [x, z] = [middleX(spot), middleZ(spot)];
  const height = y + radius + 0.5;
  kit.beam([x, y, z], [x, height, z], 0.07, FINISH.darkMetal, 4);
  const aim = [0.32, 0.6, 0.73] as const;
  const depth = radius * 0.4;
  kit.taper(
    [x, height, z], [x + aim[0] * depth, height + aim[1] * depth, z + aim[2] * depth], radius * 0.2, radius, CHALK, 12, WHITE,
  );
}

/** Posts and two rails around a deck. */
export function railing({ kit }: Mason, p: Plot, y: number, finish: Finish = WHITE): void {
  const height = 1.05;
  const corners = [[p.x0, p.z0], [p.x1, p.z0], [p.x1, p.z1], [p.x0, p.z1]] as const;
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4]!;
    const posts = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.2));
    for (let k = 0; k < posts; k++) {
      const [x, z] = [ax + ((bx - ax) * k) / posts, az + ((bz - az) * k) / posts];
      kit.beam([x, y, z], [x, y + height, z], 0.035, finish, 3);
    }
    for (const h of [height, height * 0.5]) kit.beam([ax, y + h, az], [bx, y + h, bz], 0.035, finish, 3);
  });
}
