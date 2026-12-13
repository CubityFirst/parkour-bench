/**
 * Bot driver injected into the page. Exposed as window.__BOT__.
 *
 * It drives the real game through real KeyboardEvents and the public debug
 * handle: no physics is bypassed, so a successful run proves the level is
 * completable with the shipped movement values.
 */
window.__BOT__ = (() => {
  const game = window.__ROOFTOP_FLOW__
  const held = new Set()

  function setKey(code, down) {
    if (down === held.has(code)) return
    if (down) held.add(code); else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
  }
  function releaseAll() { for (const c of Array.from(held)) setKey(c, false) }

  const nextFrame = () => new Promise((r) => requestAnimationFrame(r))

  /**
   * One bot tick. Under the software renderer a frame costs ~150 ms, so we
   * advance a fixed slice of game time per frame instead of real time. The
   * physics itself still runs at the normal fixed 120 Hz step.
   */
  const SLICE = 1 / 30
  async function tick() {
    game.debug.advance(SLICE)
    // Yield to the event loop, but never to rAF: the render loop would add a
    // nondeterministic amount of extra simulation between bot decisions.
    await new Promise((r) => setTimeout(r, 0))
  }

  // Fire on the first tick past the trigger x. A closed range can be stepped
  // over entirely, because the game's own rAF loop also advances the world
  // between bot ticks.
  function inWindow(x, range) { return range && x >= range[0] }

  /**
   * Follow a list of [x, z] waypoints. `actions` is a list of
   * { key, at:[x0,x1], hold?:seconds } triggers evaluated against player x.
   */
  async function run(segment) {
    const p = game.debug.player.phys
    const cam = game.debug.camera
    const wps = segment.waypoints
    const actions = (segment.actions || []).map((a) => ({ ...a, fired: false, done: false, until: 0 }))
    let i = 0
    let clock = 0
    const t0 = performance.now()
    const log = []
    let minY = Infinity

    while (i < wps.length) {
      // Crossing the finish line ends the run; the world stops advancing.
      if (game.debug.state.screen === 'finished') {
        releaseAll()
        return { ok: true, finished: true, x: p.x, y: p.y, z: p.z, seconds: clock, log, minY }
      }
      if (clock > (segment.timeout || 30) || (performance.now() - t0) / 1000 > 180) {
        releaseAll()
        return { ok: false, reason: `timeout at waypoint ${i} (${wps[i]})`, x: p.x, y: p.y, z: p.z, log, minY }
      }
      const [tx, tz] = wps[i]
      const dx = tx - p.x, dz = tz - p.z
      const dist = Math.hypot(dx, dz)
      // Advance on proximity, or as soon as the waypoint is behind us — the
      // route always runs toward +X, and turning back to "collect" a missed
      // waypoint would brake the run.
      // Advance on proximity, or once the waypoint is behind us *and* we are
      // roughly on its line — the route always runs toward +X, and turning
      // back to "collect" a waypoint would brake the run. Lateral error still
      // has to be corrected, since that is what the corridors depend on.
      if (dist < (segment.tolerance || 3.0) ||
          (p.x - tx > 1.5 && Math.abs(p.z - tz) < 3.0)) { i++; continue }

      // Point the camera (and therefore movement) at the waypoint.
      cam.yaw = Math.atan2(-dx, -dz)

      setKey('KeyW', true)
      setKey('ShiftLeft', segment.walk ? false : true)

      const now = clock
      for (const a of actions) {
        // Release exactly once, then stop touching the key — otherwise an
        // expired action keeps clearing a later action's fresh press.
        if (a.fired && !a.done && now > a.until) { a.done = true; setKey(a.key, false); continue }
        if (a.done || a.fired) continue
        if (inWindow(p.x, a.at)) {
          a.fired = true
          a.until = now + (a.hold || 0.08)
          setKey(a.key, true)
          log.push(`${a.key}@x=${p.x.toFixed(1)}`)
        }
      }

      if (p.y < minY) minY = p.y
      if (log.length < 4000 && (log.length === 0 || typeof log[log.length - 1] !== 'object' ||
          Math.abs(log[log.length - 1].x - p.x) > 1.0)) {
        log.push({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1),
                   s: +p.speed.toFixed(1), st: game.debug.player.state })
      }
      if (game.debug.state.falls > (segment.allowedFalls || 0)) {
        releaseAll()
        return { ok: false, reason: `fell (${game.debug.state.falls}x) near x=${p.x.toFixed(1)}`, x: p.x, y: p.y, z: p.z, log, minY }
      }
      await tick()
      clock += SLICE
    }
    releaseAll()
    return { ok: true, x: p.x, y: p.y, z: p.z, seconds: clock, log, minY }
  }

  return { run, setKey, releaseAll, nextFrame, tick }
})()
