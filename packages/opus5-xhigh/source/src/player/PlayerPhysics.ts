import * as THREE from 'three'
import { PHYS } from './Tuning'
import type { CollisionBox, CollisionWorld } from '../world/CollisionWorld'

export const enum MoveMode {
  Normal = 0,
  Slide = 1,
  WallRun = 2,
  Vault = 3,
  Mantle = 4,
}

/** One-shot feedback events produced by the simulation, drained every frame. */
export interface PlayerEvents {
  jumped: boolean
  /** Downward speed at the moment of landing (0 when no landing happened). */
  landed: number
  slideStart: boolean
  slideEnd: boolean
  wallStart: boolean
  wallJump: boolean
  vault: boolean
  mantle: boolean
  footstep: boolean
  bump: boolean
}

export function makeEvents(): PlayerEvents {
  return {
    jumped: false,
    landed: 0,
    slideStart: false,
    slideEnd: false,
    wallStart: false,
    wallJump: false,
    vault: false,
    mantle: false,
    footstep: false,
    bump: false,
  }
}

export function clearEvents(e: PlayerEvents): void {
  e.jumped = false
  e.landed = 0
  e.slideStart = false
  e.slideEnd = false
  e.wallStart = false
  e.wallJump = false
  e.vault = false
  e.mantle = false
  e.footstep = false
  e.bump = false
}

/** Everything the simulation knows about the runner. */
export class PlayerState {
  /** Feet position (bottom centre of the collision AABB). */
  readonly pos = new THREE.Vector3()
  /** Feet position at the start of the current fixed step, for render interpolation. */
  readonly prevPos = new THREE.Vector3()
  readonly vel = new THREE.Vector3()

  height = PHYS.standHeight
  mode: MoveMode = MoveMode.Normal

  grounded = false
  wasGrounded = false
  hitCeiling = false
  /** A wall stopped horizontal movement this step. */
  blockedH = false
  /**
   * Horizontal speed at the start of the step, before collision clamped it.
   * Parkour decisions must use this: by the time a wall has stopped you, your
   * velocity is already zero, and "were you moving fast?" is the question.
   */
  approachSpeed = 0

  timeSinceGround = 0
  /** Seconds since the last touchdown (grows while grounded). */
  timeSinceLand = 0
  timeSinceJump = 99
  airTime = 0
  /** Set while a jump is rising and the key is still held (variable jump height). */
  jumpRising = false

  // --- slide ---
  slideTime = 0
  slideCooldown = 0

  // --- wall run ---
  readonly wallNormal = new THREE.Vector3()
  /** +1 when the wall is on the player's left, -1 when on the right. */
  wallSide = 0
  wallTime = 0
  wallBoxId = -1
  wallRelatch = 0
  wallsUsed = 0

  // --- scripted moves (vault / mantle) ---
  readonly scriptFrom = new THREE.Vector3()
  readonly scriptTo = new THREE.Vector3()
  scriptT = 0
  scriptDur = 0.3
  scriptArc = 0
  readonly scriptExitVel = new THREE.Vector3()
  vaultCooldown = 0
  mantleCooldown = 0

  /** Horizontal distance travelled, used to pace footsteps. */
  stepDistance = 0
  /** Total falls this run. */
  falls = 0

  readonly events = makeEvents()

  get horizontalSpeed(): number {
    return Math.hypot(this.vel.x, this.vel.z)
  }

  get eyeTargetHeight(): number {
    return this.mode === MoveMode.Slide ? PHYS.eyeSlide : PHYS.eyeStand
  }

  /** Hard reset — used on respawn so no stale parkour state survives. */
  resetAt(x: number, y: number, z: number): void {
    this.pos.set(x, y, z)
    this.prevPos.copy(this.pos)
    this.vel.set(0, 0, 0)
    this.height = PHYS.standHeight
    this.mode = MoveMode.Normal
    this.grounded = false
    this.wasGrounded = false
    this.hitCeiling = false
    this.blockedH = false
    this.approachSpeed = 0
    this.timeSinceGround = 0
    this.timeSinceLand = 99
    this.timeSinceJump = 99
    this.airTime = 0
    this.jumpRising = false
    this.slideTime = 0
    this.slideCooldown = 0
    this.wallSide = 0
    this.wallTime = 0
    this.wallBoxId = -1
    this.wallRelatch = 0
    this.wallsUsed = 0
    this.scriptT = 0
    this.vaultCooldown = 0
    this.mantleCooldown = 0
    this.stepDistance = 0
    clearEvents(this.events)
  }
}

