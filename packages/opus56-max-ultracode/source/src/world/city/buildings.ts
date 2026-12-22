import { Pattern, type Finish } from '../Kit';
import { COLOR, FINISH } from '../palette';
import { STREET_Y, type Section } from '../Section';
import { raiseCrane, raiseFrame, type CraneSpec } from './construction';
import { chooseLook, type FacadeKind, type Look } from './facades';
import { dress } from './highlights';
import type { Lot } from './lots';
import type { Mason } from './Mason';
import { around, depthOf, inset, middleX, middleZ, widthOf, type Plot } from './plot';
import { Random } from './random';
import { furnish, furnishPlainly, railing, type Roof } from './rooftops';
import { raiseTower } from './towers';

/** How far the band round the roofline stands proud of the wall below, which gives it a shadow. */
const OVERHANG = 0.14;
const FASCIA = 0.9;
const PARAPET = 0.95;
const PARAPET_WIDTH = 0.42;
/** Height of a floor set back from the walls below it. */
const PENTHOUSE = 4;

const KINDS: Partial<Record<FacadeKind, number>> = { ribbon: 0.3, bands: 0.16, punched: 0.28, glass: 0.1, grid: 0.08, dark: 0.08 };

const TOWER_KINDS: Partial<Record<FacadeKind, number>> = { glass: 0.5, bands: 0.2, ribbon: 0.14, grid: 0.08, dark: 0.08 };

/** What a building near the course looks like as a whole. */
type Massing = 'plain' | 'stepped' | 'penthouse';

/** A building some way off: walls, a band round the roofline, and a few boxes on the roof. */
export function raisePlain(mason: Mason, lot: Lot): void {
  const random = Random.at(middleX(lot), middleZ(lot), 3);
  const storey = lot.tier === 'low' ? 1.35 : 1;
  const look = chooseLook(random.weighted(KINDS), random, storey);
  const roof = shell(mason, lot, lot.roof, lot.ceiling, look);
  if (lot.tower === undefined) {
    furnishPlainly(mason, roof, random);
    return;
  }
  const side = (length: number): number => Math.min(length * 0.72, random.range(25, 36));
  const site = around(middleX(lot), middleZ(lot), side(widthOf(lot)), side(depthOf(lot)));
  raiseTower(mason, site, lot.tower, random, { facades: TOWER_KINDS, storey, from: lot.roof });
}

/** A building beside the course, seen from close by and mostly from above. `stage` takes its adverts and flags. */
export function raiseDetailed(mason: Mason, stage: Section, lot: Lot): void {
  const random = Random.at(middleX(lot), middleZ(lot), 3);
  const look = chooseLook(random.weighted(KINDS), random);
  if (lot.highlight) {
    const { highlight } = lot;
    const roof = shell(mason, lot, lot.roof, lot.ceiling, look);
    if (highlight.crane) raiseBuildingSite(mason, lot, highlight.crane, roof.area);
    else furnish(mason, roof, random, dress(stage, highlight, lot, roof.area, lot.roof));
    return;
  }
  const longest = Math.max(widthOf(lot), depthOf(lot));
  const shortest = Math.min(widthOf(lot), depthOf(lot));
  const massing: Massing = random.weighted({
    plain: 0.3, stepped: longest > 24 ? 0.36 : 0, penthouse: shortest > 17 ? 0.34 : 0,
  });
  const dressing = random.weighted({ none: 0.84, storey: 0.05, awnings: 0.11 });

  if (massing === 'stepped') {
    const [high, low] = split(lot, random.range(0.36, 0.64), random.chance(0.5));
    raiseBlock(mason, high, lot.roof, lot.ceiling, look, random);
    raiseBlock(mason, low, lot.roof - random.range(4, 12), lot.ceiling, look, random);
  } else if (massing === 'penthouse') {
    const deck = lot.roof - PENTHOUSE;
    const roof = shell(mason, lot, deck, lot.ceiling, look);
    const upper = inset(lot, random.range(2.6, 4.6), random.range(2.6, 4.6));
    raisePenthouse(mason, upper, deck, lot, random);
    furnish(mason, { ...roof, ceiling: deck + 1.6 }, random, [upper]);
  } else {
    raiseBlock(mason, lot, lot.roof, lot.ceiling, look, random);
  }
  const eaves = (massing === 'penthouse' ? lot.roof - PENTHOUSE : lot.roof) - FASCIA;
  if (dressing === 'storey') paintStorey(mason, lot, eaves, random);
  if (dressing === 'awnings') hangAwnings(mason, lot, eaves, random);
}

/** Finished up to the roof, bare floors above that, and a crane in one corner. */
function raiseBuildingSite(mason: Mason, lot: Lot, crane: CraneSpec, roof: Plot): void {
  const deck = raiseFrame(mason, inset(roof, 1.2), lot.roof, 3);
  raiseCrane(mason.kit, roof.x0 + 5, roof.z1 - 5, deck, crane);
}

