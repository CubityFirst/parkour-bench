import { gates } from '../world/course.ts'
import { formatTime } from './time.ts'

const icons = {
  keys: '<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h.1m3.3 0h.1m3.3 0h.1m3.3 0h.1m3.3 0h.1M5 12h.1m3.3 0h.1m3.3 0h.1m3.3 0h.1m3.3 0h.1M9 15.4h6"/>',
  settings:
    '<path d="M3 6h3m5 0h10M3 12h10m5 0h3M3 18h3m5 0h10"/><circle cx="8.5" cy="6" r="2.3"/><circle cx="15.5" cy="12" r="2.3"/><circle cx="8.5" cy="18" r="2.3"/>',
  sound: '<path d="M11 4 6 8H2v8h4l5 4zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
  muted: '<path d="M11 4 6 8H2v8h4l5 4zM16 9l6 6m-6 0 6-6"/>',
  fullscreen: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  back: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 4V2m0 12 3-4m3-2 2-2"/>',
  flag: '<path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  arrow: '<path d="m4 12 15 0m-7-7 7 7-7 7"/>',
  restart: '<path d="M4.4 8a8.3 8.3 0 1 1-.3 7M4 3v6h6"/>',
  home: '<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/>',
}
export const icon = (name: keyof typeof icons) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`

const controls = [
  ['Move', 'W A S D'],
  ['Look', 'Mouse'],
  ['Sprint', 'Shift'],
  ['Jump · hold for height', 'Space'],
  ['Slide', 'C / Ctrl'],
  ['Vault', 'E'],
  ['Wall run', 'Jump beside a red wall'],
  ['Kick off wall', 'Space'],
  ['Climb ledge', 'Jump + W'],
  ['Retry checkpoint', 'R'],
  ['Pause', 'Esc'],
]
export type Screen = 'menu' | 'paused' | 'playing' | 'finished'
export type Setting = { sensitivity: number; reduced: boolean; sound: boolean }
export function read(key: string) {
  try {
    return localStorage.getItem('skyrush.' + key)
  } catch {
    return null
  }
}
export function store(key: string, value: string) {
  try {
    localStorage.setItem('skyrush.' + key, value)
  } catch {
    /* Storage may be disabled. */
  }
}
export const prefs: Setting = {
  sensitivity: Math.max(0.3, Math.min(2.5, Number(read('sensitivity')) || 1)),
  reduced: read('reduced') === 'true',
  sound: read('sound') !== 'false',
}
export function get<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

const wing = `<svg class="wing" aria-hidden="true" viewBox="0 0 75 50" fill="currentColor"><path d="M12 0h63L68 13H5zm0 18h53l-7 13H5zm0 18h43l-7 13H5z"/></svg>`

export class Menu {
  screen: Screen = 'menu'
  private page = 'root'
  private panel = get('app')
  constructor(act: (name: string) => void) {
    this.panel.innerHTML = `
      <section id="menu" class="menu">
        <div class="wash"></div>
        <div id="utilities">
          <button id="sound" data-act="sound" aria-label="Toggle sound"></button>
          <button data-act="fullscreen" aria-label="Toggle fullscreen">${icon('fullscreen')}</button>
        </div>
        <div class="layout">
          <div id="mainPanel">
            <div class="brand">${wing} Rooftop parkour</div>
            <h1 id="heading">Sky<span>rush</span></h1>
            <div id="result"></div>
            <button class="primary" id="go" data-act="go"><b>Start run</b>${icon('arrow')}</button>
            <nav>
              <button data-act="controls">${icon('keys')} Controls</button>
              <i></i>
              <button data-act="settings">${icon('settings')} Settings</button>
            </nav>
            <div id="extra">
              <button data-act="retry">${icon('restart')} Restart run</button>
              <button data-act="menu">${icon('home')} Main menu</button>
            </div>
          </div>
          <div class="sub" id="controls" hidden>
            <button data-act="back">${icon('back')} Back</button>
            <h2>Controls</h2>
            <div class="rows">${controls.map(([label, key]) => `<div><b>${label}</b><span>${key}</span></div>`).join('')}</div>
          </div>
          <div class="sub" id="settings" hidden>
            <button data-act="back">${icon('back')} Back</button>
            <h2>Settings</h2>
            <div class="rows">
              <label for="sensitivity">Mouse sensitivity <output id="number"></output></label>
              <input id="sensitivity" type="range" min="0.3" max="2.5" step="0.05" value="${prefs.sensitivity}">
              <label for="motion">Reduce camera motion<input type="checkbox" id="motion" ${prefs.reduced ? 'checked' : ''}></label>
              <label for="audio">Sound effects<input type="checkbox" id="audio" ${prefs.sound ? 'checked' : ''}></label>
            </div>
          </div>
        </div>
        <footer id="meta">
          <div>${icon('flag')}<span>Course<strong>Meridian Heights</strong></span></div>
          <div>${icon('timer')}<span>Personal best<strong id="best"></strong></span></div>
        </footer>
        <div id="message" role="status" hidden></div>
      </section>
      <section id="hud" hidden>
        <div id="clock">${icon('timer')}<b id="time"></b></div>
        <div id="sector">
          <div><b id="sectorName"></b> <em id="stageNo"></em></div>
          <div class="parts">${gates.map(() => '<i></i>').join('')}</div>
        </div>
        <div class="crosshair"></div>
        <div id="notice" hidden></div>
        <div id="instruction" hidden></div>
        <div id="return" hidden>Turn around</div>
        <div id="flash"></div>
      </section>`
    this.panel.onclick = (event) => {
      const button = (event.target as HTMLElement).closest('button')
      if (!button) return
      button.blur()
      const action = button.dataset.act!
      if (['controls', 'settings', 'back'].includes(action))
        this.setPage(action === 'back' ? 'root' : action)
      else act(action)
    }
    const slider = get<HTMLInputElement>('sensitivity')
    const updateSlider = () => {
      prefs.sensitivity = slider.valueAsNumber
      get('number').textContent = prefs.sensitivity.toFixed(2) + '×'
    }
    updateSlider()
    slider.oninput = () => {
      updateSlider()
      store('sensitivity', slider.value)
    }
    get('motion').onchange = (e) => {
      prefs.reduced = (e.target as HTMLInputElement).checked
      store('reduced', String(prefs.reduced))
    }
    get('audio').onchange = () => act('sound')
    this.updateSound()
  }
  updateSound() {
    const button = get('sound')
    button.innerHTML = icon(prefs.sound ? 'sound' : 'muted')
    button.title = prefs.sound ? 'Mute sound' : 'Enable sound'
    button.setAttribute('aria-pressed', String(prefs.sound))
    get<HTMLInputElement>('audio').checked = prefs.sound
  }
  private setPage(page: string) {
    this.page = page
    get('mainPanel').hidden = page !== 'root'
    get('controls').hidden = page !== 'controls'
    get('settings').hidden = page !== 'settings'
    get('meta').hidden = page !== 'root' || this.screen !== 'menu'
    get('menu').classList.toggle('details', page !== 'root')
  }
  get inSubmenu() {
    return this.page !== 'root'
  }
  back() {
    this.setPage('root')
  }
  show(screen: Screen, best: number, seconds = 0, record = false, distance = 0) {
    this.screen = screen
    this.back()
    get('message').hidden = true
    get('menu').hidden = screen === 'playing'
    get('hud').hidden = screen !== 'playing'
    get('best').textContent = best ? formatTime(best) : '––:––.––'
    if (screen === 'playing') return
    const pause = screen === 'paused',
      done = screen === 'finished'
    get('menu').className = 'menu ' + screen
    get('heading').innerHTML = pause
      ? 'Paused'
      : done
        ? 'Level <span>complete</span>'
        : 'Sky<span>rush</span>'
    get('go').firstElementChild!.textContent = pause ? 'Resume' : done ? 'Restart' : 'Start run'
    get('extra').hidden = !(pause || done)
    get('extra').firstElementChild!.toggleAttribute('hidden', done)
    get('result').innerHTML = done
      ? `<p>${record ? 'New personal best' : 'Run time'}<strong>${formatTime(seconds)}</strong></p><p>Best time<strong>${formatTime(best)}</strong></p>`
      : pause
        ? `<p>Run time<strong>${formatTime(seconds)}</strong></p><p>Distance<strong>${Math.max(0, Math.floor(distance))} m</strong></p>`
        : ''
  }
  message(text: string) {
    get('message').textContent = text
    get('message').hidden = false
  }
}
