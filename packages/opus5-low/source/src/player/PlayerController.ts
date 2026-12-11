import * as THREE from 'three'
import { CollisionWorld } from '../world/CollisionWorld'
import { Input } from './Input'
import { ParkourSystem, WallHit } from './ParkourSystem'
import {
  PlayerPhysics, PLAYER_RADIUS, STAND_HEIGHT, SLIDE_HEIGHT,
} from './PlayerPhysics'
import { FirstPersonCamera } from './FirstPersonCamera'

// ---------------------------------------------------------------------------
// Movement tuning. These numbers are the game's feel — the level is designed
// around them, so changing one means re-checking the gaps in Level.ts.
// ---------------------------------------------------------------------------
const GRAVITY = 26
const WALK_SPEED = 6.0
const SPRINT_SPEED = 10.6
const GROUND_ACCEL = 10
const AIR_ACCEL = 7
const FRICTION = 8
const STOP_SPEED = 2.2
const JUMP_VELOCITY = 8.5
/** Releasing Space early cuts the rise short for a variable-height jump. */
const JUMP_CUT = 0.45
const COYOTE_TIME = 0.12
const JUMP_BUFFER = 0.15

const SLIDE_MIN_SPEED = 4.5
const SLIDE_BOOST = 2.4
const SLIDE_MAX_SPEED = 14.5
const SLIDE_FRICTION = 0.45
const CRAWL_SPEED = 3.4
const SLIDE_MIN_TIME = 0.22
const SLIDE_MAX_TIME = 1.5

const WALL_MIN_SPEED = 5.5
const WALL_MAX_TIME = 1.45
const WALL_GRAVITY = 0.12
/** Upward catch when a run begins, so a wall gains you height, not loses it. */
const WALL_LIFT = 1.8
const WALL_STICK = 1.3
const WALL_SPEED = 10.2
const WALL_JUMP_UP = 7.9
const WALL_JUMP_OUT = 6.4
/** Re-attaching to the same wall is blocked until the player touches ground. */
const WALL_COOLDOWN = 0.25

const VAULT_TIME = 0.32
const MANTLE_TIME = 0.3

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle'

export interface PlayerEvents {
  onJump?(): void
  onLand?(speed: number): void
  onFootstep?(speed: number): void
  onSlideStart?(): void
  onSlideEnd?(): void
  onWallStart?(): void
  onWallEnd?(): void
  onVault?(): void
  onMantle?(): void
}

/**
 * Drives the player: reads input, runs the movement state machine against
 * PlayerPhysics, and feeds the camera. Updated at a fixed timestep.
 */
export class PlayerController {
  readonly physics: PlayerPhysics
  readonly parkour: ParkourSystem
  state: MoveState = 'air'

  private coyote = 0
  private jumpBuffer = 0
  private slideTime = 0
  private wallTime = 0
  private wallCooldown = 0
  private wall: WallHit | null = null
  private lastWallNormal: THREE.Vector3 | null = null
  private animTime = 0
  private animDuration = 0
  private animFrom = new THREE.Vector3()
  private animTo = new THREE.Vector3()
  private footDistance = 0
  private wishDir = new THREE.Vector3()
  private heading = new THREE.Vector3()
  /** Counts up while airborne; used to suppress nuisance ledge grabs. */
  private airTime = 0

  /** Set by the controller each tick for the HUD (vault/mantle availability). */
  canVault = false

  events: PlayerEvents = {}

  constructor(
    world: CollisionWorld,
    private input: Input,
    private cam: FirstPersonCamera,
  ) {
    this.physics = new PlayerPhysics(world)
    this.parkour = new ParkourSystem(world)
  }

  /** True while a scripted vault/mantle animation owns the player. */
  private get scripted(): boolean {
    const s = this.state as string
    return s === 'vault' || s === 'mantle'
  }

  get position(): THREE.Vector3 {
    return this.physics.position
  }

  get horizontalSpeed(): number {
    const v = this.physics.velocity
    return Math.hypot(v.x, v.z)
  }

