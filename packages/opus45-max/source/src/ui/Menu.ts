import { formatTime, GameState } from '../game/GameState'

export type MenuCallback = () => void

export class Menu {
  private menuElement: HTMLElement
  private controlsScreen: HTMLElement
  private pauseMenu: HTMLElement
  private finishScreen: HTMLElement

  private startBtn: HTMLElement
  private controlsBtn: HTMLElement
  private backBtn: HTMLElement
  private resumeBtn: HTMLElement
  private restartBtn: HTMLElement
  private quitBtn: HTMLElement
  private finishRestartBtn: HTMLElement
  private finishMenuBtn: HTMLElement

  private sensitivityInput: HTMLInputElement
  private cameraMotionInput: HTMLInputElement

  private finishTimeElement: HTMLElement
  private bestTimeElement: HTMLElement

  onStart: MenuCallback = () => {}
  onResume: MenuCallback = () => {}
  onRestart: MenuCallback = () => {}
  onQuit: MenuCallback = () => {}
  onSensitivityChange: (value: number) => void = () => {}
  onCameraMotionChange: (enabled: boolean) => void = () => {}

  constructor() {
    this.menuElement = document.getElementById('menu')!
    this.controlsScreen = document.getElementById('controls-screen')!
    this.pauseMenu = document.getElementById('pause-menu')!
    this.finishScreen = document.getElementById('finish-screen')!

    this.startBtn = document.getElementById('start-btn')!
    this.controlsBtn = document.getElementById('controls-btn')!
    this.backBtn = document.getElementById('back-btn')!
    this.resumeBtn = document.getElementById('resume-btn')!
    this.restartBtn = document.getElementById('restart-btn')!
    this.quitBtn = document.getElementById('quit-btn')!
    this.finishRestartBtn = document.getElementById('finish-restart-btn')!
    this.finishMenuBtn = document.getElementById('finish-menu-btn')!

    this.sensitivityInput = document.getElementById('sensitivity') as HTMLInputElement
    this.cameraMotionInput = document.getElementById('camera-motion') as HTMLInputElement

    this.finishTimeElement = document.getElementById('finish-time')!
    this.bestTimeElement = document.getElementById('best-time')!

    this.setupListeners()
  }

  private setupListeners(): void {
    this.startBtn.addEventListener('click', () => this.onStart())

    this.controlsBtn.addEventListener('click', () => {
      this.menuElement.classList.add('hidden')
      this.controlsScreen.classList.remove('hidden')
    })

    this.backBtn.addEventListener('click', () => {
      this.controlsScreen.classList.add('hidden')
      this.menuElement.classList.remove('hidden')
    })

    this.resumeBtn.addEventListener('click', () => this.onResume())
    this.restartBtn.addEventListener('click', () => this.onRestart())
    this.quitBtn.addEventListener('click', () => this.onQuit())

    this.finishRestartBtn.addEventListener('click', () => this.onRestart())
    this.finishMenuBtn.addEventListener('click', () => this.onQuit())

    this.sensitivityInput.addEventListener('input', () => {
      const value = parseFloat(this.sensitivityInput.value)
      localStorage.setItem('skyline-sprint-sensitivity', value.toString())
      this.onSensitivityChange(value)
    })

    this.cameraMotionInput.addEventListener('change', () => {
      const enabled = this.cameraMotionInput.checked
      localStorage.setItem('skyline-sprint-camera-motion', enabled.toString())
      this.onCameraMotionChange(enabled)
    })
  }

  initialize(state: GameState): void {
    this.sensitivityInput.value = state.sensitivity.toString()
    this.cameraMotionInput.checked = state.cameraMotion
  }

  showMainMenu(): void {
    this.hideAll()
    this.menuElement.classList.remove('hidden')
  }

  showPauseMenu(): void {
    this.hideAll()
    this.pauseMenu.classList.remove('hidden')
  }

  showFinishScreen(time: number, bestTime: number | null): void {
    this.hideAll()
    this.finishTimeElement.textContent = formatTime(time)

    if (bestTime !== null) {
      this.bestTimeElement.textContent = `Best: ${formatTime(bestTime)}`
    } else {
      this.bestTimeElement.textContent = 'Best: --:--.--'
    }

    this.finishScreen.classList.remove('hidden')
  }

  hideAll(): void {
    this.menuElement.classList.add('hidden')
    this.controlsScreen.classList.add('hidden')
    this.pauseMenu.classList.add('hidden')
    this.finishScreen.classList.add('hidden')
  }
}
