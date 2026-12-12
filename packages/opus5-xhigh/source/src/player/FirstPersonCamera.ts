import * as THREE from 'three'
import { PHYS } from './Tuning'
import { MoveMode, PlayerState } from './PlayerPhysics'
import type { Settings } from '../game/Settings'

const DEG = Math.PI / 180
const PITCH_LIMIT = 89 * DEG

/**
 * First-person camera: mouse look plus all of the procedural motion that makes
 * movement legible — head bob, strafe roll, wall-run tilt, landing impact,
 * slide height and speed-driven FOV. Every effect is scaled by the user's
 * camera-motion setting so it can be dialled down to nothing.
 */
export class FirstPersonCamera {
  yaw = 0
  pitch = 0

  /** Horizontal look basis, recomputed each frame for the movement code. */
  readonly forward = new THREE.Vector3(0, 0, -1)
  readonly right = new THREE.Vector3(1, 0, 0)

  /** 0..1 — how much speed vignette the HUD should show. */
  speedIntensity = 0

  private eyeHeight = PHYS.eyeStand
  private bobPhase = 0
  private bobAmount = 0
  private roll = 0
  private dip = 0
  private dipVel = 0
  private fov: number
  private lean = 0
  private euler = new THREE.Euler(0, 0, 0, 'YXZ')
  private offset = new THREE.Vector3()
  private renderPos = new THREE.Vector3()

  constructor(
    readonly camera: THREE.PerspectiveCamera,
    settings: Settings,
  ) {
    this.fov = settings.fov
    this.camera.fov = this.fov
    this.camera.updateProjectionMatrix()
  }

  reset(yaw: number): void {
    this.yaw = yaw
    this.pitch = 0
    this.roll = 0
    this.dip = 0
    this.dipVel = 0
    this.bobPhase = 0
    this.bobAmount = 0
    this.lean = 0
    this.eyeHeight = PHYS.eyeStand
    this.updateBasis()
  }

  /** Raw pointer-lock deltas in pixels. */
  look(dx: number, dy: number, sensitivity: number): void {
    const k = 0.0022 * sensitivity
    this.yaw -= dx * k
    this.pitch -= dy * k
    if (this.pitch > PITCH_LIMIT) this.pitch = PITCH_LIMIT
    if (this.pitch < -PITCH_LIMIT) this.pitch = -PITCH_LIMIT
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2
    this.updateBasis()
  }

  updateBasis(): void {
    const s = Math.sin(this.yaw)
    const c = Math.cos(this.yaw)
    this.forward.set(-s, 0, -c)
    this.right.set(c, 0, -s)
  }

  /** Called when the player lands, with the impact speed in m/s. */
  impact(speed: number, motion: number): void {
    const strength = Math.min(1, Math.max(0, (speed - 4) / 16))
    this.dipVel -= strength * 3.4 * (0.35 + 0.65 * motion)
  }

  /**
   * @param alpha interpolation factor between the previous and current physics
   *              positions, so the view is smooth at any refresh rate.
   */
  update(
    state: PlayerState,
    dt: number,
    alpha: number,
    lateralInput: number,
    settings: Settings,
    scriptProgress: number,
  ): void {
    const motion = settings.motion
    const speed = state.horizontalSpeed

    // --- eye height (standing <-> sliding) ------------------------------
    const targetEye = state.eyeTargetHeight
    this.eyeHeight += (targetEye - this.eyeHeight) * (1 - Math.exp(-17 * dt))

    // --- head bob -------------------------------------------------------
    let bobY = 0
    let bobX = 0
    let bobRoll = 0
    const walking = state.grounded && state.mode === MoveMode.Normal && speed > 0.7
    const targetBob = walking ? Math.min(1.1, speed / PHYS.sprintSpeed) : 0
    this.bobAmount += (targetBob - this.bobAmount) * (1 - Math.exp(-9 * dt))
    if (walking) this.bobPhase += dt * (4.4 + speed * 0.72)
    if (this.bobAmount > 0.001) {
      const a = this.bobAmount * motion
      bobY = Math.sin(this.bobPhase * 2) * 0.032 * a
      bobX = Math.sin(this.bobPhase) * 0.026 * a
      bobRoll = Math.sin(this.bobPhase) * 0.55 * DEG * a
    }

    // --- landing dip (critically damped spring) --------------------------
    this.dipVel += -58 * this.dip * dt - 11 * this.dipVel * dt
    this.dip += this.dipVel * dt
    if (this.dip < -0.42) {
      this.dip = -0.42
      this.dipVel = 0
    }

    // --- roll: strafe lean + wall tilt + slide ---------------------------
    let targetRoll = -lateralInput * 1.9 * DEG
    if (state.mode === MoveMode.WallRun) targetRoll += state.wallSide * 13.5 * DEG
    else if (state.mode === MoveMode.Slide) targetRoll += 2.2 * DEG
    targetRoll = targetRoll * motion + bobRoll
    this.roll += (targetRoll - this.roll) * (1 - Math.exp(-11 * dt))

    // --- scripted-move camera (vault / mantle) ---------------------------
    let scriptPitch = 0
    let scriptRoll = 0
    let scriptDip = 0
    if (state.mode === MoveMode.Vault) {
      const s = Math.sin(Math.PI * scriptProgress)
      scriptPitch = -s * 9 * DEG * motion
      scriptRoll = s * 5 * DEG * motion
      scriptDip = -s * 0.1 * motion
    } else if (state.mode === MoveMode.Mantle) {
      const s = Math.sin(Math.PI * scriptProgress)
      scriptPitch = s * 5 * DEG * motion
      scriptDip = -s * 0.07 * motion
    }

    // --- forward lean at speed -------------------------------------------
    const targetLean = Math.min(1, Math.max(0, (speed - 7) / 6)) * 1.3 * DEG * motion
    this.lean += (targetLean - this.lean) * (1 - Math.exp(-6 * dt))

    // --- field of view ---------------------------------------------------
    let targetFov = settings.fov
    const over = Math.min(1.25, Math.max(0, (speed - PHYS.walkSpeed) / (PHYS.sprintSpeed - PHYS.walkSpeed)))
    targetFov += over * 9 * (0.3 + 0.7 * motion)
    if (state.mode === MoveMode.WallRun) targetFov += 4 * (0.3 + 0.7 * motion)
    if (state.mode === MoveMode.Slide) targetFov += 5 * (0.3 + 0.7 * motion)
    if (!state.grounded && state.vel.y < -14) targetFov += 3
    this.fov += (targetFov - this.fov) * (1 - Math.exp(-7 * dt))
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }

    // --- assemble ---------------------------------------------------------
    this.renderPos.lerpVectors(state.prevPos, state.pos, alpha)
    this.offset.copy(this.right).multiplyScalar(bobX)
    this.camera.position.set(
      this.renderPos.x + this.offset.x,
      this.renderPos.y + this.eyeHeight + bobY + this.dip + scriptDip,
      this.renderPos.z + this.offset.z,
    )

    this.euler.set(this.pitch + scriptPitch - this.lean, this.yaw, this.roll + scriptRoll, 'YXZ')
    this.camera.quaternion.setFromEuler(this.euler)

    this.speedIntensity = Math.min(1, Math.max(0, (speed - 9.5) / 5.5))
  }

  /** World-space eye position for audio and the player body. */
  get eyePosition(): THREE.Vector3 {
    return this.camera.position
  }
}
