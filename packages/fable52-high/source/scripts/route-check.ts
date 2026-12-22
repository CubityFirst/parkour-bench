/**
 * Headless course check: drives the real PlayerController through the real level
 * collision with a scripted runner and fails if the course cannot be completed.
 * No browser, no input devices: run with `npm run test:route`.
 */
import { FIXED_DT, MOVE } from '../src/player/MovementConfig';
import { PlayerController, type InputFrame } from '../src/player/PlayerController';
import { Checkpoints } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { buildLevelData, insideZone } from '../src/world/LevelData';
import { RouteBot } from './route-bot';

const level = buildLevelData();
const world = new CollisionWorld(level.colliders);
const player = new PlayerController(world);
const checkpoints = new Checkpoints(level.checkpoints);
const verbose = process.argv.includes('--verbose');

const spawn = checkpoints.active;
player.reset(spawn.x, spawn.y, spawn.z);
const bot = new RouteBot(player);

let time = 0;
let finished = false;
let topSpeed = 0;
let logged = 0;
const reached: string[] = [];
const seen = new Set<string>();
const problems: string[] = [];

while (time < 240 && !finished) {
  const b = player.body;
  const input = bot.next(time);
  player.step(input, FIXED_DT);
  time += FIXED_DT;
  topSpeed = Math.max(topSpeed, player.horizontalSpeed);

  if (verbose) {
    for (; logged < bot.log.length; logged++) console.log('  ' + bot.log[logged]);
  }
  for (const e of player.events) {
    seen.add(e.type);
    if (verbose && e.type !== 'footstep') {
      console.log(`    ${time.toFixed(2)} ${e.type} @ (${b.x.toFixed(1)}, ${(-b.z).toFixed(1)}, y=${b.y.toFixed(2)})`);
    }
  }
  player.events.length = 0;

  const cp = checkpoints.update(b.x, b.y + 0.9, b.z);
  if (cp) reached.push(`${cp.name}@${time.toFixed(1)}s`);
  if (insideZone(level.finish, b.x, b.y + 0.9, b.z)) finished = true;
  if (b.y < level.killY) {
    problems.push(`fell at t=${time.toFixed(2)} near (${b.x.toFixed(1)}, ${(-b.z).toFixed(1)}) heading to waypoint ${bot.index} (${bot.targetNote})`);
    break;
  }
  if (Number.isNaN(b.x + b.y + b.z)) {
    problems.push('NaN position');
    break;
  }
}

// ---- Mechanic spot checks on flat test geometry -------------------------------
const idle: InputFrame = {
  moveX: 0,
  moveZ: 1,
  sprint: true,
  jumpHeld: false,
  jumpPressed: false,
  slideHeld: false,
  slidePressed: false,
  vaultPressed: false,
  yaw: 0,
};

function flatJumpDistance(sprint: boolean): number {
  const w = new CollisionWorld([{ minX: -50, maxX: 50, minY: -1, maxY: 0, minZ: -400, maxZ: 10, wallRun: false, climb: true }]);
  const p = new PlayerController(w);
  p.reset(0, 0, 0);
  const inp: InputFrame = { ...idle, sprint };
  for (let i = 0; i < 360; i++) p.step(inp, FIXED_DT);
  const startZ = p.body.z;
  inp.jumpPressed = true;
  inp.jumpHeld = true;
  p.step(inp, FIXED_DT);
  inp.jumpPressed = false;
  let guard = 0;
  while (p.state === 'air' && guard++ < 2000) p.step(inp, FIXED_DT);
  return startZ - p.body.z;
}

/** Jump height for a held jump and a tapped jump (variable jump height). */
function jumpHeight(holdSteps: number): number {
  const w = new CollisionWorld([{ minX: -50, maxX: 50, minY: -1, maxY: 0, minZ: -50, maxZ: 50, wallRun: false, climb: true }]);
  const p = new PlayerController(w);
  p.reset(0, 0, 0);
  const inp: InputFrame = { ...idle, moveZ: 0, jumpPressed: true, jumpHeld: true };
  let peak = 0;
  for (let i = 0; i < 400; i++) {
    p.step(inp, FIXED_DT);
    inp.jumpPressed = false;
    inp.jumpHeld = i < holdSteps;
    peak = Math.max(peak, p.body.y);
  }
  return peak;
}

