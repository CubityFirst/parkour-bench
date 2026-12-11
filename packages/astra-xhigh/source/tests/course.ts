import { Runner, STEP, type Action, type Input } from '../src/player/runner.ts'
import { finish, gates, decks, lane, slides, obstacles, nearby } from '../src/world/course.ts'

function check(ok: boolean, reason: string) {
  if (!ok) throw new Error(reason)
}
const forward: Input = {
  forward: 1,
  right: 0,
  sprint: true,
  jump: false,
  jumpPress: false,
  vault: false,
  slidePress: false,
}
function run(start: number, takeoff: number, hold: number, slide: number) {
  const events: string[] = []
  const runner: Runner = new Runner((type: Action) => {
    if (type !== 'step') events.push(type + '@' + Math.round(runner.s))
  })
  runner.reset(gates[start])
  let lastJump = -1,
    lastSlide = -1,
    lowAt = 0,
    gatesHit = start
  for (let tick = 0; tick < STEP ** -1 * 100; tick++) {
    const s = runner.s
    const d = decks.findIndex((deck) => deck.launch !== undefined && deck.b > s && deck.b - s < takeoff)
    const press = (d >= 0 && d !== lastJump) || (s >= 557 && s < 558 && lastJump !== -2)
    if (press) {
      lastJump = d < 0 ? -2 : d
      lowAt = tick + hold / STEP
    }
    const t = slides.findIndex((o) => o.a > s && o.a - s < slide)
    const slidePress = t >= 0 && t !== lastSlide
    if (slidePress) lastSlide = t
    const vault = obstacles.some((o) => o.kind === 'vault' && o.a > s && o.a - s < 2)
    runner.yaw = Math.atan2(lane(s + 5) - runner.x, 5)
    runner.update({ ...forward, jump: tick < lowAt, jumpPress: press, slidePress, vault })
    const { x, y, height } = runner
    for (const o of nearby(runner.s))
      check(
        !(
          x > o.l - 0.309 &&
          x < o.r + 0.309 &&
          runner.s > o.a - 0.309 &&
          runner.s < o.b + 0.309 &&
          y < o.y - 0.001 &&
          y + height > o.bottom + 0.001
        ),
        'Overlap ' + o.kind + ' at ' + s,
      )
    const gate = gates[gatesHit + 1]
    if (gate && runner.s >= gate.s && Math.abs(runner.x - gate.x) < 4) gatesHit++
    if (runner.s >= finish.s && Math.abs(runner.x - finish.x) < 4) {
      check(gatesHit === 5, 'Missed gate')
      if (!start) {
        for (const [name, count] of [
          ['vault', 3],
          ['wall', 2],
          ['slide', 5],
        ] as const) {
          check(events.filter((e) => e.startsWith(name)).length === count, name + ' count ' + events)
        }
        check(
          events.some((e) => e.startsWith('mantle@55')),
          'No ledge climb',
        )
      }
      return (tick * STEP).toFixed(2)
    }
    if (runner.y < -7 || runner.s < s - 0.1) break
  }
  throw new Error(
    'Failed near ' + runner.s + ' x ' + runner.x + ' y ' + runner.y + ' after ' + events.join(', '),
  )
}
for (const [takeoff, hold, slide] of [
  [1.5, 0.35, 4],
  [0.7, 0.16, 2],
  [2.1, 0.45, 5.5],
]) {
  console.log('Course clear in', run(0, takeoff, hold, slide), 'seconds at', takeoff, 'm takeoff')
}
for (let i = 1; i < gates.length; i++) run(i, 1.5, 0.35, 4)
console.log('All checkpoint spawns clear')
