import test from 'node:test'
import assert from 'node:assert/strict'
import { FixedClock } from '../src/game/FixedClock'
import { PlayerController, SPRINT_SPEED, type PlayerEvent } from '../src/player/PlayerController'
import { STEP } from '../src/player/PlayerPhysics'
import { neutralInput, type MoveInput } from '../src/player/Input'
import { CollisionWorld, clearAt } from '../src/world/CollisionWorld'

function setup(end = 200) {
  const world = new CollisionWorld()
  world.box('roof', 0, -20, (10 - end) / 2, 20, 20, end + 10)
  const events: PlayerEvent[] = []
  const player = new PlayerController(world, e => events.push(e))
  player.spawn({ x: 0, y: 0, z: 0 }, 0)
  const input = { ...neutralInput(), forward: 1, sprint: true }
  const tick = (n = 1, controls: Partial<MoveInput> = {}) => {
    for (let i = 0; i < n; i++) {
      player.step(STEP, { ...input, ...controls })
      const { x, y, z } = player.position
      assert.ok(clearAt(world.solids, x, y, z, 0.31, player.body.height), `penetration at ${x}, ${y}, ${z}`)
    }
  }
  return { player, world, events, tick, input }
}

test('fixed simulation is stable across render rates', () => {
  const results = [24, 30, 60, 75, 120, 144, 240].map(hz => {
    const { tick, player } = setup()
    const clock = new FixedClock()
    let steps = 0
    for (let i = 0; i < 2 * hz; i++) {
      clock.advance(1 / hz, () => {
        tick(1, { jumpPressed: steps === 180, jump: steps >= 180 })
        steps++
      })
    }
    assert.equal(steps, 240)
    return player.position.toArray()
  })
  for (const result of results) assert.deepEqual(result, results[0])
})

test('sprint accelerates, conserves momentum in the air and stops on the roof', () => {
  const { player, tick } = setup()
  tick(6)
  assert.ok(player.body.speed > 0 && player.body.speed < SPRINT_SPEED)
  tick(42)
  assert.equal(player.body.speed, SPRINT_SPEED)
  tick(1, { jump: true, jumpPressed: true })
  tick(40, { forward: 0, sprint: false, jump: true })
  assert.equal(player.body.speed, SPRINT_SPEED)
  tick(120, { forward: 0 })
  assert.equal(player.body.speed, 0)
  assert.equal(player.position.y, 0)
})

test('held jumps go higher and further than taps, and input is buffered before landing', () => {
  const heights = [true, false].map(jump => {
    const { player, tick, events } = setup()
    tick(50)
    tick(1, { jump, jumpPressed: true })
    let y = 0
    let frames = 0
    while (!player.body.grounded && ++frames < 120) {
      y = Math.max(y, player.position.y)
      tick(1, { jump, jumpPressed: player.body.velocity.y < -6 && player.position.y < 0.35 })
    }
    tick()
    assert.equal(events.filter(x => x === 'jump').length, 2)
    return { y, frames }
  })
  assert.ok(heights[0].y - heights[1].y > 0.42)
  assert.ok(heights[0].frames > heights[1].frames)
})

test('coyote time works only briefly after leaving the rooftop', () => {
  for (const delay of [6, 20]) {
    const { tick, player } = setup(8)
    while (player.body.grounded) tick()
    tick(delay)
    tick(1, { jumpPressed: true, jump: true })
    assert.equal(player.body.velocity.y > 0, delay === 6)
  }
})

test('solid obstacles stop a sprint, vaults clear a low obstacle and reject a blocked path', () => {
  for (const blocked of [true, false]) {
    const { tick, world, player, events } = setup()
    world.box('hurdle', 0, 0, -9, 6, 1.18, 0.75)
    if (blocked) world.box('prop', 0, 0, -10.2, 6, 3, 0.45)
    tick(130)
    assert.ok(player.position.z > -9)
    tick(100, { vault: true })
    assert.equal(events.includes('vault'), !blocked)
    assert.equal(player.position.z < -10, !blocked)
  }
})

test('slides stay low until the ceiling clears, then stand automatically', () => {
  const { tick, world, player, events } = setup()
  world.box('vent', 0, 1.15, -16, 8, 2.8, 12)
  tick(97)
  tick(1, { slidePressed: true })
  assert.ok(events.includes('slide'))
  tick(135)
  assert.ok(player.body.crouched)
  tick(1, { jumpPressed: true })
  assert.ok(player.body.crouched && player.position.y === 0)
  tick(180)
  assert.ok(!player.body.crouched && player.position.z < -23)
})

test('slide jumps keep momentum and ceiling sweeps stop upward motion', () => {
  const { tick, player, world } = setup()
  world.box('vent', 0, 2.4, -12, 8, 2, 12)
  tick(90)
  tick(1, { slidePressed: true })
  tick(1, { jumpPressed: true })
  assert.ok(player.body.speed > 11 && !player.sliding && !player.body.grounded)
  tick(24, { jump: true })
  assert.ok(player.position.y <= 0.6)
})

test('a reachable lip catches a short jump, an overhead obstruction blocks the mantle', () => {
  for (const blocked of [false, true]) {
    const { tick, player, world, events } = setup(8)
    world.box('roof', 0, -12, -22, 14, 14.08, 20)
    if (blocked) world.box('prop', 0, 3.6, -13, 14, 1.2, 2)
    tick(83)
    tick(1, { jumpPressed: true, jump: true })
    tick(180, { jump: true })
    assert.equal(events.includes('mantle'), !blocked)
    assert.equal(player.position.y > 2, !blocked)
  }
})