function raiseBlock(mason: Mason, p: Plot, top: number, ceiling: number, look: Look, random: Random): void {
  furnish(mason, shell(mason, p, top, ceiling, look), random);
}

/** The body of a building up to its parapet. Returns the roof inside it. */
export function shell(mason: Mason, p: Plot, roof: number, ceiling: number, look: Look, from = STREET_Y): Roof {
  mason.walls(p, from, roof - FASCIA + 0.1, look.facade);
  mason.rim(inset(p, -OVERHANG), roof - FASCIA, roof, roof + PARAPET, PARAPET_WIDTH, look.trim, look.upstand, look.trim);
  const area = inset(p, PARAPET_WIDTH - OVERHANG);
  mason.deck(area, roof, { ...FINISH.roof, seed: Math.round(p.x0 * 7) % 50 });
  return { area, y: roof, ceiling };
}

/** One recessed floor under a thin white roof that reaches out over its terrace. */
function raisePenthouse(mason: Mason, p: Plot, deck: number, lot: Lot, random: Random): void {
  const kind = random.weighted({ glass: 0.4, dark: 0.26, orange: 0.14, pale: 0.2 });
  const walls: Record<typeof kind, Finish> = {
    glass: { color: COLOR.glass, pattern: Pattern.curtain, a: 1.9, b: PENTHOUSE, seed: random.whole(1, 90) },
    dark: { color: 0x2c3a47, pattern: Pattern.ribbon, a: 2.2, b: PENTHOUSE, seed: random.whole(1, 90) },
    orange: { color: COLOR.orange, pattern: Pattern.punched, a: 2.4, b: PENTHOUSE, seed: random.whole(1, 90) },
    pale: { color: COLOR.white, pattern: Pattern.punched, a: 2.4, b: PENTHOUSE, seed: random.whole(1, 90) },
  };
  const slab = 0.35;
  const top = deck + PENTHOUSE;
  mason.walls(p, deck, top - slab, walls[kind]);
  const canopy = inset(p, -0.9);
  mason.block(canopy, top - slab, top, FINISH.plaster, { ...FINISH.roof, seed: random.whole(1, 40) });
  if (random.chance(0.4)) railing(mason, inset(canopy, 0.3), top);
  furnish(mason, { area: inset(canopy, 0.4), y: top, ceiling: lot.ceiling }, random);
}

/** Cuts a plot in two along its longer side. `flip` swaps which half comes first. */
function split(p: Plot, share: number, flip: boolean): [Plot, Plot] {
  const x = p.x0 + widthOf(p) * share;
  const z = p.z0 + depthOf(p) * share;
  const halves: [Plot, Plot] = widthOf(p) > depthOf(p)
    ? [{ ...p, x1: x }, { ...p, x0: x }]
    : [{ ...p, z1: z }, { ...p, z0: z }];
  return flip ? [halves[1], halves[0]] : halves;
}

// --- Colour -----------------------------------------------------------------------------

/** The top floor in orange, standing just proud of the wall. */
function paintStorey(mason: Mason, lot: Lot, eaves: number, random: Random): void {
  mason.walls(inset(lot, -0.09), eaves - 3.7, eaves, {
    color: COLOR.orange, pattern: Pattern.punched, a: random.range(2, 3), b: 3.7, seed: random.whole(1, 90),
  });
}

/** Sloping sun blinds over the windows of the top floors. */
function hangAwnings(mason: Mason, lot: Lot, eaves: number, random: Random): void {
  const finish: Finish = { color: random.chance(0.75) ? COLOR.orange : COLOR.blue };
  const reach = 1.3;
  const drop = 0.75;
  const { x0, x1, z0, z1 } = lot;
  const { kit, viewers } = mason;
  for (let floor = random.whole(1, 2); floor > 0; floor--) {
    const top = eaves - 0.2 - (floor - 1) * 3.7;
    const low = top - drop;
    const slope = Math.hypot(reach, drop);
    if (viewers.z1 > z1) kit.face([[x0, top, z1], [x0, low, z1 + reach], [x1, low, z1 + reach], [x1, top, z1]], [x1 - x0, slope], finish);
    if (viewers.z0 < z0) kit.face([[x1, top, z0], [x1, low, z0 - reach], [x0, low, z0 - reach], [x0, top, z0]], [x1 - x0, slope], finish);
    if (viewers.x0 < x0) kit.face([[x0, top, z0], [x0 - reach, low, z0], [x0 - reach, low, z1], [x0, top, z1]], [z1 - z0, slope], finish);
    if (viewers.x1 > x1) kit.face([[x1, top, z1], [x1 + reach, low, z1], [x1 + reach, low, z0], [x1, top, z0]], [z1 - z0, slope], finish);
  }
}
