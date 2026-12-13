/**
 * ParkourSystem
 * -------------
 * The special movement states that sit on top of the basic run/jump body:
 * sliding, wall running, vaulting and ledge mantling.
 *
 * Vault and mantle are deliberately *scripted*: once they start, the body is
 * driven along an interpolated path for a fixed duration. That is far more
 * reliable (and feels far better) than trying to produce the motion with
 * forces, and it guarantees the player never ends up clipped inside geometry
 * because the destination is validated before the move begins.
 */

import type { Box, CollisionWorld } from '../world/CollisionWorld'
import { MOVE, PlayerPhysics } from './PlayerPhysics'

export type MoveState =
  | 'idle' | 'run' | 'sprint' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle'

export interface MoveIntent {
  /** Normalised world-space wish direction on the XZ plane (may be 0,0). */
  wishX: number
  wishZ: number
  /** Raw local input, -1..1. */
  forward: number
  strafe: number
  sprint: boolean
  crouchHeld: boolean
  crouchPressed: boolean
  jumpPressed: boolean
  jumpHeld: boolean
  interactPressed: boolean
  /** Camera yaw in radians (0 = -Z). */
  yaw: number
}

export interface WallContact {
  box: Box
  /** Outward wall normal on XZ (unit, axis-aligned). */
  nx: number
  nz: number
  /** +1 if the wall is on the player's right, -1 if on the left. */
  side: 1 | -1
}

interface ScriptedMove {
  kind: 'vault' | 'mantle'
  t: number
  duration: number
  fromX: number; fromY: number; fromZ: number
  toX: number; toY: number; toZ: number
  /** Peak extra height of the arc. */
  arc: number
  dirX: number; dirZ: number
  exitSpeed: number
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

export class ParkourSystem {
  state: MoveState = 'idle'

  // --- slide ---
  sliding = false
  slideTime = 0
  private slideDirX = 0
  private slideDirZ = 0

  // --- wall run ---
  wall: WallContact | null = null
  wallRunTime = 0
  /** The wall we last ran on; cannot be re-used until we touch the ground. */
  private lastWallBox: Box | null = null
  private wallCooldown = 0
  /**
   * Wall runs chained together without touching the ground. Capped so that
   * two facing walls can never be used as an infinite ladder, on top of the
   * rule that the *same* wall cannot be re-used at all.
   */
  private wallRunsSinceGround = 0

  // --- scripted moves ---
  private scripted: ScriptedMove | null = null
  /** 0..1 progress of the current scripted move, for camera feedback. */
  get scriptedProgress(): number {
    return this.scripted ? this.scripted.t / this.scripted.duration : 0
  }
  get scriptedKind(): 'vault' | 'mantle' | null { return this.scripted?.kind ?? null }

  // --- events for audio / HUD, consumed each frame ---
  events: string[] = []

  constructor(private phys: PlayerPhysics, private world: CollisionWorld) {}

  reset(): void {
    this.state = 'idle'
    this.sliding = false
    this.slideTime = 0
    this.wall = null
    this.wallRunTime = 0
    this.lastWallBox = null
    this.wallCooldown = 0
    this.wallRunsSinceGround = 0
    this.scripted = null
    this.events.length = 0
  }

  /** True while a scripted move owns the body; normal physics is skipped. */
  get isScripted(): boolean { return this.scripted !== null }

  // ======================================================================
  // Scripted moves
  // ======================================================================

