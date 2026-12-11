import * as THREE from 'three'
import { CollisionWorld } from '../world/CollisionWorld'
import { Materials, createSky, createEnvironment, FOG_COLOR } from '../world/Materials'
import { buildLevel, LevelData } from '../world/Level'
import { CityGenerator } from '../world/CityGenerator'
import { CheckpointManager } from '../world/Checkpoints'
import { Input } from '../player/Input'
import { FirstPersonCamera } from '../player/FirstPersonCamera'
import { PlayerController } from '../player/PlayerController'
import { PlayerBody } from '../player/PlayerBody'
import { HUD } from '../ui/HUD'
import { Menu } from '../ui/Menu'
import { AudioManager } from '../audio/AudioManager'
import { GameState } from './GameState'

/** Fixed physics timestep — movement must not depend on frame rate. */
const FIXED_DT = 1 / 120
const MAX_FRAME_TIME = 0.25

/** Section names shown in the HUD, keyed by the X position along the route. */
const SECTIONS: Array<{ from: number; name: string }> = [
  { from: -Infinity, name: '01  WARM-UP' },
  { from: 46, name: '02  ROOFTOP JUMPS' },
  { from: 128, name: '03  SLIDE' },
  { from: 176, name: '04  WALL RUN' },
  { from: 200, name: '05  COMBINATION' },
  { from: 272, name: '06  FINAL SPRINT' },
]

export class Game {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private sun: THREE.DirectionalLight
  private sunTarget = new THREE.Object3D()

  private materials = new Materials()
  private world = new CollisionWorld()
  private level: LevelData
  private city: CityGenerator
  private checkpoints: CheckpointManager

  private input = new Input()
  private fpCam: FirstPersonCamera
  private player: PlayerController
  private body: PlayerBody

  private state = new GameState()
  private hud = new HUD()
  private menu: Menu
  private audio = new AudioManager()

  private accumulator = 0
  private lastFrame = 0
  private running = false
  private sectionIndex = -1
  private markerPhase = 0
  private disposed = false

  constructor(private canvas: HTMLCanvasElement) {
    // ---------- Renderer ----------
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.98
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    // ---------- Camera & scene ----------
    this.camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.08, 4200)
    this.scene.add(this.camera)
    this.scene.fog = new THREE.Fog(FOG_COLOR, 90, 1500)
    this.scene.background = FOG_COLOR.clone()
    this.scene.add(createSky())
    this.scene.environment = createEnvironment(this.renderer)

    // ---------- Lighting ----------
    // Strong, low-ish sun for long rooftop shadows, plus hemisphere fill so
    // shadowed faces stay bright instead of muddy.
    const hemi = new THREE.HemisphereLight(0xdcefff, 0x93a2b2, 0.85)
    this.scene.add(hemi)

    this.sun = new THREE.DirectionalLight(0xfff6e8, 3.2)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 220
    this.sun.shadow.bias = -0.0008
    this.sun.shadow.normalBias = 0.035
    const cam = this.sun.shadow.camera
    cam.left = -45
    cam.right = 45
    cam.top = 45
    cam.bottom = -45
    cam.updateProjectionMatrix()
    this.scene.add(this.sun)
    this.scene.add(this.sunTarget)
    this.sun.target = this.sunTarget

    // ---------- World ----------
    this.level = buildLevel(this.world, this.materials)
    this.scene.add(this.level.group)
    this.city = new CityGenerator(this.materials, {
      extentX: this.level.extentX,
      corridorZ: 34,
    })
    this.scene.add(this.city.group)
    this.checkpoints = new CheckpointManager(this.level.checkpoints)

    // ---------- Player ----------
    this.fpCam = new FirstPersonCamera(this.camera)
    this.player = new PlayerController(this.world, this.input, this.fpCam)
    this.body = new PlayerBody(this.camera)
    this.wirePlayerEvents()

    this.input.attach()

