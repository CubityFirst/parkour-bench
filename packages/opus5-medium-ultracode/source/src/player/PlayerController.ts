/**
 * PlayerController
 * ----------------
 * Turns input into movement. Runs on a fixed timestep (see Game.ts) so the
 * feel is identical at 60, 90 or 144 Hz.
 *
 * Order of operations each step:
 *   1. read input into a MoveIntent (world-space wish direction)
 *   2. let scripted parkour moves (vault / mantle) take over if active
 *   3. resolve jump buffering / coyote time / wall jumps
 *   4. apply the movement model for the current state
 *   5. integrate + collide
 */

import { Input } from '../game/Input'
import type { CollisionWorld } from '../world/CollisionWorld'
import { MOVE, PlayerPhysics } from './PlayerPhysics'
import { ParkourSystem, type MoveIntent, type MoveState } from './ParkourSystem'

export interface PlayerEventSink {
  onFootstep(speed: number): void
  onJump(): void
  onLand(impact: number): void
  onSlideStart(): void
  onSlideEnd(): void
  onWallRun(): void
  onWallJump(): void
  onVault(): void
}

export class PlayerController {
  readonly phys: PlayerPhysics
  readonly parkour: ParkourSystem

  yaw = 0
  /** Latest intent, exposed for the camera and HUD. */
  intent: MoveIntent = {
    wishX: 0, wishZ: 0, forward: 0, strafe: 0,
    sprint: false, crouchHeld: false, crouchPressed: false,
    jumpPressed: false, jumpHeld: false, interactPressed: false, yaw: 0,
  }

  /** Set when the player should be respawned (fell off the world). */
  fell = false
  killY = -1e9

  private jumpBuffer = 0
  private canCoyoteJump = true
  private jumpRising = false
  private landingFrictionTimer = 0
  private footDistance = 0
  private crouching = false
  private autoVaultCooldown = 0

  constructor(world: CollisionWorld, private sink: PlayerEventSink) {
    this.phys = new PlayerPhysics(world)
    this.parkour = new ParkourSystem(this.phys, world)
  }

  get state(): MoveState { return this.parkour.state }
  get speed(): number { return this.phys.speed }

  respawn(x: number, y: number, z: number, yaw: number): void {
    this.phys.teleport(x, y, z)
    this.parkour.reset()
    this.yaw = yaw
    this.jumpBuffer = 0
    this.canCoyoteJump = true
    this.jumpRising = false
    this.landingFrictionTimer = 0
    this.footDistance = 0
    this.crouching = false
    this.autoVaultCooldown = 0
    this.fell = false
  }

