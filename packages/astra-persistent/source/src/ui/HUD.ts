import { formatTime } from '../game/Preferences'
import type { Run } from '../game/Run'
import { distance, lateral, SECTIONS, type Action } from '../world/Level'
import { icon, slashes } from './graphics'

const key = (name: string, hold = false) => '<kbd' + (hold ? ' class="hold"' : '') + '>' + name + '</kbd>'
const hints: Record<Action, string> = {
  sprint: `${key('W A S D')} Move <i></i> ${key('Shift')} Sprint`,
  jump: `${key('Space')} Jump at the ramp`,
  leap: `${key('Shift', true)} Sprint <i></i> Hold ${key('Space')} at the ramp`,
  slide: `${key('C')} or ${key('Ctrl')} Slide under the duct`,
  vault: `Hold ${key('E')} to vault`,
  mantle: `${key('Space')} Jump <i></i> Hold ${key('W', true)} to pull up`,
  wallLeft: `${key('Shift')} Sprint beside the left wall`,
  wallRight: `${key('Shift')} Sprint beside the right wall`,
  right: 'Turn right onto the bridge',
  left: 'Turn left onto the bridge',
  finish: 'Cross the finish line',
  bridge: '',
}

export class HUD {
  private root = document.createElement('section')
  private pick = (selector: string) => this.root.querySelector<HTMLElement>(selector)!
  private time: HTMLElement
  private hint: HTMLElement
  private section: HTMLElement
  private speed: HTMLElement
  private bar: HTMLElement
  private notice: HTMLElement
  private noticeEnd = 0
  private lastHint = ''
  private lastSection = -1
  private fallback: HTMLElement
  private lockTimeout = 0

  constructor(parent: HTMLElement, onPause: () => void) {
    this.root.className = 'hud'
    this.root.hidden = true
    this.root.innerHTML = `
      <div class="status">
        <div class="clock">${icon('time')} <span>00:00.00</span></div>
        <div class="section"></div>
      </div>
      <button class="pause-button" aria-label="Pause run"><span>Esc</span>${icon('pause')}</button>
      <div class="notice" role="status" hidden></div>
      <div class="reticle" aria-hidden="true"></div>
      <div class="guidance">
        <div class="fallback" hidden>Click to lock the mouse or drag to look around</div>
        <div class="hint" hidden></div>
      </div>
      <div class="velocity"><div><strong>0</strong><span>km/h</span></div><div class="track"><i></i></div></div>
      <div class="fall-fade"></div>`
    this.time = this.pick('.clock span')
    this.section = this.pick('.section')
    this.notice = this.pick('.notice')
    this.fallback = this.pick('.fallback')
    this.hint = this.pick('.hint')
    this.speed = this.pick('.velocity strong')
    this.bar = this.pick('.track i')
    this.pick('.pause-button').addEventListener('click', onPause)
    parent.append(this.root)
  }

  show(reset = true) {
    this.root.hidden = false
    if (reset) {
      this.lastSection = -1
      this.lastHint = ''
      this.hint.hidden = this.notice.hidden = true
      this.noticeEnd = 0
      this.falling(false)
    }
  }

  hide() { this.root.hidden = true }

  lock(locked: boolean) {
    window.clearTimeout(this.lockTimeout)
    this.fallback.hidden = true
    if (!locked) this.lockTimeout = window.setTimeout(() => this.fallback.hidden = false, 1100)
  }

  notify(text: string, elapsed: number, checkpoint = true) {
    this.notice.innerHTML = icon(checkpoint ? 'check' : 'retry') + '<strong>' + text + '</strong>'
    this.notice.hidden = false
    this.noticeEnd = elapsed + 1.65
  }

  falling(active: boolean) { this.root.classList.toggle('falling', active) }

  update(run: Run) {
    const { player, route, elapsed } = run
    this.time.textContent = formatTime(elapsed)
    if (this.lastSection !== route.section) {
      this.lastSection = route.section
      this.section.innerHTML = `${slashes}<b>0${route.section + 1}<em> / 06</em></b> ${SECTIONS[route.section]}`
    }
    const speed = player.speed
    this.speed.textContent = String(Math.round(speed * 3.6))
    this.bar.style.transform = 'scaleX(' + Math.min(speed / 11.35, 1) + ')'
    if (elapsed > this.noticeEnd) this.notice.hidden = true

    const cue = route.cueAt(player.position)
    let text = ''
    let ready = false
    if (!run.fallTime && !player.parkour.traverse) {
      if (player.parkour.run) text = `Hold ${key('W')} to wall run`
      else if (cue && !player.sliding) {
        const remaining = cue.s - distance(cue.dir, player.position)
        text = hints[cue.action]
        if (cue.action === 'slide') {
          if (remaining > 10.7) text = 'Get ready to slide'
          ready = remaining <= 6.8
        } else if (cue.action === 'leap' || cue.action === 'jump') {
          if (!player.body.grounded) text = ''
          ready = remaining <= (cue.action === 'jump' ? 4.1 : 3.5)
        } else if (cue.action === 'wallLeft' || cue.action === 'wallRight') {
          const offset = lateral(cue.dir, player.position) - cue.lane
          if (player.body.grounded && Math.abs(offset) > cue.width / 2 + 0.03) {
            text = offset < 0 ? 'Move right onto the red pad' : 'Move left onto the red pad'
          } else if (remaining < 7.6) {
            text = `${key('Space')} Jump beside the wall`
            ready = remaining <= 5.3
          }
        } else if (cue.action === 'vault') ready = remaining <= 3.35
        else if (cue.action === 'mantle') ready = remaining <= 4.3
        if (ready && remaining < 1.9 && player.body.grounded && speed < 3 &&
            (cue.action === 'jump' || cue.action === 'leap' || cue.action.startsWith('wall'))) {
          text = `Back up and sprint with ${key('Shift')}`
          ready = false
        }
      }
    }
    this.hint.classList.toggle('ready', ready)
    if (text !== this.lastHint) {
      this.hint.innerHTML = text
      this.hint.hidden = !text
      this.lastHint = text
    }
  }

  dispose() {
    window.clearTimeout(this.lockTimeout)
    this.root.remove()
  }
}
