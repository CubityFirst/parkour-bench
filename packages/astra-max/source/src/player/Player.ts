import { CollisionWorld, EPS, intersects, overlaps, RADIUS, STANDING, TUCKED } from '../world/CollisionWorld'
import type { Block, Point } from '../world/CollisionWorld'
import type { Command } from './Input'

export const STEP = 1 / 120
export const SPRINT = 11.4
const RUN = 6.4
const JUMP = 8.95
const GRAVITY = 24.8
const UP = 1
const DOWN = -1
type Axis = 'x' | 'z'
type Move = 'jump' | 'land' | 'slide' | 'vault' | 'climb' | 'step' | 'wall'
type MovementEvent = (action: Move, intensity: number) => void
interface Climb {
  start: Point
  end: Point
  top: number
  duration: number
  time: number
  approach: number
  over: boolean
  vx: number
  vz: number
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
export const blend = (v: number, target: number, rate: number, dt: number) => v + (target - v) * (1 - Math.exp(-rate * dt))
const smooth = (v: number) => {
  const t = clamp(v, 0, 1)
  return t * t * (3 - 2 * t)
}

export class Player {
  readonly p: Point = { x: 0, y: 0, z: 0 }
  readonly last: Point = { x: 0, y: 0, z: 0 }
  readonly v: Point = { x: 0, y: 0, z: 0 }
  yaw = 0
  pitch = -0.07
  grounded = true
  low = false
  sliding = 0
  wallSide = 0
  climb: Climb | null = null
  stride = 0
  impact = 0
  private grace = 0
  private buffer = 0
  private reach = 0
  private onWall = 0
  private wall: Block | null = null
  private usedWall = false
  private variableJump = false

  constructor(readonly world: CollisionWorld, private emit: MovementEvent = () => {}) {}

  get height() { return this.low ? TUCKED : STANDING }
  get speed() { return Math.hypot(this.v.x, this.v.z) }

  spawn(pos: Point) {
    this.p.x = pos.x
    this.p.y = pos.y
    this.p.z = pos.z
    Object.assign(this.last, this.p)
    this.v.x = this.v.y = this.v.z = 0
    this.yaw = 0
    this.pitch = -0.07
    this.grounded = true
    this.low = this.variableJump = this.usedWall = false
    this.climb = null
    this.wall = null
    this.wallSide = this.onWall = this.sliding = this.stride = this.impact = 0
    this.grace = this.buffer = this.reach = 0
  }

  tick(input: Command) {
    Object.assign(this.last, this.p)
    this.impact *= Math.exp(-STEP * 11)
    this.buffer = input.jump ? 0.15 : this.buffer - STEP
    this.reach = input.vault ? 0.24 : this.reach - STEP
    this.grace = this.grounded ? 0.12 : this.grace - STEP
    if (this.climb) {
      this.animateClimb(this.climb)
      return
    }

    const { p, v } = this
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    const mag = Math.max(1, Math.hypot(input.forward, input.right))
    const dx = (sin * input.forward + cos * input.right) / mag
    const dz = (cos * input.forward - sin * input.right) / mag

    if (this.reach > 0 && !this.low && !this.wall && this.tryClimb(sin, cos, false)) return

    if (input.slide && this.grounded && !this.low && (this.speed > 3.2 || dx || dz)) {
      // A runner already against a duct can tuck and push off from the ground.
      if (this.speed <= 3.2) {
        v.x = dx * 5.5
        v.z = dz * 5.5
      }
      this.sliding = 0.96
      this.low = true
      const kick = Math.min(1.2, (SPRINT + 1) / this.speed)
      v.x *= kick
      v.z *= kick
      this.emit('slide', 1)
    }
    if (this.sliding > 0) this.sliding = Math.max(0, this.sliding - STEP)
    if (this.low && (this.sliding === 0 || this.buffer > 0) && this.world.clear(p, STANDING)) {
      this.low = false
      this.sliding = 0
    }
    if (this.buffer > 0 && !this.low && (this.grace > 0 || this.wall)) {
      if (this.wall) {
        v.x = -this.wallSide * 5.9
        v.z *= 0.94
        this.leaveWall()
      }
      this.buffer = this.grace = 0
      v.y = JUMP
      this.impact = -0.55
      this.grounded = false
      this.variableJump = true
      this.emit('jump', 1)
    }

    this.accelerate(dx, dz, input.sprint)
    if (!this.grounded && !this.usedWall && !this.low) this.wallRun(dz)
    if (this.wall) {
      this.onWall += STEP
      if (this.onWall > 1.76 || p.z > this.wall.z1 || dz < 0.35 || dx * this.wallSide < -0.62) {
        this.leaveWall()
      } else {
        v.x = this.wallSide * 4.8
        v.z = Math.max(v.z, SPRINT * 0.97)
        v.y = Math.min(3.35, v.y) - 3.65 * STEP
      }
    }
    if (!this.wall) {
      // Early release produces a shorter arc without cancelling a last-frame tap.
      if (this.variableJump && !input.holdJump) {
        v.y = Math.min(v.y, 6.9)
        this.variableJump = false
      }
      v.y = Math.max(-38, v.y - GRAVITY * STEP)
    }

    const near = this.world.near(p.z)
    const wasGrounded = this.grounded
    if (v.y > 0) this.vertical(near, UP)
    const hitX = this.horizontal(near, 'x')
    const hitZ = this.horizontal(near, 'z')
    this.grounded = false
    if (v.y <= 0) this.vertical(near, DOWN)
    if (this.grounded) {
      if (!wasGrounded && this.impact > 0.15) {
        this.emit('land', this.impact)
        const loss = 1 - 0.045 * this.impact
        v.x *= loss
        v.z *= loss
      }
      this.usedWall = false
      this.wall = null
      this.wallSide = 0
    } else if (!this.wall && (hitX || hitZ) && !this.low && v.y < 2 && (dx || dz)) {
      this.tryClimb(dx, dz, true)
    }
    if (((this.grounded && !this.low) || this.wall) && this.speed > 0.55) {
      const before = Math.floor(this.stride)
      this.stride += STEP * (1.35 + this.speed * 0.235)
      if (Math.floor(this.stride) > before) this.emit('step', this.speed / SPRINT)
    }
  }

