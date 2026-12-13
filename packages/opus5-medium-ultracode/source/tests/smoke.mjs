/**
 * Headless smoke + completability test.
 *
 * Launches the built game in headless Chrome (software WebGL), simulates
 * pointer lock before navigation, and drives the real game with synthetic
 * KeyboardEvents. No desktop focus is taken and no real input is captured.
 *
 *   node tests/smoke.mjs [--full]
 */
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROUTE } from './route.js'

// playwright-core lives in the bench root; it is only read, never modified.
const { chromium } = await import(
  pathToFileURL('G:/scripts/parkour-bench/node_modules/playwright-core/index.mjs').href
)

const HERE = dirname(fileURLToPath(import.meta.url))
const PORT = 5231
const URL = `http://127.0.0.1:${PORT}/`
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForServer(url, timeoutMs = 30000) {
  const end = Date.now() + timeoutMs
  while (Date.now() < end) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch { /* not up yet */ }
    await sleep(250)
  }
  throw new Error(`server did not start at ${url}`)
}

const results = []
const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`)
}

const server = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
  { cwd: resolve(HERE, '..'), stdio: 'ignore', shell: process.platform === 'win32' },
)

let browser
let exitCode = 0
try {
  await waitForServer(URL)

  browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox',
      '--mute-audio',
    ],
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })

  const pageErrors = []
  page.on('pageerror', (e) => pageErrors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console: ${m.text()}`) })

  // --- simulate pointer lock BEFORE navigation; never lock for real -------
  await page.addInitScript(() => {
    let locked = null
    Object.defineProperty(document, 'pointerLockElement', { get: () => locked, configurable: true })
    Element.prototype.requestPointerLock = function () {
      locked = this
      document.dispatchEvent(new Event('pointerlockchange'))
    }
    document.exitPointerLock = function () {
      locked = null
      document.dispatchEvent(new Event('pointerlockchange'))
    }
    // Fullscreen and keyboard lock stay disabled.
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('disabled in test'))
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.reject(new Error('disabled in test'))
  })

  await page.goto(URL, { waitUntil: 'load' })
  await page.waitForFunction(() => !!window.__ROOFTOP_FLOW__, { timeout: 30000 })

  // ---------------------------------------------------------------- boot
  const boot = await page.evaluate(() => {
    const g = window.__ROOFTOP_FLOW__
    return {
      colliders: g.debug.level.world.boxes.length,
      checkpoints: g.debug.level.checkpoints.length,
      spawn: g.debug.level.spawn,
      screen: g.debug.state.screen,
    }
  })
  record('boots without a runtime error', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '))
  record('collision world built', boot.colliders > 110, `${boot.colliders} colliders`)
  record('all checkpoints exist', boot.checkpoints === 12, `${boot.checkpoints}`)
  record('starts on the main menu', boot.screen === 'menu', boot.screen)

  // Renders a non-blank frame.
  const shot = await page.screenshot({ path: resolve(HERE, 'shot-0-menu.png') })
  record('renders a frame', shot.length > 8000, `${shot.length} bytes png`)

  // ------------------------------------------------------- start the run
  await page.evaluate(() => {
    const g = window.__ROOFTOP_FLOW__
    g.applySettings({ ...g.debug.state.settings, shadows: false, volume: 0 })
    document.getElementById('btn-start').click()
  })
  await sleep(500)
  const started = await page.evaluate(() => {
    const g = window.__ROOFTOP_FLOW__
    return { screen: g.debug.state.screen, locked: document.pointerLockElement !== null }
  })
  record('run starts and pointer lock engages', started.screen === 'playing' && started.locked,
    `${started.screen}, locked=${started.locked}`)

  // --------------------------------------------------- physics sanity
  await page.addScriptTag({ content: readFileSync(resolve(HERE, 'bot.js'), 'utf8') })
  // Hand the clock to the bot: with the render loop stopped, every run of the
  // harness simulates exactly the same sequence of fixed steps.
  await page.evaluate(() => window.__ROOFTOP_FLOW__.stop())

  const grounded = await page.evaluate(async () => {
    const g = window.__ROOFTOP_FLOW__
    for (let i = 0; i < 40; i++) await window.__BOT__.tick()
    const p = g.debug.player.phys
    return { grounded: p.grounded, y: p.y, spawnY: g.debug.level.spawn.y }
  })
  record('player rests on the start roof (no fall-through)',
    grounded.grounded && Math.abs(grounded.y - grounded.spawnY) < 0.2,
    `y=${grounded.y.toFixed(2)} grounded=${grounded.grounded}`)

  const jump = await page.evaluate(async () => {
    const g = window.__ROOFTOP_FLOW__, B = window.__BOT__
    const p = g.debug.player.phys
    const y0 = p.y
    let apex = y0
    B.setKey('Space', true)
    for (let i = 0; i < 12; i++) { await B.tick(); apex = Math.max(apex, p.y) }
    B.setKey('Space', false)
    for (let i = 0; i < 40; i++) { await B.tick(); apex = Math.max(apex, p.y) }
    return { rise: apex - y0, grounded: p.grounded }
  })
  record('jump apex ≈ 1.5 m and lands again', jump.rise > 1.2 && jump.rise < 1.9 && jump.grounded,
    `rise=${jump.rise.toFixed(2)}m`)

  const wallThrough = await page.evaluate(async () => {
    const g = window.__ROOFTOP_FLOW__, B = window.__BOT__
    const p = g.debug.player.phys
    // Sprint straight at the start roof's back parapet for two seconds.
    g.debug.teleport(-10, 40, 0)
    g.debug.camera.yaw = Math.PI / 2 // face -X
    B.setKey('KeyW', true); B.setKey('ShiftLeft', true)
    for (let i = 0; i < 90; i++) await B.tick()
    B.releaseAll()
    return { x: p.x, y: p.y }
  })
  record('cannot run through a solid wall', wallThrough.x > -14.5 && wallThrough.y > 35,
    `x=${wallThrough.x.toFixed(2)}`)

  const tunnel = await page.evaluate(async () => {
    const g = window.__ROOFTOP_FLOW__, B = window.__BOT__
    const p = g.debug.player.phys
    // Drop from 60 m up onto the start roof: must not tunnel through.
    g.debug.teleport(10, 90, 0)
    for (let i = 0; i < 300; i++) { await B.tick(); if (p.grounded) break }
    return { y: p.y, grounded: p.grounded }
  })
  record('high-speed fall does not tunnel through the roof',
    tunnel.grounded && Math.abs(tunnel.y - 40) < 0.2, `y=${tunnel.y.toFixed(2)}`)

  // ------------------------------------------------- the actual playthrough
  await page.evaluate(() => {
    const g = window.__ROOFTOP_FLOW__
    document.getElementById('btn-restart-run')?.click()
    g.startRun()
  })
  await sleep(300)

  await page.addScriptTag({ content: `window.__ROUTE__ = ${JSON.stringify(ROUTE)};` })

  let completed = true
  for (let i = 0; i < ROUTE.length; i++) {
    const res = await page.evaluate(async (idx) => {
      return await window.__BOT__.run(window.__ROUTE__[idx])
    }, i)
    record(ROUTE[i].name, res.ok,
      res.ok ? `${res.seconds.toFixed(1)}s, ended x=${res.x.toFixed(1)} z=${res.z.toFixed(1)}`
             : `${res.reason} (y=${res.y.toFixed(1)})`)
    if (!res.ok) {
      completed = false
      const tail = res.log.filter((e) => typeof e === 'object').slice(-28)
      for (const e of tail) console.log(`      x=${e.x} y=${e.y} z=${e.z} v=${e.s} ${e.st}`)
      console.log('      keys:', res.log.filter((e) => typeof e === 'string').join(' '))
      break
    }
  }

  if (completed) {
    await page.evaluate(() => window.__ROOFTOP_FLOW__.start())
    await sleep(600)
    const fin = await page.evaluate(() => {
      const g = window.__ROOFTOP_FLOW__
      return {
        screen: g.debug.state.screen,
        time: g.debug.state.time,
        best: g.debug.state.bestTime,
        checkpoints: g.debug.checkpoints.current,
        falls: g.debug.state.falls,
      }
    })
    record('crossing the finish line completes the level', fin.screen === 'finished',
      `time=${fin.time.toFixed(1)}s, checkpoints=${fin.checkpoints + 1}/12, falls=${fin.falls}`)
    record('best time is saved', typeof fin.best === 'number' && fin.best > 0,
      fin.best ? `${fin.best.toFixed(2)}s` : 'none')
    record('every checkpoint was triggered', fin.checkpoints === 11, `${fin.checkpoints + 1}/12`)
    await page.screenshot({ path: resolve(HERE, 'shot-finish-screen.png') })
  }

  // ------------------------------------------------- menus & settings
  if (completed) {
    const restart = await page.evaluate(async () => {
      document.getElementById('btn-again').click()
      await new Promise((r) => setTimeout(r, 250))
      const g = window.__ROOFTOP_FLOW__
      return { screen: g.debug.state.screen, time: g.debug.state.time, cp: g.debug.checkpoints.current }
    })
    record('finish screen RESTART starts a fresh run',
      restart.screen === 'playing' && restart.time < 1 && restart.cp === 0,
      `${restart.screen}, t=${restart.time.toFixed(2)}, cp=${restart.cp}`)

    const paused = await page.evaluate(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
      await new Promise((r) => setTimeout(r, 300))
      const g = window.__ROOFTOP_FLOW__
      const t = g.debug.state.time
      await new Promise((r) => setTimeout(r, 300))
      return {
        screen: g.debug.state.screen,
        frozen: Math.abs(g.debug.state.time - t) < 1e-6,
        visible: !document.getElementById('pause').classList.contains('hidden'),
      }
    })
    record('Esc pauses, menu shows and the timer freezes',
      paused.screen === 'paused' && paused.frozen && paused.visible,
      `${paused.screen}, frozen=${paused.frozen}`)

    const resumed = await page.evaluate(async () => {
      document.getElementById('btn-resume').click()
      await new Promise((r) => setTimeout(r, 600))
      const g = window.__ROOFTOP_FLOW__
      return { screen: g.debug.state.screen, hidden: document.getElementById('pause').classList.contains('hidden') }
    })
    record('RESUME returns to play', resumed.screen === 'playing' && resumed.hidden, resumed.screen)

    const quit = await page.evaluate(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
      await new Promise((r) => setTimeout(r, 250))
      document.getElementById('btn-quit').click()
      await new Promise((r) => setTimeout(r, 250))
      const g = window.__ROOFTOP_FLOW__
      return {
        screen: g.debug.state.screen,
        hudHidden: document.getElementById('hud').classList.contains('hidden'),
        menuShown: !document.getElementById('menu').classList.contains('hidden'),
      }
    })
    record('MAIN MENU unwinds cleanly',
      quit.screen === 'menu' && quit.hudHidden && quit.menuShown,
      `${quit.screen}, hud hidden=${quit.hudHidden}`)
  }

  const settings = await page.evaluate(() => {
    const g = window.__ROOFTOP_FLOW__
    const box = document.getElementById('reduce-motion')
    box.checked = true
    box.dispatchEvent(new Event('change'))
    const sens = document.getElementById('sens')
    sens.value = '2.4'
    sens.dispatchEvent(new Event('input'))
    const stored = JSON.parse(window.localStorage.getItem('rooftop-flow.settings') || '{}')
    return { motion: g.debug.camera.motionScale, sens: g.debug.camera.sensitivity, stored }
  })
  record('settings apply live and persist',
    settings.motion === 0.25 && Math.abs(settings.sens - 2.4) < 1e-6 &&
    settings.stored.reduceMotion === true && Math.abs(settings.stored.sensitivity - 2.4) < 1e-6,
    `motion=${settings.motion}, sens=${settings.sens}`)

  record('no runtime errors during play', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '))
} catch (err) {
  console.error('\nHARNESS ERROR:', err)
  exitCode = 1
} finally {
  await browser?.close()
  server.kill()
}

const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length > 0 || exitCode ? 1 : 0)
