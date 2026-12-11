import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { FirstPersonCamera } from '../src/player/FirstPersonCamera'
import { neutralInput, type MoveInput } from '../src/player/Input'
import { PlayerController } from '../src/player/PlayerController'
import { STEP } from '../src/player/PlayerPhysics'
import { CollisionWorld } from '../src/world/CollisionWorld'

function setup(end = 80) {
  const world = new CollisionWorld()
  world.box('roof', 0, -20, (10 - end) / 2, 20, 20, end + 10)
  const full = new PerspectiveCamera()
  const reduced = new PerspectiveCamera()
  const runner = new PlayerController(world, (event, intensity) => {
    for (const camera of views) camera.react(event, intensity)
  })
  runner.spawn({ x: 0, y: 0, z: 0 }, 0)
  const views = [full, reduced].map(view => new FirstPersonCamera(view, runner))
  views[1].reduced = true
  for (const camera of views) camera.reset()

  function tick(steps: number, inputs: Partial<MoveInput> = {}) {
    const input = { ...neutralInput(), forward: 1, sprint: true, ...inputs }
    for (let i = 0; i < steps; i++) {
      runner.step(STEP, input)
      for (const camera of views) camera.update(STEP, 1)
    }
  }
  return { world, runner, views, full, reduced, tick }
}

test('reduced motion damps sprint zoom and both wall tilts', () => {
  for (const side of [-1, 1]) {
    const { world, runner, full, reduced, tick } = setup(9)
    world.box('wall', side * 1.5, -4, -20, 1, 10, 30)
    tick(90)
    assert.ok(full.fov > 79 && reduced.fov < 75)
    tick(1, { jumpPressed: true, jump: true })
    tick(39, { jump: true })
    assert.equal(runner.parkour.run?.side, side)
    assert.ok(full.rotation.z * side < -0.12)
    assert.ok(Math.abs(reduced.rotation.z) < 0.02)
  }
})

test('the eye lowers smoothly, clears a low duct and returns to standing', () => {
  const { world, runner, full, reduced, tick } = setup()
  world.box('vent', 0, 1.18, -14, 6, 2, 3.4)
  tick(114)
  tick(1, { slidePressed: true })
  assert.ok(full.position.y > 1.25 && full.position.y < 1.62)
  let under = 0
  for (let n = 0; n < 200; n++) {
    tick(1)
    if (Math.abs(runner.position.z + 14) < 1.7) {
      under++
      for (const view of [full, reduced]) assert.ok(view.position.y < 1.0 && view.position.y > 0.65)
    }
  }
  assert.ok(under > 25)
  assert.ok(!runner.body.crouched && full.position.y > 1.57)
})

test('landing spring settles after long frames and a reset clears camera motion', () => {
  const { runner, full, views, tick } = setup()
  tick(90)
  tick(1, { jumpPressed: true, jump: true })
  tick(94, { jump: true })
  assert.ok(runner.body.grounded)
  for (let i = 0; i < 10; i++) views[0].update(0.25, 1)
  assert.ok(Math.abs(full.position.y - 1.64) < 0.04)
  runner.spawn({ x: 1, y: 0, z: -5 }, Math.PI / 2)
  views[0].reset()
  assert.deepEqual(full.position.toArray(), [1, 1.64, -5])
  assert.equal(full.fov, 74)
  assert.equal(full.rotation.y, -Math.PI / 2)
})
