import * as THREE from 'three'

export interface CameraState {
  /** Feet position of the player. */
  position: THREE.Vector3
  /** Target eye height above the feet. */
  eyeHeight: number
  /** Horizontal speed, m/s. */
  speed: number
  grounded: boolean
  /** Strafe input, -1..1, drives the lean. */
  strafe: number
  /** -1 wall on left, +1 wall on right, 0 none. */
  wallSide: number
  /** 0..1 progress through a vault animation. */
  vault: number
  sliding: boolean
}

const BASE_FOV = 78
const MAX_FOV_BOOST = 14
const PITCH_LIMIT = Math.PI / 2 - 0.02

/**
 * Owns look angles and all procedural camera feel: head bob, speed FOV,
 * strafe roll, wall-run tilt, landing dip and the vault lurch.
 *
 * Every effect is scaled by `motionScale`, so the "reduce camera motion"
 * option is a single multiplier rather than a pile of conditionals.
 */
export class FirstPersonCamera {
  yaw = 0
  pitch = 0
  sensitivity = 1
  motionScale = 1

  private bobPhase = 0
  private bobAmount = 0
  private roll = 0
  private smoothedEye = 1.55
  private landDip = 0
  private landDipVel = 0
  private fov = BASE_FOV
  private vaultPitch = 0

  readonly forward = new THREE.Vector3()
  readonly right = new THREE.Vector3()

  constructor(public camera: THREE.PerspectiveCamera) {
    camera.fov = BASE_FOV
    camera.updateProjectionMatrix()
  }

  look(dx: number, dy: number): void {
    const s = 0.0022 * this.sensitivity
    this.yaw -= dx * s
    this.pitch -= dy * s
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch))
    // Keep yaw bounded so long sessions don't lose float precision.
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2
  }

  /** Impulse on landing; `speed` is the downward impact speed. */
  impact(speed: number): void {
    this.landDipVel -= Math.min(0.42, speed * 0.035) * this.motionScale
  }

  reset(eyeHeight: number): void {
    this.smoothedEye = eyeHeight
    this.landDip = 0
    this.landDipVel = 0
    this.roll = 0
    this.bobPhase = 0
    this.bobAmount = 0
    this.vaultPitch = 0
    this.pitch = 0
  }

  /** Recompute the yaw-aligned basis vectors (used by the controller too). */
  updateBasis(): void {
    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw))
  }

  update(dt: number, s: CameraState): void {
    const m = this.motionScale

    // --- Eye height (smooth crouch/stand transition) ---
    const eyeLerp = 1 - Math.exp(-14 * dt)
    this.smoothedEye += (s.eyeHeight - this.smoothedEye) * eyeLerp

    // --- Head bob ---
    const moving = s.grounded && s.speed > 0.8 && !s.sliding
    const targetBob = moving ? Math.min(1, s.speed / 10) : 0
    this.bobAmount += (targetBob - this.bobAmount) * (1 - Math.exp(-9 * dt))
    if (moving) this.bobPhase += dt * (5.2 + s.speed * 0.52)
    const bobY = Math.sin(this.bobPhase * 2) * 0.032 * this.bobAmount * m
    const bobX = Math.sin(this.bobPhase) * 0.026 * this.bobAmount * m

    // --- Landing dip (critically damped spring) ---
    const stiffness = 160
    const damping = 20
    this.landDipVel += (-stiffness * this.landDip - damping * this.landDipVel) * dt
    this.landDip += this.landDipVel * dt
    this.landDip = Math.max(-0.5, Math.min(0.2, this.landDip))

    // --- Roll: strafe lean + wall-run tilt + slide tilt ---
    let targetRoll = -s.strafe * 0.028
    if (s.wallSide !== 0) targetRoll += s.wallSide * 0.19
    if (s.sliding) targetRoll += 0.035
    targetRoll *= m
    this.roll += (targetRoll - this.roll) * (1 - Math.exp(-9 * dt))

    // --- Vault lurch: dip down then rise, plus a forward pitch nod ---
    let vaultY = 0
    if (s.vault > 0) {
      const t = s.vault
      vaultY = -Math.sin(t * Math.PI) * 0.16 * m
      this.vaultPitch = -Math.sin(t * Math.PI) * 0.1 * m
    } else {
      this.vaultPitch += (0 - this.vaultPitch) * (1 - Math.exp(-10 * dt))
    }

    // --- Speed FOV ---
    const over = Math.max(0, s.speed - 6.5)
    const targetFov = BASE_FOV + Math.min(MAX_FOV_BOOST, over * 2.1) * (0.4 + 0.6 * m)
    this.fov += (targetFov - this.fov) * (1 - Math.exp(-5 * dt))
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }

    // --- Compose ---
    this.updateBasis()
    this.camera.position.set(
      s.position.x + this.right.x * bobX,
      s.position.y + this.smoothedEye + bobY + this.landDip + vaultY,
      s.position.z + this.right.z * bobX,
    )
    this.camera.rotation.set(0, 0, 0)
    this.camera.rotation.order = 'YXZ'
    this.camera.rotation.y = this.yaw
    this.camera.rotation.x = this.pitch + this.vaultPitch
    this.camera.rotation.z = this.roll
  }

  get currentFovBoost(): number {
    return (this.fov - BASE_FOV) / MAX_FOV_BOOST
  }
}