  /**
   * One fixed step. `input` is sampled (not consumed) — Game clears the
   * edge-triggered set after all substeps for the frame have run.
   */
  update(dt: number, input: Input, yaw: number): void {
    this.yaw = yaw
    const it = this.readIntent(input, yaw)
    const p = this.phys
    const pk = this.parkour

    pk.tick(dt)
    if (this.autoVaultCooldown > 0) this.autoVaultCooldown -= dt
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt
    if (this.landingFrictionTimer > 0) this.landingFrictionTimer -= dt
    if (it.jumpPressed) this.jumpBuffer = MOVE.jumpBuffer

    // --- 2. scripted moves own the body entirely ------------------------
    if (pk.isScripted) {
      pk.updateScripted(dt)
      this.flushParkourEvents()
      return
    }

    if (!p.grounded) p.airTime += dt
    else this.canCoyoteJump = true

    // --- 3. interaction: vault / mantle ---------------------------------
    if (it.interactPressed && this.autoVaultCooldown <= 0) {
      if (pk.tryVault(it) || pk.tryMantle(it)) {
        this.autoVaultCooldown = 0.25
        this.flushParkourEvents()
        return
      }
    }
    // Automatic ledge recovery when falling into a reachable edge, and
    // automatic vaults when sprinting straight into something low — both
    // keep a run flowing without demanding a perfectly timed key press.
    if (this.autoVaultCooldown <= 0 && it.forward > 0.2 && p.bumpedWall) {
      if (!p.grounded && p.vy < 1.5 && pk.tryMantle(it)) {
        this.autoVaultCooldown = 0.25
        this.flushParkourEvents()
        return
      }
      if (p.grounded && it.sprint && p.speedBeforeCollision > 5 && pk.tryVault(it)) {
        this.autoVaultCooldown = 0.25
        this.flushParkourEvents()
        return
      }
    }

    // --- 4. jump / wall jump --------------------------------------------
    if (this.jumpBuffer > 0) {
      if (pk.wall) {
        pk.wallJump(it)
        this.jumpBuffer = 0
        this.jumpRising = true
      } else if (p.grounded || (p.airTime <= MOVE.coyoteTime && this.canCoyoteJump)) {
        // (wall jumps are handled above; this is the ground / coyote jump)
        if (pk.sliding) { pk.endSlide(); this.sink.onSlideEnd() }
        p.vy = MOVE.jumpSpeed
        p.grounded = false
        this.canCoyoteJump = false
        this.jumpBuffer = 0
        // Only arm the variable-height cut if the key is still down right now.
        // A *buffered* jump (pressed and released before landing) must give a
        // full jump, not a 44% hop.
        this.jumpRising = it.jumpHeld
        this.sink.onJump()
      }
    }
    // Variable jump height: releasing early cuts the rise short.
    if (this.jumpRising) {
      if (p.vy <= 0) this.jumpRising = false
      else if (!it.jumpHeld) { p.vy *= MOVE.jumpCutMultiplier; this.jumpRising = false }
    }

    // --- 5. state-specific movement -------------------------------------
    if (pk.wall) {
      pk.updateWallRun(dt, it)
    }

    if (pk.sliding) {
      pk.updateSlide(dt, it)
      if (!pk.sliding) this.sink.onSlideEnd()
    } else if (it.crouchPressed && p.grounded && p.speed >= MOVE.slideEntryMinSpeed) {
      pk.tryStartSlide(it)
    }

    // One place decides the body height. Staying low is never blocked;
    // standing back up only happens when there is actual headroom, so ending
    // a slide under a duct leaves the player crawling rather than stuck.
    const wantLow = pk.sliding || (it.crouchHeld && p.grounded)
    if (wantLow) {
      this.crouching = true
      p.setHeight(MOVE.slideHeight)
    } else if (this.crouching) {
      if (p.hasHeadroom(MOVE.standHeight)) {
        this.crouching = false
        p.setHeight(MOVE.standHeight)
      } else {
        p.setHeight(MOVE.slideHeight)
      }
    }

    if (!pk.wall && !pk.sliding) {
      if (p.grounded) {
        const steering = it.wishX !== 0 || it.wishZ !== 0
        // Heavy friction only when the player lets go, so stops are crisp but
        // the top speed is governed by wishSpeed rather than by drag.
        let friction = steering ? MOVE.movingFriction : MOVE.groundFriction
        if (this.landingFrictionTimer > 0) friction += MOVE.landingFriction
        p.applyFriction(friction, dt)
        const wishSpeed = this.crouching
          ? MOVE.crouchSpeed
          : (it.sprint ? MOVE.sprintSpeed : MOVE.walkSpeed)
        if (steering) p.accelerate(it.wishX, it.wishZ, wishSpeed, MOVE.groundAccel, dt)
      } else {
        const cap = it.sprint ? MOVE.airControlCap : MOVE.walkSpeed
        if (it.wishX !== 0 || it.wishZ !== 0) {
          p.accelerate(it.wishX, it.wishZ, cap, MOVE.airAccel, dt)
        }
        // A whisper of drag keeps extreme chained speeds in check without
        // noticeably eating normal momentum.
        if (p.speed > MOVE.sprintSpeed * 1.35) p.applyFriction(MOVE.airDrag, dt, 0)
        p.vy -= MOVE.gravity * dt
      }
    } else if (pk.sliding) {
      if (!p.grounded) p.vy -= MOVE.gravity * dt
    }

    if (p.vy < -MOVE.maxFallSpeed) p.vy = -MOVE.maxFallSpeed

    // --- wall-run attach (after movement so speed is up to date) --------
    if (!pk.wall && !p.grounded && !pk.sliding) {
      // A press buffered before the wall existed would otherwise be replayed
      // as a wall jump on the very first attached step, ejecting the player
      // after 1/120 s and burning the wall for the rest of the airtime.
      if (pk.tryStartWallRun(it)) this.jumpBuffer = 0
    }
    if (pk.wall && p.grounded) pk.detachWall()

    // --- 6. integrate ----------------------------------------------------
    const allowStep = p.grounded
    p.integrate(dt, allowStep)

    if (p.justLanded) {
      const impact = p.lastLandingSpeed
      if (impact > 6) this.landingFrictionTimer = 0.14
      this.sink.onLand(impact)
      this.jumpRising = false
      if (pk.wall) pk.detachWall()
    }
    if (p.bumpedHead && pk.wall) pk.detachWall()

    // --- 7. footsteps ----------------------------------------------------
    if (p.grounded && !pk.sliding) {
      this.footDistance += p.speed * dt
      const stride = p.speed > MOVE.walkSpeed + 0.5 ? 2.35 : 1.75
      if (this.footDistance > stride) {
        this.footDistance = 0
        if (p.speed > 0.8) this.sink.onFootstep(p.speed)
      }
    } else if (!pk.sliding) {
      this.footDistance = Math.min(this.footDistance, 1.2)
    }

    // --- 8. state label ---------------------------------------------------
    if (pk.wall) pk.state = 'wallrun'
    else if (pk.sliding) pk.state = 'slide'
    else if (!p.grounded) pk.state = 'air'
    else if (p.speed > MOVE.walkSpeed + 0.6) pk.state = 'sprint'
    else if (p.speed > 0.4) pk.state = 'run'
    else pk.state = 'idle'

    if (p.y < this.killY) this.fell = true

    this.flushParkourEvents()
  }

