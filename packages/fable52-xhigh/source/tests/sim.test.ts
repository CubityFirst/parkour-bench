/**
 * Headless checks for the movement code and the course.
 *
 * Runs in Node with no browser: `npm test`. The main check plays the whole
 * level with a scripted runner that uses the same input interface as a
 * person, so it fails if a gap, slide or wall run stops being possible.
 */
import { RouteBot } from '../src/dev/RouteBot';
import { FixedStepper } from '../src/game/FixedStep';
import { PlayerController } from '../src/player/PlayerController';
import { emptyInput } from '../src/player/PlayerState';
import type { InputFrame } from '../src/player/PlayerState';
import { FIXED_DT, Tuning } from '../src/player/PlayerTuning';
import { generateCity } from '../src/world/CityGenerator';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { buildLevel } from '../src/world/Level';
import type { LevelDefinition, Region } from '../src/world/LevelTypes';

let failures = 0;
const verbose = process.argv.includes('--verbose');

function check(name: string, ok: boolean, detail = ''): void {
  if (ok) {
    console.log(`  ok    ${name}${detail ? `  (${detail})` : ''}`);
  } else {
    failures++;
    console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ''}`);
  }
}

function inside(r: Region, x: number, y: number, z: number): boolean {
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= r.z0 && z <= r.z1;
}

function makeLevel(): { def: LevelDefinition; world: CollisionWorld } {
  const def = buildLevel();
  generateCity(def);
  return { def, world: CollisionWorld.fromSolids(def.solids) };
}

function run(player: PlayerController, input: InputFrame, seconds: number): void {
  const steps = Math.round(seconds / FIXED_DT);
  for (let i = 0; i < steps; i++) {
    player.step(FIXED_DT, input);
    input.jumpPressed = false;
    input.slidePressed = false;
    input.vaultPressed = false;
    player.events.length = 0;
  }
}

function forward(sprint = true): InputFrame {
  const input = emptyInput();
  input.moveZ = 1;
  input.sprint = sprint;
  return input;
}

// -----------------------------------------------------------------------------
console.log('Course');
// -----------------------------------------------------------------------------
{
  const { def, world } = makeLevel();
  const player = new PlayerController(world);
  const start = def.checkpoints[0];
  player.teleport(start.x, start.y, start.z, start.yaw);
  const bot = new RouteBot(def.route, start.x, start.z, start.yaw);

  let time = 0;
  let checkpoint = 0;
  let finished = false;
  let fell = false;
  let topSpeed = 0;
  const counts: Record<string, number> = {};
  const splits: string[] = [];
  let lastLog = -1;

  while (time < 160 && !finished && !fell) {
    const input = bot.update(FIXED_DT, player);
    player.yaw = bot.yaw;
    player.step(FIXED_DT, input);
    time += FIXED_DT;
    for (const e of player.events) counts[e.type] = (counts[e.type] ?? 0) + 1;
    player.events.length = 0;
    topSpeed = Math.max(topSpeed, player.speed);

    const { x, y, z } = player.body;
    for (let i = checkpoint + 1; i < def.checkpoints.length; i++) {
      if (inside(def.checkpoints[i].trigger, x, y, z)) {
        checkpoint = i;
        splits.push(`${def.checkpoints[i].name} ${time.toFixed(1)}s`);
      }
    }
    if (inside(def.finish, x, y, z)) finished = true;
    if (y < def.checkpoints[checkpoint].killY) fell = true;

    if (verbose && Math.floor(time * 4) !== lastLog) {
      lastLog = Math.floor(time * 4);
      console.log(
        `    t=${time.toFixed(2)} node=${bot.index} ${player.state.padEnd(7)} pos=(${x.toFixed(1)}, ${y.toFixed(2)}, ${z.toFixed(1)}) speed=${player.speed.toFixed(1)} vy=${player.vy.toFixed(1)}`,
      );
    }
  }

  const b = player.body;
  check('scripted runner reaches the finish', finished, fell ? `fell near node ${bot.index} at (${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)})` : `t=${time.toFixed(1)}s`);
  check('all checkpoints are passed in order', checkpoint === def.checkpoints.length - 1, splits.join(', '));
  // The runner takes a near-perfect line, so it sits at the fast end of the 60-120 s target.
  check('a perfect scripted run takes 54-110 seconds', finished && time >= 54 && time <= 110, `${time.toFixed(2)}s`);
  check('every parkour move is used on the route', (counts.vault ?? 0) >= 3 && (counts.slideStart ?? 0) >= 5 && (counts.wallrunStart ?? 0) >= 4 && (counts.wallJump ?? 0) >= 3 && (counts.mantle ?? 0) >= 1, JSON.stringify(counts));
  check('top speed stays within the designed range', topSpeed <= Tuning.slideMaxSpeed + 0.01, `${topSpeed.toFixed(2)} m/s`);
}

// -----------------------------------------------------------------------------
console.log('Wall run gaps need the wall');
// -----------------------------------------------------------------------------
{
  const { def, world } = makeLevel();
  const player = new PlayerController(world);
  // Sprint down the middle of the wall-run roof, slide for the boost and jump at the edge.
  player.teleport(67, -3.9, -166.5, -Math.PI / 2);
  const input = forward();
  let crossed = false;
  let jumped = false;
  let slid = false;
  for (let i = 0; i < 120 * 6; i++) {
    const x = player.body.x;
    if (!slid && x > 74) {
      input.slidePressed = true;
      slid = true;
    }
    if (!jumped && x > 81.9) {
      input.jumpPressed = true;
      input.jump = true;
      jumped = true;
    }
    player.step(FIXED_DT, input);
    input.jumpPressed = false;
    input.slidePressed = false;
    player.events.length = 0;
    if (player.body.x >= 93.6 && player.body.y >= -4.4 - 1.6 && player.grounded) crossed = true;
  }
  check('a slide-boosted jump alone does not cross the 12 m gap', !crossed && player.body.y < def.checkpoints[3].killY, `ended at x=${player.body.x.toFixed(1)} y=${player.body.y.toFixed(1)}`);
}
{
  const { world } = makeLevel();
  const player = new PlayerController(world);
  // Run the whole wall without ever jumping off: the run must end by itself.
  player.teleport(76, -3.9, -169.5, -Math.PI / 2);
  const input = forward();
  let wallTime = 0;
  let restarts = 0;
  let jumped = false;
  for (let i = 0; i < 120 * 6; i++) {
    if (!jumped && player.body.x > 81.5) {
      input.jumpPressed = true;
      input.jump = true;
      jumped = true;
    }
    player.step(FIXED_DT, input);
    input.jumpPressed = false;
    for (const e of player.events) if (e.type === 'wallrunStart') restarts++;
    player.events.length = 0;
    if (player.state === 'wallrun') wallTime += FIXED_DT;
  }
  check('a wall run times out and cannot be re-entered on the same wall', restarts === 1 && wallTime <= Tuning.wallRunDuration + 0.02, `starts=${restarts} time=${wallTime.toFixed(2)}s`);
}

// -----------------------------------------------------------------------------
console.log('Collision');
// -----------------------------------------------------------------------------
{
  const world = new CollisionWorld();
  world.add(-50, -1, -50, 50, 0, 50);
  world.add(-50, 0, -20.05, 50, 1.05, -19.95); // a rail 10 cm thick
  world.add(-50, 0, -40, 50, 6, -39); // a wall
  const player = new PlayerController(world);

  player.teleport(0, 0, -15, 0);
  player.vz = -70;
  run(player, emptyInput(), 0.5);
  check('a 10 cm rail stops a 70 m/s body', player.body.z > -19.95 && player.body.z < -19, `z=${player.body.z.toFixed(3)}`);

  player.teleport(0, 0, -30, 0);
  player.vz = -70;
  run(player, emptyInput(), 0.5);
  check('a wall stops a 70 m/s body', player.body.z > -39 && player.body.z < -30, `z=${player.body.z.toFixed(3)}`);

  player.teleport(10, 80, 10, 0);
  run(player, emptyInput(), 6);
  check('a fall at terminal velocity lands on the floor', Math.abs(player.body.y) < 1e-6 && player.grounded, `y=${player.body.y.toFixed(4)}`);

  player.teleport(0, 0, -10, 0);
  run(player, forward(), 3);
  check('walking into a rail does not pass it', player.body.z > -19.95, `z=${player.body.z.toFixed(3)}`);
}

// -----------------------------------------------------------------------------
console.log('Jumping');
// -----------------------------------------------------------------------------
{
  const world = new CollisionWorld();
  world.add(-100, -1, -200, 100, 0, 100);
  const player = new PlayerController(world);

  const apex = (holdSeconds: number): number => {
    player.teleport(0, 0, 0, 0);
    const input = emptyInput();
    input.jumpPressed = true;
    input.jump = true;
    let top = 0;
    for (let i = 0; i < 240; i++) {
      if (i * FIXED_DT >= holdSeconds) input.jump = false;
      player.step(FIXED_DT, input);
      input.jumpPressed = false;
      top = Math.max(top, player.body.y);
    }
    return top;
  };
  const full = apex(1);
  const tap = apex(0.05);
  check('holding jump goes higher than tapping it', full > 1.3 && tap < full * 0.7 && tap > 0.3, `hold ${full.toFixed(2)} m, tap ${tap.toFixed(2)} m`);

  const distance = (sprint: boolean): number => {
    player.teleport(0, 0, 0, 0);
    const input = forward(sprint);
    run(player, input, 2.5);
    const from = player.body.z;
    input.jumpPressed = true;
    input.jump = true;
    player.step(FIXED_DT, input);
    input.jumpPressed = false;
    let guard = 0;
    while (!player.grounded && guard++ < 600) player.step(FIXED_DT, input);
    return from - player.body.z;
  };
  const walkJump = distance(false);
  const sprintJump = distance(true);
  check('a sprinting jump carries further than a walking one', sprintJump > walkJump * 1.5 && sprintJump > 5.5, `walk ${walkJump.toFixed(2)} m, sprint ${sprintJump.toFixed(2)} m`);

  // Frame-rate independence: the same input at different display rates.
  const landingAt = (fps: number): number => {
    player.teleport(0, 0, 0, 0);
    const stepper = new FixedStepper(FIXED_DT);
    const input = forward();
    let t = 0;
    let pressed = false;
    let simulated = 0;
    while (simulated < 3 - 1e-9) {
      t += 1 / fps;
      let steps = stepper.advance(1 / fps);
      while (steps-- > 0 && simulated < 3 - 1e-9) {
        if (!pressed && simulated >= 1.5) {
          input.jumpPressed = true;
          input.jump = true;
          pressed = true;
        }
        player.step(FIXED_DT, input);
        input.jumpPressed = false;
        simulated += FIXED_DT;
      }
    }
    void t;
    return player.body.z;
  };
  const z30 = landingAt(30);
  const z60 = landingAt(60);
  const z144 = landingAt(144);
  const z360 = landingAt(360);
  check('movement is identical at 30, 60, 144 and 360 fps', Math.abs(z30 - z60) < 1e-6 && Math.abs(z60 - z144) < 1e-6 && Math.abs(z144 - z360) < 1e-6, `z=${z30.toFixed(4)}, ${z60.toFixed(4)}, ${z144.toFixed(4)}, ${z360.toFixed(4)}`);
}
{
  const world = new CollisionWorld();
  world.add(-5, -1, -10, 5, 0, 10);
  world.add(-5, -6, -60, 5, -5, -10); // lower floor past the edge
  const player = new PlayerController(world);

  // Coyote time: press jump just after running off the edge.
  player.teleport(0, 0, -7, 0);
  const input = forward();
  let left = -1;
  let rose = false;
  for (let i = 0; i < 240; i++) {
    if (left < 0 && !player.grounded) left = i;
    if (left >= 0 && i === left + 9) {
      input.jumpPressed = true;
      input.jump = true;
    }
    player.step(FIXED_DT, input);
    input.jumpPressed = false;
    if (left >= 0 && player.vy > 4) rose = true;
  }
  check('coyote time allows a jump just after leaving the edge', rose);

  // Jump buffer: press jump just before landing.
  player.teleport(0, 1.0, 0, 0);
  const still = emptyInput();
  let buffered = false;
  let landed = false;
  for (let i = 0; i < 240; i++) {
    if (!landed && player.body.y < 0.35 && !still.jump) {
      still.jumpPressed = true;
      still.jump = true;
    }
    player.step(FIXED_DT, still);
    still.jumpPressed = false;
    for (const e of player.events) {
      if (e.type === 'land') landed = true;
      if (e.type === 'jump' && landed) buffered = true;
    }
    player.events.length = 0;
  }
  check('a jump pressed just before landing is buffered', buffered);
}

// -----------------------------------------------------------------------------
console.log('Sliding');
// -----------------------------------------------------------------------------
{
  const world = new CollisionWorld();
  world.add(-10, -1, -200, 10, 0, 50);
  world.add(-10, 1.12, -40, 10, 2.4, -20); // a very long low duct
  const player = new PlayerController(world);

  player.teleport(0, 0, 0, 0);
  const input = forward();
  let guard = 0;
  while (player.body.z > -17.2 && guard++ < 2000) player.step(FIXED_DT, input);
  const before = player.speed;
  input.slidePressed = true;
  input.slide = true;
  player.step(FIXED_DT, input);
  input.slidePressed = false;
  check('a slide starts with a small boost and a low body', player.state === 'slide' && player.speed > before && player.body.height === Tuning.crouchHeight, `${before.toFixed(2)} -> ${player.speed.toFixed(2)} m/s`);

  input.slide = false; // tap: the slide must still carry the player under the duct
  let stuck = false;
  let lowest = Infinity;
  let last = player.body.z;
  let stall = 0;
  let stoodUnderDuct = false;
  for (let i = 0; i < 120 * 14; i++) {
    player.step(FIXED_DT, input);
    const z = player.body.z;
    if (z < -20.3 && z > -39.7) {
      lowest = Math.min(lowest, player.speed);
      if (player.body.height > Tuning.crouchHeight + 0.01) stoodUnderDuct = true;
    }
    stall = Math.abs(z - last) < 1e-5 ? stall + 1 : 0;
    if (stall > 60 && z > -41) stuck = true;
    last = z;
  }
  check('running out of slide under a duct leaves the player crouched, not stuck', !stuck && !stoodUnderDuct && player.body.z < -42 && player.state === 'ground', `z=${player.body.z.toFixed(1)}, slowest ${lowest.toFixed(2)} m/s`);
}

// -----------------------------------------------------------------------------
console.log('Vault and mantle');
// -----------------------------------------------------------------------------
{
  const world = new CollisionWorld();
  world.add(-10, -1, -200, 10, 0, 50);
  world.add(-10, 0, -20.6, 10, 1.0, -20); // vaultable barrier
  world.add(-10, 0, -61, 10, 5, -60); // a wall far too tall
  const player = new PlayerController(world);

  player.teleport(0, 0, 0, 0);
  const input = forward();
  let pressed = false;
  let entry = 0;
  let minSpeed = Infinity;
  let vaulted = false;
  for (let i = 0; i < 120 * 4; i++) {
    if (!pressed && player.body.z < -18.6) {
      input.vaultPressed = true;
      pressed = true;
      entry = player.speed;
    }
    player.step(FIXED_DT, input);
    input.vaultPressed = false;
    for (const e of player.events) if (e.type === 'vault') vaulted = true;
    player.events.length = 0;
    if (pressed && player.body.z > -24) minSpeed = Math.min(minSpeed, player.speed);
    if (player.body.z < -26) break;
  }
  check('vaulting a barrier keeps forward speed', vaulted && player.body.z < -26 && minSpeed >= entry - 0.3, `entry ${entry.toFixed(2)}, slowest ${minSpeed.toFixed(2)} m/s`);

  player.teleport(0, 0, -50, 0);
  let wallVault = false;
  for (let i = 0; i < 120 * 3; i++) {
    input.vaultPressed = i % 6 === 0;
    input.jumpPressed = i % 40 === 0;
    input.jump = true;
    player.step(FIXED_DT, input);
    for (const e of player.events) if (e.type === 'vault' || e.type === 'mantle') wallVault = true;
    player.events.length = 0;
  }
  check('a tall wall can not be vaulted or climbed', !wallVault && player.body.z > -60, `z=${player.body.z.toFixed(2)}`);
}
{
  const world = new CollisionWorld();
  world.add(-10, -1, -20, 10, 0, 50);
  world.add(-10, -1, -60, 10, 2.6, -20); // a 2.6 m step up
  const player = new PlayerController(world);
  player.teleport(0, 0, -10, 0);
  const input = forward();
  let pressed = false;
  let mantled = false;
  for (let i = 0; i < 120 * 4; i++) {
    if (!pressed && player.body.z < -19.2) {
      input.jumpPressed = true;
      input.jump = true;
      pressed = true;
    }
    player.step(FIXED_DT, input);
    input.jumpPressed = false;
    for (const e of player.events) if (e.type === 'mantle') mantled = true;
    player.events.length = 0;
  }
  check('jumping at a 2.6 m ledge grabs it and climbs up', mantled && Math.abs(player.body.y - 2.6) < 0.01 && player.body.z < -21, `y=${player.body.y.toFixed(2)} z=${player.body.z.toFixed(1)}`);
}

// -----------------------------------------------------------------------------
console.log('Respawn');
// -----------------------------------------------------------------------------
{
  const { def, world } = makeLevel();
  const player = new PlayerController(world);
  player.teleport(0, 0, 0, 0);
  const input = forward();
  input.slidePressed = true;
  input.slide = true;
  run(player, input, 1.2);
  const cp = def.checkpoints[2];
  player.teleport(cp.x, cp.y, cp.z, cp.yaw);
  check('respawning clears velocity and movement state', player.speed === 0 && player.vy === 0 && player.state === 'ground' && player.body.height === Tuning.standHeight && Math.abs(player.body.y - cp.y) < 1e-6);
  let ok = true;
  for (const c of def.checkpoints) {
    player.teleport(c.x, c.y, c.z, c.yaw);
    if (player.state !== 'ground' || Math.abs(player.body.y - c.y) > 1e-6) ok = false;
  }
  check('every checkpoint respawns the player standing on a roof', ok);
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