  get eyeHeight(): number {
    return this.physics.height - 0.25
  }

  respawn(position: THREE.Vector3, yaw: number): void {
    this.physics.position.copy(position)
    this.physics.velocity.set(0, 0, 0)
    this.physics.height = STAND_HEIGHT
    this.physics.grounded = false
    this.state = 'air'
    this.wall = null
    this.lastWallNormal = null
    this.slideTime = 0
    this.wallTime = 0
    this.wallCooldown = 0
    this.coyote = 0
    this.jumpBuffer = 0
    this.animTime = 0
    this.footDistance = 0
    this.airTime = 0
    this.cam.yaw = yaw
    this.cam.reset(this.eyeHeight)
    this.cam.updateBasis()
  }

  /** Quake-style directional acceleration: preserves perpendicular momentum. */
  private accelerate(dir: THREE.Vector3, wishSpeed: number, accel: number, dt: number): void {
    const v = this.physics.velocity
    const current = v.x * dir.x + v.z * dir.z
    const add = wishSpeed - current
    if (add <= 0) return
    const amount = Math.min(accel * dt * wishSpeed, add)
    v.x += dir.x * amount
    v.z += dir.z * amount
  }

  private applyFriction(dt: number, strength: number): void {
    const v = this.physics.velocity
    const speed = Math.hypot(v.x, v.z)
    if (speed < 0.01) {
      v.x = 0
      v.z = 0
      return
    }
    const control = Math.max(speed, STOP_SPEED)
    const drop = control * strength * dt
    const scale = Math.max(0, speed - drop) / speed
    v.x *= scale
    v.z *= scale
  }

  private computeWish(): number {
    const f = this.input.forward
    const r = this.input.right
    this.wishDir.set(
      this.cam.forward.x * f + this.cam.right.x * r,
      0,
      this.cam.forward.z * f + this.cam.right.z * r,
    )
    const len = Math.hypot(this.wishDir.x, this.wishDir.z)
    if (len > 1e-4) {
      this.wishDir.x /= len
      this.wishDir.z /= len
      return 1
    }
    this.wishDir.set(0, 0, 0)
    return 0
  }

  private currentHeading(): THREE.Vector3 {
    const v = this.physics.velocity
    const len = Math.hypot(v.x, v.z)
    if (len > 0.5) this.heading.set(v.x / len, 0, v.z / len)
    else this.heading.copy(this.cam.forward)
    return this.heading
  }

  private doJump(upVelocity = JUMP_VELOCITY): void {
    this.physics.velocity.y = upVelocity
    this.physics.grounded = false
    this.coyote = 0
    this.jumpBuffer = 0
    this.state = 'air'
    this.airTime = 0
    this.events.onJump?.()
  }

  private tryStartSlide(): boolean {
    if (this.state !== 'ground') return false
    if (this.horizontalSpeed < SLIDE_MIN_SPEED) return false
    const v = this.physics.velocity
    const speed = Math.hypot(v.x, v.z)
    const boosted = Math.min(SLIDE_MAX_SPEED, speed + SLIDE_BOOST)
    v.x = (v.x / speed) * boosted
    v.z = (v.z / speed) * boosted
    this.physics.height = SLIDE_HEIGHT
    this.state = 'slide'
    this.slideTime = 0
    this.events.onSlideStart?.()
    return true
  }

  private canStandUp(): boolean {
    const p = this.physics.position
    return this.physics.fits(p.x, p.y, p.z, STAND_HEIGHT)
  }

  private endSlide(): void {
    this.physics.height = STAND_HEIGHT
    this.state = this.physics.grounded ? 'ground' : 'air'
    this.events.onSlideEnd?.()
  }

