/**
 * Headless browser smoke test for ROOFTOP FLOW.
 *
 * Constraints honored:
 *  - Never takes desktop focus; never captures real mouse/keyboard input.
 *  - Runs Chromium in headless mode with synthesized input only.
 *  - Pointer lock is SIMULATED via an evaluateOnNewDocument patch that
 *    installs before any navigation (the game itself keeps its normal
 *    pointer-lock based controls untouched).
 *  - The game uses no Fullscreen API and no Keyboard Lock API, so nothing
 *    to disable there; the test never requests them either.
 *
 * Skips gracefully (exit 0 with SKIP) when no local Chrome/Edge is found.
 *
 * Usage: npm run test:smoke   (requires a dev server port 5319)
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5319;
const URL_ = `http://127.0.0.1:${PORT}/`;

// ---------------------------------------------------------------------------
// Simulated pointer lock, injected before navigation.
// ---------------------------------------------------------------------------
const FAKE_POINTER_LOCK = `(() => {
  let lockedEl = null;
  const origReq = Element.prototype.requestPointerLock;
  Element.prototype.requestPointerLock = function () {
    const el = this;
    try {
      if (origReq) { const r = origReq.call(el); if (r && r.catch) r.catch(() => {}); }
    } catch { /* headless may refuse; fall through to simulated mode */ }
    if (lockedEl === el) return undefined;
    lockedEl = el;
    queueMicrotask(() => document.dispatchEvent(new Event("pointerlockchange")));
    return undefined;
  };
  const origExit = Document.prototype.exitPointerLock;
  Document.prototype.exitPointerLock = function () {
    try { if (origExit) origExit.call(this); } catch { /* ignore */ }
    if (lockedEl) { lockedEl = null; queueMicrotask(() => document.dispatchEvent(new Event("pointerlockchange"))); }
  };
  try {
    Object.defineProperty(Document.prototype, "pointerLockElement", {
      configurable: true,
      get() { return lockedEl; },
    });
  } catch { /* already defined */ }
})();`;

// ---------------------------------------------------------------------------
// Browser discovery
// ---------------------------------------------------------------------------
function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
let failures = 0;
function check(name, ok, detail = "") {
  if (ok) {
    console.log(`  PASS  ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, page, timeoutMs = 5000, label = "condition") {
  const until = Date.now() + timeoutMs;
  let v = null;
  while (Date.now() < until) {
    try {
      v = await fn(page);
      if (v) return v;
    } catch {
      /* transient */
    }
    await sleep(120);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const browserPath = findBrowser();
  if (!browserPath) {
    console.log("SKIP: no local Chrome/Edge executable found. Skipping browser smoke test.");
    return 0;
  }
  console.log(`Using browser: ${browserPath}`);

  // Dev server (spawn vite directly — no shell, works everywhere)
  const viteBin = path.join(ROOT, "node_modules", "vite", "bin", "vite.js");
  const server = spawn(process.execPath, [viteBin, "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"], {
    cwd: ROOT,
    stdio: "ignore",
  });
  const killServer = () => {
    try { server.kill(); } catch { /* ignore */ }
  };
  process.on("exit", killServer);

  // Wait for the server
  let up = false;
  for (let i = 0; i < 60; i++) {
    try {
      // eslint-disable-next-line no-undef
      const res = await fetch(URL_);
      if (res.ok) { up = true; break; }
    } catch { /* not yet */ }
    await sleep(250);
  }
  if (!up) {
    console.log("FAIL: dev server did not come up.");
    killServer();
    return 1;
  }

  const browser = await puppeteer.launch({
    executablePath: browserPath,
    headless: true, // "new" headless in modern builds
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--enable-unsafe-swiftshader", // software WebGL in headless
      "--use-angle=swiftshader",
      `--window-size=1280,720`,
    ],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  const consoleErrors = [];
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  page.on("pageerror", (e) => consoleErrors.push(String(e)));

  // Simulated pointer lock BEFORE navigation.
  await page.evaluateOnNewDocument(FAKE_POINTER_LOCK);

  await page.goto(URL_, { waitUntil: "load", timeout: 20000 });
  await sleep(800);

  console.log("ROOFTOP FLOW smoke test:");
  check("page boots with a debug hook", await page.evaluate(() => typeof window.__RF__ === "object"));

  const menuVisible = await page.evaluate(() => {
    const el = document.getElementById("screen-menu");
    return el && !el.classList.contains("hidden");
  });
  check("main menu is visible", menuVisible);

  // Start a run
  await page.click("#btn-start");
  await waitFor(async () => (await page.evaluate(() => window.__RF__.phase())) === "playing", page, 3000, "phase=playing");
  check("run starts from the menu", true);

  const lockState = await page.evaluate(() => document.pointerLockElement !== null);
  check("pointer lock engaged (simulated)", lockState);

  // NOTE: headless SwiftShader renders at a handful of fps, so the sim runs
  // slower than wall-clock time. All gameplay checks are gated on the game's
  // own run timer (window.__RF__.time()) instead of real-time sleeps.

  // Walk forward + sprint until 1.0 s of sim time passes
  const x0 = await page.evaluate(() => window.__RF__.pos().x);
  const t0 = await page.evaluate(() => window.__RF__.time());
  await page.keyboard.down("KeyW");
  await page.keyboard.down("ShiftLeft");
  await page.waitForFunction((t0v) => window.__RF__.time() - t0v > 1.0, { polling: 100, timeout: 20000 }, t0);
  await page.keyboard.up("ShiftLeft");
  await page.keyboard.up("KeyW");
  const x1 = await page.evaluate(() => window.__RF__.pos().x);
  check("WASD movement advances the runner", x1 > x0 + 4, `x0=${x0.toFixed(1)} x1=${x1.toFixed(1)}`);

  // Jump: sample the apex while Space is held, then release and wait to land
  const yBefore = await page.evaluate(() => window.__RF__.pos().y);
  await page.keyboard.down("Space");
  let yTop = yBefore;
  for (let i = 0; i < 30; i++) {
    yTop = Math.max(yTop, await page.evaluate(() => window.__RF__.pos().y));
    if (yTop > yBefore + 0.3) break;
    await sleep(60);
  }
  await page.keyboard.up("Space");
  await page.waitForFunction(() => window.__RF__.onGround() || window.__RF__.time() > 1000, { polling: 100, timeout: 20000 });
  const yAfter = await page.evaluate(() => window.__RF__.pos().y);
  check("jump lifts the runner", yTop > yBefore + 0.3, `yBefore=${yBefore.toFixed(2)} yTop=${yTop.toFixed(2)}`);
  check("runner lands after the jump", Math.abs(yAfter - yBefore) < 0.3, `yAfter=${yAfter.toFixed(2)}`);

  // Escape pauses
  await page.keyboard.press("Escape");
  await waitFor(async () => (await page.evaluate(() => window.__RF__.phase())) === "paused", page, 3000, "phase=paused");
  check("Escape pauses the game", true);

  // Resume by clicking
  await page.click("#btn-resume");
  await waitFor(async () => (await page.evaluate(() => window.__RF__.phase())) === "playing", page, 3000, "phase=playing again");
  check("resume from pause menu works", true);

  // Teleport to the finish trigger → level complete
  await page.evaluate(() => window.__RF__.teleport(309, 3.0, 1, 1, 0));
  await waitFor(async () => (await page.evaluate(() => window.__RF__.phase())) === "finished", page, 4000, "phase=finished");
  const runTime = await page.evaluate(() => window.__RF__.time());
  check("crossing the finish completes the level", runTime > 0, `time=${runTime.toFixed(2)}`);

  const finishVisible = await page.evaluate(() => {
    const el = document.getElementById("screen-finish");
    return el && !el.classList.contains("hidden");
  });
  check("finish screen shows", finishVisible);

  const best = await page.evaluate(() => window.__RF__.best());
  check("best time is stored", typeof best === "number" && best > 0);

  const seriousErrors = consoleErrors.filter((e) => !/favicon|DevTools|deprecat|Autofill|pointer lock/i.test(e));
  check("no console/page errors during the run", seriousErrors.length === 0, seriousErrors.slice(0, 3).join(" | "));

  // Render sanity: capture the compositor's output during play and decode it
  // in a second plain page (SwiftShader's in-page WebGL readback returns zero
  // in headless, so we verify the actual screenshot bytes instead).
  await page.evaluate(() => window.__RF__.teleport(300, 2.0, 2, 1, 0));
  await sleep(300);
  const gameShot = await page.screenshot({ encoding: "base64" });
  const decoder = await browser.newPage();
  await decoder.setContent("<html><body></body></html>");
  const stats = await decoder.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
    });
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 54;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0, 96, 54);
    const d = g.getImageData(0, 0, 96, 54).data;
    let sum = 0;
    let n = 0;
    const buckets = new Set();
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
      sum += lum;
      n++;
      buckets.add(Math.round(lum / 8));
    }
    return { avg: sum / n, buckets: buckets.size };
  }, gameShot);
  await decoder.close();
  check("game frame renders bright, varied content", stats.avg > 60 && stats.buckets > 6, `avg=${stats.avg.toFixed(1)} buckets=${stats.buckets}`);

  // Screenshots for human review (in-game + finish screen).
  const shotDir = path.join(ROOT, "tests", "screenshots");
  mkdirSync(shotDir, { recursive: true });
  writeFileSync(path.join(shotDir, "game.png"), Buffer.from(gameShot, "base64"));
  await page.evaluate(() => window.__RF__.teleport(309, 3.0, 1, 1, 0));
  await waitFor(async () => (await page.evaluate(() => window.__RF__.phase())) === "finished", page, 6000, "phase=finished (screenshot)");
  await page.screenshot({ path: path.join(shotDir, "finish.png") });
  console.log(`  (screenshots: tests/screenshots/{game,finish}.png)`);

  await browser.close();
  killServer();
  console.log(failures === 0 ? "\nSMOKE OK" : `\nSMOKE FAILED (${failures} checks)`);
  return failures === 0 ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error("Smoke test crashed:", err);
    process.exit(2);
  });
