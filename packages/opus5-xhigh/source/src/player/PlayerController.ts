import * as THREE from 'three'
import { PHYS } from './Tuning'
import { MoveMode, PlayerPhysics, PlayerState, type WishMove } from './PlayerPhysics'
import { ParkourSystem, type ParkourCommand } from './ParkourSystem'
import { FirstPersonCamera } from './FirstPersonCamera'
import { PlayerBody } from './PlayerBody'
import type { Input } from '../game/Input'
import type { Settings } from '../game/Settings'
import type { CollisionWorld } from '../world/CollisionWorld'

/**
 * Glue between input, the parkour state machine, the physics integrator and
 * the camera. Input edges are latched once per rendered frame and converted to
 * buffers so a tap is never lost between fixed simulation steps.
 */
export class PlayerController {
  readonly state = new PlayerState()
  readonly physics = new PlayerPhysics()
  readonly parkour = new ParkourSystem()
  readonly camera: FirstPersonCamera
  readonly body: PlayerBody

  private jumpBuffer = 0
  private slideLatch = false
  private vaultLatch = false
  private footAccum = 0
  private lateralInput = 0

  private readonly cmd: ParkourCommand = {
    jumpBuffered: false,
    jumpHeld: false,
    slideHeld: false,
    slidePressed: false,
    vaultPressed: false,
    forwardHeld: false,
    anyMoveInput: false,
    forward: new THREE.Vector3(0, 0, -1),
    right: new THREE.Vector3(1, 0, 0),
    jumpConsumed: false,
  }

  private readonly wish: WishMove = { dirX: 0, dirZ: 0, magnitude: 0, speed: 0, sprint: false }

  constructor(
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    private readonly input: Input,
    private readonly settings: Settings,
  ) {
    this.camera = new FirstPersonCamera(camera, settings)
    this.body = new PlayerBody(camera, scene)
  }

  respawn(x: number, y: number, z: number, yaw: number): void {
    this.state.resetAt(x, y, z)
    this.camera.reset(yaw)
    this.jumpBuffer = 0
    this.slideLatch = false
    this.vaultLatch = false
    this.footAccum = 0
    this.lateralInput = 0
  }

  /** Once per rendered frame, before any fixed steps. */
  beginFrame(): void {
    if (this.input.locked && (this.input.mouseDX !== 0 || this.input.mouseDY !== 0)) {
      this.camera.look(this.input.mouseDX, this.input.mouseDY, this.settings.sensitivity)
    }
    if (this.input.jumpPressed) this.jumpBuffer = PHYS.jumpBuffer
    if (this.input.slidePressed) this.slideLatch = true
    if (this.input.vaultPressed) this.vaultLatch = true
  }

  /** One fixed simulation step. */
  fixedStep(world: CollisionWorld, dt: number): void {
    const state = this.state
    const cmd = this.cmd

    state.prevPos.copy(state.pos)

    cmd.forward.copy(this.camera.forward)
    cmd.right.copy(this.camera.right)
    cmd.jumpBuffered = this.jumpBuffer > 0
    cmd.jumpHeld = this.input.jumpHeld
    cmd.slideHeld = this.input.slideHeld
    cmd.slidePressed = this.slideLatch
    cmd.vaultPressed = this.vaultLatch
    cmd.forwardHeld = this.input.forward
    this.buildWish()
    cmd.anyMoveInput = this.wish.magnitude > 0

    this.parkour.preMove(state, world, cmd, dt)
    if (cmd.jumpConsumed) this.jumpBuffer = 0
    this.slideLatch = false
    this.vaultLatch = false

    this.physics.step(state, world, this.wish, dt)
    this.parkour.postMove(state, world, cmd)

    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt)

    // Footsteps are paced by distance so they stay in step at any speed.
    if (state.grounded && state.mode === MoveMode.Normal) {
      this.footAccum += state.horizontalSpeed * dt
      if (this.footAccum >= 2.0) {
        this.footAccum = 0
        state.events.footstep = true
      }
    } else if (state.mode === MoveMode.Slide) {
      this.footAccum = 1.6 // land running out of a slide
    }
  }

  /** Once per rendered frame, after the fixed steps. */
  endFrame(dt: number, alpha: number): void {
    const progress = this.parkour.scriptProgress(this.state)
    this.camera.update(this.state, dt, alpha, this.lateralInput, this.settings, progress)
    this.body.update(this.state, this.camera, dt, progress)
  }

  private buildWish(): void {
    const f = this.camera.forward
    const r = this.camera.right
    const input = this.input
    let x = 0
    let z = 0
    let lateral = 0
    if (input.forward) {
      x += f.x
      z += f.z
    }
    if (input.back) {
      x -= f.x
      z -= f.z
    }
    if (input.right) {
      x += r.x
      z += r.z
      lateral += 1
    }
    if (input.left) {
      x -= r.x
      z -= r.z
      lateral -= 1
    }
    this.lateralInput += (lateral - this.lateralInput) * 0.25

    const len = Math.hypot(x, z)
    const wish = this.wish
    if (len < 1e-5) {
      wish.dirX = 0
      wish.dirZ = 0
      wish.magnitude = 0
      wish.speed = 0
      wish.sprint = false
      return
    }
    wish.dirX = x / len
    wish.dirZ = z / len
    wish.magnitude = 1

    let speed = input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed
    if (input.back && !input.forward) speed *= PHYS.backScale
    else if (!input.forward && (input.left || input.right)) speed *= PHYS.strafeScale
    wish.speed = speed
    wish.sprint = input.sprint
  }

  dispose(): void {
    this.body.dispose()
  }
}
