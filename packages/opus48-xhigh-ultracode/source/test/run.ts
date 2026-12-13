/* ============================================================================
   Headless validation harness (no browser, no DOM, no input capture).

   Runs entirely in Node via `tsx`. It drives the REAL physics + collision + the
   REAL level data, so if a gap is too wide or a mechanic regresses, this fails.

     A. Analytic jump reachability for every plain-jump segment.
     B. Collision sanity: no fall-through at high speed, ground rest, slide fit.
     C. Full-course autopilot: an AI "runner" completes the level end-to-end,
        using sprint / jump / slide / wall-run / mantle exactly as a player would.
   ========================================================================== */

import { Vector3 } from 'three';
import { CollisionWorld } from '../src/world/CollisionWorld';
import {
  PLATFORMS, WALLRUN_SEGMENTS, WALL_FACE_X, CHECKPOINTS, FINISH, SPAWN, buildCollision, platform,
} from '../src/world/Level';
import { PlayerPhysics } from '../src/player/PlayerPhysics';
import { createPlayerState, respawnState, InputFrame } from '../src/player/PlayerState';
import { forwardVec } from '../src/player/movement';
import * as C from '../src/game/constants';

let failures = 0;
let passes = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) { passes++; console.log(`  ✓ ${name}`); }
  else { failures++; console.log(`  ✗ ${name}${detail ? '  — ' + detail : ''}`); }
}
function section(t: string): void { console.log(`\n${t}`); }

/* ------------------------------------------------------------------ helpers */

function rectGap(aId: string, bId: string): { dist: number; dh: number } {
  const a = platform(aId), b = platform(bId);
  const ax0 = a.cx - a.sx / 2, ax1 = a.cx + a.sx / 2, az0 = a.cz - a.sz / 2, az1 = a.cz + a.sz / 2;
  const bx0 = b.cx - b.sx / 2, bx1 = b.cx + b.sx / 2, bz0 = b.cz - b.sz / 2, bz1 = b.cz + b.sz / 2;
  const dx = Math.max(0, bx0 - ax1, ax0 - bx1);
  const dz = Math.max(0, bz0 - az1, az0 - bz1);
  return { dist: Math.hypot(dx, dz), dh: b.top - a.top };
}

/** Peak height of a flat-ground sprint jump after travelling horizontal `dist`. */
function jumpHeightAt(dist: number, v: number): number {
  const t = dist / v;
  return C.JUMP_VELOCITY * t - 0.5 * C.GRAVITY * t * t;
}

function blankInput(): InputFrame {
  return {
    forward: false, back: false, left: false, right: false,
    sprint: false, jumpHeld: false, jumpPressed: false,
    slideHeld: false, slidePressed: false, vaultPressed: false, yaw: 0,
  };
}

/* ======================================================================== A */
section('A. Analytic jump reachability (sprint 10.5 m/s, jump 8.8 m/s)');
for (let i = 0; i < PLATFORMS.length - 1; i++) {
  const a = PLATFORMS[i], b = PLATFORMS[i + 1];
  const key = `${a.id}>${b.id}`;
  const { dist, dh } = rectGap(a.id, b.id);
  if (WALLRUN_SEGMENTS.has(key)) {
    // Wall-run crossings are validated by the autopilot; just report the void.
    console.log(`  • ${key}: WALL-RUN void ${dist.toFixed(1)}m (dh ${dh.toFixed(1)})`);
    const t = dist / C.SPRINT_SPEED;
    check(`${key} wall-run within time budget`, t <= C.WALLRUN_MAX_TIME,
      `needs ${t.toFixed(2)}s > ${C.WALLRUN_MAX_TIME}s`);
    continue;
  }
  const peak = jumpHeightAt(dist, C.SPRINT_SPEED);
  const margin = peak - dh;
  // Reachable if the ballistic arc still clears the height delta at the landing
  // distance; mantle (≤1.45m) is an extra safety net we don't rely on here.
  check(`${key} jump ${dist.toFixed(1)}m / dh ${dh.toFixed(1)} reachable`,
    margin >= 0.1, `arc height ${peak.toFixed(2)} vs dh ${dh.toFixed(2)}`);
}

