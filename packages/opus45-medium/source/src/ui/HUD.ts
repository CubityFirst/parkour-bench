export class HUD {
  private container: HTMLElement
  private timer: HTMLElement
  private checkpoint: HTMLElement
  private hint: HTMLElement

  private hintTimeout: number | null = null

  constructor() {
    this.container = document.getElementById('hud')!
    this.timer = document.getElementById('timer')!
    this.checkpoint = document.getElementById('checkpoint-notification')!
    this.hint = document.getElementById('hint')!
  }

  show(): void {
    this.container.classList.remove('hidden')
  }

  hide(): void {
    this.container.classList.add('hidden')
  }

  updateTimer(timeMs: number): void {
    const totalSeconds = timeMs / 1000
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    this.timer.textContent = `${minutes}:${seconds.toFixed(2).padStart(5, '0')}`
  }

  showCheckpoint(): void {
    this.checkpoint.classList.remove('hidden')
    this.checkpoint.style.animation = 'none'
    void this.checkpoint.offsetHeight
    this.checkpoint.style.animation = ''

    setTimeout(() => {
      this.checkpoint.classList.add('hidden')
    }, 1500)
  }

  showHint(text: string, duration = 3000): void {
    this.hint.textContent = text
    this.hint.classList.remove('hidden')

    if (this.hintTimeout) {
      clearTimeout(this.hintTimeout)
    }

    this.hintTimeout = window.setTimeout(() => {
      this.hint.classList.add('hidden')
      this.hintTimeout = null
    }, duration)
  }

  hideHint(): void {
    this.hint.classList.add('hidden')
    if (this.hintTimeout) {
      clearTimeout(this.hintTimeout)
      this.hintTimeout = null
    }
  }
}
