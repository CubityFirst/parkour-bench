import { GameState, formatTime } from '../game/GameState'

const el = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing element #${id}`)
  return node as T
}

export interface MenuCallbacks {
  onStart(): void
  onResume(): void
  onRestartCheckpoint(): void
  onQuit(): void
  onRestartRun(): void
  onSettingsChanged(): void
  onRequestLock(): void
}

/**
 * All DOM screens: main menu, pause, finish, and the click-to-lock overlay.
 * Settings controls are mirrored between the menu and the pause screen.
 */
export class Menu {
  private menu = el('menu')
  private panelMain = el('panel-main')
  private panelControls = el('panel-controls')
  private pause = el('pause')
  private finish = el('finish')
  private lockPrompt = el('lock-prompt')

  private sens = el<HTMLInputElement>('sens')
  private sens2 = el<HTMLInputElement>('sens2')
  private sensVal = el('sens-val')
  private sensVal2 = el('sens-val2')
  private motion = el<HTMLInputElement>('motion')
  private motion2 = el<HTMLInputElement>('motion2')
  private audioOn = el<HTMLInputElement>('audio-on')

  private menuBest = el('menu-best')
  private finishTime = el('finish-time')
  private finishBest = el('finish-best')
  private pbBadge = el('pb-badge')

  constructor(private state: GameState, private cb: MenuCallbacks) {
    el('btn-start').addEventListener('click', () => this.cb.onStart())
    el('btn-controls').addEventListener('click', () => {
      this.panelMain.classList.add('hidden')
      this.panelControls.classList.remove('hidden')
    })
    el('btn-back').addEventListener('click', () => {
      this.panelControls.classList.add('hidden')
      this.panelMain.classList.remove('hidden')
    })
    el('btn-resume').addEventListener('click', () => this.cb.onResume())
    el('btn-restart-cp').addEventListener('click', () => this.cb.onRestartCheckpoint())
    el('btn-quit').addEventListener('click', () => this.cb.onQuit())
    el('btn-again').addEventListener('click', () => this.cb.onRestartRun())
    el('btn-menu').addEventListener('click', () => this.cb.onQuit())
    this.lockPrompt.addEventListener('click', () => this.cb.onRequestLock())

    const syncSens = (value: number) => {
      this.state.settings.sensitivity = value
      this.sens.value = String(value)
      this.sens2.value = String(value)
      this.sensVal.textContent = value.toFixed(2)
      this.sensVal2.textContent = value.toFixed(2)
      this.state.saveSettings()
      this.cb.onSettingsChanged()
    }
    this.sens.addEventListener('input', () => syncSens(Number(this.sens.value)))
    this.sens2.addEventListener('input', () => syncSens(Number(this.sens2.value)))

    const syncMotion = (value: boolean) => {
      this.state.settings.reduceMotion = value
      this.motion.checked = value
      this.motion2.checked = value
      this.state.saveSettings()
      this.cb.onSettingsChanged()
    }
    this.motion.addEventListener('change', () => syncMotion(this.motion.checked))
    this.motion2.addEventListener('change', () => syncMotion(this.motion2.checked))

    this.audioOn.addEventListener('change', () => {
      this.state.settings.sound = this.audioOn.checked
      this.state.saveSettings()
      this.cb.onSettingsChanged()
    })

    this.applySettingsToControls()
    this.refreshBest()
  }

  private applySettingsToControls(): void {
    const s = this.state.settings
    this.sens.value = String(s.sensitivity)
    this.sens2.value = String(s.sensitivity)
    this.sensVal.textContent = s.sensitivity.toFixed(2)
    this.sensVal2.textContent = s.sensitivity.toFixed(2)
    this.motion.checked = s.reduceMotion
    this.motion2.checked = s.reduceMotion
    this.audioOn.checked = s.sound
  }

  refreshBest(): void {
    this.menuBest.textContent = this.state.bestTime === null
      ? '—'
      : formatTime(this.state.bestTime)
  }

  showMenu(): void {
    this.menu.classList.remove('hidden')
    this.panelControls.classList.add('hidden')
    this.panelMain.classList.remove('hidden')
    this.pause.classList.add('hidden')
    this.finish.classList.add('hidden')
    this.lockPrompt.classList.add('hidden')
    this.refreshBest()
  }

  showPause(): void {
    this.menu.classList.add('hidden')
    this.finish.classList.add('hidden')
    this.pause.classList.remove('hidden')
    this.lockPrompt.classList.add('hidden')
  }

  showFinish(): void {
    this.menu.classList.add('hidden')
    this.pause.classList.add('hidden')
    this.lockPrompt.classList.add('hidden')
    this.finish.classList.remove('hidden')
    this.finishTime.textContent = formatTime(this.state.lastRunTime)
    this.finishBest.textContent = this.state.bestTime === null
      ? '—'
      : formatTime(this.state.bestTime)
    this.pbBadge.classList.toggle('hidden', !this.state.isNewBest)
    this.refreshBest()
  }

  showGameplay(): void {
    this.menu.classList.add('hidden')
    this.pause.classList.add('hidden')
    this.finish.classList.add('hidden')
    this.lockPrompt.classList.add('hidden')
  }

  /** Shown when pointer lock is lost mid-run without opening the pause menu. */
  showLockPrompt(visible: boolean): void {
    this.lockPrompt.classList.toggle('hidden', !visible)
  }
}
