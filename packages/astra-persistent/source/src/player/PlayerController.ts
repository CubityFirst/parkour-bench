import { MathUtils, Vector3 } from 'three'
import { CollisionWorld, type Point } from '../world/CollisionWorld'
import type { MoveInput } from './Input'
import { ParkourSystem } from './ParkourSystem'
import { PlayerPhysics } from './PlayerPhysics'

export const WALK_SPEED = 6.1
export const SPRINT_SPEED = 11.35
const JUMP_SPEED = 8.35
const GRAVITY = 24
const COYOTE = 0.11
const BUFFER = 0.15

export type PlayerEvent = 'jump' | 'land' | 'step' | 'slide' | 'vault' | 'mantle' | 'wall'
export type EventSink = (event: PlayerEvent, intensity: number) => void

export class PlayerController {
  readonly body: PlayerPhysics
  readonly parkour: ParkourSystem
  readonly previous = new Vector3()
  yaw = 0
  pitch = 0
  stride = 0
  private slideTime = 0
  private slideCooldown = 0
  private coyote = 0
  private jumpBuffer = 0
  private vaultBuffer = 0
  private slideBuffer = 0
  private airTime = 0
  private footDistance = 0
  private jumping = false

  constructor(world: CollisionWorld, private emit: EventSink = () => {}) {
    this.body = new PlayerPhysics(world)
    this.parkour = new ParkourSystem(this.body)
  }

  get sliding() { return this.slideTime > 0 }
  get position() { return this.body.position }
  get speed() { return this.parkour.traverse?.exit.length() ?? this.body.speed }

  spawn(at: Point, yaw: number) {
    this.body.reset(at)
    this.parkour.reset()
    this.previous.copy(this.position)
    this.yaw = yaw
    this.pitch = -0.085
    this.stride = this.slideTime = this.slideCooldown = this.coyote = 0
    this.jumpBuffer = this.vaultBuffer = this.slideBuffer = this.airTime = this.footDistance = 0
    this.jumping = false
  }

  look(dx: number, dy: number, sensitivity: number) {
    this.yaw += dx * 0.002 * sensitivity
    this.pitch = MathUtils.clamp(this.pitch - dy * 0.002 * sensitivity, -1.48, 1.48)
  }

