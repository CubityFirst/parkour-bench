import { Course, finish, sectors } from '../world/Course'
import type { Run } from '../game/Run'
import type { Audio } from '../audio/Audio'

export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T
const pad = (i: number) => String(i).padStart(2, '0')
export const formatTime = (seconds: number) => {
  const ticks = Math.floor(seconds * 100 + .00001)
  return pad(Math.floor(ticks / 6000)) + ':' + pad(Math.floor(ticks / 100) % 60) + '.' + pad(ticks % 100)
}

function stored(name: string, fallback: number) {
  try {
    const s = localStorage.getItem('skyrush.' + name)
    if (s !== null && Number.isFinite(+s)) return +s
  } catch { /* Settings still work in the current tab when storage is unavailable. */ }
  return fallback
}

function save(name: string, v: number) {
  try { localStorage.setItem('skyrush.' + name, String(v)) } catch { /* Private window */ }
}

export type Screen = 'home' | 'controls' | 'settings' | 'pause' | 'finish' | 'run'

export class Interface {
  sensitivity = 1
  reduced = stored('reduced', Number(matchMedia('(prefers-reduced-motion: reduce)').matches)) > 0
  private best = stored('best', 0)
  private menu = byId('menu')
  private hud = byId('hud')
  private hint = byId('hint')
  private toast = byId('toast')
  private speed = byId('speed')
  private meter = byId('meter')
  private timer = byId('time')
  private lastHint = ''
  private lastSector = -1
  private ttl = 0
  private speedReading = 0

