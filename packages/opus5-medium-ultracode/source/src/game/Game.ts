/**
 * Game
 * ----
 * Owns the renderer, the scene, the fixed-timestep loop and the glue between
 * the player, the level, the HUD and the audio.
 *
 * The simulation runs at a fixed 120 Hz regardless of display refresh rate;
 * rendering interpolates nothing because the camera is driven from the
 * post-step player position, which at 120 Hz is visually indistinguishable
 * from interpolating and keeps the code far simpler.
 */

import * as THREE from 'three'
import { Input } from './Input'
import { GameState, type Settings } from './GameState'
import { Level } from '../world/Level'
import { CityGenerator } from '../world/CityGenerator'
import { Checkpoints } from '../world/Checkpoints'
import { Materials, makeSkyDome, makeSkyEnvironment } from '../world/Materials'
import { PlayerController } from '../player/PlayerController'
import { FirstPersonCamera } from '../player/FirstPersonCamera'
import { PlayerBody } from '../player/PlayerBody'
import { MOVE } from '../player/PlayerPhysics'
import { AudioManager } from '../audio/AudioManager'
import { HUD } from '../ui/HUD'
import { Menu } from '../ui/Menu'
import type { AABB } from '../world/CollisionWorld'

const FIXED_DT = 1 / 120
const MAX_STEPS = 6

interface HintZone {
  minX: number; maxX: number
  html: string
  shown: boolean
}

export class Game {
  readonly state = new GameState()
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private fpCamera: FirstPersonCamera
  private sun: THREE.DirectionalLight
  private materials: Materials
  private level: Level
  private city: CityGenerator
  private checkpoints: Checkpoints
  private player: PlayerController
  private body: PlayerBody
  private audio = new AudioManager()
  private input = new Input()
  private hud = new HUD()
  private menu: Menu
  private skyEnv: THREE.Texture
  private skyDome: THREE.Mesh

