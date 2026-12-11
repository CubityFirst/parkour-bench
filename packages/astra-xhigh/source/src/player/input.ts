import type { Input } from './runner.ts'

const gameKeys = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyC',
  'KeyE',
  'KeyR',
  'ControlLeft',
  'ControlRight',
  'ShiftLeft',
  'ShiftRight',
  'Space',
]
export class Keyboard {
  private held = new Set<string>()
  private pressed = new Set<string>()
  down(e: KeyboardEvent) {
    if (!gameKeys.includes(e.code)) return
    e.preventDefault()
    if (!e.repeat) this.pressed.add(e.code)
    this.held.add(e.code)
  }
  up(e: KeyboardEvent) {
    this.held.delete(e.code)
  }
  clear() {
    this.held.clear()
    this.pressed.clear()
  }
  sample(): Input {
    const held = (code: string) => this.held.has(code),
      press = (code: string) => this.pressed.has(code)
    const state: Input = {
      forward: Number(held('KeyW')) - Number(held('KeyS')),
      right: Number(held('KeyD')) - Number(held('KeyA')),
      jump: held('Space'),
      jumpPress: press('Space'),
      sprint: held('ShiftLeft') || held('ShiftRight'),
      slidePress: press('KeyC') || press('ControlLeft') || press('ControlRight'),
      vault: held('KeyE') || press('KeyE'),
    }
    this.pressed.clear()
    return state
  }
}
