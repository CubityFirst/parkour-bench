import * as THREE from 'three'
import { CollisionWorld } from '../world/CollisionWorld'

export interface PlayerState {
  position: THREE.Vector3
  velocity: THREE.Vector3
  grounded: boolean
  sliding: boolean
  wallRunning: boolean
  wallRunSide: 'left' | 'right' | null
  wallRunTime: number
  vaulting: boolean
  vaultProgress: number
  mantling: boolean
  mantleProgress: number
  crouching: boolean
}

export class PlayerPhysics {
  state: PlayerState
  collisionWorld: CollisionWorld

  readonly walkSpeed = 6
  readonly sprintSpeed = 10
  readonly slideSpeed = 12
  readonly jumpForce = 8
  readonly gravity = 22
  readonly wallRunGravity = 4
  readonly maxWallRunTime = 1.5
  readonly playerRadius = 0.4
  readonly standHeight = 1.8
  readonly crouchHeight = 0.9
  readonly coyoteTime = 0.12
  readonly jumpBuffer = 0.1

  private coyoteTimer = 0
  private jumpBufferTimer = 0
  private wallJumpCooldown = 0

  constructor(collisionWorld: CollisionWorld) {
    this.collisionWorld = collisionWorld
    this.state = {
      position: new THREE.Vector3(0, 2, 0),
      velocity: new THREE.Vector3(),
      grounded: false,
      sliding: false,
      wallRunning: false,
      wallRunSide: null,
      wallRunTime: 0,
      vaulting: false,
      vaultProgress: 0,
      mantling: false,
      mantleProgress: 0,
      crouching: false
    }
  }

  get currentHeight(): number {
    return this.state.crouching || this.state.sliding ? this.crouchHeight : this.standHeight
  }

  get feetY(): number {
    return this.state.position.y - this.currentHeight / 2
  }

  update(dt: number, input: {
    forward: number
    right: number
    jump: boolean
    crouch: boolean
    sprint: boolean
    vault: boolean
  }, yaw: number): void {
    if (this.state.vaulting) {
      this.updateVault(dt)
      return
    }

    if (this.state.mantling) {
      this.updateMantle(dt)
      return
    }

    this.updateTimers(dt)
    this.handleInput(dt, input, yaw)
    this.applyGravity(dt)
    this.updatePosition(dt)
    this.checkFallRespawn()
  }

  private updateTimers(dt: number) {
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt
    if (this.wallJumpCooldown > 0) this.wallJumpCooldown -= dt

    if (this.state.wallRunning) {
      this.state.wallRunTime += dt
      if (this.state.wallRunTime > this.maxWallRunTime) {
        this.state.wallRunning = false
        this.state.wallRunSide = null
      }
    }
  }

