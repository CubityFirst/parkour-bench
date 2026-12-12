import { formatTime } from '../game/GameState'
import { DEFAULT_SETTINGS, saveSettings, type Settings } from '../game/Settings'

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`[Menu] missing element #${id}`)
  return node as T
}

export interface MenuHandlers {
  onPlay(): void
  onResume(): void
  onRestartRun(): void
  onRestartCheckpoint(): void
  onQuitToMenu(): void
  onSettingsChanged(settings: Settings): void
}

type ScreenId = 'menu' | 'controls' | 'settings' | 'pause' | 'finish' | 'loading' | null

/**
 * All of the full-screen overlays: main menu, controls, settings, pause and
 * the finish card. Settings changes are applied live and persisted.
 */
export class Menu {
  private screens: Record<Exclude<ScreenId, null>, HTMLElement> = {
    menu: el('screen-menu'),
    controls: el('screen-controls'),
    settings: el('screen-settings'),
    pause: el('screen-pause'),
    finish: el('screen-finish'),
    loading: el('screen-loading'),
  }

  private current: ScreenId = 'loading'
  private previous: ScreenId = 'menu'

  constructor(
    private readonly settings: Settings,
    private readonly handlers: MenuHandlers,
  ) {
    el('btn-play').addEventListener('click', () => handlers.onPlay())
    el('btn-controls').addEventListener('click', () => this.push('controls'))
    el('btn-settings').addEventListener('click', () => this.push('settings'))
    el('btn-resume').addEventListener('click', () => handlers.onResume())
    el('btn-checkpoint').addEventListener('click', () => handlers.onRestartCheckpoint())
    el('btn-restart-run').addEventListener('click', () => handlers.onRestartRun())
    el('btn-pause-settings').addEventListener('click', () => this.push('settings'))
    el('btn-quit').addEventListener('click', () => handlers.onQuitToMenu())
    el('btn-again').addEventListener('click', () => handlers.onRestartRun())
    el('btn-finish-menu').addEventListener('click', () => handlers.onQuitToMenu())
    for (const b of document.querySelectorAll<HTMLElement>('[data-back]')) {
      b.addEventListener('click', () => this.show(this.previous))
    }
    this.bindSettings()
  }

  // ---- screens ---------------------------------------------------------

  show(id: ScreenId): void {
    for (const key of Object.keys(this.screens) as Exclude<ScreenId, null>[]) {
      this.screens[key].classList.toggle('hidden', key !== id)
    }
    this.current = id
  }

  private push(id: Exclude<ScreenId, null>): void {
    if (this.current === 'menu' || this.current === 'pause') this.previous = this.current
    this.show(id)
  }

  get isOverlayOpen(): boolean {
    return this.current !== null
  }

  get currentScreen(): ScreenId {
    return this.current
  }

  showMenu(bestTime: number | null): void {
    el('menu-best').textContent = bestTime === null ? '--:--.--' : formatTime(bestTime)
    this.previous = 'menu'
    this.show('menu')
  }

  showPause(time: number): void {
    el('pause-time').textContent = formatTime(time)
    this.previous = 'pause'
    this.show('pause')
  }

  showFinish(time: number, best: number | null, falls: number, record: boolean): void {
    el('finish-time').textContent = formatTime(time)
    el('finish-best').textContent = best === null ? '--:--.--' : formatTime(best)
    el('finish-falls').textContent = String(falls)
    el('finish-record').classList.toggle('hidden', !record)
    this.previous = 'menu'
    this.show('finish')
  }

  hide(): void {
    for (const key of Object.keys(this.screens) as Exclude<ScreenId, null>[]) {
      this.screens[key].classList.add('hidden')
    }
    this.current = null
  }

  // ---- settings --------------------------------------------------------

  private bindSettings(): void {
    const s = this.settings
    const sens = el<HTMLInputElement>('set-sens')
    const sensOut = el<HTMLOutputElement>('set-sens-val')
    const fov = el<HTMLInputElement>('set-fov')
    const fovOut = el<HTMLOutputElement>('set-fov-val')
    const motion = el<HTMLSelectElement>('set-motion')
    const bloom = el<HTMLSelectElement>('set-bloom')
    const audio = el<HTMLSelectElement>('set-audio')
    const fps = el<HTMLSelectElement>('set-fps')

    sens.value = String(s.sensitivity)
    sensOut.value = s.sensitivity.toFixed(2)
    fov.value = String(s.fov)
    fovOut.value = String(s.fov)
    motion.value = nearestOption(motion, s.motion)
    bloom.value = s.bloom ? '1' : '0'
    audio.value = s.audio ? '1' : '0'
    fps.value = s.showFps ? '1' : '0'

    const commit = () => {
      saveSettings(s)
      this.handlers.onSettingsChanged(s)
    }

    sens.addEventListener('input', () => {
      s.sensitivity = Number.parseFloat(sens.value) || DEFAULT_SETTINGS.sensitivity
      sensOut.value = s.sensitivity.toFixed(2)
      commit()
    })
    fov.addEventListener('input', () => {
      s.fov = Number.parseFloat(fov.value) || DEFAULT_SETTINGS.fov
      fovOut.value = String(s.fov)
      commit()
    })
    motion.addEventListener('change', () => {
      s.motion = Number.parseFloat(motion.value)
      commit()
    })
    bloom.addEventListener('change', () => {
      s.bloom = bloom.value === '1'
      commit()
    })
    audio.addEventListener('change', () => {
      s.audio = audio.value === '1'
      commit()
    })
    fps.addEventListener('change', () => {
      s.showFps = fps.value === '1'
      commit()
    })
  }
}

function nearestOption(select: HTMLSelectElement, value: number): string {
  let best = select.options[0]?.value ?? '1'
  let bestDiff = Infinity
  for (const opt of Array.from(select.options)) {
    const diff = Math.abs(Number.parseFloat(opt.value) - value)
    if (diff < bestDiff) {
      bestDiff = diff
      best = opt.value
    }
  }
  return best
}