  private tryStartWallRun(): boolean {
    if (this.wallCooldown > 0) return false
    if (this.physics.grounded) return false
    if (this.horizontalSpeed < WALL_MIN_SPEED) return false
    // Only latch on while roughly level or falling — not shooting upward.
    if (this.physics.velocity.y > 3.5) return false

    const hit = this.parkour.findWall(
      this.physics.position,
      this.currentHeading(),
      this.cam.right,
      this.lastWallNormal,
    )
    if (!hit) return false

    // Snap to a fixed stand-off from the wall face. Without this, whether a
    // run "takes" depends on landing in a ~20 cm band, which feels arbitrary.
    const standoff = PLAYER_RADIUS + 0.08
    const correction = hit.distance - standoff
    if (correction > 0) {
      const p = this.physics.position
      const nx = p.x - hit.normal.x * correction
      const nz = p.z - hit.normal.z * correction
      if (this.physics.fits(nx, p.y, nz, this.physics.height)) {
        p.x = nx
        p.z = nz
      }
    }

    this.wall = hit
    this.wallTime = 0
    this.state = 'wallrun'
    // Soften any plunge and add a small catch-lift, so running a wall
    // roughly holds your height across the gap it's there to bridge.
    this.physics.velocity.y = Math.max(0, this.physics.velocity.y) * 0.5 + WALL_LIFT
    this.events.onWallStart?.()
    return true
  }

  private endWallRun(): void {
    if (this.wall) this.lastWallNormal = this.wall.normal.clone()
    this.wall = null
    this.wallCooldown = WALL_COOLDOWN
    this.state = this.physics.grounded ? 'ground' : 'air'
    this.events.onWallEnd?.()
  }

  private tryVault(): boolean {
    if (this.state !== 'ground' && this.state !== 'air') return false
    const target = this.parkour.findVault(this.physics.position, this.cam.forward)
    if (!target) return false
    this.startAnim(target.landing, VAULT_TIME, 'vault')
    this.events.onVault?.()
    return true
  }

  private tryMantle(): boolean {
    if (this.state !== 'air') return false
    if (this.airTime < 0.12) return false
    const target = this.parkour.findLedge(this.physics.position, this.cam.forward)
    if (!target) return false
    this.startAnim(target.landing, MANTLE_TIME, 'mantle')
    this.events.onMantle?.()
    return true
  }

  /** Scripted move: the player is lerped and physics is paused. */
  private startAnim(to: THREE.Vector3, duration: number, state: MoveState): void {
    this.animFrom.copy(this.physics.position)
    this.animTo.copy(to)
    this.animTime = 0
    this.animDuration = duration
    this.state = state
    this.physics.height = STAND_HEIGHT
  }

  private updateAnim(dt: number): void {
    this.animTime += dt
    const t = Math.min(1, this.animTime / this.animDuration)
    // Ease-out, with a lift over the midpoint so the player clears the lip.
    const e = 1 - Math.pow(1 - t, 2)
    const lift = Math.sin(t * Math.PI) * 0.22
    this.physics.position.lerpVectors(this.animFrom, this.animTo, e)
    this.physics.position.y += lift

    if (t >= 1) {
      this.physics.position.copy(this.animTo)
      // Carry momentum out of the move in the direction travelled.
      const dir = this.animTo.clone().sub(this.animFrom).setY(0)
      const len = dir.length()
      const exit = this.state === 'vault'
        ? Math.max(this.horizontalSpeed, WALK_SPEED + 1.5)
        : Math.max(this.horizontalSpeed * 0.6, 3.0)
      if (len > 1e-3) {
        dir.divideScalar(len)
        this.physics.velocity.set(dir.x * exit, 0, dir.z * exit)
      } else {
        this.physics.velocity.set(0, 0, 0)
      }
      this.physics.grounded = true
      this.state = 'ground'
      this.animDuration = 0
    }
  }

