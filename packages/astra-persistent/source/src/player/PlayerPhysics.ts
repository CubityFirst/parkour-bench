import { Vector3 } from 'three'
import { clearAt, CollisionWorld, EPS, groundBelow, overlaps, topAt, type Solid, type Point } from '../world/CollisionWorld'

export const STEP = 1 / 120
export const RADIUS = 0.31
export const HEIGHT = 1.8
export const CROUCH = 0.94
const STEP_HEIGHT = 0.41

/** The position is at the feet. At 120 Hz a full sprint travels less than 10 cm per tick. */
export class PlayerPhysics {
  readonly position = new Vector3()
  readonly velocity = new Vector3()
  readonly nearby: Solid[] = []
  grounded = false
  crouched = false
  hitCeiling = false
  hitSide: Solid | null = null

  constructor(readonly world: CollisionWorld) {}

  get height() { return this.crouched ? CROUCH : HEIGHT }
  get speed() { return Math.hypot(this.velocity.x, this.velocity.z) }

  reset(at: Point) {
    this.position.set(at.x, at.y, at.z)
    this.velocity.set(0, 0, 0)
    this.crouched = false
    this.hitCeiling = false
    this.hitSide = null
    this.refresh()
    this.grounded = Math.abs(this.position.y - groundBelow(this.nearby, at.x, at.z, RADIUS, at.y)) < EPS
  }

  refresh() {
    this.world.query(this.position.x, this.position.z, 6, this.nearby)
  }

  canStand() {
    const p = this.position
    return clearAt(this.nearby, p.x, p.y, p.z, RADIUS, HEIGHT)
  }

  /** Continue the vertical component of a run up a takeoff pad into the jump. */
  takeoffRise() {
    const { x, y, z } = this.position
    for (const box of this.nearby) {
      if (!box.slope || !overlaps(box, x, z, RADIUS) || Math.abs(y - topAt(box, x, z)) > EPS) continue
      const speed = box.slope === 'north' ? -this.velocity.z : this.velocity.x
      const length = box.slope === 'north' ? box.z1 - box.z0 : box.x1 - box.x0
      return Math.max(0, speed * (box.y1 - box.y0) / length)
    }
    return 0
  }

  move(dt: number) {
    const pos = this.position
    const vel = this.velocity
    this.hitSide = null
    this.hitCeiling = false

    // Rise before moving forward so the next few millimetres of an uphill ramp
    // don't block a sprint jump. On descent move first, then sweep for the landing.
    let targetY = pos.y + vel.y * dt
    if (vel.y > 0) {
      for (const box of this.nearby) {
        if (box.y0 < pos.y + this.height - EPS || !overlaps(box, pos.x, pos.z, RADIUS)) continue
        if (targetY + this.height > box.y0) {
          targetY = box.y0 - this.height
          vel.y = 0
          this.hitCeiling = true
        }
      }
      this.grounded = false
      pos.y = targetY
      this.moveHorizontal('x', vel.x * dt)
      this.moveHorizontal('z', vel.z * dt)
    } else {
      this.moveHorizontal('x', vel.x * dt)
      this.moveHorizontal('z', vel.z * dt)
      targetY = pos.y + vel.y * dt
      const floor = groundBelow(this.nearby, pos.x, pos.z, RADIUS, pos.y)
      // Stay glued to the surface while walking down a shallow ramp.
      this.grounded = floor >= targetY - (this.grounded ? 0.075 : EPS)
      if (this.grounded) {
        targetY = floor
        vel.y = 0
      }
    }
    pos.y = targetY
  }

  private moveHorizontal(axis: 'x' | 'z', delta: number) {
    if (Math.abs(delta) < EPS) return
    const p = this.position
    const initial = p[axis]
    p[axis] += delta
    let stepY = p.y
    for (const box of this.nearby) {
      if (p.y + this.height <= box.y0 + EPS || !overlaps(box, p.x, p.z, RADIUS)) continue
      const top = topAt(box, p.x, p.z)
      if (p.y >= top - EPS) continue
      if (this.grounded && top - p.y <= STEP_HEIGHT && clearAt(this.nearby, p.x, top, p.z, RADIUS, this.height)) {
        stepY = Math.max(stepY, top)
        continue
      }
      // Never resolve a penetration by warping through a box.
      const min = axis === 'x' ? box.x0 : box.z0
      const max = axis === 'x' ? box.x1 : box.z1
      p[axis] = delta > 0 ? Math.max(initial, min - RADIUS) : Math.min(initial, max + RADIUS)
      this.velocity[axis] = 0
      this.hitSide = box
    }
    if (p[axis] !== initial && stepY > p.y) {
      // Another contact may have clipped the move short of the proposed step.
      p.y = Math.max(p.y, groundBelow(this.nearby, p.x, p.z, RADIUS, stepY))
    }
  }
}