/* ======================================================================== B */
section('B. Collision sanity');
{
  const world = new CollisionWorld();
  buildCollision(world);
  const physics = new PlayerPhysics();

  // B1: dropped onto the start roof, comes to rest grounded (no fall-through).
  {
    const s = createPlayerState(0, 70, 10);
    const inp = blankInput();
    for (let i = 0; i < 600; i++) physics.step(s, inp, world, C.FIXED_DT);
    check('drops and rests on start roof', s.grounded && Math.abs(s.pos.y - 45) < 0.2,
      `y=${s.pos.y.toFixed(2)} grounded=${s.grounded}`);
  }

  // B2: very fast downward start does not tunnel through the roof.
  {
    const s = createPlayerState(0, 55, 10);
    s.vel.set(0, -40, 0);
    const inp = blankInput();
    for (let i = 0; i < 240; i++) physics.step(s, inp, world, C.FIXED_DT);
    check('high-speed fall does not tunnel floor', s.pos.y > 44.5 && s.grounded,
      `y=${s.pos.y.toFixed(2)}`);
  }

  // B3: cannot walk through the slide bar while standing.
  {
    const s = createPlayerState(0, 45, -10);
    const inp = blankInput();
    inp.forward = true; inp.sprint = true; inp.yaw = 0; // face -Z toward the bar at z=-15
    let minZ = s.pos.z;
    for (let i = 0; i < 360; i++) { physics.step(s, inp, world, C.FIXED_DT); minZ = Math.min(minZ, s.pos.z); }
    // The bar sits at z=-15; standing player should be stopped before clearing it.
    check('standing player blocked by slide bar', s.pos.z > -15.1,
      `reached z=${minZ.toFixed(2)} (standing)`);
  }

  // B4: sliding fits under the same bar (start past the vault box so the slide
  // lane is clear, and begin the slide before the bar at speed).
  {
    const s = createPlayerState(0, 45, -8);
    const inp = blankInput();
    inp.forward = true; inp.sprint = true; inp.yaw = 0; inp.slideHeld = true;
    let passed = false; let started = false;
    for (let i = 0; i < 400; i++) {
      inp.slidePressed = !started && s.grounded &&
        Math.hypot(s.vel.x, s.vel.z) > 6 && s.pos.z > -13;
      if (inp.slidePressed) started = true;
      physics.step(s, inp, world, C.FIXED_DT);
      if (s.pos.z < -16) passed = true;
    }
    check('sliding player passes under slide bar', passed, `z=${s.pos.z.toFixed(2)} started=${started}`);
  }

  // B5: jump apex roughly matches the analytic height.
  {
    const s = createPlayerState(0, 45, 10);
    const inp = blankInput();
    for (let i = 0; i < 30; i++) physics.step(s, inp, world, C.FIXED_DT); // settle
    inp.jumpPressed = true; inp.jumpHeld = true;
    let apex = s.pos.y;
    for (let i = 0; i < 120; i++) {
      physics.step(s, inp, world, C.FIXED_DT);
      inp.jumpPressed = false;
      apex = Math.max(apex, s.pos.y);
    }
    const expected = 45 + (C.JUMP_VELOCITY * C.JUMP_VELOCITY) / (2 * C.GRAVITY);
    check('jump apex matches model', Math.abs(apex - expected) < 0.2,
      `apex=${apex.toFixed(2)} expected=${expected.toFixed(2)}`);
  }
}

