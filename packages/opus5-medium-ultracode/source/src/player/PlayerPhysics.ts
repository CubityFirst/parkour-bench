/**
 * PlayerPhysics
 * -------------
 * The player's rigid body: an axis-aligned box that is integrated with a
 * fixed timestep and resolved against the CollisionWorld with a
 * collide-and-slide pass (X, then Z, then Y — horizontal first so that
 * ground contact is established after the player has already slid along
 * walls).
 *
 * All tuning lives in MOVE so the feel can be adjusted in one place.
 */

import type { AABB, Box, CollisionWorld } from '../world/CollisionWorld'

export const MOVE = {
  // --- body ---
  radius: 0.36,            // half-extent on X and Z
  standHeight: 1.80,
  slideHeight: 0.95,
  eyeOffset: 0.17,         // eye sits this far below the top of the body
  stepHeight: 0.42,        // auto-step over kerbs / small lips

  // --- gravity & jumping ---
  gravity: 26.0,
  maxFallSpeed: 55.0,
  jumpSpeed: 9.0,          // => 1.56 m apex, 0.69 s airtime
  jumpCutMultiplier: 0.44, // velocity retained when the key is released early
  coyoteTime: 0.13,
  jumpBuffer: 0.16,

  // --- ground movement ---
  // Acceleration uses the Quake model: the per-second gain is
  // `accel * wishSpeed`, and the wish speed itself is the hard ceiling.
  walkSpeed: 6.2,
  sprintSpeed: 11.0,
  crouchSpeed: 3.6,
  groundAccel: 1.85,       // ~20 m/s² toward a sprint; ~0.9 s to top speed
  groundFriction: 11.0,    // used when there is no movement input: brisk stops
  movingFriction: 1.2,     // light drag while accelerating, so the ceiling is
                           // set by wishSpeed rather than by friction
  landingFriction: 2.6,    // extra drag for a moment after a hard landing

  // --- air movement ---
  airAccel: 1.15,          // ~13 m/s² of steering: enough to adjust, not fly
  airControlCap: 11.6,     // input alone cannot push you past this in the air
  airDrag: 0.9,

  // --- slide ---
  slideBoost: 13.6,        // speed a slide is launched at from a sprint
  slideEntryMinSpeed: 5.0,
  slideFriction: 5.6,
  slideSteer: 3.2,
  slideMinSpeed: 4.2,
  slideMaxTime: 1.45,

  // --- wall run ---
  wallRunMinSpeed: 6.4,
  wallRunGravityScale: 0.16,
  wallRunLiftSpeed: 1.9,   // small upward kick on attach
  wallRunMinSpeedAlong: 9.6,
  wallRunMaxTime: 1.55,
  wallRunStick: 6.0,
  wallRunProbe: 1.10,      // how far sideways we look for a wall
  wallJumpUp: 8.4,
  wallJumpOut: 7.2,
  wallJumpForward: 3.0,

  // --- vault / mantle ---
  vaultMinHeight: 0.30,
  vaultMaxHeight: 1.40,
  vaultMaxDepth: 2.00,
  vaultReach: 1.35,
  vaultDuration: 0.30,
  vaultExitSpeed: 9.0,
  mantleMaxHeight: 2.10,
  mantleReach: 1.05,
  mantleDuration: 0.34,
  mantleExitSpeed: 5.0,
} as const

export type Facing = { x: number; z: number }

export class PlayerPhysics {
  /** Feet position (centre of the body on X/Z, bottom on Y). */
  x = 0; y = 0; z = 0
  vx = 0; vy = 0; vz = 0
  height: number = MOVE.standHeight

  grounded = false
  groundBox: Box | null = null
  /** Seconds since the player was last grounded. */
  airTime = 0
  /** Set for one step when a ceiling was hit. */
  bumpedHead = false
  /** Set for one step when a wall was hit horizontally. */
  bumpedWall = false
  /** Downward speed at the moment of the most recent landing. */
  lastLandingSpeed = 0
  /**
   * Horizontal speed at the start of the last integrate(), i.e. before a
   * collision could zero it. Parkour checks that react to "you just ran into
   * something" need this, because by the time they run, vx/vz are already 0.
   */
  speedBeforeCollision = 0
  justLanded = false

