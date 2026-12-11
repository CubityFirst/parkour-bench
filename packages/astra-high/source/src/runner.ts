import { nearby, checks, finish, type Box } from './course'

export const dt = 1 / 120
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const radius = 0.31,
  stand = 1.8,
  low = 0.91
const footprint = (b: Box, x: number, d: number) =>
  x + radius > b.left && x - radius < b.right && d + radius > b.near && d - radius < b.far
const overlaps = (b: Box, y: number, h: number) => y + h > b.y + 0.00001 && y < b.top - 0.00001
export type Action = 'jump' | 'slide' | 'land' | 'step' | 'checkpoint' | 'finish' | 'vault' | 'reset' | 'wall'
export interface Input {
  forward: number
  right: number
  sprint: boolean
  jump: boolean
  duck: boolean
  vault: boolean
}
export type Climb = {
  t: number
  duration: number
  x: number
  d: number
  y: number
  endX: number
  endD: number
  endY: number
  vx: number
  vd: number
  lift: number
}
export class Runner {
  x = 0
  d = 0
  y = 0
  yaw = 0
  pitch = -0.075
  vx = 0
  vd = 0
  vy = 0
  height = stand
  grounded = true
  slide = 0
  wallSide = 0
  wallTime = 0
  climb: Climb | null = null
  checkpoint = 0
  elapsed = 0
  complete = false
  stride = 0
  impact = 0
  private launched = false
  private jumping = false
  private ducking = false
  private vaultBuffer = 0
  private buffered = 0
  private grace = 0
  private cut = false
  private wall: Box | null = null
  private stepDistance = 0
  constructor(public sound: (action: Action) => void = () => {}) {
    this.respawn()
  }
  get speed() {
    return Math.hypot(this.vx, this.vd)
  }
  respawn(full = false) {
    if (full) {
      this.elapsed = 0
      this.checkpoint = 0
      this.complete = false
    }
    const p = checks[this.checkpoint]
    this.x = p.x
    this.d = p.d
    this.y = p.y
    this.yaw = 0
    this.pitch = -0.14
    this.vx =
      this.vd =
      this.vy =
      this.wallSide =
      this.wallTime =
      this.slide =
      this.buffered =
      this.vaultBuffer =
        0
    this.impact = this.stride = this.stepDistance = 0
    this.launched = this.jumping = this.ducking = this.cut = false
    this.climb = this.wall = null
    this.height = stand
    this.grounded = true
    this.grace = 0.105
    this.sound('reset')
  }
  private clear(x: number, d: number, y: number, h: number, skip?: Box) {
    return !nearby(d).some((b) => b !== skip && footprint(b, x, d) && overlaps(b, y, h))
  }
  // Plan a lift, a horizontal traverse, then a drop. Check the swept volume
  // before committing, including headroom above the take-off and landing.
  private traverse(b: Box, mantle: boolean) {
    if (this.climb || this.height < stand || this.wallSide) return false
    const rise = b.top - this.y
    if (rise < 0.00001 || rise > (mantle ? 1.52 : 1.35)) return false
    const ax = Math.sin(this.yaw),
      ad = Math.cos(this.yaw)
    const forward = this.d < b.near ? 1 : this.d > b.far ? -1 : 0
    const across = this.x < b.left ? 1 : this.x > b.right ? -1 : 0
    if ((forward && ad * forward < 0.58) || (!forward && ax * across < 0.58)) return false
    const endD = forward
      ? mantle
        ? forward > 0
          ? b.near + 0.55
          : b.far - 0.55
        : forward > 0
          ? b.far + 0.48
          : b.near - 0.48
      : this.d
    const endX = forward
      ? clamp(this.x, b.left + 0.33, b.right - 0.33)
      : across > 0
        ? b.left + 0.55
        : b.right - 0.55
    const lift = b.top + 0.08
    const endY = mantle ? b.top : this.y
    if (
      Math.hypot(endX - this.x, endD - this.d) > 3.15 ||
      !this.clear(this.x, this.d, this.y, stand + lift - this.y, b) ||
      !this.clear(endX, endD, endY, stand + lift - endY)
    )
      return false
    for (let i = 0; i <= 12; i++)
      if (!this.clear(this.x + ((endX - this.x) * i) / 12, this.d + ((endD - this.d) * i) / 12, lift, stand))
        return false
    const speed = Math.max(mantle ? 4 : 6, this.speed)
    this.climb = {
      t: 0,
      duration: mantle ? 0.31 : 0.355,
      x: this.x,
      d: this.d,
      y: this.y,
      endX,
      endD,
      endY,
      vx: ax * speed,
      vd: ad * speed,
      lift,
    }
    this.vy = this.grace = this.buffered = 0
    this.grounded = false
    this.vaultBuffer = 0
    this.sound('vault')
    return true
  }
  private animateClimb(c: Climb) {
    const t = (c.t = Math.min(1, c.t + dt / c.duration))
    const across = clamp((t - 0.27) / 0.48, 0, 1)
    this.d = c.d + (c.endD - c.d) * across
    this.x = c.x + (c.endX - c.x) * across
    this.y =
      c.lift -
      (c.lift - c.y) * Math.pow(1 - clamp(t / 0.27, 0, 1), 2) -
      (c.lift - c.endY) * Math.pow(clamp((t - 0.75) / 0.25, 0, 1), 2)
    if (t === 1) {
      this.climb = null
      this.vx = c.vx
      this.vd = c.vd
      this.impact = 0.06
      this.grounded = !this.clear(this.x, this.d, this.y - 0.02, stand)
    }
  }
  private moveAxis(axis: 'x' | 'd', delta: number) {
    if (!delta) return
    const xAxis = axis === 'x'
    this[axis] += delta
    for (const b of nearby(this.d)) {
      if (!footprint(b, this.x, this.d) || !overlaps(b, this.y, this.height)) continue
      this[axis] = delta > 0 ? (xAxis ? b.left : b.near) - radius : (xAxis ? b.right : b.far) + radius
      if (b.kind === 'roof' && !this.grounded && this.vy < 0 && this.vy > -11 && this.traverse(b, true))
        return
      if (xAxis) this.vx = 0
      else this.vd = 0
    }
  }
  step(input: Input) {
    if (this.complete) return
    this.elapsed += dt
    this.impact *= Math.exp(-dt * 11)
    if (input.jump && !this.jumping) this.buffered = 0.15
    this.jumping = input.jump
    const newSlide = input.duck && !this.ducking
    this.ducking = input.duck
    if (this.climb) {
      this.animateClimb(this.climb)
      return
    }
    const boxes = nearby(this.d)
    if (this.grounded) {
      this.grace = 0.105
      this.launched = false
      this.wall = null
      this.wallTime = 0
      if (newSlide && this.speed > 3.8 && this.height === stand) {
        const boost = Math.min(1.09, 11.35 / this.speed)
        this.slide = 1.05
        this.vx *= boost
        this.vd *= boost
        this.sound('slide')
      }
    }
    this.slide = Math.max(0, this.slide - dt)
    this.height = this.slide > 0 || input.duck || !this.clear(this.x, this.d, this.y, stand) ? low : stand
    this.vaultBuffer = input.vault ? 0.19 : Math.max(0, this.vaultBuffer - dt)
    if (this.vaultBuffer > 0 && this.height === stand) {
      for (const b of boxes) {
        if (b.kind !== 'vault' && b.kind !== 'unit' && b.kind !== 'roof' && b.kind !== 'pipes') continue
        if (
          !footprint(b, this.x + Math.sin(this.yaw) * 1.36, this.d + Math.cos(this.yaw) * 1.36) &&
          !footprint(b, this.x + Math.sin(this.yaw) * 0.45, this.d + Math.cos(this.yaw) * 0.45)
        )
          continue
        if (this.traverse(b, b.kind !== 'vault')) return
      }
    }
    const mag = Math.max(1, Math.hypot(input.forward, input.right))
    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw)
    const dx = (sin * input.forward + cos * input.right) / mag,
      dd = (cos * input.forward - sin * input.right) / mag
    const speed = this.height === low ? 4 : input.sprint ? 10.4 : 6.4
    if (this.slide > 0) {
      const drag = Math.max(0, 1 - (dt * 3.3) / Math.max(this.speed, 0.1))
      this.vx *= drag
      this.vd *= drag
    } else if (this.grounded || dx || dd) {
      const mx = dx * speed - this.vx,
        md = dd * speed - this.vd
      const rate = this.grounded ? (dx || dd ? 41 : 48) : 12
      const f = Math.min(1, (rate * dt) / (Math.hypot(mx, md) || 1))
      this.vx += mx * f
      this.vd += md * f
    }

