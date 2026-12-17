/**
 * The intended route through the level, written as bot scripts (see bot.ts).
 *
 * Coordinates come from the level data by box id wherever possible, so the scripts follow the
 * level when roofs are moved. The route heads toward -Z; the two sideways moves are the west
 * jump B1 -> B2 and the climb east from E2 onto E3.
 */
import type { BoxDef, LevelData, PlayerSnapshot, Vec3Tuple } from '../src/core/types';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { boxBounds, createLevelData, type BoxBounds } from '../src/world/LevelData';
import { Bot } from './bot';

export const data: LevelData = createLevelData();
export const world = new CollisionWorld(data.boxes);

export function box(id: string): BoxDef {
  const found = data.boxes.find((b) => b.id === id);
  if (!found) throw new Error(`no box with id ${id}`);
  return found;
}

export function bounds(id: string): BoxBounds {
  return boxBounds(box(id));
}

const roof = (key: string): BoxBounds => bounds(key.includes(':') ? key : `roof:${key}`);

/** Is the player standing on top of this box? */
export function standsOn(s: PlayerSnapshot, b: BoxBounds): boolean {
  const p = s.position;
  return (
    s.onGround &&
    Math.abs(p.y - b.maxY) < 0.05 &&
    p.x > b.minX - 0.36 &&
    p.x < b.maxX + 0.36 &&
    p.z > b.minZ - 0.36 &&
    p.z < b.maxZ + 0.36
  );
}

/* ------------------------------------------------------------------ */
/* Steering                                                             */
/* ------------------------------------------------------------------ */

/** A straight racing line: travel along `axis` in direction `dir`, at `line` on the other axis. */
export interface Line {
  axis: 'x' | 'z';
  dir: -1 | 1;
  line: number;
  /** Fixed lines (hugging a wall-run wall) ignore the sloppiness lateral offset. */
  fixed?: boolean;
}

export const north = (x: number, fixed = false): Line => ({ axis: 'z', dir: -1, line: x, fixed });

/**
 * How imprecisely the route is run. All zero / default = the clean reference run. The fairness
 * tests re-run the whole level with these changed to show it does not need a perfect player.
 */
export const sloppy = {
  /** Metres added to every plain-jump take-off point (negative = earlier). */
  takeoff: 0,
  /** Metres every free racing line is shifted sideways. */
  lateral: 0,
  /** Metres before a duct at which slide is pressed. */
  slideBefore: 3,
};

export function resetSloppy(): void {
  sloppy.takeoff = 0;
  sloppy.lateral = 0;
  sloppy.slideBefore = 3;
}

/** Signed distance travelled past `coord` along the line (negative = still short of it). */
export function past(s: PlayerSnapshot, l: Line, coord: number): number {
  return l.dir * ((l.axis === 'z' ? s.position.z : s.position.x) - coord);
}

/** Runs along the line (aiming at a point 5 m ahead on it) until the condition holds. */
export function follow(
  bot: Bot,
  l: Line,
  until: (s: PlayerSnapshot) => boolean,
  o: { sprint?: boolean; timeout?: number; label?: string; lookahead?: number } = {},
): void {
  const end = bot.time + (o.timeout ?? 8);
  const ahead = o.lookahead ?? 5;
  bot.input.moveZ = 1;
  bot.input.moveX = 0;
  bot.input.sprint = o.sprint ?? true;
  for (;;) {
    const p = bot.s.position;
    const line = l.line + (l.fixed ? 0 : sloppy.lateral);
    if (l.axis === 'z') bot.lookToward(line, p.z + l.dir * ahead);
    else bot.lookToward(p.x + l.dir * ahead, line);
    bot.step();
    if (until(bot.s)) return;
    if (bot.time > end) bot.fail(`timeout: ${o.label ?? 'follow'}`);
  }
}

/* ------------------------------------------------------------------ */
/* Jumps                                                                */
/* ------------------------------------------------------------------ */

export interface JumpSpec {
  id: string;
  from: BoxBounds;
  to: BoxBounds;
  l: Line;
  /** Coordinate of the take-off edge along the line's axis. */
  lip: number;
}

/** The bot's nominal take-off point: this far before the edge (player centre). */
export const TAKEOFF_BEFORE_LIP = 0.5;

function jumpSpec(fromKey: string, toKey: string, l: Line): JumpSpec {
  const from = roof(fromKey);
  const to = roof(toKey);
  const lip = l.axis === 'z' ? (l.dir < 0 ? from.minZ : from.maxZ) : l.dir < 0 ? from.minX : from.maxX;
  return { id: `${fromKey} -> ${toKey}`, from, to, l, lip };
}

