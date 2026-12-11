import { PlayerController, type EventSink } from '../player/PlayerController'
import type { MoveInput } from '../player/Input'
import { Checkpoints } from '../world/Checkpoints'
import { Level, heading, position } from '../world/Level'

export type RunEvent = 'checkpoint' | 'finish' | 'fall' | 'respawn'

/** One time trial. Screen transitions and the audio clock live outside the fixed simulation. */
export class Run {
  readonly player: PlayerController
  readonly route: Checkpoints
  elapsed = 0
  falls = 0
  complete = false
  fallTime = 0

  constructor(level: Level, private emit: (event: RunEvent) => void = () => {}, onMove?: EventSink) {
    this.route = new Checkpoints(level)
    this.player = new PlayerController(level.world, onMove)
    this.restart()
  }

  restart() {
    this.elapsed = 0
    this.complete = false
    this.falls = 0
    this.route.index = 0
    this.spawn()
  }

  respawn() {
    this.spawn()
    this.emit('respawn')
  }

  private spawn() {
    const cp = this.route.current
    this.player.spawn(position(cp), heading(cp.dir))
    this.fallTime = 0
  }

  step(dt: number, input: MoveInput) {
    if (this.complete) return
    this.elapsed += dt
    if (this.fallTime > 0) {
      this.fallTime -= dt
      if (this.fallTime <= 0) this.respawn()
      return
    }
    this.player.step(dt, input)
    const p = this.player.position
    if (p.y < -11.5) {
      this.falls++
      this.fallTime = 0.23
      this.emit('fall')
    } else if (this.route.advance(p)) {
      this.emit('checkpoint')
    } else if (this.route.finished(p)) {
      this.complete = true
      this.emit('finish')
    }
  }
}