/** What the player is asking for this step, already resolved to world axes. */
export interface WishMove {
  dirX: number
  dirZ: number
  /** 0 when there is no input. */
  magnitude: number
  speed: number
  sprint: boolean
}

const EPS = 1e-3
/** Never advance more than this per sub-step — the anti-tunnelling guarantee. */
const MAX_SUBSTEP_DIST = 0.13

const AXIS_X = 0
const AXIS_Z = 2

/**
 * Discrete, axis-separated AABB collision and the ground/air acceleration model.
 *
 * Order inside a sub-step is X, Z, then Y. Resolving horizontally first means a
 * vertical resolution can only ever meet a floor or a ceiling it is genuinely
 * above or below, which is what prevents the player from popping on top of
 * walls they ran into.
 */
export class PlayerPhysics {
  private hits: CollisionBox[] = []
  private trial = new THREE.Vector3()

  /** Integrates one fixed step. Velocity is constant across the sub-steps. */
  step(state: PlayerState, world: CollisionWorld, wish: WishMove, dt: number): void {
    state.wasGrounded = state.grounded
    state.hitCeiling = false
    state.blockedH = false

    if (state.mode === MoveMode.Vault || state.mode === MoveMode.Mantle) {
      // Scripted moves own the transform outright; nothing else applies.
      return
    }

    if (state.mode === MoveMode.WallRun) {
      // Gravity is scaled; the parkour system already shaped the velocity.
      state.vel.y -= PHYS.gravity * PHYS.wallGravityScale * dt
    } else if (state.mode === MoveMode.Slide) {
      this.slideMove(state, wish, dt)
      if (!state.grounded) state.vel.y -= PHYS.gravity * dt
    } else if (state.grounded) {
      this.groundMove(state, wish, dt)
    } else {
      this.airMove(state, wish, dt)
      state.vel.y -= PHYS.gravity * dt
    }

    if (state.vel.y < -PHYS.maxFall) state.vel.y = -PHYS.maxFall

    const before = state.grounded
    const impactVy = state.vel.y
    state.approachSpeed = Math.hypot(state.vel.x, state.vel.z)
    state.grounded = false
    this.moveAndCollide(state, world, dt)

    // Stick to the ground over small lips and seams so running across tiled
    // rooftops never produces phantom hops.
    if (!state.grounded && state.vel.y <= 0.01 && before && state.timeSinceJump > 0.12) {
      if (this.snapToGround(state, world, 0.42)) state.grounded = true
    }

    if (state.grounded) {
      if (!state.wasGrounded) {
        state.events.landed = Math.max(state.events.landed, -impactVy)
        state.timeSinceLand = 0
        state.wallsUsed = 0
        state.wallRelatch = 0
        state.wallBoxId = -1
      } else {
        state.timeSinceLand += dt
      }
      state.vel.y = Math.max(state.vel.y, 0)
      state.timeSinceGround = 0
      state.airTime = 0
      state.jumpRising = false
    } else {
      state.timeSinceGround += dt
      state.airTime += dt
    }

    state.timeSinceJump += dt
    state.slideCooldown = Math.max(0, state.slideCooldown - dt)
    state.vaultCooldown = Math.max(0, state.vaultCooldown - dt)
    state.mantleCooldown = Math.max(0, state.mantleCooldown - dt)
    state.wallRelatch = Math.max(0, state.wallRelatch - dt)
  }

  // ======================================================================
  //  Acceleration models
  // ======================================================================

  private groundMove(state: PlayerState, wish: WishMove, dt: number): void {
    // Friction first: full stop is quick, but a brief grace after landing keeps
    // momentum through a stride instead of killing it the instant you touch.
    const grace = state.timeSinceLand < PHYS.landFrictionTime && wish.magnitude > 0
    if (!grace) {
      const speed = Math.hypot(state.vel.x, state.vel.z)
      if (speed > 0) {
        const control = Math.max(speed, PHYS.stopSpeed)
        // Less friction while actively driving forward — preserves flow.
        const f = wish.magnitude > 0 ? PHYS.groundFriction * 0.62 : PHYS.groundFriction
        const drop = control * f * dt
        const newSpeed = Math.max(0, speed - drop)
        if (newSpeed !== speed) {
          const scale = newSpeed / speed
          state.vel.x *= scale
          state.vel.z *= scale
        }
      }
    }
    if (wish.magnitude > 0) {
      this.accelerate(state, wish.dirX, wish.dirZ, wish.speed, PHYS.groundAccel, dt)
    }
  }

