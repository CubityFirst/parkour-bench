import { nearby, walls, type Point, type Solid } from '../world/course.ts'

export const STEP = 1 / 120
export const STAND = 1.8
const LOW = 0.94
const RADIUS = 0.31
const EPS = 0.00001
const GRAVITY = 24.5
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const approach = (n: number, goal: number, maxChange: number) =>
  n + clamp(goal - n, -maxChange, maxChange)
export const smooth = (n: number, goal: number, rate: number, dt: number) =>
  goal + (n - goal) * Math.exp(-rate * dt)

export type Input = {
  forward: number
  right: number
  sprint: boolean
  jump: boolean
  jumpPress: boolean
  slidePress: boolean
  vault: boolean
}
export type Action = 'step' | 'jump' | 'land' | 'slide' | 'vault' | 'mantle' | 'wall'
type Climb = {
  start: Point
  end: Point
  apex: number
  time: number
  duration: number
  mantle: boolean
  entry: number
  exit: number
}
const ease = (t: number) => t * t * (3 - 2 * t)
function overlaps(o: Solid, x: number, s: number) {
  return (
    x > o.l - RADIUS + EPS && x < o.r + RADIUS - EPS && s > o.a - RADIUS + EPS && s < o.b + RADIUS - EPS
  )
}
function inside(o: Solid, y: number, h: number) {
  return y < o.y - EPS && y + h > o.bottom + EPS
}

export class Runner {
  x = 0
  s = 0
  y = 0
  yaw = 0
  pitch = -0.105
  vx = 0
  vs = 0
  vy = 0
  height = STAND
  grounded = true
  wallSide = 0
  climb: Climb | null = null
  stride = 0
  impact = 0
  private wall: Solid | null = null
  private spentWall: Solid | null = null
  private rideTime = 0
  private grace = 0.1
  private buffer = 0
  private slideTime = 0
  private slideBuffer = 0
  private jumpTime = 0
  private vaultBuffer = 0
  private solids: Solid[] = []
  private emit: (type: Action, volume?: number) => void
  constructor(sound: (type: Action, volume?: number) => void = () => {}) {
    this.emit = sound
  }
  get speed() {
    return Math.hypot(this.vx, this.vs)
  }
  get low() {
    return this.height < STAND
  }
  reset(p: Point) {
    Object.assign(this, new Runner(this.emit), { x: p.x, y: p.y, s: p.s })
  }
  private clear(x: number, y: number, s: number, h = STAND) {
    return !this.solids.some((o) => overlaps(o, x, s) && inside(o, y, h))
  }
  get underDuct() {
    return this.low && !this.clear(this.x, this.y, this.s)
  }
  private stopRide() {
    this.wall = null
    this.wallSide = 0
    this.rideTime = 0
  }
  private ride(input: Input) {
    if (
      this.wall &&
      (this.rideTime > 1.42 ||
        this.s > this.wall.b ||
        this.vs < 4 ||
        this.y < this.wall.y - 6 ||
        input.right * this.wallSide < -0.65)
    )
      this.stopRide()
    if (this.wall || this.grounded || this.vs < 5.4 || this.low) return
    for (const o of walls) {
      if (
        this.spentWall === o ||
        this.s < o.a ||
        this.s > o.b - 0.6 ||
        this.y < o.y - 5.45 ||
        this.y > o.y - 0.75
      )
        continue
      const side = Math.sign(o.x - this.x)
      const gap = Math.abs(o.x - this.x) - o.w / 2
      if (gap < RADIUS - EPS || gap > 1.65 || input.right * side < -0.65) continue
      this.spentWall = this.wall = o
      this.wallSide = side
      this.vy = clamp(this.vy, 1.6, 3.4)
      this.vs = Math.max(9.9, this.vs)
      this.grace = 0
      this.emit('wall')
      break
    }
  }
  private leap() {
    if (this.low && !this.clear(this.x, this.y, this.s)) return
    this.height = STAND
    this.slideTime = 0
    if (this.wall) {
      this.vx = -this.wallSide * 5.4
      this.vy = 7.65
      this.stopRide()
    } else this.vy = 8.65
    this.buffer = this.grace = this.jumpTime = 0
    this.grounded = false
    this.impact = -0.035
    this.emit('jump')
  }
  private moveHorizontal(dx: number, ds: number) {
    this.x += dx
    for (const o of this.solids) {
      if (!inside(o, this.y, this.height) || !overlaps(o, this.x, this.s)) continue
      this.x = dx > 0 ? o.l - RADIUS : o.r + RADIUS
      this.vx = 0
    }
    this.s += ds
    for (const o of this.solids) {
      if (!inside(o, this.y, this.height) || !overlaps(o, this.x, this.s)) continue
      this.s = ds > 0 ? o.a - RADIUS : o.b + RADIUS
      this.vs = 0
    }
  }
  private moveVertical(dy: number) {
    const before = this.grounded
    this.grounded = false
    this.y += dy
    for (const o of this.solids) {
      if (!overlaps(o, this.x, this.s) || !inside(o, this.y, this.height)) continue
      if (dy > 0) this.y = o.bottom - this.height
      else {
        this.y = o.y
        this.grounded = true
        if (!before && this.vy < -1.8) {
          this.impact = Math.min(0.2, -this.vy * 0.015)
          this.emit('land', clamp(-this.vy / 9, 0.3, 1))
        }
        this.stopRide()
        this.spentWall = null
        this.grace = 0.105
      }
      this.vy = 0
    }
  }