  private flushParkourEvents(): void {
    const ev = this.parkour.events
    for (const e of ev) {
      if (e === 'slide') this.sink.onSlideStart()
      else if (e === 'wallrun') this.sink.onWallRun()
      else if (e === 'walljump') this.sink.onWallJump()
      else if (e === 'vault' || e === 'mantle') this.sink.onVault()
    }
    ev.length = 0
  }

  private readIntent(input: Input, yaw: number): MoveIntent {
    const it = this.intent
    const f = (input.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (input.isDown('KeyS', 'ArrowDown') ? 1 : 0)
    const s = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0)
    it.forward = f
    it.strafe = s

    // Camera-relative basis: forward is -Z at yaw 0.
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw)
    const rx = Math.cos(yaw), rz = -Math.sin(yaw)
    let wx = fx * f + rx * s
    let wz = fz * f + rz * s
    const len = Math.hypot(wx, wz)
    if (len > 1e-5) { wx /= len; wz /= len } else { wx = 0; wz = 0 }
    it.wishX = wx
    it.wishZ = wz

    it.sprint = input.isDown('ShiftLeft', 'ShiftRight')
    it.crouchHeld = input.isDown('ControlLeft', 'ControlRight', 'KeyC')
    it.crouchPressed = input.wasPressed('ControlLeft', 'ControlRight', 'KeyC')
    it.jumpPressed = input.wasPressed('Space')
    it.jumpHeld = input.isDown('Space')
    it.interactPressed = input.wasPressed('KeyE')
    it.yaw = yaw
    return it
  }

  /** Eye height above the feet, accounting for slide/crouch. */
  get eyeHeight(): number { return this.phys.height - MOVE.eyeOffset }

  get wallSide(): number { return this.parkour.wall ? this.parkour.wall.side : 0 }
}
