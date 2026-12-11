import { Player } from './src/player'
import { gaps, hazards, end } from './src/level'
const p = new Player()
let time = 0,
  wall = 0,
  slides = 0,
  vaults = 0
for (; time < 90 && p.s < 620; time += 1 / 120) {
  const gap = gaps.find((b) => end(b) > p.s)
  const dist = gap ? end(gap) - p.s : 100
  const slide = hazards.some(
    (b) => b.kind === 'duct' && b.s - p.s < 5 && b.s - p.s > -2,
  )
  const vault = hazards.some(
    (b) => b.kind === 'vault' && b.s - p.s < 1.45 && b.s > p.s,
  )
  const before = p.s
  const target =
    p.s > 232 && p.s < 253 ? 3.2 : p.s > 354 && p.s < 380 ? -3.2 : 0
  const offset = target - p.x - p.vx * 0.12
  const right = Math.abs(offset) > 0.32 ? Math.sign(offset) : 0
  p.tick(1 / 120, {
    forward: 1,
    right,
    sprint: true,
    jump: true,
    press: p.ground && dist < 1,
    slide,
    vault,
  })
  if (p.wall) wall += 1 / 120
  if (p.sliding) slides++
  if (p.climb && p.climb.t === 0) {
    if (p.climb.duration === 0.29) vaults++
  }
  if (p.s < before) throw Error('fell at ' + before)
}
console.log({ time, wall, slides, vaults, distance: p.s })
if (p.s < 620 || wall < 2 || slides < 400 || vaults !== 4)
  throw Error('course failed')
const idle = {
  forward: 0,
  right: 0,
  sprint: false,
  jump: false,
  press: false,
  slide: false,
  vault: false,
}
function check(ok: boolean, name: string) {
  if (!ok) throw Error(name)
}
function jumpHeight(held: boolean) {
  const runner = new Player()
  let high = 0
  for (let i = 0; i < 110; i++) {
    runner.tick(1 / 120, { ...idle, jump: held, press: i === 0 })
    high = Math.max(high, runner.y)
  }
  check(runner.ground && runner.y === 0, 'land on roof')
  return high
}
check(jumpHeight(true) > jumpHeight(false) + 0.4, 'variable jump')
const runner = new Player()
runner.s = 45
runner.vs = 10
const run = { ...idle, forward: 1, sprint: true }
for (let i = 0; i < 30; i++) runner.tick(1 / 120, run)
check(runner.s < 45.36 && runner.vs === 0, 'duct blocks standing player')
for (let i = 0; i < 150; i++) runner.tick(1 / 120, { ...run, slide: i < 28 })
check(runner.s > 49 && !runner.low, 'recover from crouch under duct')
runner.reset(3)
runner.s = 322.5
runner.vs = 10
for (let i = 0; i < 180; i++) runner.tick(1 / 120, run)
check(
  runner.s >= 295 && runner.s < 310 && runner.ground,
  'wall gap requires jump and restores checkpoint',
)
runner.reset(0)
runner.s = 17.4
runner.ground = false
runner.coyote = 0.08
runner.tick(1 / 120, { ...run, press: true, jump: true })
check(runner.vy > 8, 'coyote time')
runner.reset()
runner.y = 0.07
runner.ground = false
runner.vy = -2
for (let i = 0; i < 7; i++)
  runner.tick(1 / 120, { ...idle, press: i === 0, jump: true })
check(runner.vy > 7, 'jump buffering')
check(p.cp === 5, 'all checkpoints')
console.log('Movement checks passed')