  private traversal(input: Input) {
    if (this.wall || this.low || input.forward < 0) return
    const fx = Math.sin(this.yaw),
      fs = Math.cos(this.yaw)
    // Sample the facing ray against expanded boxes. Only the nearest face is eligible.
    for (let distance = 0.05; distance < 2.25; distance += 0.09) {
      const o = this.solids.find(
        (o) => inside(o, this.y, STAND) && overlaps(o, this.x + fx * distance, this.s + fs * distance),
      )
      if (!o) continue
      const rise = o.y - this.y
      const vault =
        o.kind === 'vault' && this.vaultBuffer > 0 && rise > 0.1 && rise < 1.35 && Math.abs(fs) > 0.72
      const mantle =
        !vault &&
        input.forward > 0 &&
        !this.grounded &&
        distance < 0.55 &&
        rise > 0.04 &&
        rise < 1.53 &&
        (o.kind === 'roof' || o.kind === 'bridge' || o.kind === 'block' || o.kind === 'vault') &&
        o.bottom <= this.y &&
        (this.vy < 0.5 || rise > 0.85)
      if (!vault && !mantle) return
      // Reserve running space beyond a vault so horizontal travel continues
      // during the descent. Use exact expanded faces for the two crossings.
      const near = vault ? ((fs > 0 ? o.a - RADIUS : o.b + RADIUS) - this.s) / fs : 0
      if (near < -EPS) return
      const far = vault ? near + (o.d + 2 * RADIUS) / Math.abs(fs) : 0
      const target = vault ? far + 1.1 : distance + 0.95
      const x = this.x + fx * target,
        s = this.s + fs * target
      const endY = vault ? o.bottom : o.y
      if (mantle && (x < o.l || x > o.r || s < o.a || s > o.b)) return
      const apex = o.y + (vault ? 0.18 : 0.04)
      // The whole swept up/across/down path must fit, including the landing side.
      for (const test of this.solids) {
        if (
          vault &&
          test !== o &&
          inside(test, Math.min(this.y, endY), apex - Math.min(this.y, endY) + STAND) &&
          test.r > Math.min(this.x, x) - RADIUS &&
          test.l < Math.max(this.x, x) + RADIUS &&
          test.b > Math.min(this.s, s) - RADIUS &&
          test.a < Math.max(this.s, s) + RADIUS
        )
          return
        if (overlaps(test, this.x, this.s) && inside(test, this.y, apex - this.y + STAND)) return
        if (overlaps(test, x, s) && inside(test, endY, apex - endY + STAND)) return
        if (
          inside(test, apex, STAND) &&
          test.r > Math.min(this.x, x) - RADIUS &&
          test.l < Math.max(this.x, x) + RADIUS &&
          test.b > Math.min(this.s, s) - RADIUS &&
          test.a < Math.max(this.s, s) + RADIUS
        )
          return
      }
      const speed = Math.max(mantle ? 4.6 : 6, this.speed)
      this.climb = {
        start: { x: this.x, s: this.s, y: this.y },
        end: { x, s, y: endY },
        apex,
        time: 0,
        duration: mantle ? 0.36 : clamp(target / speed, 0.34, 0.6),
        mantle,
        entry: Math.max(0, near / target),
        exit: far / target,
      }
      this.vx = fx * speed
      this.vs = fs * speed
      this.vy = 0
      this.grounded = false
      this.buffer = this.grace = this.vaultBuffer = 0
      this.emit(vault ? 'vault' : 'mantle')
      return
    }
  }
  private animateClimb() {
    const c = this.climb!
    c.time += STEP
    const t = Math.min(c.time / c.duration, 1)
    const a = c.mantle ? 0.5 : Math.max(0.3, c.entry)
    const b = c.mantle ? 1 : clamp(c.exit, 0.64, 0.77)
    const k = c.mantle
      ? ease(clamp((t - a) / (1 - a), 0, 1))
      : t < a
        ? (c.entry * t) / a
        : t < b
          ? c.entry + ((c.exit - c.entry) * (t - a)) / (b - a)
          : c.exit + ((1 - c.exit) * (t - b)) / (1 - b)
    this.x = c.start.x + (c.end.x - c.start.x) * k
    this.s = c.start.s + (c.end.s - c.start.s) * k
    this.y =
      t < a
        ? c.start.y + (c.apex - c.start.y) * ease(t / a)
        : t <= b
          ? c.apex
          : c.apex + (c.end.y - c.apex) * ease((t - b) / (1 - b))
    if (t >= 1) {
      this.y = c.end.y
      this.climb = null
      this.impact = 0.055
      this.moveVertical(-0.002)
    }
  }