/* ======================================================================== C */
section('C. Full-course autopilot');
{
  const world = new CollisionWorld();
  buildCollision(world);
  const physics = new PlayerPhysics();
  const s = createPlayerState(SPAWN.x, SPAWN.y, SPAWN.z);

  // Give each wall-run segment a lane x just inside its wall.
  const wallLaneX = (segKey: string): number | null => {
    const face = WALL_FACE_X[segKey];
    return face !== undefined ? face - 0.4 : null;
  };

  const fwd = new Vector3();
  const edgeAhead = (yaw: number): boolean => {
    forwardVec(yaw, fwd);
    const probe = new Vector3(
      s.pos.x + fwd.x * (C.PLAYER_RADIUS + 0.6), s.pos.y, s.pos.z + fwd.z * (C.PLAYER_RADIUS + 0.6),
    );
    return world.sampleGround(probe, C.PLAYER_RADIUS * 0.6, 0.4) === null;
  };
  const barAhead = (yaw: number): boolean => {
    forwardVec(yaw, fwd);
    for (const look of [1.0, 1.8, 2.6]) {
      const ax = s.pos.x + fwd.x * look, az = s.pos.z + fwd.z * look;
      for (const b of world.boxes) {
        if (!b.solid) continue;
        if (ax < b.min.x || ax > b.max.x || az < b.min.z || az > b.max.z) continue;
        if (b.min.y > s.pos.y + 0.45 && b.min.y < s.pos.y + C.STAND_HEIGHT - 0.1 && b.max.y > s.pos.y + 0.45) {
          return true;
        }
      }
    }
    return false;
  };
  const onPlatform = (pId: string): boolean => {
    const p = platform(pId);
    return s.grounded &&
      s.pos.x > p.cx - p.sx / 2 - 0.4 && s.pos.x < p.cx + p.sx / 2 + 0.4 &&
      s.pos.z > p.cz - p.sz / 2 - 0.4 && s.pos.z < p.cz + p.sz / 2 + 0.4 &&
      Math.abs(s.pos.y - p.top) < 0.7;
  };

  let targetIdx = 1;
  let respawns = 0;
  let lastProgressTick = 0;
  let finished = false;
  let furthest = 0;
  const maxTicks = 120 * 160; // 160 seconds budget
  let tick = 0;

  for (; tick < maxTicks && !finished; tick++) {
    const target = PLATFORMS[targetIdx];
    const prevId = PLATFORMS[targetIdx - 1].id;
    const segKey = `${prevId}>${target.id}`;
    const lane = wallLaneX(segKey);
    const aimX = lane !== null ? lane : target.cx;
    const yaw = Math.atan2(-(aimX - s.pos.x), -(target.cz - s.pos.z));

    const inp = blankInput();
    inp.forward = true;
    inp.sprint = true;
    inp.yaw = yaw;

    if (lane !== null) {
      // Hug the red wall: strafe toward the lane; don't jump (would disable the
      // wall-run attach), just run off the edge beside the wall.
      const ex = lane - s.pos.x;
      if (ex > 0.25) inp.right = true;
      else if (ex < -0.25) inp.left = true;
    } else if (s.grounded && edgeAhead(yaw)) {
      inp.jumpPressed = true; inp.jumpHeld = true;
    }
    if (s.grounded && barAhead(yaw)) { inp.slidePressed = true; inp.slideHeld = true; }

    physics.step(s, inp, world, C.FIXED_DT);

    // fell → respawn at last checkpoint (like the real game)
    if (s.pos.y < C.KILL_Y) {
      // find the latest checkpoint already passed (by z)
      let cp = CHECKPOINTS[0];
      for (const c of CHECKPOINTS) if (c.triggerZ !== Infinity && s.pos.z <= c.triggerZ + 2) cp = c;
      // choose by furthest target reached instead, more reliable:
      const reachedCp = CHECKPOINTS.filter((c) => c.index <= sectionForPlatform(furthest)).pop() ?? CHECKPOINTS[0];
      const use = reachedCp;
      respawnState(s, use.respawn.x, use.respawn.y + 0.05, use.respawn.z);
      respawns++;
      // reset target to the platform at/after the respawn
      targetIdx = Math.max(1, platformIndexForZ(use.respawn.z));
      lastProgressTick = tick;
      if (respawns > 30) break; // clearly stuck
      continue;
    }

    if (onPlatform(target.id)) {
      furthest = Math.max(furthest, targetIdx);
      if (targetIdx < PLATFORMS.length - 1) {
        targetIdx++;
        lastProgressTick = tick;
      }
    }

    // reached the finish trigger on the last platform
    if (s.pos.z < FINISH.z && Math.abs(s.pos.x - FINISH.x) < FINISH.halfWidth && s.grounded) {
      finished = true;
      furthest = PLATFORMS.length - 1;
    }

    if (tick - lastProgressTick > 120 * 8) {
      console.log(`  [stuck] target=${target.id} pos=(${s.pos.x.toFixed(1)},${s.pos.y.toFixed(1)},${s.pos.z.toFixed(1)}) ` +
        `mode=${s.mode} grounded=${s.grounded} spd=${Math.hypot(s.vel.x, s.vel.z).toFixed(1)}`);
      break; // stuck for 8s
    }
  }

  function sectionForPlatform(idx: number): number {
    // Map a platform index to the checkpoint/section index guarding it.
    const id = PLATFORMS[Math.max(0, Math.min(idx, PLATFORMS.length - 1))].id;
    const z = platform(id).cz;
    let sec = 0;
    for (const c of CHECKPOINTS) if (c.triggerZ === Infinity || z <= c.triggerZ) sec = c.index;
    return sec;
  }
  function platformIndexForZ(z: number): number {
    let best = 1;
    for (let i = 1; i < PLATFORMS.length; i++) if (PLATFORMS[i].cz >= z - 2) best = i;
    return Math.min(best, PLATFORMS.length - 1);
  }

  const secs = (tick / 120).toFixed(1);
  console.log(`  autopilot reached ${PLATFORMS[furthest].id}/${PLATFORMS[PLATFORMS.length - 1].id}, ` +
    `respawns=${respawns}, finished=${finished} in ~${secs}s sim`);
  check('autopilot completes the course', finished,
    `furthest=${PLATFORMS[furthest].id} respawns=${respawns}`);
  check('autopilot needs few respawns', respawns <= 6, `respawns=${respawns}`);
}

/* ---------------------------------------------------------------- summary */
console.log(`\n${failures === 0 ? '✓ ALL PASSED' : '✗ FAILURES'}: ${passes} passed, ${failures} failed`);
if (failures > 0) throw new Error(`${failures} test(s) failed`);