    // The same wall can be latched only once per airborne interval.
    if (this.launched && !this.grounded && !this.wall && this.vd > 7 && dd > 0.45 && this.height === stand) {
      for (const b of boxes) {
        if (
          b.kind !== 'wall' ||
          this.d < b.near + 2 ||
          this.d > b.far - 4 ||
          this.y < b.top - 6.1 ||
          this.y > b.top - 2
        )
          continue
        const distance = Math.max(this.x - b.right, b.left - this.x)
        if (distance < 1.85) {
          this.wall = b
          this.wallSide = this.x < b.x ? 1 : -1
          this.vy = 1.75
          this.cut = false
          this.sound('wall')
          break
        }
      }
    }
    if (this.wallSide && this.wall) {
      this.wallTime += dt
      if (this.wallTime > 1.24 || this.d > this.wall.far - 3.8 || dd < 0.1) this.wallSide = 0
      else {
        this.vd = 11.3
        this.vx = this.wallSide * 5.3
      }
    }
    if (
      this.buffered > 0 &&
      (this.grace > 0 || this.wallSide) &&
      this.clear(this.x, this.d, this.y + 0.06, this.height)
    ) {
      if (this.wallSide) this.vx = -this.wallSide * 5.1
      this.vy = this.wallSide ? 7.8 : 8.65
      this.wallSide = this.buffered = this.grace = this.slide = 0
      this.grounded = false
      this.launched = true
      this.cut = true
      this.sound('jump')
    }
    if (!input.jump && this.cut) {
      if (this.vy > 5.25) this.vy = 5.25
      this.cut = false
    }
    this.grace = Math.max(0, this.grace - dt)
    this.buffered = Math.max(0, this.buffered - dt)
    this.moveAxis('x', this.vx * dt)
    if (this.climb) return
    this.moveAxis('d', this.vd * dt)
    if (this.climb) return