    // ---------- UI ----------
    this.menu = new Menu(this.state, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.respawn(false)
        this.resume()
      },
      onQuit: () => this.quitToMenu(),
      onRestartRun: () => this.startRun(),
      onSettingsChanged: () => this.applySettings(),
      onRequestLock: () => this.requestLock(),
    })
    this.applySettings()
    this.menu.showMenu()

    window.addEventListener('resize', this.onResize)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    document.addEventListener('visibilitychange', this.onVisibilityChange)

    // Park the player at the spawn so the menu has a real view behind it.
    this.player.respawn(this.level.spawn, this.level.spawnYaw)
    this.player.updateCamera(0.016)
  }

  private wirePlayerEvents(): void {
    this.player.events = {
      onJump: () => this.audio.jump(),
      onLand: (speed) => { if (speed > 2) this.audio.land(speed) },
      onFootstep: (speed) => this.audio.footstep(speed),
      onSlideStart: () => this.audio.slideStart(),
      onSlideEnd: () => this.audio.slideEnd(),
      onWallStart: () => this.audio.wallRun(),
      onVault: () => this.audio.vault(),
      onMantle: () => this.audio.vault(),
    }
  }

  // ======================================================================
  // Lifecycle
  // ======================================================================
  start(): void {
    this.running = true
    this.lastFrame = performance.now()
    requestAnimationFrame(this.frame)
  }

  private startRun(): void {
    this.audio.init()
    this.audio.setEnabled(this.state.settings.sound)
    this.checkpoints.reset()
    for (const h of this.level.hints) h.fired = false
    this.state.startRun()
    this.sectionIndex = -1
    this.player.respawn(this.level.spawn, this.level.spawnYaw)
    this.hud.show()
    this.hud.setTime(0)
    this.menu.showGameplay()
    this.requestLock()
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return
    this.state.phase = 'playing'
    this.menu.showGameplay()
    this.hud.show()
    this.requestLock()
  }

  private pauseGame(): void {
    if (this.state.phase !== 'playing') return
    this.state.phase = 'paused'
    this.input.enabled = false
    this.input.clearAll()
    this.audio.silenceLoops()
    this.hud.hide()
    this.menu.showPause()
  }

  private quitToMenu(): void {
    this.state.phase = 'menu'
    this.input.enabled = false
    this.input.clearAll()
    this.audio.silenceLoops()
    this.hud.hide()
    this.menu.showMenu()
    this.checkpoints.reset()
    this.player.respawn(this.level.spawn, this.level.spawnYaw)
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  private finishRun(): void {
    this.state.finishRun()
    this.input.enabled = false
    this.input.clearAll()
    this.audio.silenceLoops()
    this.audio.finish()
    this.hud.hide()
    this.menu.showFinish()
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  private requestLock(): void {
    // Chrome rejects a re-lock within ~1s of an Esc unlock; fall back to a
    // click-to-resume overlay rather than silently dropping input.
    const result = this.canvas.requestPointerLock() as unknown
    if (result && typeof (result as Promise<void>).catch === 'function') {
      ;(result as Promise<void>).catch(() => {
        if (this.state.phase === 'playing') this.menu.showLockPrompt(true)
      })
    }
  }

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas
    this.input.enabled = locked
    if (locked) {
      this.menu.showLockPrompt(false)
      if (this.state.phase === 'paused') {
        this.state.phase = 'playing'
        this.menu.showGameplay()
        this.hud.show()
      }
    } else {
      this.input.clearAll()
      if (this.state.phase === 'playing') this.pauseGame()
    }
  }

  private onVisibilityChange = (): void => {
    if (document.hidden && this.state.phase === 'playing') this.pauseGame()
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  private applySettings(): void {
    const s = this.state.settings
    this.fpCam.sensitivity = s.sensitivity
    this.fpCam.motionScale = s.reduceMotion ? 0.25 : 1
    this.audio.setEnabled(s.sound)
  }

  // ======================================================================
  // Simulation
  // ======================================================================
  private respawn(fell: boolean): void {
    const cp = this.checkpoints.current
    this.player.respawn(cp.position, cp.yaw)
    this.audio.silenceLoops()
    this.audio.respawn()
    if (fell) this.hud.flashScreen()
  }

  private updateSection(): void {
    const x = this.player.position.x
    let idx = 0
    for (let i = SECTIONS.length - 1; i >= 0; i--) {
      if (x >= SECTIONS[i].from) { idx = i; break }
    }
    if (idx !== this.sectionIndex) {
      this.sectionIndex = idx
      this.hud.setSection(SECTIONS[idx].name)
    }
  }

  private updateTriggers(): void {
    const p = this.player.position

    const reached = this.checkpoints.test(p)
    if (reached) {
      this.audio.checkpoint()
      this.hud.showToast(`<span class="accent">&#9679;</span> ${reached.label}`)
      if (reached.hint) this.hud.showHint(reached.hint, 5000)
    }

    for (const h of this.level.hints) {
      if (h.fired) continue
      if (
        p.x >= h.min.x && p.x <= h.max.x &&
        p.y >= h.min.y && p.y <= h.max.y &&
        p.z >= h.min.z && p.z <= h.max.z
      ) {
        h.fired = true
        this.hud.showHint(h.text)
      }
    }

    const f = this.level.finish
    if (
      p.x >= f.min.x && p.x <= f.max.x &&
      p.y >= f.min.y && p.y <= f.max.y &&
      p.z >= f.min.z && p.z <= f.max.z
    ) {
      this.finishRun()
      return
    }

    if (p.y < this.level.killY) this.respawn(true)
  }

  private fixedUpdate(dt: number): void {
    if (this.input.respawnPressed) {
      this.input.clearEdges()
      this.respawn(false)
      return
    }
    this.player.update(dt)
    this.updateTriggers()
  }

  private frame = (now: number): void => {
    if (this.disposed) return
    requestAnimationFrame(this.frame)

    let delta = (now - this.lastFrame) / 1000
    this.lastFrame = now
    if (!isFinite(delta) || delta < 0) delta = 0
    delta = Math.min(delta, MAX_FRAME_TIME)

    const playing = this.state.phase === 'playing'

    if (playing) {
      // Mouse look runs per-frame so it never feels stepped.
      this.fpCam.look(this.input.mouseDX, this.input.mouseDY)
      this.input.mouseDX = 0
      this.input.mouseDY = 0

      this.accumulator += delta
      let steps = 0
      while (this.accumulator >= FIXED_DT && steps < 8) {
        this.accumulator -= FIXED_DT
        steps++
        this.fixedUpdate(FIXED_DT)
        if (this.state.phase !== 'playing') break
      }
      // If we blew the budget (tab stall), drop the backlog rather than
      // fast-forwarding the player through geometry.
      if (this.accumulator > FIXED_DT * 8) this.accumulator = 0

      if (this.state.phase === 'playing') {
        this.state.runTime += delta
        this.hud.setTime(this.state.runTime)
        this.updateSection()
      }
    } else {
      this.accumulator = 0
      this.input.mouseDX = 0
      this.input.mouseDY = 0
    }

    this.player.updateCamera(delta)

    const speed = this.player.horizontalSpeed
    if (playing) {
      this.hud.setSpeed(speed)
      this.hud.setCrosshairActive(this.player.canVault)
      this.hud.setIntensity(this.fpCam.currentFovBoost * 0.85)
      this.audio.setSpeed(speed)
    }

    this.body.update(delta, {
      speed,
      grounded: this.player.physics.grounded,
      sprinting: this.input.sprint,
      sliding: this.player.state === 'slide',
      vault: this.player.state === 'vault' || this.player.state === 'mantle' ? 0.5 : 0,
      wallSide: this.player.state === 'wallrun' ? 1 : 0,
      pitch: this.fpCam.pitch,
    })

    // Keep the shadow volume centred on the player so a 2k map covers the
    // whole 350 m course without being stretched thin.
    const p = this.player.position
    this.sunTarget.position.set(p.x, p.y, p.z)
    this.sun.position.set(p.x + 48, p.y + 76, p.z + 34)

    // Gentle pulse on the finish banner so it reads from a distance.
    this.markerPhase += delta
    const marker = this.level.finishMarker as THREE.Mesh
    const mat = marker.material as THREE.MeshBasicMaterial
    mat.opacity = 0.22 + Math.sin(this.markerPhase * 2.4) * 0.1

    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    this.disposed = true
    this.running = false
    window.removeEventListener('resize', this.onResize)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    this.body.dispose()
    this.city.dispose()
    this.materials.dispose()
    this.audio.dispose()
    this.renderer.dispose()
  }

  get isRunning(): boolean {
    return this.running
  }
}
