/**
 * Menu
 * ----
 * Main menu, settings, pause screen and the finish screen. Owns nothing but
 * DOM; the Game subscribes to the callbacks it exposes.
 */

import { formatTime, type Settings } from '../game/GameState'

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T

export interface MenuCallbacks {
  onStart(): void
  onResume(): void
  onRestartCheckpoint(): void
  onRestartRun(): void
  onQuitToMenu(): void
  onSettingsChanged(s: Settings): void
  onAnyClick(): void
}

export class Menu {
  private menu = $('menu')
  private pause = $('pause')
  private finish = $('finish')
  private loading = $('loading')
  private resumePrompt = $('resume-prompt')

  private pageMain = $('page-main')
  private pageControls = $('page-controls')
  private pageSettings = $('page-settings')

  constructor(private settings: Settings, private cb: MenuCallbacks) {
    this.bind()
    this.syncSettingsUI()
  }

  private bind(): void {
    const click = (el: HTMLElement, fn: () => void) => {
      el.addEventListener('click', () => { this.cb.onAnyClick(); fn() })
    }

    click($('btn-start'), () => this.cb.onStart())
    click($('btn-controls'), () => this.showPage('controls'))
    click($('btn-settings'), () => this.showPage('settings'))
    for (const el of Array.from(document.querySelectorAll('[data-back]'))) {
      click(el as HTMLElement, () => this.showPage('main'))
    }

    click($('btn-resume'), () => this.cb.onResume())
    click($('btn-restart-cp'), () => this.cb.onRestartCheckpoint())
    click($('btn-restart-run'), () => this.cb.onRestartRun())
    click($('btn-quit'), () => this.cb.onQuitToMenu())
    click($('btn-again'), () => this.cb.onRestartRun())
    click($('btn-finish-menu'), () => this.cb.onQuitToMenu())

    const sens = $<HTMLInputElement>('sens')
    sens.addEventListener('input', () => {
      this.settings.sensitivity = Number.parseFloat(sens.value)
      $('sens-val').textContent = this.settings.sensitivity.toFixed(2)
      this.cb.onSettingsChanged(this.settings)
    })

    const vol = $<HTMLInputElement>('volume')
    vol.addEventListener('input', () => {
      this.settings.volume = Number.parseFloat(vol.value)
      $('vol-val').textContent = String(Math.round(this.settings.volume * 100))
      this.cb.onSettingsChanged(this.settings)
    })

    const toggle = (id: string, key: keyof Settings) => {
      const el = $<HTMLInputElement>(id)
      el.addEventListener('change', () => {
        ;(this.settings[key] as boolean) = el.checked
        this.cb.onSettingsChanged(this.settings)
      })
    }
    toggle('reduce-motion', 'reduceMotion')
    toggle('invert-y', 'invertY')
    toggle('show-hands', 'showHands')
    toggle('shadows', 'shadows')
  }

  private syncSettingsUI(): void {
    $<HTMLInputElement>('sens').value = String(this.settings.sensitivity)
    $('sens-val').textContent = this.settings.sensitivity.toFixed(2)
    $<HTMLInputElement>('volume').value = String(this.settings.volume)
    $('vol-val').textContent = String(Math.round(this.settings.volume * 100))
    $<HTMLInputElement>('reduce-motion').checked = this.settings.reduceMotion
    $<HTMLInputElement>('invert-y').checked = this.settings.invertY
    $<HTMLInputElement>('show-hands').checked = this.settings.showHands
    $<HTMLInputElement>('shadows').checked = this.settings.shadows
  }

  private showPage(which: 'main' | 'controls' | 'settings'): void {
    this.pageMain.classList.toggle('hidden', which !== 'main')
    this.pageControls.classList.toggle('hidden', which !== 'controls')
    this.pageSettings.classList.toggle('hidden', which !== 'settings')
  }

  hideLoading(): void { this.loading.classList.add('hidden') }

  showMenu(best: number | null): void {
    this.showPage('main')
    $('menu-best').textContent = best === null ? '—' : formatTime(best)
    this.menu.classList.remove('hidden')
    this.pause.classList.add('hidden')
    this.finish.classList.add('hidden')
    this.resumePrompt.classList.add('hidden')
  }

  hideMenu(): void { this.menu.classList.add('hidden') }

  showPause(time: number): void {
    $('pause-time').textContent = formatTime(time)
    this.pause.classList.remove('hidden')
    this.resumePrompt.classList.add('hidden')
  }
  hidePause(): void { this.pause.classList.add('hidden') }

  showResumePrompt(): void { this.resumePrompt.classList.remove('hidden') }
  hideResumePrompt(): void { this.resumePrompt.classList.add('hidden') }

  showFinish(time: number, best: number | null, isBest: boolean, falls: number, routeLength: number): void {
    $('finish-time').textContent = formatTime(time)
    $('finish-best').textContent = best === null ? '—' : formatTime(best)
    $('finish-new').classList.toggle('hidden', !isBest)
    $('finish-stats').innerHTML =
      `FALLS ${falls}<br>AVERAGE SPEED ${Math.round((routeLength / Math.max(time, 0.001)) * 3.6)} KM/H`
    this.finish.classList.remove('hidden')
    this.pause.classList.add('hidden')
    this.resumePrompt.classList.add('hidden')
  }
  hideFinish(): void { this.finish.classList.add('hidden') }
}
