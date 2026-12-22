import * as THREE from 'three'
import { PlayerState } from './PlayerPhysics'

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera
  yaw = 0
  pitch = 0

  private baseFov = 75
  private currentFov = 75
  private targetFov = 75

  private roll = 0
  private targetRoll = 0

  private headBob = 0
  private headBobSpeed = 0

  private cameraHeight = 0.8
  private targetCameraHeight = 0.8

  private landingImpact = 0
  private wasGrounded = true
  private lastVelocityY = 0

  reduceMotion = false
  sensitivity = 1

  constructor() {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.1, 2000)

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight
      this.camera.updateProjectionMatrix()
    })
  }

  handleMouseMove(dx: number, dy: number) {
    const sens = 0.002 * this.sensitivity

    this.yaw -= dx * sens
    this.pitch -= dy * sens
    this.pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, this.pitch))
  }

  update(dt: number, playerState: PlayerState) {
    const speed = new THREE.Vector2(playerState.velocity.x, playerState.velocity.z).length()

    this.targetFov = this.baseFov + speed * 0.8
    this.targetFov = Math.min(this.targetFov, 95)

    this.currentFov += (this.targetFov - this.currentFov) * Math.min(1, dt * 8)
    this.camera.fov = this.currentFov
    this.camera.updateProjectionMatrix()

    if (playerState.wallRunning) {
      this.targetRoll = playerState.wallRunSide === 'left' ? 0.15 : -0.15
    } else {
      this.targetRoll = 0
    }

    this.roll += (this.targetRoll - this.roll) * Math.min(1, dt * 6)

    if (playerState.sliding || playerState.crouching) {
      this.targetCameraHeight = 0.3
    } else {
      this.targetCameraHeight = 0.8
    }

    this.cameraHeight += (this.targetCameraHeight - this.cameraHeight) * Math.min(1, dt * 10)

    if (!this.reduceMotion && playerState.grounded && speed > 1 && !playerState.sliding) {
      const bobFrequency = speed * 0.8
      this.headBobSpeed += dt * bobFrequency
      this.headBob = Math.sin(this.headBobSpeed) * 0.03 * Math.min(speed / 10, 1)
    } else {
      this.headBob *= 0.9
      if (!playerState.grounded) this.headBobSpeed = 0
    }

    if (!this.wasGrounded && playerState.grounded) {
      const impactSpeed = -this.lastVelocityY
      if (impactSpeed > 5 && !this.reduceMotion) {
        this.landingImpact = Math.min(impactSpeed * 0.02, 0.15)
      }
    }

    this.landingImpact *= 0.85

    this.wasGrounded = playerState.grounded
    this.lastVelocityY = playerState.velocity.y

    const heightOffset = this.cameraHeight + this.headBob - this.landingImpact

    this.camera.position.copy(playerState.position)
    this.camera.position.y += heightOffset

    const euler = new THREE.Euler(this.pitch, this.yaw, this.roll, 'YXZ')
    this.camera.quaternion.setFromEuler(euler)
  }

  getForward(): THREE.Vector3 {
    const forward = new THREE.Vector3(0, 0, -1)
    forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw)
    return forward
  }

  reset() {
    this.currentFov = this.baseFov
    this.targetFov = this.baseFov
    this.roll = 0
    this.targetRoll = 0
    this.headBob = 0
    this.headBobSpeed = 0
    this.cameraHeight = 0.8
    this.targetCameraHeight = 0.8
    this.landingImpact = 0
  }
}