test('wall running works on either side, jump kicks away and cannot reattach until landing', () => {
  for (const side of [-1, 1]) {
    const { tick, player, world, events } = setup(9)
    world.box('wall', side * 1.5, -4, -20, 1, 10, 30)
    tick(90)
    tick(1, { jumpPressed: true, jump: true })
    tick(35, { jump: true })
    assert.equal(player.parkour.run?.side, side)
    tick(1, { jumpPressed: true })
    assert.ok(player.body.velocity.x * side < -4)
    tick(40)
    assert.equal(events.filter(e => e === 'wall').length, 1)
    player.spawn({ x: 0, y: 0, z: 0 }, 0)
    assert.equal(player.body.velocity.length(), 0)
    assert.ok(!player.parkour.run && !player.parkour.traverse && player.body.grounded)
  }
})

test('a long wall never permits an infinite run', () => {
  const { tick, world, player } = setup(9)
  world.box('wall', -1.5, -4, -55, 1, 10, 100)
  tick(90)
  tick(1, { jumpPressed: true })
  tick(155)
  assert.ok(player.parkour.run)
  tick(140)
  assert.ok(!player.parkour.run && player.position.y < 0)
})

test('a late slide can start from rest at the face of a low vent', () => {
  const { tick, world, player } = setup()
  world.box('vent', 0, 1.18, -9, 8, 2.25, 3.4)
  tick(130)
  assert.equal(player.body.speed, 0)
  assert.ok(player.position.z > -7)
  tick(1, { slidePressed: true })
  tick(176)
  assert.ok(player.position.z < -12 && !player.body.crouched)
})

test('the takeoff slope contributes only when running uphill', () => {
  const { tick, player, world } = setup()
  world.box('ramp', 0, 0, -8, 5, 0.35, 4).slope = 'north'
  tick(104)
  assert.ok(player.position.y > 0 && player.body.takeoffRise() > 0.9)
  tick(1, { jumpPressed: true, jump: true })
  assert.equal(player.body.speed, SPRINT_SPEED)
  assert.ok(player.body.velocity.y > 9)
  assert.equal(player.body.takeoffRise(), 0)
})

test('air control can adjust a trajectory without reversing a sprint instantly', () => {
  const { tick, player } = setup()
  tick(53)
  tick(1, { jumpPressed: true, jump: true })
  tick(20, { right: 1, forward: 0, jump: true })
  assert.ok(player.body.velocity.x > 0 && player.body.velocity.z < -9)
  tick(24, { forward: -1 })
  assert.ok(player.body.velocity.z < -6)
})

test('a normal running jump cannot cross a wall-run gap', () => {
  const { tick, world, player } = setup(9)
  world.box('roof', 0, -22, -39, 14, 22, 22)
  tick(95)
  tick(1, { jumpPressed: true, jump: true })
  tick(160, { jump: true })
  assert.ok(player.position.y < -6 && !player.body.grounded)
})

test('the ground sweep catches a fast fall onto a thin bridge', () => {
  const { tick, player, world } = setup(4)
  world.box('bridge', 0, -4.07, -22, 2.1, 0.07, 6)
  player.spawn({ x: 0, y: 7, z: -22 }, 0)
  player.body.velocity.y = -48
  tick(49, { forward: 0 })
  assert.ok(player.body.grounded && Math.abs(player.position.y + 4) < 1e-5)
})

test('restarting halfway through a vault clears the trajectory and buffered actions', () => {
  const { tick, player, world } = setup()
  world.box('hurdle', 0, 0, -8, 5, 1.14, 0.7)
  tick(93, { vault: true })
  assert.ok(player.parkour.traverse)
  tick(1, { jumpPressed: true, slidePressed: true })
  player.spawn({ x: 0, y: 0, z: 0 }, 0)
  tick(10, { forward: 0 })
  assert.ok(!player.sliding && !player.parkour.traverse && player.body.grounded)
  assert.equal(player.body.speed, 0)
  assert.equal(player.position.length(), 0)
})

test('releasing forward ends a wall run and pressing back detaches immediately', () => {
  for (const forward of [0, -1]) {
    const { tick, player, world, events } = setup(9)
    world.box('wall', -1.5, -4, -20, 1, 10, 30)
    tick(90)
    tick(1, { jumpPressed: true, jump: true })
    tick(35)
    assert.ok(player.parkour.run)
    tick(forward === 0 ? 12 : 1, { forward })
    assert.equal(player.parkour.run, null)
    tick(25)
    assert.equal(events.filter(e => e === 'wall').length, 1)
  }
})

test('a jump well outside wall reach stays a normal jump', () => {
  const { tick, player, world, events } = setup(9)
  world.box('wall', 3.2, -4, -20, 1, 10, 30)
  tick(90)
  tick(1, { jumpPressed: true, jump: true })
  tick(120, { jump: true })
  assert.equal(player.parkour.run, null)
  assert.ok(!events.includes('wall') && player.position.y < 0)
})

test('a running vault has no frozen first tick or sudden burst at the near edge', () => {
  const { tick, world, player, events } = setup()
  world.box('hurdle', 0, 0, -13, 5, 1.13, 0.74)
  tick(70)
  const speed = player.body.speed
  const samples: number[] = []
  for (let i = 0; i < 140; i++) {
    const z = player.position.z
    tick(1, { vault: true })
    if (!events.includes('vault')) continue
    samples.push((z - player.position.z) / STEP)
    if (!player.parkour.traverse) break
  }
  assert.ok(samples.length > 30 && samples.length < 65)
  assert.ok(Math.min(...samples) > speed * 0.85)
  assert.ok(Math.max(...samples) < speed * 1.05)
  assert.ok(player.body.grounded && player.body.speed === speed)
})
