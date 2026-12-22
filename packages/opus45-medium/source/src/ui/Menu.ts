import { GameState } from '../game/GameState'

export class Menu {
  private mainMenu: HTMLElement
  private controlsScreen: HTMLElement
  private pauseMenu: HTMLElement
  private finishScreen: HTMLElement

  private sensitivityInput: HTMLInputElement
  private reduceMotionInput: HTMLInputElement

  onStart: (() => void) | null = null
  onResume: (() => void) | null = null
  onRestart: (() => void) | null = null
  onQuit: (() => void) | null = null
  onSettingsChange: ((sensitivity: number, reduceMotion: boolean) => void) | null = null

  constructor(private state: GameState) {
    this.mainMenu = document.getElementById('main-menu')!
    this.controlsScreen = document.getElementById('controls-screen')!
    this.pauseMenu = document.getElementById('pause-menu')!
    this.finishScreen = document.getElementById('finish-screen')!

    this.sensitivityInput = document.getElementById('sensitivity') as HTMLInputElement
    this.reduceMotionInput = document.getElementById('reduce-motion') as HTMLInputElement

    this.setupListeners()
    this.loadSettings()
  }

  private setupListeners(): void {
    document.getElementById('start-btn')!.addEventListener('click', () => {
      if (this.onStart) this.onStart()
    })

    document.getElementById('controls-btn')!.addEventListener('click', () => {
      this.showControls()
    })

    document.getElementById('back-btn')!.addEventListener('click', () => {
      this.showMainMenu()
    })

    document.getElementById('resume-btn')!.addEventListener('click', () => {
      if (this.onResume) this.onResume()
    })

    document.getElementById('restart-btn')!.addEventListener('click', () => {
      if (this.onRestart) this.onRestart()
    })

    document.getElementById('quit-btn')!.addEventListener('click', () => {
      if (this.onQuit) this.onQuit()
    })

    document.getElementById('finish-restart-btn')!.addEventListener('click', () => {
      if (this.onRestart) this.onRestart()
    })

    document.getElementById('finish-menu-btn')!.addEventListener('click', () => {
      if (this.onQuit) this.onQuit()
    })

    this.sensitivityInput.addEventListener('input', () => {
      this.updateSettings()
    })

    this.reduceMotionInput.addEventListener('change', () => {
      this.updateSettings()
    })

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state.phase === 'playing') {
          if (this.onResume) this.onResume()
        } else if (this.state.phase === 'paused') {
          if (this.onResume) this.onResume()
        }
      }
    })
  }

  private loadSettings(): void {
    this.sensitivityInput.value = this.state.sensitivity.toString()
    this.reduceMotionInput.checked = this.state.reduceMotion
  }

  private updateSettings(): void {
    const sensitivity = parseFloat(this.sensitivityInput.value)
    const reduceMotion = this.reduceMotionInput.checked

    this.state.sensitivity = sensitivity
    this.state.reduceMotion = reduceMotion
    this.state.saveSettings()

    if (this.onSettingsChange) {
      this.onSettingsChange(sensitivity, reduceMotion)
    }
  }

  showMainMenu(): void {
    this.hideAll()
    this.mainMenu.classList.remove('hidden')
  }

  showControls(): void {
    this.hideAll()
    this.controlsScreen.classList.remove('hidden')
  }

  showPause(): void {
    this.hideAll()
    this.pauseMenu.classList.remove('hidden')
  }

  showFinish(time: number, bestTime: number | null): void {
    this.hideAll()
    this.finishScreen.classList.remove('hidden')

    document.getElementById('final-time')!.textContent = this.state.formatTime(time)

    const bestTimeEl = document.getElementById('best-time')!
    if (bestTime !== null) {
      if (time <= bestTime) {
        bestTimeEl.textContent = `NEW BEST TIME!`
        bestTimeEl.style.color = '#e63946'
      } else {
        bestTimeEl.textContent = `Best: ${this.state.formatTime(bestTime)}`
        bestTimeEl.style.color = ''
      }
    } else {
      bestTimeEl.textContent = ''
    }
  }

  hideAll(): void {
    this.mainMenu.classList.add('hidden')
    this.controlsScreen.classList.add('hidden')
    this.pauseMenu.classList.add('hidden')
    this.finishScreen.classList.add('hidden')
  }
}