  private airMove(state: PlayerState, wish: WishMove, dt: number): void {
    if (wish.magnitude > 0) {
      // Classic air-strafe clamp: you can steer hard, but only gain a small
      // amount of *new* speed, so sprint momentum is what carries a jump.
      const wishSpeed = Math.min(wish.speed, PHYS.airMaxWishSpeed)
      this.accelerate(state, wish.dirX, wish.dirZ, wishSpeed, PHYS.airAccel, dt)
      // Allow redirecting existing speed towards the input without adding any.
      const speed = Math.hypot(state.vel.x, state.vel.z)
      if (speed > 0.01) {
        const steer = Math.min(1, PHYS.airDrag * 10 * dt)
        const tx = wish.dirX * speed
        const tz = wish.dirZ * speed
        const dot = (state.vel.x * wish.dirX + state.vel.z * wish.dirZ) / speed
        if (dot > 0.1) {
          state.vel.x += (tx - state.vel.x) * steer * 0.35
          state.vel.z += (tz - state.vel.z) * steer * 0.35
          const ns = Math.hypot(state.vel.x, state.vel.z)
          if (ns > speed) {
            state.vel.x *= speed / ns
            state.vel.z *= speed / ns
          }
        }
      }
    }
  }

  private slideMove(state: PlayerState, wish: WishMove, dt: number): void {
    // Once the slide has run its course but there is no headroom to stand up
    // (under a vent duct, say) the player keeps the low profile and simply
    // crouch-walks. Without this they would be welded in place.
    if (state.slideTime > PHYS.slideMaxTime) {
      const crouch: WishMove = { ...wish, speed: Math.min(wish.speed, 4.2) }
      this.groundMove(state, crouch, dt)
      return
    }
    const speed = Math.hypot(state.vel.x, state.vel.z)
    if (speed > 0.01) {
      // Linear deceleration, not the speed-proportional drag used on foot:
      // a slide has to cover a predictable distance so obstacles can be
      // placed against it. ~7 m from a full-speed entry.
      const ns = Math.max(0, speed - PHYS.slideFriction * dt)
      const scale = ns / speed
      state.vel.x *= scale
      state.vel.z *= scale
      // Gentle steering: you can curve a slide but not accelerate out of it.
      if (wish.magnitude > 0 && ns > 0.1) {
        const dirX = state.vel.x / ns
        const dirZ = state.vel.z / ns
        const nx = dirX + wish.dirX * PHYS.slideSteer * dt
        const nz = dirZ + wish.dirZ * PHYS.slideSteer * dt
        const len = Math.hypot(nx, nz) || 1
        state.vel.x = (nx / len) * ns
        state.vel.z = (nz / len) * ns
      }
    }
  }

  private accelerate(
    state: PlayerState,
    dirX: number,
    dirZ: number,
    wishSpeed: number,
    accel: number,
    dt: number,
  ): void {
    const current = state.vel.x * dirX + state.vel.z * dirZ
    const add = wishSpeed - current
    if (add <= 0) return
    const take = Math.min(accel * wishSpeed * dt, add)
    state.vel.x += dirX * take
    state.vel.z += dirZ * take
  }

  // ======================================================================
  //  Collision
  // ======================================================================

  private moveAndCollide(state: PlayerState, world: CollisionWorld, dt: number): void {
    const dx = state.vel.x * dt
    const dy = state.vel.y * dt
    const dz = state.vel.z * dt
    const dist = Math.hypot(dx, dy, dz)
    const steps = Math.min(24, Math.max(1, Math.ceil(dist / MAX_SUBSTEP_DIST)))
    const sx = dx / steps
    const sy = dy / steps
    const sz = dz / steps
    const r = PHYS.radius
    const h = state.height

    for (let i = 0; i < steps; i++) {
      this.moveHorizontal(state, world, sx, sz, r, h)
      this.moveVertical(state, world, sy, r, h)
    }
    this.depenetrate(state, world, r, h)
  }

