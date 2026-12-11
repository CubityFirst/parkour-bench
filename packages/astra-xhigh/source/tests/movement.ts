import { Session } from '../src/session.ts'
import { Runner, STEP, type Input } from '../src/player/runner.ts'
import { gates, walls } from '../src/world/course.ts'

function assert(ok: boolean, reason: string) {
  if (!ok) throw new Error(reason)
}
const still: Input = {
  forward: 0,
  right: 0,
  sprint: false,
  jump: false,
  jumpPress: false,
  slidePress: false,
  vault: false,
}
const sprint = { ...still, forward: 1, sprint: true }
const p = new Runner()
const move = (duration: number, input = sprint) => {
  for (let i = 0; i < Math.round(duration / STEP); i++) p.update(input)
}

function height(hold: number) {
  p.reset(gates[0])
  let y = 0
  for (let i = 0; i < 120; i++) {
    p.update({ ...still, jumpPress: i === 0, jump: i * STEP < hold })
    y = Math.max(p.y, y)
  }
  assert(p.grounded && p.y === 0, 'landing')
  return y
}
assert(height(0.4) - height(0.05) > 0.35, 'variable jump height')

p.reset(gates[0])
move(2)
assert(Math.abs(p.s - 14.365) < 0.001 && p.vs === 0, 'sprint collision')
p.update({ ...still, vault: true })
move(0.7)
assert(p.s > 16 && !p.climb && p.grounded, 'vault from a stop')

p.reset({ x: 0, y: 0, s: 30 })
move(0.59)
assert(!p.grounded && p.y < 0, 'over edge')
p.update({ ...sprint, jumpPress: true, jump: true })
assert(p.vy > 7, 'coyote jump')
p.reset(gates[0])
p.update({ ...still, jump: true, jumpPress: true })
move(0.62, { ...still, jump: true })
p.update({ ...still, jump: true, jumpPress: true })
move(0.1, { ...still, jump: true })
assert(!p.grounded && p.vy > 6, 'jump buffering')

p.reset({ x: 0, s: 49, y: 0 })
move(1)
assert(p.s < 54.4 && !p.low, 'standing blocked by duct')
p.update({ ...sprint, slidePress: true })
move(0.18)
assert(p.underDuct && p.low, 'duct entry')
p.update({ ...sprint, jump: true, jumpPress: true })
assert(p.underDuct && p.grounded, 'jump through low ceiling')
move(0.9)
assert(!p.low && p.s > 58, 'slide exit')

p.reset(gates[0])
move(0.45)
p.update({ ...sprint, slidePress: true })
p.update({ ...sprint, jump: true, jumpPress: true })
assert(!p.grounded && !p.low && p.vy > 8, 'slide jump')

for (const [index, wall] of walls.entries()) {
  const side = index === 0 ? -1 : 1
  p.reset({ x: wall.x - side * 1.75, s: wall.a - 1, y: wall.y - 4.8 })
  move(0.48)
  p.update({ ...sprint, jump: true, jumpPress: true })
  move(0.62)
  assert(p.wallSide === side && p.y > wall.y - 4.8, 'wall ride')
  p.update({ ...sprint, jump: true, jumpPress: true })
  assert(!p.wallSide && p.vx * side < 0 && p.vy > 7, 'wall kick')
  move(0.3, { ...sprint, right: side })
  assert(!p.wallSide, 'wall reattach')
}

p.reset({ x: 4, s: 88, y: 0 })
move(1)
assert(p.s < 89.6 && p.vs === 0, 'checkpoint post collision')
p.reset({ x: 8, s: 349, y: -1.6 })
p.yaw = -Math.PI / 2
move(0.5, { ...sprint, vault: true })
assert(!p.climb && p.x > 6.9, 'cannot vault tall wall')

const events: string[] = []
const session = new Session(
  () => {},
  (e) => events.push(e),
)
session.start()
session.player.reset({ ...gates[1], s: 89.8 })
for (let i = 0; i < 15; i++) session.update(sprint)
assert(session.checkpoint === 1, 'missed checkpoint')
session.player.reset({ x: -12, s: 96, y: 0 })
for (let i = 0; i < 120 && !events.includes('respawn'); i++) session.update(sprint)
assert(session.player.s === 90 && session.player.speed === 0 && session.player.grounded, 'fall reset')
assert(events.join(',') === 'checkpoint,respawn' && session.time > 0, 'clock persisted')
session.start()
assert(!session.time && !session.checkpoint, 'new run reset')
console.log('Movement, wall jumps, collisions and checkpoint recovery passed')
