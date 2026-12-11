import { distance, lateral, type Cue, type Level } from './Level'
import type { Point } from './CollisionWorld'

export class Checkpoints {
  index = 0

  constructor(readonly level: Level) {}

  get current() { return this.level.checkpoints[this.index] }
  get section() { return this.current.section }

  advance(p: Point) {
    const next = this.level.checkpoints[this.index + 1]
    if (!next) return false
    const passed = distance(next.dir, p) - next.s
    if (passed < 0 || passed > 12 || Math.abs(lateral(next.dir, p) - next.lane) > next.width / 2 + 0.3) return false
    if (p.y < next.y - 0.15) return false
    this.index++
    return true
  }

  finished(p: Point) {
    const { finish } = this.level
    return this.index === this.level.checkpoints.length - 1 &&
      distance(finish.dir, p) >= finish.s &&
      Math.abs(lateral(finish.dir, p) - finish.lane) < 5.7 &&
      p.y >= finish.y - 0.1
  }

  cueAt(p: Point): Cue | null {
    for (const cue of this.level.cues) {
      const remaining = cue.s - distance(cue.dir, p)
      const tail = cue.action === 'sprint' ? 2 : cue.action.startsWith('wall') ? 1 : 0.4
      if (remaining > cue.range || remaining < -tail) continue
      if (Math.abs(lateral(cue.dir, p) - cue.lane) > Math.max(4.5, cue.width / 2 + 0.9)) continue
      return cue
    }
    return null
  }
}