  private moveHorizontal(
    state: PlayerState,
    world: CollisionWorld,
    dx: number,
    dz: number,
    r: number,
    h: number,
  ): void {
    const ox = state.pos.x
    const oy = state.pos.y
    const oz = state.pos.z
    const vx0 = state.vel.x
    const vz0 = state.vel.z

    const bx = this.sweepAxis(state.pos, world, AXIS_X, dx, r, h)
    const bz = this.sweepAxis(state.pos, world, AXIS_Z, dz, r, h)
    if (!bx && !bz) return

    state.blockedH = true
    if (bx) state.vel.x = 0
    if (bz) state.vel.z = 0

    // --- step-up: walk over curbs, parapets and kerbs without stopping ----
    const stepAllowed =
      state.mode === MoveMode.Normal && (state.grounded || state.timeSinceGround < 0.18)
    if (!stepAllowed) return

    const flatX = state.pos.x
    const flatZ = state.pos.z
    const flatGain = Math.abs(flatX - ox) + Math.abs(flatZ - oz)

    const raised = oy + PHYS.stepHeight
    if (world.overlaps(ox - r + EPS, raised + EPS, oz - r + EPS, ox + r - EPS, raised + h - EPS, oz + r - EPS)) {
      return // no headroom to step up into
    }

    this.trial.set(ox, raised, oz)
    this.sweepAxis(this.trial, world, AXIS_X, dx, r, h)
    this.sweepAxis(this.trial, world, AXIS_Z, dz, r, h)
    const gain = Math.abs(this.trial.x - ox) + Math.abs(this.trial.z - oz)
    if (gain <= flatGain + 1e-4) return // the step did not help

    // Settle back down onto whatever we stepped onto.
    const drop = PHYS.stepHeight + 0.02
    const landed = this.dropOnto(this.trial, world, drop, r, h)
    if (!landed) return // nothing under the raised position — it was a ledge, not a step

    state.pos.copy(this.trial)
    state.grounded = true
    if (state.vel.y < 0) state.vel.y = 0
    // The obstruction was only below the step, so the run continues at speed.
    state.vel.x = vx0
    state.vel.z = vz0
    state.blockedH = false
  }

  private moveVertical(
    state: PlayerState,
    world: CollisionWorld,
    dy: number,
    r: number,
    h: number,
  ): void {
    if (dy === 0) {
      // Still resolve resting contact so `grounded` stays true while standing.
      const n = world.query(
        state.pos.x - r + EPS,
        state.pos.y - 0.02,
        state.pos.z - r + EPS,
        state.pos.x + r - EPS,
        state.pos.y + 0.001,
        state.pos.z + r - EPS,
        this.hits,
      )
      if (n > 0) state.grounded = true
      return
    }
    const start = state.pos.y
    state.pos.y = start + dy
    const n = world.query(
      state.pos.x - r + EPS,
      state.pos.y,
      state.pos.z - r + EPS,
      state.pos.x + r - EPS,
      state.pos.y + h,
      state.pos.z + r - EPS,
      this.hits,
    )
    if (n === 0) return

    if (dy < 0) {
      let top = -Infinity
      for (let i = 0; i < n; i++) if (this.hits[i].maxY > top) top = this.hits[i].maxY
      if (top > state.pos.y) {
        state.pos.y = Math.min(top, start)
        state.grounded = true
        if (state.vel.y < 0) state.vel.y = 0
      }
    } else {
      let bottom = Infinity
      for (let i = 0; i < n; i++) if (this.hits[i].minY < bottom) bottom = this.hits[i].minY
      if (bottom < state.pos.y + h) {
        state.pos.y = Math.max(bottom - h, start)
        state.hitCeiling = true
        if (state.vel.y > 0) state.vel.y = 0
      }
    }
  }

  /** Moves `p` along one axis and clamps it out of anything it hits. */
  private sweepAxis(
    p: THREE.Vector3,
    world: CollisionWorld,
    axis: number,
    delta: number,
    r: number,
    h: number,
  ): boolean {
    if (delta === 0) return false
    const start = axis === AXIS_X ? p.x : p.z
    const moved = start + delta
    if (axis === AXIS_X) p.x = moved
    else p.z = moved

    const n = world.query(
      p.x - r,
      p.y + EPS,
      p.z - r,
      p.x + r,
      p.y + h - EPS,
      p.z + r,
      this.hits,
    )
    if (n === 0) return false

    let resolved = moved
    if (delta > 0) {
      let limit = Infinity
      for (let i = 0; i < n; i++) {
        const v = axis === AXIS_X ? this.hits[i].minX : this.hits[i].minZ
        if (v < limit) limit = v
      }
      resolved = Math.max(start, limit - r - EPS)
    } else {
      let limit = -Infinity
      for (let i = 0; i < n; i++) {
        const v = axis === AXIS_X ? this.hits[i].maxX : this.hits[i].maxZ
        if (v > limit) limit = v
      }
      resolved = Math.min(start, limit + r + EPS)
    }
    if (axis === AXIS_X) p.x = resolved
    else p.z = resolved
    return true
  }