  /** One fixed-timestep update. */
  update(dt: number): void {
    this.cam.updateBasis()

    // --- Timers ---
    if (this.wallCooldown > 0) this.wallCooldown -= dt
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt
    if (this.input.jumpPressed) this.jumpBuffer = JUMP_BUFFER

    // --- Scripted moves bypass physics entirely ---
    if (this.scripted) {
      this.updateAnim(dt)
      this.input.clearEdges()
      return
    }

    // --- Vault / interact ---
    this.canVault = !!this.parkour.findVault(this.physics.position, this.cam.forward)
    if (this.input.vaultPressed && this.tryVault()) {
      this.input.clearEdges()
      return
    }

    const hasInput = this.computeWish()
    const sprinting = this.input.sprint

    switch (this.state) {
      // -------------------------------------------------- GROUND
      case 'ground': {
        this.airTime = 0
        this.coyote = COYOTE_TIME
        this.lastWallNormal = null

        if (this.input.slidePressed && this.tryStartSlide()) break

        const wishSpeed = (sprinting ? SPRINT_SPEED : WALK_SPEED) * hasInput
        // Friction only bites when not actively pushing into the move
        // direction, so sprinting out of a slide keeps its extra speed.
        const aligned = hasInput > 0 &&
          (this.physics.velocity.x * this.wishDir.x + this.physics.velocity.z * this.wishDir.z) > 0
        const frictionAmount = aligned
          ? (this.horizontalSpeed > wishSpeed ? FRICTION * 0.07 : 0)
          : FRICTION
        this.applyFriction(dt, frictionAmount)
        if (hasInput) this.accelerate(this.wishDir, wishSpeed, GROUND_ACCEL, dt)

        if (this.jumpBuffer > 0) this.doJump()
        break
      }

      // -------------------------------------------------- SLIDE
      case 'slide': {
        this.slideTime += dt

        if (!this.physics.grounded) {
          this.physics.velocity.y -= GRAVITY * dt
        } else {
          this.applyFriction(dt, SLIDE_FRICTION)
          // Slight steering so slides can be aimed through gaps. The floor
          // of CRAWL_SPEED means a slide that stalls under a low duct can
          // still crawl out instead of trapping the player.
          if (hasInput) {
            this.accelerate(this.wishDir, Math.max(this.horizontalSpeed, CRAWL_SPEED), 3.2, dt)
          }
        }

        // Jumping out of a slide keeps the boosted speed.
        if (this.jumpBuffer > 0 && this.physics.grounded && this.canStandUp()) {
          this.physics.height = STAND_HEIGHT
          this.events.onSlideEnd?.()
          this.doJump()
          break
        }

        const expired = this.slideTime > SLIDE_MAX_TIME ||
          (this.slideTime > SLIDE_MIN_TIME && !this.input.slideHeld) ||
          this.horizontalSpeed < 2.0
        if (expired && this.canStandUp()) this.endSlide()
        break
      }

      // -------------------------------------------------- WALL RUN
      case 'wallrun': {
        this.wallTime += dt
        const wall = this.wall!

        // Jump off the wall: outward + up, keeping some along-wall speed.
        if (this.jumpBuffer > 0) {
          const v = this.physics.velocity
          const along = v.x * wall.along.x + v.z * wall.along.z
          v.x = wall.normal.x * WALL_JUMP_OUT + wall.along.x * along * 0.65
          v.z = wall.normal.z * WALL_JUMP_OUT + wall.along.z * along * 0.65
          this.endWallRun()
          this.doJump(WALL_JUMP_UP)
          break
        }

        // Reduced gravity, and a gentle push into the wall to stay attached.
        this.physics.velocity.y -= GRAVITY * WALL_GRAVITY * dt
        this.physics.velocity.y = Math.max(this.physics.velocity.y, -5)

        const v = this.physics.velocity
        const along = Math.max(WALL_MIN_SPEED, v.x * wall.along.x + v.z * wall.along.z)
        const target = Math.min(WALL_SPEED, along)
        v.x = wall.along.x * target - wall.normal.x * WALL_STICK
        v.z = wall.along.z * target - wall.normal.z * WALL_STICK

        const lost = this.wallTime > WALL_MAX_TIME ||
          !this.parkour.wallStillThere(this.physics.position, wall.normal) ||
          this.physics.grounded
        if (lost) this.endWallRun()
        break
      }

      // -------------------------------------------------- AIR
      case 'air': {
        this.airTime += dt
        if (this.coyote > 0) this.coyote -= dt

        this.physics.velocity.y -= GRAVITY * dt
        if (hasInput) {
          this.accelerate(this.wishDir, SPRINT_SPEED * 0.95, AIR_ACCEL, dt)
        }

        // Variable jump height.
        if (!this.input.jumpHeld && this.physics.velocity.y > 0) {
          this.physics.velocity.y *= Math.pow(JUMP_CUT, dt * 18)
        }

        if (this.jumpBuffer > 0 && this.coyote > 0) {
          this.doJump()
          break
        }

        // Wall running takes priority; mantling catches short falls.
        if (this.input.slidePressed && this.physics.velocity.y < 0) {
          // Air-slide: land straight into a slide.
          this.physics.height = SLIDE_HEIGHT
        }
        if (!this.tryStartWallRun()) {
          if (this.physics.velocity.y < 1.0) this.tryMantle()
        }
        break
      }
    }

    // A parkour move may have started inside the switch (mantle, vault).
    if (this.scripted) {
      this.input.clearEdges()
      return
    }

    // --- Integrate ---
    const allowStep = this.state === 'ground' || this.state === 'slide'
    const before = this.state
    const res = this.physics.step(dt, allowStep)

    // Bonk the head: cancel upward velocity (already done) — nothing else needed.
    if (res.hitCeiling && this.state === 'air') this.physics.velocity.y = Math.min(0, this.physics.velocity.y)

    if (res.landed) {
      this.cam.impact(res.landSpeed)
      this.events.onLand?.(res.landSpeed)
      this.lastWallNormal = null
      this.wallCooldown = 0
      // Hard landings scrub a little speed, matching the camera dip.
      if (res.landSpeed > 13) {
        const scrub = Math.max(0.6, 1 - (res.landSpeed - 13) * 0.035)
        this.physics.velocity.x *= scrub
        this.physics.velocity.z *= scrub
      }
    }

    // --- State reconciliation after movement ---
    if (this.state === 'wallrun') {
      if (this.physics.grounded) this.endWallRun()
    } else if (this.physics.grounded) {
      if (this.state === 'air') {
        // Landing while holding slide chains straight into one.
        if (this.input.slideHeld && this.horizontalSpeed >= SLIDE_MIN_SPEED) {
          this.state = 'ground'
          this.tryStartSlide()
        } else {
          this.physics.height = STAND_HEIGHT
          this.state = 'ground'
        }
      }
    } else if (this.state === 'ground') {
      // Walked off an edge — keep coyote time running.
      this.state = 'air'
      this.airTime = 0
    } else if (this.state === 'slide' && !this.physics.grounded && before === 'slide') {
      // Slid off a ledge: stay low until landing, but fall normally.
    }

    // Standing back up when headroom returns.
    if (this.state !== 'slide' && this.physics.height !== STAND_HEIGHT && this.canStandUp()) {
      this.physics.height = STAND_HEIGHT
    }

    // --- Footsteps ---
    if (this.state === 'ground') {
      const speed = this.horizontalSpeed
      this.footDistance += speed * dt
      const stride = speed > 8 ? 2.1 : 1.6
      if (this.footDistance > stride && speed > 1.2) {
        this.footDistance = 0
        this.events.onFootstep?.(speed)
      }
    } else {
      this.footDistance = Math.min(this.footDistance, 1.0)
    }

    this.input.clearEdges()
  }

  /** Per-frame (not fixed-step) camera update. */
  updateCamera(dt: number): void {
    const vaultT = this.animDuration > 0 && (this.state === 'vault' || this.state === 'mantle')
      ? Math.min(1, this.animTime / this.animDuration)
      : 0
    this.cam.update(dt, {
      position: this.physics.position,
      eyeHeight: this.eyeHeight,
      speed: this.horizontalSpeed,
      grounded: this.physics.grounded,
      strafe: this.input.right,
      wallSide: this.wall ? this.wall.side : 0,
      vault: vaultT,
      sliding: this.state === 'slide',
    })
  }

  get radius(): number {
    return PLAYER_RADIUS
  }
}