/** Every plain jump on the route, in order. */
export const JUMPS: JumpSpec[] = [
  jumpSpec('A', 'A2', north(0)),
  jumpSpec('A2', 'B1', north(0)),
  jumpSpec('B1', 'B2', { axis: 'x', dir: -1, line: -78 }),
  jumpSpec('B3', 'B4', north(-15.5)),
  jumpSpec('B4', 'B5', north(-15.5)),
  jumpSpec('B5', 'B6', north(-18.5)),
  jumpSpec('B6', 'B7', north(-18.5)),
  jumpSpec('B7', 'C', north(-16)),
  jumpSpec('D', 'E1', north(-20.5)),
  jumpSpec('E3', 'F1', north(-1)),
  jumpSpec('F1', 'F2', north(1.5)),
  jumpSpec('F2', 'F3', north(1.5)),
  jumpSpec('F3', 'F4', north(-4)),
  jumpSpec('F4', 'F5', north(-4)),
  jumpSpec('F5', 'G', north(-1)),
];

const J = (id: string): JumpSpec => {
  const spec = JUMPS.find((j) => j.id === id);
  if (!spec) throw new Error(`no jump ${id}`);
  return spec;
};

/** Run up to the edge, jump, and keep going until standing on the far roof. */
export function doJump(bot: Bot, j: JumpSpec, o: { sprint?: boolean; takeoff?: number } = {}): void {
  const takeoff = o.takeoff ?? -TAKEOFF_BEFORE_LIP + sloppy.takeoff;
  follow(bot, j.l, (s) => past(s, j.l, j.lip) > takeoff, { sprint: o.sprint, label: `run-up ${j.id}` });
  bot.jump();
  follow(bot, j.l, (s) => standsOn(s, j.to), { sprint: o.sprint, timeout: 3, label: `landing ${j.id}` });
}

/* ------------------------------------------------------------------ */
/* Slides                                                               */
/* ------------------------------------------------------------------ */

/** Press slide `before` metres ahead of the first duct and hold it until past the last one. */
export function slideUnder(
  bot: Bot,
  l: Line,
  firstDuct: BoxBounds,
  lastDuct: BoxBounds,
  before = sloppy.slideBefore,
): void {
  follow(bot, l, (s) => s.position.z < firstDuct.maxZ + before, { label: 'slide approach' });
  bot.slide(20);
  follow(bot, l, (s) => s.position.z < lastDuct.minZ - 0.6, { label: 'under the duct', timeout: 6 });
  bot.releaseSlide();
}

/* ------------------------------------------------------------------ */
/* Wall runs                                                            */
/* ------------------------------------------------------------------ */

export interface WallRunSpec {
  id: string;
  from: BoxBounds;
  to: BoxBounds;
  wall: BoxBounds;
  /** +1 = wall on the right (east) of the northbound runner, -1 = on the left (west). */
  side: -1 | 1;
  /** Racing line hugging the wall. */
  l: Line;
  lip: number;
}

function wallRunSpec(fromKey: string, toKey: string, wallKey: string, side: -1 | 1): WallRunSpec {
  const from = roof(fromKey);
  const to = roof(toKey);
  const wall = roof(wallKey);
  // Player centre when touching the wall face is 0.35 m off it; aim a touch into the wall.
  const face = side > 0 ? wall.minX : wall.maxX;
  return { id: `${fromKey} -> ${toKey}`, from, to, wall, side, l: north(face - side * 0.3, true), lip: from.minZ };
}

export const WALL_RUNS: WallRunSpec[] = [wallRunSpec('C', 'D', 'W4', 1), wallRunSpec('E1', 'E2', 'W5', -1)];

/** Nominal: jump this far before the edge, beside the wall. */
export const WALLRUN_JUMP_BEFORE_LIP = 1.2;

/**
 * Jump beside the wall with forward held, ride it across the gap and (optionally) leap off
 * `leapBefore` metres before the far roof. Ends standing on the far roof.
 */
export function doWallRun(
  bot: Bot,
  w: WallRunSpec,
  o: { jumpOffset?: number; leapBefore?: number | null; slideOnLanding?: boolean } = {},
): void {
  const takeoff = -WALLRUN_JUMP_BEFORE_LIP + (o.jumpOffset ?? 0);
  follow(bot, w.l, (s) => past(s, w.l, w.lip) > takeoff, { label: `wall-run approach ${w.id}` });
  const runsBefore = bot.counts.wallRunStart;
  bot.jump();
  const leapBefore = o.leapBefore === undefined ? 0.5 : o.leapBefore;
  let leapt = false;
  follow(
    bot,
    w.l,
    (s) => {
      if (leapBefore !== null && !leapt && s.state === 'wallrun' && s.position.z < w.to.maxZ + leapBefore) {
        bot.jump();
        if (o.slideOnLanding) bot.slide(20);
        leapt = true;
      }
      return standsOn(s, w.to) || s.state === 'slide';
    },
    { timeout: 5, label: `wall run ${w.id}` },
  );
  if (bot.counts.wallRunStart === runsBefore) bot.fail(`crossed ${w.id} without a wall run`);
}

/* ------------------------------------------------------------------ */
/* Sections                                                             */
/* ------------------------------------------------------------------ */

export interface Section {
  name: string;
  /** Checkpoint id this section ends at, or 'finish'. */
  goal: string;
  run: (bot: Bot) => void;
}

const reached = (bot: Bot, goal: string) => (): boolean => (goal === 'finish' ? bot.finished : bot.hasReached(goal));

