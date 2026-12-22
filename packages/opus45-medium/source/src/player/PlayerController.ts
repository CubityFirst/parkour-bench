import * as THREE from 'three'
import { PlayerPhysics } from './PlayerPhysics'
import { FirstPersonCamera } from './FirstPersonCamera'
import { CollisionWorld } from '../world/CollisionWorld'

export class PlayerController {
  physics: PlayerPhysics
  camera: FirstPersonCamera

  private keys: Set<string> = new Set()
  private jumpPressed = false
  private vaultPressed = false
  private pointerLocked = false

  onRespawn: (() => void) | null = null

  constructor(collisionWorld: CollisionWorld) {
    this.physics = new PlayerPhysics(collisionWorld)
    this.camera = new FirstPersonCamera()

    this.setupInput()
  }

  private setupInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code.toLowerCase())

      if (e.code === 'Space') {
        this.jumpPressed = true
      }

      if (e.code === 'KeyE') {
        this.vaultPressed = true
      }

      if (e.code === 'KeyR' && this.onRespawn) {
        this.onRespawn()
      }
    })

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code.toLowerCase())
    })

    window.addEventListener('mousemove', (e) => {
      if (this.pointerLocked) {
        this.camera.handleMouseMove(e.movementX, e.movementY)
      }
    })

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement !== null
    })
  }

  requestPointerLock() {
    const canvas = document.getElementById('game-canvas')
    if (canvas) {
      canvas.requestPointerLock()
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock()
    }
  }

  get isPointerLocked(): boolean {
    return this.pointerLocked
  }

  update(dt: number) {
    const input = {
      forward: 0,
      right: 0,
      jump: this.jumpPressed,
      crouch: this.keys.has('controlleft') || this.keys.has('keyc'),
      sprint: this.keys.has('shiftleft') || this.keys.has('shiftright'),
      vault: this.vaultPressed
    }

    if (this.keys.has('keyw')) input.forward = 1
    if (this.keys.has('keys')) input.forward = -1
    if (this.keys.has('keyd')) input.right = 1
    if (this.keys.has('keya')) input.right = -1

    this.physics.update(dt, input, this.camera.yaw)
    this.camera.update(dt, this.physics.state)

    this.jumpPressed = false
    this.vaultPressed = false
  }

  get position(): THREE.Vector3 {
    return this.physics.state.position
  }

  get velocity(): THREE.Vector3 {
    return this.physics.state.velocity
  }

  reset(position: THREE.Vector3, yaw: number) {
    this.physics.reset(position)
    this.camera.yaw = yaw
    this.camera.pitch = 0
    this.camera.reset()
  }

  setSettings(sensitivity: number, reduceMotion: boolean) {
    this.camera.sensitivity = sensitivity
    this.camera.reduceMotion = reduceMotion
  }
}