  private accumulator = 0
  private lastFrame = 0
  private rafId = 0
  private running = false
  private playerBounds: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 }
  private hintZones: HintZone[]
  private pointerLockSupported: boolean
  private resumeTimer = 0

  constructor(private canvas: HTMLCanvasElement) {
    // ---- renderer -------------------------------------------------------
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.setSize(window.innerWidth, window.innerHeight, false)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.04
    this.renderer.shadowMap.enabled = this.state.settings.shadows
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    // ---- scene ----------------------------------------------------------
    this.scene.background = new THREE.Color(0xcfe3f2)
    this.scene.fog = new THREE.Fog(0xd5e6f4, 160, 1250)
    this.skyDome = makeSkyDome()
    this.scene.add(this.skyDome)
    this.skyEnv = makeSkyEnvironment(this.renderer)
    this.scene.environment = this.skyEnv

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.06, 4000)
    this.fpCamera = new FirstPersonCamera(this.camera)
    this.scene.add(this.camera)

    // ---- light ----------------------------------------------------------
    const hemi = new THREE.HemisphereLight(0xdcecfb, 0x9aa5ae, 1.25)
    this.scene.add(hemi)
    this.sun = new THREE.DirectionalLight(0xfff6e8, 2.5)
    this.sun.position.set(-70, 110, 60)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 320
    const S = 54
    this.sun.shadow.camera.left = -S
    this.sun.shadow.camera.right = S
    this.sun.shadow.camera.top = S
    this.sun.shadow.camera.bottom = -S
    this.sun.shadow.bias = -0.0009
    this.sun.shadow.normalBias = 0.035
    this.scene.add(this.sun)
    this.scene.add(this.sun.target)
    this.scene.add(new THREE.AmbientLight(0xe8f2fb, 0.38))

    // ---- world ----------------------------------------------------------
    this.materials = new Materials()
    this.level = new Level(this.materials)
    this.scene.add(this.level.group)
    this.city = new CityGenerator(this.materials)
    this.scene.add(this.city.group)
    this.checkpoints = new Checkpoints(this.level)

    // ---- player ---------------------------------------------------------
    this.player = new PlayerController(this.level.world, {
      onFootstep: (s) => this.audio.footstep(s),
      onJump: () => { this.audio.jump(); this.fpCamera.takeoff() },
      onLand: (i) => { this.audio.land(i); this.fpCamera.impact(i) },
      onSlideStart: () => this.audio.slideStart(),
      onSlideEnd: () => this.audio.slideEnd(),
      onWallRun: () => this.audio.wallRun(),
      onWallJump: () => this.audio.wallJump(),
      onVault: () => { this.audio.vault(); this.fpCamera.lurch(0.16) },
    })
    this.body = new PlayerBody()
    this.camera.add(this.body.group)

    // ---- ui -------------------------------------------------------------
    this.menu = new Menu(this.state.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => { this.respawn(false); this.resume() },
      onRestartRun: () => this.startRun(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChanged: (s) => this.applySettings(s),
      onAnyClick: () => this.audio.init(),
    })

    this.hintZones = buildHintZones()
    this.pointerLockSupported = typeof this.canvas.requestPointerLock === 'function'

    this.applySettings(this.state.settings)
    this.bindEvents()
    this.resetToSpawn()
    this.menu.hideLoading()
    this.menu.showMenu(this.state.bestTime)
    this.start()
  }

  // ======================================================================
  // Lifecycle
  // ======================================================================

  private bindEvents(): void {
    this.input.attach()
    window.addEventListener('resize', this.onResize)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    document.addEventListener('pointerlockerror', this.onPointerLockError)
    this.canvas.addEventListener('click', this.onCanvasClick)
    document.getElementById('resume-prompt')?.addEventListener('click', this.onCanvasClick)
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  private onResize = (): void => {
    const w = window.innerWidth, h = window.innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.setSize(w, h, false)
  }

  private onVisibility = (): void => {
    if (document.hidden && this.state.screen === 'playing') this.pauseGame()
  }

  private onCanvasClick = (): void => {
    this.audio.init()
    if (this.state.screen === 'playing' && !this.isPointerLocked) this.requestLock()
  }

  private get isPointerLocked(): boolean {
    return document.pointerLockElement === this.canvas
  }

  private requestLock(): void {
    if (!this.pointerLockSupported) { this.input.enabled = true; return }
    try {
      const result = this.canvas.requestPointerLock() as unknown
      if (result && typeof (result as Promise<void>).catch === 'function') {
        ;(result as Promise<void>).catch(() => { /* user gesture required */ })
      }
    } catch { /* ignore */ }
  }

  private onPointerLockChange = (): void => {
    if (this.isPointerLocked) {
      this.input.enabled = true
      this.menu.hideResumePrompt()
      if (this.state.screen === 'paused') this.resumeInternal()
    } else {
      this.input.enabled = false
      this.input.releaseAll()
      if (this.state.screen === 'playing') this.pauseGame()
    }
  }

  private onPointerLockError = (): void => {
    // Pointer lock can legitimately fail (no user gesture yet, or a browser
    // cooldown right after Escape). The game stays playable with the keyboard;
    // the prompt invites the click that will grant the lock.
    this.input.enabled = true
    if (this.state.screen === 'playing') this.menu.showResumePrompt()
  }

  start(): void {
    if (this.running) return
    this.running = true
    this.lastFrame = performance.now()
    this.rafId = requestAnimationFrame(this.frame)
  }

  stop(): void {
    this.running = false
    cancelAnimationFrame(this.rafId)
  }

  // ======================================================================
  // Screens
  // ======================================================================

  startRun(): void {
    this.audio.init()
    this.menu.hideMenu()
    this.menu.hidePause()
    this.menu.hideFinish()
    this.hud.show()
    this.checkpoints.reset()
    this.resetToSpawn()
    this.state.startRun()
    for (const z of this.hintZones) z.shown = false
    this.input.releaseAll()
    this.hud.setSection(this.checkpoints.name)
    this.hud.toastMessage('GO')
    this.input.enabled = true
    this.requestLock()
  }

  /**
   * Falling is detected relative to the active checkpoint rather than a single
   * world plane, so a mistake costs about a second instead of a long drop.
   */
  private updateKillPlane(y: number): void {
    this.player.killY = Math.max(this.level.killY, y - 11)
  }

  private resetToSpawn(): void {
    const s = this.level.spawn
    this.player.respawn(s.x, s.y, s.z, s.yaw)
    this.updateKillPlane(s.y)
    this.fpCamera.reset(s.yaw)
    this.syncCamera(0)
  }

  private respawn(countFall: boolean): void {
    const pose = this.checkpoints.respawn
    this.player.respawn(pose.x, pose.y, pose.z, pose.yaw)
    this.updateKillPlane(pose.y)
    this.fpCamera.reset(pose.yaw)
    if (countFall) {
      this.state.falls++
      this.hud.flashDamage()
      this.audio.respawn()
      this.hud.toastMessage('RESPAWN')
    }
    this.audio.slideEnd()
    this.syncCamera(0)
  }

  pauseGame(): void {
    if (this.state.screen !== 'playing') return
    if (this.resumeTimer !== 0) { window.clearTimeout(this.resumeTimer); this.resumeTimer = 0 }
    this.state.screen = 'paused'
    this.input.releaseAll()
    this.audio.slideEnd()
    this.audio.updateWind(0, false)
    this.menu.showPause(this.state.time)
    if (this.isPointerLocked) document.exitPointerLock()
  }

  resume(): void {
    if (this.state.screen !== 'paused') return
    if (this.pointerLockSupported) {
      this.requestLock()
      // If the lock is refused we still resume — see onPointerLockError.
      // The handle is kept so a second pause inside the window cannot be
      // undone by a stale timer.
      if (this.resumeTimer !== 0) window.clearTimeout(this.resumeTimer)
      this.resumeTimer = window.setTimeout(() => {
        this.resumeTimer = 0
        if (this.state.screen === 'paused') this.resumeInternal()
      }, 350)
    } else {
      this.resumeInternal()
    }
  }

  private resumeInternal(): void {
    if (this.state.screen !== 'paused') return
    if (this.resumeTimer !== 0) { window.clearTimeout(this.resumeTimer); this.resumeTimer = 0 }
    // Anything typed while the pause overlay was up is not a game input.
    this.input.releaseAll()
    this.menu.hidePause()
    this.menu.hideResumePrompt()
    this.state.screen = 'playing'
    this.input.enabled = true
    this.lastFrame = performance.now()
    this.accumulator = 0
  }

  private quitToMenu(): void {
    this.state.screen = 'menu'
    this.state.running = false
    this.input.releaseAll()
    this.input.enabled = false
    this.audio.slideEnd()
    this.hud.hide()
    this.menu.hidePause()
    this.menu.hideFinish()
    this.menu.showMenu(this.state.bestTime)
    this.checkpoints.reset()
    this.resetToSpawn()
    if (this.isPointerLocked) document.exitPointerLock()
  }

  private finishRun(): void {
    if (this.state.screen !== 'playing') return
    const isBest = this.state.finishRun()
    this.audio.finish()
    this.audio.slideEnd()
    this.hud.hide()
    this.menu.showFinish(
      this.state.time, this.state.bestTime, isBest, this.state.falls,
      this.level.routeEndX - this.level.routeStartX,
    )
    this.input.releaseAll()
    if (this.isPointerLocked) document.exitPointerLock()
  }

  applySettings(s: Settings): void {
    this.state.settings = s
    this.fpCamera.sensitivity = s.sensitivity
    this.fpCamera.invertY = s.invertY
    this.fpCamera.motionScale = s.reduceMotion ? 0.25 : 1
    this.body.setVisible(s.showHands)
    this.audio.volume = s.volume
    if (this.renderer.shadowMap.enabled !== s.shadows) {
      this.renderer.shadowMap.enabled = s.shadows
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh && m.material) {
          const mats = Array.isArray(m.material) ? m.material : [m.material]
          for (const mat of mats) mat.needsUpdate = true
        }
      })
    }
    this.state.saveSettings()
  }

  // ======================================================================
  // Loop
  // ======================================================================

  private frame = (now: number): void => {
    this.rafId = requestAnimationFrame(this.frame)
    let elapsed = (now - this.lastFrame) / 1000
    this.lastFrame = now
    if (!Number.isFinite(elapsed) || elapsed < 0) elapsed = 0
    // A long stall (tab switch, GC) must not be simulated all at once.
    if (elapsed > 0.25) elapsed = 0.25

    if (this.state.screen === 'playing') {
      this.simulate(elapsed)
    } else {
      // Keep the camera alive so menus sit over a settled scene.
      this.syncCamera(elapsed)
    }

    this.hud.update(elapsed)
    this.renderer.render(this.scene, this.camera)
  }

  private simulate(elapsed: number, maxSteps = MAX_STEPS): void {
    // --- mouse look, once per frame -------------------------------------
    const [mdx, mdy] = this.input.consumeMouse()
    if (this.input.enabled) this.fpCamera.look(mdx, mdy)

    // --- global keys -----------------------------------------------------
    // consumePress, not wasPressed: on a 144 Hz display a frame can be shorter
    // than one 120 Hz step, so the pressed set must survive to the next frame
    // rather than being cleared unread.
    if (this.input.consumePress('Escape')) { this.pauseGame(); this.input.clearPressed(); return }
    if (this.input.consumePress('KeyR')) this.respawn(false)

    // --- fixed-step simulation -------------------------------------------
    this.accumulator += elapsed
    let steps = 0
    while (this.accumulator >= FIXED_DT && steps < maxSteps) {
      this.player.update(FIXED_DT, this.input, this.fpCamera.yaw)
      this.state.tick(FIXED_DT)
      this.accumulator -= FIXED_DT
      steps++
      // Triggers are tested every step, not every frame, so a fast player can
      // never skip over a checkpoint or the finish line on a slow machine.
      if (!this.testTriggers()) return
      if (this.player.fell) { this.respawn(true); break }
      this.input.clearPressed()
    }
    if (steps >= maxSteps) this.accumulator = 0
    // Only drop unread presses once the simulation has actually had a chance
    // to see them; otherwise a jump on a sub-step-length frame is lost.
    if (steps > 0) this.input.clearPressed()

    // --- presentation ------------------------------------------------------
    const p = this.player.phys
    this.updateHints(p.x)
    this.syncCamera(elapsed)
    this.hud.setTime(this.state.time)
    this.hud.setSpeed(p.speed)
    this.hud.setState(this.player.state)
    this.hud.setCrosshairActive(this.player.state === 'wallrun')
    this.audio.updateWind(p.speed, !p.grounded)
  }

  /** Returns false if the run ended (finish line crossed). */
  private testTriggers(): boolean {
    const p = this.player.phys
    p.boundsAt(p.x, p.y, p.z, p.height, this.playerBounds)

    const cp = this.checkpoints.test(this.playerBounds)
    if (cp) {
      this.state.checkpointsHit++
      this.audio.checkpoint()
      this.hud.toastMessage('CHECKPOINT')
      this.hud.setSection(cp.name)
      this.updateKillPlane(cp.y)
    }

    if (overlaps(this.playerBounds, this.level.finishTrigger)) {
      this.finishRun()
      return false
    }
    return true
  }

  private syncCamera(dt: number): void {
    const p = this.player.phys
    const it = this.player.intent
    this.fpCamera.update(dt, {
      x: p.x, y: p.y, z: p.z,
      eyeHeight: this.player.eyeHeight,
      speed: p.speed,
      grounded: p.grounded,
      moving: it.wishX !== 0 || it.wishZ !== 0,
      strafe: it.strafe,
      wallSide: this.player.wallSide,
      sprinting: it.sprint,
    })
    this.body.update(dt, {
      speed: p.speed,
      grounded: p.grounded,
      sprinting: it.sprint,
      wallSide: this.player.wallSide,
      scripted: this.player.parkour.scriptedKind,
      scriptedT: this.player.parkour.scriptedProgress,
      pitch: this.fpCamera.pitch,
      motionScale: this.fpCamera.motionScale,
    })

    // Keep the shadow frustum centred ahead of the player.
    this.sun.target.position.set(p.x, p.y, p.z)
    this.sun.position.set(p.x - 70, p.y + 110, p.z + 60)
    this.sun.target.updateMatrixWorld()
  }

  private updateHints(x: number): void {
    for (const z of this.hintZones) {
      if (!z.shown && x >= z.minX && x <= z.maxX) {
        z.shown = true
        this.hud.setHint(z.html, 4.5)
      }
    }
  }

  dispose(): void {
    this.stop()
    this.input.detach()
    window.removeEventListener('resize', this.onResize)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    document.removeEventListener('pointerlockerror', this.onPointerLockError)
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.canvas.removeEventListener('click', this.onCanvasClick)
    this.audio.dispose()
    this.level.dispose()
    this.city.dispose()
    this.body.dispose()
    this.materials.dispose()
    this.skyDome.geometry.dispose()
    ;(this.skyDome.material as THREE.Material).dispose()
    this.skyEnv.dispose()
    this.renderer.dispose()
  }

  // --- debug / automated-test surface -----------------------------------
  get debug() {
    return {
      player: this.player,
      level: this.level,
      state: this.state,
      checkpoints: this.checkpoints,
      camera: this.fpCamera,
      teleport: (x: number, y: number, z: number) => {
        this.player.respawn(x, y, z, this.fpCamera.yaw)
      },
      moveConstants: MOVE,
      /**
       * Advance the simulation by `seconds` of game time in one go, bypassing
       * the per-frame step cap. Used by the headless test harness so a full
       * playthrough does not have to run at the software renderer's frame
       * rate; gameplay itself never calls this.
       */
      advance: (seconds: number) => {
        if (this.state.screen !== 'playing') return
        this.simulate(seconds, Math.ceil(seconds / FIXED_DT) + 2)
      },
    }
  }
}

