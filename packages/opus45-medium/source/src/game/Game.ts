import * as THREE from 'three'
import { GameState } from './GameState'
import { PlayerController } from '../player/PlayerController'
import { CollisionWorld } from '../world/CollisionWorld'
import { Level } from '../world/Level'
import { HUD } from '../ui/HUD'
import { Menu } from '../ui/Menu'
import { AudioManager } from '../audio/AudioManager'

export class Game {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private state: GameState
  private _player: PlayerController
  private collisionWorld: CollisionWorld
  private level: Level
  private hud: HUD
  private menu: Menu
  private audio: AudioManager

  get player() {
    return { position: this._player.position }
  }

  private lastTime = 0
  private fixedTimeStep = 1 / 60
  private accumulator = 0

  private wasGrounded = true
  private wasSliding = false
  private wasWallRunning = false

  constructor() {
    this.state = new GameState()

    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x87ceeb)
    this.scene.fog = new THREE.Fog(0x87ceeb, 100, 500)

    this.collisionWorld = new CollisionWorld()
    this._player = new PlayerController(this.collisionWorld)
    this.level = new Level(this.scene, this.collisionWorld)
    this.hud = new HUD()
    this.menu = new Menu(this.state)
    this.audio = new AudioManager()

    this.setupLighting()
    this.setupEvents()
  }

  private setupLighting(): void {
    const ambient = new THREE.HemisphereLight(0x87ceeb, 0x444444, 0.6)
    this.scene.add(ambient)

    const sun = new THREE.DirectionalLight(0xffffff, 1.2)
    sun.position.set(50, 100, 30)
    sun.castShadow = true
    sun.shadow.mapSize.width = 2048
    sun.shadow.mapSize.height = 2048
    sun.shadow.camera.near = 10
    sun.shadow.camera.far = 300
    sun.shadow.camera.left = -100
    sun.shadow.camera.right = 100
    sun.shadow.camera.top = 100
    sun.shadow.camera.bottom = -100
    sun.shadow.bias = -0.0005
    this.scene.add(sun)
  }

  private setupEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight)
    })

    this.menu.onStart = () => this.startGame()
    this.menu.onResume = () => this.togglePause()
    this.menu.onRestart = () => this.restartGame()
    this.menu.onQuit = () => this.quitToMenu()

    this.menu.onSettingsChange = (sensitivity, reduceMotion) => {
      this._player.setSettings(sensitivity, reduceMotion)
    }

    this._player.onRespawn = () => this.respawnAtCheckpoint()
  }

  init(): void {
    this.level.build()
    this.audio.init()
    this._player.setSettings(this.state.sensitivity, this.state.reduceMotion)

    const startData = this.level.checkpoints.getStartData()
    this._player.reset(
      new THREE.Vector3(startData.position.x, startData.position.y + 1, startData.position.z),
      startData.rotation
    )

    this.menu.showMainMenu()
    this.animate(0)
  }

  private startGame(): void {
    this.state.phase = 'playing'
    this.state.startTime = performance.now()
    this.state.elapsedTime = 0
    this.state.currentCheckpoint = 0

    this.level.reset()

    const startData = this.level.checkpoints.getStartData()
    this._player.reset(
      new THREE.Vector3(startData.position.x, startData.position.y + 1, startData.position.z),
      startData.rotation
    )

    this.menu.hideAll()
    this.hud.show()
    this._player.requestPointerLock()
    this.audio.resume()

    this.hud.showHint('WASD to move, SHIFT to sprint', 4000)
  }

  private togglePause(): void {
    if (this.state.phase === 'playing') {
      this.state.phase = 'paused'
      this._player.exitPointerLock()
      this.menu.showPause()
    } else if (this.state.phase === 'paused') {
      this.state.phase = 'playing'
      this.menu.hideAll()
      this._player.requestPointerLock()
    }
  }

  private restartGame(): void {
    this.state.phase = 'playing'
    this.state.startTime = performance.now()
    this.state.elapsedTime = 0
    this.state.currentCheckpoint = 0

    this.level.reset()

    const startData = this.level.checkpoints.getStartData()
    this._player.reset(
      new THREE.Vector3(startData.position.x, startData.position.y + 1, startData.position.z),
      startData.rotation
    )

    this.menu.hideAll()
    this.hud.show()
    this._player.requestPointerLock()
  }

  private quitToMenu(): void {
    this.state.phase = 'menu'
    this._player.exitPointerLock()
    this.hud.hide()
    this.menu.showMainMenu()

    const startData = this.level.checkpoints.getStartData()
    this._player.reset(
      new THREE.Vector3(startData.position.x, startData.position.y + 1, startData.position.z),
      startData.rotation
    )
  }

  private respawnAtCheckpoint(): void {
    if (this.state.phase !== 'playing') return

    let checkpointData = this.level.checkpoints.getCheckpointData(this.state.currentCheckpoint)
    if (!checkpointData) {
      checkpointData = this.level.checkpoints.getStartData()
    }

    this._player.reset(
      new THREE.Vector3(checkpointData.position.x, checkpointData.position.y + 1, checkpointData.position.z),
      checkpointData.rotation
    )
  }

  private finishLevel(): void {
    this.state.phase = 'finished'
    this.state.elapsedTime = performance.now() - this.state.startTime

    const previousBest = this.state.bestTime
    this.state.saveBestTime(this.state.elapsedTime)

    this._player.exitPointerLock()
    this.hud.hide()
    this.menu.showFinish(this.state.elapsedTime, previousBest)
    this.audio.playFinish()
  }

  private animate(currentTime: number): void {
    requestAnimationFrame((t) => this.animate(t))

    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1)
    this.lastTime = currentTime

    if (this.state.phase === 'playing') {
      this.accumulator += deltaTime

      while (this.accumulator >= this.fixedTimeStep) {
        this._player.update(this.fixedTimeStep)
        this.accumulator -= this.fixedTimeStep
      }

      this.updateGameplay(deltaTime)
    }

    this.renderer.render(this.scene, this._player.camera.camera)
  }

  private updateGameplay(dt: number): void {
    this.state.elapsedTime = performance.now() - this.state.startTime
    this.hud.updateTimer(this.state.elapsedTime)

    const result = this.level.checkpoints.checkPlayer(this._player.position)

    if (result.checkpoint >= 0) {
      this.state.currentCheckpoint = result.checkpoint
      this.hud.showCheckpoint()
      this.audio.playCheckpoint()
    }

    if (result.finished) {
      this.finishLevel()
      return
    }

    if (this._player.position.y < -20) {
      this.respawnAtCheckpoint()
    }

    this.updateAudio(dt)
  }

  private updateAudio(_dt: number): void {
    const state = this._player.physics.state
    const speed = new THREE.Vector2(state.velocity.x, state.velocity.z).length()

    if (state.grounded && speed > 1 && !state.sliding) {
      this.audio.setFootstepSpeed(speed)
      this.audio.playFootstep(performance.now() / 1000)
    }

    if (!this.wasGrounded && state.grounded) {
      const impact = -this._player.velocity.y
      if (impact > 3) {
        this.audio.playLand(impact)
      }
    }

    if (!this.wasSliding && state.sliding) {
      this.audio.playSlide()
    }

    if (!this.wasWallRunning && state.wallRunning) {
      this.audio.playWallRun()
    }

    if (speed > 8) {
      this.audio.playWind(speed)
    }

    if (state.grounded && !this.wasGrounded && !state.sliding) {
      this.audio.playJump()
    }

    this.wasGrounded = state.grounded
    this.wasSliding = state.sliding
    this.wasWallRunning = state.wallRunning
  }
}
