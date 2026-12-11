import test from 'node:test'
import assert from 'node:assert/strict'
import { FixedClock } from '../src/game/FixedClock'
import { Run } from '../src/game/Run'
import { neutralInput } from '../src/player/Input'
import { RADIUS, STEP } from '../src/player/PlayerPhysics'
import { clearAt } from '../src/world/CollisionWorld'
import { Level, distance, heading, lateral, position } from '../src/world/Level'

/** Choose controls once per visible frame and run collision checks on every physics tick. */
function drive(takeoff: number, tap: boolean, frameTimes = [STEP], retry = false) {
  const level = new Level()
  const clock = new FixedClock()
  const events: string[] = []
  const run = new Run(level, event => events.push(event), event => events.push(event))
  const p = run.player
  let jumpTime = 0
  let i = 0
  let steering = 0
  const steerPoints = [
    [103, 1], [135, 2.5], [165, 4], [186, 4.5], [215, 3], [237, 3], [298, 3],
    [512, 134], [531, 131.5], [555, 130.4], [578, 130.7], [603, 132], [625, 133], [648, 134],
  ]
  for (let frame = 0; run.elapsed < 110 && !run.complete; frame++) {
    const pos = p.position
    let cue = level.cues[i]
    let remaining = cue.s - distance(cue.dir, pos)
    const input = { ...neutralInput(), forward: 1, sprint: true }
    const turn = cue.action === 'left' || cue.action === 'right'
    if (remaining < (turn ? 1.5 : -0.5) && i < level.cues.length - 1) {
      cue = level.cues[++i]
      remaining = cue.s - distance(cue.dir, pos)
    }
    while (steering < steerPoints.length - 1 && -pos.z > steerPoints[steering][0]) steering++
    const lane = cue.dir === 'east' ? -298 : (-pos.z > 298 && -pos.z <= 510 ? 134 : steerPoints[steering][1])
    const offset = lane - lateral(cue.dir, pos)
    p.yaw = heading(cue.dir) + Math.atan2(offset, 7.5)
    if (cue.action === 'vault' && remaining < 2.9) input.vault = true
    if (cue.action === 'slide' && remaining < 5.2 && !p.sliding) input.slidePressed = true
    if (['jump', 'leap', 'wallLeft', 'wallRight', 'mantle'].includes(cue.action) &&
        remaining < (cue.action === 'mantle' ? 3 : takeoff) && p.body.grounded) {
      input.jumpPressed = true
      jumpTime = tap ? 0.06 : 0.43
    }
    input.jump = jumpTime > 0
    clock.advance(frameTimes[frame % frameTimes.length], dt => {
      const checkpoint = run.route.index
      run.step(dt, input)
      jumpTime -= dt
      input.jumpPressed = input.slidePressed = false
      const where = `at ${run.elapsed.toFixed(2)}s, before ${cue.action} at ${cue.s}, position ${pos.toArray()}`
      assert.ok(!run.falls, 'fell ' + where)
      assert.ok(clearAt(level.world.solids, pos.x, pos.y, pos.z, RADIUS, p.body.height), 'collision ' + where)
      if (retry && checkpoint !== run.route.index) {
        const time = run.elapsed
        run.respawn()
        assert.equal(time, run.elapsed)
        assert.equal(p.body.velocity.length(), 0)
      }
    })
  }
  assert.equal(events.filter(x => x === 'checkpoint').length, level.checkpoints.length - 1)
  assert.equal(events.filter(x => x === 'respawn').length, retry ? level.checkpoints.length - 1 : 0)
  assert.equal(events.filter(x => x === 'wall').length, 2)
  assert.equal(events.filter(x => x === 'vault').length, 4)
  assert.equal(events.filter(x => x === 'slide').length, 5)
  assert.ok(events.includes('mantle'))
  assert.ok(events.includes('finish'))
  assert.ok(run.complete && run.elapsed >= 60 && run.elapsed <= 120)
  const time = run.elapsed
  run.step(STEP, neutralInput())
  assert.equal(time, run.elapsed)
  return time
}