function overlaps(a: AABB, b: AABB): boolean {
  return (
    a.maxX > b.minX && a.minX < b.maxX &&
    a.maxY > b.minY && a.minY < b.maxY &&
    a.maxZ > b.minZ && a.minZ < b.maxZ
  )
}

function buildHintZones(): HintZone[] {
  const k = (s: string) => `<kbd>${s}</kbd>`
  return [
    { minX: -8, maxX: 2, html: `${k('W')}${k('A')}${k('S')}${k('D')} MOVE &nbsp;·&nbsp; ${k('SHIFT')} SPRINT`, shown: false },
    { minX: 8, maxX: 12, html: `${k('E')} VAULT &nbsp;·&nbsp; or just sprint into it`, shown: false },
    { minX: 21, maxX: 25, html: `${k('C')} SLIDE UNDER THE DUCT`, shown: false },
    { minX: 38, maxX: 43, html: `SPRINT &nbsp;+&nbsp; ${k('SPACE')} TO CLEAR THE GAP`, shown: false },
    { minX: 134, maxX: 140, html: `CHAIN YOUR SLIDES — KEEP THE SPEED`, shown: false },
    { minX: 178, maxX: 184, html: `RUN ALONG THE <b class="accent">RED WALL</b> &nbsp;·&nbsp; ${k('SPACE')} TO JUMP OFF`, shown: false },
    { minX: 240, maxX: 246, html: `WALL ON YOUR LEFT THIS TIME`, shown: false },
    { minX: 292, maxX: 300, html: `FINAL SPRINT — DON'T BRAKE`, shown: false },
    { minX: 404, maxX: 410, html: `THIRD WALL &nbsp;·&nbsp; TAKE THE RIGHT-HAND LEDGE`, shown: false },
    { minX: 560, maxX: 566, html: `LAST TWO ROOFS`, shown: false },
  ]
}
