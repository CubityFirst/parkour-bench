import * as THREE from 'three'
import { PHYS } from './Tuning'
import { MoveMode, PlayerState } from './PlayerPhysics'
import { SURF, type CollisionBox, type CollisionWorld } from '../world/CollisionWorld'

/** Per-step intent handed to the parkour system by the controller. */
export interface ParkourCommand {
  jumpBuffered: boolean
  jumpHeld: boolean
  slideHeld: boolean
  slidePressed: boolean
  vaultPressed: boolean
  forwardHeld: boolean
  anyMoveInput: boolean
  /** Horizontal look direction. */
  forward: THREE.Vector3
  right: THREE.Vector3
  /** Set to true by the system when it consumed the buffered jump. */
  jumpConsumed: boolean
}

interface WallHit {
  nx: number
  nz: number
  box: CollisionBox
  dist: number
}

const EPS = 1e-3

/** Distance from (px, pz) to the far side of `b` along the heading (fx, fz). */
function farProjection(
  b: CollisionBox,
  px: number,
  pz: number,
  fx: number,
  fz: number,
): number {
  let best = 0
  for (const bx of [b.minX, b.maxX]) {
    for (const bz of [b.minZ, b.maxZ]) {
      const d = (bx - px) * fx + (bz - pz) * fz
      if (d > best) best = d
    }
  }
  return best
}

/**
 * Slide, wall run, vault and ledge recovery.
 *
 * Every mechanic is a *state machine over probes*, not a physics simulation:
 * the probes are axis-aligned box queries, and the outcomes are deterministic.
 * That reliability matters more than realism — a wall run that sometimes fails
 * to latch ruins a run far more than one that is slightly unphysical.
 */
export class ParkourSystem {
  private hits: CollisionBox[] = []
  private wallTangent = new THREE.Vector3()

  /** Human-readable state for the HUD. */
  stateTag = ''

  // ======================================================================
  //  Before the physics step: scripted moves, slides, jumps
  // ======================================================================
  preMove(
    state: PlayerState,
    world: CollisionWorld,
    cmd: ParkourCommand,
    dt: number,
  ): void {
    cmd.jumpConsumed = false

    if (state.mode === MoveMode.Vault || state.mode === MoveMode.Mantle) {
      this.advanceScript(state, dt)
      return
    }

    if (state.mode === MoveMode.WallRun) {
      this.updateWallRun(state, world, cmd, dt)
      if (state.mode !== MoveMode.WallRun) return
    }

    // --- deliberate vault / mantle -----------------------------------
    if (cmd.vaultPressed && state.mode === MoveMode.Normal) {
      if (this.tryVault(state, world, cmd.forward)) return
      if (this.tryMantle(state, world, cmd.forward, true)) return
    }

    // --- slide / crouch ----------------------------------------------
    if (state.mode === MoveMode.Slide) {
      state.slideTime += dt
      // A slide that has run out of speed becomes a crouch rather than
      // snapping upright — which matters under the gauntlet beams.
      if (state.slideTime <= PHYS.slideMaxTime && state.horizontalSpeed < PHYS.slideEndSpeed) {
        state.slideTime = PHYS.slideMaxTime + 0.001
      }
      const wantUp = !cmd.slideHeld && state.slideTime > 0.22
      if (wantUp && this.canStand(state, world)) this.endSlide(state)
    } else if (
      state.mode === MoveMode.Normal &&
      // Holding the key re-slides once the cooldown clears, so chaining a
      // gauntlet of low beams does not need frame-perfect re-presses.
      // Not an exploit: a slide/stand/slide cycle averages below sprint speed.
      (cmd.slidePressed || cmd.slideHeld) &&
      state.grounded &&
      state.slideCooldown <= 0
    ) {
      this.startSlide(state, cmd)
    }

    // --- jumping ------------------------------------------------------
    if (cmd.jumpBuffered) {
      if (state.mode === MoveMode.Slide) {
        // Jumping out of a slide keeps the slide's boosted speed.
        if (this.canStand(state, world)) {
          this.endSlide(state)
          this.doJump(state)
          cmd.jumpConsumed = true
        }
      } else if (state.mode === MoveMode.Normal) {
        // Coyote time keeps a jump alive just past the lip of a roof.
        const canJump = state.grounded || state.timeSinceGround <= PHYS.coyoteTime
        if (canJump && state.timeSinceJump > 0.08) {
          this.doJump(state)
          cmd.jumpConsumed = true
        } else if (!state.grounded && this.tryMantle(state, world, cmd.forward, false)) {
          // Pressing jump at a ledge you are about to miss grabs it instead.
          cmd.jumpConsumed = true
        }
      }
    }

    // Variable jump height: releasing early clips the rise.
    if (state.jumpRising && !cmd.jumpHeld) {
      if (state.vel.y > 0) state.vel.y *= PHYS.jumpCut
      state.jumpRising = false
    }
    if (state.vel.y <= 0) state.jumpRising = false
  }

