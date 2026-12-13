/**
 * FirstPersonCamera
 * -----------------
 * Owns yaw/pitch and every piece of camera *feel*: head bob, strafe roll,
 * wall-run tilt, landing dip, speed FOV, slide height and the small vault
 * lurch.
 *
 * Every effect is scaled by `motionScale`, so the "reduce camera motion"
 * accessibility option turns them all down with one value.
 */

import * as THREE from 'three'
import { MOVE } from './PlayerPhysics'

const PITCH_LIMIT = Math.PI / 2 - 0.02
const BASE_FOV = 75
const MAX_FOV_BOOST = 14

export class FirstPersonCamera {
  yaw = 0
  pitch = 0
  sensitivity = 1
  invertY = false
  /** 0 = all camera motion off, 1 = full. */
  motionScale = 1

  private bobPhase = 0
  private bobAmount = 0
  private roll = 0
  private wallTilt = 0
  private dip = 0
  private dipVel = 0
  private fov = BASE_FOV
  private heightSmooth = MOVE.standHeight - MOVE.eyeOffset
  private vaultPitch = 0
  private shake = 0

  constructor(readonly camera: THREE.PerspectiveCamera) {
    camera.fov = BASE_FOV
    camera.rotation.order = 'YXZ'
  }

  reset(yaw = 0): void {
    this.yaw = yaw
    this.pitch = 0
    this.bobPhase = 0
    this.bobAmount = 0
    this.roll = 0
    this.wallTilt = 0
    this.dip = 0
    this.dipVel = 0
    this.fov = BASE_FOV
    this.vaultPitch = 0
    this.shake = 0
    this.heightSmooth = MOVE.standHeight - MOVE.eyeOffset
  }

  /** Apply a raw mouse delta (already in device pixels). */
  look(dx: number, dy: number): void {
    const s = 0.0022 * this.sensitivity
    this.yaw -= dx * s
    this.pitch -= (this.invertY ? -dy : dy) * s
    if (this.pitch > PITCH_LIMIT) this.pitch = PITCH_LIMIT
    if (this.pitch < -PITCH_LIMIT) this.pitch = -PITCH_LIMIT
    // Keep yaw in a sane range to avoid float drift over long sessions.
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2
  }

  /** Called when the player lands; `speed` is the downward impact speed. */
  impact(speed: number): void {
    const k = THREE.MathUtils.clamp((speed - 5) / 18, 0, 1)
    this.dipVel -= (0.06 + k * 0.30)
    this.shake = Math.max(this.shake, k * 0.5)
  }

  /** A light rise as the player leaves the ground. */
  takeoff(): void {
    this.dipVel += 0.075
  }

  /** Small forward lurch used by vault / mantle. */
  lurch(amount: number): void {
    this.vaultPitch -= amount
    this.dipVel -= amount * 0.5
  }

  update(
    dt: number,
    opts: {
      x: number; y: number; z: number
      eyeHeight: number
      speed: number
      grounded: boolean
      moving: boolean
      strafe: number
      wallSide: number // -1 left, +1 right, 0 none
      sprinting: boolean
    },
  ): void {
    const m = this.motionScale

    // --- head bob -------------------------------------------------------
    const targetBob = opts.grounded && opts.moving
      ? THREE.MathUtils.clamp(opts.speed / MOVE.sprintSpeed, 0, 1.15)
      : 0
    this.bobAmount += (targetBob - this.bobAmount) * Math.min(1, dt * 9)
    this.bobPhase += dt * (6.6 + opts.speed * 0.62)
    const bobY = Math.sin(this.bobPhase * 2) * 0.030 * this.bobAmount * m
    // Lateral sway is relative to where you are looking, not to world X.
    const sway = Math.sin(this.bobPhase) * 0.022 * this.bobAmount * m
    const bobX = sway * Math.cos(this.yaw)
    const bobZ = sway * -Math.sin(this.yaw)

    // --- strafe roll ----------------------------------------------------
    const targetRoll = -opts.strafe * 0.028 * m
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 7)

    // --- wall-run tilt --------------------------------------------------
    const targetTilt = opts.wallSide * 0.20 * m
    this.wallTilt += (targetTilt - this.wallTilt) * Math.min(1, dt * 9)

    // --- landing dip (critically damped spring) -------------------------
    const stiffness = 170, damping = 19
    this.dipVel += (-this.dip * stiffness - this.dipVel * damping) * dt
    this.dip += this.dipVel * dt
    this.dip = THREE.MathUtils.clamp(this.dip, -0.42, 0.14)

    this.vaultPitch += (0 - this.vaultPitch) * Math.min(1, dt * 8)
    this.shake *= Math.max(0, 1 - dt * 6)

    // --- eye height smoothing (slide / stand) ---------------------------
    const targetEye = opts.eyeHeight
    this.heightSmooth += (targetEye - this.heightSmooth) * Math.min(1, dt * 16)

    // --- speed FOV ------------------------------------------------------
    const over = Math.max(0, opts.speed - MOVE.walkSpeed) / (MOVE.slideBoost - MOVE.walkSpeed)
    const targetFov = BASE_FOV + THREE.MathUtils.clamp(over, 0, 1.25) * MAX_FOV_BOOST * (0.35 + 0.65 * m)
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 5)
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }

    // --- commit ---------------------------------------------------------
    const shakeX = this.shake * (Math.sin(this.bobPhase * 23) * 0.012) * m
    const shakeY = this.shake * (Math.sin(this.bobPhase * 19.3) * 0.012) * m

    this.camera.position.set(
      opts.x + bobX + shakeX,
      opts.y + this.heightSmooth + bobY + this.dip + shakeY,
      opts.z + bobZ,
    )
    this.camera.rotation.set(
      this.pitch + this.vaultPitch,
      this.yaw,
      this.roll + this.wallTilt,
      'YXZ',
    )
    void opts.sprinting
  }
}
