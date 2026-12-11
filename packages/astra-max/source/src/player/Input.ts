export interface Command {
  forward: number
  right: number
  sprint: boolean
  jump: boolean
  holdJump: boolean
  slide: boolean
  vault: boolean
}

export class Input {
  private held = new Set<string>()
  private pressed = new Set<string>()

  constructor(private canvas: HTMLCanvasElement,
    private look: (x: number, y: number) => void,
    private action: (key: string) => void,
    private running: () => boolean) {
    window.addEventListener('keydown', e => {
      if (!this.running()) {
        if (!e.repeat && e.code === 'Escape') this.action(e.code)
        return
      }
      if (e.metaKey || e.altKey || /^F\d+$/.test(e.code)) return
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft',
        'ControlRight', 'KeyC', 'KeyE', 'KeyR', 'KeyP', 'Escape'].includes(e.code)) {
        e.preventDefault()
        if (e.repeat) return
        this.held.add(e.code)
        this.pressed.add(e.code)
        this.action(e.code)
      }
    })
    window.addEventListener('keyup', e => this.held.delete(e.code))
    window.addEventListener('mousemove', e => {
      if (this.running() && (document.pointerLockElement === this.canvas || e.buttons === 1)) {
        this.look(e.movementX, e.movementY)
      }
    })
    window.addEventListener('blur', () => this.clear())
  }

  read(): Command {
    const held = (code: string) => this.held.has(code)
    const pressed = (code: string) => this.pressed.has(code)
    const command = {
      forward: Number(held('KeyW')) - Number(held('KeyS')),
      right: Number(held('KeyD')) - Number(held('KeyA')),
      sprint: held('ShiftLeft') || held('ShiftRight'),
      jump: pressed('Space'),
      holdJump: held('Space'),
      slide: pressed('ControlLeft') || pressed('ControlRight') || pressed('KeyC'),
      vault: pressed('KeyE'),
    }
    this.pressed.clear()
    return command
  }

  clear() {
    this.held.clear()
    this.pressed.clear()
  }
}

