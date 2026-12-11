import assert from 'node:assert/strict'
import test from 'node:test'
import { Player, SPRINT, STEP } from '../src/player/Player'
import type { Command } from '../src/player/Input'
import { Run } from '../src/game/Run'
import { Course, sectors } from '../src/world/Course'
import { CollisionWorld, STANDING, TUCKED } from '../src/world/CollisionWorld'

const idle: Command = {forward: 0, right: 0, jump: false, holdJump: false, sprint: false, vault: false, slide: false}
const run = {...idle, sprint: true, forward: 1}
const origin = {x: 0, y: 0, z: 0}

function track() {
  const world = new CollisionWorld()
  world.add(0, -4, 0, 12, 4, 40, 'roof')
  const p = new Player(world)
  p.spawn(origin)
  return p
}

test('full course with ordinary sprint, jump, slide and vault input', () => {
  const course = new Course()
  const moves: string[] = []
  const p = new Player(course.collision, m => moves.push(m))
  const game = new Run(p)
  const targets = [[0, 96], [1.4, 126], [3.5, 155], [6, 182], [35, 182], [35, 374.5],
    [7, 374.5], [7, 558], [5, 591], [2.5, 622], [0, 652], [0, 689]]
  let target = 0
  const used = new Set<unknown>()
  const walls = new Set<number>()
  for (let i = 0; i < 120 / STEP && !game.complete; i++) {
    const { x, y, z } = p.p
    const [tx, tz] = targets[target]
    if (Math.hypot(tx - x, tz - z) < 1.15) target++
    p.yaw = Math.atan2(targets[target][0] - x, targets[target][1] - z)
    const c = {...run, holdJump: true}
    for (const j of course.jumps) {
      if (!used.has(j) && z > j.z - 1.7 && z < j.z && Math.abs(x - j.x) < 4) {
        c.jump = true
        used.add(j)
      }
    }
    for (const f of course.fixtures) {
      if (used.has(f) || Math.abs(f.x - x) > 4 || f.z < z) continue
      if (f.type === 'duct' && f.z - z < 4.8) c.slide = true
      else if (f.type === 'hurdle' && f.z - z < 2.45) c.vault = true
      else continue
      used.add(f)
    }
    game.tick(c)
    if (p.wallSide) walls.add(p.wallSide)
    assert.ok(course.collision.clear(p.p, p.height), 'intersection at ' + JSON.stringify(p.p))
    assert.ok(!game.falls, 'fell at ' + JSON.stringify({ x, y, z, target }))
  }
  assert.ok(game.complete, 'stopped at ' + JSON.stringify(p.p))
  assert.equal(game.index, 5)
  assert.equal(moves.filter(m => m === 'vault').length, 3)
  assert.equal(moves.filter(m => m === 'slide').length, 6)
  assert.deepEqual(walls, new Set([-1, 1]))
  assert.ok(game.elapsed >= 60 && game.elapsed < 120)
  console.log('Course time', game.elapsed.toFixed(2), 'seconds')
})

test('jump height varies, coyote time and landing buffer work', () => {
  const height = (holdJump: boolean) => {
    const p = track()
    let peak = 0
    for (let i = 0; i < 120; i++) {
      p.tick({...idle, jump: i === 0, holdJump})
      peak = Math.max(p.p.y, peak)
    }
    return peak
  }
  assert.ok(height(true) - height(false) > 0.45)
  const p = track()
  p.p.z = 20.3
  p.v.z = SPRINT
  for (let i = 0; i < 8; i++) p.tick(run)
  assert.ok(!p.grounded && p.p.y < 0)
  p.tick({...run, jump: true})
  assert.ok(p.v.y > 5)
  p.spawn(origin)
  p.p.y = 0.2
  p.grounded = false
  p.v.y = -4
  for (let i = 0; i < 9; i++) p.tick({...idle, jump: i === 0})
  assert.ok(p.v.y > 4)
})

test('standing is blocked, a slide stays low under an extended ceiling, then clears', () => {
  const p = track()
  p.world.add(0, 1.05, 10, 10, 1.8, 14, 'beam')
  for (let i = 0; i < 60; i++) p.tick(run)
  assert.ok(p.p.z < 2.71)
  p.tick({...run, slide: true})
  for (let i = 0; i < 160; i++) p.tick(run)
  assert.equal(p.height, TUCKED)
  assert.ok(p.p.z > 6)
  for (let i = 0; i < 290; i++) p.tick(run)
  assert.equal(p.height, STANDING)
  assert.ok(p.p.z > 17)
})

test('mantle from a near miss, reject a vault under a low ceiling', () => {
  const p = track()
  p.world.add(0, -2, 6, 5, 3.5, 6, 'roof')
  p.p.z = 2.6
  p.p.y = 0.2
  p.grounded = false
  p.v.z = 8
  p.v.y = -2
  for (let i = 0; i < 70; i++) p.tick(run)
  assert.equal(p.p.y, 1.5)
  assert.ok(p.p.z > 3.2)
  const q = track()
  q.world.add(0, 0, 2, 4, 1.1, 0.7, 'vault')
  q.world.add(0, 2.1, 2, 5, 2, 3)
  for (let i = 0; i < 80; i++) q.tick({...run, vault: true})
  assert.ok(q.p.z < 1.35 && !q.climb)
})

test('both wall strips catch outer-edge jumps, release on push-off and cannot be chained in mid-air', () => {
  const course = new Course()
  for (const j of course.jumps.filter(j => j.side)) {
    const p = new Player(course.collision)
    const start = {x: j.x - 1.86 * j.side, y: j.y, z: j.z - 2}
    p.spawn(start)
    p.v.z = SPRINT
    p.tick({...run, jump: true, holdJump: true})
    assert.equal(p.wallSide, j.side)
    for (let i = 0; i < 75; i++) p.tick(run)
    p.tick({...run, jump: true, holdJump: true})
    assert.ok(p.v.x * j.side < -4 && p.v.y > 7)
    for (let i = 0; i < 54; i++) {
      p.tick(run)
      assert.equal(p.wallSide, 0)
    }
    p.spawn(start)
    p.v.z = SPRINT
    for (let i = 0; i < 280; i++) p.tick({...run, jump: i === 0, holdJump: true})
    assert.ok(p.grounded && p.p.z > j.z + j.gap)
    assert.equal(p.wallSide, 0)
  }
})

test('a slide can launch into a jump, and sprint speed cannot tunnel through thin walls', () => {
  const p = track()
  p.v.z = SPRINT
  p.tick({...run, slide: true})
  assert.equal(p.height, TUCKED)
  p.tick({...run, jump: true, holdJump: true})
  assert.ok(p.v.y > 8 && p.v.z > 10)
  assert.equal(p.height, STANDING)
  p.world.add(0, 0, 3, 4, 10, .025)
  for (let i=0;i<180;i++) p.tick({...run,vault:true})
  assert.ok(p.p.z < 2.69 && p.grounded)
  assert.equal(p.speed, 0)
})

test('fall and checkpoint reset clear movement state', () => {
  const game = new Run(new Player(new Course().collision))
  game.index = 3
  game.player.v.x = 6
  game.player.p.y = -20
  game.tick(idle)
  assert.ok(game.falling)
  for (let i = 0; i < 50; i++) game.tick(idle)
  assert.equal(game.falls, 1)
  assert.equal(game.player.speed, 0)
  assert.ok(Math.abs(game.player.p.y - sectors[3].y) < 1e-6)
  assert.equal(game.player.p.z, sectors[3].z)
  assert.equal(game.player.grounded, true)
})

