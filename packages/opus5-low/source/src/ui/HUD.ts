import { formatTime } from '../game/GameState'

const el = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing element #${id}`)
  return node as T
}

/** In-game overlay: timer, speed, hints, checkpoint toast and screen effects. */
export class HUD {
  private root = el('hud')
  private timer = el('timer')
  private speedVal = el('speed-val')
  private section = el('section-label')
  private hint = el('hint')
  private toast = el('toast')
  private crosshair = el('crosshair')
  private vignette = el('vignette')
  private flash = el('fall-flash')

  private hintTimeout = 0
  private toastTimeout = 0

  show(): void {
    this.root.classList.remove('hidden')
  }

  hide(): void {
    this.root.classList.add('hidden')
    this.clearHint()
  }

  setTime(seconds: number): void {
    this.timer.textContent = formatTime(seconds)
  }

  /** Speed is shown in km/h — bigger numbers read as faster. */
  setSpeed(metersPerSecond: number): void {
    this.speedVal.textContent = String(Math.round(metersPerSecond * 3.6))
  }

  setSection(label: string): void {
    this.section.textContent = label
  }

  setCrosshairActive(active: boolean): void {
    this.crosshair.classList.toggle('active', active)
  }

  setIntensity(amount: number): void {
    this.vignette.style.opacity = String(Math.min(1, Math.max(0, amount)))
  }

  showHint(html: string, duration = 4200): void {
    if (this.hint.innerHTML === html && this.hint.classList.contains('show')) return
    this.hint.innerHTML = html
    this.hint.classList.add('show')
    window.clearTimeout(this.hintTimeout)
    this.hintTimeout = window.setTimeout(() => this.hint.classList.remove('show'), duration)
  }

  clearHint(): void {
    window.clearTimeout(this.hintTimeout)
    this.hint.classList.remove('show')
  }

  showToast(html: string, duration = 1800): void {
    this.toast.innerHTML = html
    this.toast.classList.add('show')
    window.clearTimeout(this.toastTimeout)
    this.toastTimeout = window.setTimeout(() => this.toast.classList.remove('show'), duration)
  }

  /** White flash used when respawning after a fall. */
  flashScreen(): void {
    this.flash.style.opacity = '0.85'
    window.setTimeout(() => { this.flash.style.opacity = '0' }, 120)
  }
}