function section1(bot: Bot): void {
  const line = north(0);
  const wall = bounds('vault:A');
  // E about 0.75 m (plus body radius) before the low wall.
  follow(bot, line, (s) => s.position.z < wall.maxZ + 1.1, { label: 'to the vault wall' });
  bot.interact();
  const duct = bounds('duct:A');
  slideUnder(bot, line, duct, duct);
  doJump(bot, J('A -> A2'));
  follow(bot, line, reached(bot, 'cp1'), { label: 'cp1' });
}

function section2(bot: Bot): void {
  doJump(bot, J('A2 -> B1'));
  // Turn left across B1 and jump west onto B2.
  const west = J('B1 -> B2');
  bot.drive({ to: [-1, west.l.line], until: (s) => s.position.z < west.l.line + 1.5, label: 'turn on B1' });
  doJump(bot, west);
  // Line up with the plank and cross it.
  const plank = bounds('bridge:B2-B3');
  const plankX = (plank.minX + plank.maxX) / 2;
  bot.drive({
    to: [plankX, plank.maxZ + 3.5],
    until: (s) => s.position.x < plankX + 1.2,
    label: 'to the plank',
  });
  follow(bot, north(plankX, true), (st) => st.position.z < plank.minZ - 1, { label: 'across the plank' });
  doJump(bot, J('B3 -> B4'));
  doJump(bot, J('B4 -> B5'));
  doJump(bot, J('B5 -> B6'));
  doJump(bot, J('B6 -> B7'));
  follow(bot, north(-16), reached(bot, 'cp2'), { label: 'cp2' });
}

export const C_DUCT_IDS = ['duct:C1', 'duct:C2', 'duct:C3', 'duct:C4', 'duct:C5', 'duct:C6'];

function section3(bot: Bot): void {
  const j = J('B7 -> C');
  doJump(bot, j);
  const d = C_DUCT_IDS.map(bounds);
  slideUnder(bot, j.l, d[0], d[1]);
  slideUnder(bot, j.l, d[2], d[3]);
  slideUnder(bot, j.l, d[4], d[5]);
  bot.drive({ to: [-13, j.to.minZ + 9], until: reached(bot, 'cp3'), label: 'cp3' });
}

function section4(bot: Bot): void {
  doWallRun(bot, WALL_RUNS[0]);
  bot.drive({ to: [-17, WALL_RUNS[0].to.minZ + 3], until: reached(bot, 'cp4'), label: 'cp4' });
}

function section5(bot: Bot): void {
  const j = J('D -> E1');
  doJump(bot, j);
  const wall = bounds('vault:E1');
  follow(bot, j.l, (s) => s.position.z < wall.maxZ + 1.1, { label: 'to the E1 vault wall' });
  bot.interact();
  // Wall run on the left, leap off early enough to land with room before the duct, slide on landing.
  const w = WALL_RUNS[1];
  doWallRun(bot, w, { leapBefore: 4, slideOnLanding: true });
  const duct = bounds('duct:E2');
  const slideLine = north(-19);
  follow(bot, slideLine, (s) => s.position.z < duct.minZ - 0.6, { label: 'under the E2 duct', timeout: 6 });
  bot.releaseSlide();
  // Climb east onto E3: run at the ledge, jump, keep pushing - the mantle is automatic.
  const e3 = roof('E3');
  const climbZ = duct.minZ - 6;
  bot.drive({ to: [e3.minX + 2, climbZ], until: (s) => s.position.x > e3.minX - 0.8, label: 'to the ledge', timeout: 5 });
  bot.jump();
  bot.drive({ to: [e3.minX + 6, climbZ], until: (s) => standsOn(s, e3), label: 'climb onto E3', timeout: 3 });
  follow(bot, north(-1), reached(bot, 'cp5'), { label: 'cp5' });
}

function vaultE3(bot: Bot): void {
  const wall = bounds('vault:E3');
  follow(bot, north(-1), (s) => s.position.z < wall.maxZ + 1.1, { label: 'to the E3 vault wall' });
  bot.interact();
}

function section6(bot: Bot): void {
  vaultE3(bot);
  for (const id of ['E3 -> F1', 'F1 -> F2', 'F2 -> F3', 'F3 -> F4', 'F4 -> F5', 'F5 -> G']) doJump(bot, J(id));
  follow(bot, north(-1), reached(bot, 'finish'), { label: 'finish' });
}

export const SECTIONS: Section[] = [
  { name: '1 tutorial', goal: 'cp1', run: section1 },
  { name: '2 rooftop jumps', goal: 'cp2', run: section2 },
  { name: '3 slide challenge', goal: 'cp3', run: section3 },
  { name: '4 wall run', goal: 'cp4', run: section4 },
  { name: '5 combination', goal: 'cp5', run: section5 },
  { name: '6 final sprint', goal: 'finish', run: section6 },
];

/** Where a section starts when played in isolation: the spawn, or the previous checkpoint. */
export function sectionStart(index: number): { position: Vec3Tuple; yaw: number } {
  if (index === 0) return data.spawn;
  const cp = data.checkpoints[index - 1];
  return { position: cp.position, yaw: cp.yaw };
}
