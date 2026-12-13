/**
 * Headless route checker.
 *
 * Runs the *real* physics, parkour and collision code against the *real* level
 * data, with a scripted bot driving the intended route. If this passes, the
 * level is provably completable with the current movement values - no browser
 * and no human needed.
 *
 * It replays the route under several timing profiles (jumping early, on time
 * and late, with and without aim noise) so a level that only works with
 * frame-perfect input cannot slip through.
 *
 *   npm run test:route
 */
import { CollisionWorld, SURF } from '../src/world/CollisionWorld';
import { buildLevel, type LevelData } from '../src/world/levelData';
import { PlayerController } from '../src/player/PlayerController';
import { createInput } from '../src/player/PlayerState';
import { FIXED_STEP } from '../src/player/PlayerConfig';

function makeWorld(level: LevelData): CollisionWorld {
  const world = new CollisionWorld();
  for (const p of level.parts) {
    if (!(p.flags & SURF.SOLID)) continue;
    world.add({
      minX: p.minX,
      maxX: p.maxX,
      minY: p.bottom,
      maxY: p.top,
      minZ: p.minZ,
      maxZ: p.maxZ,
      flags: p.flags,
      id: 0,
    });
  }
  world.build();
  return world;
}

interface Profile {
  name: string;
  /** Metres by which jumps are delayed (+) or brought forward (-). */
  jumpBias: number;
  /** Lateral aim noise in metres. */
  jitter: number;
  seed: number;
}

interface Result {
  ok: boolean;
  time: number;
  checkpoints: number;
  maxSpeed: number;
  events: Record<string, number>;
  log: string[];
  failure: string;
}

function run(level: LevelData, profile: Profile): Result {
  const world = makeWorld(level);
  const controller = new PlayerController(world);
  controller.setSpawn(level.spawn.x, level.spawn.y, level.spawn.z, level.spawn.yaw);
  controller.respawn(true);

  const input = createInput();
  const route = level.route;
  const events: Record<string, number> = {};
  const log: string[] = [];

  let seed = profile.seed >>> 0;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  };

  let stepIndex = 0;
  let time = 0;
  let slideHold = 0;
  let maxSpeed = 0;
  let nextCheckpoint = 0;
  let lastProgressTime = 0;
  let lastX = controller.state.pos.x;
  let failure = '';
  let finished = false;
  let noiseZ = 0;

  while (time < 400) {
    const s = controller.state;
    const target = route[Math.min(stepIndex, route.length - 1)];
    if (profile.jitter > 0 && Math.floor(time * 4) % 2 === 0) noiseZ = rand() * profile.jitter * 2;

    const aimX = target.x;
    const aimZ = target.z + (target.action === 'jump' ? 0 : noiseZ);
    const dx = aimX - s.pos.x;
    const dz = aimZ - s.pos.z;
    const dist = Math.hypot(dx, dz);
    input.yaw = Math.atan2(-dx, -dz);
    input.forward = 1;
    input.right = 0;
    input.sprint = target.sprint;
    input.jumpPressed = false;
    input.vaultPressed = false;
    input.slidePressed = false;
    input.jumpHeld = false;

    const triggerX = target.action === 'jump' ? target.x + profile.jumpBias : target.x;
    const reached = dist < (target.tol ?? 1.1) || s.pos.x >= triggerX;
    if (reached) {
      switch (target.action) {
        case 'jump':
          input.jumpPressed = true;
          input.jumpHeld = true;
          break;
        case 'slide':
          input.slidePressed = true;
          slideHold = 0.6;
          break;
        case 'vault':
          input.vaultPressed = true;
          break;
        default:
          break;
      }
      stepIndex = Math.min(stepIndex + 1, route.length - 1);
    }

    // Hold jump while rising so the variable-height jump reaches full height.
    if (s.mode === 'air' && s.vel.y > 0 && s.airTime < 0.45) input.jumpHeld = true;
    if (slideHold > 0) {
      input.slideHeld = true;
      slideHold -= FIXED_STEP;
    } else {
      input.slideHeld = false;
    }

    controller.fixedStep(FIXED_STEP, input);
    for (const e of s.events) events[e.type] = (events[e.type] ?? 0) + 1;
    s.events.length = 0;
    time += FIXED_STEP;
    maxSpeed = Math.max(maxSpeed, s.horizontalSpeed);

    const cp = level.checkpoints[nextCheckpoint];
    if (
      cp &&
      s.pos.x >= cp.minX &&
      s.pos.x <= cp.maxX &&
      s.pos.z >= cp.minZ &&
      s.pos.z <= cp.maxZ &&
      s.pos.y > cp.y - 2.5 &&
      s.pos.y < cp.y + 3.5
    ) {
      log.push(`    [${time.toFixed(2)}s] ${cp.label}`);
      controller.setSpawn(cp.spawnX, cp.spawnY + 0.1, cp.spawnZ, cp.yaw);
      nextCheckpoint++;
    }

    const f = level.finish;
    if (s.pos.x >= f.minX && s.pos.x <= f.maxX && s.pos.z >= f.minZ && s.pos.z <= f.maxZ && s.pos.y > f.y - 3) {
      finished = true;
      break;
    }

    if (controller.hasFallen) {
      failure = `fell at x=${s.pos.x.toFixed(1)} z=${s.pos.z.toFixed(1)} before waypoint ${stepIndex} (${route[stepIndex]?.note ?? '-'})`;
      break;
    }
    if (s.pos.x > lastX + 0.5) {
      lastX = s.pos.x;
      lastProgressTime = time;
    }
    if (time - lastProgressTime > 6) {
      failure = `stuck at x=${s.pos.x.toFixed(1)} y=${s.pos.y.toFixed(1)} mode=${s.mode} before waypoint ${stepIndex} (${route[stepIndex]?.note ?? '-'})`;
      break;
    }
  }

  return {
    ok: finished,
    time,
    checkpoints: nextCheckpoint,
    maxSpeed,
    events,
    log,
    failure: failure || (finished ? '' : 'ran out of time'),
  };
}