  constructor(private level: Course, audio: Audio, action: (name: string) => void) {
    const sense = byId<HTMLInputElement>('sense')
    const volume = byId<HTMLInputElement>('volume')
    const reduce = byId<HTMLInputElement>('reduce')
    const mute = byId<HTMLButtonElement>('audio')
    const full = byId<HTMLButtonElement>('fullscreen')
    sense.value = String(stored('sensitivity', 100))
    volume.value = String(stored('volume', 65))
    reduce.checked = this.reduced
    let lastVolume = +volume.value || 65

    const settings = () => {
      this.sensitivity = +sense.value / 100
      this.reduced = reduce.checked
      audio.setVolume(+volume.value / 100)
      byId('sense-value').textContent = this.sensitivity.toFixed(2) + '×'
      byId('volume-value').textContent = volume.value + '%'
      mute.querySelector('use')!.setAttribute('href', +volume.value ? '#sound' : '#muted')
      mute.title = mute.ariaLabel = +volume.value ? 'Mute sound' : 'Enable sound'
      save('volume', +volume.value)
      save('sensitivity', +sense.value)
      save('reduced', Number(this.reduced))
    }

    settings()
    for (const el of [sense, volume, reduce]) el.addEventListener('input', settings)
    volume.addEventListener('change', () => { audio.unlock(); audio.play('click') })
    mute.onclick = () => {
      if (+volume.value) { lastVolume = +volume.value; volume.value = '0' }
      else volume.value = String(lastVolume)
      settings()
      audio.unlock()
      audio.play('click')
    }
    const screenState = () => {
      const active = !!document.fullscreenElement
      full.querySelector('use')!.setAttribute('href', active ? '#shrink' : '#expand')
      full.title = full.ariaLabel = active ? 'Exit fullscreen' : 'Enter fullscreen'
    }
    screenState()
    full.hidden = !document.fullscreenEnabled
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch { full.hidden = true }
    }
    document.addEventListener('fullscreenchange', screenState)
    this.menu.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
      button.onclick = () => {
        audio.unlock()
        audio.play('click')
        button.blur()
        action(button.dataset.action!)
      }
    })
    this.record()
  }

  private record() {
    document.querySelectorAll('.record').forEach(el => { el.textContent = this.best ? formatTime(this.best) : '--:--.--' })
  }

  result(run: Run) {
    const pb = !this.best || run.elapsed < this.best
    if (pb) {
      this.best = run.elapsed
      save('best', this.best)
      this.record()
    }
    byId('medal').textContent = pb ? 'New personal best' : 'Meridian City  /  6 sectors'
    byId('time-final').textContent = formatTime(run.elapsed)
  }

  show(screen: Screen, run: Run) {
    this.hud.hidden = screen !== 'run'
    this.menu.hidden = screen === 'run'
    if (screen === 'run') return
    this.menu.classList.toggle('sub', screen !== 'home')
    this.menu.querySelectorAll('section').forEach(el => { el.hidden = el.id !== screen })
    if (screen === 'pause') {
      byId('pause-place').textContent = pad(run.index + 1) + '  /  ' + sectors[run.index].name + '   ·   ' + formatTime(run.elapsed)
    }
  }

  flash(message: string, duration = 1.55) {
    this.toast.textContent = message
    this.ttl = duration
  }

  clear() {
    this.flash('', 0)
    this.speedReading = 0
    byId('fx').classList.remove('fall')
  }

  draw(run: Run, dt: number) {
    const { player, index } = run
    if (this.ttl > 0) {
      this.ttl -= dt
      if (this.ttl <= 0) this.toast.textContent = ''
    }
    if (this.lastSector !== index) {
      this.lastSector = index
      byId('section-index').textContent = pad(index + 1) + ' / 06'
      byId('section-name').textContent = sectors[index].name
      document.querySelectorAll('#progress i').forEach((el, i) => el.classList.toggle('lit', i <= index))
    }
    this.timer.textContent = formatTime(run.elapsed)
    const current = this.contextHint(run)
    if (this.lastHint !== current) {
      this.hint.innerHTML = this.lastHint = current
    }
    this.speedReading += (player.speed * 3.6 - this.speedReading) * (1 - Math.exp(-dt * 13))
    this.speed.textContent = pad(Math.round(this.speedReading))
    this.meter.style.setProperty('--fraction', Math.min(100, Math.round(this.speedReading / 41 * 100)) + '%')
  }

  private contextHint(run: Run) {
    const p = run.player, { x, z } = p.p
    if (run.falling || p.climb) return ''
    if (p.wallSide) return 'Keep moving forward <span>/</span> <kbd>Space</kbd> Push off'
    if (p.low) return ''
    if (!p.grounded && z > 5) return ''
    if (z < 5) return '<kbd>WASD</kbd> Move <span>/</span> <kbd>Shift</kbd> Sprint'
    if (z > finish.z - 18) return 'Cross the finish line'
    for (const b of this.level.bridges) {
      if (!b.side || z < b.z - 13 || z > b.z + 8) continue
      if ((x - b.x) * b.side < b.w / 2 + 3) {
        if (Math.sin(p.yaw) * b.side > .74) return 'Cross the bridge'
        return b.side === 1 ? 'Turn right and cross the bridge' : 'Turn left and cross the bridge'
      }
      if (z < b.z + 2 && Math.cos(p.yaw) < .72) return b.side === 1 ? 'Turn left at the flags' : 'Turn right at the flags'
    }
    for (const f of this.level.fixtures) {
      const gap = f.z - z
      if (gap < 0 || gap > 11 || Math.abs(x - f.x) > 9) continue
      if (f.type === 'hurdle') return '<kbd>E</kbd> Vault the red barrier'
      if (f.type === 'duct') return '<kbd>C</kbd> or <kbd>Ctrl</kbd> Slide under the duct'
    }
    for (const j of this.level.jumps) {
      if (j.z - z > (j.side ? 18 : 11) || j.z < z - .25) continue
      if (j.side) return '<kbd>Shift</kbd> Sprint and <kbd>Space</kbd> jump beside the ' + (j.side < 0 ? 'left' : 'right') + ' wall'
      if (z < 18) return 'Hold <kbd>Space</kbd> to jump from the red pad'
      if (p.speed < 8 || run.index < 2) return '<kbd>Shift</kbd> Sprint <span>/</span> Hold <kbd>Space</kbd> at the edge'
    }
    return ''
  }
}