  updateScripted(dt: number): void {
    const s = this.scripted
    if (!s) return
    s.t += dt
    const raw = Math.min(1, s.t / s.duration)
    // Ease-out so the move lands softly.
    const k = 1 - (1 - raw) * (1 - raw)

    this.phys.x = s.fromX + (s.toX - s.fromX) * k
    this.phys.z = s.fromZ + (s.toZ - s.fromZ) * k
    this.phys.y = s.fromY + (s.toY - s.fromY) * k + Math.sin(raw * Math.PI) * s.arc
    this.phys.vx = 0; this.phys.vy = 0; this.phys.vz = 0

    if (raw >= 1) {
      this.phys.x = s.toX; this.phys.y = s.toY; this.phys.z = s.toZ
      this.phys.vx = s.dirX * s.exitSpeed
      this.phys.vz = s.dirZ * s.exitSpeed
      this.phys.vy = 0
      this.scripted = null
      this.state = 'air'
    }
  }

  /**
   * Try to start a vault over a low obstacle in front of the player.
   * Returns true if the move began.
   */
  tryVault(intent: MoveIntent): boolean {
    if (this.scripted || this.sliding) return false
    const p = this.phys
    if (!p.hasHeadroom(MOVE.standHeight)) return false
    const dirX = -Math.sin(intent.yaw)
    const dirZ = -Math.cos(intent.yaw)

    // Only props and explicit vault blocks can be vaulted. Parapets, railings
    // and building walls are deliberately excluded so that sprinting into the
    // edge of a roof never flings the player off it.
    const probe = this.probeObstacle(dirX, dirZ, MOVE.vaultReach,
      (b) => b.kind === 'vault' || b.kind === 'prop')
    if (!probe) return false
    const { box: obstacle, dist, axis } = probe
    const topY = obstacle.maxY
    const rise = topY - p.y
    if (rise < MOVE.vaultMinHeight || rise > MOVE.vaultMaxHeight) return false

    // Depth is measured across the face we actually hit. Projecting both
    // extents onto the facing direction would make a wide, shallow crate look
    // far too deep whenever it is approached at a slight angle.
    const depth = axis === 0 ? obstacle.maxX - obstacle.minX : obstacle.maxZ - obstacle.minZ
    if (depth > MOVE.vaultMaxDepth) return false

    // Land just past the far face; fall back to shorter hops, and finally to
    // simply standing on top, if the ideal landing is blocked or missing.
    const ideal = dist + depth + MOVE.radius + 0.45
    for (const travel of [ideal, ideal - 0.5, dist + depth * 0.5]) {
      if (travel <= 0) continue
      const tx = p.x + dirX * travel
      const tz = p.z + dirZ * travel
      const ty = this.groundHeightNear(tx, tz, topY)
      if (ty === null) continue
      if (!p.fitsAt(tx, ty, tz, MOVE.standHeight)) continue
      const speed = Math.max(p.speed, MOVE.vaultExitSpeed * 0.75)
      this.scripted = {
        kind: 'vault', t: 0,
        duration: MOVE.vaultDuration * clamp(travel / 2.0, 0.75, 1.6),
        fromX: p.x, fromY: p.y, fromZ: p.z,
        toX: tx, toY: ty, toZ: tz,
        arc: Math.max(0.14, (topY - Math.max(p.y, ty)) * 0.6 + 0.2),
        dirX, dirZ,
        exitSpeed: Math.min(MOVE.vaultExitSpeed + 2.5, Math.max(MOVE.vaultExitSpeed, speed)),
      }
      this.detachWall()
      this.state = 'vault'
      this.sliding = false
      this.phys.setHeight(MOVE.standHeight)
      this.events.push('vault')
      return true
    }
    return false
  }