  update(i: Input) {
    this.solids = nearby(this.s)
    this.impact = smooth(this.impact, 0, 12, STEP)
    this.grace -= STEP
    this.buffer = i.jumpPress ? 0.15 : this.buffer - STEP
    this.slideBuffer = i.slidePress ? 0.18 : this.slideBuffer - STEP
    this.vaultBuffer = i.vault ? 0.24 : this.vaultBuffer - STEP
    if (this.climb) {
      this.animateClimb()
      return
    }
    const cos = Math.cos(this.yaw),
      sin = Math.sin(this.yaw)
    const inv = 1 / Math.max(1, Math.hypot(i.forward, i.right))
    const dx = (cos * i.right + sin * i.forward) * inv,
      ds = (cos * i.forward - sin * i.right) * inv

    if (this.slideBuffer > 0 && this.grounded && !this.low && (this.speed > 2 || i.forward > 0)) {
      this.height = LOW
      this.slideTime = 0.91
      this.slideBuffer = 0
      const speed = clamp(this.speed + 1, 7.4, 11.6)
      const ratio = speed / Math.max(0.1, this.speed)
      if (this.speed > 2) {
        this.vx *= ratio
        this.vs *= ratio
      } else {
        this.vx = sin * speed
        this.vs = cos * speed
      }
      this.emit('slide')
    }
    this.slideTime -= STEP
    if (this.low && this.slideTime <= 0 && this.clear(this.x, this.y, this.s)) this.height = STAND
    if (this.buffer > 0 && (this.grace > 0 || this.wall || this.grounded)) this.leap()
    if (this.vaultBuffer > 0 || !this.grounded) this.traversal(i)
    if (this.climb) return

    this.ride(i)
    if (this.wall) {
      this.rideTime += STEP
      const goal = this.wall.x - this.wallSide * (this.wall.w / 2 + 0.48)
      this.vx = clamp((goal - this.x) * 10, -4, 4)
      this.vs = approach(this.vs, 10.95, STEP * 12)
      this.vy -= STEP * 4.1
    } else {
      const moving = !!(dx || ds)
      const maxSpeed = i.sprint ? 10.6 : 6.15
      if (this.grounded && this.low && this.slideTime > 0) {
        const scale = Math.max(0, 1 - (3.7 * STEP) / Math.max(0.01, this.speed))
        this.vx = this.vx * scale + dx * STEP * 1.3
        this.vs = this.vs * scale + ds * STEP * 1.3
      } else if (this.grounded || moving) {
        // Accelerate towards the requested vector without adding diagonal speed.
        const target = this.low ? 4.5 : this.grounded ? maxSpeed : Math.max(maxSpeed, this.speed)
        const ax = dx * target - this.vx,
          as = ds * target - this.vs
        const accel = this.grounded ? (moving ? 38 : 32) : 10.8
        const scale = Math.min(1, (accel * STEP) / Math.max(0.001, Math.hypot(ax, as)))
        this.vx += ax * scale
        this.vs += as * scale
      }
      this.jumpTime += STEP
      if (!i.jump && this.jumpTime > 0.1 && this.vy > 3.95) this.vy = 3.95
      this.vy = Math.max(-46, this.vy - GRAVITY * STEP)
    }
    this.moveHorizontal(this.vx * STEP, this.vs * STEP)
    this.moveVertical(this.vy * STEP)
    if (this.grounded || this.wall) {
      const prev = Math.floor(this.stride)
      this.stride += (this.speed * STEP) / (i.sprint ? 2.47 : 2)
      if (prev !== Math.floor(this.stride) && !this.low) this.emit('step', this.wall ? 0.55 : 0.4)
    }
  }
}