  private aabb: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 }

  constructor(readonly world: CollisionWorld) {}

  get speed(): number { return Math.hypot(this.vx, this.vz) }
  get eyeY(): number { return this.y + this.height - MOVE.eyeOffset }

  teleport(x: number, y: number, z: number): void {
    this.x = x; this.y = y; this.z = z
    this.vx = this.vy = this.vz = 0
    this.height = MOVE.standHeight
    this.grounded = false
    this.groundBox = null
    this.airTime = 0
    this.justLanded = false
    this.lastLandingSpeed = 0
    this.speedBeforeCollision = 0
  }

  /** The body's AABB at an arbitrary position/height (scratch-free). */
  boundsAt(x: number, y: number, z: number, height: number, out: AABB): AABB {
    const r = MOVE.radius
    out.minX = x - r; out.maxX = x + r
    out.minY = y;     out.maxY = y + height
    out.minZ = z - r; out.maxZ = z + r
    return out
  }

  private syncAabb(): void {
    this.boundsAt(this.x, this.y, this.z, this.height, this.aabb)
  }

  private syncFromAabb(): void {
    this.x = (this.aabb.minX + this.aabb.maxX) / 2
    this.y = this.aabb.minY
    this.z = (this.aabb.minZ + this.aabb.maxZ) / 2
  }

  /**
   * Integrate one fixed step. `stepUp` enables the small auto-step that lets
   * the player run over kerbs without jumping; it is disabled while airborne.
   */
  integrate(dt: number, allowStepUp: boolean): void {
    this.bumpedHead = false
    this.bumpedWall = false
    this.justLanded = false
    this.speedBeforeCollision = this.speed

    const dx = this.vx * dt
    const dy = this.vy * dt
    const dz = this.vz * dt

    // Sub-step so that a single move never exceeds a fraction of the smallest
    // collider — this is what stops high-speed tunnelling.
    const maxMove = 0.22
    const longest = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz))
    const steps = Math.min(16, Math.max(1, Math.ceil(longest / maxMove)))
    const sx = dx / steps, sy = dy / steps, sz = dz / steps

    this.syncAabb()
    for (let i = 0; i < steps; i++) {
      this.moveHorizontal(sx, 0, allowStepUp)
      this.moveHorizontal(0, sz, allowStepUp)
      this.moveVertical(sy)
    }
    this.syncFromAabb()

    this.groundCheck()
  }

  /** One horizontal axis of movement with an optional step-up retry. */
  private moveHorizontal(sx: number, sz: number, allowStepUp: boolean): void {
    const axis: 0 | 2 = sx !== 0 ? 0 : 2
    const delta = sx !== 0 ? sx : sz
    if (delta === 0) return

    const before = axis === 0 ? this.aabb.minX : this.aabb.minZ
    const hit = this.world.moveAxis(this.aabb, axis, delta)
    if (!hit) return

    const after = axis === 0 ? this.aabb.minX : this.aabb.minZ
    const moved = after - before

    if (allowStepUp && this.canStepOver(hit, axis, delta)) {
      const rise = hit.maxY - this.aabb.minY + 1e-3
      this.aabb.minY += rise; this.aabb.maxY += rise
      // Retry the remainder of the move at the raised height.
      const remaining = delta - moved
      if (remaining !== 0) this.world.moveAxis(this.aabb, axis, remaining)
      return
    }

    this.bumpedWall = true
    if (axis === 0) this.vx = 0; else this.vz = 0
  }

  /**
   * A collision counts as a step if its top is within stepHeight of our feet
   * and there is room for the whole body on top of it.
   */
  private canStepOver(hit: Box, axis: 0 | 2, delta: number): boolean {
    const rise = hit.maxY - this.aabb.minY
    if (rise <= 1e-4 || rise > MOVE.stepHeight) return false

    const probe: AABB = {
      minX: this.aabb.minX, maxX: this.aabb.maxX,
      minY: this.aabb.minY + rise + 1e-3, maxY: this.aabb.maxY + rise + 1e-3,
      minZ: this.aabb.minZ, maxZ: this.aabb.maxZ,
    }
    // Nudge the probe forward so we test the space we are stepping into.
    const nudge = Math.sign(delta) * (MOVE.radius * 0.5)
    if (axis === 0) { probe.minX += nudge; probe.maxX += nudge }
    else { probe.minZ += nudge; probe.maxZ += nudge }
    return !this.world.isBlocked(probe)
  }

  private moveVertical(sy: number): void {
    if (sy === 0) return
    const hit = this.world.moveAxis(this.aabb, 1, sy)
    if (!hit) return
    if (sy > 0) {
      this.bumpedHead = true
      if (this.vy > 0) this.vy = 0
    } else {
      this.vy = 0
    }
  }

  /** Probe just below the feet to decide grounded state. */
  private groundCheck(): void {
    const wasGrounded = this.grounded
    const probe: AABB = {
      minX: this.x - MOVE.radius + 0.02, maxX: this.x + MOVE.radius - 0.02,
      minY: this.y - 0.08, maxY: this.y + 0.02,
      minZ: this.z - MOVE.radius + 0.02, maxZ: this.z + MOVE.radius - 0.02,
    }
    const hits = this.world.overlap(probe, [])
    let best: Box | null = null
    for (const b of hits) {
      if (b.maxY > this.y + 0.03) continue // it's a wall we're inside of, not a floor
      if (!best || b.maxY > best.maxY) best = b
    }
    // Only count as grounded if we are not moving upwards.
    this.grounded = best !== null && this.vy <= 0.01
    this.groundBox = this.grounded ? best : null

    if (this.grounded) {
      if (!wasGrounded) {
        this.justLanded = true
        this.lastLandingSpeed = -this.vy
      }
      this.airTime = 0
      if (this.vy < 0) this.vy = 0
      // Snap flush to the surface so repeated landings do not drift.
      if (best) this.y = best.maxY
    }
  }

  /** True if the player can stand up at the current position. */
  hasHeadroom(height = MOVE.standHeight): boolean {
    const probe: AABB = {
      minX: this.x - MOVE.radius + 0.01, maxX: this.x + MOVE.radius - 0.01,
      minY: this.y + this.height, maxY: this.y + height - 0.01,
      minZ: this.z - MOVE.radius + 0.01, maxZ: this.z + MOVE.radius - 0.01,
    }
    if (probe.maxY <= probe.minY) return true
    return !this.world.isBlocked(probe)
  }

  /** True if the body fits at the given position/height. */
  fitsAt(x: number, y: number, z: number, height: number): boolean {
    const probe: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 }
    this.boundsAt(x, y, z, height, probe)
    probe.minX += 0.01; probe.maxX -= 0.01
    probe.minZ += 0.01; probe.maxZ -= 0.01
    probe.minY += 0.01; probe.maxY -= 0.01
    return !this.world.isBlocked(probe)
  }

  setHeight(h: number): void {
    this.height = h
  }

  /**
   * Quake-style acceleration: only ever adds speed along `dir`, and never
   * pushes the projection of the velocity past `wishSpeed`. Momentum gained
   * from a slide or a wall jump is therefore preserved — the player keeps
   * going faster than wishSpeed as long as they do not steer against it.
   */
  accelerate(dirX: number, dirZ: number, wishSpeed: number, accel: number, dt: number): void {
    const current = this.vx * dirX + this.vz * dirZ
    const add = wishSpeed - current
    if (add <= 0) return
    const amount = Math.min(accel * wishSpeed * dt, add)
    this.vx += dirX * amount
    this.vz += dirZ * amount
  }

  applyFriction(friction: number, dt: number, stopSpeed = 1.6): void {
    const sp = this.speed
    if (sp < 1e-4) { this.vx = 0; this.vz = 0; return }
    const control = Math.max(sp, stopSpeed)
    const drop = control * friction * dt
    const scale = Math.max(0, sp - drop) / sp
    this.vx *= scale
    this.vz *= scale
  }

  clampHorizontal(max: number): void {
    const sp = this.speed
    if (sp > max) {
      const s = max / sp
      this.vx *= s; this.vz *= s
    }
  }
}