  /** Drops `p` by up to `dist`, returning true when it came to rest on something. */
  private dropOnto(
    p: THREE.Vector3,
    world: CollisionWorld,
    dist: number,
    r: number,
    h: number,
  ): boolean {
    const start = p.y
    p.y = start - dist
    const n = world.query(p.x - r + EPS, p.y, p.z - r + EPS, p.x + r - EPS, p.y + h, p.z + r - EPS, this.hits)
    let top = -Infinity
    for (let i = 0; i < n; i++) if (this.hits[i].maxY > top && this.hits[i].maxY <= start + 1e-3) top = this.hits[i].maxY
    if (top === -Infinity) {
      p.y = start
      return false
    }
    p.y = top
    return true
  }

  /** Ground stickiness over seams and small downward steps. */
  private snapToGround(state: PlayerState, world: CollisionWorld, dist: number): boolean {
    const r = PHYS.radius
    const start = state.pos.y
    const n = world.query(
      state.pos.x - r + EPS,
      start - dist,
      state.pos.z - r + EPS,
      state.pos.x + r - EPS,
      start + 0.001,
      state.pos.z + r - EPS,
      this.hits,
    )
    let top = -Infinity
    for (let i = 0; i < n; i++) if (this.hits[i].maxY > top && this.hits[i].maxY <= start + 1e-3) top = this.hits[i].maxY
    if (top === -Infinity) return false
    state.pos.y = top
    state.vel.y = 0
    return true
  }

  /**
   * Safety net. If the player ever ends a step inside geometry (respawn on a
   * prop, a scripted move landing badly) push them out along the shallowest
   * axis rather than letting them fall through the world.
   */
  private depenetrate(state: PlayerState, world: CollisionWorld, r: number, h: number): void {
    const n = world.query(
      state.pos.x - r + EPS,
      state.pos.y + EPS,
      state.pos.z - r + EPS,
      state.pos.x + r - EPS,
      state.pos.y + h - EPS,
      state.pos.z + r - EPS,
      this.hits,
    )
    if (n === 0) return
    for (let i = 0; i < n; i++) {
      const b = this.hits[i]
      const pxPos = b.maxX - (state.pos.x - r)
      const pxNeg = state.pos.x + r - b.minX
      const pzPos = b.maxZ - (state.pos.z - r)
      const pzNeg = state.pos.z + r - b.minZ
      const pyPos = b.maxY - state.pos.y
      const minPen = Math.min(pxPos, pxNeg, pzPos, pzNeg, pyPos)
      if (minPen <= 0) continue
      if (minPen === pyPos && pyPos < PHYS.stepHeight + 0.4) {
        state.pos.y = b.maxY
        state.grounded = true
        if (state.vel.y < 0) state.vel.y = 0
      } else if (minPen === pxPos) {
        state.pos.x = b.maxX + r + EPS
        state.vel.x = Math.max(0, state.vel.x)
      } else if (minPen === pxNeg) {
        state.pos.x = b.minX - r - EPS
        state.vel.x = Math.min(0, state.vel.x)
      } else if (minPen === pzPos) {
        state.pos.z = b.maxZ + r + EPS
        state.vel.z = Math.max(0, state.vel.z)
      } else {
        state.pos.z = b.minZ - r - EPS
        state.vel.z = Math.min(0, state.vel.z)
      }
    }
  }

  /** True when the player can stand up at their current position. */
  hasHeadroom(state: PlayerState, world: CollisionWorld, height: number): boolean {
    const r = PHYS.radius
    return !world.overlaps(
      state.pos.x - r + EPS,
      state.pos.y + EPS,
      state.pos.z - r + EPS,
      state.pos.x + r - EPS,
      state.pos.y + height - EPS,
      state.pos.z + r - EPS,
    )
  }
}