  // ======================================================================
  //  After the physics step: latch walls, catch ledges, auto-vault
  // ======================================================================
  postMove(state: PlayerState, world: CollisionWorld, cmd: ParkourCommand): void {
    if (state.mode === MoveMode.Vault || state.mode === MoveMode.Mantle) {
      this.tag(state)
      return
    }

    if (state.mode === MoveMode.Normal) {
      // Auto-vault: running hard into something small should flow over it.
      if (
        state.grounded &&
        state.blockedH &&
        cmd.forwardHeld &&
        state.approachSpeed > 4.5 &&
        state.vaultCooldown <= 0
      ) {
        if (this.tryVault(state, world, cmd.forward)) {
          this.tag(state)
          return
        }
      }

      // Ledge recovery: falling past a reachable edge grabs it.
      if (
        !state.grounded &&
        state.vel.y < 0.6 &&
        state.mantleCooldown <= 0 &&
        (cmd.forwardHeld || state.approachSpeed > 3) &&
        this.tryMantle(state, world, cmd.forward, false)
      ) {
        this.tag(state)
        return
      }

      // Wall run latch.
      this.tryWallRun(state, world, cmd)
    }

    this.tag(state)
  }

  // ======================================================================
  //  Jump
  // ======================================================================
  private doJump(state: PlayerState): void {
    state.vel.y = PHYS.jumpSpeed
    state.grounded = false
    state.timeSinceGround = PHYS.coyoteTime + 1 // spend the coyote window
    state.timeSinceJump = 0
    state.jumpRising = true
    state.events.jumped = true
  }

  // ======================================================================
  //  Slide
  // ======================================================================
  private startSlide(state: PlayerState, cmd: ParkourCommand): void {
    const speed = state.horizontalSpeed
    state.mode = MoveMode.Slide
    state.height = PHYS.slideHeight
    if (speed < PHYS.slideMinSpeed) {
      // Too slow to slide: duck instead, so a low beam is never a dead end.
      state.slideTime = PHYS.slideMaxTime + 0.001
      return
    }
    let dx: number
    let dz: number
    if (speed > 0.3) {
      dx = state.vel.x / speed
      dz = state.vel.z / speed
    } else {
      dx = cmd.forward.x
      dz = cmd.forward.z
    }
    // Boost, but never beyond the slide cap — a slide is a burst, not a rocket.
    const target = Math.min(Math.max(speed * 1.22, speed + 1.6), PHYS.slideBoost)
    state.vel.x = dx * target
    state.vel.z = dz * target
    state.slideTime = 0
    state.events.slideStart = true
  }

  private endSlide(state: PlayerState): void {
    state.mode = MoveMode.Normal
    state.height = PHYS.standHeight
    state.slideCooldown = PHYS.slideCooldown
    state.slideTime = 0
    state.events.slideEnd = true
  }

  private canStand(state: PlayerState, world: CollisionWorld): boolean {
    const r = PHYS.radius
    return !world.overlaps(
      state.pos.x - r + EPS,
      state.pos.y + PHYS.slideHeight,
      state.pos.z - r + EPS,
      state.pos.x + r - EPS,
      state.pos.y + PHYS.standHeight - EPS,
      state.pos.z + r - EPS,
    )
  }

