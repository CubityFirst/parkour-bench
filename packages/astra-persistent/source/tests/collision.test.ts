import test from 'node:test'
import assert from 'node:assert/strict'
import { MathUtils } from 'three'
import { neutralInput } from '../src/player/Input'
import { PlayerController } from '../src/player/PlayerController'
import { HEIGHT, RADIUS, STEP } from '../src/player/PlayerPhysics'
import { clearAt, CollisionWorld } from '../src/world/CollisionWorld'
import { heading, Level, position } from '../src/world/Level'

test('a pole thinner than one sprint step stops the runner and allows strafing away', () => {
  const world = new CollisionWorld()
  world.box('roof', 0, -1, 0, 40, 1, 40)
  world.box('prop', 0, 0, -5, 0.045, 4, 0.045)
  const player = new PlayerController(world)
  player.spawn({ x: 0, y: 0, z: 0 }, 0)
  const input = { ...neutralInput(), forward: 1, sprint: true }
  for (let n = 0; n < 120; n++) player.step(STEP, input)
  assert.ok(Math.abs(player.position.z + 5 - RADIUS - 0.0225) < 1e-5)
  input.right = 1
  for (let n = 0; n < 100; n++) player.step(STEP, input)
  assert.ok(player.position.x > 3 && player.position.z < -8)
})

test('fixed-seed movement across every roof never embeds the player in a solid', t => {
  const random = MathUtils.seededRandom
  random(2112)
  const level = new Level()
  const player = new PlayerController(level.world)
  const solids = level.world.solids
  let steps = 0
  for (const roof of level.features.filter(feature => feature.kind === 'deck')) {
    for (let attempt = 0; attempt < 20; attempt++) {
      let at = position(roof, 0, roof.h)
      for (let choice = 0; choice < 100; choice++) {
        at = position(roof, (random() - 0.5) * (roof.w - 0.7), roof.h, (random() - 0.5) * (roof.d - 0.7))
        if (clearAt(solids, at.x, at.y, at.z, RADIUS, HEIGHT)) break
      }
      assert.ok(clearAt(solids, at.x, at.y, at.z, RADIUS, HEIGHT))
      player.spawn(at, heading(roof.dir) + (random() - 0.5) * Math.PI * 2)
      const input = neutralInput()
      for (let n = 0; n < 350 && player.position.y >= -11.5; n++) {
        if (n % 32 === 0) {
          input.forward = random() < 0.8 ? 1 : -1
          input.right = random() < 0.6 ? 0 : (random() < 0.5 ? 1 : -1)
          input.sprint = random() < 0.8
          input.vault = random() < 0.48
          player.yaw += (random() - 0.5) * 0.8
        }
        input.jumpPressed = random() < 0.022
        input.jump = input.jumpPressed || (input.jump && random() > 0.024)
        input.slidePressed = random() < 0.009
        input.slide = input.slidePressed || (input.slide && random() > 0.025)
        player.step(STEP, input)
        steps++
        const { x, y, z } = player.position
        // Check the whole world independently of the collision grid's candidate list.
        if (!Number.isFinite(x + y + z) || !clearAt(solids, x, y, z, RADIUS, player.body.height)) {
          assert.fail(`Invalid position at step ${steps} on roof ${roof.s} (${x}, ${y}, ${z})`)
        }
      }
    }
  }
  t.diagnostic('Checked ' + steps + ' movement steps')
})
