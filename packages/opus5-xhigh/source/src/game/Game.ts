import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

import { CollisionWorld } from '../world/CollisionWorld'
import { MaterialLibrary } from '../world/Materials'
import { Level, type LevelData } from '../world/Level'
import { CityGenerator } from '../world/CityGenerator'
import { createSky, type Sky } from '../world/Sky'
import { CheckpointSystem, contains } from '../world/Checkpoints'
import { PlayerController } from '../player/PlayerController'
import { MoveMode } from '../player/PlayerPhysics'
import { PHYS } from '../player/Tuning'
import { Input } from './Input'
import { GameMode, GameState } from './GameState'
import { loadSettings, type Settings } from './Settings'
import { HUD } from '../ui/HUD'
import { Menu } from '../ui/Menu'
import { AudioManager } from '../audio/AudioManager'

const FIXED_DT = 1 / 120
const MAX_STEPS_PER_FRAME = 8

/**
 * Owns the renderer, the world and the frame loop, and routes everything
 * between the simulation and the interface.
 */
export class Game {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private composer: EffectComposer | null = null

  private readonly settings: Settings = loadSettings()
  private readonly input = new Input()
  private readonly state = new GameState()
  private readonly audio = new AudioManager()
  private readonly hud: HUD
  private readonly menu: Menu

  private readonly world = new CollisionWorld()
  private readonly mats = new MaterialLibrary()
  private level!: Level
  private levelData!: LevelData
  private city!: CityGenerator
  private sky!: Sky
  private checkpoints!: CheckpointSystem
  private player!: PlayerController

  private sun!: THREE.DirectionalLight
  private readonly sunOffset = new THREE.Vector3()
  private readonly lightCenter = new THREE.Vector3()

  private accumulator = 0
  private lastTime = 0
  private menuCamTime = 0
  private running = false
  private pendingLock: 'start' | 'resume' | null = null
  private activeHint = ''
  private frameHandle = 0
  private camOverride: { px: number; py: number; pz: number; tx: number; ty: number; tz: number } | null = null

  constructor(private readonly canvas: HTMLCanvasElement) {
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
    this.renderer.toneMappingExposure = 1.0
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    this.camera = new THREE.PerspectiveCamera(
      this.settings.fov,
      window.innerWidth / window.innerHeight,
      0.1,
      3400,
    )
    this.scene.add(this.camera)

    this.hud = new HUD()
    this.menu = new Menu(this.settings, {
      onPlay: () => this.beginPlay('start'),
      onResume: () => this.beginPlay('resume'),
      onRestartRun: () => this.beginPlay('start'),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint(false)
        this.beginPlay('resume')
      },
      onQuitToMenu: () => this.toMenu(),
      onSettingsChanged: (s) => this.applySettings(s),
    })