  /**
   * Ledge recovery: when airborne (or stood against a tall lip) with a
   * reachable top edge in front, pull the player up onto it.
   */
  tryMantle(intent: MoveIntent): boolean {
    if (this.scripted || this.sliding) return false
    const p = this.phys
    if (!p.hasHeadroom(MOVE.standHeight)) return false
    const dirX = -Math.sin(intent.yaw)
    const dirZ = -Math.cos(intent.yaw)

    const probe = this.probeObstacle(dirX, dirZ, MOVE.mantleReach)
    if (!probe) return false
    const { box: ledge, dist } = probe
    const rise = ledge.maxY - p.y
    if (rise < 0.25 || rise > MOVE.mantleMaxHeight) return false

    const travel = dist + MOVE.radius + 0.40
    const tx = p.x + dirX * travel
    const tz = p.z + dirZ * travel
    const ty = ledge.maxY
    if (!p.fitsAt(tx, ty, tz, MOVE.standHeight)) return false
    // There must actually be something to stand on where we are going. Without
    // this, mantling a 1 m parapet puts the player on its outer lip with 5 m/s
    // of forward speed and carries them straight off the roof.
    const support = this.groundHeightNear(tx, tz, ty + 0.05)
    if (support === null || Math.abs(support - ty) > 0.12) return false

    this.scripted = {
      kind: 'mantle', t: 0,
      duration: MOVE.mantleDuration * (0.65 + rise / MOVE.mantleMaxHeight * 0.55),
      fromX: p.x, fromY: p.y, fromZ: p.z,
      toX: tx, toY: ty, toZ: tz,
      arc: 0.05,
      dirX, dirZ,
      // If there is no ground a further body-width beyond the landing, this
      // is a narrow lip (a parapet, a railing cap): stop dead on top of it
      // instead of carrying 5 m/s straight off the far side.
      exitSpeed: this.hasRunOffRoom(tx, tz, ty, dirX, dirZ)
        ? Math.max(MOVE.mantleExitSpeed, Math.min(p.speed, 8))
        : 0,
    }
    this.detachWall()
    this.state = 'mantle'
    this.events.push('mantle')
    return true
  }

  /**
   * The nearest qualifying box directly in front of the player, probed at
   * several heights so both knee-high vents and chest-high ledges register.
   * Returns the *lowest-topped* candidate, i.e. the thing you would step onto.
   */
  private probeObstacle(
    dirX: number, dirZ: number, reach: number, filter?: (b: Box) => boolean,
  ): { box: Box; dist: number; axis: 0 | 1 | 2 } | null {
    const p = this.phys
    let best: Box | null = null
    let bestDist = 0
    let bestAxis: 0 | 1 | 2 = 0
    for (const h of [0.2, 0.7, 1.2, 1.7]) {
      const oy = p.y + h
      const hit = this.world.raycast(p.x, oy, p.z, dirX, 0, dirZ, reach + MOVE.radius, filter)
      if (!hit) continue
      const b = hit.box
      if (b.maxY <= p.y + 0.05) continue
      if (!best || b.maxY < best.maxY) { best = b; bestDist = hit.distance; bestAxis = hit.axis }
    }
    return best ? { box: best, dist: bestDist, axis: bestAxis } : null
  }

  /**
   * Height of the highest surface under (x, z) that is at or below `ceiling`.
   * Returns null if there is nothing within a sensible drop.
   */
  /** True if the surface at the landing continues at least a body ahead. */
  private hasRunOffRoom(x: number, z: number, y: number, dirX: number, dirZ: number): boolean {
    const ahead = MOVE.radius * 2
    const h = this.groundHeightNear(x + dirX * ahead, z + dirZ * ahead, y + 0.05)
    return h !== null && Math.abs(h - y) < 0.3
  }

  private groundHeightNear(x: number, z: number, ceiling: number): number | null {
    const hit = this.world.raycast(x, ceiling + 0.4, z, 0, -1, 0, 3.4)
    if (!hit) return null
    return ceiling + 0.4 - hit.distance
  }

  // ======================================================================
  // Sliding
  // ======================================================================

  tryStartSlide(intent: MoveIntent): boolean {
    const p = this.phys
    if (this.sliding || this.scripted) return false
    if (!p.grounded) return false
    if (p.speed < MOVE.slideEntryMinSpeed) return false

    const sp = p.speed
    this.slideDirX = p.vx / sp
    this.slideDirZ = p.vz / sp
    const boost = Math.max(sp, intent.sprint ? MOVE.slideBoost : sp * 1.1)
    p.vx = this.slideDirX * boost
    p.vz = this.slideDirZ * boost
    this.sliding = true
    this.slideTime = 0
    p.setHeight(MOVE.slideHeight)
    this.state = 'slide'
    this.events.push('slide')
    return true
  }

