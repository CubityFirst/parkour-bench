/**
 * End-to-end check in isolated headless Chrome. `npm run test:browser`.
 * Screenshots land in .tmp/shots/.
 */
import assert from 'node:assert/strict';
import { openGame, sleep } from './browser-harness.mjs';

const game = await openGame();
const { page } = game;
const results = [];

async function step(name, check) {
  await check();
  results.push(name);
  console.log(`ok  ${name}`);
}

/** Reads a snapshot of the live game. */
const state = () =>
  page.evaluate(() => {
    const { screen, run } = window.__game;
    const p = run.player;
    return {
      screen,
      time: run.time,
      state: p.state,
      height: p.height,
      speed: p.horizontalSpeed,
      x: p.pos.x,
      y: p.pos.y,
      z: p.pos.z,
      yaw: p.yaw,
      falls: run.falls,
      finished: run.finished,
    };
  });

const visible = (selector) =>
  page.$eval(selector, (el) => !el.closest('[hidden]') && el.getClientRects().length > 0);

try {
  await step('title screen offers start, controls and settings', async () => {
    await sleep(1200);
    assert.equal((await state()).screen, 'title');
    assert.ok(await visible('button[data-action="start"]'));
    assert.ok(await visible('#screen-title [data-set="sensitivity"]'));
    assert.ok(await visible('#screen-title [data-set="reducedMotion"]'));
    await game.shot('e2e-title');
    await page.click('#screen-title button[data-action="controls"]');
    assert.ok(await visible('#screen-controls .keys'));
    await game.shot('e2e-controls');
    await page.click('button[data-action="back"]');
    assert.ok(await visible('#screen-title h1'));
  });

  await step('start captures the (simulated) pointer and shows the HUD', async () => {
    await page.click('button[data-action="start"]');
    await sleep(500);
    assert.equal((await state()).screen, 'playing');
    assert.ok(await visible('#hud-timer'));
    assert.equal((await state()).time, 0, 'the clock waits for the first move');
  });

  await step('keyboard sprints, jumps and slides; mouse turns', async () => {
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    await sleep(900);
    let now = await state();
    assert.ok(now.speed > 7 && now.z < 4, `sprinting, speed ${now.speed}`);
    await page.keyboard.down('Space');
    await sleep(150);
    assert.equal((await state()).state, 'air');
    await page.keyboard.up('Space');
    await sleep(600);
    await page.keyboard.down('KeyC');
    await sleep(150);
    now = await state();
    assert.equal(now.state, 'slide');
    assert.ok(now.height < 1);
    await game.shot('e2e-slide');
    await page.keyboard.up('KeyC');
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 200 })));
    await sleep(200);
    assert.ok(Math.abs((await state()).yaw + 0.44) < 0.01);
  });

  await step('Esc pauses the clock and Resume continues', async () => {
    await page.keyboard.press('Escape');
    await sleep(200);
    const paused = await state();
    assert.equal(paused.screen, 'paused');
    await sleep(500);
    assert.equal((await state()).time, paused.time);
    await game.shot('e2e-pause');
    await page.click('button[data-action="resume"]');
    await sleep(300);
    assert.equal((await state()).screen, 'playing');
  });

  await step('R restarts from the checkpoint', async () => {
    await page.keyboard.press('KeyR');
    await sleep(300);
    const now = await state();
    assert.ok(Math.abs(now.z - 7) < 0.01 && now.speed === 0);
  });

  await step('a full run reaches the finish screen', async () => {
    await page.click('#view');
    await page.keyboard.press('Escape');
    await sleep(200);
    await page.click('button[data-action="restart"]');
    await sleep(300);
    await page.evaluate(async () => {
      const { Bot } = await import('/tests/bot.ts');
      const live = window.__game;
      const bot = new Bot();
      const read = live.input.read.bind(live.input);
      live.input.read = () => {
        read();
        return bot.input(live.run.player, 1 / 120);
      };
      window.__restoreInput = () => (live.input.read = read);
      window.__frames = [];
      let last = performance.now();
      const count = (now) => {
        window.__frames.push(now - last);
        last = now;
        if (live.screen === 'playing') requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    });

    const wanted = new Map([
      ['wallrun', 'e2e-wallrun'],
      ['vault', 'e2e-vault'],
      ['mantle', 'e2e-mantle'],
      ['zip', 'e2e-zip'],
      ['slide', 'e2e-slide-duct'],
      ['air', 'e2e-jump'],
    ]);
    const deadline = Date.now() + 150000;
    while (Date.now() < deadline) {
      const now = await state();
      if (now.screen === 'finished') break;
      const name = wanted.get(now.state);
      // Wait until the move is properly under way before the picture.
      if (name && (now.state !== 'air' || now.z < -46) && (now.state !== 'slide' || now.z < -100)) {
        wanted.delete(now.state);
        await sleep(now.state === 'zip' ? 900 : now.state === 'wallrun' ? 450 : 90);
        await game.shot(name);
      }
      assert.equal(now.falls, 0, `fell at ${now.x.toFixed(1)}, ${now.y.toFixed(1)}, ${now.z.toFixed(1)}`);
      await sleep(40);
    }
    const done = await state();
    assert.equal(done.screen, 'finished');
    await page.evaluate(() => window.__restoreInput());
    const frames = await page.evaluate(() => {
      const sorted = [...window.__frames].sort((a, b) => a - b);
      return {
        count: sorted.length,
        median: sorted[Math.floor(sorted.length / 2)],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        ratio: window.__game.renderer.getPixelRatio(),
      };
    });
    console.log(`    run ${done.time.toFixed(2)} s; frame median ${frames.median.toFixed(1)} ms, p95 ${frames.p95.toFixed(1)} ms, pixel ratio ${frames.ratio}`);
    await sleep(300);
    assert.equal(await page.$eval('#screen-finish h2', (el) => el.textContent), 'Level Complete');
    assert.match(await page.$eval('#finish-time', (el) => el.textContent), /^\d:\d\d\.\d\d$/);
    const best = await page.evaluate(() => Number(localStorage.getItem('vermilion-line.best')));
    assert.ok(Math.abs(best - done.time) < 1e-6, 'best time saved locally');
    await game.shot('e2e-finish');
  });

  await step('Restart on the finish screen starts a clean run', async () => {
    await page.click('#screen-finish button[data-action="restart"]');
    await sleep(400);
    const now = await state();
    assert.equal(now.screen, 'playing');
    assert.equal(now.time, 0);
    assert.equal(now.finished, false);
    assert.ok(Math.abs(now.z - 7) < 0.01);
  });

  await step('reduced motion and fast graphics apply and persist', async () => {
    await page.keyboard.press('Escape');
    await sleep(200);
    await page.select('#screen-pause [data-set="reducedMotion"]', 'true');
    await page.select('#screen-pause [data-set="highQuality"]', 'false');
    await page.click('button[data-action="resume"]');
    await sleep(500);
    await game.shot('e2e-fast-graphics');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vermilion-line.settings')));
    assert.equal(saved.reducedMotion, true);
    assert.equal(saved.highQuality, false);
  });

  assert.deepEqual(game.problems, [], 'no console errors or warnings');
  console.log(`\n${results.length} browser checks passed`);
} catch (error) {
  await game.shot('e2e-failure').catch(() => {});
  console.error(error);
  console.error(game.problems.join('\n'));
  process.exitCode = 1;
} finally {
  await game.close();
}
