import { PlayerController } from '../src/player/PlayerController';
import type { Section } from '../src/world/Section';
import { check, level, STEP, test } from './harness';
import { describeBody } from './measure';
import { simulate } from './play';

/**
 * The three gaps that take a wall run, crossed the way people do it the first
 * time: along the painted lane, by the hint on screen, not quite straight and
 * not quite on time. The scripted runner knows where the walls are and steers
 * for them, so it would not notice a lane that leads past one.
 */
interface WallGap {
  checkpoint: number;
  /** Which side the first wall is on (1 is right), and where its face and the edge of the roof are. */
  side: -1 | 1;
  face: number;
  edge: number;
  /** Where the next roof begins, and how high it is. */
  landing: number;
  roof: number;
  /** A duct to slide under on the way. */
  duck?: readonly [number, number];
  /** The wall ends too soon to be carried all the way across. */
  mustKick: boolean;
}

const { walls } = level.sections;
const GAPS: readonly WallGap[] = [
  { checkpoint: 3, side: 1, face: 3.2, edge: 14, landing: 30.6, roof: -6.2, mustKick: false },
  { checkpoint: 4, side: -1, face: -4.9, edge: 47, landing: 62.6, roof: -6.8, mustKick: false },
  { checkpoint: 5, side: 1, face: 2.9, edge: 113, landing: 132.6, roof: -9, duck: [96.5, 102.8], mustKick: true },
];
/** Where the painted lane beside a wall begins, counted back from the edge. */
const LANE = 4;
/** How far to run on after the landing. */
const RUN_OUT = 7;
const DEGREE = Math.PI / 180;

interface Attempt {
  /** Metres from the wall when stepping on to the lane. */
  gap: number;
  /** Degrees by which the runner looks towards the wall from there on. */
  lean: number;
  /** Go on looking there after the wall has been caught, until this many seconds after the landing. */
  hold?: number;
  /** Once on the wall, hold the key for going sideways towards it as well, and then towards the one after the kick. */
  strafe?: boolean;
  /** Metres before the edge at which Space goes down. */
  early: number;
  /** Seconds between the hint to kick off showing up and Space, and degrees by which the view turns from the wall. */
  kick?: { after: number; away: number };
}

function local(section: Section, x: number, z: number): { r: number; f: number } {
  const origin = section.at(0, 0);
  const right = section.at(1, 0);
  const ahead = section.at(0, 1);
  return {
    r: (x - origin.x) * (right.x - origin.x) + (z - origin.z) * (right.z - origin.z),
    f: (x - origin.x) * (ahead.x - origin.x) + (z - origin.z) * (ahead.z - origin.z),
  };
}

function kickHint(x: number, y: number, z: number): boolean {
  const hint = level.hints.find(({ zone }) => zone.contains(x, y, z));
  return hint !== undefined && hint.keys.join() === 'SPACE' && /^jump (off|to)/.test(hint.text);
}

interface Crossing {
  touched: boolean;
  /** Whether Space really threw the runner off the wall. */
  kicked: boolean;
  landed: boolean;
  /** Lowest speed over the first metres of the next roof, once running straight on. */
  slowest: number;
  end: string;
}

/** Runs from the checkpoint with W and Shift held and nothing else but these key presses. */
function cross(wall: WallGap, attempt: Attempt): Crossing {
  const start = level.checkpoints[wall.checkpoint]!;
  const player = new PlayerController(level.collision, level.ziplines);
  player.spawn(start.x, start.y, start.z);
  const { body } = player;
  const { side } = wall;
  let jumped = false;
  let slid = false;
  let touched = false;
  let hintAt = Infinity;
  let pressed = false;
  let kicked = false;
  let landedAt = Infinity;
  let straight = false;
  let slowest = Infinity;
  simulate(player, 12, (intent, step) => {
    const { r, f } = local(walls, body.x, body.z);
    let heading = side * attempt.lean * DEGREE;
    straight = step * STEP >= landedAt + (attempt.hold ?? 0);
    if (f < wall.edge - LANE) heading = Math.atan2(wall.face - side * attempt.gap - r, wall.edge - LANE - f);
    else if (straight) heading = 0;
    else if (pressed) heading = -side * (attempt.kick?.away ?? 0) * DEGREE;
    else if (touched && attempt.hold === undefined) heading = 0;
    if (attempt.strafe && touched && !straight) intent.strafe = pressed ? -side : side;
    intent.yaw = walls.yaw - heading;
    intent.forward = 1;
    intent.sprint = true;
    if (wall.duck) {
      intent.slideHeld = f > wall.duck[0] && f < wall.duck[1];
      intent.slidePressed = intent.slideHeld && !slid;
      slid ||= intent.slideHeld;
    }
    if (!jumped && f > wall.edge - attempt.early) {
      jumped = true;
      intent.jumpPressed = true;
    }
    if (touched && kickHint(body.x, body.y, body.z)) hintAt = Math.min(hintAt, step * STEP);
    if (attempt.kick && !pressed && step * STEP >= hintAt + attempt.kick.after) {
      pressed = true;
      intent.jumpPressed = true;
    }
    intent.jumpHeld = true;
  }, (step) => {
    touched ||= player.events.some(({ type }) => type === 'wallRunStart');
    kicked ||= player.events.some((event) => event.type === 'jump' && event.kind === 'wall');
    const { f } = local(walls, body.x, body.z);
    const onRoof = f > wall.landing && body.mode === 'ground' && body.y < wall.roof + 0.3;
    if (onRoof) landedAt = Math.min(landedAt, step * STEP);
    if (straight) slowest = Math.min(slowest, body.speed);
    return (onRoof && straight && f > wall.landing + RUN_OUT) || body.y < start.fallY;
  });
  return { landed: landedAt < Infinity && body.y > start.fallY, touched, kicked, slowest, end: describeBody(body) };
}