    const old = this.y
    this.vy -= (this.wallSide ? 2.65 : 23.5) * dt
    this.y += this.vy * dt
    const wasGrounded = this.grounded
    this.grounded = false
    for (const b of boxes) {
      if (!footprint(b, this.x, this.d)) continue
      if (old >= b.top - 0.00001 && this.y <= b.top && this.vy <= 0) {
        if (!wasGrounded && this.vy < -2) {
          this.impact = Math.min(0.18, -this.vy * 0.014)
          this.sound('land')
        }
        this.y = b.top
        this.vy = 0
        this.grounded = true
        this.wallSide = 0
      } else if (old + this.height <= b.y + 0.00001 && this.y + this.height >= b.y && this.vy >= 0) {
        this.y = b.y - this.height
        this.vy = 0
      }
    }
    if (this.y < -10) {
      this.respawn()
      return
    }
    if (this.grounded || this.wallSide) {
      const distance = this.speed * dt
      this.stepDistance += distance
      this.stride += distance * 1.44
      if (this.stepDistance > 2.18 && !this.slide) {
        this.stepDistance = 0
        this.sound('step')
      }
    }
    const next = checks[this.checkpoint + 1]
    if (next && this.grounded && this.d > next.d - 3.5) {
      this.checkpoint++
      this.sound('checkpoint')
    }
    if (this.grounded && this.d >= finish && Math.abs(this.x) < 5) {
      this.complete = true
      this.sound('finish')
    }
  }
}
