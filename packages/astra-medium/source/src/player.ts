import { blocks, checkpoints, gates, start, end, type Block } from './level'
const radius = 0.31
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))
export type Input = {
  forward: number
  right: number
  sprint: boolean
  jump: boolean
  press: boolean
  slide: boolean
  vault: boolean
}
export class Player {
  x = 0
  s = 0
  y = 0
  vx = 0
  vs = 0
  vy = 0
  yaw = 0
  pitch = -0.08
  ground = true
  low = false
  sliding = false
  wall = 0
  cp = 0
  impact = 0
  stride = 0
  buffer = 0
  coyote = 0
  wallTime = 0
  spent = false
  slideTime = 0
  climb?: {
    x: number
    s: number
    y: number
    toX: number
    toS: number
    top: number
    t: number
    duration: number
  }
  constructor(public sound: (id: string) => void = () => {}) {}
  get speed() {
    return Math.hypot(this.vx, this.vs)
  }
  get height() {
    return this.low ? 0.88 : 1.8
  }
  reset(cp = this.cp) {
    Object.assign(this, new Player(this.sound))
    this.cp = cp
    const b = checkpoints[cp]
    this.x = b.x
    this.y = b.y
    this.s = b.s
    this.climb = undefined
  }
  overlap(b: Block, x = this.x, s = this.s) {
    return (
      Math.abs(x - b.x) < b.w / 2 + radius - 1e-6 &&
      Math.abs(s - b.s) < b.d / 2 + radius - 1e-6
    )
  }
  clear(x: number, s: number, y: number, h: number, ignore?: Block) {
    return !blocks.some(
      (b) =>
        b !== ignore &&
        this.overlap(b, x, s) &&
        y < b.y - 0.00001 &&
        y + h > b.y - b.h + 0.00001,
    )
  }
  tryClimb(b: Block, dx: number, ds: number, vault: boolean) {
    const dist = vault ? b.d + radius * 2 + 0.35 : 0.72
    const toX = this.x + dx * dist,
      toS = this.s + ds * dist
    // Check the rise and traverse independently before committing to the move.
    if (!this.clear(this.x, this.s, this.y, b.y - this.y + 2, b)) return false
    for (let i = 1; i <= 8; i++)
      if (
        !this.clear(
          this.x + (dx * dist * i) / 8,
          this.s + (ds * dist * i) / 8,
          b.y,
          2,
          b,
        )
      )
        return false
    this.climb = {
      x: this.x,
      s: this.s,
      y: this.y,
      toX,
      toS,
      top: b.y,
      t: 0,
      duration: vault ? 0.29 : 0.38,
    }
    this.vy = 0
    this.wall = 0
    this.ground = false
    this.sound('jump')
    return true
  }
  tick(dt: number, k: Input) {
    this.impact *= Math.exp(-12 * dt)
    if (this.climb) {
      const c = this.climb,
        t = Math.min(1, (c.t += dt / c.duration)),
        u = Math.max(0, (t - 0.43) / 0.57)
      this.y =
        c.y +
        (c.top - c.y) * Math.sin((Math.min(1, t / 0.43) * Math.PI) / 2) +
        0.14 * Math.sin(t * Math.PI)
      this.x = c.x + (c.toX - c.x) * u
      this.s = c.s + (c.toS - c.s) * u
      if (t === 1) {
        this.climb = undefined
        this.y = c.top
      }
      return
    }
    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw),
      len = Math.max(1, Math.hypot(k.forward, k.right))
    const dx = (sin * k.forward + cos * k.right) / len,
      ds = (cos * k.forward - sin * k.right) / len
    const near = blocks.filter((b) => Math.abs(b.s - this.s) < b.d / 2 + 3)
    if (k.vault && !this.low) {
      for (const b of near)
        if (
          b.kind === 'vault' &&
          b.y - this.y > 0 &&
          b.y - this.y < 1.6 &&
          this.overlap(b, this.x + sin * 1.25, this.s + cos * 1.25) &&
          this.tryClimb(b, sin, cos, true)
        )
          return
    }
    if (!k.slide) this.slideTime = 0
    if (k.slide && this.ground && !this.low && this.speed > 4) {
      this.slideTime = 1.15
      this.sound('slide')
    }
    this.sliding = this.slideTime > 0 && this.ground
    this.slideTime = Math.max(0, this.slideTime - dt)
    this.low =
      this.sliding ||
      (k.slide && this.ground) ||
      (this.low && !this.clear(this.x, this.s, this.y, 1.8))
    const speed = this.low ? 4 : k.sprint ? 10 : 6
    const accel = this.ground ? 42 : 10
    if (this.sliding) {
      const drag = Math.max(0, 1 - dt * 0.52)
      this.vs *= drag
      this.vx *= drag
    } else if (this.ground || dx || ds) {
      const ax = dx * speed - this.vx,
        as = ds * speed - this.vs
      const f = Math.min(1, (accel * dt) / (Math.hypot(ax, as) || 1))
      this.vx += ax * f
      this.vs += as * f
    }
    this.buffer = k.press ? 0.15 : Math.max(0, this.buffer - dt)
    this.coyote = this.ground ? 0.115 : Math.max(0, this.coyote - dt)
    const wall = near.find(
      (b) =>
        b.kind === 'wall' &&
        this.s >= start(b) &&
        this.s < end(b) &&
        Math.abs(b.x - this.x) < b.w / 2 + 2.5 &&
        this.y > b.y - b.h &&
        this.y < b.y,
    )
    this.wall = 0
    if (
      wall &&
      !this.ground &&
      !this.spent &&
      Math.abs(this.vs) > 6 &&
      this.wallTime < 1.85 &&
      (this.wallTime > 0 || this.vy > 0)
    ) {
      this.wall = Math.sign(wall.x - this.x)
      this.wallTime += dt
      this.vx = this.wall * 3
      this.vy = Math.max(-0.7, clamp(this.vy, 1.2))
    }
    if (
      this.buffer &&
      (this.wall || this.coyote) &&
      this.clear(this.x, this.s, this.y + 0.05, this.height)
    ) {
      if (this.wall) {
        this.vx = -this.wall * 5
        this.spent = true
        this.wall = 0
      }
      this.vy = 8.65
      this.coyote = this.buffer = this.slideTime = 0
      this.ground = false
      this.sound('jump')
    }
    this.vy -= (this.wall ? 3 : this.vy > 0 && !k.jump ? 43 : 24) * dt
    for (const axis of ['x', 's'] as const) {
      const v = axis === 'x' ? 'vx' : 'vs',
        sign = Math.sign(this[v])
      if (!sign) continue
      this[axis] += this[v] * dt
      for (const b of near) {
        if (
          !this.overlap(b) ||
          this.y >= b.y - 0.00001 ||
          this.y + this.height <= b.y - b.h + 0.00001
        )
          continue
        this[axis] = b[axis] - sign * ((axis === 'x' ? b.w : b.d) / 2 + radius)
        if (
          b.kind === 'roof' &&
          !this.ground &&
          this.vy < 0 &&
          b.y - this.y < 1.65 &&
          k.forward > 0 &&
          this.tryClimb(
            b,
            axis === 'x' ? sign : 0,
            axis === 's' ? sign : 0,
            false,
          )
        )
          return
        this[v] = 0
      }
    }
    const wasGround = this.ground
    this.ground = false
    let y = this.y + this.vy * dt
    for (const b of near) {
      if (!this.overlap(b)) continue
      if (this.y >= b.y - 0.00001 && y <= b.y) {
        if (!wasGround && this.vy < -2) {
          this.impact = Math.min(0.22, -this.vy * 0.014)
          this.sound('land')
        }
        this.ground = true
        this.wallTime = 0
        this.spent = false
        this.wall = 0
        y = b.y
        this.vy = 0
      } else if (
        this.y + this.height <= b.y - b.h + 0.00001 &&
        y + this.height > b.y - b.h
      ) {
        y = b.y - b.h - this.height
        this.vy = 0
      }
    }
    this.y = y
    if (this.ground && this.s >= gates[this.cp + 1] && this.cp < 5) {
      this.cp++
      this.sound('checkpoint')
    }
    if (this.y < -10) this.reset()
    if (this.ground && !this.low) {
      const old = this.stride
      this.stride += this.speed * dt * 1.65
      if (Math.floor(old / Math.PI) !== Math.floor(this.stride / Math.PI))
        this.sound('step')
    }
  }
}
