/**
 * Robustness: the course has to survive players who are not a perfect script, and the
 * collision code has to survive players who mash every key.
 */
import { Bot, Sim } from './sim.ts';
import type { BotAction } from './sim.ts';
import { ROUTE, ROUTE_START } from './route.ts';
import { FIXED_DT, TUNING } from '../src/player/Tuning.ts';
import { mulberry32 } from '../src/core/math.ts';
import { assert } from './rig.ts';

interface Attempt {
  finished: boolean;
  falls: number;
  penetrations: number;
  time: number;
  where: string;
}

function attempt(setup: (bot: Bot) => void, checkpoint = 0): Attempt {
  const sim = new Sim();
  if (checkpoint > 0) sim.startAt(checkpoint);
  const bot = new Bot(sim, ROUTE);
  bot.restartFrom(ROUTE_START[checkpoint]);
  setup(bot);
  let where = '';
  const limit = 200 / FIXED_DT;
  for (let i = 0; i < limit && !sim.finished && sim.falls === 0; i++) {
    bot.tick();
    sim.step();
    if (bot.stuck) {
      where = `stuck at route step ${bot.index}`;
      break;
    }
  }
  if (sim.falls > 0) where = `fell at route step ${bot.index}`;
  return { finished: sim.finished, falls: sim.falls, penetrations: sim.penetrations, time: sim.time, where };
}

function expectClean(name: string, setup: (bot: Bot) => void, checkpoint = 0): void {
  const r = attempt(setup, checkpoint);
  assert(r.penetrations === 0, `${name}: ${r.penetrations} penetration(s)`);
  assert(r.finished && r.falls === 0, `${name}: did not finish cleanly (${r.where || 'ran out of time'})`);
}

/** The route still works when every input is early, late, slow or missing. */
export function testSloppyPlayers(): void {
  expectClean('slow mouse', (b) => {
    b.turnRate = 3.5;
  });
  for (const lead of [0.5, 1.0, 1.5]) {
    expectClean(`inputs ${lead} m early`, (b) => {
      b.lead = lead;
    });
  }
  for (const lead of [0.3, 0.6, 0.9]) {
    expectClean(`inputs ${lead} m late`, (b) => {
      b.lead = -lead;
    });
  }
  expectClean('early inputs and a slow mouse', (b) => {
    b.lead = 1.5;
    b.turnRate = 4;
  });
  expectClean('late inputs and a slow mouse', (b) => {
    b.lead = -0.9;
    b.turnRate = 4;
  });
  expectClean('never wall jumps', (b) => {
    b.skip.add('walljump' as BotAction);
  });
  for (const hold of [0.05, 0.08, 0.12, 0.2]) {
    expectClean(`jump key held for only ${hold} s`, (b) => {
      b.jumpHoldTime = hold;
    });
  }
}

/** After a respawn the player starts from a standstill with no flow: still completable. */
export function testEveryCheckpointRestart(): void {
  for (let cp = 1; cp < ROUTE_START.length; cp++) {
    expectClean(`standing start at checkpoint ${cp}`, () => {}, cp);
    expectClean(`standing start at checkpoint ${cp}, late inputs`, (b) => {
      b.lead = -0.6;
    }, cp);
    expectClean(`standing start at checkpoint ${cp}, no wall jump`, (b) => {
      b.skip.add('walljump' as BotAction);
    }, cp);
  }
}

/**
 * Random input from every checkpoint. Whatever the player does, the body must never end
 * up inside geometry, numbers must stay finite and speeds must stay bounded.
 */
export function testFuzz(): void {
  const sim = new Sim();
  const rand = mulberry32(0xc0ffee);
  const p = sim.player;
  const input = sim.input;
  const checkpoints = sim.level.checkpoints.length;
  const episodes = 28;
  const seconds = 9;
  let steps = 0;
  let maxH = 0;
  let moved = 0;

  for (let cp = 0; cp < checkpoints; cp++) {
    for (let ep = 0; ep < episodes; ep++) {
      sim.startAt(cp);
      input.yaw = sim.tracker.active.spawnYaw + (rand() - 0.5) * 1.4;
      let yawRate = 0;
      let jumpHold = 0;
      let crouchHold = 0;
      const startX = p.body.x;
      const startZ = p.body.z;
      // Some episodes mostly run forward (to reach interesting places), some thrash.
      const forwardBias = ep % 3 === 0 ? 0.55 : 0.92;
      for (let i = 0; i < seconds / FIXED_DT; i++) {
        if (i % 14 === 0) {
          input.moveZ = rand() < forwardBias ? 1 : rand() < 0.5 ? -1 : 0;
          input.moveX = rand() < 0.25 ? (rand() < 0.5 ? -1 : 1) : 0;
          input.sprint = rand() < 0.85;
          yawRate = rand() < 0.5 ? 0 : (rand() - 0.5) * 7;
        }
        input.yaw += yawRate * FIXED_DT;
        if (rand() < 0.012) {
          input.jumpPressed = true;
          jumpHold = rand() * 0.45;
        }
        if (rand() < 0.008) {
          input.crouchPressed = true;
          crouchHold = rand() * 0.9;
        }
        if (rand() < 0.012) input.interactPressed = true;
        jumpHold -= FIXED_DT;
        crouchHold -= FIXED_DT;
        input.jumpHeld = jumpHold > 0;
        input.crouchHeld = crouchHold > 0;

        sim.step();
        steps++;
        const b = p.body;
        const h = Math.hypot(b.vx, b.vz);
        if (h > maxH) maxH = h;
        if (h > 19 || Math.abs(b.vy) > TUNING.maxFallSpeed + 1) {
          throw new Error(`speed out of bounds (${h.toFixed(1)}, ${b.vy.toFixed(1)}) in state ${p.state} at (${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)})`);
        }
        if (b.height !== TUNING.heightStand && b.height !== TUNING.heightCrouch) throw new Error(`odd collider height ${b.height}`);
        if (p.flow < 0 || p.flow > 1) throw new Error(`flow out of range: ${p.flow}`);
      }
      if (Math.hypot(p.body.x - startX, p.body.z - startZ) > 3) moved++;
    }
  }
  for (const line of sim.log) if (line.startsWith('PENETRATION')) console.log('   ', line);
  assert(sim.penetrations === 0, `${sim.penetrations} penetration(s) in ${steps} fuzz steps`);
  assert(moved > checkpoints * episodes * 0.8, 'fuzz episodes should actually move around');
  assert(maxH > 9.5, `fuzz should reach sprint speeds somewhere (max ${maxH.toFixed(1)})`);
}

/** The same input replayed gives the same run: no hidden state, no randomness. */
export function testDeterminism(): void {
  const a = attempt(() => {});
  const b = attempt(() => {});
  assert(a.finished && b.finished, 'both runs finish');
  assert(a.time === b.time, `runs differ: ${a.time} vs ${b.time}`);
}