    window.addEventListener('resize', this.onResize)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    document.addEventListener('pointerlockerror', this.onPointerLockError)
    document.addEventListener('visibilitychange', this.onVisibility)
    canvas.addEventListener('pointerdown', this.onCanvasPointerDown)
  }

  // ======================================================================
  //  Boot
  // ======================================================================

  async start(): Promise<void> {
    this.menu.show('loading')
    // Let the loading screen paint before the (synchronous) world build.
    await nextFrame()
    await nextFrame()

    this.sky = createSky(this.scene, this.renderer)
    this.setupLights()

    this.level = new Level(this.scene, this.world, this.mats)
    this.levelData = this.level.build()
    this.world.build()

    this.city = new CityGenerator(this.scene, this.mats)
    this.city.build(this.levelData.bounds)

    this.checkpoints = new CheckpointSystem(this.levelData.checkpoints, this.levelData.start)
    this.player = new PlayerController(this.camera, this.scene, this.input, this.settings)
    this.player.respawn(
      this.levelData.start.x,
      this.levelData.start.y,
      this.levelData.start.z,
      this.levelData.start.yaw,
    )
    this.player.body.setVisible(false)

    this.applySettings(this.settings)
    this.audio.setEnabled(this.settings.audio)

    this.state.mode = GameMode.Menu
    this.menu.showMenu(this.state.bestTime)
    this.hud.hide()
    ;(globalThis as unknown as { ROOFTOP_FLOW: unknown }).ROOFTOP_FLOW = this.debugApi

    this.running = true
    this.lastTime = performance.now()
    this.frameHandle = requestAnimationFrame(this.frame)
  }

  /**
   * Small scripting surface used by the smoke test and handy in the console:
   * `ROOFTOP_FLOW.startRun()` plays without pointer lock, `ROOFTOP_FLOW.snapshot()`
   * reports where the runner is and what the movement system thinks it is doing.
   */
  get debugApi(): Record<string, unknown> {
    return {
      game: this,
      snapshot: () => {
        const st = this.player.state
        return {
          mode: this.state.mode,
          moveMode: st.mode,
          stateTag: this.player.parkour.stateTag,
          pos: { x: +st.pos.x.toFixed(2), y: +st.pos.y.toFixed(2), z: +st.pos.z.toFixed(2) },
          speed: +st.horizontalSpeed.toFixed(2),
          grounded: st.grounded,
          time: +this.state.time.toFixed(2),
          falls: this.state.falls,
          checkpoint: this.checkpoints.current,
          collisionBoxes: this.world.boxes.length,
          drawCalls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
        }
      },
      /** Starts a run without requesting pointer lock (headless friendly). */
      startRun: () => {
        this.audio.unlock()
        this.startRun()
        this.input.locked = true
      },
      look: (yaw: number, pitch = 0) => {
        this.player.camera.yaw = yaw
        this.player.camera.pitch = pitch
        this.player.camera.updateBasis()
      },
      teleport: (x: number, y: number, z: number, yaw = -Math.PI / 2) => {
        this.player.respawn(x, y, z, yaw)
      },
      setSetting: (key: string, value: number | boolean) => {
        ;(this.settings as unknown as Record<string, number | boolean>)[key] = value
        this.applySettings(this.settings)
      },
      hideUi: (hide: boolean) => {
        document.getElementById('hud')!.style.visibility = hide ? 'hidden' : ''
      },
      /** Detaches the camera from the runner — level layout inspection. */
      freeCam: (px: number, py: number, pz: number, tx: number, ty: number, tz: number) => {
        this.camOverride = { px, py, pz, tx, ty, tz }
      },
      clearFreeCam: () => {
        this.camOverride = null
      },
      world: this.world,
      player: this.player,
    }
  }

  private setupLights(): void {
    const sunDir = this.sky.sunDirection
    this.sunOffset.copy(sunDir).multiplyScalar(140)

    const sun = new THREE.DirectionalLight(0xfff4e2, 2.55)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    const cam = sun.shadow.camera
    cam.left = -54
    cam.right = 54
    cam.top = 54
    cam.bottom = -54
    cam.near = 30
    cam.far = 290
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.035
    sun.target.position.set(0, 0, 0)
    this.scene.add(sun, sun.target)
    this.sun = sun

    this.scene.add(new THREE.HemisphereLight(0xd8efff, 0x8d959c, 0.6))
    // A dim fill from the shadow side keeps white walls from going flat grey.
    const fill = new THREE.DirectionalLight(0xcfe2f2, 0.22)
    fill.position.set(-sunDir.x, 0.4, -sunDir.z).multiplyScalar(60)
    this.scene.add(fill)
  }

  // ======================================================================
  //  Settings / rendering configuration
  // ======================================================================

  private applySettings(s: Settings): void {
    this.audio.setEnabled(s.audio)
    this.hud.setFpsVisible(s.showFps)
    if (s.bloom && !this.composer) this.buildComposer()
    else if (!s.bloom && this.composer) this.destroyComposer()
  }

  private buildComposer(): void {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    const composer = new EffectComposer(this.renderer)
    composer.setSize(window.innerWidth, window.innerHeight)
    composer.addPass(new RenderPass(this.scene, this.camera))
    const bloom = new UnrealBloomPass(size, 0.22, 0.62, 0.95)
    composer.addPass(bloom)
    composer.addPass(new OutputPass())
    this.composer = composer
  }

  private destroyComposer(): void {
    this.composer?.dispose()
    this.composer = null
  }

  // ======================================================================
  //  Mode transitions
  // ======================================================================

  private beginPlay(kind: 'start' | 'resume'): void {
    this.audio.unlock()
    this.pendingLock = kind
    this.requestPointerLock()
  }

  private requestPointerLock(): void {
    try {
      const result = this.canvas.requestPointerLock() as unknown
      if (result && typeof (result as Promise<void>).catch === 'function') {
        ;(result as Promise<void>).catch(() => this.onPointerLockError())
      }
    } catch {
      this.onPointerLockError()
    }
  }

  private startRun(): void {
    this.checkpoints.reset()
    this.state.beginRun()
    const s = this.levelData.start
    this.player.respawn(s.x, s.y, s.z, s.yaw)
    this.player.body.setVisible(true)
    this.menu.hide()
    this.hud.show()
    this.hud.setTime(0)
    this.hud.toast('GO', 'reach the red gate')
    this.accumulator = 0
    this.activeHint = ''
  }

  private resumeRun(): void {
    this.state.mode = GameMode.Playing
    this.player.body.setVisible(true)
    this.menu.hide()
    this.hud.show()
    this.accumulator = 0
  }

  private pause(): void {
    if (this.state.mode !== GameMode.Playing) return
    this.state.mode = GameMode.Paused
    this.input.releaseAll()
    this.audio.slideStop()
    this.audio.setWind(0)
    this.hud.hide()
    this.menu.showPause(this.state.time)
  }

  private toMenu(): void {
    this.state.mode = GameMode.Menu
    this.input.releaseAll()
    this.audio.slideStop()
    this.audio.setWind(0)
    this.exitPointerLock()
    this.player.body.setVisible(false)
    this.hud.hide()
    this.menu.showMenu(this.state.bestTime)
  }

  private finishRun(): void {
    const record = this.state.complete()
    this.audio.finish()
    this.audio.slideStop()
    this.audio.setWind(0)
    this.input.releaseAll()
    this.exitPointerLock()
    this.player.body.setVisible(false)
    this.hud.hide()
    this.menu.showFinish(this.state.time, this.state.bestTime, this.state.falls, record)
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  // ======================================================================
  //  Events
  // ======================================================================

  private readonly onResize = (): void => {
    const w = window.innerWidth
    const h = window.innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    this.renderer.setSize(w, h)
    this.composer?.setSize(w, h)
  }

  private readonly onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas
    this.input.locked = locked
    if (locked) {
      if (this.pendingLock === 'start') this.startRun()
      else if (this.pendingLock === 'resume') this.resumeRun()
      this.pendingLock = null
      this.hud.setHint(this.activeHint)
    } else {
      this.input.releaseAll()
      if (this.state.mode === GameMode.Playing) this.pause()
    }
  }

  /**
   * Pointer lock can be refused (for example right after Escape). Start
   * anyway so the player is never stuck behind a dead button, and let a click
   * on the canvas pick the lock back up.
   */
  private readonly onPointerLockError = (): void => {
    if (!this.pendingLock) return
    const kind = this.pendingLock
    this.pendingLock = null
    if (kind === 'start') this.startRun()
    else this.resumeRun()
    this.hud.setHint('Click the screen to capture the mouse')
  }

  private readonly onCanvasPointerDown = (): void => {
    if (this.state.mode === GameMode.Playing && !this.input.locked) this.requestPointerLock()
  }

  private readonly onVisibility = (): void => {
    if (document.hidden && this.state.mode === GameMode.Playing) this.pause()
  }

  // ======================================================================
  //  Frame loop
  // ======================================================================

  private readonly frame = (now: number): void => {
    if (!this.running) return
    this.frameHandle = requestAnimationFrame(this.frame)

    const dt = Math.min(0.1, (now - this.lastTime) / 1000)
    this.lastTime = now

    if (this.state.mode === GameMode.Playing) {
      this.simulate(dt)
    } else {
      this.menuCamera(dt)
    }

    if (this.camOverride) {
      const c = this.camOverride
      this.camera.position.set(c.px, c.py, c.pz)
      this.camera.lookAt(c.tx, c.ty, c.tz)
    }
    this.sky.update(dt, this.camera.position)
    this.updateSun()
    this.hud.update(dt)
    this.render()
    this.input.endFrame()
  }

  private simulate(dt: number): void {
    const player = this.player
    const state = player.state

    player.beginFrame()

    this.accumulator += dt
    let steps = 0
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      player.fixedStep(this.world, FIXED_DT)
      this.accumulator -= FIXED_DT
      steps++
      this.consumeEvents()
    }
    if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0

    player.endFrame(dt, this.accumulator / FIXED_DT)
    this.state.tick(dt)

    // --- restart from checkpoint ---------------------------------------
    if (this.input.restartPressed) this.respawnAtCheckpoint(true)

    // --- falling off the roofs ------------------------------------------
    if (state.pos.y < this.levelData.killY) {
      this.state.falls++
      this.audio.fall()
      this.hud.flash()
      this.hud.toast('FELL', 'back to the last checkpoint')
      this.respawnAtCheckpoint(false)
    }

    // --- checkpoints ------------------------------------------------------
    const reached = this.checkpoints.update(state.pos)
    if (reached) {
      this.audio.checkpoint()
      this.hud.toast('CHECKPOINT', reached.name)
    }

    // --- finish -----------------------------------------------------------
    if (contains(this.levelData.finish, state.pos)) {
      this.finishRun()
      return
    }

    this.updateHud()
  }

  /** Turns simulation events into sound and camera feedback. */
  private consumeEvents(): void {
    const e = this.player.state.events
    const state = this.player.state
    if (e.jumped) this.audio.jump()
    if (e.landed > 3.5) {
      this.audio.land(e.landed)
      this.player.camera.impact(e.landed, this.settings.motion)
    }
    if (e.slideStart) this.audio.slideStart()
    if (e.slideEnd) this.audio.slideStop()
    if (e.wallStart || e.wallJump) this.audio.wallRun()
    if (e.vault || e.mantle) this.audio.vault()
    if (e.footstep) this.audio.footstep(state.horizontalSpeed)
    // Events are one-shot; clear them now that they have been dispatched.
    e.jumped = false
    e.landed = 0
    e.slideStart = false
    e.slideEnd = false
    e.wallStart = false
    e.wallJump = false
    e.vault = false
    e.mantle = false
    e.footstep = false
    e.bump = false
  }

  private updateHud(): void {
    const state = this.player.state
    const data = this.levelData
    this.hud.setTime(this.state.time)
    this.hud.setSpeed(state.horizontalSpeed, PHYS.sprintSpeed)
    this.hud.setSpeedVignette(this.player.camera.speedIntensity)
    this.hud.setStateTag(this.player.parkour.stateTag)
    this.hud.setFocus(state.mode === MoveMode.WallRun || state.mode === MoveMode.Slide)
    this.audio.setWind(state.horizontalSpeed)

    const progress = (state.pos.x - data.startX) / (data.finishX - data.startX)
    let sectionName = data.sections[0].name
    for (const s of data.sections) if (state.pos.x >= s.startX) sectionName = s.name
    this.hud.setSection(sectionName, progress)

    let hint = ''
    for (const zone of data.hints) {
      if (contains(zone.trigger, state.pos)) {
        hint = zone.text
        break
      }
    }
    this.activeHint = hint
    this.hud.setHint(hint)
  }

  private respawnAtCheckpoint(announce: boolean): void {
    const spawn = this.checkpoints.respawn
    this.audio.slideStop()
    this.player.respawn(spawn.x, spawn.y, spawn.z, spawn.yaw)
    this.accumulator = 0
    if (announce) this.hud.toast('RESET', 'last checkpoint')
  }

  /** Slow cinematic orbit over the starting rooftop behind the menus. */
  private menuCamera(dt: number): void {
    this.menuCamTime += dt
    const t = this.menuCamTime * 0.055
    const r = 30
    this.camera.position.set(
      4 + Math.sin(t) * r,
      10.5 + Math.sin(t * 0.7) * 2.2,
      Math.cos(t) * r,
    )
    this.camera.lookAt(7, 0.8, 0)
    this.camera.fov = this.settings.fov
    this.camera.updateProjectionMatrix()
  }

  private updateSun(): void {
    // Snap the shadow volume to a coarse grid so the map does not crawl.
    const p = this.camera.position
    this.lightCenter.set(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, Math.round(p.z * 2) / 2)
    this.sun.position.copy(this.lightCenter).add(this.sunOffset)
    this.sun.target.position.copy(this.lightCenter)
    this.sun.target.updateMatrixWorld()
  }

  private render(): void {
    if (this.composer) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
  }

  // ======================================================================

  dispose(): void {
    this.running = false
    cancelAnimationFrame(this.frameHandle)
    window.removeEventListener('resize', this.onResize)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    document.removeEventListener('pointerlockerror', this.onPointerLockError)
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown)
    this.input.dispose()
    this.audio.dispose()
    this.player?.dispose()
    this.level?.dispose()
    this.city?.dispose()
    this.sky?.dispose()
    this.mats.dispose()
    this.world.dispose()
    this.destroyComposer()
    this.renderer.dispose()
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}