  /**
   * Leave the slide state. The body stays low — PlayerController owns the
   * decision of when there is room to stand back up, which is what stops the
   * player getting stuck when a slide ends underneath a duct.
   */
  endSlide(): void {
    if (!this.sliding) return
    this.sliding = false
    this.slideTime = 0
  }

  updateSlide(dt: number, intent: MoveIntent): void {
    const p = this.phys
    this.slideTime += dt

    // Friction.
    const sp = p.speed
    if (sp > 0) {
      const drop = MOVE.slideFriction * dt
      const ns = Math.max(0, sp - drop)
      p.vx = p.vx / sp * ns
      p.vz = p.vz / sp * ns
    }

    // Gentle steering so the player can aim a slide, without turning it into
    // a free speed source.
    if (intent.wishX !== 0 || intent.wishZ !== 0) {
      p.vx += intent.wishX * MOVE.slideSteer * dt
      p.vz += intent.wishZ * MOVE.slideSteer * dt
      p.clampHorizontal(Math.max(MOVE.slideBoost, p.speed))
    }

    const expired =
      this.slideTime > MOVE.slideMaxTime ||
      p.speed < MOVE.slideMinSpeed ||
      !intent.crouchHeld
    if (expired) this.endSlide()
  }

  // ======================================================================
  // Wall running
  // ======================================================================

  /** Look for a wall-runnable surface beside the player. */
  findWall(intent: MoveIntent): WallContact | null {
    const p = this.phys
    const rightX = Math.cos(intent.yaw)
    const rightZ = -Math.sin(intent.yaw)

    for (const side of [1, -1] as const) {
      const ox = rightX * side
      const oz = rightZ * side
      const reach = MOVE.radius + MOVE.wallRunProbe
      let found: Box | null = null
      for (const h of [0.5, 1.1, 1.6]) {
        const hit = this.world.raycast(p.x, p.y + h, p.z, ox, 0, oz, reach,
          (b) => b.kind === 'wallrun' || b.kind === 'wall' || b.kind === 'glass')
        if (hit && (hit.box.kind === 'wallrun')) { found = hit.box; break }
      }
      if (!found) continue
      if (found.maxY < p.y + 1.2) continue // too short to run on
      // Outward normal points from the wall back toward the player.
      const nx = -ox, nz = -oz
      // Snap the normal to the dominant axis of the contact.
      let snapX = 0, snapZ = 0
      if (Math.abs(nx) >= Math.abs(nz)) snapX = Math.sign(nx); else snapZ = Math.sign(nz)
      return { box: found, nx: snapX, nz: snapZ, side }
    }
    return null
  }

  tryStartWallRun(intent: MoveIntent): boolean {
    const p = this.phys
    if (this.scripted || p.grounded || this.sliding) return false
    if (this.wallCooldown > 0) return false
    if (this.wallRunsSinceGround >= 3) return false
    if (p.airTime < 0.06) return false
    if (p.speed < MOVE.wallRunMinSpeed) return false
    if (p.vy > 3.0) return false // still rising fast off a jump
    if (intent.forward <= 0.1) return false

    const contact = this.findWall(intent)
    if (!contact) return false
    if (contact.box === this.lastWallBox) return false

    // The wall tangent, pointing the way we are already travelling.
    const tx = -contact.nz, tz = contact.nx
    const along = p.vx * tx + p.vz * tz
    if (Math.abs(along) < MOVE.wallRunMinSpeed * 0.55) return false

    this.wall = contact
    this.wallRunTime = 0
    this.lastWallBox = contact.box
    this.wallRunsSinceGround++
    const dir = Math.sign(along)
    const speed = Math.max(Math.abs(along), MOVE.wallRunMinSpeedAlong)
    p.vx = tx * dir * speed
    p.vz = tz * dir * speed
    p.vy = Math.max(p.vy, MOVE.wallRunLiftSpeed)
    this.state = 'wallrun'
    this.events.push('wallrun')
    return true
  }

