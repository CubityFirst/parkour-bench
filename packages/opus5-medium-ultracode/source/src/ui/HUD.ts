/**
 * HUD
 * ---
 * Thin wrapper over the static markup in index.html. Everything is written
 * through cached element references and short-circuited when the value has
 * not changed, so the HUD costs nothing per frame.
 */

import { formatTime } from '../game/GameState'
import { MOVE } from '../player/PlayerPhysics'
import type { MoveState } from '../player/ParkourSystem'

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T

export class HUD {
  private root = $('hud')
  private timer = $('timer')
  private section = $('section-label')
  private speedBar = $('speed-bar')
  private speedFill = $('speed-bar').firstElementChild as HTMLElement
  private speedNum = $('speed-num')
  private badge = $('state-badge')
  private hint = $('hint')
  private toast = $('toast')
  private vignette = $('vignette')
  private crosshair = $('crosshair')

  private lastTime = -1
  private lastSpeed = -1
  private lastBadge = ''
  private lastHint = ''
  private hintTimer = 0
  private toastTimer = 0

  show(): void { this.root.classList.remove('hidden') }
  hide(): void { this.root.classList.add('hidden') }

  setSection(text: string): void {
    if (this.section.textContent !== text) this.section.textContent = text
  }

  setTime(seconds: number): void {
    const cs = Math.floor(seconds * 100)
    if (cs === this.lastTime) return
    this.lastTime = cs
    this.timer.textContent = formatTime(seconds)
  }

  setSpeed(speed: number): void {
    const pct = Math.round(Math.min(1, speed / MOVE.slideBoost) * 100)
    if (pct !== this.lastSpeed) {
      this.lastSpeed = pct
      this.speedFill.style.width = `${pct}%`
      this.speedBar.classList.toggle('fast', speed > MOVE.walkSpeed + 0.8)
      this.speedNum.textContent = String(Math.round(speed * 3.6))
      this.vignette.classList.toggle('speed', speed > MOVE.sprintSpeed * 0.95)
    }
  }

  setState(state: MoveState): void {
    const label =
      state === 'wallrun' ? 'WALL RUN' :
      state === 'slide' ? 'SLIDE' :
      state === 'vault' ? 'VAULT' :
      state === 'mantle' ? 'CLIMB' :
      state === 'air' ? 'AIRBORNE' : ''
    if (label === this.lastBadge) return
    this.lastBadge = label
    this.badge.textContent = label
    this.badge.classList.toggle('on', label !== '')
  }

  setCrosshairActive(active: boolean): void {
    this.crosshair.classList.toggle('active', active)
  }

  /** Contextual control hint; pass null to clear. */
  setHint(html: string | null, duration = 0): void {
    const next = html ?? ''
    if (next !== this.lastHint) {
      this.lastHint = next
      this.hint.innerHTML = next
      this.hint.classList.toggle('on', next !== '')
    }
    this.hintTimer = duration
  }

  toastMessage(text: string): void {
    this.toast.textContent = text
    this.toast.classList.remove('show')
    // Force a reflow so the animation restarts even for repeated messages.
    void this.toast.offsetWidth
    this.toast.classList.add('show')
    this.toastTimer = 1.5
  }

  flashDamage(): void {
    this.vignette.classList.add('hurt')
    window.setTimeout(() => this.vignette.classList.remove('hurt'), 240)
  }

  update(dt: number): void {
    if (this.hintTimer > 0) {
      this.hintTimer -= dt
      if (this.hintTimer <= 0) this.setHint(null)
    }
    if (this.toastTimer > 0) this.toastTimer -= dt
  }
}
