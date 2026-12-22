import * as THREE from 'three'
import { PlayerPhysics, PlayerState, createPlayerState } from './PlayerPhysics'
import { FirstPersonCamera } from './FirstPersonCamera'
import { CollisionWorld } from '../world/CollisionWorld'

export interface InputState {
  forward: number
  right: number
  jump: boolean
  sprint: boolean
  slide: boolean
  vault: boolean
  restart: boolean
}

export class PlayerController {
  state: PlayerState
  private physics: PlayerPhysics
  camera: FirstPersonCamera
  private collision: CollisionWorld
  private input: InputState
  private keys: Set<string> = new Set()
  private pointerLocked = false

  constructor(
    threeCamera: THREE.PerspectiveCamera,
    collision: CollisionWorld
  ) {
    this.state = createPlayerState()
    this.physics = new PlayerPhysics()
    this.camera = new FirstPersonCamera(threeCamera)
    this.collision = collision
    this.input = {
      forward: 0,
      right: 0,
      jump: false,
      sprint: false,
      slide: false,
      vault: false,
      restart: false
    }
  }

  setupControls(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('click', () => {
      if (!this.pointerLocked) {
        canvas.requestPointerLock()
      }
    })

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas
    })

    document.addEventListener('mousemove', (e) => {
      if (this.pointerLocked) {
        this.camera.handleMouseMove(e.movementX, e.movementY)
      }
    })

    document.addEventListener('keydown', (e) => {
      this.keys.add(e.code.toLowerCase())
      if (e.code === 'Space') e.preventDefault()
    })

    document.addEventListener('keyup', (e) => {
      this.keys.delete(e.code.toLowerCase())
    })
  }

  updateInput(): void {
    this.input.forward = 0
    this.input.right = 0

    if (this.keys.has('keyw') || this.keys.has('arrowup')) this.input.forward += 1
    if (this.keys.has('keys') || this.keys.has('arrowdown')) this.input.forward -= 1
    if (this.keys.has('keya') || this.keys.has('arrowleft')) this.input.right -= 1
    if (this.keys.has('keyd') || this.keys.has('arrowright')) this.input.right += 1

    this.input.jump = this.keys.has('space')
    this.input.sprint = this.keys.has('shiftleft') || this.keys.has('shiftright')
    this.input.slide = this.keys.has('controlleft') || this.keys.has('controlright') || this.keys.has('keyc')
    this.input.vault = this.keys.has('keye')
    this.input.restart = this.keys.has('keyr')
  }

  update(dt: number): void {
    this.updateInput()

    const prevY = this.state.velocity.y
    const wasGrounded = this.state.grounded

    if (this.input.vault && !this.state.vaulting && !this.state.sliding && this.state.grounded) {
      const forward = new THREE.Vector3(-Math.sin(this.camera.getYaw()), 0, -Math.cos(this.camera.getYaw()))
      const vaultTarget = this.collision.checkVault(
        this.state.position,
        forward,
        this.state.height,
        0.3
      )
      if (vaultTarget) {
        this.physics.startVault(this.state, forward, vaultTarget.max.y)
      }
    }

    this.physics.update(
      this.state,
      {
        forward: this.input.forward,
        right: this.input.right,
        jump: this.input.jump,
        sprint: this.input.sprint,
        slide: this.input.slide
      },
      this.camera.getYaw(),
      dt,
      this.collision
    )

    if (!wasGrounded && this.state.grounded && prevY < -5) {
      this.camera.triggerLandingImpact(prevY)
    }

    this.camera.update(this.state, dt)
  }

  setPosition(pos: THREE.Vector3): void {
    this.state.position.copy(pos)
    this.state.velocity.set(0, 0, 0)
    this.state.grounded = false
    this.state.sliding = false
    this.state.wallRunning = false
    this.state.vaulting = false
    this.state.mantling = false
    this.camera.reset(pos)
  }

  setSensitivity(value: number): void {
    this.camera.setSensitivity(value)
  }

  setCameraMotion(enabled: boolean): void {
    this.camera.setMotionEnabled(enabled)
  }

  isPointerLocked(): boolean {
    return this.pointerLocked
  }

  wantsRestart(): boolean {
    const wants = this.input.restart
    this.input.restart = false
    return wants
  }

  releasePointerLock(): void {
    if (this.pointerLocked) {
      document.exitPointerLock()
    }
  }
}
