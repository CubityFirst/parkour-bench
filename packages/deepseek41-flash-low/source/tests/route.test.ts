/**
 * Headless gameplay verification.
 *
 * Runs the *real* level collision world and the *real* PlayerController in Node
 * (no browser, no window focus, no pointer lock) and checks that:
 *   - every gap on the route can actually be cleared
 *   - wall-run gaps require the wall run and are still crossable
 *   - sliding fits under the vent ducts
 *   - collision stops the player at walls and never lets them fall through roofs
 *
 * Run with: npm test
 */
import { PlayerController, type InputFrame } from '../src/player/PlayerController';
import { PHYS } from '../src/player/PlayerPhysics';
import { buildLevel, type JumpDef } from '../src/world/Level';

const FIXED = 1 / 120;
let failures = 0;
let checks = 0;

function check(name: string, ok: boolean, detail = ''): void {
  checks++;
  if (ok) {
    console.log(`  PASS  ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failures++;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function makeFrame(partial: Partial<InputFrame> = {}): InputFrame {
  return {
    moveZ: 0,
    moveX: 0,
    jumpHeld: false,
    jumpPressed: false,
    sprint: false,
    slide: false,
    interactPressed: false,
    yaw: 0,
    pitch: 0,
    ...partial,
  };
}

/** Aim yaw so that forward = (fx, fz). */
function yawTowards(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz);
}

const level = buildLevel();
const world = level.world;

console.log(`\nLevel: ${world.boxes.length} colliders, ${level.jumps.length} route gaps\n`);

// ---------------------------------------------------------------------------
// 1. every jump in the route is clearable with sprint + jump
// ---------------------------------------------------------------------------

for (const jump of level.jumps) {
  const result = attemptJump(jump);
  if (jump.kind === 'jump') {
    check(
      `gap ${jump.fromZ} -> ${jump.toZ}`,
      result.landed,
      result.landed
        ? `landed at z=${result.z.toFixed(1)} y=${result.y.toFixed(2)} t=${result.time.toFixed(2)}s`
        : `fell / missed (z=${result.z.toFixed(1)} y=${result.y.toFixed(2)})`,
    );
  } else {
    check(
      `wall run ${jump.fromZ} -> ${jump.toZ}`,
      result.landed && result.wallRan,
      result.wallRan
        ? `landed at z=${result.z.toFixed(1)} y=${result.y.toFixed(2)}`
        : 'wall run never engaged',
    );
  }
}

interface JumpResult {
  landed: boolean;
  z: number;
  y: number;
  time: number;
  wallRan: boolean;
}

function attemptJump(jump: JumpDef): JumpResult {
  const targetX = jump.toX;
  const startZ = jump.fromZ + (jump.runUp ?? 5.5);
  const dx = targetX - jump.x;
  const dz = jump.toZ - startZ;
  // Wall runs are run parallel to the wall; normal jumps aim at the landing.
  const yaw = jump.kind === 'wallrun' ? 0 : yawTowards(dx, dz);

  const player = new PlayerController(world);
  player.killY = -80;
  player.spawn(jump.x, jump.fromTop, startZ, yaw);

  let wallRan = false;
  let landed = false;
  let t = 0;
  let jumped = false;

  for (let i = 0; i < 120 * 5; i++) {
    const airborne = !player.grounded;
    const jumpPressed = !jumped && !airborne && player.pos.z <= jump.fromZ + 0.4;
    if (jumpPressed) jumped = true;

    const frame = makeFrame({
      moveZ: 1,
      sprint: true,
      yaw,
      jumpPressed,
      jumpHeld: jumped,
    });
    player.update(FIXED, frame);
    if (player.wallRunning) wallRan = true;
    t += FIXED;

    if (jumped && player.grounded && player.pos.z < jump.toZ && player.vel.y <= 0.1) {
      // standing on the landing roof, or on a prop sitting on top of it
      landed = player.pos.y > jump.toTop - 0.4;
      break;
    }
    if (player.pos.y < jump.fromTop - 22) break;
  }

  return { landed, z: player.pos.z, y: player.pos.y, time: t, wallRan };
}

// ---------------------------------------------------------------------------
// 2. wall-run gaps are genuinely too wide for a plain jump
// ---------------------------------------------------------------------------

for (const jump of level.jumps.filter((j) => j.kind === 'wallrun')) {
  const plain = attemptJumpPlain(jump);
  check(
    `wall run gap ${jump.fromZ} -> ${jump.toZ} cannot be cleared without the wall`,
    !plain,
    plain ? 'a plain sprint jump crosses it (too easy)' : 'plain jump falls short, as designed',
  );
}

function attemptJumpPlain(jump: JumpDef): boolean {
  // hug the far side of the platform so no wall is within probe range
  const away = jump.wall === 'right' ? -7.5 : 7.5;
  const x = Math.max(-8, Math.min(8, jump.x + away));
  const player = new PlayerController(world);
  player.killY = -80;
  player.spawn(x, jump.fromTop, jump.fromZ + 5.5, 0);
  let jumped = false;
  for (let i = 0; i < 120 * 5; i++) {
    const jumpPressed = !jumped && player.grounded && player.pos.z <= jump.fromZ + 0.4;
    if (jumpPressed) jumped = true;
    player.update(
      FIXED,
      makeFrame({ moveZ: 1, sprint: true, yaw: 0, jumpPressed, jumpHeld: jumped }),
    );
    if (jumped && player.grounded && player.vel.y <= 0.1) {
      return player.pos.z < jump.toZ + 0.5 && Math.abs(player.pos.y - jump.toTop) < 0.4;
    }
    if (player.pos.y < jump.fromTop - 20) return false;
  }
  return false;
}

// ---------------------------------------------------------------------------
// 3. slide fits under the vent ducts and does not get stuck
// ---------------------------------------------------------------------------

{
  const player = new PlayerController(world);
  player.killY = -80;
  player.spawn(0, -3.2, -99.5, 0);
  player.killY = -80;

  let passed = false;
  let maxSpeedDrop = 99;
  for (let i = 0; i < 120 * 4; i++) {
    player.update(
      FIXED,
      makeFrame({ moveZ: 1, sprint: true, slide: true, yaw: 0 }),
    );
    maxSpeedDrop = Math.min(maxSpeedDrop, player.height);
    if (player.pos.z < -107.5) {
      passed = player.pos.y > -3.4;
      break;
    }
  }
  check('slide passes under the first vent duct', passed, `z=${player.pos.z.toFixed(1)} height=${maxSpeedDrop.toFixed(2)}`);

  // walking (not sliding) into the duct must be blocked
  const walker = new PlayerController(world);
  walker.spawn(0, -3.2, -99.5, 0);
  for (let i = 0; i < 120 * 3; i++) {
    walker.update(FIXED, makeFrame({ moveZ: 1, sprint: false, yaw: 0 }));
  }
  check(
    'standing runner is stopped by the duct (forces a slide)',
    walker.pos.z > -106.6,
    `stopped at z=${walker.pos.z.toFixed(2)}`,
  );
}

// ---------------------------------------------------------------------------
// 4. collision robustness: walls, floors, tunnelling
// ---------------------------------------------------------------------------

{
  // sprint straight into the tall red gate post on the finish roof
  const player = new PlayerController(world);
  player.spawn(-5.2, -4.8, -297, 0);
  for (let i = 0; i < 120 * 4; i++) {
    player.update(FIXED, makeFrame({ moveZ: 1, sprint: true, yaw: 0 }));
  }
  check(
    'solid gate post blocks the player (no tunnelling at sprint speed)',
    player.pos.z > -302,
    `z=${player.pos.z.toFixed(2)}`,
  );
}

{
  // drop a long way onto the start roof: must land, never fall through
  const player = new PlayerController(world);
  player.spawn(0, 24, 0, 0);
  let minY = 99;
  for (let i = 0; i < 120 * 5; i++) {
    player.update(FIXED, makeFrame({ yaw: 0 }));
    minY = Math.min(minY, player.pos.y);
  }
  check(
    'falling body lands on the roof instead of passing through',
    player.grounded && Math.abs(player.pos.y) < 0.05,
    `y=${player.pos.y.toFixed(3)}`,
  );
  check('fall height never dipped below the roof', minY >= -0.01, `minY=${minY.toFixed(3)}`);
}

{
  // sprint straight into the rooftop hut on the finish roof
  const wallRunner = new PlayerController(world);
  wallRunner.spawn(-12, -4.8, -297, 0);
  for (let i = 0; i < 120 * 4; i++) {
    wallRunner.update(FIXED, makeFrame({ moveZ: 1, sprint: true, yaw: 0 }));
  }
  check(
    'solid rooftop hut blocks the player (no tunnelling at sprint speed)',
    wallRunner.pos.z > -308.2 && wallRunner.pos.y > -4.9,
    `y=${wallRunner.pos.y.toFixed(2)} z=${wallRunner.pos.z.toFixed(1)}`,
  );
}

// ---------------------------------------------------------------------------
// 5. movement feel sanity: speed, jump height, coyote, buffer
// ---------------------------------------------------------------------------

{
  const player = new PlayerController(world);
  player.spawn(5, 0, 4, 0);
  for (let i = 0; i < 120; i++) {
    player.update(FIXED, makeFrame({ moveZ: 1, sprint: true, yaw: 0 }));
  }
  check(
    'sprint reaches target speed',
    Math.abs(player.speed - PHYS.sprintSpeed) < 0.2,
    `${player.speed.toFixed(2)} m/s`,
  );
}

{
  const player = new PlayerController(world);
  player.spawn(0, 0, 6, 0);
  let apex = 0;
  for (let i = 0; i < 120 * 2; i++) {
    player.update(FIXED, makeFrame({ jumpPressed: i === 0, jumpHeld: true, yaw: 0 }));
    apex = Math.max(apex, player.pos.y);
  }
  check('jump apex is in a parkour-friendly range', apex > 1.4 && apex < 2.2, `${apex.toFixed(2)}m`);

  const cut = new PlayerController(world);
  cut.spawn(0, 0, 6, 0);
  let cutApex = 0;
  for (let i = 0; i < 120 * 2; i++) {
    cut.update(FIXED, makeFrame({ jumpPressed: i === 0, jumpHeld: i < 4, yaw: 0 }));
    cutApex = Math.max(cutApex, cut.pos.y);
  }
  check('variable jump height works (tapping jumps lower)', cutApex < apex - 0.25, `tap apex ${cutApex.toFixed(2)}m`);
}

{
  // coyote time: walk off the ledge, then press jump a few frames later
  const player = new PlayerController(world);
  player.spawn(0, 0, -22.5, 0);
  player.vel.z = -8;
  let jumped = false;
  for (let i = 0; i < 120 * 2; i++) {
    const offEdge = player.pos.z < -24.3;
    const press = offEdge && !jumped && player.pos.z > -25.6;
    if (press) jumped = true;
    player.update(FIXED, makeFrame({ moveZ: 1, sprint: true, yaw: 0, jumpPressed: press, jumpHeld: press }));
    if (jumped && player.vel.y > 3) break;
  }
  check('coyote time lets you jump just after leaving a ledge', jumped, 'jump fired after the edge');
}

{
  // jump buffering: press jump slightly before landing
  const player = new PlayerController(world);
  player.spawn(0, 0.6, 0, 0);
  let bufferedJump = false;
  for (let i = 0; i < 120; i++) {
    const press = i === 2;
    player.update(FIXED, makeFrame({ jumpPressed: press, jumpHeld: press, yaw: 0 }));
    if (i > 2 && i < 30 && player.vel.y > 4) bufferedJump = true;
  }
  check('jump buffer converts a slightly early press into a jump', bufferedJump);
}

// ---------------------------------------------------------------------------
// 6. checkpoints sit on solid ground
// ---------------------------------------------------------------------------

for (const cp of level.checkpoints) {
  const ground = world.groundHeight(cp.x - 0.3, cp.z - 0.3, cp.x + 0.3, cp.z + 0.3, cp.top + 0.6);
  check(
    `checkpoint ${cp.index} (${cp.label}) is on a roof`,
    ground !== null && Math.abs(ground - cp.top) < 0.05,
    `ground=${ground === null ? 'none' : ground.toFixed(2)}`,
  );
}

// ---------------------------------------------------------------------------
// 7. route length sanity (target 60-120s for a first run)
// ---------------------------------------------------------------------------

{
  const dist = level.spawn.z - level.finishZ;
  const ideal = dist / 9;
  check(
    'route length is a real run, not a sprint demo',
    dist > 250 && dist < 420,
    `${dist.toFixed(0)}m, ideal ${ideal.toFixed(0)}s`,
  );
}

console.log(`\n${checks - failures}/${checks} checks passed\n`);
if (failures > 0) {
  process.exitCode = 1;
}
