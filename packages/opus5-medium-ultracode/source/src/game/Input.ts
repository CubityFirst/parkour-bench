/**
 * Input
 * -----
 * Keyboard + relative-mouse input. Keys are tracked by `event.code` so the
 * layout is identical on QWERTY/AZERTY. "Pressed" flags are edge-triggered and
 * consumed by the fixed-timestep update, which is why they are latched here
 * rather than read directly from the key-down state.
 */

export class Input {
  private down = new Set<string>()
  private pressed = new Set<string>()
  /** Accumulated mouse delta since the last consume(). */
  mouseDX = 0
  mouseDY = 0
  enabled = false

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return
    // Never swallow the browser's own escape handling.
    if (e.code !== 'Escape') {
      if (BLOCK_DEFAULT.has(e.code)) e.preventDefault()
    }
    this.down.add(e.code)
    this.pressed.add(e.code)
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.down.delete(e.code)
  }

  private onMouseMove = (e: MouseEvent) => {
    if (!this.enabled) return
    this.mouseDX += e.movementX || 0
    this.mouseDY += e.movementY || 0
  }

  private onBlur = () => { this.down.clear(); this.pressed.clear() }

  attach(target: HTMLElement | Window = window): void {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    document.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('blur', this.onBlur)
    void target
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    document.removeEventListener('mousemove', this.onMouseMove)
    window.removeEventListener('blur', this.onBlur)
  }

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.down.has(c)) return true
    return false
  }

  /** True if the key went down since the last clearPressed(). */
  wasPressed(...codes: string[]): boolean {
    for (const c of codes) if (this.pressed.has(c)) return true
    return false
  }

  /** Like wasPressed(), but also removes the press so it fires exactly once. */
  consumePress(...codes: string[]): boolean {
    let hit = false
    for (const c of codes) if (this.pressed.delete(c)) hit = true
    return hit
  }

  clearPressed(): void { this.pressed.clear() }

  consumeMouse(): [number, number] {
    const d: [number, number] = [this.mouseDX, this.mouseDY]
    this.mouseDX = 0; this.mouseDY = 0
    return d
  }

  releaseAll(): void { this.down.clear(); this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0 }
}

const BLOCK_DEFAULT = new Set([
  'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Tab',
])