  private handleInput(dt: number, input: {
    forward: number
    right: number
    jump: boolean
    crouch: boolean
    sprint: boolean
    vault: boolean
  }, yaw: number) {
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)

    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, input.forward)
      .addScaledVector(right, input.right)

    if (moveDir.length() > 0) moveDir.normalize()

    if (input.crouch && this.state.grounded && !this.state.sliding) {
      const speed = new THREE.Vector2(this.state.velocity.x, this.state.velocity.z).length()
      if (speed > this.walkSpeed && input.sprint) {
        this.state.sliding = true
        this.state.crouching = true
      } else {
        this.state.crouching = true
      }
    } else if (!input.crouch && this.state.crouching) {
      const ceiling = this.collisionWorld.checkCeiling(
        this.state.position,
        this.state.position.y + this.standHeight / 2
      )
      if (!ceiling) {
        this.state.crouching = false
        this.state.sliding = false
      }
    }

    if (this.state.sliding) {
      const friction = 3
      const currentSpeed = new THREE.Vector2(this.state.velocity.x, this.state.velocity.z).length()
      if (currentSpeed > 0.1) {
        const slowdown = Math.min(friction * dt, currentSpeed)
        const factor = (currentSpeed - slowdown) / currentSpeed
        this.state.velocity.x *= factor
        this.state.velocity.z *= factor
      }

      if (currentSpeed < this.walkSpeed * 0.5) {
        this.state.sliding = false
      }
    } else if (this.state.wallRunning) {
      this.updateWallRun()
    } else {
      const targetSpeed = input.sprint ? this.sprintSpeed : this.walkSpeed
      const accel = this.state.grounded ? 50 : 15

      const targetVel = moveDir.clone().multiplyScalar(targetSpeed)

      this.state.velocity.x += (targetVel.x - this.state.velocity.x) * Math.min(1, accel * dt)
      this.state.velocity.z += (targetVel.z - this.state.velocity.z) * Math.min(1, accel * dt)
    }

    if (input.jump) {
      this.jumpBufferTimer = this.jumpBuffer
    }

    if (this.jumpBufferTimer > 0) {
      if (this.state.wallRunning) {
        this.wallJump()
        this.jumpBufferTimer = 0
      } else if (this.coyoteTimer > 0 || this.state.grounded) {
        this.jump()
        this.jumpBufferTimer = 0
      }
    }

    if (!this.state.grounded && !this.state.wallRunning && this.wallJumpCooldown <= 0) {
      const wallRun = this.collisionWorld.findWallRun(
        this.state.position,
        this.state.velocity,
        this.currentHeight
      )

      if (wallRun && this.state.velocity.y < 2) {
        this.startWallRun(wallRun.side)
      }
    }

    if (input.vault && this.state.grounded) {
      const target = this.collisionWorld.findVaultTarget(
        this.state.position,
        forward,
        this.currentHeight
      )

      if (target) {
        this.startVault(target, forward)
      }
    }

    if (!this.state.grounded && !this.state.wallRunning && this.state.velocity.y < 0) {
      const ledge = this.collisionWorld.findLedge(
        this.state.position,
        this.state.velocity,
        this.currentHeight
      )

      if (ledge) {
        this.startMantle(ledge.ledgeY)
      }
    }
  }

  private jump() {
    if (this.state.sliding) {
      this.state.sliding = false
      this.state.crouching = false
    }

    this.state.velocity.y = this.jumpForce
    this.state.grounded = false
    this.coyoteTimer = 0
  }

  private wallJump() {
    const jumpDir = this.state.wallRunSide === 'left' ? 1 : -1

    this.state.velocity.y = this.jumpForce * 0.9

    const sideForce = new THREE.Vector3(jumpDir * 5, 0, 0)
    this.state.velocity.add(sideForce)

    this.state.wallRunning = false
    this.state.wallRunSide = null
    this.state.wallRunTime = 0
    this.wallJumpCooldown = 0.3
  }

  private startWallRun(side: 'left' | 'right') {
    this.state.wallRunning = true
    this.state.wallRunSide = side
    this.state.wallRunTime = 0
    this.state.velocity.y = Math.max(this.state.velocity.y, 1)
  }

  private updateWallRun() {
    const speed = new THREE.Vector2(this.state.velocity.x, this.state.velocity.z).length()

    const moveDir = new THREE.Vector3(this.state.velocity.x, 0, this.state.velocity.z).normalize()
    const targetVel = moveDir.multiplyScalar(Math.max(speed, this.sprintSpeed))

    this.state.velocity.x = targetVel.x
    this.state.velocity.z = targetVel.z
  }

  private applyGravity(dt: number) {
    if (!this.state.grounded) {
      const grav = this.state.wallRunning ? this.wallRunGravity : this.gravity
      this.state.velocity.y -= grav * dt

      this.state.velocity.y = Math.max(this.state.velocity.y, -40)
    }
  }

  private updatePosition(dt: number) {
    const oldPos = this.state.position.clone()
    const movement = this.state.velocity.clone().multiplyScalar(dt)
    const newPos = this.state.position.clone().add(movement)

    const resolved = this.collisionWorld.resolveMovement(
      oldPos,
      newPos,
      this.state.velocity,
      this.playerRadius,
      this.currentHeight
    )

    const wasGrounded = this.state.grounded
    this.state.position.copy(resolved.position)
    this.state.velocity.copy(resolved.velocity)
    this.state.grounded = resolved.grounded

    if (this.state.grounded) {
      this.coyoteTimer = this.coyoteTime
      this.state.wallRunning = false
      this.state.wallRunSide = null
      this.state.wallRunTime = 0
    } else if (wasGrounded) {
      this.coyoteTimer = this.coyoteTime
    }
  }

  private vaultTarget: { start: THREE.Vector3; end: THREE.Vector3; topY: number } | null = null

  private startVault(target: { min: THREE.Vector3; max: THREE.Vector3 }, forward: THREE.Vector3) {
    this.state.vaulting = true
    this.state.vaultProgress = 0

    const targetCenter = new THREE.Vector3(
      (target.min.x + target.max.x) / 2,
      target.max.y,
      (target.min.z + target.max.z) / 2
    )

    const depth = Math.min(target.max.x - target.min.x, target.max.z - target.min.z)

    this.vaultTarget = {
      start: this.state.position.clone(),
      end: targetCenter.clone().addScaledVector(forward, depth + 1),
      topY: target.max.y + this.standHeight / 2 + 0.2
    }

    this.vaultTarget.end.y = target.max.y + this.standHeight / 2
  }

  private updateVault(dt: number) {
    if (!this.vaultTarget) return

    this.state.vaultProgress += dt * 3

    if (this.state.vaultProgress >= 1) {
      this.state.vaulting = false
      this.state.position.copy(this.vaultTarget.end)
      this.state.velocity.set(0, 0, 0)

      const forward = this.vaultTarget.end.clone().sub(this.vaultTarget.start).normalize()
      this.state.velocity.x = forward.x * this.walkSpeed
      this.state.velocity.z = forward.z * this.walkSpeed

      this.vaultTarget = null
      return
    }

    const t = this.state.vaultProgress
    const easeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2

    this.state.position.lerpVectors(this.vaultTarget.start, this.vaultTarget.end, easeT)

    const heightCurve = Math.sin(t * Math.PI)
    const baseY = THREE.MathUtils.lerp(this.vaultTarget.start.y, this.vaultTarget.end.y, easeT)
    const peakOffset = (this.vaultTarget.topY - Math.max(this.vaultTarget.start.y, this.vaultTarget.end.y))
    this.state.position.y = baseY + heightCurve * peakOffset
  }

  private mantleTargetY = 0
  private mantleStartPos = new THREE.Vector3()

  private startMantle(ledgeY: number) {
    this.state.mantling = true
    this.state.mantleProgress = 0
    this.mantleTargetY = ledgeY + this.standHeight / 2 + 0.1
    this.mantleStartPos.copy(this.state.position)
    this.state.velocity.set(0, 0, 0)
  }

  private updateMantle(dt: number) {
    this.state.mantleProgress += dt * 4

    if (this.state.mantleProgress >= 1) {
      this.state.mantling = false
      this.state.position.y = this.mantleTargetY
      return
    }

    const t = this.state.mantleProgress
    const easeT = 1 - Math.pow(1 - t, 3)

    this.state.position.y = THREE.MathUtils.lerp(this.mantleStartPos.y, this.mantleTargetY, easeT)

    const forward = new THREE.Vector3(this.state.velocity.x, 0, this.state.velocity.z).normalize()
    if (forward.length() > 0) {
      this.state.position.addScaledVector(forward, dt * 2)
    }
  }

  private checkFallRespawn() {
    if (this.state.position.y < -50) {
      this.state.velocity.set(0, 0, 0)
    }
  }

  reset(position: THREE.Vector3) {
    this.state.position.copy(position)
    this.state.velocity.set(0, 0, 0)
    this.state.grounded = false
    this.state.sliding = false
    this.state.crouching = false
    this.state.wallRunning = false
    this.state.wallRunSide = null
    this.state.wallRunTime = 0
    this.state.vaulting = false
    this.state.vaultProgress = 0
    this.state.mantling = false
    this.state.mantleProgress = 0
    this.coyoteTimer = 0
    this.jumpBufferTimer = 0
    this.wallJumpCooldown = 0
  }
}
