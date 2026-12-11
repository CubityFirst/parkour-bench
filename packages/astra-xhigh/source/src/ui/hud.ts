import { gates, slides, lane, decks, obstacles, walls } from '../world/course.ts'
import { get } from './menu.ts'
import { formatTime } from './time.ts'
import type { Runner } from '../player/runner.ts'

function hint(p: Runner) {
  const { s, x } = p
  if (p.wallSide) return '<kbd>W</kbd> Keep running <i><kbd>Space</kbd> Kick off near the end</i>'
  if (p.low || p.climb) return ''
  if (s < 6) return '<kbd>W A S D</kbd> Move <i><kbd>Shift</kbd> Sprint</i><i>Mouse to look</i>'
  if (obstacles.some((o) => o.kind === 'vault' && s < o.a && o.a - s < 10))
    return '<kbd>E</kbd> Hold to vault'
  if (s > 548 && s < 559 && p.y < -0.51) return '<kbd>Space</kbd> Jump at the ledge to climb'
  for (const w of walls)
    if (s > w.a - 11 && s < w.b - 7) {
      const side = w.x < lane(w.s) ? 'left' : 'right'
      if ((w.x < lane(w.s) ? x < w.r : x > w.l) || Math.abs(w.x - x) > 2.25)
        return 'Move closer to the red wall on the ' + side
      return '<kbd>Shift</kbd> Sprint <i><kbd>Space</kbd> Jump alongside the ' + side + ' wall</i>'
    }
  if (slides.some((o) => o.a > s && o.a - s < 11)) return '<kbd>C</kbd> Slide under the duct'
  const edge = decks.find((o) => o.launch !== undefined && o.b > s && o.b - s < 12)
  if (edge && p.grounded)
    return '<kbd>Shift</kbd> Sprint <i><kbd>Space</kbd> Hold to jump from the red strip</i>'
  if (s > 59 && s < 71) return 'Follow the red markers through all six sections'
  if (s > 659) return 'Cross the finish line'
  return ''
}

export class Hud {
  private time = get('time')
  private text = get('instruction')
  private notice = get('notice')
  private turn = get('return')
  private noticeUntil = 0
  private prev = ''
  section(index: number) {
    get('sectorName').textContent = gates[index].name
    get('stageNo').textContent = '0' + (index + 1) + ' / 06'
    for (const [i, elem] of document.querySelectorAll('.parts i').entries())
      elem.classList.toggle('done', i <= index)
  }
  announce(text: string, time: number, length = 1.6) {
    this.notice.textContent = text
    this.notice.hidden = false
    this.noticeUntil = time + length
  }
  flash() {
    get('flash').animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 320 })
  }
  update(p: Runner, t: number) {
    this.time.textContent = formatTime(t)
    this.notice.hidden = t >= this.noticeUntil
    this.turn.hidden = Math.cos(p.yaw) > -0.15
    const msg = hint(p)
    if (this.prev !== msg) {
      this.text.innerHTML = this.prev = msg
      this.text.hidden = !msg
    }
  }
}
