import * as THREE from 'three'
import { CollisionWorld } from '../world/CollisionWorld'

export interface PhysicsConfig {
  walkSpeed: number
  sprintSpeed: number
  acceleration: number
  deceleration: number
  airControl: number
  jumpForce: number
  gravity: number
  slideSpeed: number
  slideFriction: number
  wallRunGravity: number
  wallRunSpeed: number
}

export const DEFAULT_PHYSICS: PhysicsConfig = {
  walkSpeed: 5,
  sprintSpeed: 9,
  acceleration: 50,
  deceleration: 30,
  airControl: 0.3,
  jumpForce: 8,
  gravity: 22,
  slideSpeed: 10,
  slideFriction: 3,
  wallRunGravity: 4,
  wallRunSpeed: 8
}

export interface PlayerState {
  position: THREE.Vector3
  velocity: THREE.Vector3
  grounded: boolean
  sprinting: boolean
  sliding: boolean
  wallRunning: boolean
  wallRunSide: 'left' | 'right' | null
  wallRunTime: number
  vaulting: boolean
  vaultProgress: number
  vaultStart: THREE.Vector3
  vaultEnd: THREE.Vector3
  mantling: boolean
  mantleProgress: number
  mantleTarget: number
  coyoteTime: number
  jumpBuffer: number
  height: number
  standingHeight: number
  slideHeight: number
}

export function createPlayerState(): PlayerState {
  return {
    position: new THREE.Vector3(0, 2, 0),
    velocity: new THREE.Vector3(),
    grounded: false,
    sprinting: false,
    sliding: false,
    wallRunning: false,
    wallRunSide: null,
    wallRunTime: 0,
    vaulting: false,
    vaultProgress: 0,
    vaultStart: new THREE.Vector3(),
    vaultEnd: new THREE.Vector3(),
    mantling: false,
    mantleProgress: 0,
    mantleTarget: 0,
    coyoteTime: 0,
    jumpBuffer: 0,
    height: 1.8,
    standingHeight: 1.8,
    slideHeight: 0.8
  }
}

export class PlayerPhysics {
  config: PhysicsConfig
  private radius = 0.3

  constructor(config: PhysicsConfig = DEFAULT_PHYSICS) {
    this.config = config
  }