  step(dt: number, input: MoveInput) {
    const body = this.body
    const v = body.velocity
    const parkour = this.parkour
    this.previous.copy(body.position)
    body.refresh()

    this.jumpBuffer = input.jumpPressed ? BUFFER : Math.max(0, this.jumpBuffer - dt)
    this.vaultBuffer = input.vault ? 0.24 : Math.max(0, this.vaultBuffer - dt)
    this.slideBuffer = input.slidePressed ? 0.22 : Math.max(0, this.slideBuffer - dt)
    this.slideCooldown = Math.max(0, this.slideCooldown - dt)
    this.slideTime = Math.max(0, this.slideTime - dt)
    if (parkour.traverse) {
      parkour.stepTraverse(dt)
      if (!parkour.traverse) {
        this.airTime = 0
        this.emit('land', 0.28)
      }
      return
    }

    // Positive yaw looks right, zero faces the negative Z axis.
    const fx = Math.sin(this.yaw)
    const fz = -Math.cos(this.yaw)
    const length = Math.max(1, Math.hypot(input.forward, input.right))
    const dx = (fx * input.forward - fz * input.right) / length
    const dz = (fz * input.forward + fx * input.right) / length
    const pushing = !!(input.forward || input.right)
    const wasGrounded = body.grounded
    this.coyote = wasGrounded ? COYOTE : Math.max(0, this.coyote - dt)
    this.airTime = wasGrounded ? 0 : this.airTime + dt

    if (wasGrounded && !this.sliding && this.vaultBuffer && parkour.tryVault(fx, fz)) {
      this.vaultBuffer = this.coyote = this.jumpBuffer = 0
      this.emit('vault', 1)
      parkour.stepTraverse(dt)
      return
    }

    if (wasGrounded && !this.sliding && !this.slideCooldown && this.slideBuffer && body.speed > 4) {
      const current = body.speed
      const factor = Math.min(12.1, Math.max(current + 0.48, 7.7)) / current
      v.x *= factor
      v.z *= factor
      this.slideTime = 0.97
      this.slideCooldown = 1.14
      this.slideBuffer = 0
      this.emit('slide', 1)
    }
    const canStand = body.canStand()
    body.crouched = this.sliding || ((input.slide || this.slideBuffer > 0) && wasGrounded) || !canStand

    if (this.jumpBuffer && this.coyote && canStand) {
      v.y = JUMP_SPEED + (wasGrounded ? body.takeoffRise() : 0)
      this.slideTime = this.slideBuffer = this.coyote = this.jumpBuffer = 0
      body.crouched = body.grounded = false
      this.jumping = true
      this.emit('jump', 1)
    }

    if (!body.grounded && !parkour.run && !body.crouched && input.forward > 0 && this.airTime >= 0.07) {
      if (parkour.tryWallRun(fx, fz)) {
        this.coyote = 0
        this.jumping = false
        this.emit('wall', 1)
      }
    }

    if (parkour.run) {
      const kick = this.jumpBuffer > 0
      parkour.stepWall(dt, kick, input.forward)
      if (kick) {
        this.jumpBuffer = 0
        this.jumping = true
        this.emit('jump', 0.95)
      }
    } else {
      this.steer(dx, dz, input.sprint, pushing, dt)
      const gravity = this.jumping && v.y > 0 ? (input.jump ? 21 : 31.5) : GRAVITY
      v.y = Math.max(-48, v.y - gravity * dt)
    }

    const impact = -v.y
    const previousSpeed = body.speed
    body.move(dt)
    if (body.grounded) {
      if (!wasGrounded && impact > 2.5) {
        this.emit('land', MathUtils.clamp(impact / 11, 0.18, 1.3))
        const keep = this.slideBuffer || this.sliding ? 1 : 0.985
        v.x *= keep
        v.z *= keep
      }
      this.jumping = false
      parkour.land()
    } else if (body.hitSide && pushing && !body.crouched && v.y <= 1.8 && this.airTime > 0.09) {
      if (parkour.tryMantle(body.hitSide, dx, dz, previousSpeed)) {
        this.jumpBuffer = this.coyote = 0
        this.jumping = false
        this.emit('mantle', 1)
      }
    }

    if ((body.grounded || parkour.run) && !this.sliding && body.speed > 0.5) {
      const distance = body.speed * dt
      const strideLength = 1.32 + body.speed * 0.102
      this.stride += distance * Math.PI / strideLength
      this.footDistance += distance
      if (this.footDistance >= strideLength) {
        this.footDistance -= strideLength
        this.emit('step', MathUtils.clamp(body.speed / SPRINT_SPEED, 0.32, 1))
      }
    }
  }

  private steer(dx: number, dz: number, sprint: boolean, pushing: boolean, dt: number) {
    const { velocity: v, speed, grounded, crouched } = this.body
    if (this.sliding) {
      // Decay along the slide vector. Only allow a little steering during the slide.
      const next = Math.max(3.2, speed - (grounded ? 4.35 : 0.5) * dt)
      const turn = MathUtils.clamp((v.x * dz - v.z * dx) / Math.max(1, speed), -0.7, 0.7) * dt * 1.8
      const angle = Math.atan2(v.z, v.x) + turn
      if (speed > 0.05) {
        v.x = Math.cos(angle) * next
        v.z = Math.sin(angle) * next
      }
      return
    }
    if (!grounded && !pushing) return
    const max = crouched ? 4.1 : sprint ? SPRINT_SPEED : WALK_SPEED
    // Releasing sprint mid-leap must not brake the runner in the air.
    const target = grounded ? max : Math.max(max, speed)
    const changeX = dx * target - v.x
    const changeZ = dz * target - v.z
    const change = Math.hypot(changeX, changeZ)
    if (change < 0.0001) return
    const accel = grounded ? (pushing ? 40 : 33) : 11.5
    const factor = Math.min(1, accel * dt / change)
    v.x += changeX * factor
    v.z += changeZ * factor
  }
}
