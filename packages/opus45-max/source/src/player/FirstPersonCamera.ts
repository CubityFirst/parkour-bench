import * as THREE from 'three'
import { PlayerState } from './PlayerPhysics'

export interface CameraConfig {
  baseFov: number
  maxFov: number
  bobAmount: number
  bobSpeed: number
  tiltAmount: number
  landingImpact: number
}

export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  baseFov: 75,
  maxFov: 95,
  bobAmount: 0.03,
  bobSpeed: 12,
  tiltAmount: 3,
  landingImpact: 0.15
}

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera
  private config: CameraConfig
  private yaw = 0
  private pitch = 0
  private sensitivity = 0.002
  private motionEnabled = true

  private bobPhase = 0
  private currentTilt = 0
  private currentFov: number
  private landingOffset = 0
  private smoothHeight = 0

  constructor(camera: THREE.PerspectiveCamera, config: CameraConfig = DEFAULT_CAMERA_CONFIG) {
    this.camera = camera
    this.config = config
    this.currentFov = config.baseFov
    this.camera.fov = config.baseFov
    this.camera.updateProjectionMatrix()
  }

  setSensitivity(value: number): void {
    this.sensitivity = 0.002 * value
  }

  setMotionEnabled(enabled: boolean): void {
    this.motionEnabled = enabled
  }

  handleMouseMove(dx: number, dy: number): void {
    this.yaw -= dx * this.sensitivity
    this.pitch -= dy * this.sensitivity
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.1, Math.PI / 2 - 0.1)
  }

  getYaw(): number {
    return this.yaw
  }

  getPitch(): number {
    return this.pitch
  }

  getForward(): THREE.Vector3 {
    return new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    ).normalize()
  }

  update(state: PlayerState, dt: number): void {
    const targetHeight = state.position.y + state.height / 2 - 0.1
    this.smoothHeight = THREE.MathUtils.lerp(this.smoothHeight, targetHeight, dt * 15)

    this.camera.position.set(
      state.position.x,
      this.smoothHeight,
      state.position.z
    )

    if (this.motionEnabled) {
      this.updateEffects(state, dt)
    }

    const euler = new THREE.Euler(this.pitch, this.yaw, this.currentTilt * (Math.PI / 180), 'YXZ')
    this.camera.quaternion.setFromEuler(euler)

    this.camera.position.y += this.landingOffset

    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.currentFov, dt * 8)
    this.camera.updateProjectionMatrix()
  }

  private updateEffects(state: PlayerState, dt: number): void {
    const horizontalSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2)

    if (state.grounded && horizontalSpeed > 0.5) {
      const bobFreq = state.sprinting ? this.config.bobSpeed * 1.3 : this.config.bobSpeed
      this.bobPhase += dt * bobFreq * (horizontalSpeed / 5)
      const bobY = Math.sin(this.bobPhase) * this.config.bobAmount * (horizontalSpeed / 9)
      this.camera.position.y += bobY
    }

    const speedRatio = horizontalSpeed / 9
    this.currentFov = THREE.MathUtils.lerp(
      this.config.baseFov,
      this.config.maxFov,
      Math.min(1, speedRatio * speedRatio)
    )

    let targetTilt = 0

    if (state.wallRunning) {
      targetTilt = state.wallRunSide === 'left' ? -this.config.tiltAmount * 2 : this.config.tiltAmount * 2
    } else {
      const strafeSpeed = state.velocity.x * Math.cos(this.yaw) - state.velocity.z * Math.sin(this.yaw)
      targetTilt = -strafeSpeed * 0.3 * this.config.tiltAmount
    }

    this.currentTilt = THREE.MathUtils.lerp(this.currentTilt, targetTilt, dt * 8)

    if (state.sliding) {
      this.camera.position.y -= 0.2
    }

    this.landingOffset = THREE.MathUtils.lerp(this.landingOffset, 0, dt * 10)
  }

  triggerLandingImpact(impactVelocity: number): void {
    if (!this.motionEnabled) return
    const impact = Math.min(this.config.landingImpact, Math.abs(impactVelocity) * 0.02)
    this.landingOffset = -impact
  }

  reset(position: THREE.Vector3): void {
    this.smoothHeight = position.y
    this.landingOffset = 0
    this.currentTilt = 0
    this.bobPhase = 0
    this.currentFov = this.config.baseFov
  }
}
