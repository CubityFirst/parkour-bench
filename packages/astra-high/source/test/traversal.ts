import { Runner, dt, clamp, type Action, type Input } from '../src/runner'
import { pads, solids, walls, checks, finish } from '../src/course'

function assert(test: boolean, message: string) {
  if (!test) throw Error(message)
}
const neutral: Input = { forward: 0, right: 0, jump: false, sprint: false, vault: false, duck: false }
const sprint = { ...neutral, forward: 1, sprint: true }
const vents = solids.filter((b) => b.kind === 'duct')
const obstacles = solids.filter((b) => b.kind === 'vault')
// Use normal controller inputs only. Aim for the next launch plate or bridge.
const targets = [
  ...pads,
  { x: -1, d: 174 },
  { x: -1, d: 192 },
  { x: 5, d: 311 },
  { x: 5, d: 327 },
  { x: 0, d: finish },
].sort((a, b) => a.d - b.d)
function traverse(takeoff: number, wallJump: boolean) {
  const events: Action[] = []
  const p = new Runner((e) => events.push(e))
  const sides = new Set<number>()
  let airtime = 0
  while (!p.complete && p.elapsed < 100) {
    const target = targets.find((a) => a.d > p.d)
    if (target) p.yaw = clamp(Math.atan2(target.x - p.x, Math.max(3, target.d - p.d)), -0.46, 0.46)
    const launch = pads.some((a) => a.d > p.d && a.d - p.d < takeoff)
    if (p.wallSide) sides.add(p.wallSide)
    if (p.grounded) airtime = 0
    else airtime += dt
    const before = p.d
    p.step({
      ...sprint,
      vault: obstacles.some((b) => b.near - p.d < 1.5 && b.near > p.d),
      duck: vents.some((b) => b.near - p.d < 3.85 && b.near > p.d),
      jump: launch || (airtime > 0 && airtime < 0.21) || (wallJump && p.wallSide !== 0 && p.wallTime > 0.87),
    })
    assert(p.d >= before - 0.1, 'fell at ' + before + ' x ' + p.x)
    assert(p.speed > 0 || p.climb !== null, 'stuck at ' + p.d + ' x ' + p.x)
  }
  assert(p.complete, 'did not finish, reached ' + p.d)
  assert(
    p.checkpoint === checks.length - 1 && events.filter((e) => e === 'checkpoint').length === 5,
    'missed checkpoint',
  )
  assert(events.filter((e) => e === 'vault').length >= obstacles.length, 'missed vault')
  assert(events.filter((e) => e === 'slide').length === vents.length, 'missed slide')
  assert(sides.has(1) && sides.has(-1), 'missed a wall')
  assert(p.elapsed > 60 && p.elapsed < 120, 'course duration')
  console.log('Completed in ' + p.elapsed.toFixed(2) + ' s, takeoff ' + takeoff + ' m, wall jump ' + wallJump)
}
traverse(1.2, false)
traverse(0.65, true)
traverse(1.8, true)

for (const { d, x, y } of walls) {
  const p = new Runner()
  p.d = d - 1
  p.x = x
  p.y = y
  p.vd = 10.4
  for (let i = 0; i < 240 && p.d > d - 2; i++) p.step(sprint)
  assert(p.d < d && p.speed < 0.01, 'fall should reset without velocity')
}
const p = new Runner()
for (let i = 0; i < 240; i++) p.step(sprint)
assert(p.d < 13 && p.vd === 0, 'ran through barrier')
p.step({ ...sprint, vault: true })
assert(!!p.climb, 'stationary vault')
for (let i = 0; i < 50; i++) p.step(sprint)
assert(p.d > 13 && p.grounded, 'vault landing')
// Step through the collision cases most likely to break at section seams.
const edge = new Runner()
Object.assign(edge, { x: -3, d: 86.61, y: -0.58, vy: -7, vd: 10.4, grounded: false })
edge.step(sprint)
assert(!!edge.climb, 'a reachable ledge should start a mantle')
for (let i = 0; i < 45; i++) edge.step(sprint)
assert(edge.grounded && edge.y === 0 && edge.d > 87, 'mantle landing')

const duck = new Runner()
Object.assign(duck, { d: 56.1, y: 0, vd: 10.4 })
for (let i = 0; i < 30; i++) duck.step(sprint)
assert(duck.d < 58.4 && duck.vd === 0, 'standing runner passed through duct')
for (let i = 0; i < 28; i++) duck.step({ ...sprint, duck: true })
for (let i = 0; i < 15; i++) duck.step(sprint)
assert(duck.height < 1.12, 'stood up under low ceiling')
for (let i = 0; i < 110; i++) duck.step(sprint)
assert(duck.height === 1.8 && duck.d > 62, 'failed to stand after duct')

const late = new Runner()
Object.assign(late, { d: 32, vd: 10.4 })
for (let i = 0; i < 10; i++) late.step(sprint)
assert(!late.grounded, 'expected player beyond edge')
late.step({ ...sprint, jump: true })
assert(late.vy > 8, 'coyote jump')
const jump = new Runner()
Object.assign(jump, { y: 2.19, vy: -3, grounded: false })
for (let i = 0; i < 11; i++) jump.step({ ...neutral, jump: true })
assert(jump.vy > 6, 'jump before landing should buffer')
const height = (hold: boolean) => {
  const r = new Runner()
  let peak = 0
  for (let i = 0; i < 120; i++) {
    r.step({ ...neutral, jump: hold || i === 0 })
    peak = Math.max(peak, r.y)
  }
  return peak
}
assert(height(true) > height(false) + 0.6, 'variable jump height')

const slide = new Runner()
slide.vd = 9
slide.step({ ...sprint, duck: true })
slide.step({ ...sprint, jump: true })
assert(slide.vy > 8 && !slide.slide && slide.vd >= 9, 'jump out of slide')
const resume = new Runner()
resume.checkpoint = 3
resume.d = 362
resume.x = 7
resume.y = -9.98
resume.vy = -8
resume.grounded = false
resume.step(sprint)
assert(resume.d === checks[3].d && resume.x === checks[3].x && resume.speed === 0, 'checkpoint fall')
console.log('Collision, recovery, crouch, slide jump, variable jump, coyote time and buffering passed')
