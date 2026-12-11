import { formatTime, type Preferences } from '../game/Preferences'
import { icon, type Icon, slashes, wordmark } from './graphics'

export type Screen = 'home' | 'paused' | 'complete'
type Panel = 'controls' | 'settings'
type Command = 'start' | 'resume' | 'retry' | 'quit'
type Action = Command | Panel | 'back' | 'sound' | 'fullscreen'

interface MenuActions {
  command(action: Command): void
  change(): void
  sound(): void
}

function button(action: Action, label: string, mark: Icon, primary = false) {
  return `<button class="menu-button${primary ? ' primary' : ''}" data-action="${action}">
    <span>${icon(mark)}<strong>${label}</strong>${icon(primary ? 'fast' : 'arrow')}</span></button>`
}

const options = button('controls', 'Controls', 'keyboard') + button('settings', 'Settings', 'sliders')
const iconButton = (action: Action, title: string, graphic: Icon) =>
  `<button class="tool-button" data-action="${action}" aria-label="${title}" title="${title}">${icon(graphic)}</button>`

const controls = [
  ['Move', 'W', 'A', 'S', 'D'], ['Look around', 'Mouse'], ['Sprint', 'Shift'], ['Jump', 'Space'],
  ['Slide', 'C', 'Ctrl'], ['Vault', 'E'], ['Restart from checkpoint', 'R'], ['Pause', 'Esc'],
]

function controlsPanel() {
  return `<div class="bindings">${controls.map(([action, ...keys]) =>
    `<div><span>${action}</span><div class="keys">${keys.map(key => `<kbd>${key}</kbd>`).join(action === 'Slide' ? ' or ' : '')}</div></div>`,
  ).join('')}</div>
  <div class="tips">
    <p><b>Wall run</b> Sprint and jump alongside a red wall. Keep moving forward. Jump again to push off.</p>
    <p><b>Mantle</b> Hold forward as you reach a ledge to pull yourself up.</p>
  </div>`
}

function range(id: string, label: string, value: number, min: number, max: number, step: number) {
  return `<label class="setting" for="${id}">
    <span>${label}<output id="${id}-value" for="${id}">${Math.round(value * 100)}%</output></span>
    <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"
      style="--level:${(value - min) / (max - min) * 100}%">
  </label>`
}

function settingsPanel(data: Preferences) {
  return `<div class="settings">
    ${range('sensitivity', 'Mouse sensitivity', data.sensitivity, 0.25, 2.5, 0.05)}
    ${range('volume', 'Sound volume', data.muted ? 0 : data.volume, 0, 1, 0.01)}
    <label class="motion" for="reduced"><span>Reduce camera motion</span>
      <input type="checkbox" id="reduced" role="switch" ${data.reduced ? 'checked' : ''}>
    </label>
    <p>Reduces head bob, camera tilt and field of view changes.</p>
  </div>`
}

export class Menu {
  private root = document.createElement('section')
  private interruption = document.createElement('div')
  private screen: Screen = 'home'
  private panel: Panel | null = null
  private abort = new AbortController()
  private newRecord = false
  private time = 0

