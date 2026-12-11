import { Runner, STEP, type Input, type Action } from './player/runner.ts'
import { gates, finish } from './world/course.ts'
export type Event = 'checkpoint' | 'finish' | 'respawn'
export class Session {
  checkpoint = 0
  ticks = 0
  finished = false
  readonly player: Runner
  constructor(
    sound: (type: Action, volume?: number) => void,
    private event: (e: Event) => void,
  ) {
    this.player = new Runner(sound)
  }
  get time() {
    return this.ticks * STEP
  }
  start() {
    this.finished = false
    this.ticks = 0
    this.checkpoint = 0
    this.player.reset(gates[0])
  }
  respawn() {
    this.player.reset(gates[this.checkpoint])
    this.event('respawn')
  }
  update(input: Input) {
    if (this.finished) return
    this.ticks++
    const p = this.player
    p.update(input)
    if (p.y < gates[this.checkpoint].y - 8) {
      this.respawn()
      return
    }
    const next = gates[this.checkpoint + 1]
    if (next && p.s >= next.s && p.y >= next.y - 0.1) {
      this.checkpoint++
      this.event('checkpoint')
    }
    if (!next && p.s >= finish.s && p.y >= finish.y - 0.1 && Math.abs(p.x - finish.x) < 6) {
      this.finished = true
      this.event('finish')
    }
  }
}
