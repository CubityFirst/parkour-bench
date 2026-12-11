/** Keyboard + mouse state. Edge-triggered actions are consumed by the controller. */
export class Input {
  private keys = new Set<string>()
  /** Buffered "pressed this tick" flags, cleared after the controller reads them. */
  jumpPressed = false
  jumpHeld = false
  slidePressed = false
  vaultPressed = false
  respawnPressed = false

  mouseDX = 0
  mouseDY = 0
  enabled = false

  onPause: (() => void) | null = null

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      this.onPause?.()
      return
    }
    if (!this.enabled) return
    if (e.repeat) {
      // Still track held state, but don't re-trigger edge actions.
      this.keys.add(e.code)
      return
    }
    this.keys.add(e.code)
    switch (e.code) {
      case 'Space':
        this.jumpPressed = true
        this.jumpHeld = true
        e.preventDefault()
        break
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.slidePressed = true
        break
      case 'KeyE':
        this.vaultPressed = true
        break
      case 'KeyR':
        this.respawnPressed = true
        break
    }
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
    if (e.code === 'Space') this.jumpHeld = false
  }

  private onMouseMove = (e: MouseEvent) => {
    if (!this.enabled) return
    this.mouseDX += e.movementX
    this.mouseDY += e.movementY
  }

  private onBlur = () => {
    this.keys.clear()
    this.jumpHeld = false
  }

  attach(): void {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('blur', this.onBlur)
  }

  down(code: string): boolean {
    return this.enabled && this.keys.has(code)
  }

  get forward(): number {
    return (this.down('KeyW') ? 1 : 0) - (this.down('KeyS') ? 1 : 0)
  }

  get right(): number {
    return (this.down('KeyD') ? 1 : 0) - (this.down('KeyA') ? 1 : 0)
  }

  get sprint(): boolean {
    return this.down('ShiftLeft') || this.down('ShiftRight')
  }

  get slideHeld(): boolean {
    return this.down('ControlLeft') || this.down('ControlRight') || this.down('KeyC')
  }

  clearEdges(): void {
    this.jumpPressed = false
    this.slidePressed = false
    this.vaultPressed = false
    this.respawnPressed = false
  }

  clearAll(): void {
    this.keys.clear()
    this.clearEdges()
    this.jumpHeld = false
    this.mouseDX = 0
    this.mouseDY = 0
  }
}
