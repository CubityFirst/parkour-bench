import { Player, STEP } from '../player/Player'
import type { Command } from '../player/Input'
import { finish, sectors } from '../world/Course'

export type RunEvent = 'respawn' | 'checkpoint' | 'finish' | 'fall'

export class Run {
  index = 0
  elapsed = 0
  active = false
  complete = false
  falling = 0
  falls = 0

  constructor(readonly player: Player, private notify: (event: RunEvent) => void = () => {}) {
    this.reset()
  }

  reset() {
    this.index = this.elapsed = this.falling = this.falls = 0
    this.active = this.complete = false
    this.player.spawn(sectors[0])
  }

  retry() {
    this.falling = 0
    this.player.spawn(sectors[this.index])
    this.notify('respawn')
  }

  tick(command: Command) {
    if (this.complete) return
    if (command.forward || command.right || command.jump) this.active = true
    if (this.active) this.elapsed += STEP
    if (this.falling > 0) {
      this.falling -= STEP
      if (this.falling <= 0) this.retry()
      return
    }
    this.player.tick(command)
    const p = this.player.p
    if (p.y < sectors[this.index].y - 9) {
      this.falls++
      this.falling = 0.34
      this.notify('fall')
      return
    }

    // Require a safe landing on the new roof before making it the respawn point.
    const next = sectors[this.index + 1]
    if (next && p.z >= next.z && Math.abs(p.x - next.x) <= 8.55 && this.player.grounded) {
      this.index++
      this.notify('checkpoint')
    }
    if (this.index === sectors.length - 1 && Math.abs(p.x - finish.x) < 4.5 &&
      p.z >= finish.z && p.z < finish.z + 3 && p.y >= finish.y - 0.02 && p.y < finish.y + 4) {
      this.complete = true
      this.notify('finish')
    }
  }
}

