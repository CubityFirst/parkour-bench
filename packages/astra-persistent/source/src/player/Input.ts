export interface MoveInput {
  forward: number
  right: number
  sprint: boolean
  jump: boolean
  jumpPressed: boolean
  slide: boolean
  slidePressed: boolean
  vault: boolean
}

export function neutralInput(): MoveInput {
  return {
    forward: 0, right: 0, sprint: false, jump: false, jumpPressed: false,
    slide: false, slidePressed: false, vault: false,
  }
}

interface InputActions {
  pause(): void
  look(x: number, y: number): void
  respawn(): void
  onLockChange(locked: boolean): void
}

const usedKeys = [
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'KeyR', 'KeyC', 'ShiftLeft',
  'ShiftRight', 'ControlLeft', 'ControlRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]

export class Input {
  private down = new Set<string>()
  private pressed = new Set<string>()
  private active = false
  private wasLocked = false
  private abort = new AbortController()

  constructor(private canvas: HTMLCanvasElement, private actions: InputActions) {
    const options = { signal: this.abort.signal }
    window.addEventListener('keydown', e => {
      if (!this.active || e.defaultPrevented) return
      if (e.code === 'Escape') {
        e.preventDefault()
        if (!e.repeat) actions.pause()
        return
      }
      if (!usedKeys.includes(e.code) || e.metaKey || e.altKey) return
      e.preventDefault()
      if (e.repeat || this.down.has(e.code)) return
      if (e.code === 'KeyR') {
        actions.respawn()
        return
      }
      this.pressed.add(e.code)
      this.down.add(e.code)
    }, options)
    window.addEventListener('keyup', e => this.down.delete(e.code), options)
    document.addEventListener('mousemove', e => {
      if (!this.active || (!this.locked && !(e.buttons & 1))) return
      actions.look(e.movementX, e.movementY)
    }, options)
    canvas.addEventListener('click', () => {
      if (this.active && !this.locked) this.requestLock()
    }, options)
    document.addEventListener('pointerlockchange', () => {
      if (!this.active) {
        if (this.locked) document.exitPointerLock()
        return
      }
      if (this.wasLocked && !this.locked) actions.pause()
      this.wasLocked = this.locked
      actions.onLockChange(this.locked)
    }, options)
    window.addEventListener('blur', () => { if (this.active) actions.pause() }, options)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.active) actions.pause()
    }, options)
  }

  get locked() { return document.pointerLockElement === this.canvas }

  private requestLock() {
    // Embedded browsers sometimes disallow pointer lock. Drag-look and arrows remain usable.
    try {
      this.canvas.requestPointerLock()?.catch(() => this.actions.onLockChange(false))
    } catch {
      this.actions.onLockChange(false)
    }
  }

  start() {
    this.active = true
    this.wasLocked = this.locked
    this.actions.onLockChange(this.locked)
    if (!this.locked) this.requestLock()
  }

  stop() {
    this.active = false
    this.wasLocked = false
    this.clear()
    if (this.locked) document.exitPointerLock()
  }

  clear() {
    this.pressed.clear()
    this.down.clear()
  }

  sample(dt: number): MoveInput {
    const held = (code: string) => this.down.has(code)
    const edge = (code: string) => this.pressed.has(code)
    const axis = (pos: string, neg: string) => Number(held(pos)) - Number(held(neg))
    const dx = axis('ArrowRight', 'ArrowLeft')
    const dy = axis('ArrowDown', 'ArrowUp')
    if (dx || dy) this.actions.look(dx * dt * 960, dy * dt * 760)
    const input: MoveInput = {
      forward: axis('KeyW', 'KeyS'),
      right: axis('KeyD', 'KeyA'),
      sprint: held('ShiftLeft') || held('ShiftRight'),
      jump: held('Space'),
      jumpPressed: edge('Space'),
      slide: held('ControlLeft') || held('ControlRight') || held('KeyC'),
      slidePressed: edge('ControlLeft') || edge('ControlRight') || edge('KeyC'),
      vault: edge('KeyE') || held('KeyE'),
    }
    this.pressed.clear()
    return input
  }

  dispose() {
    this.stop()
    this.abort.abort()
  }
}