for (const wall of GAPS) {
  const { name } = level.checkpoints[wall.checkpoint]!;

  test(`the lane from "${name}" leads on to the wall`, () => {
    let tried = 0;
    for (const early of [2, 1, 0.5, 0.1]) {
      // Straight along the wall, drifting off it a little, and leaning on it.
      for (const [lean, gaps] of [[-3, [0.4, 0.6]], [0, [0.4, 0.6, 0.8, 1]], [4, [0.4, 0.8, 1.2]], [12, [0.4, 1, 1.8]], [30, [0.4, 1, 1.8]]] as const) {
        for (const gap of gaps) {
          tried++;
          const label = `${gap} m from the wall, looking ${lean} degrees towards it, jumping ${early} m before the edge`;
          const run = cross(wall, { gap, lean, early, kick: wall.mustKick ? { after: 0.25, away: 0 } : undefined });
          check(run.touched, `${label}: missed the wall`);
          check(run.landed, `${label}: did not get across, ${run.end}`);
        }
      }
    }
    return `${tried} ways`;
  });
}

test('holding on to a wall right up to the next roof, or some way along it, neither drops nor stops anyone', () => {
  let slowest = Infinity;
  for (const wall of GAPS) {
    for (const strafe of [false, true]) {
      for (const lean of [0, 3, 8, 15, 30, 40]) {
        for (const early of [2, 1.5, 1, 0.6, 0.3]) {
          const kick = wall.mustKick ? { after: 0.25, away: lean } : undefined;
          for (const hold of [0, 0.25, 0.6]) {
            const run = cross(wall, { gap: 0.8, lean, early, hold, strafe, kick });
            const label = `"${level.checkpoints[wall.checkpoint]!.name}", looking ${lean} degrees into the wall${strafe ? ' with the side key held' : ''} until ${hold} s after the landing`;
            check(run.landed, `${label}: did not get across, ${run.end}`);
            // Whoever goes on pushing into the wall beside the roof has only themselves to thank for the pace.
            if (hold) continue;
            check(run.slowest > 5, `${label}: slowed to ${run.slowest.toFixed(1)} m/s after it`);
            slowest = Math.min(slowest, run.slowest);
          }
        }
      }
    }
  }
  return `never slower than ${slowest.toFixed(1)} m/s`;
});

test('kicking off a wall when the hint says so gets across, even with the view still turned towards it', () => {
  let tried = 0;
  for (const wall of GAPS) {
    for (const after of [0.05, 0.2, 0.35, 0.5, 0.65]) {
      for (const away of [-10, -6, -3, 0, 15, 30]) {
        for (const early of [1.5, 0.2]) {
          tried++;
          const run = cross(wall, { gap: 0.8, lean: 3, early, kick: { after, away } });
          const label = `"${level.checkpoints[wall.checkpoint]!.name}", ${after} s after the hint, looking ${away} degrees away`;
          check(run.kicked, `${label}: no kick`);
          check(run.landed, `${label}: did not get across, ${run.end}`);
          check(run.slowest > 4, `${label}: slowed to ${run.slowest.toFixed(1)} m/s after the landing`);
        }
      }
    }
  }
  return `${tried} kicks`;
});

test('the double wall cannot be crossed without kicking off the first one', () => {
  const run = cross(GAPS[2]!, { gap: 0.8, lean: 3, early: 0.5 });
  check(run.touched && !run.landed, `got across all the same, ${run.end}`);
});