/** Fires the player at a thin wall far faster than it can ever move; it must not pass. */
function tunnelCheck(): boolean {
  const w = new CollisionWorld([
    { minX: -50, maxX: 50, minY: -1, maxY: 0, minZ: -200, maxZ: 10, wallRun: false, climb: false },
    { minX: -50, maxX: 50, minY: 0, maxY: 30, minZ: -20.05, maxZ: -20, wallRun: false, climb: false },
  ]);
  const p = new PlayerController(w);
  p.reset(0, 0, 0);
  p.body.y = 2;
  p.state = 'air';
  p.body.vz = -400;
  const inp: InputFrame = { ...idle, moveZ: 0 };
  for (let i = 0; i < 240; i++) p.step(inp, FIXED_DT);
  return p.body.z > -20;
}

/** A fall from terminal height must land on the floor, not pass through it. */
function floorCheck(): boolean {
  const w = new CollisionWorld([{ minX: -50, maxX: 50, minY: -0.05, maxY: 0, minZ: -50, maxZ: 50, wallRun: false, climb: true }]);
  const p = new PlayerController(w);
  p.reset(0, 300, 0);
  const inp: InputFrame = { ...idle, moveZ: 0 };
  for (let i = 0; i < 3000 && p.state !== 'ground'; i++) p.step(inp, FIXED_DT);
  return p.state === 'ground' && Math.abs(p.body.y) < 1e-6;
}

/** The same jump simulated at different step rates should land in nearly the same place. */
function stepRateSpread(): number {
  const results: number[] = [];
  for (const hz of [60, 120, 240]) {
    const w = new CollisionWorld([{ minX: -50, maxX: 50, minY: -1, maxY: 0, minZ: -400, maxZ: 10, wallRun: false, climb: true }]);
    const p = new PlayerController(w);
    p.reset(0, 0, 0);
    const dt = 1 / hz;
    const inp: InputFrame = { ...idle };
    for (let i = 0; i < hz * 3; i++) p.step(inp, dt);
    const startZ = p.body.z;
    inp.jumpPressed = true;
    inp.jumpHeld = true;
    p.step(inp, dt);
    inp.jumpPressed = false;
    let guard = 0;
    while (p.state === 'air' && guard++ < 4000) p.step(inp, dt);
    results.push(startZ - p.body.z);
  }
  return Math.max(...results) - Math.min(...results);
}

const sprintJump = flatJumpDistance(true);
const walkJump = flatJumpDistance(false);
const fullHeight = jumpHeight(400);
const tapHeight = jumpHeight(3);
const noTunnel = tunnelCheck();
const floorHolds = floorCheck();
const spread = stepRateSpread();

console.log(`Sprint jump (flat): ${sprintJump.toFixed(2)} m   walk jump: ${walkJump.toFixed(2)} m   sprint speed: ${MOVE.sprintSpeed} m/s`);
console.log(`Jump height held: ${fullHeight.toFixed(2)} m   tapped: ${tapHeight.toFixed(2)} m`);
console.log(`Thin wall at 400 m/s blocked: ${noTunnel}   floor after 300 m fall holds: ${floorHolds}`);
console.log(`Jump distance spread across 60/120/240 Hz steps: ${spread.toFixed(3)} m`);
console.log(`Checkpoints: ${reached.join(', ') || 'none'}`);
console.log(`Moves used: ${[...seen].filter((e) => e !== 'footstep').join(', ')}`);
console.log(`Top speed: ${topSpeed.toFixed(1)} m/s`);

for (const n of ['jump', 'land', 'slideStart', 'wallRunStart', 'wallJump', 'vault', 'climb']) {
  if (!seen.has(n)) problems.push(`route never used: ${n}`);
}
if (reached.length !== level.checkpoints.length - 1) problems.push(`reached ${reached.length}/${level.checkpoints.length - 1} checkpoints`);
if (!finished) problems.push(`did not finish (stopped at waypoint ${bot.index}/${bot.total}, t=${time.toFixed(1)}s)`);
if (!noTunnel) problems.push('tunnelled through a thin wall');
if (!floorHolds) problems.push('fell through the floor');
if (sprintJump < 6.4) problems.push('sprint jump too short for the authored gaps');
if (tapHeight > fullHeight * 0.75) problems.push('tapped jump is not meaningfully lower than a held jump');
if (spread > 0.35) problems.push(`jump distance varies ${spread.toFixed(2)} m with step rate`);

if (problems.length > 0) {
  console.error('ROUTE CHECK FAILED');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log(`ROUTE CHECK PASSED: finished in ${time.toFixed(2)} s`);
