/**
 * Records the scripted full-level run of tests/route.ts as one input frame per simulation
 * step, for the browser replay in tools/browser-check.mjs (window.__rf.replay under ?debug=1).
 *
 * The bot is closed-loop (it steers by looking at the player's position), so it cannot run in
 * the page as-is. Recording its inputs and yaw per step is enough: the simulation is
 * deterministic on a fixed 1/120 s step, so the same frames give the same run in the browser.
 *
 *   node tools/record-bot.mjs        prints a summary (nothing is written to disk)
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Frame layout and button bits must match ReplayFrame / REPLAY_BUTTONS in src/game/Game.ts. */
const BITS = { sprint: 1, jumpHeld: 2, jumpPressed: 4, slideHeld: 8, slidePressed: 16, interactPressed: 32 };

export async function recordBotRun() {
  // Vite is only used to load the TypeScript test helpers in Node; it does not listen on a port.
  const vite = await createServer({
    root: ROOT,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { Bot } = await vite.ssrLoadModule('/tests/bot.ts');
    const route = await vite.ssrLoadModule('/tests/route.ts');
    route.resetSloppy();
    const bot = new Bot(route.world, route.data);
    const frames = [];
    const marks = {};
    const realStep = bot.player.step.bind(bot.player);
    bot.player.step = (dt, input) => {
      const bits =
        (input.sprint ? BITS.sprint : 0) |
        (input.jumpHeld ? BITS.jumpHeld : 0) |
        (input.jumpPressed ? BITS.jumpPressed : 0) |
        (input.slideHeld ? BITS.slideHeld : 0) |
        (input.slidePressed ? BITS.slidePressed : 0) |
        (input.interactPressed ? BITS.interactPressed : 0);
      frames.push([input.moveX, input.moveZ, bits, bot.player.snapshot.yaw]);
      realStep(dt, input);
    };
    // Frame indices of a few moments worth a screenshot.
    const mark = (name, offset = 0) => { if (!(name in marks)) marks[name] = frames.length + offset; };
    bot.player.on('wallRunStart', () => mark(`wallrun${bot.counts.wallRunStart}`, 30));
    bot.player.on('vault', () => mark(`vault${bot.counts.vault}`, 12));
    bot.player.on('slideStart', () => mark(`slide${bot.counts.slideStart}`, 20));
    bot.player.on('jump', () => mark(`jump${bot.counts.jump}`, 6));
    const sections = [];
    for (const section of route.SECTIONS) {
      const start = bot.time;
      section.run(bot);
      sections.push({ name: section.name, seconds: bot.time - start });
    }
    if (!bot.finished) throw new Error('the recorded bot run did not reach the finish');
    return {
      frames,
      marks,
      sections,
      finishTime: bot.finishTime,
      checkpoints: bot.reached.slice(),
      counts: { ...bot.counts },
    };
  } finally {
    await vite.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const run = await recordBotRun();
  console.log(`${run.frames.length} frames, finish at ${run.finishTime.toFixed(2)} s, checkpoints ${run.checkpoints.join(' ')}`);
  for (const s of run.sections) console.log(`  ${s.name.padEnd(18)} ${s.seconds.toFixed(2)} s`);
  console.log(' ', JSON.stringify(run.counts));
  process.exit(0);
}
