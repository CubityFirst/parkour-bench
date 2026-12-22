import { formatTime } from '../game/GameState'

export class HUD {
  private hudElement: HTMLElement
  private timerElement: HTMLElement
  private checkpointNotification: HTMLElement
  private hintElement: HTMLElement
  private currentHint: string | null = null
  private hintTimeout: number | null = null

  constructor() {
    this.hudElement = document.getElementById('hud')!
    this.timerElement = document.getElementById('timer')!
    this.checkpointNotification = document.getElementById('checkpoint-notification')!
    this.hintElement = document.getElementById('hint')!
  }

  show(): void {
    this.hudElement.classList.remove('hidden')
  }

  hide(): void {
    this.hudElement.classList.add('hidden')
  }

  updateTimer(time: number): void {
    this.timerElement.textContent = formatTime(time)
  }

  showCheckpoint(): void {
    this.checkpointNotification.classList.remove('hidden')
    this.checkpointNotification.style.animation = 'none'
    void this.checkpointNotification.offsetHeight
    this.checkpointNotification.style.animation = ''

    setTimeout(() => {
      this.checkpointNotification.classList.add('hidden')
    }, 1000)
  }

  showHint(text: string, duration: number = 3000): void {
    if (this.currentHint === text) return

    this.currentHint = text
    this.hintElement.textContent = text
    this.hintElement.classList.remove('hidden')

    if (this.hintTimeout !== null) {
      clearTimeout(this.hintTimeout)
    }

    this.hintTimeout = window.setTimeout(() => {
      this.hideHint()
    }, duration)
  }

  hideHint(): void {
    this.hintElement.classList.add('hidden')
    this.currentHint = null
    this.hintTimeout = null
  }

  reset(): void {
    this.updateTimer(0)
    this.hideHint()
  }
}
