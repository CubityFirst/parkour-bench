import type { AudioManager } from './audio.ts'
import { STEP, clamp } from './player/runner.ts'
import { FirstPerson } from './player/camera.ts'
import { Keyboard } from './player/input.ts'
import { Session, type Event } from './session.ts'
import { Hud } from './ui/hud.ts'
import { Menu, prefs, store } from './ui/menu.ts'
import type { Stage } from './world/stage.ts'

export class Game {
  private hud = new Hud()
  private keyboard = new Keyboard()
  private view = new FirstPerson()
  private session: Session
  private pending: '' | 'new' | 'resume' = ''
  private frame = 0
  private last = 0
  private accumulator = 0
  private animationTime = 0
  private disposed = false
  private previous = { x: 0, y: 0, s: 0 }
  private rememberPosition() {
    const p = this.session.player
    this.previous.x = p.x
    this.previous.y = p.y
    this.previous.s = p.s
  }
  constructor(
    private canvas: HTMLCanvasElement,
    private stage: Stage,
    private menu: Menu,
    private sound: AudioManager,
    private best: number,
  ) {
    this.session = new Session(
      (type, v) => sound.play(type, v),
      (event) => this.onEvent(event),
    )
  }
  private onEvent(event: Event) {
    if (event === 'finish') {
      const final = this.session.time
      const record = !this.best || final < this.best
      if (record) {
        this.best = final
        store('best', String(final))
      }
      this.sound.play('finish')
      this.menu.show('finished', this.best, final, record)
      this.release()
    } else if (event === 'checkpoint') {
      this.sound.play('checkpoint')
      this.hud.section(this.session.checkpoint)
      this.hud.announce('Checkpoint saved', this.session.time)
    } else {
      this.view.reset()
      this.rememberPosition()
      this.hud.flash()
      this.hud.announce(
        this.session.checkpoint ? 'Back at checkpoint' : 'Back at start',
        this.session.time,
        1,
      )
      this.sound.play('reset')
    }
  }
  private release() {
    this.keyboard.clear()
    this.sound.wind(0)
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }
  private begin() {
    if (!this.pending) return
    if (this.pending === 'new') {
      this.session.start()
      this.hud.section(0)
      this.view.reset()
      this.sound.play('start')
      this.hud.announce('First light', 0, 1.45)
    }
    this.pending = ''
    this.last = performance.now()
    this.accumulator = 0
    this.rememberPosition()
    this.menu.show('playing', this.best)
    this.hud.update(this.session.player, this.session.time)
  }
  private pause() {
    if (this.menu.screen !== 'playing') return
    this.menu.show('paused', this.best, this.session.time, false, this.session.player.s)
    this.release()
  }
  private lockFailed = () => {
    if (!this.pending) return
    this.pending = ''
    this.menu.message(
      'Mouse capture was blocked. Click again, or open the game in a desktop browser tab.',
    )
  }
  action(name: string) {
    if (name === 'menu') {
      this.menu.show('menu', this.best)
      this.release()
    } else if (name === 'go' || name === 'retry') {
      this.pending = name === 'retry' || this.menu.screen !== 'paused' ? 'new' : 'resume'
      this.sound.start()
      try {
        const request = this.canvas.requestPointerLock()
        request?.catch(this.lockFailed)
      } catch {
        this.lockFailed()
      }
    }
  }
  private onKey = (e: KeyboardEvent) => {
    if (this.menu.screen === 'playing') {
      if (e.code === 'Escape') this.pause()
      else if (e.code === 'KeyR' && !e.repeat) this.session.respawn()
      else this.keyboard.down(e)
    } else if (e.code === 'Escape' && this.menu.inSubmenu) this.menu.back()
    else if (
      e.code === 'Enter' &&
      !e.repeat &&
      !this.menu.inSubmenu &&
      !(e.target instanceof HTMLButtonElement)
    )
      this.action('go')
  }
  run() {
    window.addEventListener('keydown', this.onKey)
    window.addEventListener('keyup', (e) => this.keyboard.up(e))
    document.addEventListener('pointerlockerror', this.lockFailed)
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === this.canvas) this.begin()
      else this.pause()
    })
    document.addEventListener('mousemove', (e) => {
      if (this.menu.screen !== 'playing') return
      const p = this.session.player,
        scale = 0.00205 * prefs.sensitivity
      p.yaw += e.movementX * scale
      p.pitch = clamp(p.pitch - e.movementY * scale, -1.46, 1.46)
    })
    window.addEventListener('blur', () => this.pause())
    window.addEventListener('resize', () => this.stage.resize())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause()
    })
    window.addEventListener('pagehide', (event) => {
      if (event.persisted) return
      this.disposed = true
      cancelAnimationFrame(this.frame)
      this.view.body.dispose()
      this.stage.dispose()
      this.sound.dispose()
    })
    this.frame = requestAnimationFrame(this.loop)
  }
  private loop = (now: number) => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.loop)
    const screen = this.menu.screen
    // The title and pause views only animate fabric and the idle camera.
    if (screen !== 'playing' && now - this.last < 1000 / 30) return
    const dt = Math.max(0, Math.min(0.2, (now - this.last) * 0.001))
    this.last = now
    this.animationTime += dt
    const p = this.session.player
    if (screen === 'playing') {
      this.accumulator += dt
      while (this.accumulator >= STEP && !this.session.finished) {
        this.rememberPosition()
        this.session.update(this.keyboard.sample())
        this.accumulator -= STEP
      }
      this.hud.update(p, this.session.time)
      this.view.update(this.stage.camera, p, dt, prefs.reduced)
      // Interpolate translation between simulation ticks, keeping the latest mouse aim.
      const remaining = 1 - this.accumulator / STEP
      const position = this.stage.camera.position
      position.x += (this.previous.x - p.x) * remaining
      position.y += (this.previous.y - p.y) * remaining
      position.z += (p.s - this.previous.s) * remaining
      if (!this.session.finished) this.sound.wind(p.speed + Math.max(0, -p.vy) * 0.42)
    } else if (screen === 'menu') this.stage.vista(prefs.reduced ? 0 : this.animationTime)
    if (screen === 'finished') this.stage.finishVista()
    this.stage.draw(this.animationTime)
    if (screen === 'playing') this.view.body.draw(this.stage.renderer, p, dt, prefs.reduced)
  }
}