  updateWallRun(dt: number, intent: MoveIntent): void {
    const p = this.phys
    const contact = this.wall!
    this.wallRunTime += dt

    // Still touching?
    const reach = MOVE.radius + MOVE.wallRunProbe + 0.1
    const probe = this.world.raycast(
      p.x, p.y + 1.1, p.z, -contact.nx, 0, -contact.nz, reach,
      (b) => b === contact.box,
    )

    const tx = -contact.nz, tz = contact.nx
    const along = p.vx * tx + p.vz * tz
    const dir = Math.sign(along) || 1

    if (
      !probe ||
      this.wallRunTime > MOVE.wallRunMaxTime ||
      p.grounded ||
      Math.abs(along) < MOVE.wallRunMinSpeed * 0.5 ||
      intent.forward <= 0
    ) {
      this.detachWall()
      return
    }

    // Keep moving along the wall, bleeding speed slowly, and hold the player
    // against the surface so small gaps in geometry do not drop them off.
    const speed = Math.max(Math.abs(along) - 1.4 * dt, MOVE.wallRunMinSpeed * 0.8)
    p.vx = tx * dir * speed - contact.nx * MOVE.wallRunStick
    p.vz = tz * dir * speed - contact.nz * MOVE.wallRunStick

    // Reduced gravity, with a little extra sag at the end of the run.
    const fade = Math.min(1, this.wallRunTime / MOVE.wallRunMaxTime)
    p.vy -= MOVE.gravity * (MOVE.wallRunGravityScale + fade * 0.25) * dt
    if (p.vy < -7) p.vy = -7
    this.state = 'wallrun'
  }

  detachWall(): void {
    const c = this.wall
    if (c) {
      // Remove the "stick" velocity that was holding us against the surface,
      // otherwise the player shoots sideways the moment the wall ends.
      const p = this.phys
      const into = p.vx * -c.nx + p.vz * -c.nz
      if (into > 0) { p.vx -= -c.nx * into; p.vz -= -c.nz * into }
    }
    this.wall = null
    this.wallRunTime = 0
    this.wallCooldown = 0.12
    if (this.state === 'wallrun') this.state = 'air'
  }

  /** Jump away from the wall. Returns true if a wall jump happened. */
  wallJump(intent: MoveIntent): boolean {
    const contact = this.wall
    if (!contact) return false
    const p = this.phys
    const tx = -contact.nz, tz = contact.nx
    const along = p.vx * tx + p.vz * tz
    const dir = Math.sign(along) || 1
    const keep = Math.max(Math.abs(along) * 0.85, MOVE.wallRunMinSpeedAlong * 0.7)

    // Blend: along the wall + away from it + a nudge toward where you look.
    const lookX = -Math.sin(intent.yaw)
    const lookZ = -Math.cos(intent.yaw)
    p.vx = tx * dir * keep + contact.nx * MOVE.wallJumpOut + lookX * MOVE.wallJumpForward
    p.vz = tz * dir * keep + contact.nz * MOVE.wallJumpOut + lookZ * MOVE.wallJumpForward
    p.vy = MOVE.wallJumpUp
    p.clampHorizontal(MOVE.sprintSpeed * 1.5)
    this.detachWall()
    this.wallCooldown = 0.18
    this.events.push('walljump')
    return true
  }

  tick(dt: number): void {
    if (this.wallCooldown > 0) this.wallCooldown -= dt
    if (this.phys.grounded) {
      this.lastWallBox = null
      this.wallRunsSinceGround = 0
    }
  }
}