  // ======================================================================
  //  Wall running
  // ======================================================================
  private tryWallRun(state: PlayerState, world: CollisionWorld, cmd: ParkourCommand): void {
    if (state.grounded) return
    if (state.wallsUsed >= PHYS.wallMaxPerAir) return
    if (state.wallRelatch > 0) return
    if (state.vel.y > 5.6) return // still climbing out of the jump
    const speed = state.horizontalSpeed
    if (speed < PHYS.wallMinSpeed) return

    const vx = state.vel.x / speed
    const vz = state.vel.z / speed

    // Left side first (so a corridor prefers a consistent side).
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1 // +1 = left, -1 = right
      const dx = -cmd.right.x * side
      const dz = -cmd.right.z * side
      const hit = this.probeWall(state, world, dx, dz, PHYS.wallDetectDist)
      if (!hit) continue
      if (hit.box.id === state.wallBoxId) continue // already used this wall in this airtime
      // The wall must face back at us and we must be travelling along it.
      if (hit.nx * dx + hit.nz * dz > -0.5) continue
      const intoWall = vx * hit.nx + vz * hit.nz
      if (intoWall < -0.8) continue // head-on, that is a collision not a wall run

      // Tangent along the wall, oriented with current travel.
      let tx = -hit.nz
      let tz = hit.nx
      if (tx * vx + tz * vz < 0) {
        tx = -tx
        tz = -tz
      }
      if (tx * vx + tz * vz < 0.45) continue // not actually running along it
      if (tx * cmd.forward.x + tz * cmd.forward.z < 0.1) continue // not looking along it

      state.mode = MoveMode.WallRun
      state.wallNormal.set(hit.nx, 0, hit.nz)
      this.wallTangent.set(tx, 0, tz)
      state.wallSide = side
      state.wallTime = 0
      state.wallBoxId = hit.box.id
      state.wallsUsed++
      const carry = Math.max(speed, PHYS.wallMinSpeed)
      state.vel.x = tx * carry
      state.vel.z = tz * carry
      state.vel.y = Math.max(state.vel.y, 0) + PHYS.wallUpKick
      state.events.wallStart = true
      return
    }
  }

  private updateWallRun(
    state: PlayerState,
    world: CollisionWorld,
    cmd: ParkourCommand,
    dt: number,
  ): void {
    state.wallTime += dt

    // Kick off the wall.
    if (cmd.jumpBuffered) {
      const speed = state.horizontalSpeed
      const tx = this.wallTangent.x
      const tz = this.wallTangent.z
      state.vel.x = tx * speed * PHYS.wallJumpKeep + state.wallNormal.x * PHYS.wallJumpOut
      state.vel.z = tz * speed * PHYS.wallJumpKeep + state.wallNormal.z * PHYS.wallJumpOut
      state.vel.y = PHYS.wallJumpUp
      state.mode = MoveMode.Normal
      state.wallRelatch = PHYS.wallRelatchDelay
      state.timeSinceJump = 0
      state.jumpRising = true
      state.events.wallJump = true
      cmd.jumpConsumed = true
      return
    }

    const expired = state.wallTime > PHYS.wallMaxTime || state.grounded
    const stillThere = expired
      ? null
      : this.probeWall(
          state,
          world,
          -state.wallNormal.x,
          -state.wallNormal.z,
          PHYS.wallDetectDist + 0.25,
        )

    if (expired || !stillThere || stillThere.box.id !== state.wallBoxId) {
      state.mode = MoveMode.Normal
      state.wallRelatch = 0.22
      return
    }

    // Re-project velocity onto the wall and bleed a little speed. Only the
    // *tangential* component counts: using the full magnitude would fold the
    // inward stick velocity back into forward speed and accelerate the runner
    // a little more every step.
    const tangential = state.vel.x * this.wallTangent.x + state.vel.z * this.wallTangent.z
    const speed = Math.max(0, tangential - PHYS.wallDrag * dt)
    if (speed < 3.2) {
      state.mode = MoveMode.Normal
      state.wallRelatch = 0.22
      return
    }
    const tx = this.wallTangent.x
    const tz = this.wallTangent.z
    // The small inward term keeps contact; collision cancels it every step.
    state.vel.x = tx * speed - state.wallNormal.x * PHYS.wallStick
    state.vel.z = tz * speed - state.wallNormal.z * PHYS.wallStick
    if (state.vel.y < -4.5) state.vel.y = -4.5
  }

  /** Finds the closest wall-like box in direction (dx, dz) from the player. */
  private probeWall(
    state: PlayerState,
    world: CollisionWorld,
    dx: number,
    dz: number,
    reach: number,
  ): WallHit | null {
    const r = PHYS.radius
    const px = state.pos.x
    const pz = state.pos.z
    let minX = px - r
    let maxX = px + r
    let minZ = pz - r
    let maxZ = pz + r
    if (dx > 0) maxX += reach * dx
    else minX += reach * dx
    if (dz > 0) maxZ += reach * dz
    else minZ += reach * dz

    const yLow = state.pos.y + 0.5
    const yHigh = state.pos.y + state.height - 0.3
    const n = world.query(minX, yLow, minZ, maxX, yHigh, maxZ, this.hits)
    if (n === 0) return null

    let best: WallHit | null = null
    for (let i = 0; i < n; i++) {
      const b = this.hits[i]
      if (b.flags & SURF.NO_WALLRUN) continue
      // Must be a tall surface, not a crate top.
      if (b.maxY < state.pos.y + 1.5) continue
      if (b.minY > state.pos.y + 0.6) continue

      const cx = px < b.minX ? b.minX : px > b.maxX ? b.maxX : px
      const cz = pz < b.minZ ? b.minZ : pz > b.maxZ ? b.maxZ : pz
      let nx = px - cx
      let nz = pz - cz
      if (nx === 0 && nz === 0) {
        const dxp = b.maxX - px
        const dxn = px - b.minX
        const dzp = b.maxZ - pz
        const dzn = pz - b.minZ
        const m = Math.min(dxp, dxn, dzp, dzn)
        nx = m === dxp ? 1 : m === dxn ? -1 : 0
        nz = nx !== 0 ? 0 : m === dzp ? 1 : -1
      } else if (Math.abs(nx) >= Math.abs(nz)) {
        nx = Math.sign(nx)
        nz = 0
      } else {
        nz = Math.sign(nz)
        nx = 0
      }
      const dist = Math.hypot(px - cx, pz - cz)
      if (!best || dist < best.dist) best = { nx, nz, box: b, dist }
    }
    return best
  }

  // ======================================================================
  //  Vault
  // ======================================================================
  private tryVault(state: PlayerState, world: CollisionWorld, forward: THREE.Vector3): boolean {
    if (state.vaultCooldown > 0) return false
    const r = PHYS.radius
    const feet = state.pos.y
    const fx = forward.x
    const fz = forward.z
    const cx = state.pos.x + fx * (r + 0.45)
    const cz = state.pos.z + fz * (r + 0.45)

    // 1. Something low directly ahead?
    const n = world.query(
      cx - 0.32,
      feet + 0.06,
      cz - 0.32,
      cx + 0.32,
      feet + PHYS.vaultMaxHeight,
      cz + 0.32,
      this.hits,
    )
    if (n === 0) return false
    let top = -Infinity
    // How deep the obstacle is along our heading, so we land just past it
    // instead of on top of it (or needlessly far beyond).
    let reach = 0
    for (let i = 0; i < n; i++) {
      const b = this.hits[i]
      if (b.flags & SURF.NO_CLIMB) return false
      if (b.maxY > top) top = b.maxY
      const far = farProjection(b, state.pos.x, state.pos.z, fx, fz)
      if (far > reach) reach = far
    }
    if (top < feet + PHYS.vaultMinHeight || top > feet + PHYS.vaultMaxHeight) return false

    // 2. Clear air above the obstacle to pass through.
    if (world.overlaps(cx - r, top + 0.06, cz - r, cx + r, top + 0.06 + PHYS.standHeight, cz + r)) {
      return false
    }

    // 3. Somewhere to come down on the far side.
    const exit = Math.min(Math.max(reach + r + 0.45, r + 1.1), r + 2.9)
    const lx = state.pos.x + fx * exit
    const lz = state.pos.z + fz * exit
    const ground = world.groundBelow(lx, lz, top + 0.02, 2.4, r * 0.8)
    const landY = ground === -Infinity ? top : ground
    if (world.overlaps(lx - r, landY + 0.04, lz - r, lx + r, landY + PHYS.standHeight - 0.05, lz + r)) {
      return false
    }

    const speed = Math.max(state.approachSpeed, state.horizontalSpeed, PHYS.vaultExitSpeed)
    state.mode = MoveMode.Vault
    state.scriptFrom.copy(state.pos)
    state.scriptTo.set(lx, landY, lz)
    state.scriptT = 0
    state.scriptDur = PHYS.vaultDuration
    state.scriptArc = Math.max(0.12, top - Math.max(feet, landY) + 0.22)
    state.scriptExitVel.set(fx * speed, 0.4, fz * speed)
    state.height = PHYS.standHeight
    state.events.vault = true
    return true
  }

  // ======================================================================
  //  Mantle / ledge recovery
  // ======================================================================
  private tryMantle(
    state: PlayerState,
    world: CollisionWorld,
    forward: THREE.Vector3,
    grounded: boolean,
  ): boolean {
    if (state.mantleCooldown > 0) return false
    const r = PHYS.radius
    const feet = state.pos.y
    const fx = forward.x
    const fz = forward.z
    const cx = state.pos.x + fx * (r + 0.4)
    const cz = state.pos.z + fz * (r + 0.4)

    const lowY = grounded ? feet + 0.5 : feet + PHYS.mantleMinHeight
    const n = world.query(
      cx - 0.3,
      lowY,
      cz - 0.3,
      cx + 0.3,
      feet + PHYS.mantleMaxHeight,
      cz + 0.3,
      this.hits,
    )
    if (n === 0) return false
    let top = -Infinity
    for (let i = 0; i < n; i++) {
      const b = this.hits[i]
      if (b.flags & SURF.NO_CLIMB) return false
      if (b.maxY > top) top = b.maxY
    }
    if (top === -Infinity) return false
    if (top > feet + PHYS.mantleMaxHeight) return false
    // Airborne catches need the ledge above the feet, otherwise a jump that
    // would have cleared the roof anyway gets snapped down onto it.
    const minTop = grounded ? feet + 0.5 : feet + 0.12
    if (top < minTop) return false

    // Headroom over the lip, and a clear landing just past it.
    if (world.overlaps(cx - r, top + 0.05, cz - r, cx + r, top + 0.05 + PHYS.standHeight, cz + r)) {
      return false
    }
    const tx = state.pos.x + fx * (r + 0.8)
    const tz = state.pos.z + fz * (r + 0.8)
    if (world.overlaps(tx - r, top + 0.04, tz - r, tx + r, top + PHYS.standHeight - 0.05, tz + r)) {
      return false
    }

    const speed = Math.max(
      Math.max(state.approachSpeed, state.horizontalSpeed) * 0.55,
      PHYS.mantleExitSpeed,
    )
    state.mode = MoveMode.Mantle
    state.scriptFrom.copy(state.pos)
    state.scriptTo.set(tx, top, tz)
    state.scriptT = 0
    state.scriptDur = PHYS.mantleDuration
    state.scriptArc = 0.1
    state.scriptExitVel.set(fx * speed, 1.1, fz * speed)
    state.height = PHYS.standHeight
    state.events.mantle = true
    return true
  }

  // ======================================================================
  //  Scripted move playback
  // ======================================================================
  private advanceScript(state: PlayerState, dt: number): void {
    state.scriptT += dt / state.scriptDur
    const t = Math.min(1, state.scriptT)
    const s = t * t * (3 - 2 * t)
    state.pos.lerpVectors(state.scriptFrom, state.scriptTo, s)
    state.pos.y += Math.sin(Math.PI * t) * state.scriptArc
    state.vel.set(0, 0, 0)
    if (t >= 1) {
      const wasVault = state.mode === MoveMode.Vault
      state.mode = MoveMode.Normal
      state.vel.copy(state.scriptExitVel)
      state.grounded = false
      state.timeSinceGround = 0
      if (wasVault) state.vaultCooldown = PHYS.vaultCooldown
      else state.mantleCooldown = PHYS.mantleCooldown
    }
  }

  /** Normalised progress through a scripted move, for camera/arm animation. */
  scriptProgress(state: PlayerState): number {
    return Math.min(1, Math.max(0, state.scriptT))
  }

  private tag(state: PlayerState): void {
    switch (state.mode) {
      case MoveMode.Slide:
        this.stateTag = 'slide'
        break
      case MoveMode.WallRun:
        this.stateTag = 'wall run'
        break
      case MoveMode.Vault:
        this.stateTag = 'vault'
        break
      case MoveMode.Mantle:
        this.stateTag = 'climb'
        break
      default:
        this.stateTag = state.grounded ? '' : 'airborne'
    }
  }
}