  constructor(parent: HTMLElement, private settings: Preferences, private actions: MenuActions) {
    this.root.className = 'menu'
    this.root.setAttribute('aria-label', 'Game menu')
    this.interruption.className = 'graphics-interruption'
    this.interruption.setAttribute('role', 'status')
    this.interruption.innerHTML = '<strong>Waiting for graphics to recover</strong>Reload the page if this message persists.'
    this.interruption.hidden = true
    parent.append(this.root, this.interruption)
    const options = { signal: this.abort.signal }
    this.root.addEventListener('click', e => {
      const button = (e.target as Element).closest<HTMLButtonElement>('button[data-action]')
      if (button) this.activate(button.dataset.action as Action)
    }, options)
    this.root.addEventListener('input', e => this.input(e.target as HTMLInputElement), options)
    document.addEventListener('fullscreenchange', () => this.updateTools(), options)
    window.addEventListener('keydown', e => {
      if (this.root.hidden || this.interrupted || e.defaultPrevented || e.repeat) return
      if (e.code === 'Escape') {
        e.preventDefault()
        if (this.panel) this.activate('back')
        else if (this.screen === 'paused') this.activate('resume')
        else if (this.screen === 'complete') this.activate('quit')
        return
      }
      if (e.target instanceof HTMLInputElement) return
      if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        this.root.querySelector<HTMLButtonElement>('.primary')?.click()
      }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault()
        const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.menu-button, .back'))
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
        const offset = e.code === 'ArrowUp' ? -1 : 1
        buttons[i < 0 ? 0 : (buttons.length + i + offset) % buttons.length]?.focus()
      }
    }, options)
  }

  get interrupted() { return !this.interruption.hidden }

  set interrupted(value: boolean) {
    this.interruption.hidden = !value
    this.root.inert = value
  }

  show(screen: Screen, time = 0, newRecord = false) {
    this.root.hidden = false
    this.screen = screen
    this.panel = null
    this.newRecord = newRecord
    this.time = time
    this.render()
  }

  hide() {
    this.root.hidden = true
    this.root.replaceChildren()
  }

  private activate(action: Action) {
    if (action !== 'sound') this.actions.sound()
    switch (action) {
      case 'controls':
      case 'settings':
      case 'back': {
        this.panel = action === 'back' ? null : action
        this.render()
        break
      }
      case 'fullscreen':
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
        else void document.documentElement.requestFullscreen?.().catch(() => {})
        break
      case 'sound':
        if (!this.settings.volume) {
          this.settings.volume = 0.65
          this.settings.muted = false
        } else this.settings.muted = !this.settings.muted
        this.actions.change()
        this.updateTools()
        if (!this.settings.muted) this.actions.sound()
        if (this.panel === 'settings') {
          const input = this.root.querySelector<HTMLInputElement>('#volume')!
          input.value = String(this.settings.muted ? 0 : this.settings.volume)
          this.styleRange(input)
        }
        break
      default:
        this.actions.command(action)
    }
  }

  private input(el: HTMLInputElement) {
    if (el.id === 'reduced') this.settings.reduced = el.checked
    if (el.id === 'sensitivity') this.settings.sensitivity = el.valueAsNumber
    if (el.id === 'volume') {
      this.settings.volume = el.valueAsNumber
      this.settings.muted = false
      this.updateTools()
    }
    if (el.type === 'range') this.styleRange(el)
    this.actions.change()
  }

  private styleRange(el: HTMLInputElement) {
    const value = el.valueAsNumber
    el.style.setProperty('--level', (value - Number(el.min)) / (Number(el.max) - Number(el.min)) * 100 + '%')
    this.root.querySelector('#' + el.id + '-value')!.textContent = Math.round(value * 100) + '%'
  }

  private updateTools() {
    const tools = this.root.querySelector('.tools')
    if (!tools) return
    const off = this.settings.muted || !this.settings.volume
    const full = !!document.fullscreenElement
    tools.innerHTML = iconButton('sound', off ? 'Enable sound' : 'Mute sound', off ? 'mute' : 'sound') +
      (document.fullscreenEnabled ? iconButton('fullscreen', full ? 'Exit fullscreen' : 'Fullscreen', full ? 'collapse' : 'expand') : '')
  }

  private content() {
    if (this.panel) {
      return `<div class="subpanel">
        <h2>${this.panel}${slashes}</h2>
        ${this.panel === 'controls' ? controlsPanel() : settingsPanel(this.settings)}
        <button class="back" data-action="back">${icon('back')} Back</button>
      </div>`
    }
    if (this.screen === 'paused') {
      return `<div class="subtitle">${slashes} Meridian Heights</div>
        <h2>Paused<span>.</span></h2>
        <div class="buttons">
          ${button('resume', 'Resume', 'play', true)}
          ${button('retry', 'Retry checkpoint', 'retry')}
          ${options}
        </div><button class="back" data-action="quit">${icon('back')} Main menu</button>`
    }
    if (this.screen === 'complete') {
      return `<div class="subtitle">${slashes} Meridian Heights</div>
        <h2>Level <span>complete</span></h2>
        <div class="times">
          <div><small>Run time</small><strong>${formatTime(this.time)}</strong></div>
          <div><small>Personal best</small><strong>${formatTime(this.settings.best)}</strong></div>
        </div>
        ${this.newRecord ? `<div class="record">${icon('trophy')} New personal best</div>` : ''}
        <div class="buttons">
          ${button('start', 'Restart', 'retry', true)}
          ${button('quit', 'Main menu', 'menu')}
        </div>`
    }
    return `<div class="branding">
        <h1>${wordmark}</h1>
        <div class="subtitle">${slashes} Rooftop parkour</div>
      </div>
      <div class="buttons">${button('start', 'Start run', 'play', true)}${options}</div>`
  }

  private render() {
    this.root.className = `menu ${this.screen} ${this.panel ? 'expanded ' + this.panel : ''}`
    this.root.innerHTML = `
      <div class="menu-light"></div>
      <div class="menu-content">${this.content()}</div>
      <div class="tools"></div>
      ${this.screen === 'home' && !this.panel ? `
        <footer class="course-info">
          <div>${icon('pin')}<div><small>Course 01</small><strong>Meridian Heights</strong></div></div>
          <div>${icon('time')}<div><small>Personal best</small><strong class="best">${formatTime(this.settings.best)}</strong></div></div>
        </footer>` : ''}`
    this.updateTools()
  }

  dispose() {
    this.abort.abort()
    this.interruption.remove()
    this.root.remove()
  }
}
