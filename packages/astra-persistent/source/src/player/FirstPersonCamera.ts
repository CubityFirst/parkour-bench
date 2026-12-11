import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { PlayerController, SPRINT_SPEED, type PlayerEvent } from './PlayerController'

export class FirstPersonCamera {
  private eye = 1.64
  private bob = 0
  private roll = 0
  private spring = 0
  private impulse = 0
  private vaultY = 0
  private airFov = 0
  private previous = new Vector3()
  reduced = false

  constructor(private camera: PerspectiveCamera, private player: PlayerController) {}

  reset() {
    this.eye = this.player.body.crouched ? 0.77 : 1.64
    this.bob = this.roll = this.spring = this.impulse = this.airFov = 0
    this.vaultY = this.player.position.y
    this.update(0, 1)
  }

  react(event: PlayerEvent, intensity: number) {
    if (event === 'land') this.impulse = -3.4 * intensity
    if (event === 'jump') this.impulse = 1.08
  }

  update(dt: number, alpha: number) {
    const player = this.player
    const { body, parkour, stride } = player
    const cam = this.camera
    const { velocity: v, speed } = body
    const motion = this.reduced ? 0.1 : 1
    const running = MathUtils.smoothstep(speed, 3.2, SPRINT_SPEED)
    const strafe = (v.x * Math.cos(player.yaw) + v.z * Math.sin(player.yaw)) / SPRINT_SPEED
    const side = parkour.run?.side ?? 0
    const path = parkour.traverse
    const reach = path ? Math.sin(Math.PI * path.time / path.duration) : 0
    const slide = player.sliding ? 1 : 0
    this.roll = MathUtils.damp(this.roll, -0.032 * strafe - 0.16 * side - slide * 0.034 - reach * 0.047, 10, dt)
    this.eye = MathUtils.damp(this.eye, body.crouched ? 0.76 : 1.64, body.crouched ? 23 : 12, dt)
    if (body.crouched && !body.canStand()) this.eye = Math.min(this.eye, 0.98)
    this.bob = MathUtils.damp(this.bob, body.grounded && !body.crouched ? Math.min(speed / 10, 1) : 0, 12, dt)
    // Damped landing recoil. Small substeps prevent long frames from exploding the spring.
    for (let t = Math.min(dt, 0.2); t > 0; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120)
      this.impulse -= (270 * this.spring + 23 * this.impulse) * h
      this.spring += this.impulse * h
    }

    this.previous.lerpVectors(player.previous, body.position, alpha)
    if (path) {
      // The runner tucks their knees, so the eyes follow a gentler arc than the feet.
      const t = path.time / path.duration
      this.vaultY = MathUtils.lerp(path.start.y, path.end.y, MathUtils.smoothstep(t, 0, 1))
        + reach * (path.kind === 'vault' ? 0.53 : 0.14)
    } else {
      this.vaultY = this.previous.y
    }
    const sway = this.bob * motion * Math.sin(stride) * 0.026
    cam.position.set(
      this.previous.x + Math.cos(player.yaw) * sway,
      this.vaultY + this.eye + motion * (this.spring - Math.cos(2 * stride) * 0.023 * this.bob),
      this.previous.z + Math.sin(player.yaw) * sway,
    )
    cam.rotation.set(
      player.pitch - motion * (reach * 0.085 - this.spring * 0.13),
      -player.yaw,
      motion * (this.roll + this.bob * Math.sin(stride) * 0.003),
      'YXZ',
    )
    const amount = running * 6.2 + slide * 1.2 + Math.abs(side) * 1.5
    this.airFov = MathUtils.damp(this.airFov, path ? this.airFov : amount, 5, dt)
    cam.fov = 74 + motion * this.airFov
    cam.updateProjectionMatrix()
  }
}
