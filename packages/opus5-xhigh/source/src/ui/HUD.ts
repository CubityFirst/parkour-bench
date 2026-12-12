import { formatTime } from '../game/GameState'

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`[HUD] missing element #${id}`)
  return node as T
}

/** The in-game overlay: crosshair, timer, speed, section, hints and toasts. */
export class HUD {
  private root = el('hud')
  private timer = el('timer')
  private speedWrap = el('speed-wrap')
  private speedFill = el('speed-fill')
  private speedValue = el('speed-value')
  private sectionName = el('section-name')
  private sectionFill = el('section-fill')
  private stateTag = el('state-tag')
  private hint = el('hint')
  private toastEl = el('toast')
  private flashEl = el('flash')
  private speedLines = el('speedlines')
  private fpsEl = el('fps')

  private toastTimer = 0
  private hintText = ''
  private lastTimeText = ''
  private lastSpeed = -1
  private lastSection = ''
  private fpsAccum = 0
  private fpsFrames = 0

  show(): void {
    this.root.classList.remove('hidden')
  }

  hide(): void {
    this.root.classList.add('hidden')
    this.setHint('')
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds)
    if (text !== this.lastTimeText) {
      this.lastTimeText = text
      this.timer.textContent = text
    }
  }

  /** @param speed metres per second @param max tuning top speed for the bar */
  setSpeed(speed: number, max: number): void {
    const kmh = Math.round(speed * 3.6)
    if (kmh !== this.lastSpeed) {
      this.lastSpeed = kmh
      this.speedValue.textContent = String(kmh)
      const pct = Math.min(1, speed / (max * 1.25)) * 100
      this.speedFill.style.width = `${pct.toFixed(1)}%`
      this.speedWrap.classList.toggle('fast', speed > max * 0.94)
    }
  }

  setSection(name: string, progress: number): void {
    if (name !== this.lastSection) {
      this.lastSection = name
      this.sectionName.textContent = name
    }
    this.sectionFill.style.width = `${(Math.min(1, Math.max(0, progress)) * 100).toFixed(1)}%`
  }

  setStateTag(tag: string): void {
    if (tag) {
      this.stateTag.textContent = tag
      this.stateTag.classList.add('show')
    } else {
      this.stateTag.classList.remove('show')
    }
  }

  setHint(html: string): void {
    if (html === this.hintText) return
    this.hintText = html
    if (html) {
      this.hint.innerHTML = html
      this.hint.classList.add('show')
    } else {
      this.hint.classList.remove('show')
    }
  }

  toast(main: string, sub = ''): void {
    this.toastEl.innerHTML = `<div class="t-main">${main}</div>${sub ? `<div class="t-sub">${sub}</div>` : ''}`
    this.toastEl.classList.add('show')
    this.toastTimer = 2.1
  }

  flash(): void {
    this.flashEl.classList.add('show')
    window.setTimeout(() => this.flashEl.classList.remove('show'), 90)
  }

  setSpeedVignette(v: number): void {
    this.speedLines.style.opacity = (v * 0.55).toFixed(3)
  }

  setFocus(on: boolean): void {
    this.root.classList.toggle('is-focus', on)
  }

  setFpsVisible(on: boolean): void {
    this.fpsEl.classList.toggle('hidden', !on)
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show')
    }
    this.fpsAccum += dt
    this.fpsFrames++
    if (this.fpsAccum >= 0.5) {
      const fps = Math.round(this.fpsFrames / this.fpsAccum)
      this.fpsEl.textContent = `${fps} fps`
      this.fpsAccum = 0
      this.fpsFrames = 0
    }
  }
}