  private accelerate(dx: number, dz: number, sprint: boolean) {
    const v = this.v, speed = this.speed
    if (this.sliding > 0) {
      const scale = Math.max(0, speed - 4.0 * STEP) / Math.max(speed, 0.01)
      const turn = clamp((dx * v.z - dz * v.x) * 0.14, -1.15, 1.15) * STEP
      const vx = v.x
      v.x = scale * (v.x + turn * v.z)
      v.z = scale * (v.z - turn * vx)
      return
    }
    const target = this.low ? 4.2 : sprint ? SPRINT : RUN
    const diffX = dx * target - v.x, diffZ = dz * target - v.z
    const remaining = Math.hypot(diffX, diffZ)
    if (remaining < 0.00001) return
    if (this.grounded) {
      const accel = !dx && !dz ? 34 : speed > target && v.x * dx + v.z * dz > target * 0.95 ? 14 : 37
      const change = Math.min(1, accel * STEP / remaining)
      v.x += diffX * change
      v.z += diffZ * change
    } else if (dx || dz) {
      // Keep takeoff velocity when releasing sprint and limit steering in the air.
      const keep = Math.max(target, speed)
      const ax = dx * keep - v.x, az = dz * keep - v.z
      const change = Math.min(1, 12.5 * STEP / Math.max(0.001, Math.hypot(ax, az)))
      v.x += ax * change
      v.z += az * change
    }
  }

  // The largest step at terminal velocity is .317 m, well below body height.
  // Horizontal speeds are bounded too, so a thin panel cannot be skipped.
  private horizontal(near: Block[], axis: Axis) {
    const { p, v } = this
    if (v[axis] === 0) return false
    let hit = false
    const sign = Math.sign(v[axis])
    p[axis] += v[axis] * STEP
    for (const b of near) {
      if (!intersects(b, p, this.height)) continue
      if (this.grounded && b.y1 - p.y < 0.18 && this.world.clear({ ...p, y: b.y1 }, this.height)) {
        p.y = b.y1
        continue
      }
      const lo = axis === 'x' ? b.x0 : b.z0, hi = axis === 'x' ? b.x1 : b.z1
      p[axis] = sign > 0 ? lo - RADIUS : hi + RADIUS
      v[axis] = 0
      hit = true
    }
    return hit
  }

  private vertical(near: Block[], direction: number) {
    const { p, v } = this
    p.y += v.y * STEP
    for (const b of near) {
      if (!intersects(b, p, this.height)) continue
      if (direction === UP) {
        p.y = b.y0 - this.height
      } else {
        p.y = b.y1
        if (v.y < -3) this.impact = Math.min(1.5, -v.y / 11)
        this.grounded = true
      }
      v.y = 0
    }
  }

