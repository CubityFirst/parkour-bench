/**
 * Course test: a scripted bot runs the whole level with the real controller and must
 * reach the finish without falling.
 */
import { Bot, Sim } from './sim.ts';
import type { RunReport } from './sim.ts';
import { ROUTE } from './route.ts';
import { FIXED_DT } from '../src/player/Tuning.ts';
import { formatTime } from '../src/core/math.ts';

export function runCourse(verbose = false, turnRate = 9.5): RunReport {
  const sim = new Sim();
  sim.verbose = verbose;
  const bot = new Bot(sim, ROUTE);
  bot.turnRate = turnRate;
  const limit = 240 / FIXED_DT;
  for (let i = 0; i < limit && !sim.finished; i++) {
    bot.tick();
    sim.step();
    if (sim.falls > 0) break; // the intended route must be clean
    if (bot.stuck) {
      const b = sim.player.body;
      sim.log.push(`STUCK at (${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)}) step ${bot.index} state=${sim.player.state}`);
      break;
    }
  }
  return sim.report();
}

export function testCourse(): void {
  const verbose = process.argv.includes('--verbose');
  const r = runCourse(verbose);
  if (verbose || !r.finished || r.falls > 0 || r.penetrations > 0) for (const line of r.log) console.log('   ', line);
  console.log(
    `    result: finished=${r.finished} time=${formatTime(r.time)} falls=${r.falls} ` +
      `penetrations=${r.penetrations} maxSpeed=${r.maxSpeed.toFixed(2)} m/s`,
  );
  console.log('    events:', JSON.stringify(r.events));
  if (!r.finished) throw new Error('bot did not reach the finish');
  if (r.falls !== 0) throw new Error(`bot fell ${r.falls} time(s)`);
  if (r.penetrations !== 0) throw new Error(`${r.penetrations} penetration(s) detected`);
  if (r.splits.length !== 9) throw new Error(`expected 9 checkpoints, saw ${r.splits.length}`);
  if (r.time < 55 || r.time > 120) throw new Error(`run time ${r.time.toFixed(1)}s outside the expected window`);
  for (const key of ['vault', 'slideStart', 'wallRunStart', 'wallJump', 'mantle', 'zipStart']) {
    if (!r.events[key]) throw new Error(`route never triggered "${key}"`);
  }
}