test('complete all six sections, no teleports or falls', t => {
  const seconds = drive(1.35, false)
  t.diagnostic('Clean time ' + seconds.toFixed(2) + ' s')
})
test('late takeoffs and quick taps can complete the route', () => { drive(0.7, true) })
test('early takeoffs leave a margin for ledge recovery', () => { drive(2.15, false) })
test('the entire course works from a dead stop at every checkpoint', () => {
  drive(1.5, false, [1 / 60], true)
})
test('a changing render rate and occasional long frames still allow a clean run', () => {
  drive(1.55, false, [1 / 120, 1 / 30, 1 / 24, 1 / 15, 1 / 60, 1 / 90, 1 / 12])
})

test('every checkpoint is clear, and falling or restarting resets all movement', () => {
  const level = new Level()
  const run = new Run(level)
  for (const [i, cp] of level.checkpoints.entries()) {
    run.route.index = i
    run.respawn()
    const { player } = run
    assert.ok(player.body.grounded && player.body.canStand())
    player.position.y = -12
    player.body.velocity.set(5, -12, -6)
    for (let n = 0; n < 36; n++) run.step(STEP, neutralInput())
    assert.equal(run.route.index, i)
    assert.equal(run.falls, i + 1)
    assert.ok(player.position.distanceTo(position(cp)) < 0.00001)
    assert.ok(player.body.grounded && player.body.speed === 0)
  }
  run.restart()
  assert.equal(run.route.index, 0)
  assert.equal(run.elapsed, 0)
  assert.equal(run.falls, 0)
})

test('a sprint jump from near the start of the red ramp still works', () => { drive(3.21, false) })
test('short taps near the middle of the red ramp still work', () => { drive(1.7, true) })

test('the first long gap requires sprint speed', () => {
  const run = new Run(new Level())
  run.route.index = 1
  run.respawn()
  let jumped = false
  for (let i = 0; i < 720 && !run.falls; i++) {
    const trigger = -run.player.position.z >= 111.65 && !jumped
    if (trigger) jumped = true
    run.step(STEP, { ...neutralInput(), forward: 1, jumpPressed: trigger, jump: jumped })
  }
  assert.ok(jumped && run.falls === 1)
  assert.ok(!run.complete)
})

test('crossing the finish requires the ordered course and the inside of the gate', () => {
  const level = new Level()
  const run = new Run(level)
  const pos = position(level.finish)
  assert.equal(run.route.finished(pos), false)
  run.route.index = level.checkpoints.length - 1
  assert.equal(run.route.finished({ ...pos, x: pos.x + 7 }), false)
  assert.equal(run.route.finished({ ...pos, z: pos.z + 0.1 }), false)
  assert.equal(run.route.finished({ ...pos, y: -7 }), false)
  assert.ok(run.route.finished(pos))
})

test('the tutorial gap teaches jumping even at full sprint', () => {
  const run = new Run(new Level())
  for (let i = 0; i < 720 && !run.falls; i++) {
    run.step(STEP, { ...neutralInput(), forward: 1, sprint: true, vault: true })
  }
  assert.equal(run.falls, 1)
  assert.equal(run.route.index, 0)
})

test('both edges of every wall-run pad work even with a brief break in forward input', () => {
  const level = new Level()
  for (const pad of level.cues.filter(cue => cue.action.startsWith('wall'))) {
    for (const offset of [-pad.width / 2, 0, pad.width / 2]) {
      const events: string[] = []
      const run = new Run(level, undefined, e => events.push(e))
      const p = run.player
      p.spawn(position(pad, offset, 0, -12), heading(pad.dir))
      let jumped = false
      let missedTicks = 0
      for (let n = 0; n < 480 && !run.falls; n++) {
        const along = distance(pad.dir, p.position) - pad.s
        if (along > 22 && p.body.grounded) break
        const reach = p.parkour.run?.time ?? 0
        const released = reach > 0.4 && missedTicks < 7
        if (released) missedTicks++
        const press = along >= -2.7 && !jumped
        if (press) jumped = true
        run.step(STEP, { ...neutralInput(), forward: released ? 0 : 1, sprint: true, jumpPressed: press, jump: jumped })
        const { x, y, z } = p.position
        assert.ok(clearAt(level.world.solids, x, y, z, RADIUS, p.body.height))
      }
      assert.equal(missedTicks, 7)
      assert.equal(events.filter(e => e === 'wall').length, 1)
      assert.equal(run.falls, 0)
      assert.ok(distance(pad.dir, p.position) - pad.s > 22 && p.body.grounded, pad.action + ' at offset ' + offset)
    }
  }
})