  private wallRun(dz: number) {
    if (this.wall || this.v.z < 7 || dz < 0.6 || this.v.y < -4.6) return
    for (const b of this.world.near(this.p.z)) {
      if (b.kind !== 'wall' || this.p.z < b.z0 || this.p.z > b.z1 - 1 ||
        this.p.y + 1.2 > b.y1 || this.p.y < b.y0) continue
      const side = this.p.x < b.x0 ? 1 : -1
      const gap = side === 1 ? b.x0 - this.p.x : this.p.x - b.x1
      // The entire red takeoff strip is viable, including its outer edge.
      if (gap > 2.58) continue
      this.wall = b
      this.wallSide = side
      this.onWall = 0
      this.grace = 0
      this.variableJump = false
      this.v.y = Math.max(this.v.y, 2.65)
      this.emit('wall', 1)
      return
    }
  }

  private leaveWall() {
    this.wall = null
    this.wallSide = 0
    this.usedWall = true
  }

  private tryClimb(dx: number, dz: number, recovery: boolean) {
    const { p } = this
    const axis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z'
    const dir = Math.sign(axis === 'x' ? dx : dz)
    for (const b of this.world.near(p.z)) {
      const rise = b.y1 - p.y
      if (b.kind !== 'vault' && b.kind !== 'roof') continue
      if (rise < EPS || rise > (recovery ? 1.85 : 1.95)) continue
      const lo = axis === 'x' ? b.x0 : b.z0, hi = axis === 'x' ? b.x1 : b.z1
      const edge = dir === 1 ? lo : hi
      const distance = (edge - p[axis]) * dir - RADIUS
      if (distance < -EPS || distance > (recovery ? 0.04 : 2.1)) continue
      const end = { ...p, y: b.y1 }
      const over = b.kind === 'vault' && hi - lo < 1.65 && rise < 1.55
      end[axis] = edge + dir * (over ? hi - lo + 0.79 : 0.63)
      if (!over && !overlaps(b, end.x, end.z, 0.01)) continue
      if (over) {
        const probe = { ...p, [axis]: edge }
        if (!overlaps(b, probe.x, probe.z)) continue
      }
      if (over) end.y = b.y0
      const top = b.y1 + (over ? 0.19 : 0.075)
      const speed = Math.max(over ? RUN : 4.5, this.speed)
      const move: Climb = {
        start: { ...p }, end, top, over, time: 0,
        approach: Math.max(0, distance - .02) / Math.abs(end[axis] - p[axis]),
        duration: over ? clamp((distance + hi - lo + 1.3) / speed, 0.34, 0.54) : 0.35 + rise * 0.07,
        vx: axis === 'x' ? dir * speed : 0, vz: axis === 'z' ? dir * speed : 0,
      }
      // Reject the whole move if its swept path would meet a ceiling or side wall.
      let ok = true
      for (let i = 1; i <= 32; i++) {
        if (!this.world.clear(this.climbPosition(move, i / 32), STANDING)) { ok = false; break }
      }
      if (!ok) continue
      this.climb = move
      this.grace = this.buffer = this.reach = 0
      this.grounded = false
      this.v.y = 0
      this.emit(over ? 'vault' : 'climb', 1)
      return true
    }
    return false
  }

  private climbPosition(c: Climb, t: number) {
    const { start, end, top } = c
    // Lift beside the near face, cross the lip, then set down beyond the far face.
    const approach = c.approach * Math.min(1, t / .33)
    const u = approach + (1 - c.approach) * smooth((t - 0.29) / (c.over ? 0.48 : 0.71))
    const y = start.y + (top - start.y) * smooth(t / 0.29) - (top - end.y) * smooth((t - 0.77) / 0.23)
    return { x: start.x + (end.x - start.x) * u, y, z: start.z + (end.z - start.z) * u }
  }

  private animateClimb(move: Climb) {
    move.time += STEP
    const t = Math.min(move.time / move.duration, 1)
    const next = this.climbPosition(move, t)
    if (!this.world.clear(next, STANDING)) {
      this.climb = null
      return
    }
    Object.assign(this.p, next)
    if (t === 1) {
      this.v.x = move.vx
      this.v.z = move.vz
      this.climb = null
      this.grounded = true
      this.impact = 0.36
    }
  }
}

