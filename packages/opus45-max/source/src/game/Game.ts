import * as THREE from 'three'
import { GameState, createInitialState } from './GameState'
import { PlayerController } from '../player/PlayerController'
import { Level } from '../world/Level'
import { HUD } from '../ui/HUD'
import { Menu } from '../ui/Menu'
import { AudioManager } from '../audio/AudioManager'

export class Game {
  private canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera

  private state: GameState
  player: PlayerController
  private level: Level
  private hud: HUD
  private menu: Menu
  private audio: AudioManager

  private lastTime = 0
  private fixedDt = 1 / 60
  private accumulator = 0
  private running = false

  private footstepTimer = 0
  private wasSliding = false
  private wasWallRunning = false
  private wasGrounded = true

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.state = createInitialState()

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

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    )

    this.level = new Level(this.scene)
    this.player = new PlayerController(this.camera, this.level.collision)
    this.hud = new HUD()
    this.menu = new Menu()
    this.audio = new AudioManager()

    this.setupLighting()
    this.setupEvents()
    this.setupMenuCallbacks()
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
    sun.shadow.bias = -0.001
    this.scene.add(sun)

    const fill = new THREE.DirectionalLight(0x88aacc, 0.3)
    fill.position.set(-30, 50, -20)
    this.scene.add(fill)
  }

  private setupEvents(): void {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(window.innerWidth, window.innerHeight)
    })

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state.phase === 'playing') {
          this.pause()
        } else if (this.state.phase === 'paused') {
          this.resume()
        }
      }
    })

    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state.phase === 'playing') {
        this.pause()
      }
    })
  }

  private setupMenuCallbacks(): void {
    this.menu.initialize(this.state)

    this.menu.onStart = () => this.startGame()
    this.menu.onResume = () => this.resume()
    this.menu.onRestart = () => this.restart()
    this.menu.onQuit = () => this.quitToMenu()

    this.menu.onSensitivityChange = (value) => {
      this.state.sensitivity = value
      this.player.setSensitivity(value)
    }

    this.menu.onCameraMotionChange = (enabled) => {
      this.state.cameraMotion = enabled
      this.player.setCameraMotion(enabled)
    }
  }

  async init(): Promise<void> {
    await this.audio.init()
    this.level.build()

    this.player.setupControls(this.canvas)
    this.player.setSensitivity(this.state.sensitivity)
    this.player.setCameraMotion(this.state.cameraMotion)
    this.player.setPosition(this.level.getStartPosition())

    this.menu.showMainMenu()
    this.running = true
    this.lastTime = performance.now()
    this.gameLoop()
  }

  private gameLoop(): void {
    if (!this.running) return

    const now = performance.now()
    const dt = Math.min((now - this.lastTime) / 1000, 0.1)
    this.lastTime = now

    if (this.state.phase === 'playing') {
      this.accumulator += dt

      while (this.accumulator >= this.fixedDt) {
        this.fixedUpdate(this.fixedDt)
        this.accumulator -= this.fixedDt
      }

      this.state.time += dt
      this.hud.updateTimer(this.state.time)

      this.updateAudio(dt)
      this.checkHints()
    }

    this.renderer.render(this.scene, this.camera)
    requestAnimationFrame(() => this.gameLoop())
  }

  private fixedUpdate(dt: number): void {
    const wasGroundedBefore = this.player.state.grounded

    this.player.update(dt)

    if (!wasGroundedBefore && this.player.state.grounded) {
      this.audio.playLand()
    }

    if (this.player.wantsRestart()) {
      this.respawn()
    }

    const checkResult = this.level.checkpoints.check(this.player.state.position)

    if (checkResult.checkpoint) {
      this.state.currentCheckpoint = checkResult.index
      this.hud.showCheckpoint()
      this.audio.playCheckpoint()
    }

    if (checkResult.finish) {
      this.finish()
    }

    if (this.player.state.position.y < -50) {
      this.respawn()
    }
  }

  private updateAudio(dt: number): void {
    const player = this.player.state

    if (player.grounded && !player.sliding) {
      const speed = Math.sqrt(player.velocity.x ** 2 + player.velocity.z ** 2)
      if (speed > 1) {
        this.footstepTimer += dt * (player.sprinting ? 1.5 : 1)
        const stepInterval = 0.35
        if (this.footstepTimer >= stepInterval) {
          this.audio.playFootstep()
          this.footstepTimer = 0
        }
      } else {
        this.footstepTimer = 0
      }
    }

    if (player.sliding && !this.wasSliding) {
      this.audio.playSlide()
    }
    this.wasSliding = player.sliding

    if (player.wallRunning && !this.wasWallRunning) {
      this.audio.playWallRun()
    }
    this.wasWallRunning = player.wallRunning

    if (!player.grounded && this.wasGrounded && player.velocity.y > 0) {
      this.audio.playJump()
    }
    this.wasGrounded = player.grounded

    if (player.vaulting && player.vaultProgress < 0.1) {
      this.audio.playVault()
    }
  }

  private checkHints(): void {
    const pos = this.player.state.position
    const checkpoint = this.state.currentCheckpoint

    if (checkpoint === 0 && pos.z > 0) {
      this.hud.showHint('SHIFT to sprint, SPACE to jump')
    } else if (checkpoint === 0 && pos.z < -5 && pos.z > -15) {
      this.hud.showHint('Sprint and jump to cross gaps')
    } else if (checkpoint === 2 && pos.z > -70) {
      this.hud.showHint('CTRL to slide under obstacles')
    } else if (checkpoint === 3 && pos.z > -95) {
      this.hud.showHint('Wall-run: sprint and jump toward the wall')
    }
  }

  private startGame(): void {
    this.audio.resume()
    this.state.phase = 'playing'
    this.state.time = 0
    this.state.currentCheckpoint = 0
    this.level.checkpoints.reset()

    this.player.setPosition(this.level.getStartPosition())

    this.menu.hideAll()
    this.hud.show()
    this.hud.reset()

    this.canvas.requestPointerLock()
  }

  private pause(): void {
    this.state.phase = 'paused'
    this.player.releasePointerLock()
    this.menu.showPauseMenu()
  }

  private resume(): void {
    this.state.phase = 'playing'
    this.menu.hideAll()
    this.canvas.requestPointerLock()
  }

  private restart(): void {
    this.state.time = 0
    this.state.currentCheckpoint = 0
    this.level.checkpoints.reset()
    this.player.setPosition(this.level.getStartPosition())
    this.hud.reset()

    this.state.phase = 'playing'
    this.menu.hideAll()
    this.hud.show()
    this.canvas.requestPointerLock()
  }

  private respawn(): void {
    const spawnPos = this.level.checkpoints.getSpawnPosition()
    this.player.setPosition(spawnPos)
  }

  private finish(): void {
    this.state.phase = 'finished'
    this.player.releasePointerLock()

    const time = this.state.time
    let bestTime = this.state.bestTime

    if (bestTime === null || time < bestTime) {
      bestTime = time
      this.state.bestTime = time
      localStorage.setItem('skyline-sprint-best', time.toString())
    }

    this.audio.playFinish()
    this.hud.hide()
    this.menu.showFinishScreen(time, bestTime)
  }

  private quitToMenu(): void {
    this.state.phase = 'menu'
    this.state.time = 0
    this.state.currentCheckpoint = 0
    this.level.checkpoints.reset()
    this.player.setPosition(this.level.getStartPosition())

    this.hud.hide()
    this.menu.showMainMenu()
  }
}