  update(
    state: PlayerState,
    input: { forward: number; right: number; jump: boolean; sprint: boolean; slide: boolean },
    yaw: number,
    dt: number,
    collision: CollisionWorld
  ): void {
    if (state.vaulting) {
      this.updateVault(state, dt)
      return
    }

    if (state.mantling) {
      this.updateMantle(state, dt)
      return
    }

    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))

    const moveDir = new THREE.Vector3()
    moveDir.addScaledVector(forward, input.forward)
    moveDir.addScaledVector(right, input.right)
    if (moveDir.length() > 0) moveDir.normalize()

    if (state.wallRunning) {
      this.updateWallRun(state, moveDir, input.jump, dt, collision)
      return
    }

    const collisionResult = collision.checkCollision(
      state.position,
      this.radius,
      state.height,
      state.velocity
    )

    const wasGrounded = state.grounded
    state.grounded = collisionResult.grounded

    if (state.grounded && collisionResult.groundY > -Infinity) {
      state.position.y = collisionResult.groundY + state.height / 2
    }

    if (state.grounded) {
      state.coyoteTime = 0.15
    } else {
      state.coyoteTime = Math.max(0, state.coyoteTime - dt)
    }

    if (input.jump) {
      state.jumpBuffer = 0.1
    } else {
      state.jumpBuffer = Math.max(0, state.jumpBuffer - dt)
    }

    if (state.sliding) {
      this.updateSlide(state, moveDir, input, dt, collision)
    } else {
      this.updateMovement(state, moveDir, input, dt)
    }

    if (!state.grounded && !state.wallRunning) {
      const wallRun = collision.checkWallRun(state.position, state.velocity, state.height, this.radius)
      if (wallRun && state.velocity.y < 2) {
        state.wallRunning = true
        state.wallRunSide = wallRun.side
        state.wallRunTime = 0
        state.velocity.y = Math.max(state.velocity.y, 1)
      }
    }

    const canJump = state.grounded || state.coyoteTime > 0
    if (state.jumpBuffer > 0 && canJump && !state.sliding) {
      state.velocity.y = this.config.jumpForce
      state.grounded = false
      state.coyoteTime = 0
      state.jumpBuffer = 0
    }

    if (!state.grounded && !state.wallRunning) {
      const ledgeY = collision.checkLedge(state.position, state.velocity, state.height, this.radius)
      if (ledgeY !== null && state.velocity.y < 0) {
        state.mantling = true
        state.mantleProgress = 0
        state.mantleTarget = ledgeY + state.height / 2 + 0.1
        state.velocity.set(0, 0, 0)
        return
      }
    }

    if (!state.grounded) {
      state.velocity.y -= this.config.gravity * dt
    } else if (state.velocity.y < 0) {
      state.velocity.y = 0
    }

    if (collisionResult.ceilingContact && state.velocity.y > 0) {
      state.velocity.y = 0
    }

    state.position.add(state.velocity.clone().multiplyScalar(dt))
    state.position = collision.resolveCollision(state.position, state.velocity, this.radius, state.height)

    if (state.sliding) {
      const targetHeight = state.slideHeight
      state.height = THREE.MathUtils.lerp(state.height, targetHeight, dt * 10)
    } else {
      const targetHeight = state.standingHeight
      state.height = THREE.MathUtils.lerp(state.height, targetHeight, dt * 10)
    }

    if (!wasGrounded && state.grounded) {
      const impactSpeed = Math.abs(state.velocity.y)
      if (impactSpeed > 10) {
        const speedLoss = Math.min(0.3, (impactSpeed - 10) * 0.05)
        const horizontalSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2)
        const newSpeed = horizontalSpeed * (1 - speedLoss)
        if (horizontalSpeed > 0) {
          state.velocity.x *= newSpeed / horizontalSpeed
          state.velocity.z *= newSpeed / horizontalSpeed
        }
      }
    }
  }

  private updateMovement(
    state: PlayerState,
    moveDir: THREE.Vector3,
    input: { sprint: boolean; slide: boolean },
    dt: number
  ): void {
    state.sprinting = input.sprint && state.grounded
    const targetSpeed = state.sprinting ? this.config.sprintSpeed : this.config.walkSpeed

    const currentHorizontal = new THREE.Vector3(state.velocity.x, 0, state.velocity.z)
    const currentSpeed = currentHorizontal.length()

    if (moveDir.length() > 0) {
      const control = state.grounded ? 1 : this.config.airControl
      const accel = this.config.acceleration * control

      const targetVel = moveDir.clone().multiplyScalar(targetSpeed)
      const diff = targetVel.clone().sub(currentHorizontal)
      const change = diff.clone().normalize().multiplyScalar(Math.min(accel * dt, diff.length()))

      state.velocity.x += change.x
      state.velocity.z += change.z
    } else if (state.grounded) {
      const decel = this.config.deceleration * dt
      if (currentSpeed > decel) {
        const factor = (currentSpeed - decel) / currentSpeed
        state.velocity.x *= factor
        state.velocity.z *= factor
      } else {
        state.velocity.x = 0
        state.velocity.z = 0
      }
    }

    if (input.slide && state.grounded && currentSpeed > 3) {
      state.sliding = true
      const slideDir = currentHorizontal.normalize()
      state.velocity.x = slideDir.x * Math.max(currentSpeed, this.config.slideSpeed)
      state.velocity.z = slideDir.z * Math.max(currentSpeed, this.config.slideSpeed)
    }
  }

  private updateSlide(
    state: PlayerState,
    _moveDir: THREE.Vector3,
    input: { slide: boolean; jump: boolean },
    dt: number,
    _collision: CollisionWorld
  ): void {
    const horizontal = new THREE.Vector3(state.velocity.x, 0, state.velocity.z)
    const speed = horizontal.length()

    const friction = this.config.slideFriction * dt
    const newSpeed = Math.max(0, speed - friction)

    if (newSpeed > 0 && speed > 0) {
      state.velocity.x *= newSpeed / speed
      state.velocity.z *= newSpeed / speed
    }

    if (!input.slide || newSpeed < 2) {
      state.sliding = false
    }

    if (input.jump && state.grounded) {
      state.velocity.y = this.config.jumpForce * 0.9
      state.sliding = false
      state.grounded = false
    }
  }

  private updateWallRun(
    state: PlayerState,
    moveDir: THREE.Vector3,
    jump: boolean,
    dt: number,
    collision: CollisionWorld
  ): void {
    state.wallRunTime += dt

    const wallRun = collision.checkWallRun(state.position, state.velocity, state.height, this.radius)
    if (!wallRun || state.wallRunTime > 1.5) {
      state.wallRunning = false
      state.wallRunSide = null
      return
    }

    state.velocity.y -= this.config.wallRunGravity * dt
    state.velocity.y = Math.max(state.velocity.y, -2)

    const wallDir = new THREE.Vector3(-wallRun.normal.z, 0, wallRun.normal.x)
    if (moveDir.dot(wallDir) < 0) wallDir.multiplyScalar(-1)

    state.velocity.x = wallDir.x * this.config.wallRunSpeed
    state.velocity.z = wallDir.z * this.config.wallRunSpeed

    state.position.add(state.velocity.clone().multiplyScalar(dt))

    if (jump) {
      state.velocity.y = this.config.jumpForce * 0.85
      state.velocity.x += wallRun.normal.x * 5
      state.velocity.z += wallRun.normal.z * 5
      state.wallRunning = false
      state.wallRunSide = null
    }
  }

  private updateVault(state: PlayerState, dt: number): void {
    state.vaultProgress += dt * 4

    if (state.vaultProgress >= 1) {
      state.position.copy(state.vaultEnd)
      state.vaulting = false
      state.velocity.set(0, 0, 0)
      const forward = state.vaultEnd.clone().sub(state.vaultStart).normalize()
      state.velocity.x = forward.x * 4
      state.velocity.z = forward.z * 4
    } else {
      const t = state.vaultProgress
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
      state.position.lerpVectors(state.vaultStart, state.vaultEnd, eased)
      const arcHeight = Math.sin(t * Math.PI) * 0.5
      state.position.y += arcHeight
    }
  }

  private updateMantle(state: PlayerState, dt: number): void {
    state.mantleProgress += dt * 3

    if (state.mantleProgress >= 1) {
      state.position.y = state.mantleTarget
      state.mantling = false
      state.grounded = true
    } else {
      const t = state.mantleProgress
      const eased = 1 - Math.pow(1 - t, 3)
      state.position.y = THREE.MathUtils.lerp(state.position.y, state.mantleTarget, eased)
    }
  }

  startVault(state: PlayerState, forward: THREE.Vector3, targetY: number): void {
    state.vaulting = true
    state.vaultProgress = 0
    state.vaultStart.copy(state.position)
    state.vaultEnd.copy(state.position)
    state.vaultEnd.add(forward.clone().multiplyScalar(1.5))
    state.vaultEnd.y = targetY + state.height / 2 + 0.1
    state.velocity.set(0, 0, 0)
  }
}
