import { AudioManager } from '../audio/AudioManager'
import { Input } from '../player/Input'
import { FirstPersonCamera } from '../player/FirstPersonCamera'
import { Renderer } from '../render/Renderer'
import { RunnerBody } from '../render/RunnerBody'
import { Environment } from '../render/Environment'
import { HUD } from '../ui/HUD'
import { Menu, type Screen } from '../ui/Menu'
import { Level } from '../world/Level'
import { FixedClock } from './FixedClock'
import { Run, type RunEvent } from './Run'
import { loadPreferences, savePreferences } from './Preferences'

export class Game {
  private view: Renderer
  private model = new RunnerBody()
  private environment: Environment
  private camera: FirstPersonCamera
  private input: Input
  private audio = new AudioManager()
  private settings = loadPreferences()
  private run: Run
  private clock = new FixedClock()
  private hud: HUD
  private menu: Menu
  private mode: Screen | 'playing' = 'home'
  private previous = 0
  private lastMenuFrame = -Infinity
  private sceneTime = 0
  private dirty = true

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.view = new Renderer(canvas)
    const level = new Level()
    this.environment = new Environment(this.view.scene, level)
    this.environment.sky.loaded = () => { this.dirty = true }
    this.run = new Run(level, event => this.handleRunEvent(event), (event, intensity) => {
      this.camera.react(event, intensity)
      this.audio.move(event, intensity)
    })
    this.camera = new FirstPersonCamera(this.view.camera, this.run.player)
    this.hud = new HUD(ui, () => this.pause())
    this.menu = new Menu(ui, this.settings, {
      command: command => {
        switch (command) {
          case 'start':
            this.run.restart()
            this.camera.reset()
            this.model.reset()
            this.play(true)
            break
          case 'retry':
            this.run.respawn()
            this.play(false)
            break
          case 'resume': this.play(false); break
          case 'quit': this.openMenu('home'); break
        }
      },
      change: () => {
        this.applySettings()
        savePreferences(this.settings)
      },
      sound: () => this.audio.click(),
    })
    this.input = new Input(canvas, {
      pause: () => this.pause(),
      look: (x, y) => this.run.player.look(x, y, this.settings.sensitivity),
      respawn: () => this.run.respawn(),
      onLockChange: locked => this.hud.lock(locked),
    })
    this.applySettings()
    this.openMenu('home')
    window.addEventListener('resize', this.resize)
    canvas.addEventListener('webglcontextlost', this.graphicsLost)
    canvas.addEventListener('webglcontextrestored', this.graphicsRestored)
    this.view.gl.setAnimationLoop(this.frame)
  }

  private applySettings() {
    this.camera.reduced = this.settings.reduced
    this.audio.setVolume(this.settings.muted ? 0 : this.settings.volume)
    this.dirty = true
  }

  private resize = () => {
    this.view.resize()
    this.dirty = true
  }

  private graphicsLost = (event: Event) => {
    event.preventDefault()
    this.pause()
    this.menu.interrupted = true
  }

  private graphicsRestored = () => {
    this.menu.interrupted = false
    this.view.gl.shadowMap.needsUpdate = true
    this.resize()
  }

  private play(reset: boolean) {
    this.mode = 'playing'
    this.view.running(true)
    this.hud.show(reset)
    this.hud.update(this.run)
    this.menu.hide()
    this.clock.reset()
    this.previous = performance.now()
    this.input.start()
    this.audio.start()
    this.dirty = true
  }

  private pause() {
    if (this.mode === 'playing') this.openMenu('paused')
  }

  private openMenu(screen: Screen, record = false) {
    this.mode = screen
    this.view.running(false)
    this.input.stop()
    this.audio.quiet()
    this.hud.hide()
    this.menu.show(screen, this.run.elapsed, record)
    this.dirty = true
  }

  private handleRunEvent(event: RunEvent) {
    switch (event) {
      case 'checkpoint':
        this.audio.checkpoint()
        this.hud.notify('Checkpoint saved', this.run.elapsed)
        break
      case 'fall':
        this.hud.falling(true)
        break
      case 'respawn':
        this.camera.reset()
        this.model.reset()
        this.dirty = true
        this.hud.falling(false)
        this.hud.notify('Checkpoint reset', this.run.elapsed, false)
        break
      case 'finish': {
        const record = this.settings.best === null || this.run.elapsed < this.settings.best
        if (record) {
          this.settings.best = this.run.elapsed
          savePreferences(this.settings)
        }
        this.audio.finish()
        this.openMenu('complete', record)
        break
      }
    }
  }

  private frame = (timestamp: number) => {
    const dt = Math.max(0, (timestamp - this.previous) * 0.001)
    this.previous = timestamp
    if (document.hidden || this.menu.interrupted) return
    const cam = this.view.camera
    if (this.mode === 'playing') {
      const alpha = this.clock.advance(dt, step => this.run.step(step, this.input.sample(step)))
      const player = this.run.player
      this.sceneTime += Math.min(dt, 0.15)
      this.camera.update(Math.min(dt, 0.15), alpha)
      if (!this.run.complete) {
        this.audio.motion(player.speed, player.sliding, -player.body.velocity.y)
        this.hud.update(this.run)
        if (!this.view.prepareFrame(dt, this.dirty)) return
      }
    } else if (this.mode === 'home') {
      if (!this.dirty && (this.settings.reduced || this.view.slow || timestamp - this.lastMenuFrame < 32)) return
      this.sceneTime = timestamp * 0.001
      this.lastMenuFrame = timestamp
      this.environment.vista(cam, this.settings.reduced ? 0 : this.sceneTime)
    } else if (!this.dirty) return
    if (this.mode === 'complete') this.environment.finishView(cam)
    this.dirty = false
    this.environment.update(this.sceneTime, cam)
    this.view.render()
    if (this.mode === 'playing') this.model.render(this.view.gl, cam, this.run.player, Math.min(dt, 0.15), this.settings.reduced)
  }

  dispose() {
    this.view.gl.setAnimationLoop(null)
    window.removeEventListener('resize', this.resize)
    this.view.gl.domElement.removeEventListener('webglcontextlost', this.graphicsLost)
    this.view.gl.domElement.removeEventListener('webglcontextrestored', this.graphicsRestored)
    this.menu.dispose()
    this.hud.dispose()
    this.input.dispose()
    this.audio.dispose()
    this.environment.dispose()
    this.model.dispose()
    this.view.dispose()
  }
}
