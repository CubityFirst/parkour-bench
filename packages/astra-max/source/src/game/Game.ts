import { Audio } from '../audio/Audio'
import { Input } from '../player/Input'
import { clamp, Player, STEP } from '../player/Player'
import { byId, Interface, type Screen } from '../ui/Interface'
import { Course } from '../world/Course'
import { Graphics } from './Graphics'
import { Run, type RunEvent } from './Run'

export class Game {
  private level = new Course()
  private canvas = byId<HTMLCanvasElement>('world')
  private audio = new Audio()
  private graphics = new Graphics(this.canvas, this.level)
  private player = new Player(this.level.collision, this.audio.play)
  private run = new Run(this.player, event => this.event(event))
  private ui = new Interface(this.level, this.audio, name => this.action(name))
  private screen: Screen = 'home'
  private previous: 'home' | 'pause' = 'home'
  private input: Input
  private locked = false
  private lastFrame = 0
  private budget = 0
  private raf = 0

  constructor() {
    this.input = new Input(this.canvas, (dx, dy) => {
      const sensitivity = this.ui.sensitivity * .00205
      this.player.yaw += dx * sensitivity
      this.player.pitch = clamp(this.player.pitch - dy * sensitivity, -1.484, 1.48)
    }, code => this.key(code), () => this.screen === 'run')

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === this.canvas) {
        if (this.screen !== 'run') { document.exitPointerLock(); return }
        this.locked = true
        byId('lock-help').hidden = true
      } else if (this.locked) {
        this.locked = false
        if (this.screen === 'run') this.change('pause')
      }
    })
    document.addEventListener('pointerlockerror', () => this.fallback())
    this.canvas.addEventListener('click', () => {
      if (!this.locked && this.screen === 'run') this.requestLock()
    })
    window.addEventListener('blur', () => {
      if (this.screen === 'run') this.change('pause')
    })
    this.change('home')
    this.graphics.draw(0, null, this.ui.reduced)
    byId('loading').classList.add('ready')
    this.raf = requestAnimationFrame(this.frame)
  }

  private requestLock() {
    byId('lock-help').hidden = true
    try {
      const attempt = this.canvas.requestPointerLock()
      if (attempt) void attempt.catch(() => this.fallback())
    } catch { this.fallback() }
  }

  private fallback() {
    if (this.screen === 'run' && !this.locked) byId('lock-help').hidden = false
  }

  private event(event: RunEvent) {
    this.audio.play(event)
    if (event === 'checkpoint') this.ui.flash('Checkpoint saved')
    if (event === 'fall') byId('fx').classList.add('fall')
    if (event === 'respawn') {
      this.graphics.view.reset()
      this.ui.clear()
      this.ui.flash(this.run.index ? 'Back at checkpoint' : 'Back at start', 1.1)
    }
    if (event === 'finish') {
      this.ui.result(this.run)
      this.change('finish')
    }
  }

  private key(code: string) {
    if (code === 'Escape' && (this.screen === 'controls' || this.screen === 'settings')) {
      this.change(this.previous)
    } else if (this.screen === 'run') {
      if (code === 'KeyR') this.run.retry()
      if (code === 'Escape' || code === 'KeyP') this.change('pause')
    }
  }

  private action(name: string) {
    if (name === 'start' || name === 'restart') {
      this.run.reset()
      this.ui.clear()
      this.graphics.view.reset()
      this.change('run')
    } else if (name === 'resume') this.change('run')
    else if (name === 'settings' || name === 'controls') this.change(name)
    else if (name === 'back') this.change(this.previous)
    else if (name === 'menu') {
      this.ui.clear()
      this.change('home')
    }
  }

  private change(screen: Screen) {
    this.screen = screen
    this.input.clear()
    this.budget = 0
    this.lastFrame = performance.now()
    if (screen === 'pause' || screen === 'home') this.previous = screen
    this.ui.show(screen, this.run)
    if (screen === 'run') {
      this.ui.draw(this.run, 0)
      this.requestLock()
    } else {
      this.audio.air(0)
      if (document.pointerLockElement === this.canvas) document.exitPointerLock()
    }
  }

  private frame = (now: number) => {
    const dt = clamp((now - this.lastFrame) / 1000, 0, .2)
    this.lastFrame = now
    if (this.screen === 'run') {
      this.budget += dt
      while (this.budget >= STEP && this.screen === 'run') {
        this.budget -= STEP
        this.run.tick(this.input.read())
      }
      this.ui.draw(this.run, dt)
      this.audio.air(this.run.complete ? 0 : this.player.speed)
    }
    const title = this.screen === 'home' ||
      (this.previous === 'home' && (this.screen === 'controls' || this.screen === 'settings'))
    // Interpolate the last two simulation samples at the actual display refresh rate.
    const alpha = this.screen === 'run' && !this.run.falling ? this.budget / STEP : 1
    const complete = this.screen === 'finish'
    this.graphics.draw(dt, title || complete ? null : this.player, this.ui.reduced, alpha, complete)
    this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.graphics.dispose()
    this.audio.dispose()
  }
}

