/**
 * Headless simulation checks for the movement system and the level layout.
 *
 * No browser and no rendering: the real PlayerController and CollisionWorld run on
 * the real level geometry at the fixed physics step, driven by scripted input.
 * Run with `npm run test:sim`. Throws (non-zero exit) if any check fails.
 */
import * as THREE from 'three';
import { FIXED_DT, KILL_PLANE_Y, PLAYER_STAND_HEIGHT, SPRINT_SPEED } from '../src/config';
import type { InputSample } from '../src/types';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { CheckpointTracker } from '../src/world/Checkpoints';
import { buildLevel } from '../src/world/Level';
import { PlayerController } from '../src/player/PlayerController';

// The level builder asks the DOM for a speckle texture. Headless there is no 2D
// context, so a stub that returns null is enough; the texture is simply left blank.
const globals = globalThis as unknown as { document?: unknown };
globals.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => null }) };

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------

let total = 0;
const failures: string[] = [];

function check(name: string, ok: boolean, detail: string): void {
  total++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  [${detail}]`);
  if (!ok) failures.push(name);
}

const f2 = (n: number): string => (Number.isFinite(n) ? n.toFixed(2) : String(n));

function input(p: Partial<InputSample> = {}): InputSample {
  return {
    forward: 0, strafe: 0, sprintHeld: false, slideHeld: false, slidePressed: false,
    jumpHeld: false, jumpPressed: false, vaultPressed: false, ...p,
  };
}
const sprintForward = (): InputSample => input({ forward: 1, sprintHeld: true });
const walkForward = (): InputSample => input({ forward: 1 });

interface Tally { jumped: boolean; wallRun: boolean; slide: boolean; climb: string | null }
type Script = (c: PlayerController, t: number) => InputSample;

/** Steps the controller at the fixed rate with one scripted input per step. */
function drive(c: PlayerController, seconds: number, script: Script, until?: (c: PlayerController) => boolean): Tally {
  const tally: Tally = { jumped: false, wallRun: false, slide: false, climb: null };
  const steps = Math.round(seconds / FIXED_DT);
  for (let i = 0; i < steps; i++) {
    c.update(FIXED_DT, script(c, i * FIXED_DT), 0);
    const e = c.drainEvents();
    if (e.jumped || e.wallJumped) tally.jumped = true;
    if (e.wallRunStarted) tally.wallRun = true;
    if (e.slideStarted) tally.slide = true;
    if (e.climbStarted) tally.climb = e.climbStarted;
    if ((until && until(c)) || c.body.pos.y < KILL_PLANE_Y) break;
  }
  return tally;
}

// ---------------------------------------------------------------------------
// Level
// ---------------------------------------------------------------------------

const world = new CollisionWorld();
const level = buildLevel(new THREE.Scene(), world);

// ---------------------------------------------------------------------------
// Sprint and jump reach across each gap
// ---------------------------------------------------------------------------

interface Gap { name: string; runZ: number; nearTop: number; edgeZ: number; farMinZ: number }

interface JumpResult { far: boolean; wallRun: boolean; speedAfter: number; climb: string | null }

/**
 * Sprints from `runZ`, takes off `offset` metres before the near edge (negative = after it),
 * and holds jump until landing. `far` is true when the body lands on the roof whose
 * minimum z is `farMinZ`, i.e. the far side of the gap.
 */
function sprintJump(g: Gap, offset: number, x: number): JumpResult {
  const c = new PlayerController(world, { x, y: g.nearTop, z: g.runZ });
  let tookOff = false;
  const script: Script = (cc) => {
    if (tookOff) return input({ forward: 1, sprintHeld: true, jumpHeld: true });
    if (cc.body.pos.z > g.edgeZ + offset) return sprintForward();
    tookOff = true;
    return input({ forward: 1, sprintHeld: true, jumpPressed: true, jumpHeld: true });
  };
  const tally = drive(c, 4, script, (cc) => tookOff && (cc.isGrounded || cc.body.pos.y < -4));
  const b = c.body;
  return {
    far: b.grounded && b.ground !== null && b.ground.min.z === g.farMinZ,
    wallRun: tally.wallRun,
    speedAfter: c.horizontalSpeed,
    climb: tally.climb,
  };
}

// Takeoff offsets from -0.25 m to 4.0 m before the near edge, in 0.25 m steps.
const OFFSETS = Array.from({ length: 18 }, (_, i) => -0.25 + i * 0.25);

const GAPS: Gap[] = [
  { name: 'Gap 1 (5 m, tutorial)', runZ: -12, nearTop: 0, edgeZ: -24, farMinZ: -40 },
  { name: 'Gap 2 (5 m, up 0.9 m)', runZ: -31, nearTop: 0, edgeZ: -40, farMinZ: -53 },
  { name: 'Gap 3 (5.5 m, down 0.9 m)', runZ: -47, nearTop: 0.9, edgeZ: -53, farMinZ: -66 },
  { name: 'Gap 4 (6 m)', runZ: -60, nearTop: 0, edgeZ: -66, farMinZ: -102 },
  { name: 'Gap 6 (5.5 m, down 1.0 m off the deck)', runZ: -146.5, nearTop: 1.6, edgeZ: -150, farMinZ: -162 },
  { name: 'Gap 7 (4.5 m, up 0.6 m)', runZ: -157, nearTop: 0.6, edgeZ: -162, farMinZ: -172 },
  { name: 'Gap 8 (5 m, down 0.6 m)', runZ: -168, nearTop: 1.2, edgeZ: -172, farMinZ: -183 },
  { name: 'Gap 9 (5 m, down 0.6 m)', runZ: -178, nearTop: 0.6, edgeZ: -183, farMinZ: -200 },
];

for (const g of GAPS) {
  const reach = OFFSETS.filter((d) => sprintJump(g, d, 0).far);
  const sample = sprintJump(g, 1.0, 0);
  const window = reach.length ? `${f2(reach[0])}..${f2(reach[reach.length - 1])} m` : 'none';
  check(
    `${g.name}: sprint jump lands on the far side with momentum`,
    sample.far && sample.speedAfter > 12,
    `takeoff 1.0 m before edge, landing speed ${f2(sample.speedAfter)} m/s; takeoffs that land: ${window}`,
  );
}

// Gap 5: the 10 m gap cannot be crossed by a plain jump; the red wall is the way across.
const WALL_GAP: Gap = { name: 'Gap 5 (11 m, wall run)', runZ: -98.5, nearTop: 0, edgeZ: -102, farMinZ: -125 };
{
  const plainHits = OFFSETS.map((d) => ({ d, r: sprintJump(WALL_GAP, d, 0) })).filter((h) => h.r.far);
  const detail = plainHits.map((h) => `${f2(h.d)} m (${h.r.climb ?? 'no grab'})`).join(', ') || 'none';
  check('Gap 5: no plain sprint jump (incl. ledge recovery) clears the 11 m gap', plainHits.length === 0, `landing takeoffs: ${detail}`);

  const walled = OFFSETS.filter((d) => {
    const r = sprintJump(WALL_GAP, d, -9.68);
    return r.far && r.wallRun;
  });
  const window = walled.length ? `${f2(walled[0])}..${f2(walled[walled.length - 1])} m` : 'none';
  check('Gap 5: running along the red wall clears it', walled.length > 0, `wall-run takeoffs that land: ${window}`);
}

// ---------------------------------------------------------------------------
// Ground movement
// ---------------------------------------------------------------------------

{
  const c = new PlayerController(world, { x: 0, y: 0, z: 5 });
  drive(c, 0.9, sprintForward);
  check('Sprint reaches top speed on the ground', Math.abs(c.horizontalSpeed - SPRINT_SPEED) < 0.1 && c.isGrounded,
    `${f2(c.horizontalSpeed)} m/s, target ${SPRINT_SPEED}`);
}

{
  const c = new PlayerController(world, { x: 0, y: 0, z: -8.0 });
  drive(c, 0.2, () => input());
  let pressed = false;
  const tally = drive(c, 1.0, () => {
    if (pressed) return input();
    pressed = true;
    return input({ vaultPressed: true });
  });
  check('Crate (0.9 m) is vaulted with E',
    tally.climb === 'vault' && c.body.pos.z < -10.4 && c.isGrounded,
    `climb=${tally.climb} z=${f2(c.body.pos.z)} y=${f2(c.body.pos.y)}`);
}

{
  const c = new PlayerController(world, { x: 0, y: 0, z: -6.0 });
  drive(c, 0.2, () => input());
  let minZ = Infinity;
  drive(c, 1.0, walkForward, (cc) => {
    minZ = Math.min(minZ, cc.body.pos.z);
    return false;
  });
  check('Walking into the crate without E stops at its face', minZ > -8.6 && c.isGrounded,
    `closest centre z=${f2(minZ)} (crate face at -8.6)`);
}

// ---------------------------------------------------------------------------
// Vault and mantle
// ---------------------------------------------------------------------------

{
  const c = new PlayerController(world, { x: 0, y: 0, z: -124.2 });
  drive(c, 0.2, () => input());
  let pressed = false;
  const tally = drive(c, 1.2, () => {
    if (pressed) return input();
    pressed = true;
    return input({ vaultPressed: true });
  });
  check('1.6 m ledge on the raised deck is mantled',
    tally.climb === 'mantle' && Math.abs(c.body.pos.y - 1.6) < 0.03 && c.isGrounded && c.body.pos.z < -125.5,
    `climb=${tally.climb} y=${f2(c.body.pos.y)} z=${f2(c.body.pos.z)}`);
}

{
  // Standing on the deck. (A spawn is airborne by default, and an airborne body
  // beside a ledge 0.6 m above its feet would auto-grab it before E is pressed.)
  const c = new PlayerController(world, { x: 0, y: 1.6, z: -135.2 });
  c.body.grounded = true;
  drive(c, 0.2, () => input());
  let pressed = false;
  const tally = drive(c, 1.2, () => {
    if (pressed) return input();
    pressed = true;
    return input({ vaultPressed: true });
  });
  check('Thin duct (0.6 m above the deck) is vaulted',
    tally.climb === 'vault' && Math.abs(c.body.pos.y - 1.6) < 0.03 && c.isGrounded && c.body.pos.z < -137.5,
    `climb=${tally.climb} y=${f2(c.body.pos.y)} z=${f2(c.body.pos.z)}`);
}

{
  // A 6 m tall wall must not be vaultable, however hard E is pressed.
  const w = new CollisionWorld();
  w.add({ x: -5, y: -1, z: -10 }, { x: 5, y: 0, z: 10 });
  w.add({ x: -5, y: 0, z: -3 }, { x: 5, y: 6, z: -2.4 });
  const c = new PlayerController(w, { x: 0, y: 0, z: -1.6 });
  drive(c, 0.2, () => input());
  let pressed = false;
  const tally = drive(c, 0.8, () => {
    if (pressed) return input();
    pressed = true;
    return input({ vaultPressed: true });
  });
  check('6 m wall cannot be vaulted', tally.climb === null && c.body.pos.z > -2.4,
    `climb=${tally.climb} z=${f2(c.body.pos.z)}`);
}

{
  // Airborne, a ledge 0.3 m above the feet, directly in front: auto-grab.
  const w = new CollisionWorld();
  w.add({ x: -5, y: -5, z: -6 }, { x: 5, y: 0.85, z: -0.6 });
  const c = new PlayerController(w, { x: 0, y: 0.55, z: 0 });
  const tally = drive(c, 1.0, () => input());
  check('Falling beside a ledge 0.3 m above the feet grabs it',
    tally.climb !== null && Math.abs(c.body.pos.y - 0.85) < 0.03 && c.isGrounded,
    `climb=${tally.climb} y=${f2(c.body.pos.y)}`);
}

// ---------------------------------------------------------------------------
// Slide and beams
// ---------------------------------------------------------------------------

{
  // Standing into a beam (1.0 m clearance) must stop the player.
  const c = new PlayerController(world, { x: 0, y: 0, z: -80.5 });
  drive(c, 0.2, () => input());
  let minZ = Infinity;
  drive(c, 1.5, walkForward, (cc) => {
    minZ = Math.min(minZ, cc.body.pos.z);
    return false;
  });
  check('Standing up, the beam stops the player', minZ > -83.5, `closest centre z=${f2(minZ)} (beam face at -83.5)`);
}

{
  // Slide through all three beams on the slide roof.
  const c = new PlayerController(world, { x: 0, y: 0, z: -74 });
  drive(c, 0.2, () => input());
  let sliding = false;
  let minSpeed = Infinity;
  const tally = drive(c, 4, (cc) => {
    if (!sliding) {
      if (cc.body.pos.z > -78) return sprintForward();
      sliding = true;
      return input({ forward: 1, sprintHeld: true, slidePressed: true, slideHeld: true });
    }
    return input({ forward: 1, sprintHeld: true, slideHeld: true });
  }, (cc) => {
    const z = cc.body.pos.z;
    if (z < -82 && z > -98) minSpeed = Math.min(minSpeed, cc.horizontalSpeed);
    return z < -99 || !cc.isGrounded;
  });
  check('Slide passes all three beams without stalling',
    tally.slide && c.body.pos.z < -97 && c.isGrounded && minSpeed > 4,
    `end z=${f2(c.body.pos.z)}, slowest speed under the beams ${f2(minSpeed)} m/s`);
}

{
  // Deck beam (1.0 m clearance over the 1.6 m deck): standing is blocked.
  const c = new PlayerController(world, { x: 0, y: 1.6, z: -141.5 });
  drive(c, 0.2, () => input());
  let minZ = Infinity;
  drive(c, 1.5, walkForward, (cc) => {
    minZ = Math.min(minZ, cc.body.pos.z);
    return false;
  });
  check('Deck beam blocks a standing player', minZ > -144.5, `closest centre z=${f2(minZ)} (beam face at -144.5)`);
}

{
  // Deck beam passed while sliding: the body must get under 1.0 m before the beam.
  const c = new PlayerController(world, { x: 0, y: 1.6, z: -138.5 });
  drive(c, 0.2, () => input());
  let sliding = false;
  let heightAtBeam = Infinity;
  const tally = drive(c, 4, (cc) => {
    if (!sliding) {
      if (cc.body.pos.z > -140.5) return sprintForward();
      sliding = true;
      return input({ forward: 1, sprintHeld: true, slidePressed: true, slideHeld: true });
    }
    return input({ forward: 1, sprintHeld: true, slideHeld: true });
  }, (cc) => {
    const z = cc.body.pos.z;
    if (z < -143.5 && z > -146.5) heightAtBeam = Math.min(heightAtBeam, cc.body.height);
    return z < -147 || !cc.isGrounded;
  });
  check('Deck beam passed while sliding',
    tally.slide && heightAtBeam < 1.0 && c.body.pos.z < -147 && c.isGrounded,
    `height under beam ${f2(heightAtBeam)} m, end z=${f2(c.body.pos.z)}`);
}

{
  // Slide that runs out on the roof stands back up; the sliding flag clears.
  const c = new PlayerController(world, { x: 4, y: 0, z: 8 });
  drive(c, 0.2, () => input());
  let phase = 0; // 0 running up, 1 sliding, 2 standing back up
  const tally = drive(c, 8, (cc) => {
    if (phase === 0) {
      if (cc.body.pos.z > 4) return sprintForward();
      phase = 1;
      return input({ forward: 1, sprintHeld: true, slidePressed: true, slideHeld: true });
    }
    return input();
  }, (cc) => {
    if (phase === 1 && !cc.sliding) phase = 2;
    return phase === 2 && cc.body.height >= PLAYER_STAND_HEIGHT - 0.01;
  });
  check('Slide runs out on the roof and the player stands back up',
    tally.slide && phase === 2 && c.body.pos.z > -24 && c.isGrounded,
    `z=${f2(c.body.pos.z)} height=${f2(c.body.height)}`);
}

{
  // Jump out of a slide.
  const c = new PlayerController(world, { x: 4, y: 0, z: 8 });
  drive(c, 0.2, () => input());
  let phase = 0;
  let slideT = -1;
  const tally = drive(c, 2, (_cc, t) => {
    if (phase === 0) {
      if (c.body.pos.z > 4) return sprintForward();
      phase = 1;
      slideT = t;
      return input({ forward: 1, sprintHeld: true, slidePressed: true, slideHeld: true });
    }
    if (phase === 1 && t - slideT > 0.25) {
      phase = 2;
      return input({ jumpPressed: true, jumpHeld: true });
    }
    return input({ slideHeld: phase === 1 });
  });
  check('Jump out of a slide', tally.slide && tally.jumped && c.body.vel.y >= -0.5, `slide=${tally.slide} jumped=${tally.jumped}`);
}

// ---------------------------------------------------------------------------
// Jump feel
// ---------------------------------------------------------------------------

function apexOfJump(holdSeconds: number): number {
  const c = new PlayerController(world, { x: 0, y: 0, z: 5 });
  drive(c, 0.2, () => input());
  let jumpAt = -1;
  let apex = 0;
  drive(c, 1.5, (_cc, t) => {
    if (jumpAt < 0) {
      if (t < 0.05) return input();
      jumpAt = t;
      return input({ jumpPressed: true, jumpHeld: true });
    }
    return input({ jumpHeld: t - jumpAt < holdSeconds });
  }, (cc) => {
    apex = Math.max(apex, cc.body.pos.y);
    return jumpAt >= 0 && cc.isGrounded;
  });
  return apex;
}

{
  const full = apexOfJump(10);
  const tap = apexOfJump(0.04);
  check('Full jump height matches the physics values (~1.47 m)', full > 1.4 && full < 1.5, `apex ${f2(full)} m`);
  check('Releasing jump early cuts the ascent', tap < full - 0.5, `tap apex ${f2(tap)} m vs full ${f2(full)} m`);
}

function coyoteJumpWorks(delay: number): boolean {
  const c = new PlayerController(world, { x: 0, y: 0, z: -20 });
  drive(c, 0.2, () => input());
  let leftAt = -1;
  let pressed = false;
  const tally = drive(c, 2, (cc, t) => {
    if (leftAt < 0 && !cc.isGrounded) leftAt = t;
    if (leftAt >= 0 && !pressed && t - leftAt >= delay) {
      pressed = true;
      return input({ forward: 1, jumpPressed: true, jumpHeld: true });
    }
    return walkForward();
  });
  return tally.jumped;
}

check('Coyote time: jump still works 0.06 s after leaving the edge', coyoteJumpWorks(0.06), 'delay 0.06 s');
check('Coyote time expires: no jump 0.25 s after leaving the edge', !coyoteJumpWorks(0.25), 'delay 0.25 s');

{
  // Jump pressed 0.05 s before landing should fire on touchdown (jump buffer).
  const c = new PlayerController(world, { x: 0, y: 0.3, z: 5 });
  let pressed = false;
  const tally = drive(c, 0.5, (_cc, t) => {
    if (!pressed && t >= 0.05) {
      pressed = true;
      return input({ jumpPressed: true, jumpHeld: t < 0.4 });
    }
    return input({ jumpHeld: t < 0.4 });
  });
  check('Jump buffer: a press just before landing jumps on touchdown', tally.jumped, `jumped=${tally.jumped}`);
}

// ---------------------------------------------------------------------------
// Collision reliability
// ---------------------------------------------------------------------------

{
  // Max-speed fall onto a 2 cm floor must not tunnel through it.
  const w = new CollisionWorld();
  w.add({ x: -5, y: -0.02, z: -5 }, { x: 5, y: 0, z: 5 });
  const c = new PlayerController(w, { x: 0, y: 60, z: 0 });
  let minVy = 0;
  drive(c, 4, () => input(), (cc) => {
    minVy = Math.min(minVy, cc.body.vel.y);
    return cc.isGrounded;
  });
  check('Max-speed fall lands on a 2 cm floor without tunnelling',
    c.isGrounded && Math.abs(c.body.pos.y) < 1e-3 && minVy <= -41.9,
    `fell at ${f2(minVy)} m/s, rest y=${f2(c.body.pos.y)}`);
}

{
  // Fast horizontal motion into a 5 cm wall must stop at its face.
  const w = new CollisionWorld();
  w.add({ x: 0, y: -2, z: -5 }, { x: 0.05, y: 6, z: 5 });
  const c = new PlayerController(w, { x: -2, y: 1, z: 0 });
  c.body.vel.x = 42;
  drive(c, 0.2, () => input());
  check('42 m/s into a 5 cm wall stops at its face',
    c.body.pos.x + 0.32 <= 1e-3 && c.body.vel.x === 0,
    `max x=${f2(c.body.pos.x + 0.32)} (wall face at 0), vx=${f2(c.body.vel.x)}`);
}

{
  const c = new PlayerController(world, { x: 0, y: 0, z: 5 });
  drive(c, 0.6, sprintForward);
  c.body.vel.y = 3;
  c.respawn({ x: 0, y: 0, z: 6 });
  check('Respawn clears velocity and move state',
    c.body.vel.x === 0 && c.body.vel.y === 0 && c.body.vel.z === 0 && !c.sliding && !c.isWallRunning && !c.isClimbing,
    `vel=(${f2(c.body.vel.x)}, ${f2(c.body.vel.y)}, ${f2(c.body.vel.z)})`);
}

// ---------------------------------------------------------------------------
// Checkpoints
// ---------------------------------------------------------------------------

{
  const tracker = new CheckpointTracker(level.checkpoints);
  const at = (x: number, y: number, z: number) => ({
    min: { x: x - 0.32, y, z: z - 0.32 },
    max: { x: x + 0.32, y: y + 1.8, z: z + 0.32 },
  });
  const reached = tracker.check(at(0, 0.9, -48));
  const back = tracker.check(at(0, 0, 6));
  check('Checkpoints only move forward',
    reached?.name === 'Rooftop jumps' && back === null && tracker.index === 1,
    `reached=${reached?.name ?? 'none'}, back=${back?.name ?? 'none'}, index=${tracker.index}`);
}

{
  const bad: string[] = [];
  for (const cp of level.checkpoints) {
    const f = cp.feet;
    const onTop = world.getBoxes().some((b) =>
      Math.abs(b.max.y - f.y) < 1e-6 && f.x >= b.min.x && f.x <= b.max.x && f.z >= b.min.z && f.z <= b.max.z);
    const clear = !world.overlapsAny({
      min: { x: f.x - 0.32, y: f.y + 0.001, z: f.z - 0.32 },
      max: { x: f.x + 0.32, y: f.y + 1.8, z: f.z + 0.32 },
    });
    if (!onTop || !clear) bad.push(cp.name);
  }
  check('Every checkpoint respawns on a surface with headroom', bad.length === 0,
    bad.length ? `bad: ${bad.join(', ')}` : `${level.checkpoints.length} checkpoints`);
}

// ---------------------------------------------------------------------------

const passed = total - failures.length;
console.log(`\n${passed}/${total} checks passed`);
if (failures.length) throw new Error(`Failed checks: ${failures.join('; ')}`);
