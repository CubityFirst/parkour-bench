/**
 * Keyboard + pointer-lock mouse input.
 *
 * Held state is sampled by the fixed-step simulation; "pressed this frame"
 * edges are latched once per rendered frame and converted into buffers by the
 * player controller so that a tap is never swallowed between physics steps.
 */
export class Input {
  private held = new Set<string>()
  private edges = new Set<string>()

  mouseDX = 0
  mouseDY = 0
  /** Set while the browser has the pointer locked to the canvas. */
  locked = false

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return
    const code = e.code
    if (BLOCK_DEFAULT.has(code) && this.locked) e.preventDefault()
    this.held.add(code)
    this.edges.add(code)
  }

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code)
  }

  private readonly onMouseMove = (e: MouseEvent) => {
    if (!this.locked) return
    this.mouseDX += e.movementX
    this.mouseDY += e.movementY
  }

  private readonly onBlur = () => this.releaseAll()

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false })
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('blur', this.onBlur)
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('mousemove', this.onMouseMove)
    window.removeEventListener('blur', this.onBlur)
  }

  /** Forget every held key — used when focus or pointer lock is lost. */
  releaseAll(): void {
    this.held.clear()
    this.edges.clear()
    this.mouseDX = 0
    this.mouseDY = 0
  }

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.held.has(c)) return true
    return false
  }

  wasPressed(...codes: string[]): boolean {
    for (const c of codes) if (this.edges.has(c)) return true
    return false
  }

  /** Call once at the end of every rendered frame. */
  endFrame(): void {
    this.edges.clear()
    this.mouseDX = 0
    this.mouseDY = 0
  }

  // --- semantic actions --------------------------------------------------
  get forward(): boolean {
    return this.isDown('KeyW', 'ArrowUp')
  }
  get back(): boolean {
    return this.isDown('KeyS', 'ArrowDown')
  }
  get left(): boolean {
    return this.isDown('KeyA', 'ArrowLeft')
  }
  get right(): boolean {
    return this.isDown('KeyD', 'ArrowRight')
  }
  get sprint(): boolean {
    return this.isDown('ShiftLeft', 'ShiftRight')
  }
  get jumpHeld(): boolean {
    return this.isDown('Space')
  }
  get jumpPressed(): boolean {
    return this.wasPressed('Space')
  }
  get slideHeld(): boolean {
    return this.isDown('ControlLeft', 'ControlRight', 'KeyC')
  }
  get slidePressed(): boolean {
    return this.wasPressed('ControlLeft', 'ControlRight', 'KeyC')
  }
  get vaultPressed(): boolean {
    return this.wasPressed('KeyE')
  }
  get restartPressed(): boolean {
    return this.wasPressed('KeyR')
  }
}

/** Keys whose browser default (scrolling, quick-find) would fight the game. */
const BLOCK_DEFAULT = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab',
  'Slash',
])