const level = buildLevel();
const profiles: Profile[] = [
  { name: 'on time          ', jumpBias: 0, jitter: 0, seed: 1 },
  { name: 'jumping late     ', jumpBias: 0.85, jitter: 0, seed: 2 },
  { name: 'jumping early    ', jumpBias: -0.9, jitter: 0, seed: 3 },
  { name: 'sloppy aim       ', jumpBias: 0, jitter: 1.1, seed: 4 },
  { name: 'late + sloppy aim', jumpBias: 0.6, jitter: 0.8, seed: 5 },
];

console.log('ROUTE CHECK --------------------------------------------------');
console.log(`  waypoints: ${level.route.length}   checkpoints: ${level.checkpoints.length}   parts: ${level.parts.length}`);
let allOk = true;
let primary: Result | null = null;
for (const profile of profiles) {
  const r = run(level, profile);
  if (!primary) primary = r;
  allOk = allOk && r.ok && r.checkpoints === level.checkpoints.length;
  const status = r.ok ? 'PASS' : 'FAIL';
  console.log(
    `  ${status}  ${profile.name}  ${r.time.toFixed(1)}s  cp ${r.checkpoints}/${level.checkpoints.length}  top ${r.maxSpeed.toFixed(1)} m/s${r.ok ? '' : `  <- ${r.failure}`}`,
  );
}

if (primary) {
  console.log('\n  reference run:');
  console.log(primary.log.join('\n'));
  const e = primary.events;
  console.log(
    `\n  mechanics used: ${e.jump ?? 0} jumps, ${e.vault ?? 0} vaults, ${e.slideStart ?? 0} slides, ` +
      `${e.wallrunStart ?? 0} wall runs, ${e.mantle ?? 0} ledge climbs, ${e.land ?? 0} landings`,
  );
}

if (allOk) {
  console.log('\nPASS - the level is completable under every timing profile.');
  process.exit(0);
} else {
  console.log('\nFAIL - at least one profile could not finish the level.');
  process.exit(1);
}
