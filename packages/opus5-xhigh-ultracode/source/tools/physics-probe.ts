/**
 * Physics integrity probe - the invariants from brief section 11 that the
 * route check cannot see, because it always drives the simulation at exactly
 * one fixed step per iteration.
 *
 * 1. Low tunnels: standing up or jumping inside a duct must never grow the
 *    collider into the ceiling, and the vertical solver must never resolve a
 *    penetration by teleporting the body onto a box above the feet or by
 *    pushing the feet below the floor they started on.
 * 2. Frame-rate independence: a jump tap must register at every display rate,
 *    including rates faster than the 120 Hz fixed step, where some rendered
 *    frames advance the simulation by zero steps.
 */
import { CollisionWorld, SURF } from '../src/world/CollisionWorld.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { createInput, type PlayerEvent } from '../src/player/PlayerState.ts';
import { CFG, FIXED_STEP } from '../src/player/PlayerConfig.ts';

const world = new CollisionWorld();
// A roof slab, and a duct over it with exactly the level's 1.15 m clearance.
world.add({ minX: 230, maxX: 280, minY: 0, maxY: 55, minZ: -21, maxZ: 1, flags: SURF.SOLID, id: 0 });
world.add({ minX: 245, maxX: 247, minY: 56.15, maxY: 57, minZ: -21, maxZ: 1, flags: SURF.SOLID, id: 0 });
world.build();

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ' -> ' + detail}`);
  if (!ok) failures++;
}

/** Run a low-tunnel scenario and report the worst excursion of the feet. */
function scenario(name: string, startX: number, holdSlide: boolean, pressJump: boolean) {
  const controller = new PlayerController(world);
  controller.setSpawn(startX, 55, -10, 0);
  controller.respawn(true);
  const state = controller.state;
  state.height = CFG.crouchHeight;

  const input = createInput();
  input.yaw = 0;
  input.forward = 1;
  input.slideHeld = holdSlide;

  let minY = Infinity;
  let maxY = -Infinity;
  let maxInset = 0;
  const hits: ReturnType<typeof world.query> = [];
  const events: PlayerEvent[] = [];

  for (let i = 0; i < 240; i++) {
    input.jumpPressed = pressJump && i === 2;
    input.jumpHeld = pressJump && i >= 2 && i < 14;
    controller.fixedStep(FIXED_STEP, input);
    controller.drainEvents(events);

    minY = Math.min(minY, state.pos.y);
    maxY = Math.max(maxY, state.pos.y);
    // How deeply the collider is buried inside any solid box.
    world.query(
      state.pos.x - CFG.radius, state.pos.y + 1e-3, state.pos.z - CFG.radius,
      state.pos.x + CFG.radius, state.pos.y + state.height - 1e-3, state.pos.z + CFG.radius,
      hits,
    );
    for (const b of hits) {
      if (!(b.flags & SURF.SOLID)) continue;
      const overlap = Math.min(b.maxY, state.pos.y + state.height) - Math.max(b.minY, state.pos.y);
      if (overlap > maxInset) maxInset = overlap;
    }
  }

  console.log(`\n${name}`);
  console.log(`  feet y: min ${minY.toFixed(3)}  max ${maxY.toFixed(3)}  deepest overlap ${maxInset.toFixed(3)} m`);
  check(`${name}: never sinks below the roof`, minY > 54.95, `feet reached y=${minY.toFixed(3)} (roof is 55)`);
  check(`${name}: never teleports onto the duct`, maxY < 56.0, `feet reached y=${maxY.toFixed(3)} (duct top is 57)`);
  check(`${name}: never intersects solid geometry`, maxInset < 0.02, `buried ${maxInset.toFixed(3)} m`);
}

console.log('ceiling / low-tunnel integrity probe');
scenario('jump while crouched under a duct', 245.9, false, true);
scenario('crouch-walk through, no jump', 243.0, true, false);
scenario('release crouch under the duct', 245.9, false, false);

// ---------------------------------------------------------------------------
// 2. Frame-rate independence of edge-triggered input.
//
// Reproduces Game.frame()'s accumulator loop exactly: a rendered frame may run
// zero, one or several fixed steps, and a key press that arrives during a
// zero-step frame must still be buffered rather than discarded.
// ---------------------------------------------------------------------------
function jumpAtRate(hz: number, pressOnFrame: number): { jumped: boolean; apex: number } {
  const flat = new CollisionWorld();
  flat.add({ minX: -50, maxX: 50, minY: 0, maxY: 10, minZ: -50, maxZ: 50, flags: SURF.SOLID, id: 0 });
  flat.build();

  const controller = new PlayerController(flat);
  controller.setSpawn(0, 10, 0, 0);
  controller.respawn(true);

  const input = createInput();
  input.yaw = 0;

  const events: PlayerEvent[] = [];
  const frameDt = 1 / hz;
  let accumulator = 0;
  let apex = 10;

  for (let f = 0; f < Math.ceil(hz * 2); f++) {
    // The key press arrives between two rendered frames, exactly as a DOM
    // event would, and is held for the next ~0.1 s.
    if (f === pressOnFrame) input.jumpPressed = true;
    input.jumpHeld = f >= pressOnFrame && f < pressOnFrame + Math.ceil(hz * 0.1);

    accumulator += frameDt;
    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < 10) {
      controller.fixedStep(FIXED_STEP, input);
      controller.drainEvents(events);
      accumulator -= FIXED_STEP;
      steps++;
    }
    // Game.frame() only consumes edge flags once the simulation has seen them.
    if (steps > 0) input.jumpPressed = false;
    apex = Math.max(apex, controller.state.pos.y);
  }
  return { jumped: apex > 10.2, apex: apex - 10 };
}

console.log('\nframe-rate independence of edge-triggered input');
const heights: number[] = [];
for (const hz of [30, 60, 75, 90, 120, 144, 165, 240, 360]) {
  // Try every press offset within one simulation step: at high refresh rates
  // some of these land on frames that advance the simulation by zero steps.
  let worst = Infinity;
  let missed = 0;
  for (let offset = 0; offset < 12; offset++) {
    const r = jumpAtRate(hz, 5 + offset);
    if (!r.jumped) missed++;
    worst = Math.min(worst, r.apex);
  }
  heights.push(worst);
  check(
    `${String(hz).padStart(3)} Hz: every jump tap registers (apex ${worst.toFixed(3)} m)`,
    missed === 0,
    `${missed}/12 taps were dropped`,
  );
}
const spread = Math.max(...heights) - Math.min(...heights);
check(
  `jump height is frame-rate independent (spread ${(spread * 100).toFixed(1)} cm)`,
  spread < 0.05,
  `apex varies by ${(spread * 100).toFixed(1)} cm across 30-360 Hz`,
);

console.log(failures === 0
  ? '\nPASS - collider integrity and frame-rate independence hold.'
  : `\nFAIL - ${failures} integrity check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
